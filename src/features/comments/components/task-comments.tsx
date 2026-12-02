"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addComment, deleteComment } from "@/features/comments/actions";
import { COMMENT_MAX_LENGTH } from "@/features/comments/schemas";
import { formatTimeAgo } from "@/lib/dates";
import type { Comment, Member } from "@/types/domain";

export type CommentItem = {
  comment: Comment;
  /** Null if the author has left the workspace. */
  author: Member | null;
  /** UI hint: own comment, or the viewer is an owner/admin. RLS decides. */
  canDelete: boolean;
};

function CommentRow({ item, now }: { item: CommentItem; now: Date }) {
  const { comment, author, canDelete } = item;
  const [deleting, startDelete] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const edited = comment.updatedAt !== comment.createdAt;

  return (
    <li className="flex gap-3">
      {author ? (
        <MemberAvatar member={author} />
      ) : (
        <span aria-hidden className="size-7 shrink-0 rounded-full bg-muted" />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-medium">{author?.name ?? "A former member"}</span>
          <time dateTime={comment.createdAt} className="text-xs text-muted-foreground">
            {formatTimeAgo(comment.createdAt, now)}
            {edited && " · edited"}
          </time>
          {canDelete && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-auto text-muted-foreground"
              aria-label="Delete comment"
              disabled={deleting}
              onClick={() =>
                startDelete(async () => {
                  setError(null);
                  const result = await deleteComment(comment.id);
                  if (!result.ok) setError(result.error);
                })
              }
            >
              <Trash2 aria-hidden />
            </Button>
          )}
        </p>
        {/* Plain text with line breaks kept; never rendered as HTML. */}
        <p className="mt-0.5 text-sm break-words whitespace-pre-wrap">{comment.content}</p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * The comment thread on a task page: oldest first, like a conversation
 * (COMMENT-04), with the box to add one at the end.
 */
export function TaskComments({ taskId, items, now }: { taskId: string; items: CommentItem[]; now: Date }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [posting, startPosting] = useTransition();

  // onSubmit, not <form action>: React 19 clears a form after an action runs,
  // even when posting failed, which would throw away what was typed.
  function post(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = String(new FormData(event.currentTarget).get("content") ?? "");
    if (!content.trim()) {
      setError("Write something before posting.");
      return;
    }
    setError(null);
    startPosting(async () => {
      const result = await addComment({ taskId, content });
      if (!result.ok) {
        setError(result.fieldErrors?.content?.[0] ?? result.error);
        return;
      }
      formRef.current?.reset();
    });
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
      ) : (
        <ol className="space-y-4">
          {items.map((item) => (
            <CommentRow key={item.comment.id} item={item} now={now} />
          ))}
        </ol>
      )}

      <form
        ref={formRef}
        onSubmit={post}
        className="grid gap-2"
        onKeyDown={(event) => {
          // Ctrl/Cmd+Enter posts, the usual shortcut in comment boxes.
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            formRef.current?.requestSubmit();
          }
        }}
      >
        <label htmlFor="new-comment" className="sr-only">
          Add a comment
        </label>
        <Textarea
          id="new-comment"
          name="content"
          rows={3}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder="Add a comment… (Ctrl+Enter to post)"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "new-comment-error" : undefined}
          readOnly={posting}
        />
        {error && (
          <p id="new-comment-error" role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="sm" className="justify-self-end" disabled={posting}>
          {posting ? "Posting…" : "Comment"}
        </Button>
      </form>
    </div>
  );
}
