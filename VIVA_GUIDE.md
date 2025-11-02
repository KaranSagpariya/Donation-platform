# VIVA GUIDE: Safeguard Donations - Zero-Knowledge Anonymous Donation Platform

## 📋 Project Overview

**Project Name:** Safeguard Donations  
**Technology:** Zero-Knowledge Proofs (zk-SNARKs) using Semaphore Protocol  
**Purpose:** Anonymous donation platform with cryptographic verification

---

## 🎯 Key Files to Show Your Teacher During Viva

### **MUST SHOW - Critical Implementation Files:**

1. **`METHODOLOGY.md`** ⭐⭐⭐
   - Complete mathematical foundation
   - All formulas and algorithms
   - Security proofs and guarantees

2. **`server/src/services/proof-service.ts`** ⭐⭐⭐
   - Groth16 proof verification
   - Zero-knowledge verification logic
   - Core cryptographic operations

3. **`server/src/services/group-service.ts`** ⭐⭐⭐
   - Merkle tree management
   - Identity commitment handling
   - Group state operations

4. **`client/src/pages/DonatePage.tsx`** ⭐⭐⭐
   - Client-side proof generation
   - User interaction flow
   - Integration with Semaphore protocol

5. **`server/src/routes/donations.ts`** ⭐⭐
   - Donation submission endpoint
   - Validation pipeline
   - Security checks

6. **`server/src/services/donation-service.ts`** ⭐⭐
   - Database operations
   - Nullifier uniqueness enforcement
   - Statistics aggregation

7. **`server/migrations/001_init.sql`** ⭐
   - Database schema
   - Unique constraints for one-per-scope

---

## 🔢 Mathematical Formulas Used

### 1. **Identity Commitment**
```
c = Poseidon(pk)
pk = EdDSA_KeyGen(sk)

Where:
- sk: secret key (32 random bytes)
- pk: public key from EdDSA
- c: identity commitment ∈ 𝔽_p
- 𝔽_p: finite field of curve BN254/BLS12-381
```

### 2. **EdDSA Key Generation**
```
Private scalar: s = H(sk)[0:32]
Public point: pk = s · G

Where:
- G: base point (generator)
- H: SHA-512 hash
- ·: scalar multiplication on elliptic curve
```

### 3. **Poseidon Hash Function**
```
For each round:
state = (state + round_constants)³ mod p
state = M · state

Poseidon_Hash(x) = R_rounds(S_boxes(x))

Where:
- R_rounds: multiple permutation rounds
- S_boxes: S-box substitution (non-linear)
- M: sparse matrix over 𝔽_p
- p ≈ 2^254 (prime modulus)
```

### 4. **Merkle Tree Construction**
```
For depth d, leaves L_0, ..., L_{n-1}:

At each level l:
parent = Poseidon(left || right)

Root R = tree[0][0]

Height: d = ⌈log₂(n)⌉
Max capacity: 2^d members (for d=16: 65,536)
```

### 5. **Merkle Inclusion Proof Verification**
```
Verification formula:
R' = H(H(...H(c || s₀) || s₁) || ... || s_{d-1})

Where:
- c: leaf commitment
- sⱼ: sibling hashes at level j
- d: tree depth

Security: Pr[false positive] ≤ 2^{-λ} where λ ≥ 128
```

### 6. **Nullifier Generation**
```
N = Poseidon(sk, s)

Where:
- sk: secret key
- s: scope (campaign ID)
- N: nullifier ∈ 𝔽_p

Properties:
- Deterministic: same (sk, s) → same N
- One-way: N → sk is infeasible
- Unlinkable: N₁ ≠ N₂ for different scopes
```

### 7. **Signal Hashing (Keccak-256)**
```
m = Keccak256(σ) mod p

Where:
- σ: signal string (e.g., "donate:3")
- m: hashed message ∈ 𝔽_p
- p: curve prime modulus

Keccak-256 uses sponge construction:
state = Keccak_f[1600](bytes || padding)
output = state[0:256]
```

### 8. **Groth16 zk-SNARK**

#### Proof Generation:
```
QAP Conversion:
C(x) = 0 ⟺ ∃ w: A(x)·B(x) = C(x)·D(x)

Polynomial Evaluation:
A(τ) = Σᵢ wᵢ · Aᵢ(τ)
B(τ) = Σᵢ wᵢ · Bᵢ(τ)

Proof Points:
A = [A(τ)]₁ = A(τ) · G₁
B = [B(τ)]₂ = B(τ) · G₂
C = (A · B - α · β - L(τ)) / δ

Proof size: ~256 bytes (64 + 128 + 64)
```

