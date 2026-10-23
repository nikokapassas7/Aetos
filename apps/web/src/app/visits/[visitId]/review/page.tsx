import { EvidenceReview } from "./evidence-review";

export default async function EvidenceReviewPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  return <EvidenceReview visitId={visitId} />;
}
