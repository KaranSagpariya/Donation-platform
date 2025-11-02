import type { Statement } from "better-sqlite3";

import type { Db } from "../db";
import { createHttpError } from "../utils/http-error";

type CampaignRow = {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
};

export interface CreateCampaignInput {
  name: string;
  description?: string | null;
}

export interface Campaign extends Omit<CampaignRow, "created_at"> {
  createdAt: string;
}

export interface CampaignWithStats extends Campaign {
  totalAmount: number;
  donationCount: number;
  averageAmount: number;
}

export interface CampaignSummary {
  totalAmount: number;
  donationCount: number;
  averageAmount: number;
  lastDonationAt: string | null;
}

function mapCampaignRow(row: CampaignRow): Campaign {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
  };
}

export class CampaignService {
  private readonly selectById: Statement<[number], CampaignRow>;
  private readonly insert: Statement<CreateCampaignInput>;
  private readonly listStmt: Statement<[], CampaignRow>;
  private readonly selectByName: Statement<[string], CampaignRow>;
  private readonly listWithStatsStmt: Statement<[], CampaignRow & {
    total_amount: number;
    donation_count: number;
  }>;
  private readonly summaryStmt: Statement<[number], {
    total_amount: number;
    donation_count: number;
    average_amount: number | null;
    last_donation_at: string | null;
  }>;

  constructor(private readonly db: Db) {
    this.selectById = db.prepare<[number], CampaignRow>(
      "SELECT id, name, description, created_at FROM campaigns WHERE id = ?"
    );
    this.insert = db.prepare(
      "INSERT INTO campaigns (name, description) VALUES (@name, @description)"
    );
    this.listStmt = db.prepare<[], CampaignRow>(
      "SELECT id, name, description, created_at FROM campaigns ORDER BY created_at DESC"
    );
    this.selectByName = db.prepare<[string], CampaignRow>(
      "SELECT id, name, description, created_at FROM campaigns WHERE name = ?"
    );
    this.listWithStatsStmt = db.prepare(
      `SELECT c.id, c.name, c.description, c.created_at,
              COALESCE(SUM(d.amount), 0) AS total_amount,
              COUNT(d.id) AS donation_count
       FROM campaigns c
       LEFT JOIN donations d ON d.campaign_id = c.id
       GROUP BY c.id
       ORDER BY c.created_at DESC`
    );
    this.summaryStmt = db.prepare(
      `SELECT
          COALESCE(SUM(amount), 0) AS total_amount,
          COUNT(id) AS donation_count,
          AVG(amount) AS average_amount,
          MAX(created_at) AS last_donation_at
       FROM donations
       WHERE campaign_id = ?`
    );
  }

  list(): Campaign[] {
    return this.listStmt.all().map(mapCampaignRow);
  }

  listWithAggregates(): CampaignWithStats[] {
    return this.listWithStatsStmt.all().map((row) => ({
      ...mapCampaignRow(row),
      totalAmount: Number(row.total_amount) || 0,
      donationCount: Number(row.donation_count) || 0,
      averageAmount:
        Number(row.donation_count) > 0
          ? Number(row.total_amount) / Number(row.donation_count)
          : 0,
    }));
  }

  findByName(name: string): Campaign | null {
    const row = this.selectByName.get(name) as CampaignRow | undefined;
    return row ? mapCampaignRow(row) : null;
  }

  getById(id: number): Campaign {
    const row = this.selectById.get(id) as CampaignRow | undefined;
    if (!row) {
      throw createHttpError(404, `Campaign ${id} not found`);
    }
    return mapCampaignRow(row);
  }

  create(input: CreateCampaignInput): Campaign {
    const description = input.description ?? null;
    const result = this.insert.run({
      name: input.name,
      description,
    });

    const id = Number(result.lastInsertRowid);
    return this.getById(id);
  }

  getSummary(id: number): CampaignSummary {
    const row = this.summaryStmt.get(id);
    if (!row) {
      return {
        totalAmount: 0,
        donationCount: 0,
        averageAmount: 0,
        lastDonationAt: null,
      };
    }

    return {
      totalAmount: Number(row.total_amount) || 0,
      donationCount: Number(row.donation_count) || 0,
      averageAmount: Number(row.average_amount) || 0,
      lastDonationAt: row.last_donation_at,
    };
  }
}

export function createCampaignService(db: Db) {
  return new CampaignService(db);
}

