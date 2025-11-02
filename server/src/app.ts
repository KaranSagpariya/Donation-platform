import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import type { Db } from "./db";
import { env } from "./env";
import { errorHandler } from "./middleware/error-handler";
import { notFoundHandler } from "./middleware/not-found";
import { createApiRouter } from "./routes";
import type { CampaignService } from "./services/campaign-service";
import type { DonationService } from "./services/donation-service";
import type { GroupService } from "./services/group-service";
import type { ProofService } from "./services/proof-service";

export interface AppDependencies {
  db: Db;
  groupService: GroupService;
  campaignService: CampaignService;
  donationService: DonationService;
  proofService: ProofService;
}

export function createApp(deps: AppDependencies) {
  const app = express();

  app.set("trust proxy", true);
  app.locals.db = deps.db;
  app.locals.groupService = deps.groupService;
  app.locals.campaignService = deps.campaignService;
  app.locals.donationService = deps.donationService;
  app.locals.proofService = deps.proofService;

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN ?? "*",
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false }));

  const morganFormat = env.NODE_ENV === "production" ? "combined" : "dev";
  app.use(morgan(morganFormat));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/", apiLimiter);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api", createApiRouter(deps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

