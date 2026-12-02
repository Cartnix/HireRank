import {
  BUCKET_LABELS,
  type CandidateBucket,
} from "@/entities/candidate/lib/cardData";
import { initials } from "@/shared/lib/initials";

export type CandidateCardData = {
  id: string;
  name: string;
  bucket: CandidateBucket;
  /** Target role / assigned vacancy, already cleaned of technical ids. */
  role: string;
  summary: string;
  meta: string[];
  skills: string[];
  /** 0-100, null when the candidate has not been scored. */
  match: number | null;
  date: string | null;
};

const bucketDot: Record<CandidateBucket, string> = {
  new: "bg-warning",
  active: "bg-success",
  reserve: "bg-muted-foreground/50",
};

const MAX_SKILLS = 3;

export function InitialsMark({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      className="flex shrink-0 items-center justify-center rounded-sm border border-border font-medium text-foreground-secondary"
    >
      {initials(name) || "?"}
    </span>
  );
}

export function BucketStatus({ bucket }: { bucket: CandidateBucket }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${bucketDot[bucket]}`} />
      {BUCKET_LABELS[bucket]}
    </span>
  );
}

export function CandidateCardGrid({
  items,
  selectedId,
  onOpen,
}: {
  items: CandidateCardData[];
  selectedId?: string | null;
  onOpen: (id: string) => void;
}) {
  if (!items.length) {
    return (
      <section aria-label="Список кандидатов">
        <p className="border-t border-border py-12 text-sm text-muted-foreground">
          Кандидатов пока нет или они не подходят под фильтры.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Список кандидатов">
      <ul className="m-0 grid list-none border-l border-t border-border p-0 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => {
          const visibleSkills = item.skills.slice(0, MAX_SKILLS);
          const hiddenSkills = item.skills.length - visibleSkills.length;
          return (
            <li key={item.id} className="flex border-b border-r border-border">
              <button
                type="button"
                aria-label={`Открыть карточку кандидата ${item.name}`}
                aria-current={selectedId === item.id ? "true" : undefined}
                onClick={() => onOpen(item.id)}
                className={`group flex w-full flex-col p-6 text-left transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                  selectedId === item.id ? "bg-accent/50" : ""
                }`}
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="flex min-w-0 items-center gap-3">
                    <InitialsMark name={item.name} />
                    <span className="line-clamp-2 min-w-0 text-base font-semibold leading-6 text-foreground">
                      {item.name}
                    </span>
                  </span>
                  <span className="pt-1">
                    <BucketStatus bucket={item.bucket} />
                  </span>
                </span>
                <span className="mt-1.5 block truncate text-sm text-muted-foreground">
                  {item.role || "Без назначения"}
                </span>

                <span className="mt-5 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-foreground-secondary">
                  {item.summary || "Опыт не указан"}
                </span>

                <span className="mt-5 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-muted-foreground">
                  {item.meta.join(" · ")}
                </span>

                <span className="mt-4 flex min-h-6 flex-wrap gap-1.5">
                  {visibleSkills.map((skill) => (
                    <span
                      key={skill}
                      className="max-w-full truncate rounded-sm border border-border px-1.5 py-0.5 text-[11px] text-foreground-secondary"
                    >
                      {skill}
                    </span>
                  ))}
                  {hiddenSkills > 0 && (
                    <span className="px-1 py-0.5 text-[11px] text-muted-foreground">
                      +{hiddenSkills}
                    </span>
                  )}
                </span>

                <span className="mt-auto flex items-baseline justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
                  {item.match !== null ? (
                    <span>
                      <span className="text-lg font-semibold tabular-nums text-foreground">
                        {item.match}%
                      </span>{" "}
                      совпадение
                    </span>
                  ) : (
                    <span>Нет AI-оценки</span>
                  )}
                  {item.date && <span className="tabular-nums">{item.date}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
