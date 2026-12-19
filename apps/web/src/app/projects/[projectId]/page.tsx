import { redirect } from "next/navigation";

// A project opens on its equipment record.
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  redirect(`/projects/${projectId}/equipment`);
}
