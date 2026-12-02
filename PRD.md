# TASKFLOW
## Product Requirements Document (PRD)

**Product:** TaskFlow  
**Version:** 1.0  
**Status:** Product specification — initial MVP  
**Product type:** Web-based SaaS application  
**Target audience:** Small digital agencies, freelancers, and creative teams  
**Primary platform:** Desktop-first responsive web application  
**Document purpose:** Product definition, engineering implementation, testing, and portfolio presentation

---

# 1. Executive Summary

TaskFlow is a modern project and task management SaaS application designed for small digital agencies and freelance teams that need a simple, centralized way to organize projects, collaborate, monitor progress, and manage deadlines.

Small agencies often use multiple disconnected tools, spreadsheets, chat messages, and manual processes to track client work. This leads to missed deadlines, unclear responsibilities, poor visibility into project progress, and unnecessary administrative work.

TaskFlow provides a unified workspace where users can manage projects, organize tasks, assign responsibilities, monitor deadlines, visualize workflows, and track team productivity.

The product should prioritize simplicity, clarity, usability, and efficiency over excessive functionality.

TaskFlow should feel like a real commercial SaaS product and demonstrate professional full-stack engineering practices.

---

# 2. Product Vision

## Vision statement

To help small teams deliver client projects more efficiently by making project progress, responsibilities, priorities, and deadlines visible in one intuitive workspace.

## Mission

Provide small agencies with an easy-to-use project management tool that reduces administrative overhead and helps teams stay organized, accountable, and on schedule.

## Product positioning

TaskFlow is a lightweight but powerful project management platform between basic task lists and overly complex enterprise project management software.

It should be:

- Easier to use than complicated enterprise tools.
- More structured than spreadsheets.
- More collaborative than personal task lists.
- More focused than large productivity platforms.
- Visually polished and professional.

---

# 3. Problem Statement

Small agencies and freelance teams face the following problems:

### 3.1 Project information is scattered

Project information is frequently distributed across email, chat, spreadsheets, documents, and different productivity tools.

### 3.2 Responsibilities are unclear

Team members may not know who owns a task, who is responsible for a project, or what should be completed next.

### 3.3 Deadlines are difficult to monitor

Important deadlines may be missed because tasks and projects do not provide a clear overview of upcoming work.

### 3.4 Progress is difficult to measure

Agency owners and project managers lack an immediate overview of project health, task completion, overdue tasks, and workload.

### 3.5 Existing solutions can be overwhelming

Some project management platforms contain too many features, complex configurations, and unnecessary administrative workflows for small teams.

---

# 4. Goals and Objectives

## 4.1 Product goals

TaskFlow must:

1. Centralize projects and tasks.
2. Make project progress visible.
3. Make task ownership clear.
4. Simplify project and task creation.
5. Allow teams to organize tasks visually.
6. Highlight upcoming and overdue deadlines.
7. Provide meaningful productivity analytics.
8. Offer a clean, intuitive user experience.
9. Support multiple users within a workspace.
10. Provide a secure and reliable application foundation.

## 4.2 Portfolio goals

This project should demonstrate my ability to:

- Build a complete full-stack application.
- Design and implement a modern frontend.
- Create responsive layouts.
- Build reusable React components.
- Implement authentication and authorization.
- Design relational databases.
- Build CRUD operations.
- Integrate frontend and backend services.
- Implement form validation.
- Handle loading, empty, and error states.
- Secure user data.
- Implement useful dashboards and charts.
- Write maintainable TypeScript.
- Test application functionality.
- Deploy a production-ready application.

## 4.3 Success criteria

The MVP is considered successful when:

- A user can register and authenticate.
- A user can create and manage a workspace.
- A user can create projects.
- A user can create, edit, delete, assign, and track tasks.
- Tasks can be moved between workflow statuses.
- Users can search and filter tasks.
- Project progress is calculated correctly.
- Dashboard metrics reflect actual data.
- Users cannot access another workspace's private information.
- The application is responsive.
- Core flows work without errors.
- The application is deployed and publicly accessible.

---

# 5. Target Users

## Persona 1 — Agency owner

**Name:** Alex  
**Role:** Owner of a small digital agency  
**Team size:** 3–10 people

### Needs

- See all active projects.
- Monitor project health.
- Identify overdue work.
- Know what the team is working on.
- Track upcoming deadlines.
- Understand overall team productivity.

### Pain points

- Lack of visibility.
- Multiple disconnected tools.
- Missed deadlines.
- Difficult workload monitoring.

### Primary use case

Alex opens TaskFlow every morning to review the dashboard, identify projects that need attention, and check overdue tasks.

---

## Persona 2 — Project manager

**Name:** Sarah  
**Role:** Project manager

### Needs

- Create and organize projects.
- Assign tasks.
- Set deadlines and priorities.
- Monitor project progress.
- Update task statuses.
- Filter and search work.

