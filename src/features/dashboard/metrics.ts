import {
  completionRate,
  isCompleted,
  isOpenProject,
  isActiveProject,
  isOverdue,
  isUpcoming,
  projectProgress as progressOf,
  tasksInUnarchivedProjects,
} from "@/lib/business-rules";
import { addDays, daysBetween, startOfWeek, toCalendarDate } from "@/lib/dates";
import type {
  ActivityEvent,
  CalendarDate,
  Member,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types/domain";

// Pure dashboard logic: raw records in, dashboard view model out. No I/O and no
// clock access (`now` and `today` are inputs), so the same input always gives
// the same output, whatever the data source. The rules
// themselves (overdue, progress…) live in lib/business-rules.ts.

export type DashboardKpis = {
  activeProjects: number;
  onHoldProjects: number;
  /** All tasks outside archived projects (PRD §14 "Total tasks"). */
  totalTasks: number;
  completedTasks: number;
  /** completedTasks ÷ totalTasks, 0–1. */
  completionRate: number;
  openTasks: number;
  unassignedOpenTasks: number;
  completedLast7Days: number;
  completedPrevious7Days: number;
  overdueTasks: number;
  dueToday: number;
};

export type WeeklyCompletion = {
  weekStart: CalendarDate;
  completed: number;
  isCurrentWeek: boolean;
};

export type OpenStatus = Exclude<TaskStatus, "done">;
export type StatusCount = { status: OpenStatus; count: number };

export type ProjectProgress = {
  project: Project;
  totalTasks: number;
  doneTasks: number;
  /** 0–1 */
  progress: number;
  overdueTasks: number;
};

export type DeadlineItem = {
  task: Task;
  project: Project;
  assignee: Member | null;
  dueDate: CalendarDate;
  isOverdue: boolean;
};

export type ActivityItem = {
  event: ActivityEvent;
  /** Null if the person has left the workspace. */
  actor: Member | null;
  /** Null if the project has since been deleted. */
  project: Project | null;
  /** Null if the event isn't about a task, or the task was deleted. */
  task: Task | null;
};

export type DashboardData = {
  /** When the data was computed: the reference point for relative times. */
  generatedAt: string;
  /** A brand-new workspace with no projects yet (DASH-02: show guidance, not zeros). */
  isEmpty: boolean;
  today: CalendarDate;
  kpis: DashboardKpis;
  weeklyCompletions: WeeklyCompletion[];
  openByStatus: StatusCount[];
  projectProgress: ProjectProgress[];
  deadlines: DeadlineItem[];
  activity: ActivityItem[];
};

export type DashboardInput = {
  now: Date;
  /** `now` as a calendar date in the viewer's timezone. */
  today: CalendarDate;
  timeZone: string;
  members: Member[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEvent[];
};

const WEEKS_SHOWN = 8;
const MAX_DEADLINES = 6;
const MAX_ACTIVITY = 6;
const OPEN_STATUSES: OpenStatus[] = ["todo", "in_progress", "in_review"];
const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/** Builds a lookup that fails loudly on dangling references instead of rendering "undefined". */
function indexById<T extends { id: string }>(items: T[], label: string) {
  const map = new Map(items.map((item) => [item.id, item]));
  return (id: string): T => {
    const item = map.get(id);
    if (!item) throw new Error(`Unknown ${label} id: ${id}`);
    return item;
  };
}

/** Nearest deadline first; projects without one go last. */
const byDueDate = (a: Pick<Project, "dueDate">, b: Pick<Project, "dueDate">) =>
  (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31");

export function buildDashboardData(input: DashboardInput): DashboardData {
  const { now, today, timeZone, projects } = input;
  const member = indexById(input.members, "member");
  const project = indexById(projects, "project");

  // Archived projects are put away: their tasks leave workspace-wide metrics.
  const tasks = tasksInUnarchivedProjects(input.tasks, projects);
  const taskById = new Map(input.tasks.map((t) => [t.id, t]));
  const memberById = new Map(input.members.map((m) => [m.id, m]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const openTasks = tasks.filter((t) => !isCompleted(t));

  const completedOn = (t: Task) =>
    t.completedAt ? toCalendarDate(new Date(t.completedAt), timeZone) : null;
  const completedBetween = (fromDaysAgo: number, toDaysAgo: number) =>
    tasks.filter((t) => {
      const day = completedOn(t);
      if (!day) return false;
      const ago = daysBetween(day, today);
      return ago >= toDaysAgo && ago < fromDaysAgo;
    }).length;

  const kpis: DashboardKpis = {
    activeProjects: projects.filter(isActiveProject).length,
    onHoldProjects: projects.filter((p) => p.status === "on_hold").length,
    totalTasks: tasks.length,
    completedTasks: tasks.length - openTasks.length,
    completionRate: completionRate(tasks),
    openTasks: openTasks.length,
    unassignedOpenTasks: openTasks.filter((t) => t.assigneeId === null).length,
    completedLast7Days: completedBetween(7, 0),
    completedPrevious7Days: completedBetween(14, 7),
    overdueTasks: openTasks.filter((t) => isOverdue(t, today)).length,
    dueToday: openTasks.filter((t) => t.dueDate === today).length,
  };

  const currentWeek = startOfWeek(today);
  const weeklyCompletions: WeeklyCompletion[] = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const weekStart = addDays(currentWeek, -7 * (WEEKS_SHOWN - 1 - i));
    return {
      weekStart,
      isCurrentWeek: weekStart === currentWeek,
      completed: tasks.filter((t) => {
        const day = completedOn(t);
        return day !== null && startOfWeek(day) === weekStart;
      }).length,
    };
  });

  const openByStatus: StatusCount[] = OPEN_STATUSES.map((status) => ({
    status,
    count: openTasks.filter((t) => t.status === status).length,
  }));

  const projectProgress: ProjectProgress[] = projects
    .filter(isOpenProject)
    .map((p) => {
      const { total, done, progress } = progressOf(p.id, tasks);
      return {
        project: p,
        totalTasks: total,
        doneTasks: done,
        progress,
        overdueTasks: tasks.filter((t) => t.projectId === p.id && isOverdue(t, today)).length,
      };
    })
    .sort((a, b) => byDueDate(a.project, b.project));

  // The deadlines panel shows what needs attention: overdue work first, then
  // the PRD's "upcoming" window (today through today + 7).
  const deadlines: DeadlineItem[] = openTasks
    .filter((t): t is Task & { dueDate: CalendarDate } => isOverdue(t, today) || isUpcoming(t, today))
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
    )
    .slice(0, MAX_DEADLINES)
    .map((t) => ({
      task: t,
      project: project(t.projectId),
      assignee: t.assigneeId ? member(t.assigneeId) : null,
      dueDate: t.dueDate,
      isOverdue: isOverdue(t, today),
    }));

  const activity: ActivityItem[] = [...input.activity]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_ACTIVITY)
    // History outlives its subjects: the actor may have left the workspace and
    // the project or task may be deleted. Those resolve to null (the UI falls
    // back to the event's description) instead of throwing.
    .map((event) => ({
      event,
      actor: event.actorId ? (memberById.get(event.actorId) ?? null) : null,
      project: event.projectId ? (projectById.get(event.projectId) ?? null) : null,
      task: event.taskId ? (taskById.get(event.taskId) ?? null) : null,
    }));

  return {
    generatedAt: now.toISOString(),
    isEmpty: projects.length === 0,
    today,
    kpis,
    weeklyCompletions,
    openByStatus,
    projectProgress,
    deadlines,
    activity,
  };
}
