# Phase 3: Methodology

**Project:** Safeguard Donations – Zero-Knowledge Anonymous Donation Platform  
**Phase:** Methodology and Implementation  
**Focus:** Problem Statement, Architecture, Modules with Detailed Algorithms

---

## 3.1 Problem Statement

### 3.1.1 Core Problem

Traditional donation platforms face a fundamental privacy-accountability trade-off: they either require donors to reveal identifying information (enabling accountability but compromising privacy) or operate with minimal verification (preserving privacy but risking fraud and abuse). This dichotomy creates significant barriers for:

- **Privacy-conscious donors** who wish to contribute anonymously without surveillance
- **Campaign coordinators** who need verifiable assurance that donations originate from legitimate sources
- **Regulatory compliance** requiring audit trails while respecting donor anonymity

### 3.1.2 Specific Challenges

1. **Identity Leakage**: Standard donation systems collect personally identifiable information (PII), exposing donors to profiling, targeting, and potential retaliation.

2. **Fraud Prevention**: Without cryptographic verification, coordinators cannot distinguish legitimate donations from spam, Sybil attacks, or double-spending attempts.

3. **Replay Attacks**: Without unique, verifiable transaction identifiers, malicious actors can replay valid donations to manipulate campaign statistics.

4. **Linkability**: Transaction patterns (timing, amounts, campaigns) can be correlated to deanonymize donors even when names are not collected.

5. **Trust Requirements**: Centralized coordinators must be trusted not to misuse donor data, yet retain sufficient information for auditability.

### 3.1.3 Solution Requirements

Our system must satisfy:

- **Privacy**: Donor identities remain hidden; only cryptographic commitments are shared.
- **Verifiability**: Coordinators can cryptographically verify that each donation comes from a registered member.
- **Unlinkability**: Multiple donations from the same donor cannot be correlated by the coordinator.
- **One-Per-Scope**: Each donor can donate once per campaign (enforced via nullifier hashes).
- **Transparency**: Aggregate statistics are publicly auditable without revealing individual donor data.

---

## 3.2 Project Architecture

### 3.2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Identity Gen │  │ Proof Gen    │  │ UI/React     │     │
│  │ (Browser)    │  │ (Browser)    │  │ Components   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                               │
│  Secrets: sk, pk                                             │
│  Stored: Identity commitment c                              │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS/JSON
                        │
