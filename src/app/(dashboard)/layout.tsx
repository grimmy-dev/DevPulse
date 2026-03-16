import db from "@/db";
import { projects } from "@/db/schema";
import Sidebar from "@/components/sidebar";
import { Suspense } from "react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.createdAt);

  return (
    <div className="h-screen overflow-hidden bg-background text-foreground flex font-mono">
      <Suspense fallback={<div className="w-56 border-r bg-card" />}>
        <Sidebar projects={allProjects} />
      </Suspense>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
