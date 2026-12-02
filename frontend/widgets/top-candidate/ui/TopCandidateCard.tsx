"use client";

import Link from "next/link";
import { Panel } from "@/shared/ui/Panel";
import { ArrowRight, Sparkles, Users } from "lucide-react";
import type { TopCandidate } from "../model/top-candidate.mock";

export function TopCandidatesCard({ candidates, candidateLink = id => `/dashboard/candidates/${id}` }: { candidates: TopCandidate[]; candidateLink?: (id: string) => string }) {
  return (
    <Panel
      title="Топ кандидаты"
      description="Кандидаты с высокой оценкой интервьюера"
      className="min-h-0 sm:min-h-[360px]"
      action={
        <Link href="/dashboard/candidates" className="flex items-center gap-1 pt-0.5 text-sm text-brand-primary hover:underline">
          <span>Все кандидаты</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {candidates.some((candidate) => candidate.isMock) && (
        <span className="mb-4 w-fit rounded-sm border border-border px-2 py-0.5 text-xs text-muted-foreground">
          Пример данных
        </span>
      )}

      {candidates.length ? (
        <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
          {candidates.map((candidate) => (
            <li key={candidate.id} className="flex flex-col gap-3 py-4">
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-border text-sm font-medium text-foreground-secondary">
                    {candidate.initials}
                  </div>

                  <div className="min-w-0">
                    <h4 className="m-0 truncate text-sm font-semibold leading-tight text-foreground">
                      {candidate.isMock ? candidate.name : <Link href={candidateLink(candidate.id)} className="hover:text-brand-primary">{candidate.name}</Link>}
                    </h4>
                    <p className="mb-0 mt-1 truncate text-xs text-muted-foreground">{candidate.position}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  {candidate.grade && <span className="text-muted-foreground">{candidate.grade}</span>}
                  <span className="rounded-sm border border-border px-2 py-0.5 text-foreground-secondary">
                    {candidate.stage}
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold tabular-nums text-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                    {candidate.rating} / 5
                  </span>
                </div>
              </div>
              {candidate.skills?.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {candidate.skills.map((skill) => <span key={skill} className="rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-foreground-secondary">{skill}</span>)}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <Users className="mb-3 h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <p className="mb-1 mt-0 text-sm font-medium text-foreground">Пока нет оценённых кандидатов</p>
          <p className="m-0 text-xs text-muted-foreground">Добавьте кандидатов, чтобы видеть лучших в этом списке</p>
        </div>
      )}
    </Panel>
  );
}
