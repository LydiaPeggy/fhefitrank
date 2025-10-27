"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

interface EncryptedLeaderboardProps {
  contractAddress: string | undefined;
  contractAbi: any;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  fhevmInstance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  currentUserAddress: string | undefined;
}

type LeaderboardUser = {
  address: string;
  encryptedScoreHandle: string;
  decryptedScore?: bigint;
  activityCount: bigint;
  privacyLevel: number;
  displayName: string;
  isDecrypting: boolean;
};

export default function EncryptedLeaderboard({
  contractAddress,
  contractAbi,
  ethersReadonlyProvider,
  ethersSigner,
  fhevmInstance,
  fhevmDecryptionSignatureStorage,
  currentUserAddress,
}: EncryptedLeaderboardProps) {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDecryptingAll, setIsDecryptingAll] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [message, setMessage] = useState<string>("");

  const loadLeaderboard = useCallback(async () => {
    if (!contractAddress || !ethersReadonlyProvider) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const contract = new ethers.Contract(
        contractAddress,
        contractAbi,
        ethersReadonlyProvider
      );

      const totalUsers = await contract.getTotalUsers();
      const userList: LeaderboardUser[] = [];

      for (let i = 0; i < Number(totalUsers); i++) {
        try {
          const userAddress = await contract.getUserByIndex(i);
          const profile = await contract.getUserProfile(userAddress);

          if (profile.isRegistered && profile.participateInLeaderboard) {
            // Always show actual address (for ranking transparency)
            let displayName = `${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;

            // Highlight current user
            if (userAddress.toLowerCase() === currentUserAddress?.toLowerCase()) {
              displayName = "You 👤";
            }

            userList.push({
              address: userAddress,
              encryptedScoreHandle: profile.totalScore,
              activityCount: profile.activityCount,
              privacyLevel: profile.privacyLevel,
              displayName,
              isDecrypting: false,
            });
          }
        } catch (err) {
          console.error(`Error loading user at index ${i}:`, err);
        }
      }

      // Initially sort by activity count
      userList.sort((a, b) => Number(b.activityCount) - Number(a.activityCount));

      setUsers(userList);
    } catch (err: any) {
      setError(`Failed to load leaderboard: ${err.message || err}`);
    } finally {
      setIsLoading(false);
    }
  }, [contractAddress, ethersReadonlyProvider, contractAbi, currentUserAddress]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const decryptUserScore = async (userAddress: string) => {
    if (!contractAddress || !fhevmInstance || !ethersSigner || !fhevmDecryptionSignatureStorage) {
      return;
    }

    const userIndex = users.findIndex((u) => u.address === userAddress);
    if (userIndex === -1) return;

    const user = users[userIndex];
    
    // Update decrypting status
    setUsers((prev) =>
      prev.map((u) =>
        u.address === userAddress ? { ...u, isDecrypting: true } : u
      )
    );

    try {
      const contract = new ethers.Contract(contractAddress, contractAbi, ethersSigner);

      // Request access if it's not the current user (and wait for confirmation)
      if (user.address.toLowerCase() !== currentUserAddress?.toLowerCase()) {
        setMessage(`Requesting access to ${user.displayName}'s score...`);
        const tx = await contract.requestAccessToPublicScore(userAddress);
        setMessage(`Waiting for access confirmation...`);
        await tx.wait(); // Wait for transaction to be mined
        setMessage(`Access granted, decrypting...`);
      }

      // Get decryption signature
      const sig = await FhevmDecryptionSignature.loadOrSign(
        fhevmInstance,
        [contractAddress as `0x${string}`],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );

      if (!sig) {
        throw new Error("Failed to generate decryption signature");
      }

      // Decrypt the score
      const res = await fhevmInstance.userDecrypt(
        [{ handle: user.encryptedScoreHandle, contractAddress }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      const decryptedScore = res[user.encryptedScoreHandle];
      const scoreAsBigInt = typeof decryptedScore === 'bigint' 
        ? decryptedScore 
        : BigInt(decryptedScore.toString());

      // Update user with decrypted score
      setUsers((prev) => {
        const updated = prev.map((u) =>
          u.address === userAddress
            ? { ...u, decryptedScore: scoreAsBigInt, isDecrypting: false }
            : u
        );

        // Simple sort: just by activity count (keep it simple)
        return updated.sort((a, b) => Number(b.activityCount) - Number(a.activityCount));
      });

      setMessage(`Verified ${user.displayName}'s score successfully!`);
    } catch (err: any) {
      console.error("Verification error:", err);
      const errorMsg = err.message || String(err);
      
      // Provide user-friendly error messages
      let userMessage = `Failed to verify ${user.displayName}'s score`;
      if (errorMsg.includes("not authorized")) {
        userMessage += ": Not authorized to decrypt. User may need to set privacy level to Public.";
      } else if (errorMsg.includes("network")) {
        userMessage += ": Network error. Please try again.";
      } else {
        userMessage += `: ${errorMsg}`;
      }
      
      setError(userMessage);
      setUsers((prev) =>
        prev.map((u) =>
          u.address === userAddress ? { ...u, isDecrypting: false } : u
        )
      );
      
      // Re-throw error so decryptAllPublicScores can handle it
      throw err;
    }
  };

  const decryptAllPublicScores = async () => {
    if (!contractAddress || !fhevmInstance || !ethersSigner) {
      return;
    }

    setIsDecryptingAll(true);
    setError(""); // Clear previous errors

    // Decrypt all users (not just public ones)
    const usersToVerify = users.filter((u) => !u.decryptedScore);
    
    const totalToDecrypt = usersToVerify.length;
    let decryptedCount = 0;
    let failedCount = 0;

    console.log(`[Leaderboard Debug] Total users: ${users.length}, Users to verify: ${totalToDecrypt}`);

    if (totalToDecrypt === 0) {
      setIsDecryptingAll(false);
      setMessage(`All ${users.length} users already verified.`);
      return;
    }

    setMessage(`Verifying ${totalToDecrypt} scores for ranking...`);

    // Decrypt all users
    for (let i = 0; i < usersToVerify.length; i++) {
      const user = usersToVerify[i];
      try {
        setError(""); // Clear previous error before each attempt
        setMessage(`Verifying ${user.displayName}... (${i + 1}/${totalToDecrypt})`);
        await decryptUserScore(user.address);
        decryptedCount++;
      } catch (err: any) {
        console.error(`Failed to decrypt ${user.address}:`, err);
        failedCount++;
        // Continue with next user even if this one fails
      }
    }

    // Final re-sort: if we have verified users, sort by score; otherwise by activity count
    setUsers((prev) => {
      const hasVerified = prev.some((u) => u.decryptedScore !== undefined);
      
      if (!hasVerified) {
        // No verified users, sort by activity count
        return [...prev].sort((a, b) => Number(b.activityCount) - Number(a.activityCount));
      }
      
      // We have verified users: sort by decrypted score (verified users only), then append unverified
      const verified = prev.filter((u) => u.decryptedScore !== undefined)
        .sort((a, b) => Number(b.decryptedScore!) - Number(a.decryptedScore!));
      
      const unverified = prev.filter((u) => u.decryptedScore === undefined)
        .sort((a, b) => Number(b.activityCount) - Number(a.activityCount));
      
      return [...verified, ...unverified];
    });

    setIsDecryptingAll(false);
    
    if (failedCount > 0) {
      setMessage(`Verification complete! ${decryptedCount} verified, ${failedCount} failed.`);
      setError(`Some scores could not be verified. This may be due to privacy settings or network issues.`);
    } else {
      setMessage(`All ${decryptedCount} scores verified and ranked successfully!`);
    }
  };

  if (isLoading) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg text-center">
        <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading leaderboard...</p>
      </div>
    );
  }

  if (error && users.length === 0) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg">
        <div className="text-center text-red-600">
          <div className="text-4xl mb-2">⚠️</div>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const hasDecryptedScores = users.some((u) => u.decryptedScore !== undefined);
  const canDecrypt = fhevmInstance && ethersSigner;

  return (
    <div className="space-y-6">
      {/* Leaderboard Header */}
      <div className="glass rounded-xl p-6 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <span>🏆</span>
            <span>
              {hasDecryptedScores ? "Verified Score Leaderboard" : "Activity Count Leaderboard"}
            </span>
          </h2>
          <div className="flex gap-2">
            <button
              onClick={loadLeaderboard}
              className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-green-700 transition-all duration-200 flex items-center gap-2"
            >
              <span>🔄</span>
              <span>Refresh</span>
            </button>
            {canDecrypt && (
              <button
                onClick={decryptAllPublicScores}
                disabled={isDecryptingAll}
                className={`
                  px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2
                  ${
                    isDecryptingAll
                      ? "bg-gray-400 cursor-not-allowed text-white"
                      : "bg-accent text-white hover:bg-yellow-600"
                  }
                `}
              >
                {isDecryptingAll ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>✓</span>
                    <span>Verify All</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-gray-600">
          {hasDecryptedScores
            ? "Ranked by verified encrypted scores. Actual score values remain private."
            : "Currently ranked by activity count. Use 'Verify All' to rank by true encrypted scores."}
        </p>

        {message && (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200">
            <p className="text-sm text-blue-800">{message}</p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}
      </div>

      {/* Leaderboard List */}
      {users.length === 0 ? (
        <div className="glass rounded-xl p-8 shadow-lg text-center">
          <div className="text-6xl mb-4">📊</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            No Data Yet
          </h3>
          <p className="text-gray-600">
            Be the first to submit an activity and appear on the leaderboard!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((user, index) => (
            <div
              key={user.address}
              className={`
                glass rounded-xl p-4 shadow-md transition-all duration-200 hover:shadow-lg
                ${
                  user.address.toLowerCase() === currentUserAddress?.toLowerCase()
                    ? "border-2 border-primary bg-green-50/50"
                    : ""
                }
              `}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1">
                  {/* Rank Badge */}
                  <div
                    className={`
                      w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0
                      ${
                        index === 0
                          ? "bg-yellow-400 text-yellow-900"
                          : index === 1
                          ? "bg-gray-300 text-gray-700"
                          : index === 2
                          ? "bg-orange-400 text-orange-900"
                          : "bg-gray-100 text-gray-600"
                      }
                    `}
                  >
                    {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : index + 1}
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-800 flex items-center gap-2">
                      <span className="truncate">{user.displayName}</span>
                      {user.privacyLevel === 0 && <span className="text-xs">🔒</span>}
                    </div>
                    <div className="text-xs text-gray-500">
                      Privacy: {["Private", "Friends", "Anonymous", "Public"][user.privacyLevel]} •{" "}
                      {user.activityCount.toString()} activities
                    </div>
                  </div>

                  {/* Verification Status (don't show actual score) */}
                  <div className="text-right flex-shrink-0">
                    {user.decryptedScore !== undefined ? (
                      <>
                        <div className="text-2xl font-bold text-green-600">
                          ✓
                        </div>
                        <div className="text-xs text-gray-500">Verified</div>
                      </>
                    ) : user.isDecrypting ? (
                      <div className="flex flex-col items-center">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-1"></div>
                        <div className="text-xs text-gray-500">Verifying...</div>
                      </div>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-gray-400">🔒</div>
                        <div className="text-xs text-gray-500">Unverified</div>
                      </>
                    )}
                  </div>

                  {/* Decrypt Button */}
                  {canDecrypt && !user.decryptedScore && !user.isDecrypting && (
                    <button
                      onClick={() => decryptUserScore(user.address)}
                      className="px-3 py-2 rounded-lg bg-accent text-white text-sm font-medium hover:bg-yellow-600 transition-all duration-200 flex-shrink-0"
                    >
                      🔓 Verify
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Privacy Notice */}
      <div className="glass rounded-xl p-4 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50">
        <h4 className="text-sm font-semibold text-purple-800 mb-2 flex items-center gap-2">
          <span>🔐</span>
          <span>Privacy-Preserving Verified Ranking</span>
        </h4>
        <p className="text-xs text-purple-700 mb-2">
          Powered by FHEVM. All scores remain encrypted on-chain. Verification decrypts scores for ranking only - 
          actual score values are never displayed, maintaining user privacy while ensuring fair competition.
        </p>
        <ul className="text-xs text-purple-600 space-y-1">
          <li>• <strong>Private</strong>: Only owner can verify ranking position</li>
          <li>• <strong>Friends</strong>: Only authorized friends can verify</li>
          <li>• <strong>Anonymous</strong>: Participates but unverified</li>
          <li>• <strong>Public</strong>: Anyone can verify for fair ranking</li>
        </ul>
        <p className="text-xs text-purple-600 mt-2 italic">
          Note: Verification confirms ranking order without exposing actual score values.
        </p>
      </div>
    </div>
  );
}

