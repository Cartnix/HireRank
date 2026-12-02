"use client";

import { useEffect, useState } from "react";
import { History, Sparkles, UserCheck } from "lucide-react";
import { apiFetch } from "@/shared/api/client";
import type { components } from "@/shared/api/schema";
import { cleanVacancyTitle } from "@/entities/candidate/lib/cardData";
import { SectionTitle } from "@/shared/ui/SectionTitle";

type DecisionItem = components["schemas"]["DecisionLogItem"];

export const DECISION_LABELS: Record<string, string> = {
  followed: "Как предложил AI",
  other_option: "Другой вариант AI",
  differs: "Отличается от AI",
  no_ai: "Без AI-анализа",
};

const decisionTone: Record<string, string> = {
  followed: "bg-success",
  other_option: "bg-warning",
  differs: "bg-danger",
  no_ai: "bg-muted-foreground/50",
};

function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded-sm bg-muted ${className}`} />;
}

export function DecisionLog() {
  const [items, setItems] = useState<DecisionItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<DecisionItem[]>("/audit/decisions?limit=200", { cache: "no-store" })
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Не удалось загрузить журнал");
      });
    return () => {
      active = false;
    };
  }, []);

  const withAi = items?.filter((item) => item.ai_decision !== "no_ai") ?? [];
  const followed = withAi.filter((item) => item.ai_decision === "followed").length;
  const stats = [
    { label: "Решений по этапам", value: items?.length ?? 0, icon: History },
    { label: "Совпали с AI", value: followed, icon: Sparkles },
    { label: "Отличались от AI", value: withAi.length - followed, icon: UserCheck },
  ];

  return (
    <div className="space-y-8 pb-14">
      <SectionTitle
        title="Журнал действий"
        subtitle="Кто и когда переводил кандидатов по этапам и как это соотносится с рекомендацией AI"
        variant="plain"
      />

      <dl className="m-0 grid grid-cols-3 divide-x divide-border border border-border">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col gap-5 px-4 py-5 sm:px-5">
            <dt className="flex h-5 items-center justify-between gap-2 text-xs leading-5 text-muted-foreground">
              <span className="truncate">{label}</span>
              <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            </dt>
            <dd className="m-0 text-3xl font-semibold leading-9 tabular-nums text-foreground">
              {items ? value : <Bar className="h-9 w-12" />}
            </dd>
          </div>
        ))}
      </dl>

      {error && (
        <p role="alert" className="m-0 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
          {error}
        </p>
      )}

      {!items && !error && (
        <div role="status" aria-busy="true" aria-label="Загрузка журнала" className="border-y border-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 border-b border-border py-5 last:border-b-0">
              <div className="space-y-2">
                <Bar className="h-4 w-48" />
                <Bar className="h-3 w-72 max-w-full" />
              </div>
              <Bar className="h-4 w-28" />
            </div>
          ))}
        </div>
      )}

      {items && items.length === 0 && (
        <p className="m-0 border-t border-border py-12 text-sm text-muted-foreground">
          Переводов по этапам пока не было.
        </p>
      )}

      {items && items.length > 0 && (
        <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
          {items.map((item) => (
            <li key={item.id} className="grid gap-x-6 gap-y-2 py-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-foreground">
                  {item.candidate_name || "Кандидат удалён"}
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {cleanVacancyTitle(item.vacancy_title) || "Вакансия удалена"}
                </div>
              </div>
              <div className="min-w-0 text-sm">
                <span className="text-muted-foreground">{item.from_stage || "—"}</span>
                <span className="mx-2 text-muted-foreground" aria-hidden="true">→</span>
                <span className="font-medium text-foreground">{item.to_stage || "—"}</span>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {item.ai_recommended?.length
                    ? `AI предлагал: ${item.ai_recommended.join(", ")}`
                    : "AI не предлагал этап"}
                </div>
              </div>
              <div className="min-w-0 md:text-right">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${decisionTone[item.ai_decision] ?? decisionTone.no_ai}`} />
                  {DECISION_LABELS[item.ai_decision] ?? item.ai_decision}
                </span>
                <div className="mt-0.5 truncate text-xs tabular-nums text-muted-foreground">
                  {new Date(item.created_at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  {item.actor_name ? ` · ${item.actor_name}` : ""}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
