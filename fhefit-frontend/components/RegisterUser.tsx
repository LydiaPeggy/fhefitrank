"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { FHEFitRankABI } from "@/abi/FHEFitRankABI";
import { FHEFitRankAddresses } from "@/abi/FHEFitRankAddresses";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";

export default function RegisterUser() {
  const { ethersSigner, chainId, isConnected } = useMetaMaskEthersSigner();
  const [ageGroup, setAgeGroup] = useState("1");
  const [city, setCity] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [message, setMessage] = useState("");

  const handleRegister = async () => {
    if (!ethersSigner || !chainId) {
      setMessage("Please connect wallet first");
      return;
    }

    const addressInfo = FHEFitRankAddresses[chainId.toString() as keyof typeof FHEFitRankAddresses];
    if (!addressInfo || addressInfo.address === ethers.ZeroAddress) {
      setMessage("Contract not deployed on this network");
      return;
    }

    try {
      setIsRegistering(true);
      setMessage("Registering user...");

      const contract = new ethers.Contract(
        addressInfo.address,
        FHEFitRankABI.abi,
        ethersSigner
      );

      const cityHash = ethers.keccak256(ethers.toUtf8Bytes(city || "Unknown"));

      const tx = await contract.registerUser(parseInt(ageGroup), cityHash);
      setMessage("Transaction submitted. Waiting for confirmation...");

      await tx.wait();

      setMessage("✅ Registration successful!");
      setIsRegistered(true);
    } catch (error: any) {
      console.error(error);
      if (error.message?.includes("AlreadyRegistered")) {
        setMessage("✅ Already registered!");
        setIsRegistered(true);
      } else {
        setMessage(`Error: ${error.message || "Registration failed"}`);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  if (!isConnected) {
    return null;
  }

  return (
    <div className="glass rounded-xl p-6 shadow-lg">
      <h2 className="text-2xl font-semibold text-gray-800 mb-4">
        📝 Register User
      </h2>

      {!isRegistered ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Age Group
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={isRegistering}
            >
              <option value="0">18-25</option>
              <option value="1">26-35</option>
              <option value="2">36-45</option>
              <option value="3">46-60</option>
              <option value="4">60+</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              City (Optional)
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Beijing"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={isRegistering}
            />
          </div>

          <button
            onClick={handleRegister}
            disabled={isRegistering}
            className="w-full px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-lg shadow-lg hover:scale-105 transition-transform duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRegistering ? "Registering..." : "Register"}
          </button>

          {message && (
            <div className={`p-3 rounded-lg text-sm ${
              message.startsWith("✅") ? "bg-green-100 text-green-700" :
              message.startsWith("Error") ? "bg-red-100 text-red-700" :
              "bg-blue-100 text-blue-700"
            }`}>
              {message}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="text-6xl mb-4">✅</div>
          <p className="text-xl font-semibold text-gray-800 mb-2">
            Registration Complete!
          </p>
          <p className="text-gray-600">
            You can now submit activities and view leaderboards
          </p>
        </div>
      )}
    </div>
  );
}


