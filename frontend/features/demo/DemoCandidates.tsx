"use client";
import Link from "next/link";
import { useState, useRef, type FormEvent } from "react";
import { candidateContext } from "@/features/hr-copilot/model/candidateContext";
import {
  CandidateCardGrid,
  CandidateDrawer,
  CandidatesStats,
  CandidatesToolbar,
} from "@/widgets/candidate-grid";
import {
  candidateBucket,
  cleanVacancyTitle,
  formatShortDate,
  parseSkills,
  type BucketFilter,
} from "@/entities/candidate/lib/cardData";
import { CandidatePipeline } from "@/widgets/candidate-pipeline";
import { CandidateEvaluationPanel, type EvaluationSource } from "@/features/candidate-evaluation/ui/CandidateEvaluationPanel";
import { toDashboardCandidate, toDashboardJob } from "@/features/hr-copilot/model/dashboardAdapters";
import { MainButton } from "@/shared/ui/buttons/MainButton";
import { SectionTitle } from "@/shared/ui/SectionTitle";
import { Plus, Sparkles } from "lucide-react";
import { apiFetch } from "@/shared/api/client";
import type { CandidateEvaluationResponse } from "@/shared/api/ats";
import { canReadDemoCandidate } from "./access";
import { useDemo, DEMO_TENANT } from "./DemoProvider";
import { intake, evaluate } from "@/features/hr-copilot/model/engine";
import { IntakeTab } from "@/features/hr-copilot/ui/tabs/IntakeTab";
import {
  inputClass,
  primary,
  secondary,
  card,
} from "@/features/hr-copilot/ui/constants";
import type {
  Candidate,
  Evaluation,
  Vacancy,
} from "@/features/hr-copilot/model/types";
import { EvaluationSchema } from "@/features/hr-copilot/model/types";

// A deterministic demo matching score: percentage of vacancy skills present in the resume.
export function demoScore(candidate: Candidate, description: string) {
  const terms = description
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 3);
  const unique = [...new Set(terms)];
  const resume =
    `${candidate.skills} ${candidate.experience} ${candidate.resumeText}`.toLowerCase();
  return unique.length
    ? Math.round(
        (unique.filter((term) => resume.includes(term)).length /
          unique.length) *
          100,
      )
    : 0;
}

const LEGACY_PIPELINE_STAGES = [
  "Новые",
  "Скрининг",
  "Рассмотрение",
  "Собеседование",
  "Оффер",
  "Принят",
  "Отказ",
];

