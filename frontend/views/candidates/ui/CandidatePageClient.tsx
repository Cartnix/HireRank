"use client";
import { useDemo } from "@/features/demo/DemoProvider";
import { DemoCandidates } from "@/features/demo/DemoCandidates";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { CandidateProfile } from "@/widgets/candidate-profile";
import { CandidatePipeline } from "@/widgets/candidate-pipeline";
import { CandidateEvaluationPanel } from "@/features/candidate-evaluation/ui/CandidateEvaluationPanel";
import {
  CandidateCardGrid,
  CandidateDrawer,
  CandidatesSkeleton,
  CandidatesStats,
  CandidatesToolbar,
  type CandidateCardData,
} from "@/widgets/candidate-grid";
import { getCandidateFullName, type Candidate } from "@/entities/candidate";
import {
  candidateBucket,
  cleanVacancyTitle,
  formatShortDate,
  parseSkills,
  type BucketFilter,
} from "@/entities/candidate/lib/cardData";
import type { Job } from "@/entities/job";
import { useCandidatesPage } from "@/features/candidate-page";
import { IntakeTab } from "@/features/hr-copilot/ui/tabs/IntakeTab";
import { useAtsData } from "@/shared/api/useAtsData";
import { assignCandidate, createCandidate, deleteCandidate, updateCandidateStage, updateQuestionnaire } from "@/shared/api/ats";
import { MainButton } from "@/shared/ui/buttons/MainButton";
import { SectionTitle } from "@/shared/ui/SectionTitle";

type DrawerTabKey = "profile" | "ai" | "resume";

const raw = (candidate: Candidate) => candidate.questionnaire as unknown as Record<string, unknown>;
const bucketOf = (candidate: Candidate) =>
  candidateBucket(candidate.status, candidate.current_stage_name || candidate.stage);
const skillsOf = (candidate: Candidate) => parseSkills(candidate.skills ?? raw(candidate).skills);

function toCard(candidate: Candidate, jobById: Record<string, Job>): CandidateCardData {
  const data = raw(candidate);
  const job =
    jobById[candidate.assigned_vacancy_id ?? ""] ?? jobById[String(data.requested_vacancy_id ?? "")];
  const stage = candidate.current_stage_name || candidate.stage || "";
  return {
    id: candidate.id,
    name: getCandidateFullName(candidate) || candidate.email,
    bucket: bucketOf(candidate),
    role: cleanVacancyTitle(job?.title),
    summary:
      String(data.experience ?? "").trim() ||
      String(data.resume_text ?? "").trim() ||
      candidate.questionnaire.education?.[0]?.specialty ||
      "",
    meta: [candidate.location || String(data.location ?? ""), stage].filter(Boolean),
    skills: skillsOf(candidate),
    match: candidate.ai_score != null ? Math.round(candidate.ai_score * 10) : null,
    date: formatShortDate(candidate.created_at),
  };
}

