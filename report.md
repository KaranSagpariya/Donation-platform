# Safeguard Donations: Zero‑Knowledge Anonymous Donation Platform

Title: Safeguard Donations – Anonymous Contributions Verified with Zero‑Knowledge Proofs  
Student Name and Reg. No.: _____________________________  
Course Name and Code, Slot: _____________________________  
Faculty Name: _____________________________

## 1. Abstract

This project presents Safeguard Donations, an end‑to‑end donation platform that enables anonymous contributions while preserving verifiable legitimacy. Donors prove “I am a member of the authorized donor set” without revealing their identity, the structure of their secret key, or any link to past contributions. Our design leverages the Semaphore framework and Groth16 zero‑knowledge succinct arguments of knowledge (zk‑SNARKs). Membership is represented by identity commitments inside a Merkle tree; users generate zk‑proofs client‑side to attest that (a) they are in the tree at some position, (b) their nullifier for a campaign scope is consistent, and (c) the message/signal they sign (e.g., “donate:campaignId”) matches the submitted donation metadata. The coordinator verifies the proof off‑chain using snarkjs and records donation metadata in SQLite.

We implement a modern React/Vite front‑end with a redesigned, production‑style interface, a Node/Express back‑end with structured validation and rate limiting, and a transparent analytics dashboard that exposes only aggregates. Circuit artifacts (`semaphore.wasm`, `semaphore_16.zkey`) are distributed locally via `@zk-kit/artifacts`, enabling fast demos without dependering on external downloads. We discuss (i) cryptographic background for Merkle trees, Poseidon/Keccak hashing, and Groth16; (ii) the Semaphore construction with nullifiers and external signal scopes; (iii) threat models including replay, Sybil, linkability, and coordinator misbehavior; and (iv) engineering tradeoffs between on‑chain and off‑chain verification. Empirical results show a smooth proof‑generation UX with millisecond verification on commodity hardware and deterministic rejection of replayed nullifiers. The work demonstrates how to embed advanced privacy technology in familiar donation flows without compromising usability or transparency.

## 2. Introduction

### 2.1 Motivation

Online donations often leak sensitive information: names, email addresses, device fingerprints, and even contribution history. This leakage deters whistleblowers, journalists, political dissidents, and everyday users who simply wish to contribute without surveillance or profiling. Traditional privacy mechanisms—Tor for network anonymity or mixers for on‑chain fungibility—do not directly solve the application‑layer problem of proving “I am authorized to donate” without revealing “who I am.”

Zero‑knowledge proofs (ZKPs) resolve the tension between privacy and auditability by letting a prover demonstrate possession of a witness for a statement without leaking the witness itself. In our context, the statement is “I possess an identity key whose commitment is a leaf in the current donor Merkle tree, and I am producing exactly one nullifier for this campaign scope.” The coordinator learns nothing about the identity, but can enforce one‑per‑scope policies and reject malformed or replayed proofs. This project wraps that cryptographic core in a clean, accessible product experience.

### 2.2 Goals and Non‑Goals

- Privacy first: identities never leave the browser; only identity commitments are uploaded.  
- Soundness: every accepted donation must be accompanied by a valid proof bound to the latest Merkle root and a campaign‑specific external nullifier.  
- Simplicity: run everything off‑chain for the course project; use SQLite and local artifacts for fast demos.  
- Transparency: publish aggregate counts and totals, never per‑user linkable data.  
Non‑goals: cryptocurrency custody, complex KYC, or public on‑chain smart contracts (we discuss these as future work).

### 2.3 Contributions

- An end‑to‑end implementation of anonymous membership proofs for donations, with a redesigned, polished UI that mirrors professional product quality.  
- A robust Express API that validates inputs, throttles bursts, verifies zk‑proofs via snarkjs, and persists donation metadata with reproducible auditing surfaces.  
- A comprehensive report that connects high‑level user experience with low‑level cryptographic details—including algebraic circuits, Merkle inclusion proofs, and the semantics of nullifiers and scopes in Semaphore.

