# Quick Summary: Safeguard Donations - Viva Preparation

## 🎯 Project in One Sentence
**Anonymous donation platform using zero-knowledge proofs (Groth16 zk-SNARKs) to verify donor membership without revealing identities.**

---

## 📚 Three Files You Created Just Now

1. **VIVA_GUIDE.md** - Complete viva preparation with questions, answers, demo flow
2. **FILE_EXPLANATIONS.md** - Detailed explanation of every file in your project
3. **FORMULAS_QUICK_REFERENCE.md** - All mathematical formulas in one place

---

## 🔑 Top 6 Files to Show Teacher

### 1. **METHODOLOGY.md** ⭐⭐⭐⭐⭐
**Why:** Complete mathematical foundation, all formulas
**Show:** Sections 3.3.1-3.3.8
**Explain:** Identity generation, Merkle trees, nullifiers, Groth16

### 2. **server/src/services/proof-service.ts** ⭐⭐⭐⭐⭐
**Why:** Core ZK proof verification
**Show:** `verifyDonationProof()` function (lines 40-78)
**Explain:** Groth16 pairing equation, security checks

### 3. **server/src/services/group-service.ts** ⭐⭐⭐⭐⭐
**Why:** Merkle tree management
**Show:** `addCommitment()`, `getState()`, `reload()`
**Explain:** Tree construction, root computation, member addition

### 4. **client/src/pages/DonatePage.tsx** ⭐⭐⭐⭐⭐
**Why:** Client-side proof generation
**Show:** `handleSubmit()` function (lines 91-155)
**Explain:** Signal construction, proof generation, submission

### 5. **server/src/routes/donations.ts** ⭐⭐⭐⭐
**Why:** Complete donation validation pipeline
**Show:** POST /donate route (lines 36-92)
**Explain:** Signal check, nullifier uniqueness, proof verification

### 6. **server/migrations/001_init.sql** ⭐⭐⭐⭐
**Why:** Database schema with unique constraint
**Show:** UNIQUE constraint on donations table
**Explain:** One-per-scope enforcement

---

## 🔢 Top 10 Formulas You Must Know

### 1. Identity Commitment
```
c = Poseidon(pk)
pk = EdDSA_KeyGen(sk)
```
**Explain:** Public key from EdDSA, hash it for commitment

### 2. Merkle Root
```
R = H(H(H(left || right) || sibling) || ...)
```
**Explain:** Bottom-up hashing from leaves to root

### 3. Nullifier
```
N = Poseidon(sk, campaign_id)
```
**Explain:** Determines who donated to which campaign, prevents double-spending

### 4. Signal Hash
```
m = Keccak256("donate:3") mod p
```
**Explain:** Hash the donation action, convert to field element

### 5. Merkle Proof Verification
```
R' = H(H(...H(c || s₀) || s₁) || ... || s_{d-1})
```
**Explain:** Recompute root from leaf and siblings, verify R' == R

### 6. Groth16 Proof Generation
```
A = [A(τ)]₁, B = [B(τ)]₂, C = (A·B - α·β - L(τ)) / δ
```
**Explain:** Evaluate polynomials, commit to witness

### 7. Groth16 Verification
```
e(A, B) · e(-α, β) · e(-(Σᵢ xᵢ·vk.Xᵢ + C), γ) == 1
```
**Explain:** Pairing equation, checks proof is valid

### 8. One-Per-Scope
```
UNIQUE(campaign_id, nullifier_hash)
```
**Explain:** Same person can't donate twice to same campaign

### 9. Statistical Aggregates
```
Total = Σᵢ amountᵢ
Average = Total / Count
```
**Explain:** Public statistics without revealing individual donations

### 10. Security Guarantee
```
Pr[Verify accepts invalid proof] ≤ negl(λ)
```
**Explain:** Soundness - extremely unlikely to accept fake proofs

---

## 🎤 5 Questions You'll Definitely Get Asked

### Q1: How does zero-knowledge preserve anonymity?
**Answer:** The proof convinces verifier you know a secret (identity key + tree position) without revealing what it is. Verifier only learns your commitment is in the tree, not which leaf or your key.

### Q2: What prevents double spending?
**Answer:** Nullifier hash is deterministic per user+campaign: `N = Poseidon(sk, campaign_id)`. Database enforces `UNIQUE(campaign_id, nullifier_hash)`. Same nullifier = rejection with 409 Conflict.

