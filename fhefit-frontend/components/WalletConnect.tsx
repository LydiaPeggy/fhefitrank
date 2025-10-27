"use client";

import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";

export default function WalletConnect() {
  const { isConnected, accounts, chainId, connect, error } = useMetaMask();

  return (
    <div>
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg">
          Error: {error.message}
        </div>
      )}

      {!isConnected ? (
        <button
          onClick={connect}
          className="w-full px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform duration-200"
        >
          🦊 Connect MetaMask
        </button>
      ) : (
        <div className="glass rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Status</span>
            <span className="flex items-center gap-2 text-sm font-semibold text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              Connected
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Account</span>
            <span className="text-sm font-mono text-gray-800">
              {accounts?.[0]?.slice(0, 6)}...{accounts?.[0]?.slice(-4)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Network</span>
            <span className="text-sm font-semibold text-gray-800">
              {chainId === 31337 ? "Localhost" : chainId === 11155111 ? "Sepolia" : `Chain ${chainId}`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}