### Pain points

- Manually tracking task progress.
- Chasing team members.
- Unclear ownership.
- Difficult task prioritization.

### Primary use case

Sarah creates a project for a client website redesign, breaks it down into tasks, assigns tasks to team members, and tracks their progress through a Kanban board.

---

## Persona 3 — Team member

**Name:** David  
**Role:** Designer or developer

### Needs

- See assigned tasks.
- Understand task requirements.
- Know deadlines.
- Update task progress.
- Access project information.
- Identify priorities.

### Pain points

- Unclear expectations.
- Tasks without owners.
- Changing deadlines.
- Difficult access to project information.

### Primary use case

David opens TaskFlow, checks his assigned tasks, completes a design task, updates its status, and adds a comment describing his progress.

---

# 6. Product Scope

## 6.1 MVP scope

The initial release will include:

- Authentication.
- Workspace management.
- Basic workspace membership and roles.
- Dashboard.
- Project management.
- Task management.
- Kanban board.
- Task assignment.
- Task priorities.
- Due dates.
- Search.
- Filters.
- Sorting.
- Project details.
- Task details.
- Basic comments.
- Activity tracking.
- Notifications.
- Analytics.
- Responsive design.
- Demo seed data.
- Deployment.

## 6.2 Future scope

Features that may be implemented after the MVP:

- Multiple workspaces per user.
- Advanced team invitation flows.
- Email notifications.
- Calendar integration.
- Time tracking.
- File attachments.
- Client portal.
- Custom workflows.
- Custom task fields.
- Recurring tasks.
- Advanced permissions.
- Slack integration.
- AI project assistant.
- AI task summaries.
- AI deadline risk detection.
- Billing and subscriptions.
- Advanced reporting.
- Mobile application.

## 6.3 Out of scope for the initial MVP

The following are intentionally excluded from Version 1:

- Native iOS and Android apps.
- Complex enterprise permission systems.
- Real-time collaborative document editing.
- Financial invoicing.
- Payroll.
- Full CRM functionality.
- Advanced resource planning.
- Complex project dependencies.
- Enterprise SSO.
- Subscription billing.
- Multi-language support.
- Client-facing portal.
- AI functionality.

These features may be added later after the core application is stable.

---

# 7. Technology Stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React

## Backend

- Next.js Server Components
- Next.js Server Actions or API routes where appropriate
- Supabase

## Database

- PostgreSQL through Supabase

## Authentication

- Supabase Auth

## Validation

- Zod

## Forms

- React Hook Form

## Charts

- Recharts

## Drag and drop

Use an appropriate maintained drag-and-drop library, such as dnd-kit, if drag-and-drop is implemented.

## Testing

- Vitest or another suitable unit-testing framework.
- React Testing Library where appropriate.
- Playwright for end-to-end testing.

## Deployment

- Vercel
- Supabase hosted backend

## Version control

- Git
- GitHub

The implementation should use stable, compatible versions of the selected technologies.

---

# 8. Application Structure

The application should contain the following primary sections:

1. Dashboard
2. Projects
3. Tasks
4. My Tasks
5. Team
6. Notifications
7. Settings

## Navigation requirements

Users should be able to navigate between sections through a persistent sidebar on desktop.

On mobile:

- Navigation should collapse into a mobile-friendly menu.
- The main content should remain readable.
- Important actions should remain accessible.
- No horizontal overflow should occur.

---

# 9. Functional Requirements

## 9.1 Authentication

### Description

Users must authenticate before accessing protected workspace data.

### Features

- Sign up.
- Login.
- Logout.
- Password reset.
- Session persistence.
- Protected routes.
- Authentication error handling.

### Requirements

**AUTH-01:** Users must be able to register using email and password.

**AUTH-02:** Users must be able to log in using valid credentials.

**AUTH-03:** Invalid credentials must produce a clear error message.

**AUTH-04:** Users must be able to log out.

**AUTH-05:** Protected pages must redirect unauthenticated users to the login page.

**AUTH-06:** Authentication sessions must persist appropriately between page refreshes.

**AUTH-07:** Users must be able to initiate password recovery.

**AUTH-08:** User authentication must be implemented securely using Supabase Auth.

---

## 9.2 Workspace management

### Description

A workspace represents an agency or team environment.

Each workspace contains its projects, tasks, members, and activity.

### Features

- Create workspace.
- View workspace.
- Edit workspace name.
- Workspace member management.
- Workspace role management.

### Initial workspace roles

**Owner**

- Full workspace access.
- Manage workspace settings.
- Manage members.
- Create, update, and delete projects.
- Manage tasks.

**Admin**

- Manage projects and tasks.
- Manage workspace members where permitted.
- Access workspace settings where permitted.

**Member**

- View accessible projects.
- Create and update tasks.
- Update assigned tasks.
- Participate in comments.

### Requirements

**WORK-01:** An authenticated user must have access to a workspace.