### Q3: Why Merkle tree instead of a list?
**Answer:** Efficient membership proofs. List needs O(N) operations, tree needs O(log N) hash computations. For 65,536 members, only 16 hashes needed vs 65,536 comparisons.

### Q4: Explain the donation flow.
**Answer:**
1. Client: Build Group from commitments
2. Client: Generate signal "donate:3" and scope "3"
3. Client: Generate ZK proof (proves membership + nullifier)
4. Network: Send proof + metadata
5. Server: Verify signal hash, check nullifier uniqueness
6. Server: Verify ZK proof with groth16.verify()
7. Server: Insert into database
8. Server: Return updated campaign stats

### Q5: What if someone steals my private key?
**Answer:** They could donate on your behalf. Mitigations: encrypt localStorage with passphrase (future work) or generate new identity. Current version stores unencrypted in browser.

---

## 🚀 Demo Script (7 Minutes)

### **Minute 1: Introduction**
Show METHODOLOGY.md Section 3.2 (Architecture)
- "This is a zero-knowledge donation platform"
- "Client generates proofs, server verifies"
- "Database stores commitments, not identities"

### **Minute 2: Identity Generation**
Show client/src/lib/identity.ts
- "Users generate EdDSA keypairs in browser"
- "Commitment: c = Poseidon(pk)"
- "Private keys never leave browser"

### **Minute 3: Proof Generation**
Show client/src/pages/DonatePage.tsx lines 129-136
- "Signal: 'donate:3'"
- "Generate proof with generateProof()"
- "Takes 500ms-2s in browser"

### **Minute 4: Verification**
Show server/src/services/proof-service.ts lines 59-68
- "groth16.verify() uses pairing equation"
- "Checks: root, nullifier, signal, scope"
- "Takes 5-10ms on server"

### **Minute 5: Database Constraints**
Show server/migrations/001_init.sql
- Point to UNIQUE constraint
- "Prevents double spending"
- "One-per-scope enforcement"

### **Minute 6: Live Demo**
Run: `npm run dev`
- Generate identity
- Register commitment
- Submit donation
- Try to replay (show rejection)

### **Minute 7: Key Formulas**
Write on board:
```
c = Poseidon(pk)
N = Poseidon(sk, campaign_id)
e(A,B) == e(α,β) · e(...)  // Groth16 verification
```

---

## 📁 Project Structure

```
karan_cry/
├── METHODOLOGY.md              ← READ THIS FIRST
├── report.md                   ← Academic report
├── VIVA_GUIDE.md              ← Your viva preparation
├── FILE_EXPLANATIONS.md       ← Every file explained
├── FORMULAS_QUICK_REFERENCE.md ← All math formulas
│
├── client/                    ← React frontend
│   ├── src/
│   │   ├── pages/
│   │   │   └── DonatePage.tsx ← PROOF GENERATION
│   │   ├── lib/
│   │   │   ├── identity.ts    ← IDENTITY MGMT
│   │   │   └── api.ts         ← API client
│   │   └── components/
│   └── public/circuits/
│       ├── semaphore.wasm     ← Circuit binary
│       └── semaphore_16.zkey  ← Proving key
│
├── server/                    ← Node.js backend
│   ├── src/
│   │   ├── services/
│   │   │   ├── proof-service.ts ← VERIFICATION
│   │   │   ├── group-service.ts ← MERKLE TREE
│   │   │   └── donation-service.ts
│   │   ├── routes/
│   │   │   └── donations.ts   ← API ENDPOINT
│   │   ├── db.ts
│   │   └── app.ts
│   ├── migrations/
│   │   └── 001_init.sql      ← DATABASE SCHEMA
│   └── circuits/
│       └── verification_key.json
│
└── package.json
```

---

## ⚙️ Technology Stack

### Frontend
- React 19 + TypeScript
- Vite (build tool)
- Semaphore Protocol libraries

### Backend
- Node.js + Express 5
- SQLite (better-sqlite3)
- snarkjs (Groth16 verification)

### Cryptography
- EdDSA (identity keypairs)
- Poseidon hash (commitments, trees, nullifiers)
- Keccak-256 (signal hashing)
- Groth16 zk-SNARKs (proofs)

---

## 🔒 Security Properties

| Property | How It's Achieved |
|----------|-------------------|
| **Privacy** | Identities never transmitted, only commitments |
| **Verifiability** | Groth16 proofs verify membership |
| **Unlinkability** | Different nullifiers per campaign |
| **One-Per-Scope** | Database UNIQUE constraint |
| **Soundness** | Invalid proofs rejected |
| **Zero-Knowledge** | Proof reveals no information |

