import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  /** Page-level actions, e.g. a "New project" button. */
  actions?: ReactNode;
};

// Consistent title block at the top of every page. The title uses the dealt
// display settings: weight 500, tight tracking, a slightly narrower width.
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.75rem] leading-tight font-medium tracking-[-0.028em] [font-stretch:96%]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
