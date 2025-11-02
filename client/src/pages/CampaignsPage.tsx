import { useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import { Card } from "../components/ui/Card";
import { Stat } from "../components/ui/Stat";
import { fetchCampaigns, type Campaign } from "../lib/api";
import styles from "./Page.module.css";

export function CampaignsPage() {
  const campaignsQuery = useQuery({
    queryKey: ["campaigns", "catalog"],
    queryFn: ({ signal }) => fetchCampaigns(signal),
    staleTime: 30_000,
  });

  const campaigns = campaignsQuery.data ?? [];

  const { totalVolume, totalDonations } = useMemo(() => {
    return campaigns.reduce(
      (acc, campaign) => {
        acc.totalVolume += campaign.totalAmount;
        acc.totalDonations += campaign.donationCount;
        return acc;
      },
      { totalVolume: 0, totalDonations: 0 }
    );
  }, [campaigns]);

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
    []
  );

  const numberFormatter = useMemo(() => new Intl.NumberFormat("en-US"), []);

  return (
    <section className={styles.section}>
      <header>
        <h1 className={styles.title}>Campaigns</h1>
        <p className={styles.subtitle}>
          Explore active donation campaigns, review their focus areas, and
          choose where to pledge your anonymous support. Each listing displays
          real-time totals derived from verified anonymous proofs.
        </p>
      </header>

      <div className={styles.metricGrid}>
        <Stat
          label="Active campaigns"
          value={numberFormatter.format(campaigns.length)}
          hint="Accepting anonymous donations"
        />
        <Stat
          label="Total raised"
          value={currencyFormatter.format(totalVolume)}
          hint="Across every campaign"
        />
        <Stat
          label="Donations logged"
          value={numberFormatter.format(totalDonations)}
          hint="Verified Semaphore proofs"
        />
      </div>

      {campaignsQuery.isLoading ? (
        <div className={`${styles.statusMessage} ${styles.statusInfo}`}>
          Loading campaigns…
        </div>
      ) : null}

      {campaignsQuery.isError ? (
        <div className={`${styles.statusMessage} ${styles.statusError}`}>
          Unable to fetch campaigns. Please ensure the coordinator API is
          running and try again.
        </div>
      ) : null}

      {campaigns.length === 0 && !campaignsQuery.isLoading ? (
        <Card
          title="No campaigns yet"
          subtitle="Seed the database to explore how campaigns appear with aggregates and descriptions."
        >
          <p className={styles.helper}>
            Run <code>npm run db:seed --prefix server</code> then refresh this
            page to see live campaign entries.
          </p>
        </Card>
      ) : null}

      {campaigns.length > 0 ? (
        <div className={styles.cardsGrid}>
          {campaigns.map((campaign: Campaign) => (
            <Card
              key={campaign.id}
              title={campaign.name}
              subtitle={campaign.description ?? "No description provided."}
            >
              <div className={styles.campaignStats}>
                <div className={styles.campaignStat}>
                  <span className={styles.campaignStatLabel}>Total raised</span>
                  <span className={styles.campaignStatValue}>
                    {currencyFormatter.format(campaign.totalAmount)}
                  </span>
                </div>
                <div className={styles.campaignStat}>
                  <span className={styles.campaignStatLabel}>Donations</span>
                  <span className={styles.campaignStatValue}>
                    {numberFormatter.format(campaign.donationCount)}
                  </span>
                </div>
                <div className={styles.campaignStat}>
                  <span className={styles.campaignStatLabel}>Average gift</span>
                  <span className={styles.campaignStatValue}>
                    {campaign.donationCount > 0
                      ? currencyFormatter.format(campaign.averageAmount)
                      : "—"}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}

