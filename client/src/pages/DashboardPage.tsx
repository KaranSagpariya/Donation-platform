import { useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import {
  fetchCampaigns,
  fetchDonationSummary,
  fetchGroupState,
  fetchRecentDonations,
} from "../lib/api";
import { Card } from "../components/ui/Card";
import styles from "./Page.module.css";

export function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ["donations", "summary"],
    queryFn: ({ signal }) => fetchDonationSummary(signal),
  });

  const campaignsQuery = useQuery({
    queryKey: ["campaigns"],
    queryFn: ({ signal }) => fetchCampaigns(signal),
  });

  const recentQuery = useQuery({
    queryKey: ["donations", "recent"],
    queryFn: ({ signal }) => fetchRecentDonations(6, signal),
  });

  const groupQuery = useQuery({
    queryKey: ["group"],
    queryFn: ({ signal }) => fetchGroupState(signal),
    refetchInterval: 20000,
  });

  const campaigns = campaignsQuery.data ?? [];
  const globalSummary = summaryQuery.data;
  const recentDonations = recentQuery.data ?? [];
  const totalDonors = groupQuery.data?.size ?? 0;

  const topCampaigns = useMemo(() => {
    return [...campaigns]
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 5);
  }, [campaigns]);

  const totalVolume = globalSummary?.totalAmount ?? 0;
  const totalDonations = globalSummary?.donationCount ?? 0;
  const averageDonation = totalDonations > 0 ? totalVolume / totalDonations : 0;

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
    []
  );

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat("en-US"),
    []
  );

  return (
    <section className={styles.section}>
      <header>
        <h1 className={styles.title}>Insights & Transparency</h1>
        <p className={styles.subtitle}>
          Monitor anonymized donation flows, campaign performance, and
          zero-knowledge verification health without exposing individual donor
          data.
        </p>
      </header>
      <Card title="Network pulse" subtitle="Realtime snapshot of anonymous participation across all campaigns.">
        <div className={styles.metricGrid}>
          <div className={styles.metricCard}>
            <div className={styles.metricLabel}>Total volume</div>
            <div className={styles.metricValue}>
              {currencyFormatter.format(totalVolume)}
            </div>
          </div>
          <div className={styles.metricCard}>
            <div className={styles.metricLabel}>Donations logged</div>
            <div className={styles.metricValue}>
              {numberFormatter.format(totalDonations)}
            </div>
          </div>
          <div className={styles.metricCard}>
            <div className={styles.metricLabel}>Registered donors</div>
            <div className={styles.metricValue}>
              {numberFormatter.format(totalDonors)}
            </div>
          </div>
          <div className={styles.metricCard}>
            <div className={styles.metricLabel}>Avg. donation</div>
            <div className={styles.metricValue}>
              {currencyFormatter.format(averageDonation || 0)}
            </div>
          </div>
        </div>
      </Card>

      <Card title="Campaign performance" subtitle="Ranking by cumulative volume. Figures are derived from verified donor-only proofs.">

        {campaignsQuery.isLoading ? <p>Loading campaigns…</p> : null}
        {campaignsQuery.isError ? (
          <p className={styles.statusError}>
            Unable to load campaign metrics at this time.
          </p>
        ) : null}

        {campaigns.length > 0 ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Donations</th>
                <th>Total raised</th>
                <th>Average</th>
              </tr>
            </thead>
            <tbody>
              {topCampaigns.map((campaign) => (
                <tr key={campaign.id}>
                  <td>
                    <div>{campaign.name}</div>
                    <div className={styles.helper}>{campaign.description}</div>
                  </td>
                  <td>{numberFormatter.format(campaign.donationCount)}</td>
                  <td>{currencyFormatter.format(campaign.totalAmount)}</td>
                  <td>
                    {currencyFormatter.format(
                      campaign.donationCount > 0
                        ? campaign.totalAmount / campaign.donationCount
                        : 0
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.helper}>No campaigns have received donations yet.</p>
        )}
      </Card>

      <Card title="Recent anonymous activity" subtitle="Proof-backed donations streaming in newest first. No identities, only verified impact.">

        {recentQuery.isLoading ? <p>Fetching recent donations…</p> : null}
        {recentQuery.isError ? (
          <p className={styles.statusError}>
            Unable to retrieve recent donation activity.
          </p>
        ) : null}

        {recentDonations.length > 0 ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Amount</th>
                <th>Nullifier</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {recentDonations.map((donation) => (
                <tr key={donation.id}>
                  <td>
                    <span className={styles.pill}>{donation.campaignName}</span>
                  </td>
                  <td>{currencyFormatter.format(donation.amount)}</td>
                  <td className={styles.mono}>
                    {donation.nullifierHash.slice(0, 12)}…
                  </td>
                  <td>{new Date(donation.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.helper}>No donations recorded yet.</p>
        )}
      </Card>
    </section>
  );
}

