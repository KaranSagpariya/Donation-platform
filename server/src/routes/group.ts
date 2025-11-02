import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import type { AppDependencies } from "../app";

const addCommitmentSchema = z.object({
  commitment: z
    .string()
    .trim()
    .min(1, "Commitment is required")
    .refine(
      (value) => /^(0x)?[0-9a-fA-F]+$/.test(value),
      "Commitment must be a hex or decimal string"
    ),
});

function normalizeCommitment(commitment: string) {
  const value = commitment.trim();
  const bigint = BigInt(value);
  return bigint.toString();
}

export function createGroupRouter({ groupService }: AppDependencies) {
  const router = Router();
  const identityLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.get("/group", (_req, res) => {
    const state = groupService.getState();
    res.json(state);
  });

  router.post("/identity-commitments", identityLimiter, (req, res, next) => {
    const parseResult = addCommitmentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "ValidationError",
        issues: parseResult.error.format(),
      });
    }

    try {
      const commitment = normalizeCommitment(parseResult.data.commitment);
      groupService.addCommitment(commitment);
      const state = groupService.getState();
      res.status(201).json({
        commitment,
        root: state.root,
        size: state.size,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