#### Proof Verification:
```
Pairing Verification:
e(A, B) == e(α, β) · e([x₁, x₂, ..., xₙ] + C, γ)

Or simplified:
e(A, B) · e(-α, β) · e(-(Σᵢ xᵢ·vk.Xᵢ + C), γ) == 1

Where:
- e(·, ·): bilinear pairing
- vk.Xᵢ: verification key commitments
- Public inputs: [R, N, H(σ), H(s)]

Verification time: O(1) ≈ 5-10ms
```

### 9. **Circuit Constraints**
```
1. Commitment correctness: c == Poseidon(pk)
2. Merkle inclusion: MerkleVerify(c, π, R) == true
3. Nullifier: N == Poseidon(sk, s)
4. Message: m == Keccak256(σ)
5. Scope: h_s == Keccak256(s)

Public inputs: [R, N, m, h_s]
Private witnesses: [c, pk, sk, π, leaf_index]
```

### 10. **Security Guarantees**
```
Soundness:
Pr[Verify(vk, x, π) = 1 | x ∉ L(R)] ≤ negl(λ)

Zero-Knowledge:
View(Prover(x, w)) ≈ View(Simulator(x))

One-Per-Scope:
∀ campaign_id, nullifier: COUNT(donations) ≤ 1

Unlinkability:
I(N₁; N₂ | s₁, s₂) ≈ 0
(conditional mutual information ≈ 0)
```

---

## 📁 Detailed File Explanations

### **1. METHODOLOGY.md**
**Purpose:** Complete theoretical and mathematical foundation  
**Contains:**
- Problem statement and challenges
- System architecture diagrams
- 8 detailed modules with algorithms
- All cryptographic formulas
- Security proofs and guarantees
- Performance characteristics
- Threat model analysis

**Key Sections:**
- 3.3.1: Identity Generation (EdDSA, Poseidon)
- 3.3.2: Merkle Trees (construction, proofs)
- 3.3.3: Nullifiers (one-way hashing)
- 3.3.4: Signal Hashing (Keccak)
- 3.3.5: Groth16 Proof Generation
- 3.3.6: Proof Verification (pairings)
- 3.3.7: Donation Pipeline (end-to-end)
- 3.3.8: Statistics Aggregation

---

### **2. report.md**
**Purpose:** Academic project report  
**Contains:**
- Abstract and introduction
- Theoretical background
- System design and architecture
- Implementation details
- Results and discussion
- Conclusion and future work
- References

**Focus Areas:**
- Mathematically rigorous exposition
- Security model
- Threat analysis
- Performance measurements
- Limitations and extensions

---

### **3. server/src/services/proof-service.ts** ⭐⭐⭐
**Purpose:** Verify zero-knowledge proofs  
**Key Functions:**

```typescript
class ProofService {
  constructor() {
    // Loads verification key from circuits/verification_key.json
    this.verificationKey = JSON.parse(contents);
  }

  async verifyDonationProof(proof, expectedRoot, expectedScope) {
    // 1. Check depth matches (16)
    // 2. Verify Merkle root matches current group state
    // 3. Verify scope matches campaign ID
    // 4. Hash signal: Keccak256 → field element
    // 5. Call groth16.verify with:
    //    - verification key
    //    - public inputs: [R, N, H(σ), H(s)]
    //    - unpacked proof points
    // 6. Return validation result
  }
}
```

**Important:**
- Uses `snarkjs` groth16 for verification
- Enforces signal/scope consistency
- Prevents proof malleability
- Returns nullifier hash for DB storage

---

### **4. server/src/services/group-service.ts** ⭐⭐⭐
**Purpose:** Manage Merkle tree of identity commitments  
**Key Functions:**

```typescript
class GroupService {
  private group: Group; // @semaphore-protocol/group

  reload() {
    // Fetch all commitments from database
    // Build Merkle tree: new Group(commitments)
  }

  addCommitment(commitment: string) {
    // 1. Normalize: BigInt(commitment).toString()
    // 2. Insert into identity_commitments table
    // 3. Add to in-memory tree: group.addMember()
  }

  getState() {
    return {
      depth: Math.max(group.depth, 16),
      root: group.root.toString(),
      size: group.size,
      commitments: group.members.map(m => m.toString())
    };
  }
}
```

