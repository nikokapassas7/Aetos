export { cn } from "cn";

/** "Rev C" for a revision typed as "C", "Rev C" or "rev. C". */
export function revLabel(revision?: string | null) {
  const value = (revision ?? "").trim().replace(/^rev(ision)?\.?\s*/i, "");
  return value ? `Rev ${value}` : "Rev not recorded";
}
