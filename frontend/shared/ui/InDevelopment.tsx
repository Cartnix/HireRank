import { SectionTitle } from "@/shared/ui/SectionTitle";

const PHRASE_COUNT = 12;

function Tape({ className }: { className: string }) {
  // Two identical halves so the -50% translate loops seamlessly.
  return (
    <div
      aria-hidden="true"
      className={`absolute left-1/2 top-1/2 w-[170%] -translate-x-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap py-3 ${className}`}
    >
      <div className="flex w-max animate-tape">
        {[0, 1].map((half) => (
          <span key={half} className="flex shrink-0">
            {Array.from({ length: PHRASE_COUNT }, (_, i) => (
              <span
                key={i}
                className="px-6 text-sm font-semibold uppercase tracking-[0.3em]"
              >
                В разработке
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Placeholder for sections that are not built yet: a page title, a short
 * description and a pair of "caution tape" bands crossing the empty area.
 */
export function InDevelopment({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-8 pb-14">
      <SectionTitle title={title} subtitle="Раздел в разработке" variant="plain" />

      <section
        aria-label={`${title}: раздел в разработке`}
        className="relative min-h-[440px] overflow-hidden border border-border"
      >
        <div className="relative z-0 max-w-md p-6 sm:p-8">
          <h2 className="m-0 text-base font-semibold text-foreground">Скоро здесь</h2>
          <p className="mb-0 mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        </div>

        <Tape className="-rotate-[8deg] bg-brand-primary text-brand-primary-foreground" />
        <Tape className="rotate-[8deg] bg-foreground text-background" />
      </section>
    </div>
  );
}
