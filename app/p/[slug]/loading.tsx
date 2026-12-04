export default function ProjectDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 h-5 w-48 animate-pulse rounded-sm bg-card" />

      <div className="mb-8 space-y-3">
        <div className="flex gap-2">
          <div className="h-6 w-16 animate-pulse rounded-sm bg-card" />
          <div className="h-6 w-24 animate-pulse rounded-sm bg-card" />
        </div>
        <div className="h-10 w-2/3 animate-pulse rounded-sm bg-card" />
        <div className="h-5 w-1/2 animate-pulse rounded-sm bg-card" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <div className="aspect-[16/9] w-full animate-pulse rounded-md border border-border bg-card" />
          <div className="h-80 w-full animate-pulse rounded-md border border-border bg-card" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-44 w-full animate-pulse rounded-md border border-border bg-card" />
          <div className="h-64 w-full animate-pulse rounded-md border border-border bg-card" />
          <div className="h-36 w-full animate-pulse rounded-md border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}