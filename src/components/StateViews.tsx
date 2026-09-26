import { AlertCircle, RefreshCw, Inbox } from "lucide-react";

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-line/70 bg-panel p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-1/4 rounded-full skeleton-shimmer" />
            <div className="h-5 w-16 rounded-full skeleton-shimmer" />
          </div>
          <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
          <div className="h-3.5 w-1/2 rounded-full skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="rounded-2xl border border-dashed border-brand/20 bg-gradient-to-b from-panel to-paper p-10 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brandsoft text-brand mb-4">
        <Inbox size={24} />
      </div>
      <p className="font-display text-xl font-medium tracking-tight text-ink">{title}</p>
      <p className="mt-1.5 max-w-md mx-auto text-sm text-inkmuted">{body}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/20 transition-all hover:bg-brand/90 hover:scale-105"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-feasred/20 bg-gradient-to-b from-red-50/50 to-panel p-8 text-center shadow-sm">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-feasred/10 text-feasred mb-3">
        <AlertCircle size={22} />
      </div>
      <p className="text-base font-semibold text-feasred">Something went wrong</p>
      <p className="mt-1 max-w-sm mx-auto text-sm text-inkmuted">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink shadow-sm hover:bg-paper hover:border-ink transition-all"
        >
          <RefreshCw size={14} />
          Try again
        </button>
      )}
    </div>
  );
}

