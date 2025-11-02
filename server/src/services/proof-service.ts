import fs from "node:fs";
import path from "node:path";

import { unpackGroth16Proof } from "@zk-kit/utils";
import type { PackedGroth16Proof } from "@zk-kit/utils";
import { keccak256, toBeHex } from "ethers";
import { groth16 } from "snarkjs";
import type { NumericString } from "snarkjs";

import { createHttpError } from "../utils/http-error";

export interface SemaphoreProofPayload {
  merkleTreeDepth: number;
  merkleTreeRoot: NumericString;
  nullifier: NumericString;
  message: NumericString;
  scope: NumericString;
  points: string[];
}

const MERKLE_TREE_DEPTH = 16;

function hashSignal(value: NumericString): string {
  return (BigInt(keccak256(toBeHex(BigInt(value), 32))) >> 8n).toString();
}

export class ProofService {
  private readonly verificationKey: Record<string, unknown>;

  constructor() {
    const vKeyPath = path.resolve(process.cwd(), "circuits/verification_key.json");
    if (!fs.existsSync(vKeyPath)) {
      throw new Error("Verification key not found. Run npm run fetch:circuits first.");
    }

    const contents = fs.readFileSync(vKeyPath, "utf8");
    this.verificationKey = JSON.parse(contents) as Record<string, unknown>;
  }

  async verifyDonationProof(
    proof: SemaphoreProofPayload,
    expectedRoot: string,
    expectedScope: string
  ) {
    if (proof.merkleTreeDepth !== MERKLE_TREE_DEPTH) {
      throw createHttpError(400, `Unsupported merkle tree depth ${proof.merkleTreeDepth}`);
    }

    if (proof.merkleTreeRoot !== expectedRoot) {
      throw createHttpError(400, "Group root mismatch. Refresh group state and retry.");
    }

    if (proof.scope !== expectedScope) {
      throw createHttpError(400, "Proof scope does not match campaign");
    }

    const packedProof = proof.points as unknown as PackedGroth16Proof;

    const isValid = await groth16.verify(
      this.verificationKey,
      [
        proof.merkleTreeRoot,
        proof.nullifier,
        hashSignal(proof.message),
        hashSignal(proof.scope),
      ],
      unpackGroth16Proof(packedProof)
    );

    if (!isValid) {
      throw createHttpError(400, "Invalid zero-knowledge proof");
    }

    return {
      nullifierHash: proof.nullifier.toString(),
      merkleRoot: proof.merkleTreeRoot.toString(),
    };
  }
}

export function createProofService() {
  return new ProofService();
}

