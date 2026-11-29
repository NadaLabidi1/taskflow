import { MemberAvatar } from "@/components/member-avatar";
import type { Member } from "@/types/domain";

/** Overlapping avatars, "+N" past the limit. Names stay readable to screen readers. */
export function MemberStack({ members, max = 4 }: { members: Member[]; max?: number }) {
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;
  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((m) => (
        <MemberAvatar key={m.id} member={m} className="size-6 text-[0.625rem] ring-2 ring-card" />
      ))}
      {rest > 0 && (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-[0.625rem] font-medium text-muted-foreground ring-2 ring-card">
          +{rest}
        </span>
      )}
    </div>
  );
}
