import { v } from "convex/values";
import { query } from "./_generated/server";

// Public by design: this endpoint exposes no customer data.
export const status = query({
  args: {},
  returns: v.literal("ready"),
  handler: () => "ready" as const,
});

