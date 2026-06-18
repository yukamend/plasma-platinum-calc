import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  subtext?: string;
  tone?: "neutral" | "positive" | "negative" | "brand";
  direction?: "up" | "down";
};

export function MetricCard({ label, value, subtext, tone = "neutral", direction }: MetricCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-line/80 bg-black/25 p-4 shadow-inset">
      <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        <span>{label}</span>
        {direction === "up" ? <ArrowUpRight className="h-3.5 w-3.5" /> : null}
        {direction === "down" ? <ArrowDownRight className="h-3.5 w-3.5" /> : null}
      </div>
      <div
        className={cn(
          "truncate font-mono text-xl font-semibold tracking-[-0.04em] text-ink sm:text-2xl",
          tone === "positive" && "text-success",
          tone === "negative" && "text-danger",
          tone === "brand" && "text-brand",
        )}
      >
        {value}
      </div>
      {subtext ? <p className="mt-1.5 truncate text-[11px] text-[#78938c]">{subtext}</p> : null}
    </div>
  );
}
