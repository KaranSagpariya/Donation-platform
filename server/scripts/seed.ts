import { initDb } from "../src/db";
import { createCampaignService } from "../src/services/campaign-service";

const seedCampaigns = [
  {
    name: "Global Relief Fund",
    description:
      "Emergency aid fund supporting medical supplies, food security, and shelter logistics during climate disasters.",
  },
  {
    name: "Education Without Borders",
    description:
      "Scholarship pool for underrepresented communities pursuing privacy-preserving computing and cryptography degrees.",
  },
  {
    name: "Open-Source Civic Tech",
    description:
      "Micro-grants fuelling development of transparent governance tools and secure civic engagement platforms.",
  },
  {
    name: "Clean Water Now",
    description:
      "Deploy solar desalination and water purification systems for communities facing climate-driven drought.",
  },
  {
    name: "Disaster Rapid Response",
    description:
      "Pre-position emergency supplies and fund mutual-aid networks to mobilize within 12 hours of a catastrophe.",
  },
  {
    name: "Privacy Education Labs",
    description:
      "Sponsor curriculum and workshops teaching journalists and NGOs how to leverage modern privacy tools safely.",
  },
  {
    name: "Critical Infrastructure Defense",
    description:
      "Support open-source security audits that harden hospitals, water utilities, and civic infrastructure.",
  },
  {
    name: "Climate Justice Action Fund",
    description:
      "Channel legal aid and research grants to frontline communities fighting for climate accountability.",
  },
];

async function main() {
  const db = initDb();
  const campaignService = createCampaignService(db);

  for (const campaign of seedCampaigns) {
    const existing = campaignService.findByName(campaign.name);
    if (existing) {
      console.log(`✓ ${campaign.name} already seeded (id=${existing.id})`);
      continue;
    }

    const created = campaignService.create(campaign);
    console.log(`➕ Created campaign: ${created.name} (id=${created.id})`);
  }

  db.close();
}

main().catch((error) => {
  console.error("Failed to seed campaigns", error);
  process.exit(1);
});

