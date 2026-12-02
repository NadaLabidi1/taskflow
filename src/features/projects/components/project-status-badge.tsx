import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/types/domain";

// Colour sits on the dot; the label stays in text colour (readable in both themes).
const DOT: Record<ProjectStatus, string> = {
  planning: "bg-sky-500",
  active: "bg-primary",
  on_hold: "bg-amber-500",
  completed: "bg-muted-foreground",
  archived: "bg-muted-foreground/40",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal text-muted-foreground">
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[status])} />
      {PROJECT_STATUS_LABELS[status]}
    </Badge>
  );
}
