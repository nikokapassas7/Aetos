import { v } from "convex/values";

/** Value types a specification value can take. */
export const valueTypeValidator = v.union(
  v.literal("text"),
  v.literal("number"),
  v.literal("boolean"),
  v.literal("date"),
);
export type ValueType = "text" | "number" | "boolean" | "date";

/** A calendar day written as YYYY-MM-DD that exists on the calendar. */
export function isCalendarDay(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** True when the value matches its declared type and size limits. */
export function matchesValueType(
  valueType: ValueType,
  value: string | number | boolean,
) {
  switch (valueType) {
    case "text":
      return (
        typeof value === "string" && value.trim() !== "" && value.length <= 2000
      );
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "date":
      return isCalendarDay(value);
  }
}
