import { VisitPreparation } from "./visit-preparation";

export default async function VisitPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  return <VisitPreparation visitId={visitId} />;
}
