"use client";

import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { FormMessage } from "@/components/forms/form-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteProject, setProjectArchived } from "@/features/projects/actions";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import type { Member, Project } from "@/types/domain";

/**
 * The project header's management buttons. Only rendered for owners and
 * admins, but that's a convenience: every action re-checks on the server.
 */
export function ProjectActions({
  project,
  members,
  taskCount,
}: {
  project: Project;
  members: Member[];
  taskCount: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [archiving, startArchive] = useTransition();
  const [deleting, startDelete] = useTransition();
  const archived = project.status === "archived";

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <ProjectFormDialog
          project={project}
          members={members}
          trigger={
            <Button variant="outline">
              <Pencil aria-hidden />
              Edit
            </Button>
          }
        />

        <Button
          variant="outline"
          disabled={archiving}
          onClick={() =>
            startArchive(async () => {
              setError(null);
              const result = await setProjectArchived(project.id, !archived);
              if (!result.ok) setError(result.error);
            })
          }
        >
          {archived ? <ArchiveRestore aria-hidden /> : <Archive aria-hidden />}
          {archiving ? (archived ? "Restoring…" : "Archiving…") : archived ? "Restore" : "Archive"}
        </Button>

        {/* PROJ-05: deleting asks first and says exactly what goes with it. */}
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button variant="destructive">
                <Trash2 aria-hidden />
                Delete
              </Button>
            }
          />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{project.name}”?</AlertDialogTitle>
              <AlertDialogDescription>
                {taskCount === 0
                  ? "The project will be permanently deleted."
                  : `The project and its ${taskCount} ${taskCount === 1 ? "task" : "tasks"}, with their comments, will be permanently deleted.`}{" "}
                This can&apos;t be undone. To keep it out of the way instead, archive it.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleting}
                onClick={() =>
                  startDelete(async () => {
                    setError(null);
                    // On success the action redirects to /projects.
                    const result = await deleteProject(project.id);
                    if (result && !result.ok) setError(result.error);
                  })
                }
              >
                {deleting ? "Deleting…" : "Delete project"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}
