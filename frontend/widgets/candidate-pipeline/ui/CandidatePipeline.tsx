"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import {
  isHireStage,
  isOutcomeStage,
  isRejectStage,
  needsInterviewDate,
  type PipelineStageItem,
} from "@/entities/candidate/lib/stages";

const headingClass = "m-0 mb-4 text-sm font-semibold text-foreground";
const fieldClass =
  "h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 disabled:opacity-60";
const primaryClass =
  "h-10 rounded-md bg-brand-primary px-4 text-sm font-medium text-brand-primary-foreground transition-colors hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-50";
const secondaryClass =
  "h-10 rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

export type PipelineVacancy = {
  id: string;
  title: string;
  department?: string;
  href?: string;
};

/**
 * Binds a candidate to a vacancy and moves them along its stages.
 * Moves are two-step (pick a stage, confirm) so a stray click never changes a decision.
 */
export function CandidatePipeline({
  vacancy,
  openVacancies,
  stages,
  currentStageId,
  canManage,
  busy,
  error,
  suggestedStageName,
  onAssign,
  onMove,
}: {
  vacancy: PipelineVacancy | null;
  /** Vacancies the candidate can be bound to (open ones). */
  openVacancies: { id: string; title: string }[];
  stages: PipelineStageItem[];
  currentStageId: string | null;
  canManage: boolean;
  busy: boolean;
  error?: string;
  /** Stage proposed by the AI analysis: marked in the list and pre-selected for confirmation. */
  suggestedStageName?: string | null;
  onAssign: (vacancyId: string) => Promise<void>;
  onMove: (stageId: string, scheduledAt?: string) => Promise<void>;
}) {
  const [changingVacancy, setChangingVacancy] = useState(false);
  const [vacancyChoice, setVacancyChoice] = useState("");
  const [targetId, setTargetId] = useState<string | null>(() => {
    const suggested = suggestedStageName
      ? stages.find((stage) => stage.name === suggestedStageName)
      : null;
    return suggested && suggested.id !== currentStageId ? suggested.id : null;
  });
  const [interviewAt, setInterviewAt] = useState("");

  const currentIndex = stages.findIndex((stage) => stage.id === currentStageId);
  const current = currentIndex >= 0 ? stages[currentIndex] : null;
  const target = stages.find((stage) => stage.id === targetId) ?? null;
  const next =
    stages.slice(currentIndex + 1).find((stage) => !isOutcomeStage(stage.name)) ??
    stages.slice(currentIndex + 1).find((stage) => isHireStage(stage.name)) ??
    null;
  const reject = stages.find((stage) => isRejectStage(stage.name)) ?? null;
  const requiresDate = needsInterviewDate(target?.name);
  const bindable = openVacancies.filter((item) => item.id !== vacancy?.id);

  const selectTarget = (id: string) => {
    setTargetId(id === currentStageId ? null : id);
    setInterviewAt("");
  };

  async function confirmMove() {
    if (!target || busy) return;
    if (requiresDate && !interviewAt) return;
    await onMove(target.id, requiresDate ? new Date(interviewAt).toISOString() : undefined);
    setTargetId(null);
    setInterviewAt("");
  }

  async function bind() {
    if (!vacancyChoice || busy) return;
    await onAssign(vacancyChoice);
    setVacancyChoice("");
    setChangingVacancy(false);
    setTargetId(null);
  }

  const assignForm = canManage && (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        await bind();
      }}
    >
      <select
        aria-label="Вакансия для привязки"
        value={vacancyChoice}
        disabled={busy}
        onChange={(event) => setVacancyChoice(event.target.value)}
        className={`${fieldClass} flex-1`}
      >
        <option value="">Выберите открытую вакансию</option>
        {bindable.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
          </option>
        ))}
      </select>
      <button type="submit" disabled={!vacancyChoice || busy} className={primaryClass}>
        {vacancy ? "Перевести" : "Привязать к вакансии"}
      </button>
    </form>
  );

  return (
    <div>
      <section className="border-b border-border pb-6">
        <h3 className={headingClass}>Вакансия</h3>
        {vacancy ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-foreground">{vacancy.title}</div>
                {vacancy.department && (
                  <div className="mt-0.5 text-xs text-muted-foreground">{vacancy.department}</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-4 text-sm">
                {vacancy.href && (
                  <Link href={vacancy.href} className="text-brand-primary hover:underline">
                    Открыть
                  </Link>
                )}
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setChangingVacancy((value) => !value)}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {changingVacancy ? "Отмена" : "Сменить"}
                  </button>
                )}
              </div>
            </div>
            {changingVacancy && <div className="mt-4">{assignForm}</div>}
          </>
        ) : (
          <>
            <p className="m-0 mb-4 text-sm text-muted-foreground">
              Кандидат ещё не привязан к вакансии. После привязки он попадёт на первый этап
              подбора.
            </p>
            {canManage ? (
              assignForm
            ) : (
              <p className="m-0 text-sm text-muted-foreground">
                Привязать кандидата может HR.
              </p>
            )}
          </>
        )}
      </section>

      {vacancy && (
        <section className="py-6">
          <h3 className={headingClass}>Этап подбора</h3>

          {current && isRejectStage(current.name) && (
            <p className="mb-4 mt-0 border-l-2 border-danger py-1 pl-3 text-sm text-foreground-secondary">
              Кандидату отказано. Можно вернуть его на любой этап.
            </p>
          )}
          {current && isHireStage(current.name) && (
            <p className="mb-4 mt-0 border-l-2 border-success py-1 pl-3 text-sm text-foreground-secondary">
              Кандидат принят.
            </p>
          )}

          {canManage && current && !isOutcomeStage(current.name) && (
            <div className="mb-5 flex flex-wrap gap-2">
              {next && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => selectTarget(next.id)}
                  className={`${primaryClass} inline-flex items-center gap-2`}
                >
                  Далее: {next.name}
                  <ArrowRight size={15} />
                </button>
              )}
              {reject && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => selectTarget(reject.id)}
                  className={`${secondaryClass} text-danger`}
                >
                  Отказать
                </button>
              )}
            </div>
          )}

          {stages.length === 0 ? (
            <p className="m-0 text-sm text-muted-foreground">У вакансии нет этапов.</p>
          ) : (
            <ol className="m-0 list-none divide-y divide-border border-y border-border p-0">
              {stages.map((stage, index) => {
                const isCurrent = stage.id === currentStageId;
                const isPast = currentIndex >= 0 && index < currentIndex;
                const isTarget = stage.id === targetId;
                const tone = isRejectStage(stage.name)
                  ? "text-danger"
                  : isHireStage(stage.name)
                    ? "text-success"
                    : "text-foreground-secondary";
                return (
                  <li key={stage.id}>
                    <button
                      type="button"
                      disabled={!canManage || busy || isCurrent}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => selectTarget(stage.id)}
                      className={`relative flex w-full items-center gap-4 px-3 py-3 text-left text-sm transition-colors before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-0.5 enabled:hover:bg-accent/60 disabled:cursor-default ${
                        isCurrent
                          ? "font-medium before:bg-brand-primary"
                          : isTarget
                            ? "bg-accent/60 before:bg-foreground"
                            : "before:bg-transparent"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border text-[11px] tabular-nums ${
                          isCurrent
                            ? "border-brand-primary bg-brand-primary text-brand-primary-foreground"
                            : isPast
                              ? "border-border bg-muted text-muted-foreground"
                              : "border-border text-muted-foreground"
                        }`}
                      >
                        {isPast ? <Check size={12} strokeWidth={2.5} /> : index + 1}
                      </span>
                      <span className={`min-w-0 flex-1 truncate ${isCurrent ? "text-foreground" : tone}`}>
                        {stage.name}
                      </span>
                      {suggestedStageName === stage.name && !isCurrent && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-brand-primary">
                          <Sparkles size={12} aria-hidden="true" />
                          Рекомендует AI
                        </span>
                      )}
                      {isCurrent && (
                        <span className="shrink-0 text-xs text-muted-foreground">Текущий</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          {target && (
            <form
              className="mt-5 space-y-3 border border-border p-4"
              onSubmit={async (event) => {
                event.preventDefault();
                await confirmMove();
              }}
            >
              <p className="m-0 text-sm text-foreground">
                Перевести на этап <strong>«{target.name}»</strong>
                {current && <span className="text-muted-foreground"> (сейчас: {current.name})</span>}
              </p>
              {suggestedStageName === target.name && (
                <p className="m-0 text-xs text-muted-foreground">
                  Этап предложен AI-анализом. Проверьте аргументы на вкладке «AI-анализ».
                </p>
              )}
              {requiresDate && (
                <label className="block text-xs font-medium text-foreground-secondary">
                  <span className="mb-1.5 block">Дата и время собеседования</span>
                  <input
                    type="datetime-local"
                    required
                    value={interviewAt}
                    disabled={busy}
                    onChange={(event) => setInterviewAt(event.target.value)}
                    className={`${fieldClass} w-full`}
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy || (requiresDate && !interviewAt)}
                  className={primaryClass}
                >
                  {busy ? "Сохраняем..." : "Подтвердить"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTargetId(null);
                    setInterviewAt("");
                  }}
                  className={secondaryClass}
                >
                  Отмена
                </button>
              </div>
            </form>
          )}

          {error && (
            <p role="alert" className="mb-0 mt-4 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
              {error}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
