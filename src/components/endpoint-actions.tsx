"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useDeleteEndpoint, usePauseEndpoint } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Pause, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function EndpointActions({
  endpointId,
  isActive,
  projectSlug,
  projectId,
}: {
  endpointId: string;
  isActive: boolean;
  projectSlug: string;
  projectId: string;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const deleteMutation = useDeleteEndpoint();
  const pauseMutation = usePauseEndpoint();

  async function handleDelete() {
    if (!confirm("Delete this endpoint? This cannot be undone.")) return;
    await deleteMutation.mutateAsync(endpointId);
    qc.invalidateQueries({ queryKey: ["endpoints", projectId] });
    toast.success("Endpoint deleted");
    router.push(`/dashboard?project=${projectSlug}`);
  }

  async function handleTogglePause() {
    await pauseMutation.mutateAsync({ id: endpointId, isActive: !isActive });
    qc.invalidateQueries({ queryKey: ["endpoint", endpointId] });
    qc.invalidateQueries({ queryKey: ["endpoints", projectId] });
    toast.success(isActive ? "Endpoint paused" : "Endpoint resumed");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <Button
        variant="outline"
        size="sm"
        className="font-mono text-xs rounded-sm h-8 gap-1.5"
        onClick={() => router.refresh()}
      >
        <RefreshCw size={12} /> Refresh
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="font-mono text-xs rounded-sm h-8 gap-1.5"
        onClick={handleTogglePause}
        disabled={pauseMutation.isPending}
      >
        {isActive ? (
          <>
            <Pause size={12} /> Pause
          </>
        ) : (
          <>
            <Play size={12} /> Resume
          </>
        )}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="font-mono text-xs rounded-sm h-8 gap-1.5"
        asChild
      >
        <a href={`/endpoints/${endpointId}/edit`}>
          <Pencil size={12} /> Edit
        </a>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="font-mono text-xs rounded-sm h-8 gap-1.5 text-destructive hover:text-destructive"
        onClick={handleDelete}
        disabled={deleteMutation.isPending}
      >
        <Trash2 size={12} />{" "}
        {deleteMutation.isPending ? "Deleting..." : "Delete"}
      </Button>
    </div>
  );
}
