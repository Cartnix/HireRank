"use client";

import {
  createVacancy,
  type CreateVacancyPayload,
  type Job,
} from "@/entities/job";
import { jobFormDefaults } from "../model/defaultValues";
import { jobToFormValues } from "../model/mapFormToJob";
import { JobFormModal } from "./JobFormModal";

export function NewJobModal({
  onClose,
  onCreate,
  createJob = createVacancy,
}: {
  onClose: () => void;
  onCreate: (job: Job) => void;
  createJob?: (payload: CreateVacancyPayload) => Promise<Job>;
}) {
  return (
    <JobFormModal
      mode="create"
      title="Создать вакансию"
      description="Эти данные будут показаны в каталоге вакансий."
      submitLabel="Создать вакансию"
      defaultValues={jobFormDefaults}
      onClose={onClose}
      onSubmit={async (payload) => {
        onCreate(await createJob(payload));
      }}
    />
  );
}

export function EditJobModal({
  job,
  onClose,
  onSave,
}: {
  job: Job;
  onClose: () => void;
  onSave: (payload: CreateVacancyPayload) => Promise<void>;
}) {
  return (
    <JobFormModal
      mode="edit"
      title="Редактировать вакансию"
      description="Измените нужные поля и сохраните."
      submitLabel="Сохранить"
      defaultValues={jobToFormValues(job)}
      onClose={onClose}
      onSubmit={async (payload) => {
        await onSave(payload);
        onClose();
      }}
    />
  );
}
