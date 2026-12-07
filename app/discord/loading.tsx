export default function DiscordLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 h-64 animate-pulse rounded-md border border-border bg-card" />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-96 animate-pulse rounded-md border border-border bg-card" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-56 animate-pulse rounded-md border border-border bg-card" />
          <div className="h-64 animate-pulse rounded-md border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}