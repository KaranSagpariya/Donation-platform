import { encodeBytes32String } from "ethers";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import type { AppDependencies } from "../app";
import type { SemaphoreProofPayload } from "../services/proof-service";
import { createHttpError } from "../utils/http-error";

const semaphoreProofSchema = z.object({
  merkleTreeDepth: z.number().int().positive(),
  merkleTreeRoot: z.string().min(1),
  nullifier: z.string().min(1),
  message: z.string().min(1),
  scope: z.string().min(1),
  points: z.array(z.string().min(1)).length(8),
});

const donationSchema = z.object({
  campaignId: z.number().int().positive(),
  amount: z.number().int().positive(),
  note: z.string().max(500).optional(),
  signal: z.string().min(1),
  proof: semaphoreProofSchema,
});

export function createDonationRouter(deps: AppDependencies) {
  const router = Router();
  const donationLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 8,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.post("/donate", donationLimiter, async (req, res, next) => {
    const parseResult = donationSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "ValidationError",
        issues: parseResult.error.format(),
      });
    }

    const { campaignId, amount, note, signal, proof } = parseResult.data;

    try {
      const campaign = deps.campaignService.getById(campaignId);
      const groupState = deps.groupService.getState();

      const encodedSignal = encodeBytes32String(signal);
      const encodedSignalDecimal = BigInt(encodedSignal).toString();

      if (encodedSignalDecimal !== proof.message) {
        throw createHttpError(400, "Signal mismatch with proof message");
      }

      deps.donationService.ensureNotDuplicate(campaignId, proof.nullifier);

      const proofResult = await deps.proofService.verifyDonationProof(
        proof as SemaphoreProofPayload,
        groupState.root,
        campaignId.toString()
      );

      const donation = deps.donationService.create({
        campaignId,
        amount,
        note,
        nullifierHash: proofResult.nullifierHash,
        merkleRoot: proofResult.merkleRoot,
        signal,
        proof,
      });

      // Get updated campaign stats after donation is created
      const summary = deps.campaignService.getSummary(campaignId);
      const campaignWithStats = {
        ...campaign,
        totalAmount: summary.totalAmount,
        donationCount: summary.donationCount,
        averageAmount: summary.averageAmount,
      };

      res.status(201).json({
        donation,
        campaign: campaignWithStats,
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/donations/recent", (req, res) => {
    const limitParam = Number(req.query.limit ?? 10);
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 10;
    const donations = deps.donationService.listRecent(limit);
    res.json(donations);
  });

  router.get("/donations/summary", (_req, res) => {
    const summary = deps.donationService.getGlobalSummary();
    res.json(summary);
  });

  return router;
}

