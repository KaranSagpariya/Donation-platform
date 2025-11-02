import { createApp } from "./app";
import { initDb } from "./db";
import { env } from "./env";
import { createCampaignService } from "./services/campaign-service";
import { createDonationService } from "./services/donation-service";
import { createGroupService } from "./services/group-service";
import { createProofService } from "./services/proof-service";

async function main() {
  const db = initDb();
  const groupService = createGroupService(db);
  const campaignService = createCampaignService(db);
  const donationService = createDonationService(db);
  const proofService = createProofService();
  const app = createApp({
    db,
    groupService,
    campaignService,
    donationService,
    proofService,
  });

  const server = app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });

  const shutdown = () => {
    console.log("Shutting down server...");
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});

