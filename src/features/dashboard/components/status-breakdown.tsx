import type { OpenStatus, StatusCount } from "@/features/dashboard/metrics";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

// Workflow stages are ordered (to do → in progress → in review), so they use
// one hue stepping light → dark rather than unrelated colors.
const STATUS_FILL: Record<OpenStatus, string> = {
  todo: "bg-chart-seq-1",
  in_progress: "bg-chart-seq-2",
  in_review: "bg-chart-seq-3",
};

/** A thin segmented bar (the split) above a list that carries names and figures. */
export function StatusBreakdown({ data }: { data: StatusCount[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  if (total === 0) {
    return <p className="text-sm text-muted-foreground">No open tasks — everything is done.</p>;
  }

  const share = (count: number) => Math.round((count / total) * 100);
  const summary = data
    .map((d) => `${TASK_STATUS_LABELS[d.status]}: ${d.count} (${share(d.count)}%)`)
    .join(", ");

  return (
    <div className="space-y-4">
      <div role="img" aria-label={`Open tasks by status. ${summary}`} className="flex h-2 gap-0.5">
        {data
          .filter((d) => d.count > 0)
          .map((d) => (
            <div
              key={d.status}
              className={cn("h-full rounded-full", STATUS_FILL[d.status])}
              style={{ flexGrow: d.count }}
            />
          ))}
      </div>

      <ul className="space-y-2.5">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-2 text-sm">
            <span aria-hidden className={cn("size-2.5 rounded-full", STATUS_FILL[d.status])} />
            <span className="flex-1">{TASK_STATUS_LABELS[d.status]}</span>
            <span className="font-medium tabular-nums">{d.count}</span>
            <span className="w-10 text-right text-muted-foreground tabular-nums">
              {share(d.count)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
