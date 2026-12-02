"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import type { Candidate } from "@/entities/candidate";
import { cleanVacancyTitle } from "@/entities/candidate/lib/cardData";
import type { Job } from "@/entities/job";
import {
  evaluateCandidate,
  savedEvaluation,
  type CandidateEvaluationResponse,
} from "@/shared/api/ats";

const criterionStatus: Record<string, string> = {
  met: "Подтверждено",
  partial: "Частично",
  not_found: "Нет данных",
};

const recommendationLabel: Record<string, string> = {
  review: "Дополнительное рассмотрение",
  interview: "Пригласить на интервью",
  rejected: "Отклонить после проверки HR",
};

const headingClass = "m-0 mb-3 text-sm font-semibold text-foreground";
const listClass =
  "m-0 list-none divide-y divide-border border-y border-border p-0 text-sm text-foreground-secondary";

function formatEvaluatedAt(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Where analyses come from: the live API by default, a local store in test mode. */
export type EvaluationSource = {
  loadSaved: (
    vacancyId: string,
  ) => Promise<{ evaluation: CandidateEvaluationResponse; evaluatedAt: string } | null>;
  run: (vacancyId: string) => Promise<CandidateEvaluationResponse>;
};

export function CandidateEvaluationPanel({
  candidate,
  vacancies,
  onEvaluated,
  onApplyRecommendation,
  source,
  blockedReason,
}: {
  candidate: Candidate;
  vacancies: Job[];
  onEvaluated?: () => void;
  /** Called with the stage the AI suggests moving the candidate to. */
  onApplyRecommendation?: (stageName: string) => void;
  source?: EvaluationSource;
  /** When set, the analysis cannot be started and this explains why. */
  blockedReason?: string;
}) {
  const liveSource = useMemo<EvaluationSource>(
    () => ({
      loadSaved: async (id) => {
        try {
          const saved = await savedEvaluation(candidate.id, id);
          return { evaluation: saved.evaluation, evaluatedAt: saved.evaluated_at };
        } catch {
          return null;
        }
      },
      run: (id) => evaluateCandidate(candidate.id, id),
    }),
    [candidate.id],
  );
  const activeSource = source ?? liveSource;
  const sourceRef = useRef(activeSource);
  useEffect(() => {
    sourceRef.current = activeSource;
  });

  const [vacancyId, setVacancyId] = useState(
    [
      candidate.assigned_vacancy_id,
      candidate.questionnaire.requested_vacancy_id,
    ].find((id) => id && vacancies.some((vacancy) => vacancy.id === id)) ?? "",
  );
  const [evaluation, setEvaluation] =
    useState<CandidateEvaluationResponse | null>(null);
  const [evaluatedAt, setEvaluatedAt] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Reopen the last stored analysis instead of spending a new Gemini request.
  useEffect(() => {
    if (!vacancyId) return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) setLoadingSaved(true);
        return sourceRef.current.loadSaved(vacancyId);
      })
      .then((saved) => {
        if (!active || !saved) return;
        setEvaluation(saved.evaluation);
        setEvaluatedAt(saved.evaluatedAt);
      })
      .catch(() => {
        // No stored analysis for this vacancy yet.
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, [candidate.id, vacancyId]);

  async function runEvaluation() {
    if (!vacancyId || pending) return;
    setPending(true);
    setError("");
    try {
      setEvaluation(await sourceRef.current.run(vacancyId));
      setEvaluatedAt(new Date().toISOString());
      onEvaluated?.();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Не удалось оценить кандидата",
      );
    } finally {
      setPending(false);
    }
  }

  const onThisVacancy = candidate.assigned_vacancy_id === vacancyId;
  const counts = evaluation
    ? {
        met: evaluation.criteria.filter((item) => item.status === "met").length,
        partial: evaluation.criteria.filter((item) => item.status === "partial").length,
        missing: evaluation.criteria.filter((item) => item.status === "not_found").length,
      }
    : null;
  const totalCriteria = counts ? counts.met + counts.partial + counts.missing : 0;

  return (
    <section aria-label="Оценка кандидата Gemini">
      <h2 className={headingClass}>Оценка соответствия вакансии</h2>
      <p className="m-0 text-sm leading-6 text-muted-foreground">
        Gemini сравнит требования вакансии с обезличенным профилем кандидата по инструкциям из
        раздела «Инструкции» и предложит, что делать дальше. Нужны активные трансграничные
        согласия кандидата или подтверждение HR. Решение принимает HR, статус автоматически не
        меняется.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <select
          aria-label="Вакансия для оценки"
          disabled={pending}
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
          value={vacancyId}
          onChange={(event) => {
            setVacancyId(event.target.value);
            setEvaluation(null);
            setEvaluatedAt("");
            setError("");
          }}
        >
          <option value="">Выберите вакансию</option>
          {vacancies.map((vacancy) => (
            <option key={vacancy.id} value={vacancy.id}>
              {cleanVacancyTitle(vacancy.title)}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-busy={pending}
          disabled={!vacancyId || pending || loadingSaved || !!blockedReason}
          onClick={() => void runEvaluation()}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-primary px-4 text-sm font-medium text-brand-primary-foreground transition-colors hover:bg-brand-primary-hover disabled:opacity-50"
        >
          <Sparkles size={15} />
          {pending ? "Анализ..." : evaluation ? "Пересчитать" : "AI-анализ"}
        </button>
      </div>

      {blockedReason && (
        <p className="mb-0 mt-3 text-xs text-muted-foreground">{blockedReason}</p>
      )}

      {error && (
        <p role="alert" className="mb-0 mt-4 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
          {error}
        </p>
      )}

      {evaluation && counts && (
        <div className="mt-8 border-t border-border pt-8">
          <div className="flex items-start gap-4">
            <span className="shrink-0 text-3xl font-semibold leading-9 tabular-nums text-foreground">
              {evaluation.match_score}%
            </span>
            <div className="min-w-0">
              <p className="m-0 text-sm leading-6 text-foreground-secondary">{evaluation.summary}</p>
              {evaluatedAt && (
                <p className="mb-0 mt-1 text-xs text-muted-foreground">
                  Анализ от {formatEvaluatedAt(evaluatedAt)}
                </p>
              )}
            </div>
          </div>

          {totalCriteria > 0 && (
            <div className="mt-6">
              <div
                className="flex h-1.5 w-full gap-px bg-border"
                role="img"
                aria-label={`Требований: подтверждено ${counts.met}, частично ${counts.partial}, нет данных ${counts.missing}`}
              >
                <span className="bg-success" style={{ width: `${(counts.met / totalCriteria) * 100}%` }} />
                <span className="bg-warning" style={{ width: `${(counts.partial / totalCriteria) * 100}%` }} />
                <span className="bg-muted-foreground/40" style={{ width: `${(counts.missing / totalCriteria) * 100}%` }} />
              </div>
              <p className="mb-0 mt-2 text-xs tabular-nums text-muted-foreground">
                Требования вакансии: подтверждено {counts.met} из {totalCriteria}
                {counts.partial > 0 && `, частично ${counts.partial}`}
                {counts.missing > 0 && `, нет данных ${counts.missing}`}
              </p>
            </div>
          )}

          {evaluation.recommendations.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Что делать</h3>
              <ul className="m-0 list-none space-y-3 p-0">
                {evaluation.recommendations.map((item, index) => (
                  <li
                    key={`${item.action}-${index}`}
                    className="rounded-md border border-border p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong className="text-foreground">{item.title}</strong>
                      <span className="text-xs text-muted-foreground">
                        {recommendationLabel[item.action] ?? item.action}
                      </span>
                    </div>
                    <p className="mb-0 mt-2 leading-6 text-foreground-secondary">{item.reason}</p>
                    {item.evidence && (
                      <p className="mb-0 mt-1 text-xs leading-5 text-muted-foreground">{item.evidence}</p>
                    )}
                    {item.stage_name && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        <span className="text-xs text-muted-foreground">
                          Этап: <span className="font-medium text-foreground">{item.stage_name}</span>
                        </span>
                        {onApplyRecommendation && onThisVacancy ? (
                          <button
                            type="button"
                            onClick={() => onApplyRecommendation(item.stage_name!)}
                            className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                          >
                            Перейти к этапу
                            <ArrowRight size={14} />
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Привяжите кандидата к этой вакансии, чтобы применить
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mb-0 mt-3 text-xs text-muted-foreground">
                «Перейти к этапу» только подставляет этап в карточке. Перевод выполняется после вашего подтверждения.
              </p>
            </div>
          )}

          {evaluation.criteria.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Соответствие требованиям</h3>
              <ul className="m-0 list-none space-y-3 p-0">
                {evaluation.criteria.map((criterion, index) => (
                  <li
                    key={`${criterion.criterion}-${index}`}
                    className={`border-l-2 pl-3 text-sm ${
                      criterion.status === "met"
                        ? "border-success"
                        : criterion.status === "partial"
                          ? "border-warning"
                          : "border-border"
                    }`}
                  >
                    <strong>{criterion.criterion}</strong>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {criterionStatus[criterion.status]}
                    </span>
                    <p className="mb-0 mt-1 text-muted-foreground">{criterion.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.strengths.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Подтверждённые сильные стороны</h3>
              <ul className={listClass}>
                {evaluation.strengths.map((strength, index) => (
                  <li key={`${strength}-${index}`} className="py-2.5 leading-6">{strength}</li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.green_flags.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Green flags</h3>
              <ul className="m-0 space-y-3 p-0">
                {evaluation.green_flags.map((item, index) => (
                  <li key={`${item.flag}-${index}`} className="list-none border-l-2 border-success pl-3 text-sm">
                    <strong>{item.flag}</strong>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {item.status === "matched" ? "Найден" : "Не найден"}
                    </span>
                    <p className="mb-0 mt-1 text-muted-foreground">{item.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.red_flags.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Red flags</h3>
              <ul className="m-0 space-y-3 p-0">
                {evaluation.red_flags.map((item, index) => (
                  <li key={`${item.flag}-${index}`} className="list-none border-l-2 border-danger pl-3 text-sm">
                    <strong>{item.flag}</strong>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {item.status === "matched" ? "Обнаружен" : "Не выявлен"}
                    </span>
                    <p className="mb-0 mt-1 text-muted-foreground">{item.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.gaps.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Что уточнить</h3>
              <ul className={listClass}>
                {evaluation.gaps.map((gap, index) => (
                  <li key={`${gap}-${index}`} className="py-2.5 leading-6">{gap}</li>
                ))}
              </ul>
            </div>
          )}
          {evaluation.follow_up_questions.length > 0 && (
            <div className="mt-8">
              <h3 className={headingClass}>Вопросы для интервью</h3>
              <ul className={listClass}>
                {evaluation.follow_up_questions.map((question, index) => (
                  <li key={`${question}-${index}`} className="py-2.5 leading-6">{question}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
