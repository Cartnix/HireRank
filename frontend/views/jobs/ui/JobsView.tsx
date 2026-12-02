"use client";

import { useState } from "react";
import { BriefcaseBusiness, CircleCheck, Plus, Search, Users } from "lucide-react";
import { Job } from "@/entities/job";
import { Candidate } from "@/entities/candidate";
import { MainButton } from "@/shared/ui/buttons/MainButton";
import { JobOverview } from "@/widgets/job-overview/ui/JobOverview";
import { JobsTable } from "@/widgets/job-table/ui/JobsTable";
import { SectionTitle } from "@/shared/ui/SectionTitle";

export const JobsView = ({
  jobs,
  candidates,
  selectedJob,
  onOpenJob,
  onBack,
  onCreateJob,
  onOpenCandidate,
  onDeleteJob,
  onAssignCandidate,
  canCreate = false, canUpdate = false, canDelete = false, onUpdateJob,
}: {
  canCreate?: boolean; canUpdate?: boolean; canDelete?: boolean;
  onUpdateJob?: (id: string, payload: import("@/shared/api/ats").VacancyUpdate) => Promise<void>;
  jobs: Job[];
  candidates: Candidate[];
  selectedJob: Job | null;
  onOpenJob: (id: string) => void;
  onBack: () => void;
  onCreateJob: () => void;
  onOpenCandidate: (id: string) => void;
  onDeleteJob?: (id: string) => Promise<void>;
  onAssignCandidate?: (jobId: string, candidateId: string) => Promise<void>;
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "closed">(
    "all",
  );

  const openJobs = jobs.filter(
    (job) => job.status === "open" || job.status === "Открыта",
  ).length;
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = `${job.title} ${job.department}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const isOpen = job.status === "open" || job.status === "Открыта";
    return (
      matchesSearch &&
      (statusFilter === "all" || (statusFilter === "open" ? isOpen : !isOpen))
    );
  });

  if (selectedJob) {
    return (
      <div className="space-y-8 pb-14">
        <JobOverview
          canUpdate={canUpdate}
          canDelete={canDelete}
          onUpdateJob={onUpdateJob}
          job={selectedJob}
          candidates={candidates.filter(
            (candidate) => candidate.assigned_vacancy_id === selectedJob.id,
          )}
          pool={candidates}
          jobById={Object.fromEntries(jobs.map((job) => [job.id, job]))}
          onAssignCandidate={
            onAssignCandidate
              ? (candidateId) => onAssignCandidate(selectedJob.id, candidateId)
              : undefined
          }
          onBack={onBack}
          onOpenCandidate={onOpenCandidate}
          onDeleteJob={onDeleteJob}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-14">
      <SectionTitle
        title="Вакансии"
        subtitle="Позиции и кандидаты по каждой из них."
        variant="plain"
        action={
          canCreate ? (
            <MainButton
              onClick={onCreateJob}
              title="Создать вакансию"
              className="h-10 gap-2 rounded-md px-4"
            >
              <Plus size={15} />
            </MainButton>
          ) : undefined
        }
      />

      <dl className="m-0 grid grid-cols-3 divide-x divide-border border border-border">
        {[
          { label: "Всего вакансий", value: jobs.length, icon: BriefcaseBusiness },
          { label: "Активных", value: openJobs, icon: CircleCheck },
          { label: "Кандидатов", value: candidates.length, icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col gap-5 px-4 py-5 sm:px-5">
            <dt className="flex h-5 items-center justify-between gap-2 text-xs leading-5 text-muted-foreground">
              <span className="truncate">{label}</span>
              <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            </dt>
            <dd className="m-0 text-3xl font-semibold leading-9 tabular-nums text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div
        role="search"
        aria-label="Поиск и фильтры вакансий"
        className="flex flex-col gap-3 lg:flex-row lg:items-center mt-7"
      >
        <label className="relative block w-full lg:max-w-sm">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по вакансии или отделу"
            aria-label="Поиск по вакансиям"
            className="block h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
          />
        </label>

        <div className="flex h-10 items-center gap-4" role="group" aria-label="Статус вакансии">
          {(
            [
              ["all", "Все"],
              ["open", "Активные"],
              ["closed", "Закрытые"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className={`border-b-2 py-1 text-sm transition-colors ${
                statusFilter === value
                  ? "border-brand-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex h-10 items-center text-xs text-muted-foreground tabular-nums lg:ml-auto">
          Показано {filteredJobs.length} из {jobs.length}
        </div>
      </div>

      <JobsTable
        jobs={filteredJobs}
        candidates={candidates}
        onOpenJob={onOpenJob}
      />
    </div>
  );
};
