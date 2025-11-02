# File-by-File Explanation for Safeguard Donations Project

## 📁 Root Directory

### **METHODOLOGY.md** ⭐⭐⭐⭐⭐
**MOST IMPORTANT FILE - Show this first!**
- Complete mathematical foundation of the project
- 8 detailed modules with algorithms
- All formulas: Identity (EdDSA, Poseidon), Merkle Trees, Nullifiers, Groth16
- Security proofs and guarantees
- Performance characteristics
- **Contains Sections 3.3.1-3.3.8 for all formulas**

### **report.md** ⭐⭐⭐
- Academic project report
- Abstract, introduction, theoretical background
- System design and architecture
- Implementation details with code excerpts
- Results, discussion, future work
- **Show this for formal presentation**

### **package.json**
- Root package.json for monorepo
- Scripts: `dev` (runs client + server), `build`, `start`
- Uses `concurrently` to run both services

---

## 📁 server/ Directory

### **server/package.json**
- Dependencies: express, better-sqlite3, snarkjs, @semaphore-protocol/*
- Dev dependencies: typescript, tsx (TypeScript runner)
- Scripts: `dev`, `build`, `start`, `fetch:circuits`, `db:seed`

### **server/src/**

#### **src/app.ts** ⭐⭐
- Express application setup
- Middleware: helmet, cors, morgan, rate-limit
- API routing setup
- Dependency injection pattern
- Error handling configuration

#### **src/db.ts** ⭐⭐
- Database initialization
- SQLite setup with better-sqlite3
- Migration system (reads from migrations/)
- WAL mode, foreign keys enabled
- **Shows: How database schema is managed**

#### **src/env.ts**
- Environment variable management
- PORT, CORS_ORIGIN, NODE_ENV

#### **src/index.ts**
- Application entry point
- Initializes db, services, creates app, starts server
- **Shows: Service dependency graph**

---

### **server/src/services/** ⭐⭐⭐ CRITICAL FOLDER

#### **src/services/proof-service.ts** ⭐⭐⭐⭐⭐
**MUST SHOW IN VIVA**
- Core cryptographic verification
- Loads verification key from circuits/
- `verifyDonationProof()` function:
  - Checks merkle tree depth = 16
  - Verifies root matches current group state
  - Verifies scope matches campaign ID
  - Hashes signal with Keccak256
  - Calls groth16.verify() for zk-SNARK verification
- **Contains: Groth16 pairing equation implementation**

#### **src/services/group-service.ts** ⭐⭐⭐⭐⭐
**MUST SHOW IN VIVA**
- Merkle tree management
- Uses `@semaphore-protocol/group` library
- `reload()`: Builds tree from DB commitments
- `addCommitment()`: Inserts to DB, adds to tree
- `getState()`: Returns depth, root, size, commitments
- **Shows: How Merkle tree is maintained**

#### **src/services/donation-service.ts** ⭐⭐⭐
**MUST SHOW IN VIVA**
- Database operations for donations
- `ensureNotDuplicate()`: Checks nullifier uniqueness
- `create()`: Inserts donation with proof JSON
- `getGlobalSummary()`: Aggregates total amount, count
- **Enforces: One-per-scope via DB constraint**

#### **src/services/campaign-service.ts** ⭐⭐
- Campaign management
- CRUD operations
- Statistics aggregation per campaign
- Joins with donations for totals

---

### **server/src/routes/** ⭐⭐⭐

#### **src/routes/index.ts**
- Root API router
- Registers sub-routers: group, campaigns, donations
- **Shows: API structure**

#### **src/routes/group.ts**
- GET /api/group: Returns group state
- POST /api/identity-commitments: Registers new commitment
- **Shows: Identity registration flow**

#### **src/routes/campaigns.ts**
- GET /api/campaigns: Lists campaigns with stats
- POST /api/campaigns: Creates campaign (admin)

#### **src/routes/donations.ts** ⭐⭐⭐⭐⭐
**MUST SHOW IN VIVA**
- POST /api/donate: Donation submission endpoint
  - Schema validation (Zod)
  - Campaign existence check
  - Signal hash verification
  - Nullifier uniqueness check
  - ZK proof verification (delegates to proof-service)
  - Database insertion
  - Returns updated campaign stats
- GET /api/donations/recent: Latest donations
- GET /api/donations/summary: Global aggregates
- **Shows: Complete donation validation pipeline**

---

### **server/migrations/**

#### **migrations/001_init.sql** ⭐⭐⭐⭐
**MUST SHOW IN VIVA**
```sql
CREATE TABLE identity_commitments (
    id INTEGER PRIMARY KEY,
    commitment TEXT UNIQUE NOT NULL,  -- Poseidon hash of public key
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE campaigns (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE donations (
    id INTEGER PRIMARY KEY,
    campaign_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    note TEXT,
    nullifier_hash TEXT NOT NULL,  -- Poseidon(sk, campaign_id)
    merkle_root TEXT NOT NULL,      -- Group root at donation time
    signal TEXT NOT NULL,           -- "donate:3"
    proof TEXT,                     -- JSON of Groth16 proof
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
    UNIQUE (campaign_id, nullifier_hash)  -- CRITICAL!
);
```
**Shows: One-per-scope constraint**

---

### **server/circuits/**

#### **circuits/verification_key.json**
- Groth16 verification key
- Generated from trusted setup
- Used by proof-service to verify proofs
- **Do NOT show contents (too large)**

---

### **server/src/middleware/**

#### **src/middleware/error-handler.ts**
- Centralized error handling
- Converts errors to HTTP responses
- Logs errors

#### **src/middleware/not-found.ts**
- 404 handler for unknown routes

---

### **server/src/utils/**

#### **src/utils/http-error.ts**
- HTTP error constructor
- Adds status codes to errors

---

## 📁 client/ Directory

### **client/package.json**
- Dependencies: react, @semaphore-protocol/*, react-query, react-router
- Dev dependencies: typescript, vite, eslint
- **Shows: Frontend tech stack**

---

### **client/src/**

#### **src/main.tsx**
- React app entry point
- Mounts App component
- React Query setup

#### **src/App.tsx**
- Root component
- React Router setup
- MainLayout with navigation
- Routes: Home, Identity, Campaigns, Donate, Dashboard

---

### **client/src/pages/** ⭐⭐⭐

#### **src/pages/HomePage.tsx**
- Landing page with hero
- Explains project purpose
- Call-to-action buttons

#### **src/pages/IdentityPage.tsx** ⭐⭐
- Identity generation UI
- Create/import/clear identity
- Register commitment to server
- **Shows: EdDSA key pair generation**

#### **src/pages/CampaignsPage.tsx**
- Lists all campaigns
- Shows statistics per campaign
- **Shows: Data aggregation**

#### **src/pages/DonatePage.tsx** ⭐⭐⭐⭐⭐
**MUST SHOW IN VIVA**
- Donation form
- Fetches group state and campaigns
- On submit:
  1. Builds Group from commitments
  2. Finds member index
  3. Generates signal: "donate:X"
  4. Calls generateProof() with:
     - identity
     - group
     - signal
     - scope (campaign ID)
     - depth 16
     - artifacts (wasm + zkey)
  5. Submits donation with proof
- Shows current Merkle root and group size
- **Contains: Client-side proof generation logic**

#### **src/pages/DashboardPage.tsx**
- Global statistics
- Recent donations
- Campaign overview

---

### **client/src/lib/** ⭐⭐⭐

#### **src/lib/identity.ts** ⭐⭐⭐
**MUST SHOW IN VIVA**
```typescript
createIdentity() → Identity              // Generate new EdDSA keypair
loadIdentity() → Identity | null         // Load from localStorage
saveIdentity(identity)                   // Save to localStorage
clearIdentity()                          // Delete identity
getIdentityCommitment(identity) → string // Get Poseidon hash
```
- Uses `@semaphore-protocol/identity`
- Storage key: "zkp-donations/identity"
- **Never transmits private keys**

#### **src/lib/api.ts** ⭐⭐
- API client functions
- Fetches: group state, campaigns, recent donations, summary
- Submits: identity commitment, donation
- Uses Zod schemas for validation
- **Shows: Server communication**

---

### **client/src/components/**

#### **src/components/MainLayout.tsx**
- App shell with navigation
- Consistent layout across pages
- Navigation: Home, Identity, Campaigns, Donate, Dashboard

#### **src/components/Hero.tsx**
- Landing page hero section
- Gradient background
- Title and description

#### **src/components/ui/Button.tsx**
- Reusable button component
- Variants: primary, secondary
- Sizes: sm, md, lg

#### **src/components/ui/Card.tsx**
- Card container component
- Title, subtitle, children

#### **src/components/ui/Stat.tsx**
- Statistics display component
- Label + value

---

### **client/src/routes/**

#### **src/routes/index.tsx**
- React Router route definitions
- Maps paths to page components
- **Shows: Frontend routing**

---

### **client/public/**

#### **public/circuits/semaphore.wasm**
- WebAssembly circuit binary
- Used by generateProof() in browser
- **Do NOT show contents**

#### **public/circuits/semaphore_16.zkey**
- Groth16 proving key (depth 16)
- Used by generateProof() in browser
- Pre-trusted setup from Semaphore
- **Do NOT show contents**

---

### **client/src/**

#### **src/App.css**
- Global app styles

#### **src/index.css**
- Base reset and typography

#### **src/theme.css**
- Design system variables
- Colors, spacing, fonts
- Dark mode support

---

## 📁 Other Files

### **screenshots/**
- campaign.png, dashboard.png, donate.png, home.png, identity.png
- **Show these during demo**

### **scripts/screenshot.js**
- Puppeteer script to take screenshots
- **Not important for viva**

---

## 🎯 Files to Show Teacher (Priority Order)

### **TIER 1 - MUST SHOW (Core Cryptography)**
1. ✅ METHODOLOGY.md
2. ✅ server/src/services/proof-service.ts
3. ✅ server/src/services/group-service.ts
4. ✅ client/src/pages/DonatePage.tsx
5. ✅ server/src/routes/donations.ts
6. ✅ server/migrations/001_init.sql

### **TIER 2 - SHOULD SHOW (Implementation Details)**
7. ✅ client/src/lib/identity.ts
8. ✅ server/src/services/donation-service.ts
9. ✅ client/src/lib/api.ts
10. ✅ server/src/db.ts
11. ✅ server/src/app.ts
12. ✅ report.md

### **TIER 3 - CAN SHOW (Supporting Files)**
13. client/src/pages/IdentityPage.tsx
14. server/src/services/campaign-service.ts
15. server/src/routes/group.ts
16. server/src/routes/index.ts
17. package.json (root)
18. client/package.json
19. server/package.json

---

## 📝 Quick Reference

### **What Each Component Does**

| File | Purpose | Key Function |
|------|---------|--------------|
| proof-service.ts | Verify zk-SNARK proofs | groth16.verify() |
| group-service.ts | Manage Merkle tree | addMember(), getRoot() |
| donation-service.ts | DB operations | ensureNotDuplicate() |
| DonatePage.tsx | Generate proofs | generateProof() |
| identity.ts | Browser identity mgmt | createIdentity() |
| 001_init.sql | Database schema | UNIQUE constraint |
| donations.ts | API endpoint | POST /donate |

---

## 🔑 Key Concepts to Explain

1. **Identity Commitment:** `c = Poseidon(pk)`, stored in DB
2. **Merkle Tree:** Root commits to donor set, O(log n) proofs
3. **Nullifier:** `N = Poseidon(sk, campaign_id)`, prevents replay
4. **Signal:** "donate:X", hashed with Keccak256
5. **Scope:** Campaign ID, bound into nullifier
6. **Groth16 Proof:** 256 bytes, proves membership without revealing position
7. **One-Per-Scope:** UNIQUE(campaign_id, nullifier_hash)
8. **Zero-Knowledge:** Verifier learns nothing about secret

---

**Use this as your cheat sheet during viva! 📚**


