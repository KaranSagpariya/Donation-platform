import { promises as fs } from "node:fs";
import path from "node:path";

import { Project, maybeGetSnarkArtifacts } from "@zk-kit/artifacts";
import { zKey } from "snarkjs";

const MERKLE_TREE_DEPTH = 16;
const ARTIFACT_VERSION = "4.13.0";

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function writeJson(filePath: string, data: unknown) {
  const json = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, json, "utf8");
}

async function main() {
  const repoRoot = path.resolve(__dirname, "..", "..");
  const clientCircuitsDir = path.resolve(repoRoot, "client/public/circuits");
  const serverCircuitsDir = path.resolve(repoRoot, "server/circuits");

  await Promise.all([ensureDir(clientCircuitsDir), ensureDir(serverCircuitsDir)]);

  const snarkArtifacts = await maybeGetSnarkArtifacts(Project.SEMAPHORE, {
    parameters: [MERKLE_TREE_DEPTH],
    version: ARTIFACT_VERSION,
  });

  const wasmTarget = path.join(clientCircuitsDir, "semaphore.wasm");
  const zkeyTarget = path.join(clientCircuitsDir, `semaphore_${MERKLE_TREE_DEPTH}.zkey`);

  await Promise.all([
    fs.copyFile(snarkArtifacts.wasm, wasmTarget),
    fs.copyFile(snarkArtifacts.zkey, zkeyTarget),
  ]);

  const verificationKey = await zKey.exportVerificationKey(snarkArtifacts.zkey);
  const verificationKeyPath = path.join(serverCircuitsDir, "verification_key.json");
  await writeJson(verificationKeyPath, verificationKey);

  console.log("Semaphore artifacts downloaded:");
  console.log(`- wasm: ${wasmTarget}`);
  console.log(`- zkey: ${zkeyTarget}`);
  console.log(`- verification key: ${verificationKeyPath}`);
}

main().catch((error) => {
  console.error("Failed to fetch Semaphore artifacts", error);
  process.exit(1);
});

