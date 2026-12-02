import {
  LayoutDashboard,
  BrainCircuit,
  Briefcase,
  Users,
  CalendarDays,
  Headset,
  Settings as SettingsIcon,
  Bot
} from "lucide-react";

export type View =
  | "dashboard"
  | "jobs"
  | "candidates"
  | "calendar"
  | "agent"
  | "copilot"
  | "settings"
  | "support";

export const navItems: {
  id: View;
  label: string;
  icon: React.ElementType;
  href: string;
  inDevelopment?: boolean;
  /** Section is a placeholder page: shown with the "in development" stub. */
  underConstruction?: boolean;
}[] = [
  {
    id: "dashboard",
    label: "Главная",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  { id: "jobs", label: "Вакансии", icon: Briefcase, href: "/dashboard/jobs" },
  {
    id: "candidates",
    label: "Кандидаты",
    icon: Users,
    href: "/dashboard/candidates",
  },
  {
    id: "calendar",
    label: "Календарь",
    icon: CalendarDays,
    href: "/dashboard/calendar",
    underConstruction: true,
  },
  {
    id: "agent",
    label: "Агент",
    icon: Bot,
    href: "/dashboard/agent",
    underConstruction: true,
  },
  {
    id: "copilot",
    label: "Инструкции",
    icon: BrainCircuit,
    href: "/dashboard/copilot",
  },
];

export const secondaryNavItems: {
  id: View;
  label: string;
  icon: React.ElementType;
  href: string;
  inDevelopment?: boolean;
  underConstruction?: boolean;
}[] = [
  {
    id: "settings",
    label: "Настройки",
    icon: SettingsIcon,
    href: "/dashboard/settings",
    inDevelopment: true,
  },
  {
    id: "support",
    label: "Поддержка",
    icon: Headset,
    href: "/dashboard/support",
    inDevelopment: true,
  },
];

/** True for sections that currently render the "in development" stub. */
export const isUnderConstruction = (id: View) =>
  [...navItems, ...secondaryNavItems].some((item) => item.id === id && item.underConstruction);
