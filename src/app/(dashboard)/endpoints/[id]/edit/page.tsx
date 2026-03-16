import EditEndpointForm from "@/components/edit-endpoint-form";
import db from "@/db";
import { endpoints, projects } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function EditEndpointPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [endpoint] = await db
    .select()
    .from(endpoints)
    .where(eq(endpoints.id, id))
    .limit(1);

  if (!endpoint) notFound();

  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.createdAt);

  return <EditEndpointForm endpoint={endpoint} projects={allProjects} />;
}
