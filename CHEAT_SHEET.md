# PRINT THIS: Viva Cheat Sheet

---

## 🎯 PROJECT TITLE
**Safeguard Donations: Zero-Knowledge Anonymous Donation Platform**

**One-sentence:** Anonymous donations with cryptographic verification using Groth16 zk-SNARKs

---

## 📂 6 MUST-SHOW FILES

| # | File | What to Show | What to Explain |
|---|------|--------------|-----------------|
| 1 | METHODOLOGY.md | Sections 3.3.1-3.3.8 | All formulas |
| 2 | server/src/services/proof-service.ts | Lines 40-78 | Groth16 verification |
| 3 | server/src/services/group-service.ts | All methods | Merkle tree |
| 4 | client/src/pages/DonatePage.tsx | Lines 129-136 | Proof generation |
| 5 | server/src/routes/donations.ts | Lines 36-92 | Validation pipeline |
| 6 | server/migrations/001_init.sql | UNIQUE constraint | One-per-scope |

---

## 🔢 FORMULAS (WRITE THESE ON BOARD)

### 1. Identity Commitment
```
c = Poseidon(pk)
pk = EdDSA_KeyGen(sk)
```

### 2. Merkle Root
```
R = H(H(...H(left || right)...))
```

### 3. Nullifier
```
N = Poseidon(sk, campaign_id)
```

### 4. Signal Hash
```
m = Keccak256("donate:3") mod p
```

### 5. Groth16 Verification
```
e(A, B) · e(-α, β) · e(-(Σᵢ xᵢ·vk.Xᵢ + C), γ) == 1
```

### 6. One-Per-Scope
```
UNIQUE(campaign_id, nullifier_hash)
```

---

## 🎤 5 QUESTIONS - ANSWERS

### Q1: How does ZK preserve anonymity?
**A:** Proof shows you know secret (id key + tree position) without revealing it. Verifier learns commitment is in tree, not which leaf.

### Q2: What prevents double spending?
**A:** `N = Poseidon(sk, campaign_id)` is deterministic. DB UNIQUE constraint rejects duplicates with 409 Conflict.

### Q3: Why Merkle tree over list?
**A:** O(log n) proofs vs O(n). For 65K members: 16 hashes vs 65K comparisons.

### Q4: Explain donation flow.
**A:** 
1. Build Group from commitments
2. Generate proof (proves membership + nullifier)
3. Send proof + metadata
4. Server: verify signal, check nullifier, verify ZK proof
5. Insert DB, return stats

### Q5: What if key stolen?
**A:** They could donate on your behalf. Mitigate: encrypt localStorage or new identity.

---

## 🚀 DEMO FLOW (7 MIN)

| Time | Action | File to Show |
|------|--------|--------------|
| 1 min | Architecture | METHODOLOGY.md 3.2 |
| 1 min | Identity | client/src/lib/identity.ts |
| 1 min | Proof gen | DonatePage.tsx lines 129-136 |
| 1 min | Verification | proof-service.ts lines 59-68 |
| 1 min | DB constraint | 001_init.sql |
| 1 min | Live demo | Run npm run dev |
| 1 min | Formulas | Write on board |

---

## 📊 KEY NUMBERS

- Proof generation: **500ms-2s**
- Verification: **5-10ms**
- Tree depth: **16**
- Max members: **65,536**
- Proof size: **256 bytes**
- Security param: **λ ≥ 128**

---

## 🔒 SECURITY PROPERTIES

| Property | How Achieved |
|----------|--------------|
| Privacy | Identities not transmitted |
| Verifiability | Groth16 proofs |
| Unlinkability | Different nullifiers |
| One-per-scope | DB constraint |
| Soundness | Invalid proofs rejected |

---

## ⚙️ TECH STACK

**Frontend:** React 19 + Vite + Semaphore  
**Backend:** Node + Express + SQLite  
**Crypto:** EdDSA + Poseidon + Keccak + Groth16

---

## ⚠️ LIMITATIONS

1. Centralized verification
2. No root history
3. Unencrypted browser storage
4. Traffic analysis possible

---

## ✅ OPENING STATEMENT

"Good [time]. Safeguard Donations: ZK anonymous donation platform. Donors prove membership in Merkle tree without revealing identity using Groth16 zk-SNARKs. Nullifiers prevent double-spending. Full implementation with React frontend, Node backend, SQLite database."

---

## 🎯 CONCEPTS

1. **Commitment:** c = Poseidon(pk) - one-way hash
2. **Merkle Tree:** Hash tree, root commits to set
3. **Nullifier:** N = Poseidon(sk, campaign_id) - unique ID
4. **Signal:** "donate:3" - action message
5. **Scope:** Campaign ID in nullifier
6. **zk-SNARK:** ZK succinct non-interactive arg
7. **Groth16:** Specific SNARK with small proofs
8. **One-per-scope:** One donation per user per campaign

---

**GOOD LUCK! 🍀**

*Remember: Show enthusiasm, connect theory to code, admit limitations, discuss future work.*


