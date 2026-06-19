"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber, formatXpl } from "@/lib/format";

export function TokenomicsChart({
  data,
  monthlyUnlock,
  septemberCliff,
  currentEquivalentUsers,
  currentLockedXpl,
}: {
  data: { users: number; lockedXpl: number }[];
  monthlyUnlock: number;
  septemberCliff: number;
  currentEquivalentUsers: number;
  currentLockedXpl: number;
}) {
  const chartData = [{ users: 0, lockedXpl: 0 }, ...data];
  const userTicks = chartData.map((item) => item.users);
  const roundedEquivalentUsers = Math.round(currentEquivalentUsers);
  return (
    <div
      className="h-[300px] w-full"
      aria-label={`XPL locked by Platinum users chart; current locked XPL is equivalent to approximately ${formatNumber(roundedEquivalentUsers)} users`}
    >
      <ResponsiveContainer width="100%" height={300} minWidth={0} minHeight={300}>
        <AreaChart data={chartData} margin={{ top: 28, right: 14, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="xplFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#569F8C" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#569F8C" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#295B4F" strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="users"
            type="number"
            domain={[0, "dataMax"]}
            ticks={userTicks}
            tickFormatter={formatNumber}
            stroke="#295B4F"
            tick={{ fill: "#8FA9A2", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, septemberCliff * 1.08]}
            tickFormatter={formatXpl}
            stroke="#295B4F"
            tick={{ fill: "#8FA9A2", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "#A5C1E9", strokeDasharray: "3 3" }}
            contentStyle={{ background: "#162F29", border: "1px solid #295B4F", borderRadius: 10, fontSize: 12 }}
            labelFormatter={(value) => `${formatNumber(Number(value))} users`}
            formatter={(value) => [`${formatNumber(Number(value ?? 0))} XPL`, "Locked"]}
          />
          <ReferenceLine
            y={monthlyUnlock}
            stroke="#5986C5"
            strokeDasharray="5 5"
            label={{ value: `Monthly unlock · ${formatXpl(monthlyUnlock)}`, fill: "#A5C1E9", fontSize: 10, position: "insideTopRight" }}
          />
          <ReferenceLine
            y={septemberCliff}
            stroke="#F27A7A"
            strokeDasharray="5 5"
            label={{ value: `One-time Sept. cliff · ${formatXpl(septemberCliff)}`, fill: "#F6A2A2", fontSize: 10, position: "insideTopRight" }}
          />
          <Area type="monotone" dataKey="lockedXpl" stroke="#569F8C" strokeWidth={2} fill="url(#xplFill)" />
          <ReferenceLine
            x={currentEquivalentUsers}
            stroke="#DCCC7B"
            strokeDasharray="4 4"
            label={{
              value: `Current ≈${formatNumber(roundedEquivalentUsers)} users`,
              fill: "#DCCC7B",
              fontSize: 10,
              position: "insideTopLeft",
            }}
          />
          <ReferenceDot
            x={currentEquivalentUsers}
            y={currentLockedXpl}
            r={4}
            fill="#DCCC7B"
            stroke="#0A1512"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
