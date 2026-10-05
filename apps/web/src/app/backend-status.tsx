"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

function ConnectedStatus() {
  const status = useQuery(api.health.status);

  if (status === undefined) return <p>Checking the shared backend…</p>;
  return <p>Shared backend: {status}.</p>;
}

export function BackendStatus() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return <p>Set NEXT_PUBLIC_CONVEX_URL in apps/web/.env.local to connect.</p>;
  }

  return <ConnectedStatus />;
}