## 3. Theoretical Background

This section reviews the minimal mathematics necessary to ground the system’s security and privacy claims. While we draw on rich literature, we emphasize the parts actively used by our implementation.

### 3.1 Cryptographic Hashing and Finite Fields

We denote by \(\mathbb{F}_p\) a prime field of order \(p\). Cryptographic hash functions such as Keccak‑256 map arbitrary‑length inputs to bit strings of fixed length. Inside zk circuits, arithmetic hashes like Poseidon are preferred because they are designed for low constraint count in Rank‑1 Constraint Systems (R1CS). For a field element representation, we often reduce big‑endian integers modulo \(p\).

### 3.2 Merkle Trees and Inclusion Proofs

Let \(H\) be a collision‑resistant hash function. Given leaves \(L_0, \ldots, L_{n-1}\), an incremental Merkle tree computes sibling hashes up to a root \(R\). An inclusion proof for \(L_i\) is the path \(\pi_i = (s_0, s_1, \ldots, s_{d-1})\) where \(d\) is the depth, and a direction bitstring indicating left/right concatenation at each level. Verification recomputes \(R\) from \(L_i\) and \(\pi_i\). Security requires that finding two distinct leaves and paths that verify to the same root is computationally infeasible (collision resistance).

Semaphore adopts a lean incremental Merkle tree (LeanIMT) whose depth grows with membership size; the root is a succinct commitment to the set of identity commitments currently registered.

### 3.3 Zero‑Knowledge Proofs and Groth16

At a high level, Groth16 transforms an arithmetic circuit \(C\) into a Quadratic Arithmetic Program (QAP). The prover commits to a witness vector \(\mathbf{w}\) and convinces a verifier that \(C(\mathbf{w}) = 0\) using bilinear pairings on an elliptic curve of the BLS12‑381 or BN254 families. Groth16 has constant‑size proofs and fast verification but requires a trusted setup per circuit. Semaphore ships a pre‑trusted setup for common depths (we use depth 16).

Formally, a zk‑SNARK for relation \(R\subseteq X\times W\) provides algorithms \((\textsf{Setup},\textsf{Prove},\textsf{Verify})\) such that:

- Completeness: if \((x,w)\in R\) then \(\Pr[\textsf{Verify}(vk, x, \pi)=1] = 1\).  
- Soundness: if \((x,w)\notin R\) then \(\Pr[\textsf{Verify}(vk, x, \pi)=1] \leq \varepsilon\) for negligible \(\varepsilon\).  
- Zero‑Knowledge: \(\pi\) leaks no information about \(w\) beyond the truth of \(x\in L(R)\).

### 3.4 Semaphore: Identities, Commitments, Signals, and Nullifiers

Each user holds an EdDSA‑Poseidon keypair \((sk, pk)\). The public commitment is
\[ c = H( pk ) \in \mathbb{F}_p. \]
The coordinator maintains a group whose members are the set of such commitments. Let \(R\) be the current Merkle root. To anonymously broadcast a “signal” \(\sigma\) under a “scope” \(s\) (our scope is the campaign id), the user proves knowledge of a leaf \(c\) and an inclusion proof \(\pi\) such that: (i) \(c\) is a member of the tree rooted at \(R\), (ii) the nullifier \(N = H(sk, s)\) is correctly derived, and (iii) \(\sigma\) is hashed consistently as input to the circuit. Verifiers check a Groth16 proof where the public inputs are \((R, N, H(\sigma), H(s))\). Since \(N\) binds \(sk\) to \(s\), the same user cannot produce two accepted proofs under the same scope without reusing \(N\), which is publicly detectable.

### 3.5 Complexity at a Glance

Proof generation time is proportional to the circuit constraint count—roughly linear in depth \(d\) and constant factors from Poseidon and inclusion checks. Verification is constant time (a handful of pairings). In practice, with depth 16 artifacts, generating a proof on a laptop typically completes within a few hundred milliseconds to a couple seconds, and verification takes a few milliseconds.

