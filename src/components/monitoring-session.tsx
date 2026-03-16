"use client";

import { useState, useEffect } from "react";
import { client } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Play, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const DURATIONS = [
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "1 hr", value: 60 },
  { label: "2 hr", value: 120 },
];

interface Session {
  id: string;
  projectId: string;
  endsAt: Date;
  stoppedAt: Date | null;
}

export default function MonitoringSession({
  projectId,
  initialSession,
}: {
  projectId: string;
  initialSession: Session | null;
}) {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [selectedDuration, setSelectedDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  // countdown timer
  useEffect(() => {
    if (!session) {
      setTimeLeft(null);
      return;
    }

    function tick() {
      const remaining = new Date(session!.endsAt).getTime() - Date.now();
      if (remaining <= 0) {
        setSession(null);
        setTimeLeft(null);
        return;
      }
      const m = Math.floor(remaining / 60000);
      const s = Math.floor((remaining % 60000) / 1000);
      setTimeLeft(`${m}m ${s.toString().padStart(2, "0")}s`);
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session]);

  async function handleStart() {
    setLoading(true);
    const { data } = await client.sessions.post({
      projectId,
      durationMinutes: selectedDuration,
    });
    if (data) {
      setSession(data);
      toast.success(`Monitoring started — ${selectedDuration} min session`);
    }
    setLoading(false);
  }

  async function handleStop() {
    setLoading(true);
    await client.sessions({ projectId }).stop.patch({});
    setLoading(false);
    setSession(null);
    toast.success("Monitoring stopped");
  }

  const isActive = !!session;

  return (
    <div className="flex items-center gap-2">
      {isActive ? (
        <>
          <div className="flex items-center gap-1.5 border border-primary/20 bg-primary/5 rounded-sm px-3 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
            <span className="font-mono text-xs text-primary tabular-nums">
              {timeLeft ?? "starting..."}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="font-mono text-xs rounded-sm h-8 gap-1.5 text-destructive hover:text-destructive"
            onClick={handleStop}
            disabled={loading}
          >
            <Square size={11} /> Stop
          </Button>
        </>
      ) : (
        <>
          <div className="flex gap-1">
            {DURATIONS.map((d) => (
              <button
                key={d.value}
                onClick={() => setSelectedDuration(d.value)}
                className={cn(
                  "px-2 py-1 text-[10px] font-mono rounded-sm border transition-colors",
                  selectedDuration === d.value
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            className="font-mono text-xs rounded-sm h-8 gap-1.5"
            onClick={handleStart}
            disabled={loading}
          >
            <Play size={11} /> Start monitoring
          </Button>
        </>
      )}
    </div>
  );
}
