import { addDays } from "@/lib/dates";
import type {
  ActivityEvent,
  CalendarDate,
  Member,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  Workspace,
} from "@/types/domain";

// SAMPLE DATA: the "Pixel Studio" demo workspace from PRD §20, used until M7
// swaps in Supabase. After that, this content moves to supabase/seed.sql and
// the demo-workspace copy function, and this file is deleted.
//
// Every person and client is fictional (emails use the reserved .example TLD).
// Dates are offsets from `today`/`now`, so the data looks right on any day.
// Nothing is random: the same inputs always produce the same data.

export type SampleData = {
  workspace: Workspace;
  members: Member[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEvent[];
};

export const sampleWorkspace: Workspace = { id: "b0000000-0000-4000-8000-000000000001", name: "Pixel Studio" };

// Same ids as the seeded accounts in supabase/seed.sql, so signing in locally
// as alex@pixelstudio.example shows Alex's tasks in My Tasks until M7 reads
// everything from the database.
const MEMBER_IDS = {
  m1: "a0000000-0000-4000-8000-000000000001",
  m2: "a0000000-0000-4000-8000-000000000002",
  m3: "a0000000-0000-4000-8000-000000000003",
  m4: "a0000000-0000-4000-8000-000000000004",
  m5: "a0000000-0000-4000-8000-000000000005",
} as const;

export const sampleMembers: Member[] = [
  { id: MEMBER_IDS.m1, name: "Alex Morgan", email: "alex@pixelstudio.example", jobTitle: "Agency Director", role: "owner", avatarUrl: null, initials: "AM" },
  { id: MEMBER_IDS.m2, name: "Sarah Chen", email: "sarah@pixelstudio.example", jobTitle: "Project Manager", role: "admin", avatarUrl: null, initials: "SC" },
  { id: MEMBER_IDS.m3, name: "David Okafor", email: "david@pixelstudio.example", jobTitle: "Product Designer", role: "member", avatarUrl: null, initials: "DO" },
  { id: MEMBER_IDS.m4, name: "Lena Fischer", email: "lena@pixelstudio.example", jobTitle: "Frontend Developer", role: "member", avatarUrl: null, initials: "LF" },
  { id: MEMBER_IDS.m5, name: "Marco Rossi", email: "marco@pixelstudio.example", jobTitle: "Content Strategist", role: "member", avatarUrl: null, initials: "MR" },
];

type ProjectSeed = Pick<Project, "id" | "name" | "description" | "clientName" | "status" | "ownerId" | "color"> & {
  startInDays: number;
  dueInDays: number;
  createdDaysAgo: number;
};

const projectSeeds: ProjectSeed[] = [
  {
    id: "p1", name: "Website Redesign", clientName: "Northwind Coffee Co.", status: "active", ownerId: MEMBER_IDS.m2, color: "blue",
    description: "Rebuild the marketing site on a modern stack with a clearer menu and online ordering entry point.",
    startInDays: -45, dueInDays: 21, createdDaysAgo: 48,
  },
  {
    id: "p2", name: "Brand Identity", clientName: "Harbor & Pine Interiors", status: "active", ownerId: MEMBER_IDS.m3, color: "violet",
    description: "New logo, colour palette and typography for the studio's relaunch.",
    startInDays: -40, dueInDays: 9, createdDaysAgo: 42,
  },
  {
    id: "p3", name: "Social Media Campaign", clientName: "Fieldnote Outdoor", status: "planning", ownerId: MEMBER_IDS.m2, color: "green",
    description: "Spring launch campaign across Instagram and TikTok for the new trail-running line.",
    startInDays: 5, dueInDays: 45, createdDaysAgo: 6,
  },
  {
    id: "p4", name: "Mobile App Landing Page", clientName: "Tempo Fitness", status: "completed", ownerId: MEMBER_IDS.m4, color: "amber",
    description: "Single landing page announcing the Tempo app, with store links and a waitlist form.",
    startInDays: -75, dueInDays: -14, createdDaysAgo: 78,
  },
  {
    id: "p5", name: "Annual Report Design", clientName: "Greenline Energy", status: "on_hold", ownerId: MEMBER_IDS.m1, color: "slate",
    description: "Print and web layout for the 2026 sustainability report. Paused until the client sends final figures.",
    startInDays: -10, dueInDays: 60, createdDaysAgo: 14,
  },
  {
    id: "p6", name: "Holiday Campaign 2025", clientName: "Northwind Coffee Co.", status: "archived", ownerId: MEMBER_IDS.m5, color: "rose",
    description: "Seasonal email and social campaign. Delivered and archived.",
    startInDays: -360, dueInDays: -330, createdDaysAgo: 365,
  },
];

type TaskSeed = {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string | null;
  createdById: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Days from today; negative = in the past. null = no deadline. */
  dueInDays: number | null;
  /** Done tasks only: how long ago it was completed. */
  doneDaysAgo?: number;
};

const taskSeeds: TaskSeed[] = [
  // Website Redesign (active)
  { id: "t1", projectId: "p1", title: "Stakeholder interviews", description: "Interview the owner, two baristas and the online-orders lead about what the site must do.", assigneeId: MEMBER_IDS.m2, createdById: MEMBER_IDS.m2, status: "done", priority: "high", dueInDays: -40, doneDaysAgo: 41 },
  { id: "t2", projectId: "p1", title: "Audit existing website", description: "List every page, its traffic and what to keep, merge or drop.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m2, status: "done", priority: "medium", dueInDays: -25, doneDaysAgo: 24 },
  { id: "t3", projectId: "p1", title: "Create wireframes", description: "Low-fidelity wireframes for home, menu, locations and about.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m2, status: "done", priority: "high", dueInDays: -10, doneDaysAgo: 10 },
  { id: "t4", projectId: "p1", title: "Set up staging environment", description: "Preview deployments for every branch so the client can review.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m4, status: "done", priority: "medium", dueInDays: -2, doneDaysAgo: 3 },
  { id: "t5", projectId: "p1", title: "Design homepage", description: "High-fidelity homepage in light and dark, based on the approved wireframes.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m2, status: "in_review", priority: "high", dueInDays: 1 },
  { id: "t6", projectId: "p1", title: "Develop responsive layout", description: "Build the page grid and breakpoints from the design tokens.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m2, status: "in_progress", priority: "high", dueInDays: 5 },
  { id: "t7", projectId: "p1", title: "Implement navigation", description: "Header, mobile menu and footer, keyboard accessible.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m2, status: "todo", priority: "medium", dueInDays: 8 },
  { id: "t8", projectId: "p1", title: "QA testing", description: "Cross-browser and device testing before launch.", assigneeId: null, createdById: MEMBER_IDS.m2, status: "todo", priority: "medium", dueInDays: 18 },

  // Brand Identity (active)
  { id: "t9", projectId: "p2", title: "Brand discovery", description: "Workshop with the founders on values, audience and tone.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m3, status: "done", priority: "high", dueInDays: -33, doneDaysAgo: 33 },
  { id: "t10", projectId: "p2", title: "Competitor brand review", description: "Collect and annotate ten competitor identities.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m3, status: "done", priority: "low", dueInDays: -26, doneDaysAgo: 26 },
  { id: "t11", projectId: "p2", title: "Moodboard", description: "Two moodboard directions for the client to choose from.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m3, status: "done", priority: "medium", dueInDays: -20, doneDaysAgo: 20 },
  { id: "t12", projectId: "p2", title: "Color palette exploration", description: "Primary and accent palettes, checked for contrast.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m3, status: "done", priority: "medium", dueInDays: -5, doneDaysAgo: 5 },
  { id: "t13", projectId: "p2", title: "Logo concepts", description: "Three logo concepts with usage examples. Client asked for one more round.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m3, status: "in_progress", priority: "urgent", dueInDays: -2 },
  { id: "t14", projectId: "p2", title: "Client presentation", description: "Present the chosen direction and get sign-off.", assigneeId: MEMBER_IDS.m1, createdById: MEMBER_IDS.m2, status: "todo", priority: "high", dueInDays: 4 },
  { id: "t15", projectId: "p2", title: "Brand guidelines", description: "Guidelines PDF: logo use, colour, type, voice.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m3, status: "todo", priority: "high", dueInDays: 6 },
  { id: "t16", projectId: "p2", title: "Final assets", description: "Export logo files, social templates and stationery.", assigneeId: null, createdById: MEMBER_IDS.m3, status: "todo", priority: "medium", dueInDays: 9 },

  // Social Media Campaign (planning)
  { id: "t17", projectId: "p3", title: "Audience research", description: "Summarise who buys trail-running gear and where they spend time online.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m2, status: "done", priority: "medium", dueInDays: -1, doneDaysAgo: 2 },
  { id: "t18", projectId: "p3", title: "Campaign strategy", description: "Goals, channels, budget split and success metrics.", assigneeId: MEMBER_IDS.m2, createdById: MEMBER_IDS.m2, status: "in_progress", priority: "high", dueInDays: 3 },
  { id: "t19", projectId: "p3", title: "Approve campaign budget", description: "Review the media budget with the client and approve it.", assigneeId: MEMBER_IDS.m1, createdById: MEMBER_IDS.m2, status: "todo", priority: "urgent", dueInDays: 2 },
  { id: "t20", projectId: "p3", title: "Content calendar", description: "Six-week posting calendar across both channels.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m2, status: "todo", priority: "medium", dueInDays: 10 },
  { id: "t21", projectId: "p3", title: "Creative assets", description: "Photo selects, short videos and post templates.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m2, status: "todo", priority: "medium", dueInDays: null },
  { id: "t22", projectId: "p3", title: "Scheduling", description: "Load the approved posts into the scheduling tool.", assigneeId: null, createdById: MEMBER_IDS.m2, status: "todo", priority: "low", dueInDays: null },

  // Mobile App Landing Page (completed)
  { id: "t23", projectId: "p4", title: "Research", description: "Review competitor app pages and the client's brand kit.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m4, status: "done", priority: "medium", dueInDays: -60, doneDaysAgo: 60 },
  { id: "t24", projectId: "p4", title: "UI design", description: "Landing page design, desktop and mobile.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m4, status: "done", priority: "high", dueInDays: -45, doneDaysAgo: 45 },
  { id: "t25", projectId: "p4", title: "Copywriting", description: "Headline, feature blurbs and FAQ.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m4, status: "done", priority: "medium", dueInDays: -36, doneDaysAgo: 35 },
  { id: "t26", projectId: "p4", title: "Development", description: "Build the page and the waitlist form.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m4, status: "done", priority: "high", dueInDays: -30, doneDaysAgo: 30 },
  { id: "t27", projectId: "p4", title: "QA", description: "Test the form, store links and page speed.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m4, status: "done", priority: "medium", dueInDays: -19, doneDaysAgo: 18 },
  { id: "t28", projectId: "p4", title: "Analytics setup", description: "Track waitlist sign-ups and store-link clicks.", assigneeId: MEMBER_IDS.m4, createdById: MEMBER_IDS.m4, status: "done", priority: "low", dueInDays: -17, doneDaysAgo: 16 },
  { id: "t29", projectId: "p4", title: "Launch", description: "Go live and hand over to the client.", assigneeId: MEMBER_IDS.m2, createdById: MEMBER_IDS.m4, status: "done", priority: "urgent", dueInDays: -14, doneDaysAgo: 15 },

  // Annual Report Design (on hold)
  { id: "t30", projectId: "p5", title: "Gather content from client", description: "Chase the final figures and photography from the client.", assigneeId: MEMBER_IDS.m1, createdById: MEMBER_IDS.m1, status: "todo", priority: "high", dueInDays: -5 },
  { id: "t31", projectId: "p5", title: "Report layout concepts", description: "Two layout directions for the print edition.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m1, status: "todo", priority: "low", dueInDays: null },

  // Holiday Campaign 2025 (archived)
  { id: "t32", projectId: "p6", title: "Holiday email series", description: "Three-part email series for December.", assigneeId: MEMBER_IDS.m5, createdById: MEMBER_IDS.m5, status: "done", priority: "high", dueInDays: -335, doneDaysAgo: 336 },
  { id: "t33", projectId: "p6", title: "Seasonal social posts", description: "Twelve posts for the holiday period.", assigneeId: MEMBER_IDS.m3, createdById: MEMBER_IDS.m5, status: "done", priority: "medium", dueInDays: -332, doneDaysAgo: 333 },
];

type ActivitySeed = Omit<ActivityEvent, "createdAt" | "entityType" | "entityId" | "taskId"> & {
  taskId?: string;
  minutesAgo: number;
};

// Newest first is not required: consumers sort by `createdAt`.
const activitySeeds: ActivitySeed[] = [
  { id: "a1", actorId: MEMBER_IDS.m3, action: "task_status_changed", projectId: "p1", taskId: "t5", minutesAgo: 120 },
  { id: "a2", actorId: MEMBER_IDS.m2, action: "comment_added", projectId: "p2", taskId: "t13", minutesAgo: 5 * 60 },
  { id: "a3", actorId: MEMBER_IDS.m2, action: "task_assigned", projectId: "p2", taskId: "t15", minutesAgo: 26 * 60 },
  { id: "a4", actorId: MEMBER_IDS.m5, action: "task_completed", projectId: "p3", taskId: "t17", minutesAgo: 2 * 24 * 60 },
  { id: "a5", actorId: MEMBER_IDS.m2, action: "task_deadline_changed", projectId: "p2", taskId: "t13", minutesAgo: 2 * 24 * 60 + 90 },
  { id: "a6", actorId: MEMBER_IDS.m4, action: "task_completed", projectId: "p1", taskId: "t4", minutesAgo: 3 * 24 * 60 },
  { id: "a7", actorId: MEMBER_IDS.m3, action: "task_completed", projectId: "p2", taskId: "t12", minutesAgo: 5 * 24 * 60 },
  { id: "a8", actorId: MEMBER_IDS.m2, action: "task_created", projectId: "p3", taskId: "t18", minutesAgo: 6 * 24 * 60 },
  { id: "a9", actorId: MEMBER_IDS.m2, action: "project_created", projectId: "p3", minutesAgo: 6 * 24 * 60 + 5 },
  { id: "a10", actorId: MEMBER_IDS.m1, action: "project_archived", projectId: "p6", minutesAgo: 300 * 24 * 60 },
];

const DAY_MINUTES = 24 * 60;

/**
 * Builds the demo workspace relative to `now`. `today` is `now` as a calendar
 * date in the viewer's timezone, so "due today" means their today.
 */
export function createSampleData(now: Date, today: CalendarDate): SampleData {
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

  const projects: Project[] = projectSeeds.map(({ startInDays, dueInDays, createdDaysAgo, ...p }) => ({
    ...p,
    startDate: addDays(today, startInDays),
    dueDate: addDays(today, dueInDays),
    createdAt: minutesAgo(createdDaysAgo * DAY_MINUTES),
    updatedAt: minutesAgo(Math.min(createdDaysAgo, 2) * DAY_MINUTES),
  }));

  const tasks: Task[] = taskSeeds.map(({ dueInDays, doneDaysAgo, ...t }) => {
    // Done tasks were created a week before completion; open ones two weeks ago
    // (or when their project was created, if that was more recent).
    const projectAge = projectSeeds.find((p) => p.id === t.projectId)?.createdDaysAgo ?? 14;
    const createdDaysAgo = doneDaysAgo !== undefined ? doneDaysAgo + 7 : Math.min(14, projectAge);
    // Completions land mid-afternoon so they don't sit exactly on a day boundary.
    const completedAt = doneDaysAgo === undefined ? null : minutesAgo(doneDaysAgo * DAY_MINUTES + 90);
    return {
      ...t,
      dueDate: dueInDays === null ? null : addDays(today, dueInDays),
      createdAt: minutesAgo(createdDaysAgo * DAY_MINUTES),
      updatedAt: completedAt ?? minutesAgo(DAY_MINUTES),
      completedAt,
    };
  });

  const activity: ActivityEvent[] = activitySeeds.map(({ minutesAgo: m, taskId, ...a }) => ({
    ...a,
    entityType: a.action === "comment_added" ? "comment" : taskId ? "task" : "project",
    // Comments don't exist as records yet; the task stands in as the entity.
    entityId: taskId ?? a.projectId,
    taskId: taskId ?? null,
    createdAt: minutesAgo(m),
  }));

  return { workspace: sampleWorkspace, members: sampleMembers, projects, tasks, activity };
}
