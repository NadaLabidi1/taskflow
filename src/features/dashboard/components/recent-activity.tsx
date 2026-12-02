import { UserRound } from "lucide-react";

import { MemberAvatar } from "@/components/member-avatar";
import type { ActivityItem } from "@/features/dashboard/metrics";
import { formatTimeAgo } from "@/lib/dates";
import type { ActivityAction } from "@/types/domain";

// "<actor> <verb> <subject>". `Record<ActivityAction, …>` fails the build if a
// new action is added without wording for it.
const VERBS: Record<ActivityAction, string> = {
  project_created: "created project",
  project_updated: "updated project",
  project_archived: "archived project",
  task_created: "created",
  task_updated: "updated",
  task_completed: "completed",
  task_assigned: "assigned",
  task_status_changed: "changed the status of",
  task_deadline_changed: "changed the deadline of",
  comment_added: "commented on",
};

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** "completed <b>Logo concepts</b>", or null when what it's about no longer exists. */
function subject(event: ActivityItem["event"], project: ActivityItem["project"], task: ActivityItem["task"]) {
  const name = event.taskId ? task?.title : project?.name;
  if (!name) return null;
  return (
    <>
      <span className="text-muted-foreground">{VERBS[event.action]}</span>{" "}
      <span className="font-medium">{name}</span>
    </>
  );
}

export function RecentActivity({ items, now }: { items: ActivityItem[]; now: Date }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  }

  return (
    <ol className="grid gap-x-10 gap-y-4 md:grid-cols-2">
      {items.map(({ event, actor, project, task }) => (
        <li key={event.id} className="flex gap-3">
          {actor ? (
            <MemberAvatar member={actor} />
          ) : (
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserRound aria-hidden className="size-3.5" />
            </span>
          )}
          <div className="min-w-0 flex-1 text-sm">
            <p className="leading-snug">
              <span className="font-medium">{actor?.name ?? "A former member"}</span>{" "}
              {subject(event, project, task) ?? (
                // The task or project is gone: show the snapshot written at the time.
                <span className="text-muted-foreground">{lowerFirst(event.description)}</span>
              )}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {project ? `${project.name} · ` : null}
              <time dateTime={event.createdAt}>{formatTimeAgo(event.createdAt, now)}</time>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