**WORK-02:** A workspace must have a unique identifier.

**WORK-03:** Workspace data must be isolated from other workspaces.

**WORK-04:** Workspace owners must be able to manage workspace information.

**WORK-05:** Workspace membership must be represented in the database.

**WORK-06:** Permissions must be enforced on the server and database, not only in the UI.

For the MVP, the onboarding flow may automatically create a workspace for a newly registered user.

---

## 9.3 Dashboard

### Description

The dashboard provides a high-level overview of workspace activity.

### Dashboard sections

#### A. Welcome section

Display:

- User's name.
- Welcome message.
- Current date.
- Quick action to create a project.
- Quick action to create a task.

#### B. Summary cards

Display:

- Total active projects.
- Total tasks.
- Completed tasks.
- Overdue tasks.

#### C. Task completion overview

Display task completion statistics.

Possible visualization:

- Completed.
- In progress.
- To do.
- In review.

#### D. Project overview

Display active projects with:

- Project name.
- Project status.
- Progress percentage.
- Deadline.
- Project owner.

#### E. Upcoming deadlines

Display tasks with approaching due dates.

#### F. Recent activity

Display recent workspace actions, such as:

- Project created.
- Task created.
- Task completed.
- Task assigned.
- Deadline updated.
- Comment added.

### Requirements

**DASH-01:** Dashboard metrics must be calculated from actual workspace data.

**DASH-02:** The dashboard must show useful empty states when the workspace has no projects or tasks.

**DASH-03:** Dashboard data must not include data from another workspace.

**DASH-04:** Dashboard sections must be responsive.

**DASH-05:** The user must be able to navigate from summary cards to relevant filtered data.

---

## 9.4 Project management

### Description

Projects represent client engagements, campaigns, internal initiatives, or deliverables.

### Project properties

Each project must contain:

- Project ID.
- Name.
- Description.
- Status.
- Start date.
- Due date.
- Owner.
- Workspace ID.
- Created date.
- Updated date.
- Optional project color.

### Project statuses

- Planning.
- Active.
- On hold.
- Completed.
- Archived.

### Features

- View projects.
- Create projects.
- Edit projects.
- Delete projects.
- Archive projects.
- Search projects.
- Filter projects.
- Sort projects.
- View project details.
- View project progress.
- View project tasks.

### Project list views

The projects page should support:

- Grid view.
- List view.

### Project cards

Each project card should display:

- Project name.
- Brief description.
- Status badge.
- Progress bar.
- Task completion count.
- Deadline.
- Owner or team.
- Optional project color.

### Requirements

**PROJ-01:** Users must be able to create a project.

**PROJ-02:** Project name is required.

**PROJ-03:** Project due date cannot precede its start date.

**PROJ-04:** Users must be able to edit project information.

**PROJ-05:** Users must be able to delete a project after confirmation.

**PROJ-06:** Project deletion must handle related tasks consistently.

**PROJ-07:** Projects must belong to a workspace.

**PROJ-08:** Project progress must be calculated using task completion.

**PROJ-09:** Users must be able to open a project detail page.

**PROJ-10:** Users must be able to search projects by name.

**PROJ-11:** Users must be able to filter projects by status.

**PROJ-12:** Users must be able to sort projects by name, created date, and deadline.

---

## 9.5 Project details

### Description

The project detail page provides a centralized view of a specific project.

### Page sections

#### Project header

Display:

- Project name.
- Description.
- Status.
- Project owner.
- Deadline.
- Edit action.
- Delete or archive action.

#### Project progress

Display:

- Total tasks.
- Completed tasks.
- Remaining tasks.
- Completion percentage.

#### Project task list

Display all tasks belonging to the project.

Users should be able to:

- Create a task.
- Edit a task.
- Update task status.
- Filter tasks.
- Sort tasks.
- Open task details.

#### Project activity

Display activity associated with the project.

### Requirements

**PDETAIL-01:** Users must only access projects they are authorized to view.

**PDETAIL-02:** Project task lists must reflect current database state.

**PDETAIL-03:** Project progress must update when tasks change.

**PDETAIL-04:** Project details must be responsive.

---

## 9.6 Task management

### Description

Tasks represent individual pieces of work within projects.

### Task properties

Each task must contain:

- Task ID.
- Title.
- Description.
- Status.
- Priority.
- Project ID.
- Assignee.
- Creator.
- Due date.
- Created date.
- Updated date.

### Task statuses

- To Do.
- In Progress.
- In Review.
- Done.

### Task priorities

- Low.
- Medium.
- High.
- Urgent.

### Features

- Create tasks.
- Edit tasks.
- Delete tasks.
- Assign tasks.
- Change task status.
- Change priority.
- Set deadlines.
- Add descriptions.
- Search tasks.
- Filter tasks.
- Sort tasks.
- View task details.
- Add comments.

### Requirements

**TASK-01:** Task title is required.

