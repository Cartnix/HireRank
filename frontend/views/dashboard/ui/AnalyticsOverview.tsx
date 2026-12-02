"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Panel } from "@/shared/ui/Panel";
import { HiringVelocityCard } from "@/widgets/candidates-grow/ui/CandidateVelocityChart";
import { HiringFunnelCard } from "@/widgets/candidate-funnel";
import { TopCandidatesCard } from "@/widgets/top-candidate";
import { UpcomingInterviewsCard } from "@/widgets/upcoming-interviews/ui/UpcomingInterviewsCard";
import type { DashboardAnalytics } from "@/widgets/dashboard-stats/model/analytics";

// One accent hue: categories differ by opacity, not by colour.
const sourceOpacity = [1, 0.75, 0.55, 0.4, 0.28];
const funnelDefinitions = [
  { name: "Новые", aliases: ["новые", "новый", "отклик", "отклик получен", "без назначения"] },
  { name: "Скрининг", aliases: ["скрининг", "рассмотрение", "на рассмотрении"] },
  { name: "Собеседование", aliases: ["собеседование", "интервью", "технический этап"] },
  { name: "Оффер", aliases: ["оффер", "предложение"] },
  { name: "Принят", aliases: ["принят", "приняты", "нанят", "принят на работу"] },
];
const demoCandidates = [
  { id: "demo-anna", name: "Анна Смирнова", position: "Frontend-разработчик", stage: "Интервью", rating: 4.9, grade: "Senior", skills: ["React", "TypeScript", "Next.js"] },
  { id: "demo-mikhail", name: "Михаил Волков", position: "Backend-разработчик", stage: "Технический этап", rating: 4.8, grade: "Middle+", skills: ["Python", "FastAPI", "PostgreSQL"] },
  { id: "demo-alina", name: "Алина Ким", position: "Product Designer", stage: "Оффер", rating: 4.7, grade: "Senior", skills: ["Figma", "Research", "Design Systems"] },
];
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

function getFunnelStages(pipeline: DashboardAnalytics["pipeline"]) {
  const knownNames = new Set(funnelDefinitions.flatMap(({ aliases }) => aliases));
  const stages = funnelDefinitions.map(({ name, aliases }, index) => ({
    id: `standard-${index}`,
    name,
    count: pipeline.reduce(
      (total, stage) =>
        total + (aliases.includes(stage.stage.trim().toLocaleLowerCase("ru")) ? stage.count : 0),
      0,
    ),
  }));
  const extraStages = pipeline
    .filter((stage) => !knownNames.has(stage.stage.trim().toLocaleLowerCase("ru")))
    .map((stage, index) => ({
      id: `custom-${index}`,
      name: stage.stage,
      count: stage.count,
    }));
  const max = Math.max(1, ...stages.map((stage) => stage.count), ...extraStages.map((stage) => stage.count));

  return [...stages, ...extraStages].map((stage) => ({
    ...stage,
    percentage: (stage.count / max) * 100,
  }));
}

export function AnalyticsOverview({
  data,
  candidateLink,
  demoMode = false,
}: {
  data: DashboardAnalytics;
  candidateLink?: (id: string) => string;
  demoMode?: boolean;
}) {
  const sourceTotal = data.sources.reduce((sum, source) => sum + source.count, 0);
  const hasSourceBreakdown = data.sources.length > 0 && sourceTotal >= 3;
  const candidates = data.top_candidates.length
    ? data.top_candidates.map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        position: candidate.position,
        stage: candidate.stage,
        rating: candidate.rating,
        initials: initials(candidate.name),
      }))
    : demoMode
      ? demoCandidates.map((candidate) => ({
          ...candidate,
          initials: initials(candidate.name),
          isMock: true,
        }))
      : [];
  return (
    <>
      <div className="grid grid-cols-1 items-stretch gap-8 xl:grid-cols-12">
        <div className="flex flex-col gap-8 xl:col-span-7">
          <Panel
            title="Источники кандидатов"
            description="Откуда приходят лучшие специалисты"
            className="min-h-[340px]"
          >
            {hasSourceBreakdown ? (
              <div className="grid min-h-[230px] flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-4">
                <ul className="m-0 max-h-[240px] w-full list-none space-y-3 overflow-y-auto p-0">
                  {data.sources.map((source, index) => (
                    <li key={source.stage} className="flex min-w-0 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 bg-brand-primary"
                          style={{ opacity: sourceOpacity[index % sourceOpacity.length] }}
                        />
                        <span className="truncate text-sm text-foreground-secondary">{source.stage}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="text-sm font-semibold text-foreground">{source.count}</span>
                        <span className="w-9 text-right text-xs text-muted-foreground">{Math.round((source.count / sourceTotal) * 100)}%</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="relative h-full min-h-[230px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.sources} dataKey="count" nameKey="stage" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
                        {data.sources.map((source, index) => (
                          <Cell key={source.stage} fill="var(--brand-primary)" fillOpacity={sourceOpacity[index % sourceOpacity.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 4, boxShadow: "none", color: "var(--popover-foreground)" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-semibold tabular-nums text-foreground">{sourceTotal}</span>
                    <span className="text-xs text-muted-foreground">Всего</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                <span className="text-sm font-medium text-foreground-secondary">
                  {sourceTotal ? "Данных пока недостаточно" : "Нет данных об источниках"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {sourceTotal ? `Получено кандидатов: ${sourceTotal}` : "Распределение появится после первых откликов"}
                </span>
              </div>
            )}
          </Panel>
          <HiringVelocityCard data={data.candidate_trend} />
        </div>
        <HiringFunnelCard
          stages={getFunnelStages(data.pipeline)}
        />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <TopCandidatesCard
          candidateLink={candidateLink}
          candidates={candidates}
        />
        <UpcomingInterviewsCard
          todayCount={data.todays_interviews}
          interviews={data.upcoming_interviews.map((i) => ({
            id: i.id,
            candidateName: i.candidate_name,
            position: i.position,
            stage: i.stage,
            initials: initials(i.candidate_name),
            time: new Date(i.scheduled_at).toLocaleString("ru-RU", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            }),
          }))}
        />
      </div>
    </>
  );
}
