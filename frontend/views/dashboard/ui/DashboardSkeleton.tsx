function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded-sm bg-muted ${className}`} />;
}

function PanelSkeleton({ className = "", rows = 0 }: { className?: string; rows?: number }) {
  return (
    <section className={`border border-border p-6 ${className}`}>
      <Bar className="h-5 w-44" />
      <Bar className="mt-2 h-4 w-60 max-w-full" />
      {rows > 0 && (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-4">
                <Bar className="h-10 w-10" />
                <div className="space-y-2">
                  <Bar className="h-3.5 w-36" />
                  <Bar className="h-3 w-24" />
                </div>
              </div>
              <Bar className="h-6 w-20" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Загрузка аналитики"
      className="space-y-8 pb-14"
    >
      <div>
        <Bar className="h-[26px] w-32" />
        <Bar className="mt-2 h-4 w-60 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-background p-5 sm:p-6">
            <div className="flex h-5 items-center justify-between gap-2">
              <Bar className="h-3 w-28" />
              <Bar className="h-4 w-4" />
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <Bar className="h-9 w-16" />
              <Bar className="h-3 w-8" />
            </div>
            <Bar className="mt-6 h-14 w-full" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-stretch gap-8 xl:grid-cols-12">
        <div className="flex flex-col gap-8 xl:col-span-7">
          <PanelSkeleton className="min-h-[340px]" />
          <PanelSkeleton className="min-h-[340px]" />
        </div>
        <PanelSkeleton className="xl:col-span-5" rows={5} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <PanelSkeleton className="min-h-[360px]" rows={3} />
        <PanelSkeleton className="min-h-[360px]" rows={3} />
      </div>
    </div>
  );
}