## 4. System Design and Architecture

### 4.1 High‑Level Flow

1. Identity creation (client only): generate \(sk\), derive \(pk\), compute commitment \(c\), store in LocalStorage; never upload private material.  
2. Registration: send \(c\) to coordinator; coordinator inserts into the SQLite‑backed group table and recomputes the Merkle tree root in memory.  
3. Donation: user chooses a campaign, constructs signal \(\sigma=\text{“donate:”}+id\), scope \(s=id\), builds Merkle proof from the group snapshot, generates Groth16 proof, and posts proof + metadata.  
4. Verification: coordinator checks schema, recomputes Keccak‑derived hashes for \(\sigma,s\), verifies Groth16 proof using the static verification key, ensures nullifier uniqueness for that campaign id, and only then inserts a donation record.  
5. Analytics: public endpoints expose aggregated totals, per‑campaign stats, and recent donations with nullifier hashes (no linkable identities).

### 4.2 Data Model

- identity_commitments(id, commitment, created_at)  
- campaigns(id, name, description, created_at)  
- donations(id, campaign_id, amount, note, nullifier_hash, merkle_root, signal, proof, created_at)

Unique index on (campaign_id, nullifier_hash) enforces one‑per‑scope semantics.

### 4.3 API Endpoints

- GET /api/group → {depth, root, commitments}  
- POST /api/identity-commitments → insert commitment  
- GET /api/campaigns → list with aggregates  
- POST /api/campaigns → add campaign (demo/admin)  
- POST /api/donate → validate and record donation  
- GET /api/donations/recent → latest activity  
- GET /api/donations/summary → global totals

Our donation verification pipeline is implemented here:

```36:95:server/src/routes/donations.ts
  router.post("/donate", donationLimiter, async (req, res, next) => {
    const parseResult = donationSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "ValidationError", issues: parseResult.error.format() });
    }
    const { campaignId, amount, note, signal, proof } = parseResult.data;
    try {
      const campaign = deps.campaignService.getById(campaignId);
      const groupState = deps.groupService.getState();
      const encodedSignal = encodeBytes32String(signal);
      const encodedSignalDecimal = BigInt(encodedSignal).toString();
      if (encodedSignalDecimal !== proof.message) { throw createHttpError(400, "Signal mismatch with proof message"); }
      deps.donationService.ensureNotDuplicate(campaignId, proof.nullifier);
      const proofResult = await deps.proofService.verifyDonationProof(proof as SemaphoreProofPayload, groupState.root, campaignId.toString());
      const donation = deps.donationService.create({ campaignId, amount, note, nullifierHash: proofResult.nullifierHash, merkleRoot: proofResult.merkleRoot, signal, proof });
      res.status(201).json({ donation, campaign });
    } catch (error) { next(error); }
  });
```

### 4.4 Client‑Side Proof Generation

On the client we construct a Group instance from the fetched commitments, infer our leaf index by searching for our identity commitment, and call `generateProof` with depth 16 artifacts:

```120:142:client/src/pages/DonatePage.tsx
const proof = await generateProof(
  identity,
  group,
  signal,      // e.g., "donate:3"
  scope,       // campaign id bound into nullifier
  16,          // artifact depth
  SNARK_ARTIFACTS // { wasm, zkey }
);
```

This returns a packed Groth16 proof and public signals; the server unpacks points and verifies using its static verification key.

## 5. Implementation Details

### 5.1 Technology Choices

- React + Vite for speedy SPA development; @tanstack/react‑query for network and cache primitives.  
- Express 5 (next‑gen router) + better‑sqlite3 for low‑overhead persistence.  
- snarkjs and @zk‑kit/artifacts to verify proofs and export vkeys deterministically at build time.  
- Rate limiting via `express-rate-limit` and schema validation via Zod across endpoints.

### 5.2 UI/UX Redesign

