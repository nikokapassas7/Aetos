import { SiteReconciliation } from "./site-reconciliation";

export default async function SiteReconciliationPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  return <SiteReconciliation visitId={visitId} />;
}
