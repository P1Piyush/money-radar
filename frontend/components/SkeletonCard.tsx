export default function SkeletonCard() {
  return (
    <div className="bg-surface-card border border-surface-border rounded-xl p-5 animate-pulse-slow">
      {/* Category + quadrant badges */}
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-20 rounded-full bg-surface-hover" />
        <div className="h-5 w-16 rounded-full bg-surface-hover" />
      </div>

      {/* Title */}
      <div className="space-y-2 mb-3">
        <div className="h-4 w-full rounded bg-surface-hover" />
        <div className="h-4 w-3/4 rounded bg-surface-hover" />
      </div>

      {/* Earning */}
      <div className="h-6 w-48 rounded bg-surface-hover mb-3" />

      {/* Success bar */}
      <div className="space-y-1.5 mb-3">
        <div className="flex justify-between">
          <div className="h-3 w-20 rounded bg-surface-hover" />
          <div className="h-3 w-8  rounded bg-surface-hover" />
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface-hover" />
      </div>

      {/* Meta pills */}
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-14 rounded-full bg-surface-hover" />
        <div className="h-5 w-20 rounded-full bg-surface-hover" />
      </div>

      {/* Why now */}
      <div className="h-3 w-full rounded bg-surface-hover" />

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-surface-border">
        <div className="h-3 w-16 rounded bg-surface-hover" />
      </div>
    </div>
  );
}
