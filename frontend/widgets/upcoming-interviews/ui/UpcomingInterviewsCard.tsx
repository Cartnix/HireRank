import { Panel } from "@/shared/ui/Panel";
import type { Interview } from "../model/upcomingInterviews.mock";
import Link from "next/link";
import { Calendar, CalendarPlus, Clock } from "lucide-react";

export function UpcomingInterviewsCard({ interviews, todayCount }: { interviews: Interview[]; todayCount: number }) {
  return (
    <Panel
      title="Ближайшие собеседования"
      description="Ближайшие запланированные встречи"
      className="min-h-[360px]"
    >
      {interviews.length ? (
        <div className="flex flex-1 flex-col">
          <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
            {interviews.map((interview) => (
              <li
                key={interview.id}
                className="flex flex-col items-start justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-border text-sm font-medium text-foreground-secondary">
                    {interview.initials}
                  </div>

                  <div className="min-w-0">
                    <h4 className="m-0 truncate text-sm font-semibold leading-tight text-foreground">
                      {interview.candidateName}
                    </h4>
                    <p className="mb-0 mt-1 truncate text-xs text-muted-foreground">
                      {interview.position}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums text-foreground-secondary sm:justify-end">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                    {interview.time}
                  </div>
                  <span className="mt-1.5 inline-block rounded-sm border border-border px-2 py-0.5 text-[11px] text-foreground-secondary">
                    {interview.stage}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2 pt-5 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" strokeWidth={1.5} />
            <span>Сегодня: <strong className="font-semibold tabular-nums text-foreground">{todayCount}</strong></span>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <Calendar className="mb-4 h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <h4 className="mb-1 mt-0 text-sm font-semibold text-foreground">Нет запланированных встреч</h4>
          <p className="mb-5 mt-0 text-xs text-muted-foreground">Добавьте собеседование, чтобы спланировать следующий этап найма</p>
          <Link
            href="/dashboard/calendar"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Назначить собеседование
          </Link>
        </div>
      )}
    </Panel>
  );
}