**TASK-02:** Tasks must belong to a valid project.

**TASK-03:** Tasks must belong to the same workspace as their project.

**TASK-04:** Users must be able to update task status.

**TASK-05:** Users must be able to assign tasks to workspace members.

**TASK-06:** Users must be able to set a task priority.

**TASK-07:** Users must be able to set or remove due dates.

**TASK-08:** Users must be able to edit task information.

**TASK-09:** Users must be able to delete tasks after confirmation.

**TASK-10:** Task changes must update relevant project and dashboard metrics.

**TASK-11:** Task changes must generate relevant activity records.

**TASK-12:** Tasks must be searchable by title.

---

## 9.7 Kanban board

### Description

The Kanban board allows users to visualize task progress through workflow stages.

### Columns

1. To Do
2. In Progress
3. In Review
4. Done

### Task cards

Each card should display:

- Task title.
- Priority.
- Assignee avatar.
- Due date.
- Project name when relevant.

### Interactions

- Drag tasks between columns.
- Update task status through drag-and-drop.
- Open task details.
- Create a task from a column.
- Edit tasks.

### Requirements

**KAN-01:** Tasks must appear in the correct status column.

**KAN-02:** Dragging a task to another column must update its status.

**KAN-03:** Task movement must persist after refreshing the page.

**KAN-04:** The board must provide an alternative status-changing mechanism if drag-and-drop is unavailable.

**KAN-05:** The board must handle empty columns.

**KAN-06:** The board must remain usable on smaller screens.

---

## 9.8 My Tasks

### Description

My Tasks provides an individual view of tasks assigned to the authenticated user.

### Views

- All assigned tasks.
- Today.
- Upcoming.
- Overdue.
- Completed.

### Task list information

- Task title.
- Project.
- Status.
- Priority.
- Deadline.

### Features

- Search.
- Filter by status.
- Filter by priority.
- Filter by project.
- Sort by deadline.
- Update task status.
- Open task details.

### Requirements

**MYTASK-01:** The page must only display tasks assigned to the authenticated user.

**MYTASK-02:** Users must be able to update their task statuses.

**MYTASK-03:** Overdue tasks must be clearly identified.

**MYTASK-04:** Completed tasks must be visually distinguishable.

---

## 9.9 Search, filtering, and sorting

### Search

Search should support:

- Projects by name.
- Tasks by title.

### Filters

Projects:

- Status.
- Owner.

Tasks:

- Status.
- Priority.
- Assignee.
- Project.
- Due date.

### Sorting

Projects:

- Name.
- Created date.
- Due date.

Tasks:

- Due date.
- Priority.
- Created date.
- Title.

### Requirements

**SEARCH-01:** Search and filters must work together.

**SEARCH-02:** Search must not return unauthorized data.

**SEARCH-03:** The interface must provide a clear way to reset filters.

**SEARCH-04:** Search and filtering must remain usable on mobile.

---

## 9.10 Team management

### Description

The team page provides visibility into workspace members.

### Features

- View workspace members.
- Display member name.
- Display member email.
- Display role.
- Display avatar or initials.
- View assigned tasks.
- View member activity where appropriate.

### MVP invitation approach

For the initial MVP, workspace membership may be seeded or created through a simple invitation workflow.

A production-quality invitation system can be introduced later.

### Requirements

**TEAM-01:** Users must only view members of their authorized workspace.

**TEAM-02:** Each workspace member must have a role.

**TEAM-03:** Task assignment must be limited to valid workspace members.

**TEAM-04:** Member information must be displayed consistently.

---

## 9.11 Comments

### Description

Comments provide basic collaboration on tasks.

### Features

- Add a comment.
- View comments.
- Display author.
- Display creation date.
- Display comment content.

### Requirements

**COMMENT-01:** Comments must belong to a task.

**COMMENT-02:** Comments must be associated with an authenticated user.

**COMMENT-03:** Users must only comment on tasks they are authorized to access.

**COMMENT-04:** Comments must be displayed in chronological order.

**COMMENT-05:** Empty comments must not be allowed.

---

## 9.12 Activity log

### Description

The activity log provides a history of important workspace actions.

### Activity types

- Project created.
- Project updated.
- Project archived.
- Task created.
- Task updated.
- Task completed.
- Task assigned.
- Task status changed.
- Task deadline changed.
- Comment added.

### Activity properties

- Activity ID.
- Workspace ID.
- User ID.
- Action type.
- Entity type.
- Entity ID.
- Description.
- Timestamp.

### Requirements

**ACT-01:** Important changes must create activity records.

**ACT-02:** Activity records must be associated with a workspace.

**ACT-03:** Activity must be displayed newest-first.

**ACT-04:** Activity must not expose information from other workspaces.

---

## 9.13 Notifications

### Description

Notifications inform users about relevant workspace activity.

### MVP notifications

