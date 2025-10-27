"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { FHEFitRankAddresses } from "@/abi/FHEFitRankAddresses";
import { FHEFitRankABI } from "@/abi/FHEFitRankABI";

export type ActivityData = {
  steps: number;
  distance: number;      // km * 100 (e.g., 5.5km = 550)
  duration: number;      // minutes
  calories: number;      // kcal
  heartRate: number;     // bpm
  activityType: number;  // 0=running, 1=cycling, 2=swimming, etc.
};

export type DecryptedStats = {
  totalScore: bigint;
  activityCount: bigint;
};

export type UserProfile = {
  isRegistered: boolean;
  participateInLeaderboard: boolean;
  privacyLevel: number;
  ageGroup: number;
  cityHash: string;
  totalScore: string;
  activityCount: bigint;
};

type FHEFitRankInfoType = {
  abi: typeof FHEFitRankABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getFHEFitRankByChainId(
  chainId: number | undefined
): FHEFitRankInfoType {
  if (!chainId) {
    return { abi: FHEFitRankABI.abi };
  }

  const entry =
    FHEFitRankAddresses[chainId.toString() as keyof typeof FHEFitRankAddresses];

  // Check if entry exists and has valid address
  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: FHEFitRankABI.abi, chainId };
  }

  return {
    address: entry.address as `0x${string}`,
    chainId: entry.chainId,
    chainName: entry.chainName,
    abi: FHEFitRankABI.abi,
  };
}