**Database Table:**
```sql
CREATE TABLE identity_commitments (
  id INTEGER PRIMARY KEY,
  commitment TEXT NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

### **5. client/src/pages/DonatePage.tsx** ⭐⭐⭐
**Purpose:** Client-side donation flow with ZK proofs  
**Key Flow:**

```typescript
const handleSubmit = async () => {
  // 1. Load identity from localStorage
  // 2. Fetch group state (commitments + root)
  // 3. Build Group instance: new Group(commitments)
  // 4. Find member index: group.indexOf(identity.commitment)
  // 5. Generate signal: "donate:" + campaignId
  // 6. Set scope: campaignId.toString()
  // 7. Generate proof:
  const proof = await generateProof(
    identity,
    group,
    signal,
    scope,
    16,  // depth
    SNARK_ARTIFACTS  // {wasm, zkey}
  );
  // 8. Submit to server with donation metadata
};
```

**Artifacts Location:** `/circuits/semaphore_16.zkey` and `semaphore.wasm`  
**Proof Generation Time:** 500ms - 2s (browser)  
**Using:** `@semaphore-protocol/proof`

---

### **6. server/src/routes/donations.ts**
**Purpose:** Handle donation submissions with validation  
**Key Pipeline:**

```typescript
router.post("/donate", donationLimiter, async (req, res) => {
  // 1. Validate schema (Zod)
  // 2. Get campaign and group state
  // 3. Encode signal: encodeBytes32String(signal)
  // 4. Verify signal matches proof.message
  // 5. Check nullifier uniqueness (prevent replay)
  // 6. Verify ZK proof via proofService
  // 7. Insert donation into database
  // 8. Return updated campaign stats
});
```

**Rate Limiting:** 8 donations/minute per IP  
**Validation Checks:**
- Schema validation (campaignId, amount, signal, proof)
- Signal hash consistency
- Nullifier uniqueness per campaign
- ZK proof validity
- Merkle root consistency
- Scope binding

---

### **7. server/src/services/donation-service.ts**
**Purpose:** Database operations for donations  
**Key Functions:**

```typescript
class DonationService {
  // Check for duplicate nullifier
  ensureNotDuplicate(campaignId, nullifierHash) {
    const existing = selectByNullifier.get(campaignId, nullifierHash);
    if (existing) throw 409 Conflict;
  }

  // Create donation record
  create(input) {
    // Insert into database with proof JSON
    // Return mapped donation object
  }

  // Aggregate statistics
  getGlobalSummary() {
    return {
      totalAmount: SUM(amount),
      donationCount: COUNT(id)
    };
  }
}
```

**Database Constraints:**
```sql
CREATE UNIQUE INDEX idx_donations_campaign_nullifier 
ON donations (campaign_id, nullifier_hash);
```
**Enforces:** One donation per person per campaign

---

### **8. server/migrations/001_init.sql**
**Purpose:** Database schema  
**Tables:**

1. **identity_commitments**
   - Stores registered user commitments
   - Unique constraint on commitment

2. **campaigns**
   - Campaign metadata
   - Name and description

3. **donations**
   - Full donation records
   - Foreign key to campaigns
   - **UNIQUE (campaign_id, nullifier_hash)** ← Critical!

**Indexes:**
- Commitment lookups
- Campaign joins
- Nullifier uniqueness
- Recent donations

---

### **9. client/src/lib/identity.ts**
**Purpose:** Identity management in browser  
**Functions:**

```typescript
// Generate new identity
createIdentity() → Identity

// Load from localStorage
loadIdentity() → Identity | null

// Save to localStorage
saveIdentity(identity)

// Get commitment
getIdentityCommitment(identity) → string

// Clear identity
clearIdentity()
```

**Storage Key:** `"zkp-donations/identity"`  
**Never Transmitted:** Private keys stay in browser  
**Using:** `@semaphore-protocol/identity`

---

### **10. server/src/app.ts**
**Purpose:** Express application setup  
**Configuration:**

```typescript
app.use(helmet());  // Security headers
app.use(cors());    // Cross-origin requests
app.use(morgan());  // Request logging
app.use(rateLimit()); // 120 req/min

