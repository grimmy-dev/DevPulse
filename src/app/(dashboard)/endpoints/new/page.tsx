import db from "@/db";
import { projects } from "@/db/schema";
import AddEndpointForm from "@/components/add-endpoint-form";

export default async function NewEndpointPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const params = await searchParams;
  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.createdAt);

  const defaultProject = params.project
    ? allProjects.find((p) => p.slug === params.project)
    : allProjects[0];

  return (
    <AddEndpointForm
      projects={allProjects}
      defaultProjectId={defaultProject?.id}
    />
  );
}
