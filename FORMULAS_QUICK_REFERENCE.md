# Quick Reference: Mathematical Formulas

## 🔐 Identity & Commitment Generation

### Secret Key Generation
```
sk ← Random(32 bytes)
```
- **Random:** Cryptographically secure random bytes
- **Size:** 32 bytes (256 bits)

### EdDSA Public Key
```
s = H(sk)[0:32]                    // Scalar from first 32 bytes
pk = s · G                         // Public point on curve
```
- **H:** SHA-512 hash function
- **G:** Generator point on Ed25519 curve
- **Curve:** y² = x³ + 486662x² + x (mod 2²⁵⁵ - 19)

### Identity Commitment
```
c = Poseidon_Hash(pk)
```
- **Output:** c ∈ 𝔽_p (field element, ~254 bits)
- **Field:** 𝔽_p where p ≈ 2²⁵⁴ (BN254 or BLS12-381)
- **Security:** One-way function

---

## 🌲 Merkle Tree Construction

### Tree Structure
```
Depth: d = ⌈log₂(n)⌉
Leaves: L₀, L₁, ..., L_{n-1}
Max capacity: 2^d members
```

### Parent Hash
```
parent = Poseidon(left || right)
```
- **Concatenation:** Field elements appended
- **Applied:** Bottom-up from leaves to root

### Root Extraction
```
R = tree[0][0]  // Single node at level 0
```

---

## 🔍 Merkle Inclusion Proof

### Proof Generation
```
π = {
  siblings: [s₀, s₁, ..., s_{d-1}],
  pathIndices: [p₀, p₁, ..., p_{d-1}]
}

Where:
- s_j: sibling hash at level j
- p_j ∈ {0, 1}: direction bit at level j
- d: tree depth
```

### Proof Verification
```
Initialize: current = c

For each level j = 0 to d-1:
  If p_j == 0:
    current = Poseidon(current || s_j)    // Leaf is left child
  Else:
    current = Poseidon(s_j || current)    // Leaf is right child

Verify: current == R
```

### Mathematical Formula
```
R' = H(H(...H(c || s₀) || s₁) || ... || s_{d-1})

Verification: R' == R ?
```
- **Security:** Collision resistance of H
- **False positive:** Pr[error] ≤ 2^{-λ} where λ ≥ 128

---

## 🔑 Nullifier Generation

### Nullifier Computation
```
N = Poseidon_Hash(sk, s)
```

Where:
- **sk:** Secret key (32 bytes)
- **s:** Scope (campaign ID as string)
- **N:** Nullifier ∈ 𝔽_p

### Properties
- ✅ **Deterministic:** Same (sk, s) → same N
- ✅ **One-way:** N → sk is computationally infeasible
- ✅ **Unlinkable:** N₁ ≠ N₂ for different scopes

### Unlinkability Guarantee
```
For user with sk and scopes s₁, s₂:
N₁ = Poseidon(sk, s₁)
N₂ = Poseidon(sk, s₂)

Pr[Link(N₁, N₂) | same_sk] ≈ Pr[Link(N₁, N₂) | different_sk]
```
- **Meaning:** Nullifiers appear independent
- **Assumption:** Poseidon is random oracle

---

## 📨 Signal Hashing

### Signal Encoding
```
Signal: σ = "donate:3"
Bytes: bytes = UTF8_encode(σ)
Hash: keccak_hash = Keccak256(bytes)
Field: m = BigInt(keccak_hash) mod p
```

### Keccak-256 Sponge Construction
```
state = Keccak_f[1600](bytes || padding)
output = state[0:256]  // First 256 bits
```

Where:
- **Keccak_f[1600]:** 1600-bit permutation function
- **Output size:** 256 bits
- **Final conversion:** Reduce modulo p

---

## 🎯 Groth16 zk-SNARK

### Circuit Description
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

### QAP Transformation
```
Circuit → Quadratic Arithmetic Program

C(x) = 0 ⟺ ∃ w: A(x) · B(x) = C(x) · D(x)
```

