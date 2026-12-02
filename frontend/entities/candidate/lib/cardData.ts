/** Presentation helpers shared by the live and test-mode candidate pages. */

import { isRejectStage } from "./stages";

export type CandidateBucket = "new" | "active" | "reserve";

export const BUCKET_LABELS: Record<CandidateBucket, string> = {
  new: "Новый",
  active: "В работе",
  reserve: "В резерве",
};

export const BUCKET_TABS = [
  ["all", "Все"],
  ["new", "Новые"],
  ["active", "В работе"],
  ["reserve", "Резерв"],
] as const;

export type BucketFilter = (typeof BUCKET_TABS)[number][0];

/** Live API statuses -> pool bucket. */
export function bucketFromStatus(status: string): CandidateBucket {
  if (status === "rejected") return "reserve";
  if (status === "unassigned" || status === "new") return "new";
  return "active";
}

/** A candidate sitting on a rejection stage belongs to the reserve pool. */
export function candidateBucket(status: string, stageName?: string | null): CandidateBucket {
  return isRejectStage(stageName) ? "reserve" : bucketFromStatus(status);
}

/** Drops the technical id suffix, e.g. "Product Designer (f4232a713a4a)". */
export function cleanVacancyTitle(title?: string | null): string {
  return (title ?? "")
    .replace(/\s*\([0-9a-f]{8,}\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function parseSkills(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,;]+/)
      : [];
  return list
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
