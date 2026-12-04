export default function ArchiveLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Header Skeleton */}
      <div className="mb-8 space-y-3 border-b border-border pb-7">
        <div className="h-3.5 w-40 animate-pulse rounded-sm bg-card" />
        <div className="h-9 w-56 animate-pulse rounded-sm bg-card" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-sm bg-card" />
      </div>

      {/* Sidebar + Grid Skeleton */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden h-[620px] animate-pulse rounded-md border border-border bg-card lg:col-span-3 lg:block" />

        <div className="space-y-6 lg:col-span-9">
          <div className="h-14 w-full animate-pulse rounded-md border border-border bg-card" />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-md border border-border bg-card"
              >
                <div className="aspect-[16/9] w-full animate-pulse bg-secondary/50" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-24 animate-pulse rounded-sm bg-secondary" />
                  <div className="h-5 w-3/4 animate-pulse rounded-sm bg-secondary" />
                  <div className="h-3.5 w-full animate-pulse rounded-sm bg-secondary/70" />
                  <div className="flex gap-1.5 pt-2">
                    <div className="h-5 w-14 animate-pulse rounded-sm bg-secondary" />
                    <div className="h-5 w-16 animate-pulse rounded-sm bg-secondary" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}