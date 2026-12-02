"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { BucketStatus, InitialsMark } from "./CandidateCardGrid";
import type { CandidateBucket } from "@/entities/candidate/lib/cardData";

export type DrawerTab = { key: string; label: string };

/** Right-hand drawer (~560px) used for the full candidate card. */
export function CandidateDrawer({
  name,
  role,
  bucket,
  tabs,
  activeTab,
  onTabChange,
  onClose,
  children,
}: {
  name: string;
  role: string;
  bucket: CandidateBucket;
  tabs: DrawerTab[];
  activeTab: string;
  onTabChange: (key: string) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/40 animate-in fade-in duration-200"
        onMouseDown={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute right-0 top-0 flex h-dvh w-full max-w-[560px] flex-col border-l border-border bg-background animate-in slide-in-from-right duration-200"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="flex min-w-0 items-center gap-4">
            <InitialsMark name={name} size={44} />
            <div className="min-w-0">
              <h2 id={titleId} className="m-0! truncate text-lg font-semibold tracking-tight">
                {name}
              </h2>
              <p className="mb-0 mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                <span className="truncate">{role || "Без назначения"}</span>
                <BucketStatus bucket={bucket} />
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Закрыть карточку"
            title="Закрыть"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X size={18} />
          </button>
        </header>

        <nav
          aria-label="Разделы карточки кандидата"
          className="flex shrink-0 gap-6 overflow-x-auto border-b border-border px-6"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={activeTab === tab.key}
              onClick={() => onTabChange(tab.key)}
              className={`shrink-0 border-b-2 py-3 text-sm transition-colors ${
                activeTab === tab.key
                  ? "border-brand-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
      </aside>
    </div>
  );
}
