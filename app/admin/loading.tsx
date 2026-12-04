export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-border pb-6">
        <div className="h-3.5 w-36 animate-pulse rounded-sm bg-card" />
        <div className="h-8 w-64 animate-pulse rounded-sm bg-card" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-sm bg-card" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-md border border-border bg-card"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="h-80 animate-pulse rounded-md border border-border bg-card xl:col-span-7" />
        <div className="h-80 animate-pulse rounded-md border border-border bg-card xl:col-span-5" />
      </div>
    </div>
  );
}