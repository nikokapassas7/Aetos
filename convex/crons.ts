import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "Clean abandoned evidence uploads",
  { hourUTC: 4, minuteUTC: 20 },
  internal.evidence.cleanupOrphanedUploads,
  {},
);

export default crons;
