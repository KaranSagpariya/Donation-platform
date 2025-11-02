import { Identity } from "@semaphore-protocol/identity";

const STORAGE_KEY = "zkp-donations/identity";

export function createIdentity() {
  return new Identity();
}

export function loadIdentity(): Identity | null {
  const serialized = localStorage.getItem(STORAGE_KEY);
  if (!serialized) {
    return null;
  }

  try {
    return Identity.import(serialized);
  } catch (error) {
    console.warn("Failed to import identity from storage", error);
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveIdentity(identity: Identity) {
  localStorage.setItem(STORAGE_KEY, identity.export());
}

export function clearIdentity() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getIdentityCommitment(identity: Identity) {
  return identity.commitment.toString();
}

