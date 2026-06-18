import { Check, Minus, TriangleAlert, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Verdict } from "@/types";

const config: Record<Verdict, { icon: typeof Check; badge: string; glow: string; label: string }> = {
  "Likely not worth it": {
    icon: TriangleAlert,
    badge: "border-danger/30 bg-danger/10 text-danger",
    glow: "from-danger/12",
    label: "Negative edge",
  },
  Borderline: {
    icon: Minus,
    badge: "border-warning/30 bg-warning/10 text-warning",
    glow: "from-warning/12",
    label: "Thin edge",
  },
  Interesting: {
    icon: Zap,
    badge: "border-success/30 bg-success/10 text-success",
    glow: "from-success/10",
    label: "Positive edge",
  },
  "Strong setup": {
    icon: Check,
    badge: "border-success/30 bg-success/10 text-success",
    glow: "from-success/15",
    label: "Strong edge",
  },
};

export function VerdictCard({ verdict, copy }: { verdict: Verdict; copy: string }) {
  const item = config[verdict];
  const Icon = item.icon;
  return (
    <Card className="relative overflow-hidden p-5 sm:p-6">
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent", item.glow)} />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <div className="mb-4 flex items-center gap-2">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]", item.badge)}>
              <Icon className="h-3 w-3" />
              {item.label}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Live scenario</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">{verdict}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a9beb8]">{copy}</p>
        </div>
        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 sm:flex">
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </Card>
  );
}
