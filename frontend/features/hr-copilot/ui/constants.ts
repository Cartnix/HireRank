import {
  BrainCircuit,
  ClipboardList,
  FileUp,
  History,
} from "lucide-react";

import type { Action, Candidate, Role } from "../model/types";

export type Tab =
  | "copilot"
  | "intake"
  | "memory"
  | "audit";

export const label: Record<Role, string> = {
  hr: "HR",
  recruiter: "Рекрутер / отдел кадров",
  manager: "Менеджер",
  candidate: "Кандидат",
  administrator: "Администратор",
  superuser: "Суперюзер",
};

export const actionLabel: Record<Action, string> = {
  interview: "На интервью",
  review: "Доп. рассмотрение",
  rejected: "Отклонить",
};

export const statusLabel: Record<Candidate["status"], string> = {
  new: "Новый · не обработан",
  assigned: "Назначен",
  review: "Доп. рассмотрение",
  interview: "Интервью",
  rejected: "Отклонён",
};

export const card = "border border-border bg-background p-6";
export const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15";
export const primary =
  "rounded-md bg-brand-primary px-4 py-2.5 text-sm font-medium text-brand-primary-foreground transition-colors hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-50";
export const secondary =
  "rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

export const date = (value: string) => new Date(value).toLocaleString("ru-RU");
export const uid = () => crypto.randomUUID();
export const time = () => new Date().toISOString();

export const tabs: { id: Tab; title: string; icon: typeof BrainCircuit }[] = [
  { id: "copilot", title: "HR Copilot", icon: BrainCircuit },
  { id: "intake", title: "Приём резюме", icon: FileUp },
  { id: "memory", title: "Память", icon: ClipboardList },
  { id: "audit", title: "Аудит", icon: History },
];

export const allowedTabs: Record<Role, Tab[]> = {
  hr: [
    "copilot",
    "intake",
    "memory",
  ],
  recruiter: ["intake"],
  manager: [],
  candidate: ["intake"],
  administrator: ["audit"],
  superuser: ["copilot", "intake", "memory", "audit"],
};
