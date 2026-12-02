function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded-sm bg-muted ${className}`} />;
}

const SKELETON_CARDS = 6;

export function CandidatesSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Загрузка кандидатов"
      className="space-y-8 pb-14"
    >
      <div>
        <Bar className="h-[26px] w-40" />
        <Bar className="mt-2 h-4 w-64 max-w-full" />
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border border-border">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-w-0 flex-col gap-5 px-4 py-5 sm:px-5">
            <div className="flex h-5 items-center justify-between gap-2">
              <Bar className="h-3 w-24" />
              <Bar className="h-4 w-4" />
            </div>
            <Bar className="h-9 w-12" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Bar className="h-10 w-full rounded-md lg:max-w-xs" />
        <div className="flex h-10 items-center gap-4">
          <Bar className="h-4 w-8" />
          <Bar className="h-4 w-14" />
          <Bar className="h-4 w-16" />
          <Bar className="h-4 w-14" />
        </div>
        <Bar className="h-10 w-36 rounded-md" />
      </div>

      <ul className="m-0 grid list-none border-l border-t border-border p-0 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: SKELETON_CARDS }, (_, i) => (
          <li key={i} className="flex border-b border-r border-border">
            <div className="flex w-full flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Bar className="h-9 w-9" />
                  <Bar className="h-4 w-32" />
                </div>
                <Bar className="h-3 w-14" />
              </div>
              <Bar className="mt-2.5 h-4 w-1/2" />
              <div className="mt-5 min-h-[2.5rem] space-y-2 pt-0.5">
                <Bar className="h-3.5 w-full" />
                <Bar className="h-3.5 w-4/5" />
              </div>
              <div className="mt-5 min-h-[2.5rem] pt-1">
                <Bar className="h-3 w-2/3" />
              </div>
              <div className="mt-4 flex min-h-6 gap-1.5">
                <Bar className="h-6 w-16" />
                <Bar className="h-6 w-20" />
                <Bar className="h-6 w-12" />
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-5">
                <Bar className="h-6 w-28" />
                <Bar className="h-3 w-20" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
