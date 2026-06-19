import { formatNumber, formatPercent, formatUsd, formatXpl } from "@/lib/format";

type Scenario = {
  users: number;
  lockedXpl: number;
  lockedUsd: number;
  monthlyUnlockCoverage: number;
  septemberCliffCoverage: number;
  percentOfTotalSupply: number;
};

export function ScenarioTable({ rows }: { rows: Scenario[] }) {
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-xs">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-muted">
            <th className="px-4 py-3 font-medium">Users</th>
            <th className="px-4 py-3 font-medium">XPL locked</th>
            <th className="px-4 py-3 font-medium">USD value</th>
            <th className="px-4 py-3 font-medium">Monthly unlock</th>
            <th className="px-4 py-3 font-medium">Sept. cliff</th>
            <th className="px-4 py-3 font-medium">Total supply</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((row, index) => (
            <tr
              key={row.users}
              className={index === 0
                ? "border-b border-brand/40 bg-brand/[0.06]"
                : "border-b border-line/70 last:border-0 hover:bg-white/[0.025]"}
            >
              <td className="px-4 py-3.5 font-semibold text-ink">
                <span>{formatNumber(row.users)}</span>
                {index === 0 && <span className="ml-2 font-sans text-[9px] uppercase tracking-wide text-warning">Current</span>}
              </td>
              <td className="px-4 py-3.5 text-[#c8d8d3]" title={formatNumber(row.lockedXpl)}>{formatXpl(row.lockedXpl)}</td>
              <td className="px-4 py-3.5 text-[#c8d8d3]">{formatUsd(row.lockedUsd)}</td>
              <td className="px-4 py-3.5 text-brand">{formatPercent(row.monthlyUnlockCoverage)}</td>
              <td className="px-4 py-3.5 text-[#c8d8d3]">{formatPercent(row.septemberCliffCoverage)}</td>
              <td className="px-4 py-3.5 text-[#c8d8d3]">{formatPercent(row.percentOfTotalSupply)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
