"use client";

import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { DashboardStats } from "@/views/dashboard";
import { Briefcase, Users, CalendarDays, Clock } from "lucide-react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";

interface StatsWidgetsProps extends DashboardStats {
  analytics?: import("../model/analytics").DashboardAnalytics;
  previousMonth?: DashboardStats;
  live?: boolean; candidateLabel?: string; demoActiveJobs?: boolean; demoCandidates?: boolean;
}

// Генератор данных с красивым скачком/падением в середине для наглядности графиков
function getTrendData(current: number, deltaPercent: number | null) {
  if (deltaPercent === null) return [current, current, current, current, current];

  const previous = current / (1 + deltaPercent / 100);

  // Создаем выраженный пик или спад в середине (индекс 2), чтобы график выглядел живым
  const isPositive = deltaPercent >= 0;
  const volatilityFactor = isPositive ? 0.75 : 1.25; // при росте проседаем в середине, при падении — подпрыгиваем
  const midPoint = Math.round(previous * volatilityFactor);

  return [
    Math.round(previous),
    Math.round(previous * 0.98),
    midPoint,
    Math.round(current * 0.95),
    Math.round(current)
  ];
}

// Мини-график: одна линия акцентным цветом с едва заметной заливкой
function MiniAreaChart({ data }: { data: number[] }) {
  const chartData = data.map((value, index) => ({ index, value }));
  const gradientId = useId();

  return (
    <div className="mt-6 h-14 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.14} />
              <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--brand-primary)"
            strokeWidth={1.5}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function StatCell({
  label,
  icon: Icon,
  value,
  badge,
  children,
}: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  badge: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col bg-background p-5 sm:p-6">
      <div className="flex h-5 items-center justify-between gap-2 text-xs leading-5 text-muted-foreground">
        <span className="truncate">{label}</span>
        <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-3xl font-semibold leading-9 tabular-nums text-foreground">{value}</span>
        {badge}
      </div>
      {children}
    </div>
  );
}

export function StatsWidgets({
  analytics,
  activeJobsCount,
  inProgressCandidates,
  todaysInterviewsCount,
  avgTimeToHire,
  live = false, candidateLabel = "Всего кандидатов", demoActiveJobs = false, demoCandidates = false,
}: StatsWidgetsProps) {
  const weeklyDelta = (trend: { date: string; value: number }[]) => {
    if (trend.length < 14) return null;
    const previous = trend.slice(-14, -7).reduce((sum, point) => sum + point.value, 0);
    const current = trend.slice(-7).reduce((sum, point) => sum + point.value, 0);
    if (previous === 0) return null;
    return Math.round(((current - previous) / previous) * 100);
  };
  const trendBadge = (delta: number | null, lowerIsBetter = false) => {
    if (delta === null) {
      return <span aria-label="Изменение за 7 дней: нет данных" className="text-xs font-medium text-muted-foreground">N/A</span>;
    }
    const positive = lowerIsBetter ? delta <= 0 : delta >= 0;
    return (
      <span aria-label={`Изменение за 7 дней: ${delta}%`} className={`text-xs font-medium tabular-nums ${positive ? "text-success" : "text-danger"}`}>
        {delta > 0 ? "+" : ""}{delta}%
      </span>
    );
  };
  const jobsDelta = analytics ? weeklyDelta(analytics.vacancy_trend) : null;
  const candidatesDelta = analytics ? weeklyDelta(analytics.candidate_trend) : null;
  const interviewsDelta = analytics ? weeklyDelta(analytics.interview_trend) : null;
  const hireDelta = analytics ? weeklyDelta(analytics.hire_trend) : null;
  const metric = (value: number, demoEmpty = false) =>
    demoEmpty || value === 0 ? "N/A" : value;

  return (
    <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
      <StatCell label="Активные вакансии" icon={Briefcase} badge={trendBadge(jobsDelta)} value={metric(activeJobsCount, demoActiveJobs)}>
        {analytics && <MiniAreaChart data={analytics.vacancy_trend.map(point => point.value)} />}
        {!live && <MiniAreaChart data={getTrendData(activeJobsCount, null)} />}
      </StatCell>

      <StatCell label={candidateLabel} icon={Users} badge={trendBadge(candidatesDelta)} value={metric(inProgressCandidates, demoCandidates)}>
        {analytics && <MiniAreaChart data={analytics.candidate_trend.map(point => point.value)} />}
        {!live && <MiniAreaChart data={getTrendData(inProgressCandidates, null)} />}
      </StatCell>

      <StatCell label="Назначено собеседований" icon={CalendarDays} badge={trendBadge(interviewsDelta)} value={metric(analytics ? analytics.todays_interviews : todaysInterviewsCount)}>
        {analytics && <MiniAreaChart data={analytics.interview_trend.map(point => point.value)} />}
        {!live && <MiniAreaChart data={getTrendData(todaysInterviewsCount, null)} />}
      </StatCell>

      <StatCell
        label="Среднее время для найма"
        icon={Clock}
        badge={trendBadge(hireDelta, true)}
        value={
          analytics
            ? analytics.avg_time_to_hire === null || analytics.avg_time_to_hire === 0
              ? "N/A"
              : `${analytics.avg_time_to_hire} дн.`
            : avgTimeToHire === 0 ? "N/A" : `${avgTimeToHire} дн.`
        }
      >
        {analytics && <MiniAreaChart data={analytics.hire_trend.map(point => point.value)} />}
        {!live && <MiniAreaChart data={getTrendData(avgTimeToHire, null)} />}
      </StatCell>
    </div>
  );
}
