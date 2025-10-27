"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface LeaderboardProps {
  contractAddress: string | undefined;
  contractAbi: any;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  currentUserAddress: string | undefined;
}

type LeaderboardUser = {
  address: string;
  isRegistered: boolean;
  participateInLeaderboard: boolean;
  privacyLevel: number;
  activityCount: bigint;
  displayName: string;
};

export default function Leaderboard({
  contractAddress,
  contractAbi,
  ethersReadonlyProvider,
  currentUserAddress,
}: LeaderboardProps) {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    loadLeaderboard();
  }, [contractAddress, ethersReadonlyProvider]);

  const loadLeaderboard = async () => {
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
            let displayName = "Anonymous User";

            if (profile.privacyLevel === 3) {
              // Public
              displayName = `${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;
            } else if (profile.privacyLevel === 2) {
              // Anonymous
              displayName = `User #${i + 1}`;
            } else if (profile.privacyLevel === 1) {
              // Friends only - show address if current user is a friend
              displayName = `Friend ${userAddress.substring(0, 6)}...`;
            } else {
              // Private
              displayName = "Private User";
            }

            // If it's the current user, always show "You"
            if (userAddress.toLowerCase() === currentUserAddress?.toLowerCase()) {
              displayName = "You 👤";
            }

            userList.push({
              address: userAddress,
              isRegistered: profile.isRegistered,
              participateInLeaderboard: profile.participateInLeaderboard,
              privacyLevel: profile.privacyLevel,
              activityCount: profile.activityCount,
              displayName,
            });
          }
        } catch (err) {
          console.error(`Error loading user at index ${i}:`, err);
        }
      }

      // Sort by activity count (descending)
      userList.sort((a, b) => Number(b.activityCount) - Number(a.activityCount));

      setUsers(userList);
    } catch (err: any) {
      setError(`Failed to load leaderboard: ${err.message || err}`);
    } finally {
      setIsLoading(false);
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

  if (error) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg">
        <div className="text-center text-red-600">
          <div className="text-4xl mb-2">⚠️</div>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Leaderboard Header */}
      <div className="glass rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <span>🏆</span>
            <span>Global Leaderboard</span>
          </h2>
          <button
            onClick={loadLeaderboard}
            className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-green-700 transition-all duration-200 flex items-center gap-2"
          >
            <span>🔄</span>
            <span>Refresh</span>
          </button>
        </div>

        <p className="text-sm text-gray-600">
          Ranked by total activity count. Scores remain encrypted on-chain.
        </p>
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
                <div className="flex items-center gap-4">
                  {/* Rank Badge */}
                  <div
                    className={`
                      w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg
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
                  <div>
                    <div className="font-semibold text-gray-800 flex items-center gap-2">
                      <span>{user.displayName}</span>
                      {user.privacyLevel === 0 && <span className="text-xs">🔒</span>}
                    </div>
                    <div className="text-xs text-gray-500">
                      Privacy: {["Private", "Friends", "Anonymous", "Public"][user.privacyLevel]}
                    </div>
                  </div>
                </div>

                {/* Activity Count */}
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary">
                    {user.activityCount.toString()}
                  </div>
                  <div className="text-xs text-gray-500">Activities</div>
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
          <span>Privacy Notice</span>
        </h4>
        <p className="text-xs text-purple-700">
          The leaderboard displays activity counts, but all fitness data (steps, distance, calories, etc.)
          remains encrypted on-chain. Only you can decrypt and view your detailed stats.
        </p>
      </div>
    </div>
  );
}


