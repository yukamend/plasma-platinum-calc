import { formatPercent, formatUsd, formatUsdPrecise } from "@/lib/format";
import { cn } from "@/lib/utils";

type Sensitivity = {
  price: number;
  lockNotional: number;
  benefitYield: number;
  hedgeFundingCost: number;
};

export function SensitivityTable({ rows, currentPrice }: { rows: Sensitivity[]; currentPrice: number }) {
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-muted">
            <th className="px-4 py-3 font-medium">XPL price</th>
            <th className="px-4 py-3 font-medium">Lock notional</th>
            <th className="px-4 py-3 font-medium">Benefit yield</th>
            <th className="px-4 py-3 font-medium">Annual funding</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((row) => {
            const active = Math.abs(row.price - currentPrice) < 0.0001;
            return (
              <tr key={row.price} className={cn("border-b border-line/70 last:border-0", active && "bg-brand/[0.07]")}>
                <td className="px-4 py-3.5 font-semibold text-ink">
                  {formatUsdPrecise(row.price)}
                  {active ? <span className="ml-2 rounded bg-brand/10 px-1.5 py-0.5 text-[9px] uppercase text-brand">Current</span> : null}
                </td>
                <td className="px-4 py-3.5 text-[#c8d8d3]">{formatUsd(row.lockNotional)}</td>
                <td className={cn("px-4 py-3.5", row.benefitYield >= 0.2 ? "text-success" : "text-warning")}>{formatPercent(row.benefitYield)}</td>
                <td className={cn("px-4 py-3.5", row.hedgeFundingCost < 0 ? "text-success" : "text-[#c8d8d3]")}>{formatUsd(row.hedgeFundingCost)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
