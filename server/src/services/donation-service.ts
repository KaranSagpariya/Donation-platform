import type { Statement } from "better-sqlite3";

import type { Db } from "../db";
import { createHttpError } from "../utils/http-error";

type DonationRow = {
  id: number;
  campaign_id: number;
  amount: number;
  note: string | null;
  nullifier_hash: string;
  merkle_root: string;
  signal: string;
  proof: string | null;
  created_at: string;
};

interface InsertParams {
  campaignId: number;
  amount: number;
  note: string | null;
  nullifierHash: string;
  merkleRoot: string;
  signal: string;
  proofJson: string | null;
}

export interface CreateDonationInput {
  campaignId: number;
  amount: number;
  note?: string | null;
  nullifierHash: string;
  merkleRoot: string;
  signal: string;
  proof: unknown;
}

export interface Donation {
  campaignId: number;
  id: number;
  amount: number;
  note: string | null;
  nullifierHash: string;
  merkleRoot: string;
  signal: string;
  createdAt: string;
  proof: string | null;
}

export interface DonationWithCampaign extends Donation {
  campaignName: string;
}

export interface DonationSummary {
  totalAmount: number;
  donationCount: number;
}

function mapDonation(row: DonationRow): Donation {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    amount: row.amount,
    note: row.note,
    nullifierHash: row.nullifier_hash,
    merkleRoot: row.merkle_root,
    signal: row.signal,
    proof: row.proof,
    createdAt: row.created_at,
  };
}

export class DonationService {
  private readonly insert: Statement<InsertParams>;
  private readonly selectByNullifier: Statement<[number, string], DonationRow>;
  private readonly recentStmt: Statement<[number], DonationRow & {
    campaign_name: string;
  }>;
  private readonly summaryStmt: Statement<[], {
    total_amount: number;
    donation_count: number;
  }>;

  constructor(private readonly db: Db) {
    this.insert = db.prepare<InsertParams>(
      `INSERT INTO donations (campaign_id, amount, note, nullifier_hash, merkle_root, signal, proof)
       VALUES (@campaignId, @amount, @note, @nullifierHash, @merkleRoot, @signal, @proofJson)`
    );

    this.selectByNullifier = db.prepare<[number, string], DonationRow>(
      `SELECT id, campaign_id, amount, note, nullifier_hash, merkle_root, signal, proof, created_at
       FROM donations WHERE campaign_id = ? AND nullifier_hash = ?`
    );
    this.recentStmt = db.prepare(
      `SELECT d.id, d.campaign_id, d.amount, d.note, d.nullifier_hash, d.merkle_root, d.signal, d.proof, d.created_at,
              c.name AS campaign_name
       FROM donations d
       JOIN campaigns c ON c.id = d.campaign_id
       ORDER BY d.created_at DESC
       LIMIT ?`
    );
    this.summaryStmt = db.prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total_amount, COUNT(id) AS donation_count FROM donations`
    );
  }

  ensureNotDuplicate(campaignId: number, nullifierHash: string) {
    const existing = this.selectByNullifier.get(campaignId, nullifierHash) as
      | DonationRow
      | undefined;
    if (existing) {
      throw createHttpError(409, "Proof already used for this campaign");
    }
  }

  create(input: CreateDonationInput): Donation {
    const proofJson = input.proof ? JSON.stringify(input.proof) : null;

    const params: InsertParams = {
      campaignId: input.campaignId,
      amount: input.amount,
      note: input.note ?? null,
      nullifierHash: input.nullifierHash,
      merkleRoot: input.merkleRoot,
      signal: input.signal,
      proofJson,
    };

    this.insert.run(params);

    const row = this.selectByNullifier.get(
      input.campaignId,
      input.nullifierHash
    ) as DonationRow;
    return mapDonation(row);
  }

  listRecent(limit = 10): DonationWithCampaign[] {
    return this.recentStmt.all(limit).map((row) => ({
      ...mapDonation(row),
      campaignName: row.campaign_name,
    }));
  }

  getGlobalSummary(): DonationSummary {
    const row = this.summaryStmt.get();
    return {
      totalAmount: Number(row?.total_amount ?? 0),
      donationCount: Number(row?.donation_count ?? 0),
    };
  }
}

export function createDonationService(db: Db) {
  return new DonationService(db);
}

