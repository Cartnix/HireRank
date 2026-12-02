"use client";
import { useState } from "react";

import { useDemo } from "@/features/demo/DemoProvider";
import { demoCan } from "@/features/demo/access";
import { label } from "@/features/hr-copilot/ui/constants";
import type { Role } from "@/features/hr-copilot/model/types";
import { Avatar } from "@/shared/ui/Avatar";
import { navItems, secondaryNavItems } from "@/shared/utils/navigation";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/features/auth/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/shared/api/auth-store";
import { ThemeToggle } from "@/shared/ui/components/ThemeToogle";

const linkBase =
  "relative flex items-center gap-3.5 px-6 py-3 text-[15px] transition-colors before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5";
const linkActive = "font-medium text-foreground before:bg-brand-primary";
const linkIdle =
  "text-muted-foreground before:bg-transparent hover:text-foreground";

function Switch({
  checked,
  disabled,
  label: ariaLabel,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        className="peer sr-only"
        aria-label={ariaLabel}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="h-5 w-9 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-40 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-background after:transition-transform peer-checked:after:translate-x-4" />
    </span>
  );
}

export function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const demo = useDemo();
  const pathname = usePathname();
  const { signOut } = useAuth();
  const router = useRouter();
  const user = useCurrentUser();

  const handleSignOut = async () => {
    const error = await signOut();
    if (!error) {
      router.push("/auth");
    }
  };

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  const itemLabel = (id: string, fallback: string) => {
    if (!demo.enabled) return fallback;
    if (id === "candidates" && demo.role === "recruiter") return "Приём резюме";
    if (id === "candidates" && demo.role === "candidate") return "Моя анкета";
    return fallback;
  };

  const mainItems = navItems.filter(
    (item) => demoCan(demo.role, item.id) && (demo.enabled || item.id !== "agent"),
  );
  const otherItems = secondaryNavItems.filter(
    (item) => demo.enabled && demoCan(demo.role, item.id),
  );
  const showDevTools = demo.canDevelop || demo.canAdminister;
  const showAudit = ["administrator", "superuser"].includes(demo.role);
  const userName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");

  const toolLink = (href: string, text: string) => (
    <Link
      className={`block px-6 py-2 text-sm transition-colors ${
        pathname === href
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground"
      }`}
      href={href}
    >
      {text}
    </Link>
  );

  return (
    <aside className="relative flex h-auto w-full shrink-0 flex-col border-b border-sidebar-border bg-sidebar py-3 text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r lg:py-7">
      <div className="flex items-center justify-between px-6 lg:block">
        <Link href="/dashboard" className="text-xl font-semibold tracking-tight">
          HireRank
        </Link>
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="dashboard-sidebar-navigation"
          className="text-sm text-muted-foreground lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? "Закрыть" : "Меню"}
        </button>
      </div>

      <nav
        id="dashboard-sidebar-navigation"
        aria-label="Основная навигация"
        className={`${mobileOpen ? "flex" : "hidden"} mt-4 flex-1 flex-col lg:mt-10 lg:flex lg:min-h-0 lg:overflow-y-auto`}
      >
        <div className="flex flex-col">
          {mainItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`${linkBase} ${active ? linkActive : linkIdle}`}
              >
                <Icon size={19} strokeWidth={active ? 2.25 : 1.75} />
                {itemLabel(item.id, item.label)}
                {item.underConstruction && (
                  <span className="ml-auto text-[11px] font-normal text-muted-foreground">
                    в разработке
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div className="mt-auto flex flex-col pt-6">
        {showDevTools && (
          <details className="group border-t border-sidebar-border pt-2">
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-2.5 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground [&::-webkit-details-marker]:hidden">
              {demo.canDevelop ? "Режим разработчика" : "Администрирование"}
              <ChevronDown
                size={14}
                className="transition-transform group-open:rotate-180"
              />
            </summary>

            <div className="space-y-4 px-6 pb-3 pt-2">
              {demo.canDevelop && (
                <>
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-xs font-medium">Тестовый режим</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">
                        {demo.enabled ? "Тестовая база данных" : "Рабочая база данных"}
                      </span>
                    </span>
                    <Switch
                      label="Тестовый режим"
                      checked={demo.enabled}
                      disabled={!demo.devAvailable}
                      onChange={(value) => {
                        demo.setEnabled(value);
                        router.push("/dashboard");
                      }}
                    />
                  </label>

                  <label className="block text-xs font-medium">
                    Просмотр от роли
                    <select
                      aria-label="Просмотр от роли"
                      className="mt-1.5 w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs outline-none transition-colors focus:border-ring"
                      value={demo.role}
                      onChange={(event) => {
                        demo.setRole(event.target.value as Role);
                        router.push("/dashboard");
                      }}
                    >
                      {Object.entries(label).map(([role, name]) => (
                        <option key={role} value={role}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {demo.canAdminister && (
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-xs font-medium">Режим администрирования</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      Разрешить действия с данными
                    </span>
                  </span>
                  <Switch
                    label="Режим администрирования"
                    checked={demo.administration}
                    onChange={demo.setAdministration}
                  />
                </label>
              )}

              {demo.message && (
                <p role="alert" className="m-0 text-xs text-destructive">
                  {demo.message}
                </p>
              )}
            </div>

            {(demo.canDevelop || demo.canAdminister || showAudit) && (
              <div className="border-t border-sidebar-border py-2">
                {demo.canDevelop && toolLink("/dashboard/developer", "Настройки разработчика")}
                {demo.canAdminister && toolLink("/dashboard/users", "Пользователи")}
                {showAudit && toolLink("/dashboard/audit", "Журнал действий")}
              </div>
            )}
          </details>
        )}
        {otherItems.length > 0 && (
          <div className="flex flex-col border-t border-sidebar-border pt-3">
            {otherItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`${linkBase} ${active ? linkActive : linkIdle}`}
                >
                  <Icon size={19} strokeWidth={active ? 2.25 : 1.75} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        </div>
      </nav>

      <div
        className={`${mobileOpen ? "block" : "hidden"} shrink-0 border-t border-sidebar-border px-3 pt-3 lg:block lg:pb-1`}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-left outline-none transition-colors hover:bg-accent focus-visible:bg-accent">
              <Avatar name={userName || "HR"} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-medium">
                  {userName || "HR профиль"}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {label[demo.role] ?? "Пользователь"}
                  {demo.enabled ? " · тестовый режим" : ""}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="p-0 focus:bg-transparent"
            >
              <ThemeToggle />
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleSignOut}
              className="cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut size={16} className="mr-2" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
