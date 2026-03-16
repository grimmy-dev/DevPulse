import Navbar from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import {
  Zap,
  BarChart2,
  AlertTriangle,
  Globe,
  Layers,
  BellOff,
  ArrowRight,
  Github,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── data ─────────────────────────────────────────────────────────────────────

const features = [
  {
    number: "01",
    icon: Zap,
    title: "Auto-ping every 5 min",
    description:
      "Add any URL and DevPulse starts pinging it immediately. No config, no YAML, no setup hell.",
  },
  {
    number: "02",
    icon: BarChart2,
    title: "Full response metrics",
    description:
      "Every ping records status code, latency in ms, and payload size. Trend charts for the last 10 pings.",
  },
  {
    number: "03",
    icon: AlertTriangle,
    title: "Degraded state detection",
    description:
      "A slow endpoint is not healthy. DevPulse flags degraded before it becomes down — the gap most tools miss.",
  },
  {
    number: "04",
    icon: BellOff,
    title: "One alert, no spam",
    description:
      "Email fires once when an endpoint first goes down. Another when it recovers. That's it. Your inbox stays clean.",
  },
  {
    number: "05",
    icon: Globe,
    title: "Public status page",
    description:
      "Share /status/your-project with anyone — no login required. Looks professional, costs you nothing extra.",
  },
  {
    number: "06",
    icon: Layers,
    title: "Projects & groups",
    description:
      "Organize endpoints under projects. Monitor your side projects separately. Switch context in one click.",
  },
];

const stats = [
  { value: "5m", label: "Ping interval" },
  { value: "3", label: "Health states" },
  { value: "0", label: "Alert spam" },
  { value: "∞", label: "URLs to monitor" },
];

const demoEndpoints = [
  { name: "/api/auth/login", status: "200", latency: "42ms", state: "healthy" },
  { name: "/api/users/me", status: "200", latency: "61ms", state: "healthy" },
  { name: "/api/payments/webhook", status: "503", latency: "—", state: "down" },
  { name: "/api/search", status: "200", latency: "312ms", state: "degraded" },
];

const badgeStrip = [
  { label: "Ping interval", value: "5 min" },
  { label: "Tracks", value: "Latency · Status · Payload Size" },
  { label: "Alerts on", value: "First Failure Only" },
  { label: "Notifies on", value: "Recovery" },
];

// ── helpers ───────────────────────────────────────────────────────────────────

// Only health-state colors stay semantic — shadcn has no "healthy/degraded" tokens
const stateBadgeClass: Record<string, string> = {
  healthy: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  degraded: "bg-yellow-500/10  text-yellow-500  border-yellow-500/20",
  down: "bg-destructive/10 text-destructive  border-destructive/20",
};

const stateTextClass: Record<string, string> = {
  healthy: "text-emerald-500",
  degraded: "text-yellow-500",
  down: "text-destructive",
};

// ── page ──────────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground font-mono">
      <Navbar />

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="flex flex-col lg:flex-row gap-16 items-start">
          {/* Left copy */}
          <div className="flex-1 flex flex-col gap-6">
            <div className="flex items-center gap-2">
              <span className="block w-8 h-px bg-primary" />
              <span className="text-xs tracking-widest text-primary uppercase">
                API Health Monitoring
              </span>
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
              Know before
              <br />
              <span className="text-primary">they</span> do.
            </h1>

            <p className="text-sm text-muted-foreground leading-relaxed max-w-md font-sans">
              Stop finding out your endpoints are down from someone else.
              DevPulse pings your URLs, tracks latency trends, and alerts you
              the moment something breaks.
            </p>

            <Button
              size="default"
              className="font-mono rounded-sm text-sm px-5 h-10"
              asChild
            >
              <Link href="/dashboard">Start Monitoring Free</Link>
            </Button>
          </div>

          {/* Right — terminal preview card */}
          <div className="flex-1 w-full">
            <Card className="rounded-sm overflow-hidden border">
              {/* Terminal chrome */}
              <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                </div>
                <span className="text-xs text-muted-foreground tracking-wide">
                  my-side-project
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-primary">live</span>
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-border">
                {demoEndpoints.map((ep) => (
                  <div
                    key={ep.name}
                    className="flex items-center justify-between px-4 py-3 hover:bg-accent/40 transition-colors"
                  >
                    <span className="text-xs text-foreground">{ep.name}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {ep.latency}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          stateTextClass[ep.state]
                        )}
                      >
                        {ep.status}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] px-1.5 py-0 rounded-sm capitalize font-mono",
                          stateBadgeClass[ep.state]
                        )}
                      >
                        {ep.state}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t bg-muted/30 flex items-center gap-6">
                <span className="text-[10px] text-muted-foreground">
                  last ping <span className="text-foreground">32s ago</span>
                </span>
                <span className="text-[10px] text-muted-foreground">
                  next in <span className="text-foreground">4m 28s</span>
                </span>
                <span className="text-[10px] text-muted-foreground ml-auto">
                  4 endpoints
                </span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Badge strip ── */}
      <div className="border-y bg-muted/20 py-4">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-around gap-2">
          {badgeStrip.map((item) => (
            <span
              key={item.label}
              className="flex items-center gap-1.5 border rounded-sm px-3 py-1.5 text-[11px] font-mono bg-card"
            >
              <span className="text-primary uppercase tracking-widest">
                {item.label}
              </span>
              <span className="text-green-500 font-medium">{item.value}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Features ── */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <div className="flex items-center gap-2 mb-4">
          <span className="block w-8 h-px bg-primary" />
          <span className="text-xs tracking-widest text-primary uppercase">
            What it does
          </span>
        </div>
        <h2 className="text-4xl font-bold mb-14 max-w-lg leading-tight font-sans tracking-tight">
          Built for devs who hate surprises.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border">
          {features.map((f) => (
            <div
              key={f.number}
              className="bg-background p-6 hover:bg-accent/30 transition-colors group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="p-2 border rounded-sm group-hover:border-primary/40 transition-colors">
                  <f.icon size={18} className="text-primary" />
                </div>
                <span className="text-xs text-muted-foreground/40 font-mono">
                  {f.number}
                </span>
              </div>
              <h3 className="text-sm font-semibold mb-2 font-sans text-foreground">
                {f.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed font-sans">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Stats ── */}
      <div className="border-t bg-muted/20">
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-2 md:grid-cols-4 gap-px bg-border rounded-md">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-background flex flex-col items-center justify-center py-1"
            >
              <span className="text-5xl font-bold text-primary tracking-tight">
                {s.value}
              </span>
              <span className="text-[10px] tracking-widest text-muted-foreground mt-2 uppercase">
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span className="text-sm font-bold tracking-widest uppercase font-mono">
              DevPulse
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            built on a sick weekend · ship it
          </p>
          <Separator className="max-w-xs" />
          <div className="flex items-center gap-6">
            <a
              key="Github"
              href="https://github.com/grimmy-dev/DevPulse"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors tracking-widest uppercase font-mono flex items-center gap-1"
            >
              <Github size={12} />
              Github
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
