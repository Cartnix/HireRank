import { Search, UserPlus, Users, BriefcaseBusiness } from "lucide-react";
import { BUCKET_TABS, type BucketFilter } from "@/entities/candidate/lib/cardData";

export type ToolbarSelect = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
};

export function CandidatesStats({
  total,
  available,
  active,
}: {
  total: number;
  available: number;
  active: number;
}) {
  const cells = [
    { label: "Всего в пуле", value: total, icon: Users },
    { label: "Новые / Доступны", value: available, icon: UserPlus },
    { label: "В работе по вакансиям", value: active, icon: BriefcaseBusiness },
  ];
  return (
    <dl className="m-0 grid grid-cols-3 divide-x divide-border border border-border">
      {cells.map(({ label, value, icon: Icon }) => (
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
  );
}

export function CandidatesToolbar({
  search,
  onSearch,
  bucket,
  onBucket,
  selects,
  shown,
  total,
}: {
  search: string;
  onSearch: (value: string) => void;
  bucket: BucketFilter;
  onBucket: (value: BucketFilter) => void;
  selects: ToolbarSelect[];
  shown: number;
  total: number;
}) {
  return (
    <div
      role="search"
      aria-label="Поиск и фильтры кандидатов"
      className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center"
    >
      <label className="relative block w-full lg:max-w-xs">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Поиск по имени, email, навыку"
          aria-label="Поиск по кандидатам"
          className="block h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
        />
      </label>

      <div className="flex h-10 items-center gap-4" role="group" aria-label="Статус кандидата">
        {BUCKET_TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={bucket === value}
            onClick={() => onBucket(value)}
            className={`border-b-2 py-1 text-sm transition-colors ${
              bucket === value
                ? "border-brand-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {selects.map((select) => (
        <select
          key={select.label}
          aria-label={select.label}
          value={select.value}
          onChange={(event) => select.onChange(event.target.value)}
          className="h-10 max-w-44 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
        >
          {select.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ))}

      <div className="flex h-10 items-center text-xs tabular-nums text-muted-foreground lg:ml-auto">
        Показано {shown} из {total}
      </div>
    </div>
  );
}
