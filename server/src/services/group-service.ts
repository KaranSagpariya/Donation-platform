import { Group } from "@semaphore-protocol/group";

import type { Db } from "../db";

type CommitmentRow = {
  commitment: string;
};

const SELECT_COMMITMENTS_SQL =
  "SELECT commitment FROM identity_commitments ORDER BY id ASC";

export class GroupService {
  private group: Group;

  constructor(private readonly db: Db, private readonly depth = 16) {
    this.group = new Group();
    this.reload();
  }

  private reload() {
    const rows = this.db
      .prepare<[], CommitmentRow>(SELECT_COMMITMENTS_SQL)
      .all();

    this.group = new Group(rows.map((row) => row.commitment));
  }

  addCommitment(commitment: string) {
    const normalized = BigInt(commitment).toString();

    const insert = this.db.prepare<{ commitment: string }>(
      "INSERT INTO identity_commitments (commitment) VALUES (@commitment)"
    );

    try {
      insert.run({ commitment: normalized });
    } catch (error) {
      if (error instanceof Error && "code" in error) {
        const code = String((error as { code?: unknown }).code);
        if (code === "SQLITE_CONSTRAINT_UNIQUE") {
          const err = new Error("Commitment already exists");
          (err as Error & { status?: number }).status = 409;
          throw err;
        }
      }
      throw error;
    }

    this.group.addMember(normalized);
  }

  getState() {
    return {
      depth: Math.max(this.group.depth, this.depth),
      root: this.group.root.toString(),
      size: this.group.size,
      commitments: this.group.members.map((member) => member.toString()),
    };
  }
}

export function createGroupService(db: Db, depth?: number) {
  return new GroupService(db, depth);
}

