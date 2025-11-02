import { Router } from "express";

import type { AppDependencies } from "../app";
import { createCampaignRouter } from "./campaigns";
import { createDonationRouter } from "./donations";
import { createGroupRouter } from "./group";

export function createApiRouter(deps: AppDependencies) {
  const router = Router();

  router.use(createGroupRouter(deps));
  router.use(createCampaignRouter(deps));
  router.use(createDonationRouter(deps));

  return router;
}

