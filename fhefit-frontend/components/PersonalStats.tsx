"use client";

import { DecryptedStats, UserProfile } from "@/hooks/useFHEFitRank";

interface PersonalStatsProps {
  userProfile: UserProfile | undefined;
  decryptedStats: DecryptedStats | undefined;
  canDecrypt: boolean;
  isDecrypting: boolean;
  onDecrypt: () => void;
  message: string;
  isLoadingProfile: boolean;
}

const privacyLevels = ["Private", "Friends Only", "Anonymous", "Public"];
const ageGroups = ["18-25", "26-35", "36-45", "46-55", "56+"];

export default function PersonalStats({
  userProfile,
  decryptedStats,
  canDecrypt,
  isDecrypting,
  onDecrypt,
  message,
  isLoadingProfile,
}: PersonalStatsProps) {
  if (isLoadingProfile) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg text-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading profile...</p>
      </div>
    );
  }

  if (!userProfile || !userProfile.isRegistered) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg text-center">
        <div className="text-6xl mb-4">👤</div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">
          No Profile Found
        </h3>
        <p className="text-gray-600">
          Please register your account first to view your stats.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <div className="glass rounded-xl p-6 shadow-lg">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <span>👤</span>
          <span>Profile Settings</span>
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500">Age Group</label>
            <p className="text-lg font-semibold text-gray-800">
              {ageGroups[userProfile.ageGroup] || "Unknown"}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Privacy Level</label>
            <p className="text-lg font-semibold text-gray-800">
              {privacyLevels[userProfile.privacyLevel] || "Unknown"}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Leaderboard</label>
            <p className="text-lg font-semibold text-gray-800">
              {userProfile.participateInLeaderboard ? "✅ Participating" : "❌ Not Participating"}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Total Activities</label>
            <p className="text-lg font-semibold text-gray-800">
              {userProfile.activityCount.toString()}
            </p>
          </div>
        </div>
      </div>

      {/* Encrypted Score Card */}
      <div className="glass rounded-xl p-6 shadow-lg">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <span>🔐</span>
          <span>Encrypted Score</span>
        </h2>

        <div className="mb-4">
          <label className="text-xs font-medium text-gray-500">Encrypted Handle</label>
          <div className="mt-1 p-3 bg-gray-100 rounded-lg font-mono text-xs break-all">
            {userProfile.totalScore !== "0x0000000000000000000000000000000000000000000000000000000000000000"
              ? userProfile.totalScore.substring(0, 20) + "..."
              : "Not initialized"}
          </div>
        </div>

        {!decryptedStats ? (
          <button
            onClick={onDecrypt}
            disabled={!canDecrypt || isDecrypting}
            className={`
              w-full py-4 px-6 rounded-lg font-semibold text-white
              transition-all duration-200 shadow-md
              ${
                !canDecrypt || isDecrypting
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-accent hover:bg-yellow-600 hover:shadow-lg active:scale-95"
              }
            `}
          >
            {isDecrypting ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Decrypting...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <span>🔓</span>
                <span>Decrypt My Score</span>
              </div>
            )}
          </button>
        ) : (
          <div className="space-y-4">
            <div className="p-6 bg-gradient-to-br from-green-50 to-lime-50 rounded-xl border-2 border-green-200">
              <div className="text-center">
                <div className="text-sm font-medium text-gray-600 mb-2">Total Score</div>
                <div className="text-5xl font-bold text-primary mb-2">
                  {decryptedStats.totalScore.toString()}
                </div>
                <div className="text-xs text-gray-500">
                  Based on {decryptedStats.activityCount.toString()} activities
                </div>
              </div>
            </div>

            <button
              onClick={onDecrypt}
              disabled={isDecrypting}
              className="w-full py-3 px-4 rounded-lg font-medium text-primary bg-white border-2 border-primary hover:bg-primary hover:text-white transition-all duration-200"
            >
              🔄 Refresh Score
            </button>
          </div>
        )}

        {message && (
          <div className="mt-4 p-4 rounded-lg bg-blue-50 border border-blue-200">
            <p className="text-sm text-blue-800">{message}</p>
          </div>
        )}
      </div>

      {/* Score Breakdown Info */}
      <div className="glass rounded-xl p-6 shadow-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <span>📊</span>
          <span>How Scores Are Calculated</span>
        </h3>
        <div className="space-y-2 text-sm text-gray-700">
          <div className="flex justify-between p-2 bg-white/50 rounded">
            <span>🚶 Steps:</span>
            <span className="font-mono">1 point per 1000 steps</span>
          </div>
          <div className="flex justify-between p-2 bg-white/50 rounded">
            <span>📏 Distance:</span>
            <span className="font-mono">10 points per km</span>
          </div>
          <div className="flex justify-between p-2 bg-white/50 rounded">
            <span>⏱️ Duration:</span>
            <span className="font-mono">1 point per 10 minutes</span>
          </div>
          <div className="flex justify-between p-2 bg-white/50 rounded">
            <span>🔥 Calories:</span>
            <span className="font-mono">1 point per 100 kcal</span>
          </div>
        </div>
        <p className="mt-4 text-xs text-gray-500 italic">
          * All calculations are performed on encrypted data using FHEVM, ensuring your privacy.
        </p>
      </div>
    </div>
  );
}


