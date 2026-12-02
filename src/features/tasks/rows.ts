import { isOverdue, isUpcoming } from "@/lib/business-rules";
import type { CalendarDate, Member, Project, Task, TaskPriority } from "@/types/domain";

// A task joined to what the lists and boards display next to it. Pure: shared
// by the Tasks, My Tasks and project detail pages.

export type TaskRow = {
  task: Task;
  project: Project;
  assignee: Member | null;
  isOverdue: boolean;
  isUpcoming: boolean;
};

const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/** Joins tasks to their project and assignee, adds rule flags, sorts by deadline. */
export function toRows(
  tasks: Task[],
  { projects, members, today }: { projects: Project[]; members: Member[]; today: CalendarDate },
): TaskRow[] {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const memberById = new Map(members.map((m) => [m.id, m]));

  return (
    tasks
      .map((task): TaskRow => {
        const project = projectById.get(task.projectId);
        if (!project) throw new Error(`Unknown project ${task.projectId} on ${task.id}`);
        return {
          task,
          project,
          assignee: task.assigneeId ? (memberById.get(task.assigneeId) ?? null) : null,
          isOverdue: isOverdue(task, today),
          isUpcoming: isUpcoming(task, today),
        };
      })
      // Earliest deadline first (no deadline last), then most urgent.
      .sort(
        (a, b) =>
          (a.task.dueDate ?? "9999-12-31").localeCompare(b.task.dueDate ?? "9999-12-31") ||
          PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority],
      )
  );
}
