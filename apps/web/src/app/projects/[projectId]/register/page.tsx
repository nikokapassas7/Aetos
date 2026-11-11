import { redirect } from "next/navigation";

// The register and the lookup are one Equipment screen now.
export default async function ProjectRegisterPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  redirect(`/projects/${projectId}/equipment`);
}
