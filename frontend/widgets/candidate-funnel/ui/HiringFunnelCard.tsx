import { Panel } from "@/shared/ui/Panel";
import type { FunnelStage } from "../model/candidate-funnel.mock";

export function HiringFunnelCard({ stages }: { stages: FunnelStage[] }) {
  return (
    <Panel
      title="Воронка найма"
      description="Распределение кандидатов по этапам"
      className="h-full w-full xl:col-span-5"
    >
      {stages.length ? (
        <div className="flex flex-1 flex-col">
          <div className="hidden grid-cols-[minmax(140px,0.75fr)_minmax(0,2fr)_64px_120px] items-center gap-4 border-b border-border pb-3 text-xs text-muted-foreground 2xl:grid">
            <span>Этап</span>
            <span>Объём кандидатов</span>
            <span className="text-right">Всего</span>
            <span className="text-right">Конверсия</span>
          </div>
          <ul className="m-0 flex flex-1 list-none flex-col divide-y divide-border p-0">
            {stages.map((stage, index) => {
              const conversion = index === 0
                ? null
                : stages[index - 1].count === 0
                  ? null
                  : Math.round((stage.count / stages[index - 1].count) * 100);
              return (
                <li
                  key={stage.id}
                  className="grid min-h-[64px] flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-4 2xl:grid-cols-[minmax(140px,0.75fr)_minmax(0,2fr)_64px_120px] 2xl:gap-4"
                >
                  <span className="truncate text-sm font-medium text-foreground">{stage.name}</span>
                  <div className="col-span-2 h-1.5 w-full min-w-0 bg-muted 2xl:col-span-1">
                    <div
                      className="h-full bg-brand-primary transition-all duration-500"
                      style={{ width: `${stage.count === 0 ? 0 : Math.max(4, Math.min(100, stage.percentage))}%` }}
                    />
                  </div>
                  <span className="col-start-2 row-start-1 text-right text-sm font-semibold tabular-nums text-foreground 2xl:col-start-3">{stage.count}</span>
                  <span className="col-span-2 text-right text-xs tabular-nums text-muted-foreground 2xl:col-span-1 2xl:col-start-4 2xl:row-start-1">
                    {index === 0 || conversion === null ? "—" : `${conversion}%`}
                    <span className="2xl:hidden">{index > 0 ? " конверсия" : ""}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Нет данных по этапам
        </div>
      )}
    </Panel>
  );
}
