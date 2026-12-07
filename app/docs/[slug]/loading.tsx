export default function RepoDocLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex items-center justify-between border-b border-border pb-4">
        <div className="h-4 w-44 animate-pulse rounded-sm bg-card" />
        <div className="flex gap-2">
          <div className="h-8 w-16 animate-pulse rounded-md bg-card" />
          <div className="h-8 w-32 animate-pulse rounded-md bg-card" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-3">
          <div className="h-56 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-24 animate-pulse rounded-md border border-border bg-card" />
        </div>

        <div className="space-y-6 lg:col-span-9">
          <div className="h-40 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-96 animate-pulse rounded-md border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}