┌───────────────────────┴─────────────────────────────────────┐
│                    Coordinator Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Express API  │  │ SQLite DB    │  │ Proof Verify │     │
│  │ (Node.js)    │  │ (Persistence)│  │ (snarkjs)    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                               │
│  Manages: Merkle tree, commitments, donations               │
│  Verifies: Groth16 proofs, nullifier uniqueness             │
└─────────────────────────────────────────────────────┐
```

### 3.2.2 Component Breakdown

#### A. Client-Side Components

1. **Identity Management Module**
   - Generates EdDSA-Poseidon keypairs
   - Computes identity commitments
   - Stores secrets in browser LocalStorage
   - Never transmits private keys

2. **Proof Generation Module**
   - Fetches latest Merkle tree state
   - Constructs Merkle inclusion proof
   - Generates Groth16 zk-SNARK proof
   - Packages proof with donation metadata

3. **UI/UX Layer**
   - React components for identity, campaigns, donations, dashboard
   - React Query for server state management
   - Form validation and error handling

#### B. Server-Side Components

1. **Group Management Service**
   - Maintains SQLite table of identity commitments
   - Builds and updates Merkle tree in-memory
   - Exposes group state (root, size, depth)

2. **Donation Service**
   - Validates donation payloads (Zod schemas)
   - Checks nullifier uniqueness per campaign
   - Records donations with metadata
   - Aggregates statistics

3. **Proof Verification Service**
   - Validates Groth16 proofs via snarkjs
   - Verifies Merkle root consistency
   - Checks signal/scope hashing
   - Enforces one-per-scope via nullifiers

4. **Database Layer**
   - SQLite with three main tables:
     - `identity_commitments`: Stores commitments
     - `campaigns`: Campaign metadata
     - `donations`: Donation records with proofs

### 3.2.3 Data Flow

```
User Action → Client Validation → Proof Generation → Network → 
Server Validation → Proof Verification → Database Write → Response
```

---

## 3.3 Phases and Modules

### 3.3.1 Module 1: Identity Generation and Commitment

#### Overview

Users generate cryptographic identities locally in their browser. The identity consists of a secret key (sk) and public key (pk), from which a commitment is derived. Only the commitment is shared with the coordinator.

#### Algorithm: Identity Generation

**Input**: None (uses cryptographic randomness)  
**Output**: Identity object `{secretKey, publicKey, commitment}`

**Steps**:

1. **Generate Secret Key**:
   ```
   sk ← Random(32 bytes)
   ```
   Where `Random(n)` samples `n` cryptographically secure random bytes from the browser's CSPRNG.

2. **Derive Public Key**:
   ```
   pk = EdDSA_KeyGen(sk)
   ```
   
   **EdDSA Key Generation Formula**:
   
   For EdDSA on the Ed25519 curve:
   - Private scalar: `s = H(sk)[0:32]` (hash the secret key, take first 32 bytes)
   - Public point: `pk = s · G`
   
   Where:
   - `G` is the base point (generator) of the Ed25519 curve
   - `·` denotes scalar multiplication on the elliptic curve
   - `H` is SHA-512
   
   **Mathematical Details**:
   
   Ed25519 operates over the elliptic curve:
   ```
   y² = x³ + 486662x² + x (mod p)
   ```
   where `p = 2²⁵⁵ - 19` (a prime number).

3. **Compute Commitment**:
   ```
   c = Poseidon_Hash(pk)
   ```
   
   **Poseidon Hash Function**:
   
   Poseidon is an arithmetic hash function optimized for zero-knowledge circuits. Given input `x`:
   
   ```
   Poseidon_Hash(x) = R_rounds(S_boxes(x))
   ```
   
   Where:
   - `S_boxes`: Apply S-box substitution (non-linear layer)
   - `R_rounds`: Apply multiple rounds of permutations
   
   **Mathematical Representation**:
   
   For a single round:
   ```
   state = (state + round_constants)³ mod p
   ```
   
   Then apply a matrix multiplication (linear layer):
   ```
   state = M · state
   ```
   
   Where `M` is a sparse matrix over finite field `𝔽_p` with `p` matching the curve's base field.

   **Field**: Operates over `𝔽_p` where `p` is the prime order of the BN254 or BLS12-381 curve used by Semaphore (typically `p ≈ 2²⁵⁴`).

4. **Store Identity Locally**:
   ```
   LocalStorage.setItem('semaphore_identity', JSON.stringify({
     secretKey: sk,
     publicKey: pk,
     commitment: c
   }))
   ```

5. **Return Commitment**:
   The commitment `c` (a large integer, typically 254 bits) is ready to be registered with the coordinator.

#### Formula Summary

- **Commitment**: `c = Poseidon(pk)` where `pk = EdDSA_KeyGen(sk)`
- **Output size**: Commitment `c ∈ 𝔽_p` (field element, ~254 bits)
- **Security**: One-way function; computationally infeasible to derive `pk` from `c` or `sk` from `pk`

---

### 3.3.2 Module 2: Merkle Tree Construction and Inclusion Proofs

#### Overview

The coordinator maintains a Merkle tree where each leaf is an identity commitment. The tree root serves as a succinct commitment to the entire set of registered donors. Users must prove membership in this tree without revealing their position.

#### Algorithm: Merkle Tree Construction

**Input**: Array of commitments `[c₁, c₂, ..., cₙ]`  
**Output**: Merkle root `R` and full tree structure

**Steps**:

1. **Initialize Leaves**:
   ```
   leaves = [c₁, c₂, ..., cₙ]
   depth = ⌈log₂(n)⌉
   ```

2. **Build Tree Bottom-Up**:
   ```
   For each level l from depth-1 down to 0:
     For each node pair (left, right) at level l:
       parent = H(left || right)
   ```
   
   Where `H` is the hash function (Poseidon in Semaphore circuits).

3. **Concatenation and Hashing**:
   
   At each level, for nodes `L` and `R`:
   ```
   parent_hash = Poseidon(left_hash || right_hash)
   ```
   
   The concatenation `||` represents appending field elements, and the result is hashed.

4. **Root Extraction**:
   ```
   R = tree[0][0]  (top-level single node)
   ```

#### Algorithm: Merkle Inclusion Proof Generation

**Input**: Leaf commitment `c`, leaf index `i`, Merkle tree structure  
**Output**: Inclusion proof `π = [sibling₀, sibling₁, ..., sibling_{d-1}]` and directions

**Steps**:

1. **Determine Path**:
   ```
   path = []
   index = i
   
   For level from 0 to depth-1:
     sibling_index = index XOR 1  (flip least significant bit)
     sibling = tree[level][sibling_index]
     direction = index mod 2  (0 = left, 1 = right)
     path.append((sibling, direction))
     index = index >> 1  (move up tree)
   ```

2. **Construct Proof**:
   ```
   π = {
     siblings: [s₀, s₁, ..., s_{d-1}],
     pathIndices: [p₀, p₁, ..., p_{d-1}]  (0 or 1 per level)
   }
   ```

#### Algorithm: Merkle Proof Verification

**Input**: Leaf `c`, proof `π`, claimed root `R`  
**Output**: Boolean (true if proof valid, false otherwise)

**Steps**:

1. **Initialize Current Hash**:
   ```
   current = c
   ```

2. **Recompute Path to Root**:
   ```
   For each level from 0 to depth-1:
     sibling = π.siblings[level]
     direction = π.pathIndices[level]
     
     If direction == 0:  (leaf is left child)
       current = Poseidon(current || sibling)
     Else:  (leaf is right child)
       current = Poseidon(sibling || current)
   ```

3. **Verify Root Match**:
   ```
   Return (current == R)
   ```

#### Mathematical Formula

For a tree with depth `d` and leaf at position `i`:

**Verification Formula**:
```
R' = H(H(...H(c || s₀) || s₁) || ... || s_{d-1})
```

Where:
- `R'` is the computed root
- `sⱼ` are siblings at each level
- Order of concatenation depends on `i`'s binary representation

