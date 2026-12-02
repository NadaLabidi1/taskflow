import type { Member } from "@/types/domain";
import { cn } from "@/lib/utils";

/** Initials avatar. Uploaded photos (profiles.avatar_url) come with profile editing. */
export function MemberAvatar({ member, className }: { member: Member; className?: string }) {
  return (
    <span
      title={member.name}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[0.6875rem] font-medium text-secondary-foreground ring-1 ring-border",
        className,
      )}
    >
      <span aria-hidden>{member.initials}</span>
      <span className="sr-only">{member.name}</span>
    </span>
  );
}