- Task assigned to user.
- Task deadline approaching.
- Task overdue.
- Task status changed where relevant.

### Notification properties

- Notification ID.
- User ID.
- Workspace ID.
- Type.
- Title.
- Message.
- Related entity.
- Read status.
- Created date.

### Features

- Notification list.
- Unread indicator.
- Mark notification as read.
- Mark all as read.

### Requirements

**NOTIF-01:** Users must only see their own notifications.

**NOTIF-02:** Users must be able to mark notifications as read.

**NOTIF-03:** Unread notifications must be visually distinguishable.

**NOTIF-04:** Notifications must link to relevant tasks or projects where applicable.

---

## 9.14 Settings

### Workspace settings

- Workspace name.
- Workspace details.
- Workspace members.
- Workspace roles.

### User settings

- Full name.
- Email display.
- Avatar.
- Password management through authentication.

### Requirements

**SET-01:** Users must only modify settings they are authorized to modify.

**SET-02:** Workspace settings must be protected by permissions.

**SET-03:** Settings changes must persist.

---

# 10. User Journeys

## Journey 1 — New user onboarding

1. User opens TaskFlow.
2. User selects Sign Up.
3. User enters name, email, and password.
4. User submits registration form.
5. Application validates the information.
6. Supabase creates the authenticated user.
7. Application creates or initializes a workspace.
8. User is redirected to the dashboard.
9. Dashboard displays onboarding guidance and empty states.
10. User creates their first project.

### Expected result

The user can enter the application and begin managing work without unnecessary configuration.

---

## Journey 2 — Create a project

1. User opens Projects.
2. User clicks Create Project.
3. A project creation form appears.
4. User enters project name.
5. User enters project description.
6. User selects a status.
7. User selects a start date and due date.
8. User submits the form.
9. The project is saved.
10. The project appears in the project list.
11. User opens the project detail page.

### Expected result

The project is created successfully and appears in all relevant views.

---

## Journey 3 — Create and assign a task

1. User opens a project.
2. User clicks Add Task.
3. User enters task title.
4. User enters description.
5. User selects priority.
6. User selects assignee.
7. User selects due date.
8. User selects initial status.
9. User saves the task.
10. The task appears in the project task list.
11. The task appears on the Kanban board.
12. The task appears in the assignee's My Tasks page.

### Expected result

The task is correctly associated with the project and assignee.

---

## Journey 4 — Complete a task

1. User opens the Kanban board.
2. User identifies a task in In Progress.
3. User moves the task to In Review.
4. User updates the task after review.
5. User moves the task to Done.
6. The task completion state persists.
7. Project progress updates.
8. Dashboard metrics update.
9. Activity history records the change.

### Expected result

The workflow change is reflected throughout the application.

---

## Journey 5 — Monitor project health

1. Agency owner opens Dashboard.
2. Owner reviews active project count.
3. Owner checks overdue tasks.
4. Owner reviews upcoming deadlines.
5. Owner identifies a project with low completion.
6. Owner opens project details.
7. Owner reviews incomplete tasks.
8. Owner takes action by reassigning or reprioritizing work.

### Expected result

The dashboard provides useful actionable information.

---

# 11. User Interface Requirements

## 11.1 Overall design

The UI must communicate:

- Professionalism.
- Simplicity.
- Clarity.
- Reliability.
- Productivity.

## 11.2 Design inspiration

Reference products:

- Linear.
- Notion.
- ClickUp.
- Asana.

These are references for quality and UX patterns, not products to copy directly.

## 11.3 Layout

### Desktop

- Fixed or collapsible sidebar.
- Main content area.
- Consistent header.
- Contextual actions.
- Comfortable content width.
- Clear hierarchy.

### Mobile

- Responsive navigation.
- Collapsible menu.
- Mobile-friendly forms.
- Appropriate touch targets.
- Responsive cards and tables.
- Horizontal scrolling only where intentional.

## 11.4 Visual design

The interface should use:

- Neutral backgrounds.
- Subtle borders.
- Consistent radius.
- Restrained shadows.
- Consistent spacing.
- Clear typography.
- Meaningful color usage.
- Distinct status colors.
- Priority indicators.

## 11.5 Interaction states

All interactive elements must have:

- Hover state.
- Focus state.
- Active state.
- Disabled state where relevant.

Forms must have:

- Validation messages.
- Loading state.
- Success feedback.
- Error feedback.

Pages must have:

- Loading states.
- Empty states.
- Error states.

## 11.6 Accessibility

The application should:

- Use semantic HTML.
- Support keyboard navigation.
- Provide visible focus indicators.
- Use labels for inputs.
- Avoid relying on color alone.
- Provide accessible descriptions where appropriate.
- Maintain reasonable contrast.
- Support screen-reader-friendly controls.

---

# 12. Database Requirements

The database must support workspace isolation and relational integrity.

## Core tables

### profiles

Stores user profile information.

Fields:

