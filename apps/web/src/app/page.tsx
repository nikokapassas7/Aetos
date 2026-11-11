import { StatusScreen } from "@/components/workspace-shell";
import { WorkspaceGate } from "./workspace-gate";

export default function Home() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <StatusScreen>
        <h1 className="text-2xl font-semibold tracking-tight">
          Sign-in is not configured
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This copy of Aetos Flow has no sign-in keys, so no project data is
          shown. Add the Clerk and Convex settings from{" "}
          <code className="readout text-xs">apps/web/.env.example</code>, or run{" "}
          <code className="readout text-xs">npm run preview:web</code> to look
          around with synthetic data.
        </p>
      </StatusScreen>
    );
  }

  return <WorkspaceGate />;
}