function stagesForVacancy(vacancy?: Vacancy) {
  const stages = [...(vacancy?.stages ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  if (
    !vacancy ||
    stages.length !== 1 ||
    stages[0].stage_name !== "Рассмотрение"
  )
    return stages;

  return LEGACY_PIPELINE_STAGES.map((stage_name, sort_order) =>
    stage_name === stages[0].stage_name
      ? { ...stages[0], sort_order }
      : {
          id: `${vacancy.id}-legacy-stage-${sort_order}`,
          stage_name,
          sort_order,
        },
  );
}

export function DemoCandidates({ initialId }: { initialId?: string | null }) {
  const { state, role, update, message, canMutate, pending, reload } = useDemo();
  const [vacancyOpen, setVacancyOpen] = useState(true);
  const [detailTab, setDetailTab] = useState<"profile" | "copilot" | "vacancy">("profile");
  const setVacancyId = (id: string | null) => {
    setVacancyOpen(!!id);
    if (id) setDetailTab("vacancy");
  };
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [stage, setStage] = useState("");
  const [vacancyFilter, setVacancyFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [bucket, setBucket] = useState<BucketFilter>("all");
  const [selection, setSelection] = useState({
    id: initialId ?? null,
    routeId: initialId,
  });
  const selected =
    selection.routeId === initialId ? selection.id : (initialId ?? null);
  const setSelected = (id: string | null) =>
    setSelection({ id, routeId: initialId });
  const [copilotOpen, setCopilotOpen] = useState(true);
  const formRef = useRef<HTMLElement>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [geminiConsentCandidate, setGeminiConsentCandidate] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{ stageName: string; nonce: number } | null>(null);
  const [stageSaving, setStageSaving] = useState(false);
  const [stageError, setStageError] = useState("");
  const full =
    canMutate &&
    (role === "hr" || role === "administrator" || role === "superuser");
  const vacancies = state.vacancies.filter((v) => v.tenantId === DEMO_TENANT);
  const visible = state.candidates.filter((c) => canReadDemoCandidate(role, c));
  const candidateStageName = (c: Candidate) => {
    const assignedVacancy = vacancies.find((vacancy) => vacancy.id === c.vacancyId);
    const stages = stagesForVacancy(assignedVacancy);
    return (
      c.pipelineStage ??
      stages.find((item) => item.id === c.stageId)?.stage_name ??
      stages.find((item) => item.stage_name === c.stage)?.stage_name ??
      (assignedVacancy ? "Без этапа" : "Без назначения")
    );
  };
  const stageOptions = [
    ...new Set([
      ...vacancies.flatMap((vacancy) =>
        stagesForVacancy(vacancy).map((item) => item.stage_name),
      ),
      ...visible.map(candidateStageName),
    ]),
  ].sort((a, b) => a.localeCompare(b, "ru"));
  const skills = [
    ...new Set(
      visible.flatMap((c) =>
        c.skills
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ),
  ].sort();
  const score = (c: Candidate) => {
    const vacancy = vacancies.find(
      (v) => v.id === (vacancyFilter || c.vacancyId || c.requestedVacancyId),
    );
    return demoScore(
      c,
      [vacancy?.description, ...(vacancy?.requirements ?? [])].join(" "),
    );
  };
  const filtered = visible
    .filter(
      (c) =>
        `${c.name} ${c.email} ${c.skills}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (!skill ||
          c.skills
            .split(/[,;]/)
            .some((s) => s.trim().toLowerCase() === skill.toLowerCase())) &&
        (!stage || candidateStageName(c) === stage) &&
        (!vacancyFilter ||
          c.vacancyId === vacancyFilter ||
          c.requestedVacancyId === vacancyFilter) &&
        (bucket === "all" || candidateBucket(c.status, candidateStageName(c)) === bucket),
    )
    .sort((a, b) =>
      sort === "score"
        ? score(b) - score(a)
        : sort === "name"
          ? a.name.localeCompare(b.name, "ru")
          : b.createdAt.localeCompare(a.createdAt),
    );
  const context = candidateContext(
    state,
    visible.some((c) => c.id === selected) ? selected : null,
  );
  const candidate = context.candidate;
  const vacancyId = vacancyOpen ? context.vacancy?.id : null;
  const assignedVacancy = vacancies.find((v) => v.id === candidate?.vacancyId);
  const pipelineStages = stagesForVacancy(assignedVacancy);
  const currentPipelineStage =
    pipelineStages.find((item) => item.id === candidate?.stageId) ??
    pipelineStages.find((item) => item.stage_name === candidate?.stage) ??
    pipelineStages.find((item) => item.stage_name === "Рассмотрение") ??
    pipelineStages[0];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const file = event.currentTarget.querySelector<HTMLInputElement>(
      '[name="resumeFile"]',
    )?.files?.[0];
    const text = String(values.get("resumeText") ?? "");
    const ref =
      file?.name ||
      String(values.get("resumeUrl") ?? "") ||
      (text.trim()
        ? "Текст резюме"
        : (visible.find(
            (c) => c.id === (editId ?? (role === "candidate" ? "c-aliya" : "")),
          )?.resumeRef ?? ""));
    if (
      update((next) => {
        if (!full && role !== "candidate" && role !== "recruiter")
          throw Error("Нет права на приём резюме");
        if (!ref || values.get("processingConsent") !== "on")
          throw Error("Добавьте резюме и согласие на обработку данных");
        const input = {
          name: String(values.get("name")),
          email: String(values.get("email")),
          phone: String(values.get("phone")),
          location: String(values.get("location") ?? "").trim(),
          experience: String(values.get("experience")),
          skills: String(values.get("skills")),
          resumeRef: ref,
          resumeText: text,
          requestedVacancyId: String(values.get("vacancyId")) || null,
        };
        if (role === "candidate" || (full && editId)) {
          const own = next.candidates.find(
            (c) => c.id === (role === "candidate" ? "c-aliya" : editId),
          );
          if (!own) throw Error("Анкета недоступна");
          Object.assign(own, input);
          const vacancy = next.vacancies.find(
            (v) =>
              v.id === (own.vacancyId || input.requestedVacancyId) && v.open,
          );
          if (vacancy) evaluate(next, own, vacancy, "intake-hook");
        } else
          intake(
            next,
            DEMO_TENANT,
            role === "recruiter" ? "recruiter" : "hr",
            input,
          );
      })
    )
      setIntakeOpen(false);
  }
  function openCopilot(c: Candidate) {
    if (!full) return;
    setSelected(c.id);
    setDetailTab("copilot");
    setCopilotOpen(true);
    setVacancyOpen(true);
  }
  async function runDemoEvaluation(vacancyId: string): Promise<CandidateEvaluationResponse> {
    if (!candidate) throw Error("Кандидат не выбран");
    if (geminiConsentCandidate !== candidate.id) {
      throw Error("Подтвердите, что кандидат дал согласие на передачу данных Google Gemini.");
    }
    const vacancy = state.vacancies.find((item) => item.id === vacancyId);
    const prompt = state.prompts.find((item) => item.tenantId === candidate.tenantId);
    if (!vacancy || !prompt) {
      throw Error("Не найдены инструкции или вакансия для оценки.");
    }
    const result = await apiFetch<CandidateEvaluationResponse>("/developer/evaluate", {
      method: "POST",
      json: {
        candidate: {
          id: candidate.id,
          tenantId: candidate.tenantId,
          name: candidate.name,
          email: candidate.email,
          phone: candidate.phone,
          experience: candidate.experience,
          skills: candidate.skills,
          resumeText: candidate.resumeText,
          resumeRef: candidate.resumeRef,
        },
        vacancy: {
          id: vacancy.id,
          tenantId: vacancy.tenantId,
          title: vacancy.title,
          description: vacancy.description,
          requirements: vacancy.requirements ?? [],
          stages: stagesForVacancy(vacancy).map((stage) => stage.stage_name),
        },
        copilot: {
          text: prompt.text,
          greenFlags: prompt.greenFlags,
          redFlags: prompt.redFlags,
          useMemory: prompt.useMemory,
          memoryMarkdown: prompt.memoryMarkdown,
          allowedActions: prompt.allowedActions,
          version: prompt.version,
        },
        consent_attested: true,
      },
    });
    const stored: Evaluation = EvaluationSchema.parse({
      id: crypto.randomUUID(),
      tenantId: candidate.tenantId,
      candidateId: candidate.id,
      vacancyId: vacancy.id,
      promptVersion: prompt.version,
      input: {
        resume: {
          reference: candidate.resumeRef,
          text: candidate.resumeText,
          experience: candidate.experience,
          skills: candidate.skills,
        },
        vacancy: { ...vacancy, requirements: vacancy.requirements ?? [] },
        prompt: prompt.text,
        memory: [],
        managerFeedback: [],
      },
      output: {
        summary: result.summary,
        greenFlags: [],
        redFlags: [],
        recommendations: result.recommendations.slice(0, 3),
        gemini: result,
      },
      state: "draft",
      chosenAction: null,
      createdAt: new Date().toISOString(),
      confirmedAt: null,
    });
    const saved = update((next) => {
      next.evaluations = next.evaluations.filter(
        (item) => item.candidateId !== candidate.id || item.vacancyId !== vacancy.id,
      );
      next.evaluations.unshift(stored);
      next.audit.unshift({
        id: crypto.randomUUID(),
        tenantId: candidate.tenantId,
        candidateId: candidate.id,
        actor: role,
        action: "ai.gemini_draft",
        detail: `Gemini · инструкции v${prompt.version}`,
        createdAt: new Date().toISOString(),
      });
    });
    if (!saved) throw Error("Не удалось сохранить результат в тестовом режиме");
    return result;
  }

  const demoEvaluationSource: EvaluationSource | undefined = candidate
    ? {
        loadSaved: async (vacancyId) => {
          const found = state.evaluations.find(
            (item) =>
              item.candidateId === candidate.id &&
              item.vacancyId === vacancyId &&
              item.output.gemini,
          );
          return found?.output.gemini
            ? {
                evaluation: found.output.gemini as CandidateEvaluationResponse,
                evaluatedAt: found.createdAt,
              }
            : null;
        },
        run: runDemoEvaluation,
      }
    : undefined;

  return (
    <div className="space-y-8 pb-14">
      <SectionTitle
        title={
          role === "candidate"
            ? "Моя анкета"
            : role === "recruiter"
              ? "Приём резюме"
              : "Кандидаты"
        }
        subtitle={
          role === "manager"
            ? "Кандидаты вашей вакансии Product Designer"
            : "Единый кадровый резерв и отклики"
        }
        variant="plain"
        action={
          full || role === "candidate" || role === "recruiter" ? (
            <MainButton
              onClick={() => {
                setEditId(null);
                setIntakeOpen(!intakeOpen);
              }}
              title={
                role === "candidate"
                  ? "Редактировать мою анкету"
                  : role === "recruiter"
                    ? "Добавить резюме"
                    : "Добавить кандидата"
              }
              className="h-10 gap-2 rounded-md px-4"
            >
              {role !== "candidate" && <Plus size={15} />}
            </MainButton>
          ) : undefined
        }
      />
      {message && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3">
          {message}
        </p>
      )}
      {intakeOpen && canMutate && (
        <section ref={formRef} className={card}>
          <button
            className={`${secondary} mb-4`}
            onClick={() => setIntakeOpen(false)}
          >
            Закрыть форму
          </button>
          <IntakeTab
            vacancies={vacancies}
            submitIntake={submit}
            key={editId ?? role}
            initialValues={
              role === "candidate" || editId
                ? (() => {
                    const c = visible.find(
                      (c) => c.id === (editId ?? "c-aliya"),
                    );
                    return {
                      ...c,
                      resume_text: c?.resumeText,
                      resume_reference: c?.resumeRef?.startsWith("http")
                        ? c.resumeRef
                        : "",
                      requested_vacancy_id: c?.requestedVacancyId,
                    };
                  })()
                : undefined
            }
          />
        </section>
      )}
      {role !== "recruiter" && (
        <>
          <CandidatesStats
            total={visible.length}
            available={visible.filter((c) => candidateBucket(c.status, candidateStageName(c)) === "new").length}
            active={visible.filter((c) => candidateBucket(c.status, candidateStageName(c)) === "active").length}
          />
          <CandidatesToolbar
            search={search}
            onSearch={setSearch}
            bucket={bucket}
            onBucket={setBucket}
            shown={filtered.length}
            total={visible.length}
            selects={[
              {
                label: "Вакансия",
                value: vacancyFilter,
                onChange: setVacancyFilter,
                options: [
                  { value: "", label: "Все вакансии" },
                  ...vacancies.map((v) => ({ value: v.id, label: cleanVacancyTitle(v.title) })),
                ],
              },
              {
                label: "Навык",
                value: skill,
                onChange: setSkill,
                options: [{ value: "", label: "Все навыки" }, ...skills.map((s) => ({ value: s, label: s }))],
              },
              {
                label: "Этап",
                value: stage,
                onChange: setStage,
                options: [{ value: "", label: "Все этапы" }, ...stageOptions.map((name) => ({ value: name, label: name }))],
              },
              {
                label: "Сортировка",
                value: sort,
                onChange: setSort,
                options: [
                  { value: "newest", label: "Сначала новые" },
                  { value: "score", label: "По баллам" },
                  { value: "name", label: "По имени" },
                ],
              },
            ]}
          />
          <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>Демо-балл: совпадение слов резюме с описанием вакансии</span>
            <button
              type="button"
              className="text-brand-primary hover:underline"
              onClick={() => {
                setSearch("");
                setSkill("");
                setStage("");
                setVacancyFilter("");
                setSort("newest");
                setBucket("all");
              }}
            >
              Сбросить фильтры
            </button>
          </p>
          <CandidateCardGrid
            selectedId={selected}
            onOpen={(id) => {
              const c = visible.find((item) => item.id === id);
              if (!c) return;
              if (full) openCopilot(c);
              else {
                setSelected(c.id);
                setVacancyOpen(true);
              }
              setDetailTab("profile");
              setAiSuggestion(null);
              setEditId(null);
              setIntakeOpen(false);
            }}
            items={filtered.map((c) => {
              const assignedVacancy = vacancies.find(
                (item) => item.id === (c.vacancyId || c.requestedVacancyId),
              );
              return {
                id: c.id,
                name: c.name,
                bucket: candidateBucket(c.status, candidateStageName(c)),
                role: cleanVacancyTitle(assignedVacancy?.title),
                summary: c.experience,
                meta: [c.location, candidateStageName(c)].filter(Boolean) as string[],
                skills: parseSkills(c.skills),
                match:
                  state.evaluations.find(
                    (e) =>
                      e.candidateId === c.id &&
                      e.vacancyId === (c.vacancyId || c.requestedVacancyId) &&
                      e.output.gemini,
                  )?.output.gemini?.match_score ?? score(c),
                date: formatShortDate(c.createdAt),
              };
            })}
          />
          {candidate && (
            <CandidateDrawer
              name={candidate.name}
              role={cleanVacancyTitle(context.vacancy?.title)}
              bucket={candidateBucket(candidate.status, candidateStageName(candidate))}
              tabs={[
                { key: "profile", label: "Анкета" },
                ...(full ? [{ key: "copilot", label: "AI-анализ" }] : []),
                ...(context.vacancy ? [{ key: "vacancy", label: "Вакансия" }] : []),
              ]}
              activeTab={detailTab}
              onTabChange={(key) => {
                setDetailTab(key as "profile" | "copilot" | "vacancy");
                if (key === "copilot") setCopilotOpen(true);
                if (key === "vacancy") setVacancyOpen(true);
              }}
              onClose={() => setSelected(null)}
            >
            <div className="grid gap-4" aria-live="polite">
              {candidate && detailTab === "profile" && (
                <section
                  id="candidate-profile"
                  key={candidate.id}
                  aria-label="Анкета кандидата"
                  className="min-w-0 overflow-hidden"
                >
                  <button
                    className={`${secondary} w-full`}
                    disabled={
                      !candidate.vacancyId && !candidate.requestedVacancyId
                    }
                    onClick={() =>
                      setVacancyId(
                        candidate.vacancyId || candidate.requestedVacancyId,
                      )
                    }
                  >
                    Посмотреть вакансию
                  </button>
                  {full && (
                    <button
                      className={`${primary} mt-3 w-full`}
                      onClick={() => openCopilot(candidate)}
                    >
                      <Sparkles size={14} className="mr-2 inline" />
                      HR Copilot · анализ кандидата
                    </button>
                  )}
                  <p className="mb-0 mt-6 text-sm leading-6 text-foreground-secondary">
                    {candidate.email}
                    <br />
                    {candidate.phone}
                    <br />
                    {candidate.location || "Локация не указана"}
                  </p>
                  <h3 className="mb-0 mt-6 border-t border-border pt-6 text-sm font-semibold">Опыт</h3>
                  <p className="mb-0 mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground-secondary">
                    {candidate.experience}
                  </p>
                  <h3 className="mb-0 mt-6 border-t border-border pt-6 text-sm font-semibold">Навыки</h3>
                  <p className="mb-0 mt-3 text-sm leading-6 text-foreground-secondary">{candidate.skills}</p>
                  <h3 className="mb-0 mt-6 border-t border-border pt-6 text-sm font-semibold">Резюме</h3>
                  <p className="mb-0 mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-foreground-secondary">
                    {candidate.resumeText || candidate.resumeRef}
                  </p>
                  {full && (
                    <button
                      className={`${secondary} mt-4`}
                      onClick={() => {
                        setEditId(candidate.id);
                        setIntakeOpen(true);
                        requestAnimationFrame(() =>
                          formRef.current?.scrollIntoView({
                            block: "start",
                            behavior: "smooth",
                          }),
                        );
                      }}
                    >
                      Редактировать анкету
                    </button>
                  )}
                  <div className="mt-6 border-t border-border pt-6">
                    <CandidatePipeline
                      key={`${candidate.id}-${aiSuggestion?.nonce ?? 0}`}
                      suggestedStageName={aiSuggestion?.stageName ?? null}
                      vacancy={
                        assignedVacancy
                          ? {
                              id: assignedVacancy.id,
                              title: cleanVacancyTitle(assignedVacancy.title),
                              department: assignedVacancy.department,
                              href: `/dashboard/jobs/${assignedVacancy.id}`,
                            }
                          : null
                      }
                      openVacancies={vacancies
                        .filter((v) => v.open)
                        .map((v) => ({ id: v.id, title: cleanVacancyTitle(v.title) }))}
                      stages={pipelineStages.map((item) => ({ id: item.id, name: item.stage_name }))}
                      currentStageId={currentPipelineStage?.id ?? null}
                      canManage={full}
                      busy={pending || stageSaving}
                      error={stageError}
                      onAssign={async (targetVacancyId) => {
                        update((next) => {
                          if (!full) throw Error("Нет права назначения");
                          const c = next.candidates.find((x) => x.id === candidate.id)!;
                          c.vacancyId = targetVacancyId;
                          c.status = "assigned";
                          const vacancy = next.vacancies.find(
                            (v) => v.id === targetVacancyId && v.open,
                          );
                          c.stageId = stagesForVacancy(vacancy)[0]?.id;
                          c.pipelineStage = undefined;
                          c.stage = undefined;
                          if (vacancy) evaluate(next, c, vacancy, role);
                          next.audit.unshift({
                            id: crypto.randomUUID(),
                            tenantId: DEMO_TENANT,
                            candidateId: c.id,
                            actor: role,
                            action: "application.assigned",
                            detail: c.vacancyId ?? "Без назначения",
                            createdAt: new Date().toISOString(),
                          });
                        });
                      }}
                      onMove={async (stageId, scheduledAt) => {
                        const target = pipelineStages.find((item) => item.id === stageId);
                        if (!target) return;
                        setStageSaving(true);
                        setStageError("");
                        try {
                          await apiFetch("/developer/candidate-stage", {
                            method: "POST",
                            json: {
                              candidate_id: candidate.id,
                              stage_name: target.stage_name,
                              scheduled_at: scheduledAt ?? null,
                            },
                          });
                          await reload();
                        } catch (error) {
                          setStageError(
                            error instanceof Error
                              ? error.message
                              : "Не удалось изменить этап кандидата",
                          );
                        } finally {
                          setStageSaving(false);
                        }
                      }}
                    />
                  </div>
                  {role === "manager" && (
                    <form
                      className="mt-5 space-y-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        if (
                          update((next) => {
                            if (
                              candidate.vacancyId !== "v-design" ||
                              feedback.trim().length < 3
                            )
                              throw Error("Проверьте предложение");
                            next.feedback.unshift({
                              id: crypto.randomUUID(),
                              tenantId: DEMO_TENANT,
                              candidateId: candidate.id,
                              intent: "interview",
                              note: feedback.trim(),
                              state: "pending",
                              createdAt: new Date().toISOString(),
                            });
                          })
                        )
                          setFeedback("");
                      }}
                    >
                      <label className="block text-xs">
                        Предложение HR
                        <textarea
                          required
                          minLength={3}
                          className={`${inputClass} mt-2`}
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                        />
                      </label>
                      <button className={secondary}>Передать HR</button>
                    </form>
                  )}
                  {full &&
                    state.feedback
                      .filter((f) => f.candidateId === candidate.id)
                      .map((f) => (
                        <div
                          key={f.id}
                          className="mt-4 rounded-md border border-border p-3 text-xs"
                        >
                          <strong>Предложение менеджера</strong>
                          <p className="mt-2">{f.note}</p>
                          <p className="mt-2">{f.state}</p>
                          {(role === "hr" ||
                            (role === "superuser" && canMutate)) &&
                            f.state === "pending" && (
                              <div className="mt-2 flex gap-2">
                                {[true, false].map((approved) => (
                                  <button
                                    key={String(approved)}
                                    className={secondary}
                                    onClick={() =>
                                      update((next) => {
                                        next.feedback.find(
                                          (item) => item.id === f.id,
                                        )!.state = approved
                                          ? "approved"
                                          : "declined";
                                        next.audit.unshift({
                                          id: crypto.randomUUID(),
                                          tenantId: DEMO_TENANT,
                                          candidateId: candidate.id,
                                          actor: role,
                                          action: "feedback.reviewed",
                                          detail: approved
                                            ? "approved"
                                            : "declined",
                                          createdAt: new Date().toISOString(),
                                        });
                                      })
                                    }
                                  >
                                    {approved ? "Согласовать" : "Отклонить"}
                                  </button>
                                ))}
                              </div>
                            )}
                        </div>
                      ))}
                  {canMutate &&
                    (role === "administrator" || role === "superuser") && (
                      <button
                        className={`${secondary} mt-4 text-destructive`}
                        onClick={() => {
                          if (confirm("Удалить демо-кандидата?"))
                            update((next) => {
                              next.candidates = next.candidates.filter(
                                (c) => c.id !== candidate.id,
                              );
                              next.audit.unshift({
                                id: crypto.randomUUID(),
                                tenantId: DEMO_TENANT,
                                candidateId: candidate.id,
                                actor: role,
                                action: "candidate.deleted",
                                detail: candidate.name,
                                createdAt: new Date().toISOString(),
                              });
                            });
                        }}
                      >
                        Удалить кандидата
                      </button>
                    )}
                </section>
              )}
              {full && candidate && detailTab === "copilot" && (
                <section id="candidate-copilot" aria-label="AI-анализ" className="min-w-0">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-muted-foreground">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={geminiConsentCandidate === candidate.id}
                        onChange={(event) =>
                          setGeminiConsentCandidate(event.target.checked ? candidate.id : null)
                        }
                      />
                      Подтверждаю, что кандидат дал согласие на передачу обезличенных данных
                      Google Gemini в настроенную страну обработки.
                    </label>
                    <Link href="/dashboard/copilot" className="shrink-0 text-sm text-brand-primary hover:underline">
                      Инструкции
                    </Link>
                  </div>
                  <CandidateEvaluationPanel
                    key={candidate.id}
                    candidate={toDashboardCandidate(candidate)}
                    vacancies={vacancies.map(toDashboardJob)}
                    source={demoEvaluationSource}
                    blockedReason={
                      geminiConsentCandidate === candidate.id
                        ? undefined
                        : "Подтвердите согласие кандидата, чтобы запустить анализ."
                    }
                    onApplyRecommendation={(stageName) => {
                      setAiSuggestion({ stageName, nonce: Date.now() });
                      setDetailTab("profile");
                    }}
                  />
                </section>
              )}
              {vacancyId && detailTab === "vacancy" && (
                <section
                  id="candidate-vacancy"
                  key={vacancyId}
                  aria-label="Вакансия кандидата"
                  className="min-w-0 overflow-hidden"
                >
                  {(() => {
                    const vacancy = vacancies.find((v) => v.id === vacancyId);
                    return vacancy ? (
                      <>
                        <h2 className="m-0 text-base font-semibold">
                          {cleanVacancyTitle(vacancy.title)}
                        </h2>
                        <p className="mt-3 text-sm text-muted-foreground">
                          {vacancy.department} ·{" "}
                          {vacancy.open ? "Открыта" : "Закрыта"}
                        </p>
                        <p className="mb-0 mt-5 whitespace-pre-wrap text-sm leading-6 text-foreground-secondary">
                          {vacancy.description || "Описание пока не добавлено."}
                        </p>
                        <h3 className="mb-3 mt-6 border-t border-border pt-6 text-sm font-semibold">Требования</h3>
                        {!vacancy.requirements?.length && (
                          <p className="text-sm text-muted-foreground">
                            Требования пока не добавлены.
                          </p>
                        )}
                        <ul className="m-0 list-none divide-y divide-border border-y border-border p-0 text-sm text-foreground-secondary">
                          {(vacancy.requirements ?? []).map((item) => (
                            <li key={item} className="py-3 leading-6">{item}</li>
                          ))}
                        </ul>
                        <Link
                          className={`${secondary} mt-6 inline-block`}
                          href={`/dashboard/jobs/${vacancy.id}`}
                        >
                          Открыть полную карточку
                        </Link>
                      </>
                    ) : (
                      <p>Вакансия недоступна.</p>
                    );
                  })()}
                </section>
              )}
            </div>
            </CandidateDrawer>
          )}
        </>
      )}
    </div>
  );
}
