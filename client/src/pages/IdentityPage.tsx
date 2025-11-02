import { useEffect, useMemo, useState } from "react";

import { useMutation, useQuery } from "@tanstack/react-query";

import {
  fetchGroupState,
  registerIdentityCommitment,
} from "../lib/api";
import {
  clearIdentity,
  createIdentity,
  getIdentityCommitment,
  loadIdentity,
  saveIdentity,
} from "../lib/identity";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import styles from "./Page.module.css";

type StatusState =
  | { type: "success" | "error"; message: string }
  | null;

export function IdentityPage() {
  const [identity, setIdentity] = useState(() => loadIdentity());
  const [status, setStatus] = useState<StatusState>(null);

  useEffect(() => {
    setIdentity(loadIdentity());
  }, []);

  const commitment = useMemo(
    () => (identity ? getIdentityCommitment(identity) : null),
    [identity]
  );

  const groupQuery = useQuery({
    queryKey: ["group"],
    queryFn: ({ signal }) => fetchGroupState(signal),
    refetchInterval: 30000,
  });

  const registerMutation = useMutation({
    mutationFn: registerIdentityCommitment,
    onSuccess: () => {
      setStatus({ type: "success", message: "Commitment synced with coordinator" });
      groupQuery.refetch();
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Failed to join the donor group";
      setStatus({ type: "error", message });
    },
  });

  const groupState = groupQuery.data;
  const isMember = commitment
    ? groupState?.commitments.includes(commitment) ?? false
    : false;

  const handleGenerateIdentity = () => {
    const next = createIdentity();
    saveIdentity(next);
    setIdentity(next);
    setStatus({
      type: "success",
      message: "New Semaphore identity generated locally",
    });
  };

  const handleReset = () => {
    clearIdentity();
    setIdentity(null);
    setStatus(null);
  };

  const handleJoinGroup = () => {
    if (!commitment) {
      return;
    }
    registerMutation.mutate(commitment);
  };

  const handleCopyCommitment = async () => {
    if (!commitment) return;
    try {
      await navigator.clipboard.writeText(commitment);
      setStatus({ type: "success", message: "Commitment copied to clipboard" });
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        message: "Unable to copy commitment. Copy manually instead.",
      });
    }
  };

  return (
    <section className={styles.section}>
      <header>
        <h1 className={styles.title}>Identity & Membership</h1>
        <p className={styles.subtitle}>
          Generate a Semaphore identity, join the donor group, and sync your
          commitment with the coordinator.
        </p>
      </header>

      <Card title="Identity lifecycle" subtitle="Your identity keys are generated and stored entirely within this browser. Only the commitment hash is shared with the backend.">

        {identity ? (
          <>
            <div className={styles.actions}>
              <Button variant="secondary" onClick={handleCopyCommitment}>Copy commitment</Button>
              <Button variant="primary" onClick={handleJoinGroup} disabled={registerMutation.isPending || isMember}>
                {isMember ? "Already joined" : "Join donor group"}
              </Button>
              <Button variant="secondary" onClick={handleGenerateIdentity} disabled={registerMutation.isPending}>Regenerate identity</Button>
              <Button variant="secondary" onClick={handleReset} disabled={registerMutation.isPending}>Remove from this device</Button>
            </div>

            <div className={styles.status}>
              <strong>Status:</strong> {isMember ? "Member of donor group" : "Pending registration"}
            </div>

            <div className={styles.metricGrid}>
              <div className={styles.metricCard}>
                <div className={styles.metricLabel}>Identity commitment</div>
                <div className={styles.mono}>{commitment}</div>
              </div>
            </div>
          </>
        ) : (
          <div className={styles.actions}>
            <Button variant="primary" size="lg" onClick={handleGenerateIdentity}>Generate anonymous identity</Button>
          </div>
        )}

        {status ? (
          <div
            className={`${styles.status} ${
              status.type === "error" ? styles.statusError : ""
            }`}
          >
            {status.message}
          </div>
        ) : null}
      </Card>

      <Card title="Group state" subtitle="The coordinator exposes the latest Merkle tree root and registered commitments required to generate Semaphore membership proofs.">

        {groupQuery.isLoading && <p>Loading group state…</p>}
        {groupQuery.isError && (
          <p className={styles.statusError}>
            Unable to fetch group state. Ensure the backend is running.
          </p>
        )}

        {groupState && (
          <div className={styles.metricGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Tree depth</div>
              <div className={styles.metricValue}>{groupState.depth}</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Registered donors</div>
              <div className={styles.metricValue}>{groupState.size}</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Current root</div>
              <div className={`${styles.mono}`}>
                {groupState.root}
              </div>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}

