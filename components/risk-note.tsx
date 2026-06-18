import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function RiskNote({ children, tone = "warning" }: { children: React.ReactNode; tone?: "warning" | "info" }) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed",
        tone === "warning"
          ? "border-warning/35 bg-warning/[0.08] text-[#e7dda9]"
          : "border-brand-strong/45 bg-brand-deep/20 text-[#c7daf3]",
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
