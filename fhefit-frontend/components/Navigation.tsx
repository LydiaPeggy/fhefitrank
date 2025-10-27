"use client";

import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

type NavTab = "submit" | "stats" | "leaderboard";

interface NavigationProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  const { accounts, chainId, isConnected } = useMetaMaskEthersSigner();

  const tabs: { id: NavTab; label: string; icon: string }[] = [
    { id: "submit", label: "Submit", icon: "🏃" },
    { id: "stats", label: "Stats", icon: "📊" },
    { id: "leaderboard", label: "Leaderboard", icon: "🏆" },
  ];

  return (
    <nav className="glass rounded-xl p-3 sm:p-4 mb-6 shadow-lg">
      {/* Mobile Layout */}
      <div className="flex flex-col gap-3 md:hidden">
        {/* Top Row: Logo + Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="text-2xl">🏃‍♂️</div>
            <div>
              <h1 className="text-lg font-bold text-green-600">FHEFitRank</h1>
              <p className="text-xs text-gray-500">Privacy Fitness</p>
            </div>
          </div>
          
          {/* Connection Status - Mobile */}
          <div className="flex items-center gap-2">
            {isConnected && accounts && accounts.length > 0 ? (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-mono text-gray-600">
                  {accounts[0].substring(0, 4)}...{accounts[0].substring(40)}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                <span className="text-xs text-gray-500">Disconnected</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Tabs */}
        <div className="flex gap-1.5 w-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                flex-1 px-2 py-2 rounded-lg font-medium text-sm
                transition-all duration-200
                flex flex-col items-center justify-center gap-1
                ${
                  activeTab === tab.id
                    ? "bg-primary text-white shadow-md"
                    : "bg-white/50 text-gray-700 hover:bg-white/80"
                }
              `}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="text-xs leading-none">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden md:flex md:items-center md:justify-between gap-4">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-3xl">🏃‍♂️</div>
          <div>
            <h1 className="text-xl font-bold text-green-600 whitespace-nowrap">FHEFitRank</h1>
            <p className="text-xs text-gray-500 whitespace-nowrap">Privacy-Preserving Fitness</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 flex-shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                px-4 py-2 rounded-lg font-medium text-sm
                transition-all duration-200
                flex items-center gap-2 whitespace-nowrap
                ${
                  activeTab === tab.id
                    ? "bg-primary text-white shadow-md"
                    : "bg-white/50 text-gray-700 hover:bg-white/80"
                }
              `}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {isConnected && accounts && accounts.length > 0 ? (
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-mono text-gray-600 whitespace-nowrap">
                  {accounts[0].substring(0, 6)}...{accounts[0].substring(38)}
                </span>
              </div>
              <span className="text-xs text-gray-500 whitespace-nowrap">
                Chain: {chainId || "N/A"}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
              <span className="text-xs text-gray-500 whitespace-nowrap">Not Connected</span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
