function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded-sm bg-muted ${className}`} />;
}

export function JobOverviewSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Загрузка вакансии"
      className="space-y-8 pb-14"
    >
      <Bar className="h-5 w-40" />

      <div>
        <div className="flex items-center gap-4">
          <Bar className="h-[34px] w-72 max-w-full" />
          <Bar className="h-3 w-14" />
        </div>
        <Bar className="mt-3 h-4 w-40" />
      </div>

      <div className="grid grid-cols-1 divide-y divide-border border border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 px-5 py-5">
            <div className="flex h-5 items-center justify-between gap-2">
              <Bar className="h-3 w-20" />
              <Bar className="h-4 w-4" />
            </div>
            <Bar className="h-7 w-32" />
          </div>
        ))}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)]">
        <div className="space-y-8">
          <section className="border border-border p-6">
            <Bar className="h-5 w-44" />
            <div className="mt-4 space-y-3">
              <Bar className="h-3.5 w-full" />
              <Bar className="h-3.5 w-full" />
              <Bar className="h-3.5 w-11/12" />
              <Bar className="h-3.5 w-2/3" />
            </div>
            <div className="mt-8 border-t border-border pt-6">
              <Bar className="h-5 w-28" />
              <div className="mt-4 divide-y divide-border border-y border-border">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="py-3">
                    <Bar className="h-3.5 w-3/4" />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="border border-border p-6">
            <div className="flex items-center justify-between gap-4">
              <Bar className="h-5 w-52" />
              <Bar className="h-10 w-44 rounded-md" />
            </div>
            <div className="mt-6 flex items-center justify-between border-b border-border pb-4">
              <Bar className="h-4 w-16" />
              <Bar className="h-10 w-36 rounded-md" />
            </div>
            <div className="divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3">
                    <Bar className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Bar className="h-3.5 w-36" />
                      <Bar className="h-3 w-20" />
                    </div>
                  </div>
                  <Bar className="h-6 w-20" />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="space-y-3 border border-border p-6">
            <Bar className="mb-1 h-5 w-24" />
            <Bar className="h-10 w-full rounded-md" />
            <Bar className="h-10 w-full rounded-md" />
          </section>

          <section className="border border-border p-6">
            <div className="flex items-baseline justify-between gap-3">
              <Bar className="h-5 w-40" />
              <Bar className="h-6 w-6" />
            </div>
            <div className="mt-5 space-y-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <div className="mb-2 flex items-center justify-between">
                    <Bar className="h-3 w-24" />
                    <Bar className="h-3 w-4" />
                  </div>
                  <Bar className="h-1 w-full" />
                </div>
              ))}
            </div>
          </section>

          <section className="border border-border p-6">
            <Bar className="h-5 w-28" />
            <div className="mt-5 divide-y divide-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <Bar className="h-3 w-28" />
                  <Bar className="h-4 w-40" />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