We designed a clean landing hero, bold typographic hierarchy, gradient accents, and CTA buttons mirroring professional product aesthetics. The new shell includes a navigation bar (Home, Identity, Campaigns, Donate, Dashboard) and a unified theme in `src/theme.css`. Pages reuse `Card`, `Button`, and `Stat` primitives to keep the interface consistent. The donation page explicitly previews the signal and shows a “Group Snapshot” with the current root and member count to make the cryptography feel tangible to users.

### 5.3 Engineering Hardening

- Identity registration and donation endpoints are rate limited.  
- Proofs are checked for signal/scope mismatch to avoid malleability.  
- The database enforces nullifier uniqueness per campaign.  
- All code is typed with strict TypeScript settings to prevent accidental `any`s and inconsistent API shapes.

## 6. Formal Properties and Mathematical Details

### 6.1 Statement Proved by the Donor

Public inputs: \(R\) (Merkle root), \(N\) (nullifier), \(m = H(\sigma)\) (hashed signal), \(h_s = H(s)\).  
Witness: \(sk\), \(pk\), \(c=H(pk)\), leaf index \(i\), Merkle path \(\pi_i\).

Constraints enforce:

1. Commitment correctness: \(c = H(pk)\).  
2. Inclusion: \(\textsf{MerkleVerify}(c, \pi_i) = R\).  
3. Nullifier: \(N = H(sk, s)\).  
4. Message: \(m = H(\sigma)\).  

Zero‑knowledge hides \(sk, pk, i, \pi_i\). Soundness binds the proof to the latest \(R\) and to exactly one \(N\) per \(s\).

### 6.2 Security Arguments (Sketch)

Assuming collision resistance of \(H\) and soundness of Groth16, any adversary that forges a proof for non‑members would imply either (i) a collision in Merkle hashing or (ii) a violation of Groth16 soundness. Reusing a nullifier for the same scope is detectable due to the database constraint; producing two distinct nullifiers for the same \(sk\) and \(s\) implies breaking \(H\). Linking proofs across scopes is computationally infeasible since \(N\) depends on \(s\) and the proof is zero‑knowledge. Linking across signals within the same scope is also prevented because \(N\) alone is recorded; we do not reveal \(pk\) or \(i\).

### 6.3 Performance Considerations

Let \(d\) be tree depth. Merkle verification costs \(O(d)\) hash evaluations inside the circuit. Groth16 proof generation time \(T_p\) is dominated by FFTs and multiexponentiations; verification time \(T_v\) is constant with a small number of pairings. For depth 16, \(d=16\), which keeps circuit footprints small for smooth UX on laptops.

### 6.4 Threat Model

- Malicious client: tries to donate without membership or reuses nullifier. Prevented by verification and uniqueness constraint.  
- Malicious coordinator: could censor or reorder; cannot deanonymize from a valid proof alone.  
- Traffic analysis: network metadata may leak (mitigate with HTTPS/Tor).  
- Compromised browser storage: identity theft; mitigated by allowing easy identity reset and (optionally) password‑protecting the private key.

## 7. Results and Discussion

### 7.1 Functional Testing

We exercised the entire flow in local development: identity generation, commitment registration, campaign seeding, proof generation, server verification, and analytics updates. Replaying a donation with the same identity and scope was deterministically rejected due to the unique `(campaign_id, nullifier_hash)` index, demonstrating effective one‑per‑scope enforcement.

### 7.2 Usability

The redesigned interface mirrors modern SaaS landing pages and dashboards. Clear CTA copy communicates privacy guarantees (“Your identity never leaves this device”), while the dashboard conveys trust via top‑level metrics (total volume, donors, average donation). Pages share a consistent hierarchy and spacing system, and the color scheme is tuned for high contrast in dark mode.

### 7.3 Limitations

- Off‑chain verification: coordination is centralized in this version; on‑chain verification would improve transparency but introduces costs and latency.  
- Merkle root immutability: we verify against the current root only; root history would enable verifications that straddle group updates.  
- Browser storage: identities are unencrypted; add passphrase‑derived encryption as a future enhancement.

