export default function BuilderProfileLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex items-center justify-between border-b border-border pb-4">
        <div className="h-4 w-44 animate-pulse rounded-sm bg-card" />
        <div className="flex gap-2">
          <div className="h-9 w-20 animate-pulse rounded-md bg-card" />
          <div className="h-9 w-28 animate-pulse rounded-md bg-card" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="h-72 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-36 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-28 animate-pulse rounded-md border border-border bg-card" />
        </div>

        <div className="space-y-6 lg:col-span-8">
          <div className="h-12 w-full animate-pulse rounded-md border border-border bg-card" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-md border border-border bg-card"
              >
                <div className="aspect-[16/9] w-full animate-pulse bg-secondary/50" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-24 animate-pulse rounded-sm bg-secondary" />
                  <div className="h-5 w-3/4 animate-pulse rounded-sm bg-secondary" />
                  <div className="h-3.5 w-full animate-pulse rounded-sm bg-secondary/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}