// Dependencies injected:
// - db
// - groupService
// - campaignService
// - donationService
// - proofService
```

**Middleware:**
- Helmet: Security headers
- CORS: Origin whitelisting
- Morgan: Logging
- Rate limiting: API protection
- Error handling: Centralized exceptions

---

### **11. client/src/lib/api.ts**
**Purpose:** API client for frontend  
**Endpoints:**

```typescript
fetchGroupState() → GET /api/group
registerIdentityCommitment(commitment) → POST /api/identity-commitments
fetchCampaigns() → GET /api/campaigns
submitDonation(payload) → POST /api/donate
fetchRecentDonations(limit) → GET /api/donations/recent
fetchDonationSummary() → GET /api/donations/summary
```

**Validation:** All responses validated with Zod schemas  
**Error Handling:** Network errors and validation failures

---

### **12. Circuit Artifacts**
**Files:**
- `client/public/circuits/semaphore.wasm` - WebAssembly circuit
- `client/public/circuits/semaphore_16.zkey` - Proving key (depth 16)
- `server/circuits/verification_key.json` - Verification key

**Source:** `@semaphore-protocol/circuits` via `@zk-kit/artifacts`  
**Depth:** 16 (supports up to 65,536 members)  
**Curve:** BN254 or BLS12-381  
**Setup:** Pre-trusted setup from Semaphore

---

## 🔐 Security Properties

### **1. Privacy**
- ✅ Identities never transmitted (only commitments)
- ✅ Private keys stored locally in browser
- ✅ ZK proofs don't reveal membership position
- ✅ Nullifiers unlinkable across campaigns

### **2. Soundness**
- ✅ Invalid proofs rejected with overwhelming probability
- ✅ Merkle root binding prevents proof replay
- ✅ One-per-scope enforced by database constraint
- ✅ Signal/scope consistency verified

### **3. Completeness**
- ✅ Valid proofs always accepted
- ✅ Registered users can always donate
- ✅ Tree updates reflected in root

### **4. Unlinkability**
- ✅ Same user, different campaigns → different nullifiers
- ✅ No correlation between donations
- ✅ Random oracle assumption on Poseidon

---

## 🎯 Key Concepts for Viva

### **1. Zero-Knowledge Proof (zk-SNARK)**
**Explain:** "A prover proves they know a secret (witness) that satisfies a statement without revealing the witness."

**In this project:**
- Statement: "I am in the donor group and have correct nullifier"
- Witness: secret key, public key, membership position
- Verifier learns: nothing about identity, only truth of statement

### **2. Merkle Tree**
**Explain:** "Hash-based data structure where each parent = hash(left + right). Root commits to entire set."

**In this project:**
- Leaves: identity commitments
- Root: public commitment to donor set
- Proof: path from leaf to root (siblings only)
- Verification: recompute root from path

### **3. Nullifier**
**Explain:** "Deterministic one-way hash per user+scope preventing double spending."

**Formula:** `N = Poseidon(sk, campaign_id)`  
**Properties:**
- Same campaign → same nullifier
- Different campaign → different nullifier
- Cannot derive sk from N
- Cannot link N₁ and N₂

### **4. One-Per-Scope**
**Explain:** "Each user can only donate once per campaign."

**Enforcement:**
1. Client: generates nullifier from (sk, campaign_id)
2. Server: checks `UNIQUE(campaign_id, nullifier_hash)`
3. Replay: rejected with 409 Conflict

### **5. Signal and Scope**
**Signal:** Message to broadcast (e.g., "donate:3")  
**Scope:** Campaign ID bound into nullifier  
**Hashing:** Both hashed with Keccak-256 before circuit

**Why different?**
- Signal: what user says
- Scope: what campaign (deterministic nullifier)

---

## 🔬 Technical Stack

### **Frontend**
- React 19 + TypeScript
- Vite (build tool)
- React Router (routing)
- React Query (server state)
- Semaphore Protocol (`@semaphore-protocol/*`)

### **Backend**
- Node.js + Express 5
- TypeScript (strict mode)
- SQLite (better-sqlite3)
- snarkjs (Groth16 verification)
- Zod (validation)
- helmet, cors, morgan, rate-limit

### **Cryptography**
- EdDSA (Ed25519 curve)
- Poseidon hash
- Keccak-256
- Groth16 zk-SNARK
- BN254/BLS12-381 curves

---

## 📊 Performance Metrics

| Operation | Time | Complexity |
|-----------|------|------------|
| Proof Generation | 500ms - 2s | O(d·n) |
| Proof Verification | 5-10ms | O(1) |
| Merkle Tree Update | O(log n) | O(d) |
| Database Lookup | < 1ms | O(1) |
| Nullifier Check | < 1ms | O(1) |

**Bottleneck:** Client-side proof generation  
**Optimization:** Workers for off-main-thread computation

---

## 🛡️ Threat Model

### **Handled**
1. ✅ **Double spending:** Nullifier uniqueness
2. ✅ **Fake membership:** ZK proof verification
3. ✅ **Proof replay:** Merkle root binding
4. ✅ **Identity tracing:** Zero-knowledge property

### **Limitations**
1. ⚠️ **Traffic analysis:** Network metadata leaks
2. ⚠️ **Browser compromise:** Stolen private keys
3. ⚠️ **Coordinator censorship:** Centralized verification
4. ⚠️ **Merkle root history:** No historical states

### **Mitigations**
1. Use Tor/VPN for network anonymity
2. Encrypt localStorage with passphrase
3. Move to on-chain verification
4. Store root snapshots periodically

---

## 🔄 Complete Donation Flow

### **Client Side:**
```
1. User selects campaign
2. Fetch group state (GET /api/group)
3. Build Group from commitments
4. Find member index: group.indexOf(identity.commitment)
5. Generate signal: "donate:3"
6. Set scope: "3"
7. Call generateProof(identity, group, signal, scope, 16, artifacts)
   - Constructs Merkle proof
   - Computes nullifier: Poseidon(sk, scope)
   - Hashes signal: Keccak256(signal)
   - Runs zk-SNARK circuit
   - Returns proof + public inputs
8. POST /api/donate with {campaignId, amount, note, signal, proof}
```

### **Server Side:**
```
1. Validate schema (Zod)
2. Check campaign exists
3. Fetch current group root
4. Verify signal hash matches proof.message
5. Check nullifier not already used (ensureNotDuplicate)
6. Verify ZK proof (groth16.verify)
   - Unpack proof points
   - Check root matches
   - Check scope matches
   - Verify pairing equation
7. Insert donation into database
8. Return updated campaign stats
```

---

## 📈 Database Schema

### **identity_commitments**
```sql
id INTEGER PRIMARY KEY
commitment TEXT UNIQUE NOT NULL  -- Poseidon(pk)
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
```

### **campaigns**
```sql
id INTEGER PRIMARY KEY
name TEXT NOT NULL
description TEXT
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
```

### **donations**
```sql
id INTEGER PRIMARY KEY
campaign_id INTEGER NOT NULL
amount INTEGER NOT NULL
note TEXT
nullifier_hash TEXT NOT NULL    -- Poseidon(sk, campaign_id)
merkle_root TEXT NOT NULL        -- Group root at time of donation
signal TEXT NOT NULL             -- "donate:3"
proof TEXT                       -- JSON of Groth16 proof
created_at DATETIME DEFAULT CURRENT_TIMESTAMP

FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
UNIQUE (campaign_id, nullifier_hash)  -- Critical constraint!
```

---

## 🎓 Questions You Might Get Asked

### **Q1: How does zero-knowledge preserve anonymity?**
**Answer:** The ZK proof convinces the verifier that you know a secret satisfying the statement without revealing the secret. In our case, the secret is your identity key and position in the tree. The verifier only learns that your commitment is in the tree, not which leaf or what your key is.

### **Q2: What prevents double spending?**
**Answer:** The nullifier hash is deterministic per user+scope. When you donate to campaign 3, you generate `N = Poseidon(sk, "3")`. The database enforces `UNIQUE(campaign_id, nullifier_hash)`, so submitting a donation with the same nullifier again will fail with a 409 Conflict.

### **Q3: Can two users get the same nullifier?**
**Answer:** In theory, yes (hash collision), but practically impossible. Poseidon has 254-bit output, so collision probability is `2^-254` (negligible). Nullifiers appear random and independent.

### **Q4: Why Merkle tree instead of list?**
**Answer:** Merkle trees enable efficient membership proofs. To prove membership in a list of N items, you'd need O(N) computation. With a tree, you only need O(log N) hash computations for the proof path.

### **Q5: What if someone steals my private key?**
**Answer:** They could donate on your behalf until you generate a new identity. Mitigation: encrypt localStorage with a passphrase, or implement key rotation mechanisms in future work.

### **Q6: Why not use blockchain?**
**Answer:** This is an off-chain MVP for faster demos. On-chain would provide censorship resistance and public verifiability but adds gas costs and latency. Future work can move verification to Ethereum/Semaphore contract.

### **Q7: How do you know the circuit is correct?**
**Answer:** We use audited circuits from `@semaphore-protocol/circuits` maintained by Privacy & Scaling Explorations. The circuit enforces: commitment correctness, Merkle inclusion, nullifier derivation, and signal hashing.

### **Q8: What's the difference between signal and scope?**
**Answer:** Signal is the message ("donate:3"), scope is the campaign ID ("3"). Scope is hashed into the nullifier to make it campaign-specific. Signal is hashed separately to bind the proof to the donation action.

### **Q9: Can you trace a donor across campaigns?**
**Answer:** No. Each campaign produces a different nullifier for the same user. Without knowing the secret key, `N₁` for campaign 1 and `N₂` for campaign 2 appear unrelated due to the random oracle property of Poseidon.

### **Q10: What happens if group membership changes?**
**Answer:** The Merkle root changes. New donations must use the updated root. Old proofs remain valid for their historical root, but can't be submitted after the root changes (enforced on server).

---

## 🎯 Demonstration Flow for Viva

### **1. Show Architecture (5 min)**
- Open `METHODOLOGY.md` Section 3.2
- Explain client-server separation
- Highlight: proof generation (client) vs verification (server)
- Show database schema

### **2. Demonstrate Identity Generation (2 min)**
- Open `client/src/lib/identity.ts`
- Explain EdDSA + Poseidon flow
- Show browser localStorage storage
- Generate commitment: `c = Poseidon(pk)`

### **3. Walk Through Proof Generation (5 min)**
- Open `client/src/pages/DonatePage.tsx`
- Follow `handleSubmit` function
- Explain Merkle tree construction
- Show `generateProof` call
- Highlight signal and scope

### **4. Show Verification Logic (5 min)**
- Open `server/src/services/proof-service.ts`
- Walk through `verifyDonationProof`
- Explain Groth16 verification
- Show pairing equation
- Highlight security checks

### **5. Demonstrate Database Constraints (3 min)**
- Open `001_init.sql`
- Show UNIQUE constraint
- Explain one-per-scope enforcement
- Run a duplicate donation attempt to show rejection

### **6. Discuss Formulas (5 min)**
- Reference `METHODOLOGY.md` Sections 3.3.1-3.3.6
- Write on board:
  - Commitment: `c = Poseidon(pk)`
  - Nullifier: `N = Poseidon(sk, s)`
  - Verification: `e(A,B) == ...`
- Explain each component

### **7. Run Live Demo (5 min)**
- Start dev server: `npm run dev`
- Generate identity
- Register commitment
- Create a campaign
- Submit a donation
- Show proof generation time
- Try to replay (expect 409)
- View dashboard statistics

---

## 📚 Additional Resources

### **Essential Papers:**
1. Groth (2016) - "On the Size of Pairing-based Non-interactive Arguments" (Groth16)
2. Ben-Sasson et al. (2013) - "SNARKs for C"
3. Grassi et al. - Poseidon Hash Specification
4. Semaphore Documentation - https://semaphore.pse.dev/

### **Code References:**
1. `@semaphore-protocol/proof` - Proof generation
2. `@semaphore-protocol/group` - Merkle tree
3. `snarkjs` - Groth16 verification
4. `@zk-kit/utils` - Helper functions

---

## ✅ Checklist Before Viva

- [ ] Can explain every formula in METHODOLOGY.md
- [ ] Understand Merkle tree construction and verification
- [ ] Know difference between signal, scope, nullifier
- [ ] Can walk through complete donation flow
- [ ] Understand Groth16 verification equation
- [ ] Know security properties and guarantees
- [ ] Can run live demo without errors
- [ ] Prepared answers for common questions
- [ ] Reviewed database schema and constraints
- [ ] Understand threat model and mitigations

---

## 🎤 Final Tips

1. **Start with big picture:** "We're building privacy-preserving donations using zero-knowledge proofs"
2. **Use diagrams:** Draw Merkle tree, signal flow, proof structure
3. **Show enthusiasm:** This is cutting-edge cryptography applied to real problems
4. **Admit limitations:** Traffic analysis, browser storage, centralization
5. **Discuss future work:** On-chain verification, encrypted notes, mobile app
6. **Be technical but clear:** Use formulas but explain intuition
7. **Demo confidently:** Practice the flow beforehand

---

**Good luck with your viva! 🍀**


