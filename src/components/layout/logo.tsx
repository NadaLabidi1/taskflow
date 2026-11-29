import { cn } from "@/lib/utils";

// Brand mark: the "stack" mark (dealt by the taste skill) — three bars getting
// shorter, like a task list being worked down. Inline SVG in the accent colour,
// so it needs no network request and follows the tokens.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-5 shrink-0 fill-primary", className)}
    >
      <rect x="2" y="2.5" width="20" height="5.5" rx="2.75" />
      <rect x="2" y="9.25" width="14" height="5.5" rx="2.75" opacity="0.7" />
      <rect x="2" y="16" width="8" height="5.5" rx="2.75" opacity="0.45" />
    </svg>
  );
}