Where:
- **A, B, C, D:** Polynomial vectors
- **w:** Witness vector
- **·:** Component-wise multiplication

### Trusted Setup (Powers of Tau)
```
SRS = ([τⁱ · G₁], [τⁱ · G₂]) for i = 0..d
```

Where:
- **τ:** Secret random value (destroyed after setup)
- **G₁, G₂:** Generators of pairing groups
- **d:** Degree of polynomials
- **SRS:** Structured Reference String

### Proof Generation

#### Polynomial Evaluation
```
A(τ) = Σᵢ wᵢ · Aᵢ(τ)
B(τ) = Σᵢ wᵢ · Bᵢ(τ)
```

#### Commitment Computation
```
A = [A(τ)]₁ = A(τ) · G₁  // G₁ point
B = [B(τ)]₂ = B(τ) · G₂  // G₂ point
```

#### Quadratic Part
```
C = (A · B - α · β - L(τ)) / δ
```

#### Final Proof
```
π = {
  A: (A_x, A_y),        // G₁ point (64 bytes)
  B: (B_x, B_y, B_z),   // G₂ point (128 bytes)
  C: (C_x, C_y)         // G₁ point (64 bytes)
}

Total size: ~256 bytes
```

### Proof Verification

#### Public Inputs
```
x = [R, N, H(σ), H(s)]
```

#### Pairing Equation
```
e(A, B) == e(α, β) · e(Σᵢ xᵢ · vk.Xᵢ + C, γ)
```

Or simplified form:
```
e(A, B) · e(-α, β) · e(-(Σᵢ xᵢ · vk.Xᵢ + C), γ) == 1
```

Where:
- **e(·, ·):** Bilinear pairing
- **α, β, γ, δ:** Setup parameters
- **vk.Xᵢ:** Verification key commitments

### Complexity
```
Proof generation: O(d · n)  // d = depth, n = constraints
Verification: O(1)          // Constant time
Proof size: O(1)            // Constant size
```

**Practical times:**
- Generation: 500ms - 2s (browser)
- Verification: 5-10ms (server)
- Size: 256 bytes

---

## 🗃️ Database Constraint

### One-Per-Scope Enforcement
```
UNIQUE(campaign_id, nullifier_hash)
```

### Mathematical Guarantee
```
∀ campaign_id, nullifier: COUNT(donations) ≤ 1
```

**Implementation:**
```sql
CREATE UNIQUE INDEX idx_donations_campaign_nullifier 
ON donations (campaign_id, nullifier_hash);
```

---

## 📊 Statistical Aggregates

### Total Amount
```
T = Σᵢ aᵢ
```
Where aᵢ are individual donation amounts

### Donation Count
```
N = COUNT(donations)
```

### Average Amount
```
μ = T / N = (Σᵢ aᵢ) / N
```

### Variance (Optional)
```
σ² = (1/N) · Σᵢ (aᵢ - μ)²
```

### Standard Deviation
```
σ = √σ²
```

---

## 🔒 Security Guarantees

### Completeness
```
If valid witness: Pr[Verify(vk, x, π) = 1] = 1
```

### Soundness
```
If invalid: Pr[Verify(vk, x, π) = 1] ≤ negl(λ)
```
Where negl(λ) is negligible in security parameter λ

### Zero-Knowledge
```
View(Prover(x, w)) ≈ View(Simulator(x))
```
Indistinguishable views (computational or perfect)

### Collision Resistance
```
Pr[H(x) = H(x') | x ≠ x'] ≤ 2^{-λ}
```

### One-Per-Scope
```
Database constraint ensures:
∀ campaign_id, nullifier: COUNT(donations) ≤ 1
```

### Membership Proof
```
ValidProof(π) ⟹ commitment ∈ MerkleTree(root)
```

### Unlinkability
```
Conditional Mutual Information:
I(N₁; N₂ | s₁, s₂) ≈ 0
```
Nullifiers independent across different scopes

---

## 🔢 Cryptographic Parameters

### Prime Field
```
p ≈ 2²⁵⁴
```
BN254 or BLS12-381 curve prime

