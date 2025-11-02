import { useState } from "react";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Group } from "@semaphore-protocol/group";
import { generateProof } from "@semaphore-protocol/proof";
import { z } from "zod";

import {
  fetchCampaigns,
  fetchGroupState,
  submitDonation,
  type Campaign,
} from "../lib/api";
import { loadIdentity } from "../lib/identity";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import styles from "./Page.module.css";

const donationSchema = z.object({
  campaignId: z.number().int().positive(),
  amount: z.number().int().positive(),
  note: z.string().max(400).optional(),
});

const SNARK_ARTIFACTS = {
  wasm: "/circuits/semaphore.wasm",
  zkey: "/circuits/semaphore_16.zkey",
};

type FormState = {
  campaignId: number | "";
  amount: string;
  note: string;
};

type StatusState =
  | { type: "success" | "error" | "info"; message: string }
  | null;

export function DonatePage() {
  const identity = loadIdentity();
  const [formState, setFormState] = useState<FormState>({
    campaignId: "",
    amount: "",
    note: "",
  });
  const [status, setStatus] = useState<StatusState>(null);

  const groupQuery = useQuery({
    queryKey: ["group"],
    queryFn: ({ signal }) => fetchGroupState(signal),
    refetchInterval: 15000,
  });

  const campaignsQuery = useQuery({
    queryKey: ["campaigns"],
    queryFn: ({ signal }) => fetchCampaigns(signal),
  });

  const donationMutation = useMutation({
    mutationFn: submitDonation,
    onMutate: () => {
      setStatus({ type: "info", message: "Generating proof and submitting donation…" });
    },
    onSuccess: () => {
      setStatus({ type: "success", message: "Donation recorded successfully" });
      setFormState((prev) => ({ ...prev, amount: "", note: "" }));
      groupQuery.refetch();
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Donation submission failed";
      setStatus({ type: "error", message });
    },
  });

  const groupState = groupQuery.data;
  const campaigns = campaignsQuery.data ?? [];

  const selectedCampaign: Campaign | undefined =
    typeof formState.campaignId === "number"
      ? campaigns.find((c) => c.id === formState.campaignId)
      : undefined;

  const handleChange = (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setFormState((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!identity || !groupState) {
      setStatus({
        type: "error",
        message: "Identity or group state unavailable. Register your identity first.",
      });
      return;
    }

    const parseResult = donationSchema.safeParse({
      campaignId: Number(formState.campaignId),
      amount: Number(formState.amount),
      note: formState.note?.trim() ? formState.note.trim() : undefined,
    });

    if (!parseResult.success) {
      setStatus({ type: "error", message: "Please fill out all required fields" });
      return;
    }

    const { campaignId, amount, note } = parseResult.data;
    const signal = `donate:${campaignId}`;
    const scope = campaignId.toString();

    const group = new Group(groupState.commitments);
    const memberIndex = group.indexOf(identity.commitment);

    if (memberIndex === -1) {
      setStatus({
        type: "error",
        message:
          "Your identity commitment is not in the donor group. Please join from the Identity tab.",
      });
      return;
    }

    try {
      const proof = await generateProof(
        identity,
        group,
        signal,
        scope,
        16,
        SNARK_ARTIFACTS
      );

      await donationMutation.mutateAsync({
        campaignId,
        amount,
        note,
        signal,
        proof,
      });
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Proof generation failed. Ensure artifacts are accessible.",
      });
    }
  };

  const disableForm = donationMutation.isPending || !identity || !groupState;

  return (
    <section className={styles.section}>
      <header>
        <h1 className={styles.title}>Submit Donation</h1>
        <p className={styles.subtitle}>
          Contribute anonymously to any campaign. Proof generation happens in
          your browser; only the encrypted commitment and donation metadata are
          shared with the coordinator.
        </p>
      </header>

      {!identity ? (
        <Card title="Identity required" subtitle="Generate and register a Semaphore identity before donating. Visit the Identity tab to get started.">
          <div className={styles.actions}>
            <Button to="/identity" variant="primary" size="lg">Go to Identity</Button>
          </div>
        </Card>
      ) : null}

      <Card title="Donation form" subtitle="Choose a campaign, set an amount, and optionally include an encrypted note for coordinators.">

        {campaignsQuery.isLoading ? <p>Loading campaigns…</p> : null}
        {campaignsQuery.isError ? (
          <p className={styles.statusError}>
            Unable to load campaigns. Confirm the backend is running.
          </p>
        ) : null}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="campaign" className={styles.label}>
              Campaign
            </label>
            <select
              id="campaign"
              className={styles.select}
              value={formState.campaignId}
              onChange={handleChange("campaignId")}
              disabled={disableForm || campaigns.length === 0}
            >
              <option value="">Select a campaign</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
            {selectedCampaign ? (
              <p className={styles.helper}>
                {selectedCampaign.description ?? "No description provided."}
              </p>
            ) : null}
          </div>

          <div className={styles.split}>
            <div className={styles.field}>
              <label htmlFor="amount" className={styles.label}>
                Amount
              </label>
              <input
                id="amount"
                type="number"
                min={1}
                step={1}
                className={styles.input}
                value={formState.amount}
                onChange={handleChange("amount")}
                disabled={disableForm}
                placeholder="100"
                required
              />
              <p className={styles.helper}>
                Use whole numbers to keep aggregates easy to verify.
              </p>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Semaphore signal</label>
              <div className={styles.mono}>
                {typeof formState.campaignId === "number"
                  ? `donate:${formState.campaignId}`
                  : "—"}
              </div>
              <p className={styles.helper}>
                The hashed signal is embedded in the proof; it never leaves
                your device in plaintext.
              </p>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="note" className={styles.label}>
              Optional encrypted note
            </label>
            <textarea
              id="note"
              className={styles.textarea}
              value={formState.note}
              onChange={handleChange("note")}
              disabled={disableForm}
              placeholder="Explain how you would like this donation to be used"
            />
            <p className={styles.helper}>
              Notes are stored server-side without linking to your identity.
            </p>
          </div>

          <div className={styles.actions}>
            <Button type="submit" variant="primary" size="lg" disabled={disableForm || campaigns.length === 0}>
              {donationMutation.isPending ? "Submitting…" : "Send anonymous donation"}
            </Button>
          </div>
        </form>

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

      {groupState ? (
        <Card title="Group snapshot">
          <div className={styles.metricGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Current root</div>
              <div className={styles.mono}>{groupState.root}</div>
            </div>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Registered donors</div>
              <div className={styles.metricValue}>{groupState.size}</div>
            </div>
          </div>
        </Card>
      ) : null}
    </section>
  );
}

