"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/shared/ui/Panel";
import { useId } from "react";

export function HiringVelocityCard({ data }: { data: { date: string; value: number }[] }) {
  const total = data.reduce((sum, point) => sum + point.value, 0);
  const minValue = Math.min(0, ...data.map((point) => point.value));
  const maxValue = Math.max(0, ...data.map((point) => point.value));
  const yPadding = Math.max(1, (maxValue - minValue) * 0.18);
  const gradientId = useId();

  return (
    <Panel
      title="Динамика кандидатов"
      description="Новые кандидаты за последние 30 дней"
      className="min-h-[340px]"
    >
      <div className="mb-4 text-3xl font-semibold leading-9 tabular-nums text-foreground">
        {total || "N/A"}
      </div>

      <div className="h-[190px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 16, right: 8, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.14} />
                <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--foreground-secondary)", fontSize: 11 }}
              dy={10}
            />
            <YAxis hide domain={[minValue - yPadding, maxValue + yPadding]} />
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 4, boxShadow: "none", color: "var(--popover-foreground)" }}
              labelStyle={{ color: "var(--muted-foreground)" }}
            />

            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--brand-primary)"
              strokeWidth={1.75}
              fill={`url(#${gradientId})`}
              fillOpacity={1}
              dot={false}
              activeDot={{ r: 4, fill: "var(--brand-primary)", stroke: "var(--background)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
