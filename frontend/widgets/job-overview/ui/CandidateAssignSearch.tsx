"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { getCandidateFullName, type Candidate } from "@/entities/candidate";
import { cleanVacancyTitle } from "@/entities/candidate/lib/cardData";
import type { Job } from "@/entities/job";
import { InitialsMark } from "@/widgets/candidate-grid";

const MAX_RESULTS = 8;

/** Type-ahead over the existing candidate pool; picking a person assigns them to the vacancy. */
export function CandidateAssignSearch({
  job,
  pool,
  jobById,
  onAssign,
}: {
  job: Job;
  pool: Candidate[];
  jobById: Record<string, Job>;
  onAssign: (candidateId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  const needle = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!needle) return [];
    return pool
      .filter((candidate) => candidate.assigned_vacancy_id !== job.id)
      .filter((candidate) =>
        `${getCandidateFullName(candidate)} ${candidate.email}`.toLowerCase().includes(needle),
      )
      .slice(0, MAX_RESULTS);
  }, [pool, job.id, needle]);

  async function choose(candidate: Candidate) {
    if (busy) return;
    const name = getCandidateFullName(candidate) || candidate.email;
    const currentTitle = cleanVacancyTitle(jobById[candidate.assigned_vacancy_id ?? ""]?.title);
    if (
      currentTitle &&
      !confirm(`${name} уже назначен(а) на вакансию «${currentTitle}». Перевести на эту вакансию?`)
    ) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await onAssign(candidate.id);
      setMessage({ text: `${name} добавлен(а) на вакансию`, error: false });
      setQuery("");
      setOpen(false);
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Не удалось добавить кандидата",
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  const showList = open && needle.length > 0;

  return (
    <div ref={rootRef} className="relative w-full sm:w-80">
      <label className="relative block">
        <span className="sr-only">Добавить кандидата из пула по ФИО</span>
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          value={query}
          disabled={busy}
          placeholder="Добавить кандидата: начните вводить ФИО"
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
            setMessage(null);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            else if (event.key === "ArrowDown" && results.length) {
              event.preventDefault();
              setOpen(true);
              setActive((index) => (index + 1) % results.length);
            } else if (event.key === "ArrowUp" && results.length) {
              event.preventDefault();
              setActive((index) => (index - 1 + results.length) % results.length);
            } else if (event.key === "Enter" && showList && results[active]) {
              event.preventDefault();
              void choose(results[active]);
            }
          }}
          className="block h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 disabled:opacity-60"
        />
      </label>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Кандидаты из пула"
          className="absolute left-0 right-0 top-full z-20 mt-1 m-0 max-h-80 list-none overflow-y-auto border border-border bg-background p-0"
        >
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              В пуле нет подходящих кандидатов.
            </li>
          ) : (
            results.map((candidate, index) => {
              const name = getCandidateFullName(candidate) || candidate.email;
              const currentTitle = cleanVacancyTitle(
                jobById[candidate.assigned_vacancy_id ?? ""]?.title,
              );
              return (
                <li
                  key={candidate.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    void choose(candidate);
                  }}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 ${
                    index === active ? "bg-accent" : ""
                  }`}
                >
                  <InitialsMark name={name} size={32} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">{name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {currentTitle ? `Сейчас: ${currentTitle}` : "Без назначения"}
                    </span>
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}

      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`mb-0 mt-2 text-xs ${message.error ? "text-danger" : "text-muted-foreground"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
