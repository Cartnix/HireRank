import type { CreateVacancyPayload, Job } from "@/entities/job";
import type { JobFormValues } from "./JobSchema";

export function mapFormToJob(values: JobFormValues): CreateVacancyPayload {
  return {
    title: values.title.trim(),
    department: values.department.trim(),
    description: values.description.trim(),
    requirements: values.requirements,
    status: values.status,
    location: values.location || undefined,
    employmentType: values.employmentType || undefined,
    salaryMin: values.salaryMin ?? null,
    salaryMax: values.salaryMax ?? null,
    recruiter: values.recruiter?.trim() || undefined,
    experience: values.experience?.trim() || undefined,
  };
}

/** Pre-fills the vacancy form from an existing vacancy (edit mode). */
export function jobToFormValues(job: Job): JobFormValues {
  const status =
    job.status === "open" || job.status === "Открыта"
      ? "open"
      : job.status === "closed" || job.status === "Закрыта"
        ? "closed"
        : "draft";
  return {
    title: job.title,
    status,
    department: job.department ?? "",
    description: job.description ?? "",
    requirements: [...job.requirements],
    location: job.location ?? "",
    employmentType: job.employmentType ?? "",
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    recruiter: job.recruiter ?? "",
    experience: job.experience ?? "",
  };
}
