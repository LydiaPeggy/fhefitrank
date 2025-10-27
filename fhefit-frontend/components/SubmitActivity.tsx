"use client";

import { useState } from "react";
import { ActivityData } from "@/hooks/useFHEFitRank";

interface SubmitActivityProps {
  onSubmit: (activity: ActivityData) => void;
  isSubmitting: boolean;
  message: string;
  isRegistered: boolean;
}

const activityTypes = [
  { value: 0, label: "🏃 Running", emoji: "🏃" },
  { value: 1, label: "🚴 Cycling", emoji: "🚴" },
  { value: 2, label: "🏊 Swimming", emoji: "🏊" },
  { value: 3, label: "🚶 Walking", emoji: "🚶" },
  { value: 4, label: "🏋️ Gym", emoji: "🏋️" },
  { value: 5, label: "🧘 Yoga", emoji: "🧘" },
];

export default function SubmitActivity({
  onSubmit,
  isSubmitting,
  message,
  isRegistered,
}: SubmitActivityProps) {
  const [formData, setFormData] = useState<ActivityData>({
    steps: 5000,
    distance: 350, // 3.5 km * 100
    duration: 30,
    calories: 250,
    heartRate: 120,
    activityType: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (field: keyof ActivityData, value: number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (!isRegistered) {
    return (
      <div className="glass rounded-xl p-8 shadow-lg text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">
          Registration Required
        </h3>
        <p className="text-gray-600">
          Please register your account first to submit activities.
        </p>
      </div>
    );
  }

  return (
    <div className="glass rounded-xl p-8 shadow-lg">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
        <span>🏃</span>
        <span>Submit Encrypted Activity</span>
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Activity Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Activity Type
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {activityTypes.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => handleChange("activityType", type.value)}
                className={`
                  p-3 rounded-lg border-2 transition-all duration-200
                  ${
                    formData.activityType === type.value
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }
                `}
              >
                <div className="text-2xl mb-1">{type.emoji}</div>
                <div className="text-sm">{type.label.split(" ")[1]}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Steps */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Steps
          </label>
          <input
            type="number"
            value={formData.steps}
            onChange={(e) => handleChange("steps", parseInt(e.target.value) || 0)}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            min="0"
            max="100000"
            step="100"
          />
          <p className="text-xs text-gray-500 mt-1">
            Current: {formData.steps.toLocaleString()} steps
          </p>
        </div>

        {/* Distance */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Distance (km)
          </label>
          <input
            type="number"
            value={formData.distance / 100}
            onChange={(e) =>
              handleChange("distance", Math.round((parseFloat(e.target.value) || 0) * 100))
            }
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            min="0"
            max="1000"
            step="0.1"
          />
          <p className="text-xs text-gray-500 mt-1">
            Current: {(formData.distance / 100).toFixed(1)} km
          </p>
        </div>

        {/* Duration */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duration (minutes)
          </label>
          <input
            type="number"
            value={formData.duration}
            onChange={(e) => handleChange("duration", parseInt(e.target.value) || 0)}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            min="0"
            max="1440"
            step="5"
          />
          <p className="text-xs text-gray-500 mt-1">
            Current: {formData.duration} minutes
          </p>
        </div>

        {/* Calories */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Calories (kcal)
          </label>
          <input
            type="number"
            value={formData.calories}
            onChange={(e) => handleChange("calories", parseInt(e.target.value) || 0)}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            min="0"
            max="10000"
            step="10"
          />
          <p className="text-xs text-gray-500 mt-1">
            Current: {formData.calories} kcal
          </p>
        </div>

        {/* Heart Rate */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Average Heart Rate (bpm)
          </label>
          <input
            type="number"
            value={formData.heartRate}
            onChange={(e) => handleChange("heartRate", parseInt(e.target.value) || 0)}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            min="40"
            max="220"
            step="1"
          />
          <p className="text-xs text-gray-500 mt-1">
            Current: {formData.heartRate} bpm
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`
            w-full py-4 px-6 rounded-lg font-semibold text-white
            transition-all duration-200 shadow-md
            ${
              isSubmitting
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-primary hover:bg-green-700 hover:shadow-lg active:scale-95"
            }
          `}
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Encrypting & Submitting...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <span>🔒</span>
              <span>Submit Encrypted Activity</span>
            </div>
          )}
        </button>
      </form>

      {/* Message Display */}
      {message && (
        <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-200">
          <p className="text-sm text-blue-800">{message}</p>
        </div>
      )}

      {/* Info Box */}
      <div className="mt-6 p-4 rounded-lg bg-green-50 border border-green-200">
        <h4 className="text-sm font-semibold text-green-800 mb-2">
          🔐 Privacy Protection
        </h4>
        <p className="text-xs text-green-700">
          Your activity data is encrypted using FHEVM before being submitted to
          the blockchain. No one can see your raw fitness data, ensuring complete
          privacy while still participating in leaderboards.
        </p>
      </div>
    </div>
  );
}


