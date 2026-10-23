import { HomeDashboard } from "./home-dashboard";
import { WorkspaceGate } from "./workspace-gate";

export default function Home() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <HomeDashboard />;
  }

  return <WorkspaceGate />;
}
