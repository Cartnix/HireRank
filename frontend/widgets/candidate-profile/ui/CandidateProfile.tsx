"use client";

import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Candidate } from "@/entities/candidate";
import { formatShortDate } from "@/entities/candidate/lib/cardData";
import type { Note } from "@/entities/note";
import { NoteComposer } from "@/features/add-candidate-note";

const headingClass = "m-0 mb-4 text-sm font-semibold text-foreground";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-border py-6 first:pt-0 last:border-b-0 last:pb-0">
      <h3 className={headingClass}>{title}</h3>
      {children}
    </section>
  );
}

export function CandidateProfile({
  candidate,
  notes,
  noteDraft,
  setNoteDraft,
  addNote,
}: {
  candidate: Candidate;
  notes: Note[];
  noteDraft: string;
  setNoteDraft: (v: string) => void;
  addNote: () => void;
}) {
  const q = candidate.questionnaire;
  const experience = String((q as unknown as Record<string, unknown>).experience ?? "").trim();
  const contacts = [
    { icon: Mail, value: candidate.email },
    { icon: Phone, value: candidate.phone },
    { icon: MapPin, value: candidate.location },
  ].filter((item) => item.value);
  const basics = [
    ["Дата рождения", q.birth_date],
    ["Место рождения", q.birth_place],
    ["Национальность", q.nationality],
    ["Гражданство", q.citizenship],
    ["Языки", q.languages],
    ["Уровень образования", q.education_level],
  ] as const;

  return (
    <div>
      <Section title="Контакты">
        {contacts.length ? (
          <ul className="m-0 list-none space-y-2.5 p-0 text-sm text-foreground-secondary">
            {contacts.map(({ icon: Icon, value }) => (
              <li key={value} className="flex items-center gap-3">
                <Icon size={15} strokeWidth={1.5} className="shrink-0 text-muted-foreground" />
                <span className="min-w-0 break-words">{value}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Контакты не указаны.</p>
        )}
      </Section>

      {(candidate.skills ?? []).length > 0 && (
        <Section title="Навыки">
          <div className="flex flex-wrap gap-1.5">
            {(candidate.skills ?? []).map((skill) => (
              <span
                key={skill}
                className="rounded-sm border border-border px-1.5 py-0.5 text-xs text-foreground-secondary"
              >
                {skill}
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section title="Основные данные">
        <dl className="m-0 divide-y divide-border border-y border-border text-sm">
          {basics.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="m-0 min-w-0 text-right text-foreground-secondary">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Образование">
        {q.education.length === 0 ? (
          <p className="m-0 text-sm text-muted-foreground">Данных об образовании пока нет.</p>
        ) : (
          <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
            {q.education.map((entry, index) => (
              <li key={`${entry.institution}-${index}`} className="py-3">
                <div className="text-sm font-medium text-foreground">{entry.institution}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {[`${entry.year_from}–${entry.year_to}`, entry.specialty].filter(Boolean).join(" · ")}
                </div>
                {entry.diploma && (
                  <div className="mt-1 text-xs text-foreground-secondary">{entry.diploma}</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Опыт">
        <p className="m-0 whitespace-pre-wrap text-sm leading-6 text-foreground-secondary">
          {experience || "Не указан."}
        </p>
      </Section>

      <Section title="Заметки рекрутера">
        {notes.length === 0 ? (
          <p className="m-0 mb-4 text-sm text-muted-foreground">Заметок пока нет.</p>
        ) : (
          <ul className="m-0 mb-4 list-none divide-y divide-border border-y border-border p-0">
            {notes.map((note) => (
              <li key={note.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-foreground">{note.author}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatShortDate(note.date) ?? note.date}
                  </span>
                </div>
                <p className="mb-0 mt-1 text-sm text-foreground-secondary">{note.text}</p>
              </li>
            ))}
          </ul>
        )}
        <NoteComposer value={noteDraft} onChange={setNoteDraft} onSubmit={addNote} />
        <p className="mb-0 mt-2 text-xs text-muted-foreground">
          Заметки хранятся только в этом сеансе и на сервер не сохраняются.
        </p>
      </Section>
    </div>
  );
}
