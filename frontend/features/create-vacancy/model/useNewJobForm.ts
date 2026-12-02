import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { jobFormSchema, type JobFormValues } from "./JobSchema";
import {
  createVacancy,
  type CreateVacancyPayload,
  type Job,
} from "@/entities/job";
import { jobFormDefaults } from "./defaultValues";
import { mapFormToJob } from "./mapFormToJob";

/** Shared form state for creating and editing a vacancy. */
export function useJobForm(
  defaultValues: JobFormValues,
  save: (payload: CreateVacancyPayload) => Promise<void>,
  fallbackError = "Не удалось сохранить вакансию",
) {
  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues,
    mode: "onBlur",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save(mapFormToJob(values));
    } catch (error) {
      console.error(error);
      form.setError("root", {
        message: error instanceof Error ? error.message : fallbackError,
      });
    }
  });

  return { ...form, onSubmit, isSubmitting: form.formState.isSubmitting };
}

export function useNewJobForm(
  onCreate?: (job: Job) => void,
  createJob: (payload: CreateVacancyPayload) => Promise<Job> = createVacancy,
) {
  return useJobForm(
    jobFormDefaults,
    async (payload) => {
      onCreate?.(await createJob(payload));
    },
    "Не удалось создать вакансию",
  );
}
