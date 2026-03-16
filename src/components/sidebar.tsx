"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  Bell,
  Plus,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { client } from "@/lib/client";
import { toast } from "sonner";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Add URL", href: "/endpoints/new", icon: PlusCircle, accent: true },
  { label: "Alerts", href: "/alerts", icon: Bell },
];

interface Project {
  id: string;
  name: string;
  slug: string;
}

export default function Sidebar({
  projects: initialProjects,
}: {
  projects: Project[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeSlug =
    searchParams.get("project") ?? initialProjects[0]?.slug ?? null;

  const [projects, setProjects] = useState(initialProjects);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  async function handleAddProject() {
    if (!newName.trim()) return;
    setLoading("add");

    const slug = newName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    const { data, error } = await client.projects.post({
      name: newName.trim(),
      slug,
    });

    setLoading(null);

    if (error || !data) return;

    setProjects((p) => [...p, data]);
    setNewName("");
    setAdding(false);
    toast.success(`Project "${newName.trim()}" created`);
    router.push(`/dashboard?project=${slug}`);
    router.refresh();
  }

  async function handleDeleteProject(project: Project) {
    if (
      !confirm(
        `Delete "${project.name}"? All endpoints and pings will be lost.`
      )
    )
      return;
    setLoading(project.id);

    await client.projects({ id: project.id }).delete();

    const remaining = projects.filter((p) => p.id !== project.id);
    setProjects(remaining);
    setLoading(null);
    toast.success(`Project deleted`);

    if (activeSlug === project.slug) {
      router.push(
        remaining.length
          ? `/dashboard?project=${remaining[0].slug}`
          : "/dashboard"
      );
    }
    router.refresh();
  }

  return (
    <aside className="w-56 shrink-0 border-r flex flex-col bg-card h-screen sticky top-0">
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <Link
            href={"/"}
            className="text-sm font-bold tracking-widest uppercase"
          >
            DevPulse
          </Link>
        </div>
      </div>

      <nav className="flex-1 py-4 flex flex-col gap-1 overflow-y-auto min-h-0">
        {/* Projects */}
        <div className="flex items-center justify-between px-4 mb-1 mt-1">
          <p className="text-[10px] tracking-widest text-muted-foreground uppercase">
            Projects
          </p>
          <button
            onClick={() => {
              setAdding(true);
              setNewName("");
            }}
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            <Plus size={12} />
          </button>
        </div>

        {/* Add project inline input */}
        {adding && (
          <div className="mx-2 mb-1 flex items-center gap-1">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddProject();
                if (e.key === "Escape") setAdding(false);
              }}
              placeholder="project name"
              className="flex-1 bg-background border border-border rounded-sm px-2 py-1 text-xs font-mono outline-none focus:border-primary/40 min-w-0"
            />
            <button
              onClick={handleAddProject}
              disabled={loading === "add"}
              className="text-primary hover:text-primary/80 transition-colors shrink-0"
            >
              <Check size={12} />
            </button>
            <button
              onClick={() => setAdding(false)}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* Project list */}
        {projects.map((p) => (
          <div
            key={p.slug}
            className={cn(
              "flex items-center gap-2 mx-2 px-2 py-1.5 rounded-sm text-xs transition-colors group",
              activeSlug === p.slug
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            <Link
              href={`/dashboard?project=${p.slug}`}
              className="flex items-center gap-2 flex-1 min-w-0"
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full shrink-0",
                  activeSlug === p.slug
                    ? "bg-primary"
                    : "bg-muted-foreground/30"
                )}
              />
              <span className="truncate">{p.name}</span>
            </Link>
            <button
              onClick={() => handleDeleteProject(p)}
              disabled={loading === p.id}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all shrink-0"
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}

        {projects.length === 0 && !adding && (
          <p className="px-4 text-[10px] text-muted-foreground/50 font-mono">
            No projects yet.
          </p>
        )}

        <Separator className="my-3" />

        {/* Navigation */}
        <p className="text-[10px] tracking-widest text-muted-foreground uppercase px-4 mb-1">
          Navigation
        </p>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={
              item.accent && activeSlug
                ? `${item.href}?project=${activeSlug}`
                : item.href
            }
            className={cn(
              "flex items-center gap-2 mx-2 px-2 py-1.5 rounded-sm text-xs transition-colors",
              item.accent
                ? "text-primary/80 hover:text-primary hover:bg-primary/10"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            <item.icon size={13} />
            {item.label}
          </Link>
        ))}
      </nav>

      <Separator />
      <div className="px-4 py-3 shrink-0">
        <p className="text-[10px] text-muted-foreground/40">devpulse · v0.1</p>
      </div>
    </aside>
  );
}