### Curve Equations

#### Ed25519 (Identity generation)
```
y² = x³ + 486662x² + x (mod 2²⁵⁵ - 19)
```

#### BN254 or BLS12-381 (SNARKs)
```
Pairing-friendly curves
Embedding degree: 12
```

### Hash Functions

#### SHA-512
```
Output: 512 bits
Used: EdDSA scalar derivation
```

#### Keccak-256
```
Output: 256 bits
Used: Signal and scope hashing
```

#### Poseidon
```
Output: Field element ∈ 𝔽_p
Used: Commitments, Merkle trees, nullifiers
Arithmetic hash (low constraint count)
```

### Tree Parameters
```
Depth: d = 16
Max capacity: 2¹⁶ = 65,536 members
Hash operations per proof: 16
```

---

## 🎯 Complete Donation Flow Formulas

### Client Side

#### 1. Signal & Scope
```
σ = "donate:" + campaign_id
s = campaign_id.toString()
```

#### 2. Merkle Proof
```
group = new Group(commitments)
leaf_index = group.indexOf(identity.commitment)
π_merkle = group.generateProofOfMembership(leaf_index)
```

#### 3. Nullifier
```
N = Poseidon(identity.secretKey, s)
```

#### 4. Signal Hashing
```
m_σ = Keccak256(σ) mod p
m_s = Keccak256(s) mod p
```

#### 5. Proof Generation
```
π = generateProof(
  identity,      // {secretKey, publicKey, commitment}
  group,         // Merkle tree with commitments
  signal,        // "donate:3"
  scope,         // "3"
  depth,         // 16
  artifacts      // {wasm, zkey}
)
```

### Server Side

#### 1. Signal Verification
```
encoded = encodeBytes32String(signal)
m_server = BigInt(encoded).toString()
Verify: m_server == proof.message
```

#### 2. Nullifier Check
```
existing = SELECT * FROM donations 
           WHERE campaign_id = ? AND nullifier_hash = ?
Verify: existing == null
```

#### 3. Root Check
```
Verify: proof.merkleTreeRoot == groupState.root
```

#### 4. Scope Check
```
Verify: proof.scope == Keccak256(campaign_id.toString())
```

#### 5. ZK Proof Verification
```
isValid = groth16.verify(
  vk,                              // Verification key
  [root, nullifier, H(σ), H(s)],   // Public inputs
  unpackGroth16Proof(packedProof)  // Unpacked points
)
```

#### 6. Insertion
```
INSERT INTO donations (
  campaign_id, amount, note, nullifier_hash,
  merkle_root, signal, proof
) VALUES (...)
```

---

## 🧮 Complexity Analysis

### Merkle Tree Operations
```
Insertion: O(log n)
Proof generation: O(log n)
Verification: O(log n)
Space: O(n)
```

### Groth16 Operations
```
Proof generation: O(n · log n)
Proof verification: O(1)
Proof size: O(1)
Setup: O(n²) [one-time]
```

### Database Operations
```
Insertion: O(1)
Lookup by nullifier: O(1) [indexed]
Aggregation: O(n)
```

### Overall Donation Flow
```
Client: O(log n) + O(n · log n) = O(n · log n)
Server: O(1) + O(1) + O(1) = O(1)
Network: O(1) transmission
```

---

## 📚 Notation Reference

| Symbol | Meaning |
|--------|---------|
| sk | Secret key (32 bytes) |
| pk | Public key (curve point) |
| c | Identity commitment ∈ 𝔽_p |
| R | Merkle root |
| d | Tree depth |
| π | Proof (Merkle or Groth16) |
| N | Nullifier hash ∈ 𝔽_p |
| σ | Signal string |
| s | Scope string |
| H(·) | Hash function |
| 𝔽_p | Finite field of prime p |
| G₁, G₂ | Generators of pairing groups |
| e(·, ·) | Bilinear pairing |
| λ | Security parameter (≥ 128) |
| O(·) | Big-O notation |

---

**Print this and keep it handy during viva! 🎓**


