"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { client } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export default function AddEndpointForm({
  projects,
  defaultProjectId,
}: {
  projects: Project[];
  defaultProjectId?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    projectId: defaultProjectId ?? projects[0]?.id ?? "",
    name: "",
    url: "",
    intervalMinutes: 5,
    degradedMs: 500,
    timeoutMs: 5000,
    alertEmail: "",
  });

  function set(key: string, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!form.url || !form.name || !form.projectId) {
      setError("Name, URL and project are required.");
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error } = await client.endpoints.post({
      projectId: form.projectId,
      name: form.name,
      url: form.url,
      intervalMinutes: form.intervalMinutes,
      degradedMs: form.degradedMs,
      timeoutMs: form.timeoutMs,
      alertEmail: form.alertEmail || undefined,
    });

    setLoading(false);

    if (error) {
      toast.error("Failed to add endpoint. Check the URL and try again.");
      return;
    }

    // redirect to dashboard with the right project
    const project = projects.find((p) => p.id === form.projectId);
    toast.success("Endpoint added — monitoring starts now");
    router.push(`/dashboard?project=${project?.slug ?? ""}`);
    router.refresh();
  }

  return (
    <div className="p-6 max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <p className="text-[10px] tracking-widest text-muted-foreground uppercase font-mono">
          New endpoint
        </p>
        <h1 className="text-xl font-bold tracking-tight font-mono mt-0.5">
          Add endpoint
        </h1>
        <p className="text-xs text-muted-foreground font-mono mt-1">
          DevPulse starts pinging immediately after you save.
        </p>
      </div>

      {/* Endpoint details */}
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
              placeholder="https://api.yourdomain.com/health"
              value={form.url}
              onChange={(e) => set("url", e.target.value)}
              className="font-mono text-sm rounded-sm h-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                Display name <span className="text-primary">*</span>
              </Label>
              <Input
                placeholder="e.g. Auth API"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="font-mono text-sm rounded-sm h-9"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                Project <span className="text-primary">*</span>
              </Label>
              <Select
                value={form.projectId}
                onValueChange={(v) => set("projectId", v)}
              >
                <SelectTrigger className="font-mono text-sm rounded-sm h-9">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem
                      key={p.id}
                      value={p.id}
                      className="font-mono text-sm"
                    >
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monitoring config */}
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
                      : "border-border text-muted-foreground hover:text-foreground hover:border-border/80"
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

      {/* Alerts */}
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
            <p className="text-[10px] text-muted-foreground font-mono">
              One alert when endpoint goes down. One when it recovers.
            </p>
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
          {loading ? "Adding..." : "Start monitoring →"}
        </Button>
      </div>
    </div>
  );
}
