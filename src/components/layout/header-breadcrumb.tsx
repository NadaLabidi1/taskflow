"use client";

import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { findNavItem } from "@/config/navigation";

// Shows the current top-level section. Deeper levels (e.g. a project's name)
// need data, so they'll be added by those pages in Phase 4.
export function HeaderBreadcrumb() {
  const section = findNavItem(usePathname());
  if (!section) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbPage>{section.title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
