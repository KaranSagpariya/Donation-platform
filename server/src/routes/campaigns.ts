import { Router } from "express";
import { z } from "zod";

import type { AppDependencies } from "../app";

const createCampaignSchema = z.object({
  name: z.string().min(3).max(120),
  description: z.string().max(400).optional(),
});

export function createCampaignRouter(deps: AppDependencies) {
  const router = Router();

  router.get("/campaigns", (_req, res) => {
    const campaigns = deps.campaignService.listWithAggregates();
    res.json(campaigns);
  });

  router.post("/campaigns", (req, res, next) => {
    const result = createCampaignSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "ValidationError",
        issues: result.error.format(),
      });
    }

    try {
      const campaign = deps.campaignService.create(result.data);
      res.status(201).json(campaign);
    } catch (error) {
      next(error);
    }
  });

  router.get("/campaigns/:id/summary", (req, res, next) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid campaign id" });
    }

    try {
      deps.campaignService.getById(id);
      const summary = deps.campaignService.getSummary(id);
      res.json(summary);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

