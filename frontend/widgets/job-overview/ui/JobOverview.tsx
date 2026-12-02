"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  MapPin,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { deleteVacancy, Job, JobStatusBadge, toVacancyBody } from "@/entities/job";
import { Candidate, getCandidateFullName, StageBadge } from "@/entities/candidate";
import { EditJobModal } from "@/features/create-vacancy";
import { Avatar } from "@/shared/ui/Avatar";
import { CandidateAssignSearch } from "./CandidateAssignSearch";

const candidateStatusLabels: Record<string, string> = {
  unassigned: "Без назначения",
  assigned: "В работе",
  rejected: "Отклонён",
  pending_hitl: "На рассмотрении",
  action_applied: "Обработан",
};

const employmentTypeLabels: Record<string, string> = {
  "full-time": "Полная занятость",
  "part-time": "Частичная занятость",
  internship: "Стажировка",
};

const panelClass = "border border-border bg-background p-6";
const panelTitleClass = "m-0 text-base font-semibold text-foreground";
const secondaryButtonClass =
  "flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border bg-background text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60";
function formatSalary(job: Job) {
  const { salaryMin: min, salaryMax: max } = job;
  if (min != null && max != null)
    return `${min.toLocaleString("ru-RU")}–${max.toLocaleString("ru-RU")} ₸`;
  if (min != null) return `от ${min.toLocaleString("ru-RU")} ₸`;
  if (max != null) return `до ${max.toLocaleString("ru-RU")} ₸`;
  return null;
}

