import { z } from "zod";

const DEFAULT_API_BASE = "http://localhost:4000/api";

function getApiBase() {
  return import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE;
}

async function handleResponse<T>(response: Response, schema: z.ZodSchema<T>) {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  const data = await response.json();
  return schema.parse(data);
}

const groupSchema = z.object({
  depth: z.number(),
  root: z.string(),
  size: z.number(),
  commitments: z.array(z.string()),
});

export type GroupState = z.infer<typeof groupSchema>;

const commitmentSchema = z.object({
  commitment: z.string(),
  root: z.string(),
  size: z.number(),
});

const campaignSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  createdAt: z.string(),
  totalAmount: z.number(),
  donationCount: z.number(),
  averageAmount: z.number(),
});

export type Campaign = z.infer<typeof campaignSchema>;

const donationSchema = z.object({
  donation: z.object({
    id: z.number(),
    campaignId: z.number(),
    amount: z.number(),
    note: z.string().nullable(),
    nullifierHash: z.string(),
    merkleRoot: z.string(),
    signal: z.string(),
    proof: z.string().nullable(),
    createdAt: z.string(),
  }),
  campaign: campaignSchema,
});

const recentDonationSchema = z.object({
  id: z.number(),
  campaignId: z.number(),
  amount: z.number(),
  note: z.string().nullable(),
  nullifierHash: z.string(),
  merkleRoot: z.string(),
  signal: z.string(),
  proof: z.string().nullable(),
  createdAt: z.string(),
  campaignName: z.string(),
});

const donationSummarySchema = z.object({
  totalAmount: z.number(),
  donationCount: z.number(),
});

export async function fetchGroupState(signal?: AbortSignal) {
  const res = await fetch(`${getApiBase()}/group`, { signal });
  return handleResponse(res, groupSchema);
}

export async function registerIdentityCommitment(commitment: string) {
  const res = await fetch(`${getApiBase()}/identity-commitments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ commitment }),
  });

  return handleResponse(res, commitmentSchema);
}

export async function fetchCampaigns(signal?: AbortSignal) {
  const res = await fetch(`${getApiBase()}/campaigns`, { signal });
  return handleResponse(res, z.array(campaignSchema));
}

interface SubmitDonationInput {
  campaignId: number;
  amount: number;
  note?: string;
  signal: string;
  proof: unknown;
}

export async function submitDonation(payload: SubmitDonationInput) {
  const res = await fetch(`${getApiBase()}/donate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse(res, donationSchema);
}

export async function fetchRecentDonations(limit = 5, signal?: AbortSignal) {
  const url = new URL(`${getApiBase()}/donations/recent`);
  url.searchParams.set("limit", String(limit));
  const res = await fetch(url, { signal });
  return handleResponse(res, z.array(recentDonationSchema));
}

export async function fetchDonationSummary(signal?: AbortSignal) {
  const res = await fetch(`${getApiBase()}/donations/summary`, { signal });
  return handleResponse(res, donationSummarySchema);
}

