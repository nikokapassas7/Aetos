import { redirect } from "next/navigation";

/**
 * AI equipment suggestions are hidden until AI processing exists (product
 * decision, Nov 2026). The review screen is kept in suggestions-review.tsx
 * so it can come back without a rewrite.
 */
export default async function SuggestionReviewPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  redirect(`/visits/${visitId}/review`);
}