export function JobOverview({
  job,
  candidates,
  pool = [],
  jobById = {},
  onAssignCandidate,
  onBack,
  onOpenCandidate,
  onDeleteJob,
  canUpdate = false,
  canDelete = false,
  onUpdateJob,
}: {
  canUpdate?: boolean;
  canDelete?: boolean;
  onUpdateJob?: (id: string, payload: import("@/shared/api/ats").VacancyUpdate) => Promise<void>;
  job: Job;
  candidates: Candidate[];
  /** Whole candidate pool, used to search people to add to this vacancy. */
  pool?: Candidate[];
  jobById?: Record<string, Job>;
  onAssignCandidate?: (candidateId: string) => Promise<void>;
  onBack: () => void;
  onOpenCandidate: (id: string) => void;
  onDeleteJob?: (id: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const [candidateFilter, setCandidateFilter] = useState("all");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);

  const stages = useMemo(() => {
    const counts = new Map<string, number>();
    candidates.forEach((candidate) => {
      const stage =
        candidate.current_stage_name ||
        candidate.stage ||
        candidateStatusLabels[candidate.status] ||
        candidate.status;
      counts.set(stage, (counts.get(stage) ?? 0) + 1);
    });
    const stageNames = job.stages?.length
      ? [...job.stages]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((stage) => stage.stage_name)
      : [...counts.keys()];
    const allStageNames = [...new Set([...stageNames, ...counts.keys()])];
    return allStageNames.map((name) => ({ name, count: counts.get(name) ?? 0 }));
  }, [candidates, job.stages]);

  const filteredCandidates =
    candidateFilter === "all"
      ? candidates
      : candidates.filter((candidate) => candidate.status === candidateFilter);

  const handleShare = async () => {
    setIsSharing(true);
    setShareMessage("");
    setShareError("");
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareMessage("Ссылка скопирована");
    } catch {
      setShareError("Не удалось скопировать ссылку");
    } finally {
      setIsSharing(false);
    }
  };

  const handleDelete = async () => {
    if (!canDelete || !confirm(`Удалить вакансию «${job.title}»? Это действие необратимо.`)) return;
    setIsDeleting(true);
    try {
      if (onDeleteJob) await onDeleteJob(job.id);
      else await deleteVacancy(job.id);
      setIsMenuOpen(false);
      onBack();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Не удалось удалить вакансию");
    } finally {
      setIsDeleting(false);
    }
  };

  const publicationDate = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  const summary = [
    { icon: Banknote, label: "Зарплата", value: formatSalary(job) },
    { icon: Clock3, label: "Опыт", value: job.experience || null },
    {
      icon: BriefcaseBusiness,
      label: "Занятость",
      value: job.employmentType
        ? employmentTypeLabels[job.employmentType] ?? job.employmentType
        : null,
    },
  ];

  const funnelMax = Math.max(1, ...stages.map((item) => item.count));

  return (
    <div className="space-y-8 pb-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} strokeWidth={1.75} /> Назад к вакансиям
      </button>

      <header>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="m-0 text-[26px] font-bold leading-tight tracking-tight text-foreground">
            {job.title}
          </h1>
          <JobStatusBadge status={job.status} />
        </div>
        <p className="m-0 mt-2 text-sm text-muted-foreground">
          {job.department || "Отдел не указан"}
        </p>
      </header>

      <dl className="m-0 grid grid-cols-1 divide-y divide-border border border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {summary.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex min-w-0 flex-col gap-3 px-5 py-5">
            <dt className="flex h-5 items-center justify-between gap-2 text-xs leading-5 text-muted-foreground">
              <span className="truncate">{label}</span>
              <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            </dt>
            <dd
              className={`m-0 truncate text-lg font-semibold leading-7 ${
                value ? "text-foreground" : "text-muted-foreground/70"
              }`}
            >
              {value ?? "Не указано"}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)]">
        <main className="min-w-0 space-y-8">
          <section className={panelClass}>
            <h2 className={panelTitleClass}>Описание вакансии</h2>
            <p className="mb-0 mt-4 max-w-3xl whitespace-pre-line text-sm leading-7 text-foreground-secondary">
              {job.description || "Описание не добавлено."}
            </p>

            <div className="mt-8 border-t border-border pt-6">
              <h2 className={panelTitleClass}>Требования</h2>
              {!job.requirements.length ? (
                <p className="mb-0 mt-4 text-sm text-muted-foreground">
                  Требования не добавлены.
                </p>
              ) : (
                <ul className="m-0 mt-4 list-none divide-y divide-border border-y border-border p-0">
                  {job.requirements.map((requirement, index) => (
                    <li
                      key={`${index}-${requirement}`}
                      className="py-3 text-sm leading-6 text-foreground-secondary"
                    >
                      {requirement}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className={panelClass}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className={panelTitleClass}>Кандидаты на вакансию</h2>
              {onAssignCandidate && (
                <CandidateAssignSearch
                  job={job}
                  pool={pool}
                  jobById={jobById}
                  onAssign={onAssignCandidate}
                />
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <span className="text-sm text-muted-foreground tabular-nums">
                Всего{" "}
                <span className="font-semibold text-foreground">{candidates.length}</span>
              </span>
              <select
                aria-label="Фильтр кандидатов по статусу"
                value={candidateFilter}
                onChange={(event) => setCandidateFilter(event.target.value)}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
              >
                <option value="all">Все статусы</option>
                {Object.entries(candidateStatusLabels).map(([status, label]) => (
                  <option key={status} value={status}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-border">
              {!filteredCandidates.length ? (
                <p className="mb-0 py-10 text-sm text-muted-foreground">
                  {candidates.length
                    ? "Нет кандидатов с таким статусом."
                    : "На эту позицию пока нет кандидатов."}
                </p>
              ) : (
                filteredCandidates.map((candidate) => {
                  const fullName = getCandidateFullName(candidate);
                  return (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => onOpenCandidate(candidate.id)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-accent/50"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar name={fullName} size={40} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {fullName}
                          </span>
                          <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                            {new Date(candidate.created_at).toLocaleDateString("ru-RU")}
                          </span>
                        </span>
                      </span>
                      <StageBadge
                        stage={
                          candidate.current_stage_name ||
                          candidate.stage ||
                          candidateStatusLabels[candidate.status] ||
                          candidate.status
                        }
                      />
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </main>

        <aside className="min-w-0 space-y-8 lg:sticky lg:top-6">
          <section className={`${panelClass} space-y-3`}>
            <h2 className={`${panelTitleClass} mb-1`}>Действия</h2>
            <button
              type="button"
              onClick={handleShare}
              disabled={isSharing}
              className={secondaryButtonClass}
            >
              {shareMessage ? <Check size={15} /> : <Copy size={15} />}
              {isSharing ? "Копируем..." : shareMessage || "Поделиться ссылкой"}
            </button>
            {shareError && (
              <p role="alert" className="m-0 text-xs text-danger">
                {shareError}
              </p>
            )}
            {canUpdate && onUpdateJob && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className={secondaryButtonClass}
                >
                  <Pencil size={15} /> Редактировать
                </button>
                <label className="block pt-2 text-xs font-medium text-foreground-secondary">
                  <span className="mb-1.5 block">Статус</span>
                  <select
                    aria-label="Изменить статус вакансии"
                    value={job.status}
                    onChange={(event) => {
                      void onUpdateJob(job.id, {
                        status: event.target.value as "draft" | "open" | "closed",
                      });
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
                  >
                    <option value="draft">Черновик</option>
                    <option value="open">Открыта</option>
                    <option value="closed">Закрыта</option>
                  </select>
                </label>
              </>
            )}
            {canDelete && (
              <div ref={menuRef} className="relative border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((open) => !open)}
                  aria-expanded={isMenuOpen}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-md text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <MoreHorizontal size={15} /> Ещё
                </button>
                {isMenuOpen && (
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={isDeleting}
                    className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-danger/30 px-3 text-sm text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
                  >
                    <Trash2 size={14} /> {isDeleting ? "Удаление..." : "Удалить вакансию"}
                  </button>
                )}
              </div>
            )}
          </section>

          <section className={panelClass}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={panelTitleClass}>Воронка кандидатов</h2>
              <span className="text-lg font-semibold tabular-nums text-foreground">
                {candidates.length}
              </span>
            </div>
            {stages.length ? (
              <ul className="m-0 mt-5 list-none space-y-4 p-0">
                {stages.map((stage) => (
                  <li key={stage.name}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate text-foreground-secondary">{stage.name}</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {stage.count}
                      </span>
                    </div>
                    <div className="h-1 bg-muted">
                      <div
                        className="h-full bg-brand-primary"
                        style={{ width: `${(stage.count / funnelMax) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-0 mt-4 text-xs text-muted-foreground">
                Этапы появятся вместе с кандидатами.
              </p>
            )}
          </section>

          <section className={panelClass}>
            <h2 className={panelTitleClass}>Информация</h2>
            <dl className="m-0 mt-5 divide-y divide-border text-sm">
              {[
                { icon: null, label: "Ответственный HR", value: job.recruiter },
                { icon: CalendarDays, label: "Дата публикации", value: publicationDate },
                { icon: MapPin, label: "Локация", value: job.location },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="py-3 first:pt-0 last:pb-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd
                    className={`m-0 mt-1 flex items-center gap-2 font-medium ${
                      value ? "text-foreground" : "text-muted-foreground/70"
                    }`}
                  >
                    {Icon && (
                      <Icon size={14} strokeWidth={1.5} className="shrink-0 text-muted-foreground" />
                    )}
                    {value || "Не указано"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

        </aside>
      </div>

      {isEditing && canUpdate && onUpdateJob && (
        <EditJobModal
          job={job}
          onClose={() => setIsEditing(false)}
          onSave={(payload) => onUpdateJob(job.id, toVacancyBody(payload))}
        />
      )}
    </div>
  );
}