export const useFHEFitRank = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  // States
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [userProfile, setUserProfile] = useState<UserProfile | undefined>(undefined);
  const [decryptedStats, setDecryptedStats] = useState<DecryptedStats | undefined>(undefined);
  const [encryptedScoreHandle, setEncryptedScoreHandle] = useState<string | undefined>(undefined);

  // Refs
  const contractRef = useRef<FHEFitRankInfoType | undefined>(undefined);
  const isSubmittingRef = useRef<boolean>(isSubmitting);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isLoadingProfileRef = useRef<boolean>(isLoadingProfile);

  // Contract Info
  const fheFitRank = useMemo(() => {
    const c = getFHEFitRankByChainId(chainId);
    contractRef.current = c;

    if (!c.address && chainId !== undefined) {
      setMessage(`FHEFitRank deployment not found for chainId=${chainId}.`);
    } else if (chainId === undefined) {
      setMessage("");
    }

    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!fheFitRank) {
      return undefined;
    }
    return (Boolean(fheFitRank.address) && fheFitRank.address !== ethers.ZeroAddress);
  }, [fheFitRank]);

  const canInteract = useMemo(() => {
    return fheFitRank.address && instance && ethersSigner && !isSubmitting;
  }, [fheFitRank.address, instance, ethersSigner, isSubmitting]);

  // Load User Profile
  const loadUserProfile = useCallback(() => {
    if (isLoadingProfileRef.current) {
      return;
    }

    if (
      !contractRef.current ||
      !contractRef.current?.address ||
      !ethersReadonlyProvider ||
      !ethersSigner
    ) {
      setUserProfile(undefined);
      return;
    }

    isLoadingProfileRef.current = true;
    setIsLoadingProfile(true);

    const thisChainId = contractRef.current.chainId;
    const thisContractAddress = contractRef.current.address;
    const thisUserAddress = ethersSigner.address;

    const contract = new ethers.Contract(
      thisContractAddress,
      contractRef.current.abi,
      ethersReadonlyProvider
    );

    contract
      .getUserProfile(thisUserAddress)
      .then((profile: any) => {
        if (
          sameChain.current?.(thisChainId) &&
          thisContractAddress === contractRef.current?.address
        ) {
          setUserProfile({
            isRegistered: profile.isRegistered,
            participateInLeaderboard: profile.participateInLeaderboard,
            privacyLevel: profile.privacyLevel,
            ageGroup: profile.ageGroup,
            cityHash: profile.cityHash,
            totalScore: profile.totalScore,
            activityCount: profile.activityCount,
          });

          // Store encrypted score handle for decryption
          if (profile.isRegistered && profile.totalScore !== ethers.ZeroHash) {
            setEncryptedScoreHandle(profile.totalScore);
          }
        }

        isLoadingProfileRef.current = false;
        setIsLoadingProfile(false);
      })
      .catch((e) => {
        setMessage("Failed to load user profile: " + e.message);
        isLoadingProfileRef.current = false;
        setIsLoadingProfile(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  // Auto load profile when ready
  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  // Submit Activity
  const submitActivity = useCallback(
    (activity: ActivityData) => {
      if (isSubmittingRef.current) {
        return;
      }

      if (!fheFitRank.address || !instance || !ethersSigner) {
        setMessage("Missing requirements for activity submission");
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = fheFitRank.address;
      const thisEthersSigner = ethersSigner;
      const thisContract = new ethers.Contract(
        thisContractAddress,
        fheFitRank.abi,
        thisEthersSigner
      );

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage("Encrypting activity data...");

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisContractAddress !== contractRef.current?.address ||
          !sameChain.current?.(thisChainId) ||
          !sameSigner.current?.(thisEthersSigner);

        try {
          // Create encrypted inputs for each field
          const inputSteps = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputSteps.add32(activity.steps);
          const encSteps = await inputSteps.encrypt();

          const inputDistance = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputDistance.add32(activity.distance);
          const encDistance = await inputDistance.encrypt();

          const inputDuration = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputDuration.add32(activity.duration);
          const encDuration = await inputDuration.encrypt();

          const inputCalories = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputCalories.add32(activity.calories);
          const encCalories = await inputCalories.encrypt();

          const inputHeartRate = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputHeartRate.add16(activity.heartRate);
          const encHeartRate = await inputHeartRate.encrypt();

          const inputActivityType = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          inputActivityType.add8(activity.activityType);
          const encActivityType = await inputActivityType.encrypt();

          if (isStale()) {
            setMessage("Activity submission cancelled");
            return;
          }

          setMessage("Submitting encrypted activity to blockchain...");

          // Call contract
          const tx: ethers.TransactionResponse = await thisContract.submitActivity(
            encSteps.handles[0],
            encSteps.inputProof,
            encDistance.handles[0],
            encDistance.inputProof,
            encDuration.handles[0],
            encDuration.inputProof,
            encCalories.handles[0],
            encCalories.inputProof,
            encHeartRate.handles[0],
            encHeartRate.inputProof,
            encActivityType.handles[0],
            encActivityType.inputProof
          );

          setMessage(`Waiting for transaction: ${tx.hash.substring(0, 10)}...`);

          const receipt = await tx.wait();

          setMessage(`Activity submitted successfully! Status: ${receipt?.status}`);

          if (isStale()) {
            setMessage("Activity submission result ignored (stale)");
            return;
          }

          // Reload profile to get updated stats
          loadUserProfile();
        } catch (error: any) {
          setMessage(`Activity submission failed: ${error.message || error}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      fheFitRank.address,
      fheFitRank.abi,
      instance,
      chainId,
      sameChain,
      sameSigner,
      loadUserProfile,
    ]
  );

  // Decrypt Stats
  const decryptStats = useCallback(() => {
    if (isDecryptingRef.current || !encryptedScoreHandle) {
      return;
    }

    if (!fheFitRank.address || !instance || !ethersSigner) {
      return;
    }

    if (encryptedScoreHandle === ethers.ZeroHash) {
      setDecryptedStats({ totalScore: BigInt(0), activityCount: BigInt(0) });
      return;
    }

    const thisChainId = chainId;
    const thisContractAddress = fheFitRank.address;
    const thisEthersSigner = ethersSigner;
    const thisScoreHandle = encryptedScoreHandle;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Starting decryption...");

    const run = async () => {
      const isStale = () =>
        thisContractAddress !== contractRef.current?.address ||
        !sameChain.current?.(thisChainId) ||
        !sameSigner.current?.(thisEthersSigner);

      try {
        const sig: FhevmDecryptionSignature | null =
          await FhevmDecryptionSignature.loadOrSign(
            instance,
            [fheFitRank.address as `0x${string}`],
            ethersSigner,
            fhevmDecryptionSignatureStorage
          );

        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }

        if (isStale()) {
          setMessage("Decryption cancelled (stale)");
          return;
        }

        setMessage("Decrypting score...");

        const res = await instance.userDecrypt(
          [{ handle: thisScoreHandle, contractAddress: thisContractAddress }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        if (isStale()) {
          setMessage("Decryption result ignored (stale)");
          return;
        }

        const decryptedScore = res[thisScoreHandle];
        const scoreAsBigInt = typeof decryptedScore === 'bigint' 
          ? decryptedScore 
          : BigInt(decryptedScore.toString());
        
        setDecryptedStats({
          totalScore: scoreAsBigInt,
          activityCount: userProfile?.activityCount || BigInt(0),
        });

        setMessage(`Decryption complete! Total Score: ${decryptedScore}`);
      } catch (error: any) {
        setMessage(`Decryption failed: ${error.message || error}`);
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [
    fhevmDecryptionSignatureStorage,
    ethersSigner,
    fheFitRank.address,
    instance,
    encryptedScoreHandle,
    chainId,
    sameChain,
    sameSigner,
    userProfile,
  ]);

  const canDecrypt = useMemo(() => {
    return (
      fheFitRank.address &&
      instance &&
      ethersSigner &&
      !isDecrypting &&
      encryptedScoreHandle &&
      encryptedScoreHandle !== ethers.ZeroHash
    );
  }, [
    fheFitRank.address,
    instance,
    ethersSigner,
    isDecrypting,
    encryptedScoreHandle,
  ]);

  return {
    contractAddress: fheFitRank.address,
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
  };
};

