import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "@/lib/client";

// ── keys ─────────────────────────────────────────────────────────────────────
export const keys = {
  endpoints: (projectId: string) => ["endpoints", projectId],
  endpoint: (id: string) => ["endpoint", id],
  pings: (endpointId: string) => ["pings", endpointId],
  session: (projectId: string) => ["session", projectId],
};

// ── hooks ─────────────────────────────────────────────────────────────────────
export function useEndpoints(
  projectId: string,
  initialData: any,
  hasActiveSession: boolean
) {
  return useQuery({
    queryKey: keys.endpoints(projectId),
    queryFn: async () => {
      const { data } = await client.endpoints.summary.get({
        query: { projectId },
      });
      return data;
    },
    initialData,
    refetchInterval: hasActiveSession ? 30 * 1000 : false,
    refetchOnWindowFocus: hasActiveSession,
  });
}

export function useEndpointDetail(
  id: string,
  initialData: any,
  hasActiveSession: boolean
) {
  return useQuery({
    queryKey: keys.endpoint(id),
    queryFn: async () => {
      const { data } = await client.endpoints({ id }).detail.get();
      return data;
    },
    initialData,
    refetchInterval: hasActiveSession ? 30 * 1000 : false,
  });
}

export function useSession(projectId: string, initialData: any) {
  return useQuery({
    queryKey: keys.session(projectId),
    queryFn: async () => {
      const { data } = await client.sessions({ projectId }).get();
      return data;
    },
    initialData,
    refetchInterval: 10 * 1000, // always poll session status
  });
}

export function useDeleteEndpoint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => client.endpoints({ id }).delete(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["endpoints"] }),
  });
}

export function usePauseEndpoint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      client.endpoints({ id }).patch({ isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["endpoints"] }),
  });
}
