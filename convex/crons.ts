import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Does nothing unless the deployment is the hosted demo with nightly reset on.
crons.daily(
  "Reset hosted demo data",
  { hourUTC: 6, minuteUTC: 0 },
  internal.demo.nightlyReset,
  {},
);

export default crons;
