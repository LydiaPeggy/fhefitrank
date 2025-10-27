// Simplified version - stores in memory for this implementation
type FhevmStoredPublicKey = {
  publicKeyId: string;
  publicKey: Uint8Array;
};

type FhevmStoredPublicParams = {
  publicParamsId: string;
  publicParams: Uint8Array;
};

type FhevmInstanceConfigPublicKey = {
  data: Uint8Array | null;
  id: string | null;
};

type FhevmInstanceConfigPublicParams = {
  "2048": {
    publicParamsId: string;
    publicParams: Uint8Array;
  };
};

// In-memory storage (simplified)
const publicKeyStore = new Map<string, FhevmStoredPublicKey>();
const paramsStore = new Map<string, FhevmStoredPublicParams>();

export async function publicKeyStorageGet(aclAddress: `0x${string}`): Promise<{
  publicKey?: FhevmInstanceConfigPublicKey;
  publicParams: FhevmInstanceConfigPublicParams | null;
}> {
  const storedPublicKey = publicKeyStore.get(aclAddress);
  const storedPublicParams = paramsStore.get(aclAddress);

  const publicKeyData = storedPublicKey?.publicKey;
  const publicKeyId = storedPublicKey?.publicKeyId;
  const publicParams = storedPublicParams
    ? {
        "2048": storedPublicParams,
      }
    : null;

  let publicKey: FhevmInstanceConfigPublicKey | undefined = undefined;

  if (publicKeyId && publicKeyData) {
    publicKey = {
      id: publicKeyId,
      data: publicKeyData,
    };
  }

  return {
    ...(publicKey !== undefined && { publicKey }),
    publicParams,
  };
}

export async function publicKeyStorageSet(
  aclAddress: `0x${string}`,
  publicKey: FhevmStoredPublicKey | null,
  publicParams: FhevmStoredPublicParams | null
) {
  if (publicKey) {
    publicKeyStore.set(aclAddress, publicKey);
  }

  if (publicParams) {
    paramsStore.set(aclAddress, publicParams);
  }
}