- id
- full_name
- avatar_url
- created_at
- updated_at

The profile ID should correspond to the authenticated user ID.

### workspaces

Stores workspace information.

Fields:

- id
- name
- created_by
- created_at
- updated_at

### workspace_members

Stores workspace membership and roles.

Fields:

- id
- workspace_id
- user_id
- role
- joined_at

### projects

Fields:

- id
- workspace_id
- name
- description
- status
- start_date
- due_date
- owner_id
- color
- created_at
- updated_at

### tasks

Fields:

- id
- workspace_id
- project_id
- title
- description
- status
- priority
- assignee_id
- created_by
- due_date
- created_at
- updated_at

### task_comments

Fields:

- id
- workspace_id
- task_id
- user_id
- content
- created_at
- updated_at

### activities

Fields:

- id
- workspace_id
- user_id
- action
- entity_type
- entity_id
- description
- created_at

### notifications

Fields:

- id
- workspace_id
- user_id
- type
- title
- message
- entity_type
- entity_id
- read_at
- created_at

## Database rules

- Use UUIDs for primary identifiers.
- Use foreign keys.
- Use timestamps.
- Create appropriate indexes.
- Validate relationships.
- Prevent invalid workspace relationships.
- Use database constraints where appropriate.
- Implement Row Level Security.
- Ensure users cannot access unauthorized workspace records.
- Use consistent naming conventions.
- Avoid redundant data where possible.

---

# 13. Business Rules

## Projects

- Every project belongs to a workspace.
- Every project has a name.
- Project due date cannot be before its start date.
- Projects may contain multiple tasks.
- Archived projects are excluded from active project metrics.
- Completed projects should not be counted as active.

## Tasks

- Every task belongs to a project.
- Every task belongs to a workspace.
- Task workspace must match project workspace.
- A task may have one assignee.
- The assignee must be a valid workspace member.
- A task may have no due date.
- A task may have no assignee.
- A task must have a valid status.
- A task must have a valid priority.

## Task completion

- Status Done means completed.
- Tasks in Done are counted as completed.
- Tasks in other statuses are not counted as completed.

## Project progress

Project completion percentage:

Completed tasks divided by total tasks multiplied by 100.

If a project contains zero tasks, progress is 0%.

## Overdue tasks

A task is overdue when:

- It has a due date.
- Its due date is before the current date.
- Its status is not Done.

## Upcoming tasks

Tasks due within the next seven days should be considered upcoming.

## Workspace security

A user must be a workspace member to access workspace data.

---

# 14. Analytics Definitions

Analytics must be based on real database records.

## Active projects

Projects whose status is Active.

## Total tasks

All non-deleted tasks belonging to the workspace.

## Completed tasks

Tasks whose status is Done.

## Overdue tasks

Tasks whose due date has passed and status is not Done.

## Completion rate

Completed tasks divided by total tasks.

If there are no tasks, completion rate is 0%.

## Project completion

Completed tasks within a project divided by all tasks within that project.

If the project contains no tasks, progress is 0%.

## Task status distribution

Counts of tasks grouped by status.

## Task priority distribution

Counts of tasks grouped by priority.

## Upcoming deadlines

Tasks due between the current date and the next seven days, excluding completed tasks.

---

# 15. Security Requirements

Security must be treated as a core product requirement.

## Authentication

- Use Supabase Auth.
- Never store plaintext passwords.
- Protect authenticated routes.
- Handle session expiration.

## Authorization

- Validate user permissions server-side.
- Do not rely on frontend visibility to enforce permissions.
- Ensure workspace membership is checked.

## Database security

- Enable Row Level Security on protected tables.
- Create appropriate policies.
- Validate relationships between workspaces, projects, tasks, and members.
- Prevent cross-workspace access.

## Secrets

- Never commit secret keys.
- Never expose service-role keys in client-side code.
- Store sensitive configuration in environment variables.
- Keep `.env.local` out of Git.

## Input validation

- Validate form inputs.
- Validate data server-side.
- Prevent invalid relationships.
- Handle unexpected inputs.

## Destructive actions

- Require confirmation before deleting projects or tasks.
- Handle errors appropriately.
- Avoid irreversible operations without clear user confirmation.

---

# 16. Non-Functional Requirements

## Performance

- Pages should load quickly.
- Avoid unnecessary client-side rendering.
- Avoid unnecessary database queries.
- Use pagination or reasonable limits for large lists.
- Optimize images where applicable.
- Prevent unnecessary re-renders.

## Reliability

- Handle network errors.
- Handle database errors.
- Handle failed form submissions.
- Provide meaningful feedback.
- Avoid losing user-entered information unnecessarily.

## Maintainability

- Use reusable components.
- Use clear folder structures.
- Use consistent naming.
- Separate business logic from presentation.
- Avoid oversized components.
- Maintain strict TypeScript.

## Scalability

The architecture should support future:

