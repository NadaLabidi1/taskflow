import { FolderX } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

// Shown for a project that doesn't exist, was deleted, or belongs to another
// workspace. Same message in every case, on purpose: telling them apart would
// reveal which ids exist in other workspaces (PDETAIL-01).
export default function ProjectNotFound() {
  return (
    <Empty className="min-h-80 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderX aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Project not found</EmptyTitle>
        <EmptyDescription>It may have been deleted, or the link may be wrong.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link href="/projects" className={buttonVariants({ variant: "outline" })}>
          Back to projects
        </Link>
      </EmptyContent>
    </Empty>
  );
}
