import { MemberAvatar } from "@/components/member-avatar";
import type { ActivityItem } from "@/features/dashboard/metrics";
import { formatTimeAgo } from "@/lib/dates";
import type { ActivityEvent } from "@/types/domain";

const VERBS: Record<ActivityEvent["type"], string> = {
  task_completed: "completed",
  task_created: "created",
  task_assigned: "assigned",
  comment_added: "commented on",
  project_created: "created project",
};

export function RecentActivity({ items, now }: { items: ActivityItem[]; now: Date }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  }

  return (
    <ol className="grid gap-x-10 gap-y-4 md:grid-cols-2">
      {items.map(({ event, actor, project, task }) => (
        <li key={event.id} className="flex gap-3">
          <MemberAvatar member={actor} />
          <div className="min-w-0 flex-1 text-sm">
            <p className="leading-snug">
              <span className="font-medium">{actor.name}</span>{" "}
              <span className="text-muted-foreground">{VERBS[event.type]}</span>{" "}
              <span className="font-medium">{task ? task.title : project.name}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {project.name} ·{" "}
              <time dateTime={event.at}>{formatTimeAgo(event.at, now)}</time>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