function LiveCandidatesPageClient({
  currentUserName,
  initialSelectedCandidateId = null,
}: {
  currentUserName: string;
  initialSelectedCandidateId?: string | null;
}) {
  const router = useRouter();
  const { candidates, jobs, user, can, loading, error, reload } = useAtsData(initialSelectedCandidateId);
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>("all");
  const [skillFilter, setSkillFilter] = useState("");
  const [jobFilter, setJobFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("default");
  const [drawerTab, setDrawerTab] = useState<DrawerTabKey>("profile");
  const [aiSuggestion, setAiSuggestion] = useState<{ stageName: string; nonce: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const jobById = useMemo(() => Object.fromEntries(jobs.map(job => [job.id, job])) as Record<string, Job>, [jobs]);
  const vacancies = jobs.map(job => ({ id: job.id, title: job.title, open: job.status === "open" }));
  const needsGeminiAttestation = ["hr", "administrator", "superuser"].includes(user?.role ?? "");

  async function submitIntake(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || (!can("candidate.create") && user?.role !== "candidate")) return;
    const values = new FormData(event.currentTarget);
    const file = event.currentTarget.querySelector<HTMLInputElement>('input[name="resumeFile"]')?.files?.[0];
    if (file) { setFormMessage("Загрузка файлов ожидает backend. Введите текст резюме или ссылку; файл сейчас не будет сохранён."); return; }
    const resumeText = String(values.get("resumeText") ?? "").trim();
    const resumeUrl = String(values.get("resumeUrl") ?? "").trim();
    const geminiConsentAttested = values.get("geminiConsent") === "on";
    if (!resumeText && !resumeUrl) { setFormMessage("Введите текст резюме или ссылку"); return; }
    if (values.get("processingConsent") !== "on") { setFormMessage("Подтвердите согласие на обработку данных"); return; }
    if (needsGeminiAttestation && !geminiConsentAttested) { setFormMessage("Подтвердите, что кандидат уже дал согласие на трансграничную обработку для Gemini"); return; }
    setSaving(true); setFormMessage("");
    try {
      const questionnaire = { name: String(values.get("name") ?? "").trim(), email: String(values.get("email") ?? "").trim(), location: String(values.get("location") ?? "").trim(), phone: String(values.get("phone") ?? "").trim(), experience: String(values.get("experience") ?? "").trim(), skills: String(values.get("skills") ?? "").trim(), resume_text: resumeText, resume_reference: resumeUrl || null, requested_vacancy_id: String(values.get("vacancyId") ?? "") || null, processing_consent: true };
      let created;
      if (user?.role === "candidate") {
        const own = candidates.find(candidate => candidate.user_id === user.id);
        if (!own) throw Error("Профиль кандидата не найден. Обратитесь к администратору.");
        created = await updateQuestionnaire(own.id, { ...own.questionnaire, ...questionnaire });
      } else created = await createCandidate({ questionnaire, email: questionnaire.email, resume_url: resumeUrl || null, gemini_consent_attested: needsGeminiAttestation && geminiConsentAttested });
      setIsIntakeOpen(false); reload(); router.push(`/dashboard/candidates/${created.id}`);
    } catch (e) { setFormMessage(e instanceof Error ? e.message : "Не удалось сохранить анкету"); }
    finally { setSaving(false); }
  }

  const {
    search,
    setSearch,
    openCandidate,
    selectedCandidate,
    selectedJob,
    notes,
    noteDraft,
    setNoteDraft,
    addNote,
    back,
  } = useCandidatesPage(
    candidates,
    jobById,
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || currentUserName,
    initialSelectedCandidateId,
  );

  const skills = useMemo(() => [...new Set(candidates.flatMap(skillsOf))].sort((a, b) => a.localeCompare(b, "ru")), [candidates]);
  const needle = search.trim().toLowerCase();
  const visibleCandidates = candidates
    .filter(candidate => bucketFilter === "all" || bucketOf(candidate) === bucketFilter)
    .filter(candidate => !jobFilter || candidate.assigned_vacancy_id === jobFilter)
    .filter(candidate => !skillFilter || skillsOf(candidate).some(skill => skill.toLowerCase() === skillFilter.toLowerCase()))
    .filter(candidate => !needle || [getCandidateFullName(candidate), candidate.email, ...skillsOf(candidate)].some(value => value.toLowerCase().includes(needle)))
    .sort((a, b) => sortOrder === "name" ? getCandidateFullName(a).localeCompare(getCandidateFullName(b), "ru") : sortOrder === "score" ? (b.ai_score ?? 0) - (a.ai_score ?? 0) : 0);
  const handleOpenCandidate = (id: string) => {
    setDrawerTab("profile");
    setAiSuggestion(null);
    setFormMessage("");
    openCandidate(id);
  };

  if (loading) return <CandidatesSkeleton />;
  if (error) return <div role="alert">{error}<button onClick={reload} className="ml-3 text-brand-primary">Повторить</button></div>;
  if (!can("candidate.read")) return <p role="alert">Нет доступа к кандидатскому пулу</p>;
  if (initialSelectedCandidateId && !selectedCandidate) return <p role="alert">Кандидат не найден</p>;

  const canAdd = can("candidate.create") || user?.role === "candidate";
  const resumeText = selectedCandidate ? String(raw(selectedCandidate).resume_text ?? "").trim() : "";
  const resumeLink = selectedCandidate ? selectedCandidate.resume_url || String(raw(selectedCandidate).resume_reference ?? "") : "";
  const sectionTitleClass = "m-0 mb-4 text-sm font-semibold text-foreground";

  return (
    <div className="min-w-0 space-y-8 pb-14">
      <SectionTitle
        title="Кандидаты"
        subtitle="Единый кадровый резерв и отклики"
        variant="plain"
        action={
          canAdd ? (
            <MainButton
              onClick={() => {
                setFormMessage("");
                setIsIntakeOpen(true);
              }}
              title="Добавить кандидата"
              className="h-10 gap-2 rounded-md px-4"
            >
              <Plus size={15} />
            </MainButton>
          ) : undefined
        }
      />

      <CandidatesStats
        total={candidates.length}
        available={candidates.filter(candidate => bucketOf(candidate) === "new").length}
        active={candidates.filter(candidate => bucketOf(candidate) === "active").length}
      />

      <CandidatesToolbar
        search={search}
        onSearch={setSearch}
        bucket={bucketFilter}
        onBucket={setBucketFilter}
        shown={visibleCandidates.length}
        total={candidates.length}
        selects={[
          { label: "Вакансия", value: jobFilter, onChange: setJobFilter, options: [{ value: "", label: "Все вакансии" }, ...jobs.map(job => ({ value: job.id, label: cleanVacancyTitle(job.title) }))] },
          { label: "Навык", value: skillFilter, onChange: setSkillFilter, options: [{ value: "", label: "Все навыки" }, ...skills.map(skill => ({ value: skill, label: skill }))] },
          { label: "Сортировка", value: sortOrder, onChange: setSortOrder, options: [{ value: "default", label: "По умолчанию" }, { value: "name", label: "По имени" }, { value: "score", label: "По оценке" }] },
        ]}
      />

      <CandidateCardGrid
        items={visibleCandidates.map(candidate => toCard(candidate, jobById))}
        selectedId={selectedCandidate?.id}
        onOpen={handleOpenCandidate}
      />

      {selectedCandidate && (
        <CandidateDrawer
          name={getCandidateFullName(selectedCandidate) || selectedCandidate.email}
          role={cleanVacancyTitle(selectedJob?.title)}
          bucket={bucketOf(selectedCandidate)}
          tabs={[
            { key: "profile", label: "Анкета" },
            { key: "ai", label: "AI-анализ" },
            { key: "resume", label: "Резюме" },
          ]}
          activeTab={drawerTab}
          onTabChange={key => setDrawerTab(key as DrawerTabKey)}
          onClose={back}
        >
          {formMessage && (
            <p role="alert" className="mb-5 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
              {formMessage}
            </p>
          )}

          {drawerTab === "profile" && (
            <div className="space-y-8">
              <CandidatePipeline
                key={`${selectedCandidate.id}-${aiSuggestion?.nonce ?? 0}`}
                suggestedStageName={aiSuggestion?.stageName ?? null}
                vacancy={selectedJob ? { id: selectedJob.id, title: cleanVacancyTitle(selectedJob.title), department: selectedJob.department, href: `/dashboard/jobs/${selectedJob.id}` } : null}
                openVacancies={jobs.filter(job => job.status === "open").map(job => ({ id: job.id, title: cleanVacancyTitle(job.title) }))}
                stages={[...(selectedJob?.stages ?? [])].sort((x, y) => x.sort_order - y.sort_order).map(stage => ({ id: stage.id, name: stage.stage_name }))}
                currentStageId={selectedCandidate.current_stage_id ?? null}
                canManage={can("application.assign")}
                busy={saving}
                onAssign={async vacancyId => {
                  if (saving) return;
                  if (selectedJob && !confirm("Перевести кандидата на другую вакансию? Заявка на текущую будет закрыта.")) return;
                  setSaving(true); setFormMessage("");
                  try { await assignCandidate(selectedCandidate.id, vacancyId); reload(); }
                  catch (e) { setFormMessage(e instanceof Error ? e.message : "Не удалось привязать кандидата"); }
                  finally { setSaving(false); }
                }}
                onMove={async (stageId, scheduledAt) => {
                  if (!selectedCandidate.assigned_vacancy_id || saving) return;
                  setSaving(true); setFormMessage("");
                  try {
                    await updateCandidateStage(selectedCandidate.id, selectedCandidate.assigned_vacancy_id, stageId, scheduledAt);
                    reload();
                  } catch (e) {
                    setFormMessage(e instanceof Error ? e.message : "Не удалось изменить этап кандидата");
                  } finally { setSaving(false); }
                }}
              />

              <CandidateProfile
                key={selectedCandidate.id}
                candidate={selectedCandidate}
                notes={notes}
                noteDraft={noteDraft}
                setNoteDraft={setNoteDraft}
                addNote={addNote}
              />

              {(can("candidate.update") || can("candidate.delete") || user?.role === "candidate") && (
                <section aria-label="Управление кандидатом" className="space-y-3 border-t border-border pt-6">
                  {(can("candidate.update") || user?.role === "candidate") && (
                    <details className="rounded-md border border-border">
                      <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium">Редактировать анкету</summary>
                      <div className="border-t border-border p-3">
                        <IntakeTab mvp busy={saving} initialValues={selectedCandidate.questionnaire as unknown as Record<string, unknown>} vacancies={vacancies} submitIntake={async event => {
                          event.preventDefault(); if (saving) return;
                          const values = new FormData(event.currentTarget);
                          if (values.get("processingConsent") !== "on") return;
                          setSaving(true); setFormMessage("");
                          try {
                            const questionnaire = { ...selectedCandidate.questionnaire, name: String(values.get("name") ?? ""), email: String(values.get("email") ?? ""), location: String(values.get("location") ?? "").trim(), phone: String(values.get("phone") ?? ""), experience: String(values.get("experience") ?? ""), skills: String(values.get("skills") ?? ""), resume_text: String(values.get("resumeText") ?? ""), resume_reference: String(values.get("resumeUrl") ?? "") || null, requested_vacancy_id: String(values.get("vacancyId") ?? "") || null, processing_consent: true };
                            if (!questionnaire.resume_text.trim() && !questionnaire.resume_reference) throw Error("Введите текст резюме или ссылку");
                            await updateQuestionnaire(selectedCandidate.id, questionnaire); reload();
                          } catch (e) { setFormMessage(e instanceof Error ? e.message : "Не удалось обновить анкету"); }
                          finally { setSaving(false); }
                        }} />
                      </div>
                    </details>
                  )}
                  {can("candidate.delete") && (
                    <button type="button" disabled={saving} className="h-10 w-full rounded-md border border-danger/30 px-3 text-sm text-danger transition-colors hover:bg-danger/5 disabled:opacity-50" onClick={async () => {
                      if (!confirm("Удалить кандидата?")) return;
                      setSaving(true); setFormMessage("");
                      try { await deleteCandidate(selectedCandidate.id); back(); reload(); }
                      catch (e) { setFormMessage(e instanceof Error ? e.message : "Не удалось удалить кандидата"); }
                      finally { setSaving(false); }
                    }}>Удалить кандидата</button>
                  )}
                </section>
              )}
            </div>
          )}

          {drawerTab === "ai" && (
            <div className="space-y-8">
              {selectedCandidate.ai_rankings && selectedCandidate.ai_rankings.length > 0 && (
                <section>
                  <h3 className={sectionTitleClass}>Совпадение с вакансиями</h3>
                  <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
                    {selectedCandidate.ai_rankings.map(match => (
                      <li key={match.vacancy_id} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                        <span className="truncate text-foreground-secondary">{cleanVacancyTitle(match.vacancy_title)}</span>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">{Math.round(match.score * 10)}%</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {["hr", "administrator", "superuser"].includes(user?.role ?? "") ? (
                <CandidateEvaluationPanel key={selectedCandidate.id} candidate={selectedCandidate} vacancies={jobs} onEvaluated={reload} onApplyRecommendation={stageName => { setAiSuggestion({ stageName, nonce: Date.now() }); setDrawerTab("profile"); }} />
              ) : (
                <p className="m-0 text-sm text-muted-foreground">AI-анализ доступен HR и администраторам.</p>
              )}
            </div>
          )}

          {drawerTab === "resume" && (
            <div className="space-y-8">
              <section>
                <h3 className={sectionTitleClass}>Текст резюме</h3>
                {resumeText ? (
                  <p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-foreground-secondary">{resumeText}</p>
                ) : (
                  <p className="m-0 text-sm text-muted-foreground">Текст резюме не добавлен.</p>
                )}
              </section>
              <section>
                <h3 className={sectionTitleClass}>Ссылка и файл</h3>
                {resumeLink ? (
                  <a href={resumeLink} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-brand-primary hover:underline">{resumeLink}</a>
                ) : (
                  <p className="m-0 text-sm text-muted-foreground">Ссылка на резюме не указана.</p>
                )}
                {selectedCandidate.resumeFileName && (
                  <p className="mb-0 mt-3 text-sm text-foreground-secondary">{selectedCandidate.resumeFileName}</p>
                )}
              </section>
            </div>
          )}
        </CandidateDrawer>
      )}

      {isIntakeOpen && canAdd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Добавить кандидата"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
        >
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-md border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-6 py-5">
              <h2 className="m-0! text-xl font-semibold tracking-tight">Новый кандидат</h2>
              <button
                onClick={() => setIsIntakeOpen(false)}
                className="h-9 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Закрыть
              </button>
            </div>
            {formMessage && (
              <p role="alert" className="mx-6 mt-4 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
                {formMessage}
              </p>
            )}
            <div className="max-h-[75vh] overflow-y-auto p-6">
              <IntakeTab mvp busy={saving} showGeminiConsent={needsGeminiAttestation} vacancies={vacancies} submitIntake={submitIntake} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CandidatesPageClient(props: { currentUserName: string; initialSelectedCandidateId?: string | null }) { const demo = useDemo(); return demo.enabled ? <DemoCandidates key={demo.role} initialId={props.initialSelectedCandidateId} /> : <LiveCandidatesPageClient {...props} />; }