- Additional workspaces.
- More members.
- More projects.
- More tasks.
- Additional integrations.
- New features.

## Responsiveness

The application should be usable at:

- Desktop widths.
- Tablet widths.
- Mobile widths.

## Browser support

Support modern browsers including:

- Chrome.
- Edge.
- Firefox.
- Safari.

---

# 17. MVP Acceptance Criteria

The MVP is considered ready when all the following conditions are satisfied.

## Authentication

- [ ] Registration works.
- [ ] Login works.
- [ ] Logout works.
- [ ] Password recovery is available.
- [ ] Protected pages are inaccessible without authentication.

## Workspace

- [ ] Workspace is created or initialized.
- [ ] Workspace information can be edited.
- [ ] Membership is represented correctly.
- [ ] Roles are enforced.

## Dashboard

- [ ] Metrics reflect database data.
- [ ] Project overview is displayed.
- [ ] Task statistics are displayed.
- [ ] Upcoming deadlines are displayed.
- [ ] Overdue tasks are displayed.
- [ ] Recent activity is displayed.
- [ ] Empty states are implemented.

## Projects

- [ ] Projects can be created.
- [ ] Projects can be edited.
- [ ] Projects can be deleted.
- [ ] Projects can be archived.
- [ ] Project search works.
- [ ] Project filtering works.
- [ ] Project sorting works.
- [ ] Project detail page works.
- [ ] Progress is calculated correctly.

## Tasks

- [ ] Tasks can be created.
- [ ] Tasks can be edited.
- [ ] Tasks can be deleted.
- [ ] Tasks can be assigned.
- [ ] Tasks can be prioritized.
- [ ] Tasks can have due dates.
- [ ] Tasks can be searched.
- [ ] Tasks can be filtered.
- [ ] Tasks can be sorted.

## Kanban

- [ ] All task statuses are represented.
- [ ] Tasks appear in correct columns.
- [ ] Status can be changed.
- [ ] Changes persist.
- [ ] Empty columns work.

## My Tasks

- [ ] Assigned tasks are displayed.
- [ ] Tasks can be filtered.
- [ ] Tasks can be sorted.
- [ ] Overdue tasks are identified.

## Team

- [ ] Workspace members are displayed.
- [ ] Roles are displayed.
- [ ] Task assignments work.

## Comments

- [ ] Comments can be added.
- [ ] Comments are displayed.
- [ ] Comment authors are displayed.
- [ ] Unauthorized access is prevented.

## Activity

- [ ] Important actions generate activity.
- [ ] Activity is displayed chronologically.
- [ ] Activity respects workspace security.

## Notifications

- [ ] Notifications are displayed.
- [ ] Read status works.
- [ ] Users only access their notifications.

## Quality

- [ ] Responsive UI works.
- [ ] Loading states exist.
- [ ] Empty states exist.
- [ ] Error states exist.
- [ ] Validation exists.
- [ ] Linting passes.
- [ ] Type checking passes.
- [ ] Critical workflows are tested.
- [ ] Production deployment works.

---

# 18. Development Milestones

## Milestone 1 — Foundation

Deliverables:

- Next.js project.
- TypeScript configuration.
- Tailwind configuration.
- shadcn/ui.
- Git setup.
- Project structure.
- Environment configuration.

## Milestone 2 — Design system and layout

Deliverables:

- Sidebar.
- Header.
- Main layout.
- Navigation.
- Responsive behavior.
- UI primitives.
- Design tokens.

## Milestone 3 — Dashboard

Deliverables:

- Dashboard layout.
- Summary cards.
- Project overview.
- Analytics charts.
- Upcoming deadlines.
- Recent activity.

Initially, the dashboard may use mock data while the UI is developed, but mock data must be clearly separated from real backend data and replaced before MVP completion.

## Milestone 4 — Projects

Deliverables:

- Project list.
- Project creation.
- Project editing.
- Project deletion.
- Project detail page.
- Project filtering and search.

## Milestone 5 — Tasks

Deliverables:

- Task CRUD.
- Task assignment.
- Task status.
- Task priority.
- Due dates.
- Task details.
- Search and filtering.

## Milestone 6 — Kanban and My Tasks

Deliverables:

- Kanban board.
- Status columns.
- Drag-and-drop.
- My Tasks page.
- Deadline views.

## Milestone 7 — Backend integration

Deliverables:

- Supabase configuration.
- Database schema.
- Authentication.
- Database operations.
- Workspace isolation.
- RLS policies.
- Seed data.

## Milestone 8 — Collaboration

Deliverables:

- Workspace members.
- Comments.
- Activity log.
- Notifications.

## Milestone 9 — Testing and polish

Deliverables:

- Unit tests.
- Integration tests where appropriate.
- End-to-end tests.
- Bug fixes.
- Responsive polish.
- Accessibility review.

## Milestone 10 — Deployment and portfolio

Deliverables:

