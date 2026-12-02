import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Plus, X } from "lucide-react";
import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  JOB_EDIT_STATUSES,
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  LOCATIONS,
  type JobFormValues,
} from "../model/JobSchema";
import { useState } from "react";

type Props = {
  mode?: "create" | "edit";
  register: UseFormRegister<JobFormValues>;
  control: Control<JobFormValues>;
  setValue: UseFormSetValue<JobFormValues>;
  errors: FieldErrors<JobFormValues>;
};

const MAX_DESCRIPTION_LENGTH = 1000;

export function NewJobFormFields({
  mode = "create",
  register,
  errors,
  control,
  setValue,
}: Props) {
  const statuses = mode === "edit" ? JOB_EDIT_STATUSES : JOB_STATUSES;
  const fieldClass =
    "h-11 w-full rounded-md border border-input bg-background px-3.5 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15";

  const labelClass =
    "mb-1.5 block text-xs font-medium text-foreground-secondary";

  const errorClass = "mt-1.5 text-xs text-danger";
  const sectionHeadClass = "mb-4 border-b border-border pb-2";
  const sectionTitleClass = "m-0! text-sm font-semibold text-foreground";

  const [text, setText] = useState<string>("");

  const currentRequirements = useWatch({
    control,
    name: "requirements",
    defaultValue: [],
  });

  const description = useWatch({
    control,
    name: "description",
    defaultValue: "",
  });

  const handleAdd = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setValue("requirements", [...currentRequirements, trimmed], {
      shouldValidate: true,
      shouldDirty: true,
    });
    setText("");
  };

  const handleDelete = (indexToDelete: number) => {
    const newArr = currentRequirements.filter(
      (_, index) => index !== indexToDelete
    );
    setValue("requirements", newArr, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="space-y-8">
      <section>
        <div className={sectionHeadClass}>
          <h3 className={sectionTitleClass}>Основное</h3>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="job-title" className={labelClass}>
              Название вакансии
            </label>
            <input
              placeholder="Например, Frontend-разработчик"
              className={fieldClass}
              id="job-title"
              {...register("title")}
            />
            {errors.title && <p className={errorClass}>{errors.title.message}</p>}
          </div>

          <div>
            <label htmlFor="job-department" className={labelClass}>
              Отдел
            </label>
            <input
              placeholder="Например, Разработка"
              className={fieldClass}
              id="job-department"
              {...register("department")}
            />
            {errors.department && (
              <p className={errorClass}>{errors.department.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="job-status" className={labelClass}>Публикация</label>
            <select id="job-status" className={`${fieldClass} cursor-pointer`} {...register("status")}>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {JOB_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="job-location" className={labelClass}>
              Локация
            </label>
            <input
              id="job-location"
              list="job-location-options"
              placeholder="Например, Астана · гибрид"
              className={fieldClass}
              {...register("location")}
            />
            <datalist id="job-location-options">
              {LOCATIONS.map((location) => (
                <option key={location} value={location} />
              ))}
            </datalist>
            {errors.location && <p className={errorClass}>{errors.location.message}</p>}
          </div>

          <div>
            <label htmlFor="job-employment" className={labelClass}>
              Занятость
            </label>
            <select
              className={`${fieldClass} cursor-pointer`}
              id="job-employment"
              {...register("employmentType")}
            >
              <option value="">Не указана</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {EMPLOYMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="job-experience" className={labelClass}>Опыт работы</label>
            <input
              placeholder="Например, от 2 лет"
              className={fieldClass}
              id="job-experience"
              {...register("experience")}
            />
          </div>
        </div>
      </section>

      <section>
        <div className={sectionHeadClass}>
          <h3 className={sectionTitleClass}>
            Описание и требования
          </h3>
        </div>
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label htmlFor="job-description" className={`${labelClass} mb-0`}>
                Описание
              </label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {description?.length ?? 0}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
            <textarea
              placeholder="Задачи, команда и особенности роли"
              className={`${fieldClass} h-auto min-h-32 resize-y py-3 leading-6`}
              maxLength={MAX_DESCRIPTION_LENGTH}
              id="job-description"
              {...register("description")}
            />
            {errors.description && (
              <p className={errorClass}>{errors.description.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="job-requirement" className={labelClass}>
              Требования
            </label>
            <div className="flex gap-2">
              <input
                id="job-requirement"
                placeholder="Добавьте требование"
                className={fieldClass}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                type="button"
                onClick={handleAdd}
                disabled={!text.trim()}
                aria-label="Добавить требование"
                title="Добавить требование"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-primary text-brand-primary-foreground transition hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={17} />
              </button>
            </div>

            {currentRequirements.length > 0 ? (
              <ul className="m-0 mt-3 list-none divide-y divide-border border-y border-border p-0">
                {currentRequirements.map((requirement, index) => (
                  <li
                    key={`${requirement}-${index}`}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <span className="min-w-0 wrap-break-word">{requirement}</span>
                    <button
                      type="button"
                      onClick={() => handleDelete(index)}
                      aria-label={`Удалить требование: ${requirement}`}
                      title="Удалить требование"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-danger"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-0 mt-2 text-xs text-muted-foreground">
                Добавьте хотя бы одно требование.
              </p>
            )}
            {errors.requirements && (
              <p className={errorClass}>
                {errors.requirements.message || "Проверьте список требований"}
              </p>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className={sectionHeadClass}>
          <h3 className={sectionTitleClass}>
            Условия и команда
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="job-salary-min" className={labelClass}>
              Зарплатная вилка, ₸
            </label>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <input
                type="number"
                min="1"
                placeholder="От"
                aria-label="Зарплата от"
                id="job-salary-min"
                className={fieldClass}
                {...register("salaryMin", {
                  setValueAs: (value) => (value === "" ? undefined : Number(value)),
                })}
              />
              <span className="text-muted-foreground">—</span>
              <input
                type="number"
                min="1"
                placeholder="До"
                aria-label="Зарплата до"
                className={fieldClass}
                {...register("salaryMax", {
                  setValueAs: (value) => (value === "" ? undefined : Number(value)),
                })}
              />
            </div>
            {(errors.salaryMin || errors.salaryMax) && (
              <p className={errorClass}>
                {errors.salaryMin?.message || errors.salaryMax?.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="job-recruiter" className={labelClass}>
              Ответственный HR
            </label>
            <input
              placeholder="Имя сотрудника"
              className={fieldClass}
              id="job-recruiter"
              {...register("recruiter")}
            />
          </div>
        </div>
      </section>
    </div>
  );
}