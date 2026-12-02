"use client";
import { useDemo } from "@/features/demo/DemoProvider";
import { DemoJobs } from "@/features/demo/DemoSections";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createVacancy,
  deleteVacancy,
  updateVacancy,
  type Job,
} from "@/entities/job";
import { JobsView } from "@/views/jobs";
import { JobsSkeleton } from "@/widgets/job-table";
import { JobOverviewSkeleton } from "@/widgets/job-overview/ui/JobOverviewSkeleton";
import { NewJobModal } from "@/features/create-vacancy";
import { useAtsData } from "@/shared/api/useAtsData";
import { assignCandidate } from "@/shared/api/ats";

function LiveJobsPageClient({
  initialSelectedJobId = null,
}: {
  initialSelectedJobId?: string | null;
}) {
  const router = useRouter();
  const { jobs, candidates, can, loading, error, reload } = useAtsData(
    null,
    initialSelectedJobId,
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [actionError, setActionError] = useState("");
  const selectedJob = jobs.find((j) => j.id === initialSelectedJobId) ?? null;
  const runUpdate = async (
    id: string,
    payload: Parameters<typeof updateVacancy>[1],
  ) => {
    if (!can("vacancy.update")) return;
    setActionError("");
    try {
      await updateVacancy(id, payload);
      reload();
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Не удалось изменить вакансию",
      );
    }
  };
  if (loading)
    return initialSelectedJobId ? <JobOverviewSkeleton /> : <JobsSkeleton />;
  if (error)
    return (
      <div role="alert">
        {error}
        <button onClick={reload} className="ml-3 text-brand-primary">
          Повторить
        </button>
      </div>
    );
  return (
    <>
      {actionError && (
        <p role="alert" className="text-danger">
          {actionError}
        </p>
      )}
      <JobsView
        jobs={jobs}
        candidates={candidates}
        selectedJob={selectedJob}
        onOpenJob={(id) => router.push(`/dashboard/jobs/${id}`)}
        onBack={() => router.push("/dashboard/jobs")}
        onCreateJob={() => setIsCreateModalOpen(true)}
        canCreate={can("vacancy.create")}
        canUpdate={can("vacancy.update")}
        canDelete={can("vacancy.delete")}
        onUpdateJob={runUpdate}
        onOpenCandidate={(id) => router.push(`/dashboard/candidates/${id}`)}
        onAssignCandidate={
          can("application.assign")
            ? async (jobId, candidateId) => {
                await assignCandidate(candidateId, jobId);
                reload();
              }
            : undefined
        }
        onDeleteJob={async (id) => {
          if (!can("vacancy.delete")) return;
          await deleteVacancy(id);
          reload();
        }}
      />
      {isCreateModalOpen && can("vacancy.create") && (
        <NewJobModal
          onClose={() => setIsCreateModalOpen(false)}
          createJob={createVacancy}
          onCreate={(job: Job) => {
            setIsCreateModalOpen(false);
            reload();
            router.push(`/dashboard/jobs/${job.id}`);
          }}
        />
      )}
    </>
  );
}

export function JobsPageClient(props: {
  initialSelectedJobId?: string | null;
}) {
  const demo = useDemo();
  return demo.enabled ? (
    <DemoJobs key={demo.role} initialId={props.initialSelectedJobId} />
  ) : (
    <LiveJobsPageClient {...props} />
  );
}
