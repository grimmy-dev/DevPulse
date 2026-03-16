"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { client } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const intervals = [
  { label: "1 min", value: 1 },
  { label: "5 min", value: 5 },
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
];

interface Project {
  id: string;
  name: string;
  slug: string;
}
interface Endpoint {
  id: string;
  name: string;
  url: string;
  projectId: string;
  intervalMinutes: number;
  degradedMs: number;
  timeoutMs: number;
  alertEmail: string | null;
  isActive: boolean;
}

export default function EditEndpointForm({
  endpoint,
  projects,
}: {
  endpoint: Endpoint;
  projects: Project[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: endpoint.name,
    url: endpoint.url,
    intervalMinutes: endpoint.intervalMinutes,
    degradedMs: endpoint.degradedMs,
    timeoutMs: endpoint.timeoutMs,
    alertEmail: endpoint.alertEmail ?? "",
  });

  function set(key: string, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!form.url || !form.name) {
      setError("Name and URL are required.");
      return;
    }

    setLoading(true);
    setError(null);

    const { error } = await client.endpoints({ id: endpoint.id }).patch({
      name: form.name,
      url: form.url,
      intervalMinutes: form.intervalMinutes,
      degradedMs: form.degradedMs,
      timeoutMs: form.timeoutMs,
      alertEmail: form.alertEmail || undefined,
    });

    setLoading(false);

    if (error) {
      toast.error("Failed to update endpoint.");
      return;
    }

    toast.success("Endpoint updated");
    router.push(`/endpoints/${endpoint.id}`);
    router.refresh();
  }

  return (
    <div className="p-6 max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <p className="text-[10px] tracking-widest text-muted-foreground uppercase font-mono">
          Edit endpoint
        </p>
        <h1 className="text-xl font-bold tracking-tight font-mono mt-0.5">
          {endpoint.name}
        </h1>
      </div>

      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
            Endpoint details
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
              URL <span className="text-primary">*</span>
            </Label>
            <Input
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
              className="font-mono text-sm rounded-sm h-9"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
              Display name <span className="text-primary">*</span>
            </Label>
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className="font-mono text-sm rounded-sm h-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
            Monitoring config
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
              Ping interval
            </Label>
            <div className="flex gap-2">
              {intervals.map((i) => (
                <button
                  key={i.value}
                  onClick={() => set("intervalMinutes", i.value)}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-mono rounded-sm border transition-colors",
                    form.intervalMinutes === i.value
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {i.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                Degraded threshold (ms)
              </Label>
              <Input
                type="number"
                value={form.degradedMs}
                onChange={(e) => set("degradedMs", Number(e.target.value))}
                className="font-mono text-sm rounded-sm h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                Timeout (ms)
              </Label>
              <Input
                type="number"
                value={form.timeoutMs}
                onChange={(e) => set("timeoutMs", Number(e.target.value))}
                className="font-mono text-sm rounded-sm h-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-mono font-semibold tracking-widest uppercase text-muted-foreground">
            Alert email
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4">
          <div className="flex flex-col gap-1.5">
            <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
              Email
            </Label>
            <Input
              type="email"
              placeholder="you@example.com"
              value={form.alertEmail}
              onChange={(e) => set("alertEmail", e.target.value)}
              className="font-mono text-sm rounded-sm h-9"
            />
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-xs text-destructive font-mono">{error}</p>}

      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          className="font-mono text-xs text-muted-foreground"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          className="font-mono text-xs rounded-sm h-8 px-6"
          onClick={submit}
          disabled={loading}
        >
          {loading ? "Saving..." : "Save changes →"}
        </Button>
      </div>
    </div>
  );
}