**Security Guarantee**:

Given collision resistance of `H`, finding two distinct leaf sets that hash to the same root is computationally infeasible. The probability of a false positive is negligible:
```
Pr[Verify(π, c, R) = true | c ∉ tree] ≤ 2^{-λ}
```
where `λ` is the security parameter (typically `λ ≥ 128`).

---

### 3.3.3 Module 3: Nullifier Generation and Scope Binding

#### Overview

A nullifier is a unique identifier per user-scope pair that prevents double-spending while maintaining unlinkability. Different scopes (campaign IDs) produce different nullifiers for the same user.

#### Algorithm: Nullifier Computation

**Input**: Secret key `sk`, scope `s` (campaign ID)  
**Output**: Nullifier hash `N`

**Steps**:

1. **Concatenate Secret and Scope**:
   ```
   input = sk || encode(s)
   ```
   Where `encode(s)` converts the scope (string or integer) to a field element.

2. **Hash the Combination**:
   ```
   N = Poseidon_Hash(sk, s)
   ```
   
   **Detailed Formula**:
   
   ```
   N = Poseidon([sk, s])
   ```
   
   Where Poseidon takes a vector of field elements and outputs a single field element:
   ```
   N ∈ 𝔽_p
   ```

3. **Output**:
   ```
   nullifier = N (field element, ~254 bits)
   ```

#### Properties

