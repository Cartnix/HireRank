import { Job, JobStatusBadge } from "@/entities/job";
import { Candidate } from "@/entities/candidate";

const employmentTypeLabels: Record<NonNullable<Job["employmentType"]>, string> = {
  "full-time": "Полная занятость",
  "part-time": "Частичная занятость",
  internship: "Стажировка",
};

function pluralCandidates(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "кандидат";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "кандидата";
  return "кандидатов";
}

function formatSalary(job: Job) {
  const { salaryMin: min, salaryMax: max } = job;
  if (min != null && max != null)
    return `${min.toLocaleString("ru-RU")}–${max.toLocaleString("ru-RU")} ₸`;
  if (min != null) return `от ${min.toLocaleString("ru-RU")} ₸`;
  if (max != null) return `до ${max.toLocaleString("ru-RU")} ₸`;
  return null;
}

export function JobsTable({
  jobs,
  candidates,
  onOpenJob,
}: {
  jobs: Job[];
  candidates: Candidate[];
  onOpenJob: (id: string) => void;
}) {
  if (!jobs.length) {
    return (
      <section aria-label="Список вакансий">
        <p className="border-t border-border py-12 text-sm text-muted-foreground">
          Вакансий пока нет или они не подходят под фильтры.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Список вакансий">
      <ul className="m-0 grid list-none border-l border-t border-border p-0 sm:grid-cols-2 xl:grid-cols-3">
        {jobs.map((job) => {
          const count = candidates.filter(
            (candidate) => candidate.assigned_vacancy_id === job.id,
          ).length;
          const createdAt = job.createdAt
            ? new Date(job.createdAt).toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : null;
          const meta = [
            job.employmentType ? employmentTypeLabels[job.employmentType] : null,
            job.experience || null,
            formatSalary(job),
            job.location || null,
          ].filter(Boolean) as string[];
          const requirements = job.requirements.slice(0, 3);
          const hiddenRequirements = job.requirements.length - requirements.length;

          return (
            <li key={job.id} className="flex border-b border-r border-border">
              <button
                type="button"
                aria-label={`Открыть вакансию ${job.title}`}
                onClick={() => onOpenJob(job.id)}
                className="group flex w-full flex-col p-6 text-left transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="line-clamp-2 min-h-[3rem] text-base font-semibold leading-6 text-foreground">
                    {job.title}
                  </span>
                  <JobStatusBadge status={job.status} />
                </span>
                <span className="mt-1.5 block truncate text-sm text-muted-foreground">
                  {job.department || "Без отдела"}
                </span>

                <span className="mt-5 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-foreground-secondary">
                  {job.description || "Описание не добавлено"}
                </span>

                <span className="mt-5 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-muted-foreground">
                  {meta.join(" · ")}
                </span>

                <span className="mt-4 flex min-h-6 flex-wrap gap-1.5">
                  {requirements.map((requirement) => (
                    <span
                      key={requirement}
                      className="max-w-full truncate rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-foreground-secondary"
                    >
                      {requirement}
                    </span>
                  ))}
                  {hiddenRequirements > 0 && (
                    <span className="px-1 py-0.5 text-[11px] text-muted-foreground">
                      +{hiddenRequirements}
                    </span>
                  )}
                </span>

                <span className="mt-auto flex items-baseline justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
                  <span>
                    <span className="text-lg font-semibold tabular-nums text-foreground">
                      {count}
                    </span>{" "}
                    {pluralCandidates(count)}
                  </span>
                  {createdAt && <span className="tabular-nums">{createdAt}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