- Production deployment.
- GitHub repository.
- README.
- Screenshots.
- Demo video.
- Portfolio case study.

---

# 19. Testing Strategy

## Unit tests

Test:

- Validation schemas.
- Project progress calculation.
- Task overdue calculation.
- Completion rate.
- Filtering logic.
- Sorting logic.
- Permission-related utility functions.

## Integration tests

Test:

- Project creation.
- Task creation.
- Task assignment.
- Project/task relationship.
- Task updates.
- Dashboard metric calculation.
- Comment creation.
- Workspace membership logic.

## End-to-end tests

Critical workflows:

1. Sign up.
2. Create workspace.
3. Create project.
4. Create task.
5. Assign task.
6. Update task status.
7. Move task through Kanban.
8. View task in My Tasks.
9. Complete task.
10. Confirm dashboard metrics update.

## Security tests

Verify:

- User A cannot access User B's workspace.
- User A cannot access User B's tasks without authorization.
- User A cannot modify another workspace's projects.
- Non-authorized users cannot modify workspace settings.
- Task assignments cannot reference invalid members.

---

# 20. Demo Data

TaskFlow should include realistic demonstration data for the portfolio demo.

## Example workspace

**Workspace:** Pixel Studio

## Example projects

### Website Redesign

Status: Active

Tasks:

- Audit existing website.
- Create wireframes.
- Design homepage.
- Develop responsive layout.
- Implement navigation.
- QA testing.

### Brand Identity

Status: Active

Tasks:

- Brand discovery.
- Moodboard.
- Logo concepts.
- Brand guidelines.
- Final assets.

### Social Media Campaign

Status: Planning

Tasks:

- Campaign strategy.
- Content calendar.
- Creative assets.
- Scheduling.

### Mobile App Landing Page

Status: Completed

Tasks:

- Research.
- UI design.
- Development.
- QA.
- Launch.

## Demo requirements

- Use realistic names.
- Use realistic task descriptions.
- Use different statuses.
- Use different priorities.
- Use a mixture of completed and incomplete tasks.
- Include overdue and upcoming tasks.
- Make analytics meaningful.
- Do not use fake data in the production experience unless it is explicitly part of a demo workspace.

---

# 21. Portfolio Presentation

TaskFlow should be presented as a professional portfolio project.

## Portfolio title

**TaskFlow — Project Management SaaS for Small Agencies**

## Portfolio description

TaskFlow is a full-stack project management platform built for small digital agencies to organize projects, collaborate with team members, manage task workflows, monitor deadlines, and track productivity.

## Technical highlights

- Next.js App Router.
- TypeScript.
- Responsive SaaS dashboard.
- Supabase authentication.
- PostgreSQL database.
- Row Level Security.
- CRUD operations.
- Kanban task workflow.
- Dashboard analytics.
- Search and filtering.
- Form validation.
- Reusable UI architecture.
- Automated testing.
- Vercel deployment.

## Portfolio deliverables

- Live demo.
- GitHub repository.
- README.
- Screenshots.
- Short demo video.
- Case study.
- Technical architecture overview.
- Feature list.

---

# 22. Definition of Done

A feature is not considered complete simply because its UI has been created.

A feature is complete when:

1. The intended functionality works.
2. The implementation follows the project's architecture.
3. Validation is implemented where necessary.
4. Errors are handled.
5. Loading states are handled.
6. Empty states are handled.
7. Responsive behavior is considered.
8. Authorization is implemented where required.
9. Tests are added where appropriate.
10. Linting and type checking pass.
11. The feature has been reviewed.
12. The user understands the important implementation decisions.

---

# 23. Product Priorities

## P0 — Must have

- Authentication.
- Workspace.
- Dashboard.
- Projects.
- Tasks.
- Task statuses.
- Task priorities.
- Assignments.
- Due dates.
- Project details.
- Kanban.
- My Tasks.
- Search.
- Filtering.
- Responsive UI.
- Database security.
- Deployment.

## P1 — Should have

- Team page.
- Comments.
- Activity log.
- Notifications.
- Project archiving.
- Analytics improvements.
- Grid and list views.
- Better onboarding.

## P2 — Could have

- Time tracking.
- Calendar.
- File attachments.
- Recurring tasks.
- AI assistant.
- Integrations.
- Advanced permissions.
- Client portal.
- Billing.

---

# 24. Final Product Principle

TaskFlow should be developed as a real software product, not as a collection of disconnected pages.

Every feature should:

- Solve a clear user problem.
- Have a consistent user experience.
- Be technically maintainable.
- Be properly validated.
- Respect security.
- Integrate with the rest of the application.
- Be tested.
- Be documented.

The MVP should prioritize a polished, reliable core experience over a large number of unfinished features.

The primary objective is to build a project management SaaS application that is genuinely functional, technically sound, visually professional, and strong enough to demonstrate full-stack software engineering skills to potential freelance clients.
