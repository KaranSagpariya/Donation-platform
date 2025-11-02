PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS identity_commitments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    commitment TEXT NOT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    note TEXT,
    nullifier_hash TEXT NOT NULL,
    merkle_root TEXT NOT NULL,
    signal TEXT NOT NULL,
    proof TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_identity_commitments_commitment ON identity_commitments (commitment);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON campaigns (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_donations_campaign_id ON donations (campaign_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_donations_campaign_nullifier ON donations (campaign_id, nullifier_hash);
CREATE INDEX IF NOT EXISTS idx_donations_nullifier_hash ON donations (nullifier_hash);

