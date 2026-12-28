import type { Tables } from "./database.generated";
import { z } from "zod";
export const samples = [
  [
    "Employee handbook",
    "Northstar Studio employees work a 37.5-hour week. Core collaboration hours are 10 AM to 3 PM Eastern. Report workplace concerns to People Operations. Learning expenses up to $600 per calendar year require manager approval.",
  ],
  [
    "Vacation policy",
    "Full-time employees receive 22 paid vacation days per calendar year. Request vacation through the People portal at least 10 business days in advance. A manager must approve leave. Up to 5 unused days carry over until March 31.",
  ],
  [
    "Remote work policy",
    "Employees may work remotely three days per week with manager approval. Use the company VPN and an encrypted laptop. For VPN access failures open an IT access ticket with your device ID. International remote work requires prior written approval from People Operations.",
  ],
  [
    "Security policy",
    "Report suspected phishing immediately to Security using the report button. Do not open attachments. Require multifactor authentication for all accounts. If a device is lost, open an urgent Security ticket within 15 minutes.",
  ],
  [
    "Employee onboarding",
    "On day one, activate your account and enroll in multifactor authentication. Complete security training within five business days. Schedule a mentor meeting by Friday. Ask IT for missing equipment through a Hardware ticket.",
  ],
  [
    "IT support procedures",
    "Open an Access ticket for VPN or sign-in issues. Include your device ID and error message, never a password. For equipment replacements select Hardware. The help desk operates Monday through Friday, 8 AM to 6 PM Eastern.",
  ],
  [
    "Travel expenses",
    "Submit receipts in the finance portal within 14 days. Meals are capped at $65 per day. Obtain written approval before booking flights.",
  ],
];
export const ticket = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(3).max(900),
    category: z.enum(["Access", "Hardware", "Security", "Other"]),
    priority: z.enum(["Low", "Normal", "High"]),
  })
  .strict();
export type Ticket = z.infer<typeof ticket>;
export type Hit = Pick<Tables["chunks"], "doc" | "seq" | "page" | "body"> & {
  title: string;
  score: number;
};
export type Step = { name: string; ms: number; result: unknown };
export type Turn = {
  question: string;
  answer: string;
  hits: Hit[];
  citations: number[];
  usage?: unknown;
  retrievalMs: number;
  generationMs: number;
};
export type Data = {
  published?: boolean;
  hash?: string;
  path?: string;
  sample?: number;
  size?: number;
  model?: string;
  total?: number;
  error?: string;
  turns?: Turn[];
  ticket?: Ticket;
  steps?: Step[];
  proposal?: string;
  history?: string[];
  expires?: number;
  result?: unknown;
};
export type Item = {
  id: string;
  title: string;
  kind: "document" | "ticket" | "proposal" | "chat" | "run" | "evaluation";
  state: string;
  data: Data;
  updated: string;
  created: string;
};
export type Member = {
  id: string;
  email: string;
  role: "admin" | "pending" | "blocked" | "employee";
};
export type Snapshot = {
  role?: Member["role"];
  members?: Member[];
  items: Item[];
  demo: boolean;
  email: string;
  chat: string;
  model: string;
  enabled: boolean;
  local: boolean;
};
export const sections = [
  "Activity",
  "Ask a question",
  "Documents",
  "Search",
  "Get help",
  "My tickets",
  "Directory",
  "Settings",
];

export function displayState(state: string) {
  const labels: Record<string, string> = {
    Indexed: "Searchable",
    Ready: "Ready to prepare",
    Indexing: "Preparing",
    Continue: "Partially prepared",
    "Reindex required": "Update needed",
  };
  return labels[state] ?? state;
}