- **Deterministic**: Same `(sk, s)` always produces same `N`
- **One-Way**: Cannot derive `sk` from `N`
- **Unlinkable**: `N₁` for scope `s₁` and `N₂` for scope `s₂` appear unrelated even if generated by same `sk`

#### Unlinkability Formula

For user with secret `sk`, scopes `s₁` and `s₂`:
```
N₁ = Poseidon(sk, s₁)
N₂ = Poseidon(sk, s₂)
```

Given only `N₁` and `N₂`, an adversary cannot determine if they came from the same `sk` (assuming Poseidon is a random oracle):
```
Pr[Link(N₁, N₂) = true | same_sk] ≈ Pr[Link(N₁, N₂) = true | different_sk]
```

---

### 3.3.4 Module 4: Signal Hashing and Message Encoding

#### Overview

The signal is the message the user wishes to broadcast (e.g., "donate:3"). It must be hashed consistently between client proof generation and server verification.

#### Algorithm: Signal Encoding

**Input**: Signal string `σ` (e.g., "donate:3")  
**Output**: Hashed message `m ∈ 𝔽_p`

**Steps**:

1. **String to Bytes**:
   ```
   bytes = UTF8_encode(σ)
   ```

2. **Keccak-256 Hash**:
   ```
   keccak_hash = Keccak256(bytes)
   ```
   
   **Keccak-256 Formula**:
   
   Keccak-256 is a sponge construction:
   ```
   state = Keccak_f[1600](bytes || padding)
   output = state[0:256]  (first 256 bits)
   ```

3. **Convert to Field Element**:
   ```
   m = BigInt(keccak_hash) mod p
   ```
   
   Where `p` is the curve's prime modulus.

4. **Output**:
   ```
   message_hash = m ∈ 𝔽_p
   ```

#### Consistency Check

The server must recompute this hash and verify it matches the proof's public input:
```
server_m = Keccak256(σ) mod p
proof_m = proof.publicInputs[2]  (third public input)
assert(server_m == proof_m)
```

---

### 3.3.5 Module 5: Groth16 Proof Generation

#### Overview

Groth16 is a zk-SNARK construction that allows proving knowledge of a witness satisfying a circuit without revealing the witness. Our circuit proves: (1) commitment is in Merkle tree, (2) nullifier is correctly derived, (3) signal is correctly hashed.

#### Algorithm: Proof Generation Setup

**Input**: Circuit description (arithmetic constraints), trusted setup parameters  
**Output**: Proving key `pk`, verification key `vk`

**Pre-computation** (done once, provided by Semaphore):

1. **Circuit Compilation**:
   ```
   Circuit C: {
     Inputs: [R, N, H(σ), H(s), c, pk, sk, π, leaf_index]
     Constraints: {
       commitment_check: c == Poseidon(pk)
       merkle_inclusion: MerkleVerify(c, π, R) == true
       nullifier_check: N == Poseidon(sk, s)
       message_check: H(σ) == Keccak256(σ)
       scope_check: H(s) == Keccak256(s)
     }
   }
   ```

2. **QAP (Quadratic Arithmetic Program) Transformation**:
   
   Convert circuit to QAP:
   ```
   C(x) = 0 ⟺ ∃ w: A(x)·B(x) = C(x)·D(x)
   ```
   
   Where:
   - `A, B, C, D` are polynomial vectors
   - `w` is the witness vector
   - Multiplication and equality are component-wise

3. **Trusted Setup** (Powers of Tau):
   
   Generate structured reference string (SRS):
   ```
   SRS = ([τⁱ·G₁], [τⁱ·G₂]) for i = 0..d
   ```
   
   Where:
   - `τ` is a secret random value (must be destroyed after setup)
   - `G₁, G₂` are generators of pairing groups
   - `d` is the degree of polynomials

#### Algorithm: Proof Generation

**Input**: Witness vector `w`, public inputs `x`, proving key `pk`  
**Output**: Proof `π = (A, B, C)`

**Steps**:

1. **Witness Vector Construction**:
   ```
   w = [
     R,           // Public: Merkle root
     N,           // Public: Nullifier
     H(σ),        // Public: Hashed signal
     H(s),        // Public: Hashed scope
     c,           // Private: Commitment
     pk,          // Private: Public key
     sk,          // Private: Secret key
     π.siblings,  // Private: Merkle proof siblings
     leaf_index   // Private: Position in tree
   ]
   ```

2. **Polynomial Evaluation**:
   
   For each constraint, evaluate polynomials:
   ```
   A(τ) = Σᵢ wᵢ · Aᵢ(τ)
   B(τ) = Σᵢ wᵢ · Bᵢ(τ)
   ```
   
   Where `Aᵢ, Bᵢ` are polynomials from QAP.

3. **Commitment Computation**:
   
   ```
   A = [A(τ)]₁ = A(τ) · G₁  (elliptic curve point)
   B = [B(τ)]₂ = B(τ) · G₂
   ```

4. **Quadratic Part**:
   
   Compute `C` using pairing-friendly operations:
   ```
   C = (A · B - α · β - L(τ)) / δ
   ```
   
   Where:
   - `α, β, δ` are additional setup parameters
   - `L(τ)` accounts for linear terms

5. **Final Proof**:
   ```
   π = {
     A: (A_x, A_y),  // G₁ point
     B: (B_x, B_y, B_z),  // G₂ point
     C: (C_x, C_y)   // G₁ point
   }
   ```

#### Proof Size

- `A`: 64 bytes (compressed G₁ point)
- `B`: 128 bytes (compressed G₂ point)
- `C`: 64 bytes (compressed G₁ point)
- **Total**: ~256 bytes

#### Complexity

- **Generation time**: O(n · log n) where n is circuit size
- **Verification time**: O(1) (constant, ~milliseconds)

---

### 3.3.6 Module 6: Proof Verification

#### Algorithm: Groth16 Verification

**Input**: Verification key `vk`, public inputs `x`, proof `π`  
**Output**: Boolean (true if valid, false otherwise)

**Steps**:

1. **Extract Public Inputs**:
   ```
   x = [R, N, H(σ), H(s)]
   ```

2. **Compute Verification Equation**:
   
   The verification checks a pairing equation:
   ```
   e(A, B) == e(α, β) · e([x₁, x₂, ..., xₙ] + C, γ) · e(δ, δ)
   ```
   
   Using simplified notation (actual implementation uses more efficient form):
   ```
   e(A, B) · e(-α, β) · e(-(Σᵢ xᵢ·vk.Xᵢ + C), γ) == 1
   ```
   
   Where:
   - `e(·, ·)` is the bilinear pairing function
   - `α, β, γ, δ` are from verification key
   - `vk.Xᵢ` are precomputed commitments

3. **Pairing Computation**:
   
   For BLS12-381 or BN254 curves:
   ```
   result = e(A, B) · e(C', γ) · e(α', β)
   ```
   
   Where pairing `e: G₁ × G₂ → G_T` maps two curve points to a target group element.

4. **Output**:
   ```
   Return (result == 1 in G_T)
   ```

#### Mathematical Details

**Bilinear Pairing**:
- `e(aP, bQ) = e(P, Q)^{ab}` for scalars `a, b`
- `e(P₁ + P₂, Q) = e(P₁, Q) · e(P₂, Q)`

**Efficiency**:
- Pairing computation: ~milliseconds on modern hardware
- Total verification: ~5-10ms

---

### 3.3.7 Module 7: Donation Submission and Validation Pipeline

#### Algorithm: End-to-End Donation Flow

**Input**: Campaign ID `c_id`, amount `amt`, optional note, identity, group state  
**Output**: Donation record or error

**Client-Side Steps**:

1. **Signal Construction**:
   ```
   σ = "donate:" + c_id
   s = c_id.toString()
   ```

2. **Fetch Group State**:
   ```
   GET /api/group → {root: R, commitments: [c₁, ..., cₙ]}
   ```

