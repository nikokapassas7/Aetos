import { SuggestionReview } from "./suggestions-review";

export default async function SuggestionReviewPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  return <SuggestionReview visitId={visitId} />;
}