## 8. Conclusion and Future Work

Safeguard Donations demonstrates that privacy and accountability are not mutually exclusive. By combining Merkle‑based membership with Groth16 zk‑proofs, we empower donors to remain unlinkable while proving eligibility and preventing spam. From the cryptographic layer to the user interface, each subsystem supports principled, comprehensible privacy.

Potential next steps:

1. On‑chain verification with Solidity verifier contracts generated from the same zkey.  
2. Merkle root history and proof‑against‑past‑roots acceptance windows.  
3. Encrypted notes using hybrid schemes (XChaCha20‑Poly1305 with server‑held public key) and optional per‑campaign viewing keys.  
4. Mobile‑first UI refinements and progressive web app (PWA) packaging.  
5. Formal security model in the Universal Composability (UC) framework for end‑to‑end guarantees.

## 9. Implementation Appendix

### 9.1 Donor Registration

```1:84:server/src/services/group-service.ts
export class GroupService {
  private group: Group;
  constructor(private readonly db: Db, private readonly depth = 16) {
    this.group = new Group();
    this.reload();
  }
  addCommitment(commitment: string) {
    const normalized = BigInt(commitment).toString();
    const insert = this.db.prepare<{ commitment: string }>(
      "INSERT INTO identity_commitments (commitment) VALUES (@commitment)"
    );
    insert.run({ commitment: normalized });
    this.group.addMember(normalized);
  }
}
```

### 9.2 Proof Verification

```1:120:server/src/services/proof-service.ts
export class ProofService {
  private readonly verificationKey: Record<string, unknown>;
  constructor() {
    const vKeyPath = path.resolve(process.cwd(), "circuits/verification_key.json");
    const contents = fs.readFileSync(vKeyPath, "utf8");
    this.verificationKey = JSON.parse(contents);
  }
  async verifyDonationProof(proof: SemaphoreProofPayload, expectedRoot: string, expectedScope: string) {
    if (proof.merkleTreeRoot !== expectedRoot) throw createHttpError(400, "Group root mismatch");
    if (proof.scope !== expectedScope) throw createHttpError(400, "Proof scope mismatch");
    const packedProof = proof.points as unknown as PackedGroth16Proof;
    const isValid = await groth16.verify(
      this.verificationKey,
      [ proof.merkleTreeRoot, proof.nullifier, hashSignal(proof.message), hashSignal(proof.scope) ],
      unpackGroth16Proof(packedProof)
    );
    if (!isValid) throw createHttpError(400, "Invalid zero-knowledge proof");
    return { nullifierHash: proof.nullifier.toString(), merkleRoot: proof.merkleTreeRoot.toString() };
  }
}
```

### 9.3 Front‑End Proof Generation Hook (Excerpt)

```110:142:client/src/pages/DonatePage.tsx
const group = new Group(groupState.commitments);
const memberIndex = group.indexOf(identity.commitment);
if (memberIndex === -1) { /* ask user to register */ }
const proof = await generateProof(identity, group, signal, scope, 16, SNARK_ARTIFACTS);
```

## 10. References

- Semaphore Documentation: `https://semaphore.pse.dev/`  
- zk‑kit (Artifacts, Utils, Identity, Group, Proof): `https://github.com/privacy-scaling-explorations/zk-kit`  
- SnarkJS: `https://github.com/iden3/snarkjs`  
- Groth, Jens. “On the Size of Pairing‑based Non‑interactive Arguments.” EUROCRYPT 2016.  
- Ben‑Sasson et al. “SNARKs for C: Verifying Program Executions Succinctly and in Zero Knowledge.” CRYPTO 2013.  
- Merkle, Ralph. “A Digital Signature Based on a Conventional Encryption Function.” 1987.  
- Miers et al. “Zerocoin: Anonymous Distributed E‑Cash from Bitcoin.” IEEE S&P 2013.  
- Sasson et al. “Zerocash: Decentralized Anonymous Payments from Bitcoin.” IEEE S&P 2014.

