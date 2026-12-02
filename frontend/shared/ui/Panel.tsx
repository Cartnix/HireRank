import type { ReactNode } from "react";
import { cn } from "@/shared/utils/cn";

/** Flat bordered surface: hairline rule instead of shadow, no hover effects. */
export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col border border-border bg-background p-6", className)}>
      {(title || action) && (
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="m-0 text-base font-semibold text-foreground">{title}</h3>}
            {description && (
              <p className="mb-0 mt-1 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
