"use client";

import { LoaderCircle, X } from "lucide-react";
import type { CreateVacancyPayload } from "@/entities/job";
import { GhostButton } from "@/shared/ui/buttons/GhostButton";
import { MainButton } from "@/shared/ui/buttons/MainButton";
import type { JobFormValues } from "../model/JobSchema";
import { useJobForm } from "../model/useNewJobForm";
import { NewJobFormFields } from "./NewJobFormFields";

export function JobFormModal({
  mode,
  title,
  description,
  submitLabel,
  defaultValues,
  onClose,
  onSubmit: save,
}: {
  mode: "create" | "edit";
  title: string;
  description: string;
  submitLabel: string;
  defaultValues: JobFormValues;
  onClose: () => void;
  onSubmit: (payload: CreateVacancyPayload) => Promise<void>;
}) {
  const {
    register,
    control,
    setValue,
    formState: { errors, isSubmitting },
    onSubmit,
  } = useJobForm(defaultValues, save);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-border bg-background sm:max-h-[calc(100dvh-3rem)]">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2 id="job-form-title" className="m-0! text-xl font-semibold tracking-tight">
              {title}
            </h2>
            <p className="mb-0 mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть форму"
            title="Закрыть"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            {errors.root?.message && (
              <p
                role="alert"
                className="mb-5 border-l-2 border-danger py-1 pl-3 text-sm text-danger"
              >
                {errors.root.message}
              </p>
            )}
            <NewJobFormFields
              mode={mode}
              register={register}
              errors={errors}
              control={control}
              setValue={setValue}
            />
          </div>

          <footer className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-5 py-4 sm:px-7">
            <GhostButton type="button" onClick={onClose}>
              Отмена
            </GhostButton>
            <MainButton
              title={isSubmitting ? "Сохраняем..." : submitLabel}
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-w-40 items-center justify-center gap-2 rounded-md"
            >
              {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
            </MainButton>
          </footer>
        </form>
      </div>
    </div>
  );
}
