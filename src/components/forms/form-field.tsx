import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FormFieldProps = Omit<React.ComponentProps<typeof Input>, "id" | "name"> & {
  name: string;
  label: string;
  /** Help text under the input, read by screen readers with the label. */
  hint?: string;
  /** Server-side validation messages for this field. */
  errors?: string[];
};

/**
 * A labelled input with accessible hint and error wiring: the label is tied
 * to the input, and hint/errors are announced through aria-describedby. On
 * error, aria-invalid turns the border red and tells assistive tech.
 */
export function FormField({ name, label, hint, errors, className, ...inputProps }: FormFieldProps) {
  const id = `field-${name}`;
  const hasErrors = Boolean(errors?.length);
  // The hint is replaced by the errors, so only reference what's on screen.
  const hintId = hint && !hasErrors ? `${id}-hint` : undefined;
  const errorId = hasErrors ? `${id}-error` : undefined;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        name={name}
        aria-invalid={hasErrors || undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className="h-9 pointer-coarse:h-11"
        {...inputProps}
      />
      {hintId && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {errorId && (
        <ul id={errorId} className="space-y-0.5 text-xs text-destructive">
          {errors!.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A message for the whole form: errors are announced immediately, success politely. */
export function FormMessage({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        tone === "error" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-foreground",
      )}
    >
      {children}
    </p>
  );
}
