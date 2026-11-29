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

// Pure business logic: raw records in, dashboard view model out. No I/O and no
// clock access (`now` is a parameter), so the same input always gives the same
// output — and it works unchanged whether data comes from samples or Supabase.

export type DashboardKpis = {
  activeProjects: number;
  onHoldProjects: number;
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
  actor: Member;
  project: Project;
  task: Task | null;
};

export type DashboardData = {
  /** When the data was computed — the reference point for relative times. */
  generatedAt: string;
  today: CalendarDate;
  kpis: DashboardKpis;
  weeklyCompletions: WeeklyCompletion[];
  openByStatus: StatusCount[];
  projectProgress: ProjectProgress[];
  deadlines: DeadlineItem[];
  activity: ActivityItem[];
};

type DashboardInput = {
  now: Date;
  members: Member[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEvent[];
};

const WEEKS_SHOWN = 8;
const DEADLINE_HORIZON_DAYS = 7;
const MAX_DEADLINES = 6;
const MAX_ACTIVITY = 6;
const OPEN_STATUSES: OpenStatus[] = ["todo", "in_progress", "in_review"];
const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

const isOpen = (t: Task) => t.status !== "done";
const isOverdue = (t: Task, today: CalendarDate) =>
  isOpen(t) && t.dueDate !== null && t.dueDate < today; // YYYY-MM-DD sorts as text

/** Builds a lookup that fails loudly on dangling references instead of rendering "undefined". */
function indexById<T extends { id: string }>(items: T[], label: string) {
  const map = new Map(items.map((item) => [item.id, item]));
  return (id: string): T => {
    const item = map.get(id);
    if (!item) throw new Error(`Unknown ${label} id: ${id}`);
    return item;
  };
}

export function buildDashboardData(input: DashboardInput): DashboardData {
  const { now, tasks, projects } = input;
  const today = toCalendarDate(now);
  const member = indexById(input.members, "member");
  const project = indexById(projects, "project");
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  const openTasks = tasks.filter(isOpen);
  const completedOn = (t: Task) => (t.completedAt ? toCalendarDate(new Date(t.completedAt)) : null);
  const completedBetween = (fromDaysAgo: number, toDaysAgo: number) =>
    tasks.filter((t) => {
      const day = completedOn(t);
      if (!day) return false;
      const ago = daysBetween(day, today);
      return ago >= toDaysAgo && ago < fromDaysAgo;
    }).length;

  const kpis: DashboardKpis = {
    activeProjects: projects.filter((p) => p.status === "active").length,
    onHoldProjects: projects.filter((p) => p.status === "on_hold").length,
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
    .filter((p) => p.status !== "completed")
    .map((p) => {
      const own = tasks.filter((t) => t.projectId === p.id);
      const done = own.filter((t) => t.status === "done").length;
      return {
        project: p,
        totalTasks: own.length,
        doneTasks: done,
        progress: own.length === 0 ? 0 : done / own.length,
        overdueTasks: own.filter((t) => isOverdue(t, today)).length,
      };
    })
    .sort((a, b) => a.project.dueDate.localeCompare(b.project.dueDate));

  const horizon = addDays(today, DEADLINE_HORIZON_DAYS);
  const deadlines: DeadlineItem[] = openTasks
    .filter((t): t is Task & { dueDate: CalendarDate } => t.dueDate !== null && t.dueDate <= horizon)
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
      isOverdue: t.dueDate < today,
    }));

  const activity: ActivityItem[] = [...input.activity]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, MAX_ACTIVITY)
    .map((event) => ({
      event,
      actor: member(event.actorId),
      project: project(event.projectId),
      task: event.taskId ? (taskById.get(event.taskId) ?? null) : null,
    }));

  return {
    generatedAt: now.toISOString(),
    today,
    kpis,
    weeklyCompletions,
    openByStatus,
    projectProgress,
    deadlines,
    activity,
  };
}