---

## 📊 Performance

| Operation | Time | Complexity |
|-----------|------|------------|
| Proof Generation | 500ms-2s | O(n log n) |
| Proof Verification | 5-10ms | O(1) |
| Merkle Tree Update | < 1ms | O(log n) |
| Database Lookup | < 1ms | O(1) |

**Bottleneck:** Client-side proof generation  
**Optimization:** Use Web Workers (future work)

---

## 🎓 Key Concepts

1. **Identity Commitment:** `c = Poseidon(pk)` - One-way hash of public key
2. **Merkle Tree:** Hash-based tree, root commits to entire set
3. **Nullifier:** `N = Poseidon(sk, campaign_id)` - Unique per user+scope
4. **Signal:** "donate:3" - The donation action
5. **Scope:** Campaign ID bound into nullifier
6. **zk-SNARK:** Zero-knowledge Succinct Non-interactive Argument
7. **Groth16:** Specific zk-SNARK construction with small proofs
8. **One-Per-Scope:** Database constraint preventing duplicates

---

## ⚠️ Limitations & Future Work

### Current Limitations
1. ⚠️ Centralized verification (server)
2. ⚠️ No Merkle root history
3. ⚠️ Unencrypted browser storage
4. ⚠️ Traffic analysis possible

### Future Work
1. On-chain verification (Ethereum)
2. Encrypted notes (XChaCha20-Poly1305)
3. Root snapshots/history
4. Mobile app + PWA
5. Formal security proofs (UC framework)

---

## ✅ Pre-Viva Checklist

- [ ] Read METHODOLOGY.md completely
- [ ] Understand all 10 formulas above
- [ ] Can explain donation flow end-to-end
- [ ] Know what each of top 6 files does
- [ ] Practiced live demo 3 times
- [ ] Prepared answers to 5 questions
- [ ] Reviewed database schema
- [ ] Understood security properties
- [ ] Know limitations and future work

---

## 🎬 Opening Statement

"Good [morning/afternoon], sir/ma'am. My project is Safeguard Donations, a zero-knowledge anonymous donation platform. It allows users to donate anonymously while cryptographically proving they're legitimate members of the donor group.

The key innovation is using Groth16 zk-SNARKs to prove membership in a Merkle tree without revealing position or identity. Users generate identities locally using EdDSA, create commitments with Poseidon hashing, and register in a Merkle tree. When donating, they generate a zero-knowledge proof showing they're in the tree.

We use nullifier hashes to prevent double-spending: each user+campaign produces a unique nullifier. The database enforces one-per-scope with a UNIQUE constraint.

The frontend is React with the Semaphore protocol, the backend is Node/Express with SQLite. Proof generation takes 500ms-2s client-side, verification takes 5-10ms server-side.

I'll now demonstrate the system architecture and walk through the key components."

---

## 🔍 What Makes This Project Impressive

1. ✅ **Real cryptography:** Not just hashing, actual zk-SNARKs
2. ✅ **Privacy-preserving:** Anonymous yet verifiable
3. ✅ **Production-quality:** Clean code, proper structure
4. ✅ **Well-documented:** Extensive methodology and formulas
5. ✅ **End-to-end:** Client, server, database, UI
6. ✅ **Security-focused:** Multiple validation layers
7. ✅ **Modern stack:** React 19, Express 5, TypeScript
8. ✅ **Performance aware:** Fast verification, indexed queries

---

## 🎯 Your Best Answers

### "What's the hardest part?"
**Answer:** "Understanding the Groth16 pairing equation and why it works. The bilinear property of pairings allows us to verify polynomial relationships without revealing the witness. It's like magic cryptography."

### "Why this over blockchain?"
**Answer:** "For the course project, off-chain is faster and easier to demo. But blockchain integration is the natural next step—it would provide censorship resistance and public verifiability."

### "Who would use this?"
**Answer:** "Political dissidents, whistleblowers, journalists, activists in repressive regimes. Anyone who wants to donate without fear of surveillance or retaliation. Also organizations collecting anonymous donations while preventing fraud."

### "What did you learn?"
**Answer:** "Three main things: First, zero-knowledge proofs are practical now, not just theory. Second, privacy and accountability aren't mutually exclusive with the right cryptography. Third, building secure systems requires careful attention to every layer—crypto, API, database, and UI."

---

**You're ready! Good luck! 🍀**

*Remember: Stay confident, show enthusiasm, and connect theory to your code!*


