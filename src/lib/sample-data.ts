import { addDays, startOfWeek, toCalendarDate } from "@/lib/dates";
import type {
  ActivityEvent,
  CalendarDate,
  Member,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types/domain";

// SAMPLE DATA — temporary stand-in until Supabase (Phase 6).
// Every client and person here is fictional. Dates are offsets from `now`, so
// the data stays plausible on any day, and nothing is random: the same `now`
// always produces the same data.

export type SampleData = {
  members: Member[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEvent[];
};

export const sampleMembers: Member[] = [
  { id: "m1", name: "Camille Rousseau", role: "Project Lead", initials: "CR" },
  { id: "m2", name: "Yanis Belaïd", role: "Designer", initials: "YB" },
  { id: "m3", name: "Margaux Petitjean", role: "Frontend Developer", initials: "MP" },
  { id: "m4", name: "Bastien Leroux", role: "Backend Developer", initials: "BL" },
  { id: "m5", name: "Soraya Benhamou", role: "Content Strategist", initials: "SB" },
];

type ProjectSeed = Omit<Project, "dueDate"> & { dueInDays: number };

const projectSeeds: ProjectSeed[] = [
  { id: "p1", name: "Website redesign", client: "Grainsec Roasters", status: "active", dueInDays: 18, ownerId: "m1" },
  { id: "p2", name: "Mobile app MVP", client: "Pulséa Santé", status: "active", dueInDays: 41, ownerId: "m4" },
  { id: "p3", name: "Brand identity refresh", client: "Maison Ardoise", status: "active", dueInDays: 9, ownerId: "m2" },
  { id: "p4", name: "E-commerce migration", client: "Rivelle Outdoor", status: "active", dueInDays: 27, ownerId: "m3" },
  { id: "p5", name: "Q1 content campaign", client: "Ondine Fitness", status: "on_hold", dueInDays: 60, ownerId: "m5" },
  { id: "p6", name: "Analytics dashboard", client: "Carrow Freight", status: "completed", dueInDays: -12, ownerId: "m4" },
];

type TaskSeed = {
  id: string;
  title: string;
  projectId: string;
  assigneeId: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** Days from today; negative = overdue. null = no deadline. */
  dueInDays: number | null;
  /** Only for done tasks. */
  completedMinutesAgo?: number;
};

// The current, hand-written workload — what the dashboard is mostly about.
const taskSeeds: TaskSeed[] = [
  // Website redesign
  { id: "t1", title: "Finalize homepage wireframes", projectId: "p1", assigneeId: "m2", status: "in_review", priority: "high", dueInDays: 1 },
  { id: "t2", title: "Build product listing page", projectId: "p1", assigneeId: "m3", status: "in_progress", priority: "high", dueInDays: 5 },
  { id: "t3", title: "Set up CMS content model", projectId: "p1", assigneeId: "m4", status: "todo", priority: "medium", dueInDays: 8 },
  { id: "t4", title: "Write About page copy", projectId: "p1", assigneeId: "m5", status: "todo", priority: "low", dueInDays: 12 },
  { id: "t5", title: "Accessibility audit of templates", projectId: "p1", assigneeId: null, status: "todo", priority: "medium", dueInDays: null },
  { id: "t6", title: "Competitor research summary", projectId: "p1", assigneeId: "m5", status: "done", priority: "medium", dueInDays: -1, completedMinutesAgo: 26 * 60 },
  { id: "t7", title: "Sitemap and page inventory", projectId: "p1", assigneeId: "m1", status: "done", priority: "high", dueInDays: -3, completedMinutesAgo: 4 * 24 * 60 },
  // Mobile app MVP
  { id: "t8", title: "Design onboarding flow", projectId: "p2", assigneeId: "m2", status: "in_progress", priority: "high", dueInDays: 3 },
  { id: "t9", title: "Implement authentication API", projectId: "p2", assigneeId: "m4", status: "in_progress", priority: "urgent", dueInDays: -2 },
  { id: "t10", title: "Push notification spike", projectId: "p2", assigneeId: null, status: "todo", priority: "medium", dueInDays: 10 },
  { id: "t11", title: "Set up crash reporting", projectId: "p2", assigneeId: "m4", status: "todo", priority: "low", dueInDays: 14 },
  { id: "t12", title: "Define MVP scope with client", projectId: "p2", assigneeId: "m1", status: "done", priority: "urgent", dueInDays: -2, completedMinutesAgo: 3 * 24 * 60 },
  // Brand identity refresh
  { id: "t13", title: "Logo concepts — round 2", projectId: "p3", assigneeId: "m2", status: "in_review", priority: "urgent", dueInDays: 0 },
  { id: "t14", title: "Typography system", projectId: "p3", assigneeId: "m2", status: "in_progress", priority: "medium", dueInDays: 4 },
  { id: "t15", title: "Brand guidelines document", projectId: "p3", assigneeId: "m5", status: "todo", priority: "medium", dueInDays: 9 },
  { id: "t16", title: "Moodboard review", projectId: "p3", assigneeId: "m2", status: "done", priority: "high", dueInDays: -1, completedMinutesAgo: 2 * 24 * 60 },
  // E-commerce migration
  { id: "t17", title: "Migrate product catalog", projectId: "p4", assigneeId: "m4", status: "in_progress", priority: "urgent", dueInDays: -1 },
  { id: "t18", title: "Payment provider integration", projectId: "p4", assigneeId: "m3", status: "todo", priority: "high", dueInDays: 6 },
  { id: "t19", title: "Redirect map for old URLs", projectId: "p4", assigneeId: "m3", status: "todo", priority: "medium", dueInDays: 2 },
  { id: "t20", title: "QA the checkout flow", projectId: "p4", assigneeId: null, status: "todo", priority: "high", dueInDays: 11 },
  { id: "t21", title: "Audit current store setup", projectId: "p4", assigneeId: "m3", status: "done", priority: "medium", dueInDays: 0, completedMinutesAgo: 40 },
  // Q1 content campaign (on hold)
  { id: "t22", title: "Campaign messaging brief", projectId: "p5", assigneeId: "m5", status: "todo", priority: "medium", dueInDays: 20 },
];

// Completed tasks per past week (oldest first), to give the trend chart history.
const PAST_WEEKLY_COMPLETIONS = [5, 8, 6, 9, 7, 11, 10];
const HISTORY_TITLES = [
  "Client feedback round",
  "QA pass",
  "Content updates",
  "Design review",
  "Bug fixes",
  "Stakeholder sync notes",
  "Performance check",
];
const HISTORY_PROJECTS = ["p6", "p1", "p2", "p3", "p4"];

export function createSampleData(now: Date): SampleData {
  const today = toCalendarDate(now);
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();
  const atNoon = (date: CalendarDate) => `${date}T12:00:00.000Z`;

  const projects: Project[] = projectSeeds.map(({ dueInDays, ...p }) => ({
    ...p,
    dueDate: addDays(today, dueInDays),
  }));

  const currentTasks: Task[] = taskSeeds.map((t) => ({
    id: t.id,
    title: t.title,
    projectId: t.projectId,
    assigneeId: t.assigneeId,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueInDays === null ? null : addDays(today, t.dueInDays),
    createdAt: minutesAgo(14 * 24 * 60),
    completedAt: t.completedMinutesAgo === undefined ? null : minutesAgo(t.completedMinutesAgo),
  }));

  // Older completed work, spread over weekdays of the 7 previous weeks.
  const thisMonday = startOfWeek(today);
  const historyTasks: Task[] = PAST_WEEKLY_COMPLETIONS.flatMap((count, w) => {
    const weekStart = addDays(thisMonday, -7 * (PAST_WEEKLY_COMPLETIONS.length - w));
    return Array.from({ length: count }, (_, i): Task => {
      const completedOn = addDays(weekStart, i % 5);
      return {
        id: `h${w}-${i}`,
        title: HISTORY_TITLES[(w + i) % HISTORY_TITLES.length],
        projectId: HISTORY_PROJECTS[(w + i) % HISTORY_PROJECTS.length],
        assigneeId: sampleMembers[(w * 2 + i) % sampleMembers.length].id,
        status: "done",
        priority: "medium",
        dueDate: completedOn,
        createdAt: atNoon(addDays(completedOn, -6)),
        completedAt: atNoon(completedOn),
      };
    });
  });

  const activity: ActivityEvent[] = [
    { id: "a1", actorId: "m3", type: "task_completed", taskId: "t21", projectId: "p4", at: minutesAgo(40) },
    { id: "a2", actorId: "m1", type: "task_assigned", taskId: "t19", projectId: "p4", at: minutesAgo(95) },
    { id: "a3", actorId: "m2", type: "comment_added", taskId: "t13", projectId: "p3", at: minutesAgo(3 * 60) },
    { id: "a4", actorId: "m4", type: "task_created", taskId: "t11", projectId: "p2", at: minutesAgo(5 * 60) },
    { id: "a5", actorId: "m5", type: "task_completed", taskId: "t6", projectId: "p1", at: minutesAgo(26 * 60) },
    { id: "a6", actorId: "m2", type: "task_completed", taskId: "t16", projectId: "p3", at: minutesAgo(2 * 24 * 60) },
    { id: "a7", actorId: "m1", type: "task_completed", taskId: "t12", projectId: "p2", at: minutesAgo(3 * 24 * 60) },
  ];

  return { members: sampleMembers, projects, tasks: [...currentTasks, ...historyTasks], activity };
}
