"use client";

import { useState } from "react";
import WalletConnect from "@/components/WalletConnect";
import RegisterUser from "@/components/RegisterUser";
import Navigation from "@/components/Navigation";
import SubmitActivity from "@/components/SubmitActivity";
import PersonalStats from "@/components/PersonalStats";
import Leaderboard from "@/components/Leaderboard";
import EncryptedLeaderboard from "@/components/EncryptedLeaderboard";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useFHEFitRank } from "@/hooks/useFHEFitRank";
import { FHEFitRankABI } from "@/abi/FHEFitRankABI";

type NavTab = "submit" | "stats" | "leaderboard";

export default function Home() {
  const [activeTab, setActiveTab] = useState<NavTab>("submit");

  const {
    provider,
    chainId,
    accounts,
    isConnected,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const inMemoryStorage = useInMemoryStorage();

  const { instance: fhevmInstance, status: fhevmStatus } = useFhevm({
    provider,
    chainId,
    enabled: isConnected,
    initialMockChains,
  });

  const {
    contractAddress,
    isDeployed,
    canInteract,
    canDecrypt,
    submitActivity,
    decryptStats,
    loadUserProfile,
    userProfile,
    decryptedStats,
    message,
    isSubmitting,
    isDecrypting,
    isLoadingProfile,
  } = useFHEFitRank({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage: inMemoryStorage.storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const renderContent = () => {
    if (!isConnected) {
      return (
        <div className="glass rounded-xl p-8 text-center shadow-lg">
          <div className="text-6xl mb-4">🔌</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            Connect Your Wallet
          </h3>
          <p className="text-gray-600 mb-4">
            Please connect your wallet to access the FHEFitRank platform.
          </p>
          <WalletConnect />
        </div>
      );
    }

    if (!isDeployed) {
      return (
        <div className="glass rounded-xl p-8 text-center shadow-lg">
          <div className="text-6xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            Contract Not Deployed
          </h3>
          <p className="text-gray-600">
            FHEFitRank contract is not deployed on chain {chainId}.
            Please switch to a supported network.
          </p>
        </div>
      );
    }

    if (fhevmStatus === "loading") {
      return (
        <div className="glass rounded-xl p-8 text-center shadow-lg">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing FHEVM...</p>
        </div>
      );
    }

    if (fhevmStatus === "error") {
      return (
        <div className="glass rounded-xl p-8 text-center shadow-lg">
          <div className="text-6xl mb-4">❌</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            FHEVM Initialization Failed
          </h3>
          <p className="text-gray-600">
            Unable to initialize FHEVM. Please refresh the page.
          </p>
        </div>
      );
    }

    if (!userProfile || !userProfile.isRegistered) {
      return (
        <div className="space-y-6">
          <RegisterUser />
          <div className="glass rounded-xl p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              📋 Getting Started
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-gray-700">
              <li>Register your account using the form above</li>
              <li>Submit your daily fitness activities (encrypted)</li>
              <li>View your stats and compete on the leaderboard</li>
              <li>Manage privacy settings to control data visibility</li>
            </ol>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case "submit":
        return (
          <SubmitActivity
            onSubmit={submitActivity}
            isSubmitting={isSubmitting}
            message={message}
            isRegistered={userProfile?.isRegistered || false}
          />
        );
      case "stats":
        return (
          <PersonalStats
            userProfile={userProfile}
            decryptedStats={decryptedStats}
            canDecrypt={canDecrypt || false}
            isDecrypting={isDecrypting}
            onDecrypt={decryptStats}
            message={message}
            isLoadingProfile={isLoadingProfile}
          />
        );
      case "leaderboard":
        return (
          <EncryptedLeaderboard
            contractAddress={contractAddress}
            contractAbi={FHEFitRankABI.abi}
            ethersReadonlyProvider={ethersReadonlyProvider}
            ethersSigner={ethersSigner}
            fhevmInstance={fhevmInstance}
            fhevmDecryptionSignatureStorage={inMemoryStorage.storage}
            currentUserAddress={accounts?.[0]}
          />
        );
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-green-50 via-lime-50 to-yellow-50">
      <div className="max-w-6xl mx-auto">
        {/* Header with Wallet Connection */}
        <div className="glass rounded-xl p-6 mb-6 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-green-600 mb-1">
                🏃‍♂️ FHEFitRank
              </h1>
              <p className="text-sm md:text-base text-gray-600">
                Privacy-Preserving Fitness Leaderboard powered by FHEVM
              </p>
            </div>
            {!isConnected && (
              <div className="flex-shrink-0">
                <WalletConnect />
              </div>
            )}
          </div>

          {/* Contract Info */}
          {isConnected && contractAddress && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Contract:</span>
                <span className="font-mono">
                  {contractAddress.substring(0, 10)}...{contractAddress.substring(36)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        {isConnected && isDeployed && userProfile?.isRegistered && (
          <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
        )}

        {/* Main Content */}
        <div className="mt-6">
          {renderContent()}
        </div>

        {/* Footer Info */}
        <div className="mt-8 glass rounded-xl p-4 shadow-lg text-center">
          <p className="text-xs text-gray-500">
            Built with{" "}
            <span className="text-primary font-semibold">FHEVM</span> •{" "}
            All fitness data is encrypted on-chain •{" "}
            <span className="text-accent font-semibold">Complete Privacy</span>
          </p>
        </div>
      </div>
    </main>
  );
}