3. **Rebuild Merkle Tree**:
   ```
   group = new Group(commitments)
   leaf_index = group.indexOf(identity.commitment)
   ```

4. **Generate Merkle Proof**:
   ```
   π_merkle = group.generateProofOfMembership(leaf_index)
   ```

5. **Compute Nullifier**:
   ```
   N = Poseidon(identity.secretKey, s)
   ```

6. **Hash Signal and Scope**:
   ```
   m_σ = Keccak256(σ) mod p
   m_s = Keccak256(s) mod p
   ```

7. **Generate Groth16 Proof**:
   ```
   π = generateProof(
     identity,
     group,
     signal: σ,
     scope: s,
     depth: 16,
     artifacts: {wasm, zkey}
   )
   ```

8. **Package Request**:
   ```
   request = {
     campaignId: c_id,
     amount: amt,
     note: note || null,
     signal: σ,
     proof: {
       merkleTreeDepth: 16,
       merkleTreeRoot: R,
       nullifier: N,
       message: m_σ,
       scope: m_s,
       points: [A_x, A_y, B_x, B_y, B_z, C_x, C_y, ...]
     }
   }
   ```

**Server-Side Steps**:

1. **Schema Validation** (Zod):
   ```
   Parse(request) → {campaignId, amount, note, signal, proof}
   Validate: campaignId > 0, amount > 0, signal non-empty
   ```

2. **Campaign Existence Check**:
   ```
   campaign = campaignService.getById(campaignId)
   If not found → 404 Error
   ```

3. **Fetch Group State**:
   ```
   groupState = groupService.getState()
   R_server = groupState.root
   ```

4. **Signal Hash Verification**:
   ```
   encoded = encodeBytes32String(signal)
   m_σ_server = BigInt(encoded).toString()
   If m_σ_server ≠ proof.message → 400 Error
   ```

5. **Nullifier Uniqueness Check**:
   ```
   existing = donations.find(campaignId, proof.nullifier)
   If existing → 409 Conflict (already donated)
   ```

6. **Proof Verification**:
   ```
   isValid = groth16.verify(
     vk,
     publicInputs: [R_server, proof.nullifier, proof.message, proof.scope],
     proof: unpack(proof.points)
   )
   If not isValid → 400 Error
   ```

7. **Root Consistency Check**:
   ```
   If proof.merkleTreeRoot ≠ R_server → 400 Error
   ```

8. **Scope Check**:
   ```
   If proof.scope ≠ Keccak256(campaignId.toString()) → 400 Error
   ```

9. **Database Insertion**:
   ```
   donation = {
     campaign_id: campaignId,
     amount: amt,
     note: note,
     nullifier_hash: proof.nullifier,
     merkle_root: proof.merkleTreeRoot,
     signal: signal,
     proof: JSON.stringify(proof),
     created_at: NOW()
   }
   INSERT INTO donations VALUES (...)
   ```

10. **Update Campaign Stats**:
    ```
    UPDATE campaigns
    SET total_amount = total_amount + amt,
        donation_count = donation_count + 1
    WHERE id = campaignId
    ```

11. **Return Response**:
    ```
    summary = campaignService.getSummary(campaignId)
    Return {
      donation: donation,
      campaign: {
        ...campaign,
        totalAmount: summary.totalAmount,
        donationCount: summary.donationCount,
        averageAmount: summary.averageAmount
      }
    }
    ```

---

### 3.3.8 Module 8: Statistical Aggregation and Analytics

#### Algorithm: Campaign Statistics Computation

**Input**: Campaign ID `c_id`  
**Output**: Aggregate statistics

**SQL Aggregation**:

```sql
SELECT 
  COALESCE(SUM(amount), 0) AS total_amount,
  COUNT(id) AS donation_count,
  AVG(amount) AS average_amount,
  MAX(created_at) AS last_donation_at
FROM donations
WHERE campaign_id = ?
```

**Mathematical Formulas**:

