import { cn } from "@/lib/utils";

// Brand mark: a rounded cobalt tile with a check-flow glyph. Inline SVG so it
// inherits color tokens and needs no network request.
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4.5" fill="none">
        <path
          d="M5 7.5h8M5 12h5.5M5 16.5h8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="m14.5 12 2.25 2.25L20.5 10"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