1. **Total Amount**:
   ```
   T = Σᵢ aᵢ
   ```
   Where `aᵢ` are individual donation amounts.

2. **Donation Count**:
   ```
   N = COUNT(donations)
   ```

3. **Average Amount**:
   ```
   μ = T / N = (Σᵢ aᵢ) / N
   ```

4. **Variance** (for additional analytics):
   ```
   σ² = (1/N) · Σᵢ (aᵢ - μ)²
   ```

5. **Standard Deviation**:
   ```
   σ = √σ²
   ```

**Global Statistics**:

```sql
SELECT 
  COALESCE(SUM(amount), 0) AS total_amount,
  COUNT(id) AS donation_count
FROM donations
```

---

## 3.4 Security Properties and Guarantees

### 3.4.1 Cryptographic Guarantees

1. **Soundness**:
   ```
   Pr[Verify(vk, x, π) = 1 | x ∉ L(R)] ≤ negl(λ)
   ```
   For negligible function `negl(λ)`.

2. **Zero-Knowledge**:
   ```
   View(Prover(x, w)) ≈ View(Simulator(x))
   ```
   Indistinguishable views (computational or perfect ZK depending on scheme).

3. **Collision Resistance**:
   ```
   Pr[H(x) = H(x') | x ≠ x'] ≤ 2^{-λ}
   ```

### 3.4.2 System-Level Guarantees

1. **One-Per-Scope**: Database unique constraint `(campaign_id, nullifier_hash)` enforces:
   ```
   ∀ campaign_id, nullifier: COUNT(donations) ≤ 1
   ```

2. **Membership Proof**: Only registered commitments can generate valid proofs:
   ```
   ValidProof(π) ⟹ commitment ∈ MerkleTree(root)
   ```

3. **Unlinkability**: Nullifiers for different scopes appear independent:
   ```
   I(N₁; N₂ | s₁, s₂) ≈ 0
   ```
   Where `I(·;·|·)` is conditional mutual information.

---

## 3.5 Implementation Details

### 3.5.1 Technology Stack

- **Frontend**: React 19, TypeScript, Vite, @tanstack/react-query
- **Backend**: Node.js, Express 5, TypeScript
- **Database**: SQLite (better-sqlite3)
- **Cryptography**: @semaphore-protocol/*, snarkjs, ethers.js
- **Validation**: Zod schemas

### 3.5.2 Performance Characteristics

- **Proof Generation**: 500ms - 2s (browser, depth 16)
- **Proof Verification**: 5-10ms (server, snarkjs)
- **Merkle Tree Update**: O(log n) per insertion
- **Database Queries**: O(1) lookups via indexes

### 3.5.3 Scalability Considerations

- **Tree Depth**: Current depth 16 supports up to 2¹⁶ = 65,536 members
- **Database**: SQLite handles thousands of donations efficiently
- **API**: Rate limiting prevents abuse (8 donations/minute per IP)

---

## 3.6 Conclusion

This methodology provides a complete mathematical and algorithmic foundation for the Safeguard Donations platform. Each module is specified with precise formulas, algorithms, and security guarantees, enabling reproducible implementation and rigorous analysis.

The combination of Merkle trees, Poseidon hashing, Groth16 zk-SNARKs, and nullifier-based one-per-scope enforcement achieves the desired privacy-accountability balance without requiring trusted third parties or exposing donor identities.

---

## References

1. Groth, J. (2016). "On the Size of Pairing-based Non-interactive Arguments." EUROCRYPT 2016.

2. Semaphore Protocol Documentation: https://semaphore.pse.dev/

3. Poseidon Hash Function Specification: https://www.poseidon-hash.info/

4. Merkle, R. C. (1987). "A Digital Signature Based on a Conventional Encryption Function." CRYPTO 1987.

5. Ben-Sasson, E., et al. (2013). "SNARKs for C: Verifying Program Executions Succinctly and in Zero Knowledge." CRYPTO 2013.

6. zk-kit Documentation: https://github.com/privacy-scaling-explorations/zk-kit

