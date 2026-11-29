"use client";

import { Monitor, Moon, Sun } from "lucide-react";

import { useTheme } from "@/components/theme/use-theme";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string; hint: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", hint: "Always light", icon: Sun },
  { value: "dark", label: "Dark", hint: "Always dark", icon: Moon },
  { value: "system", label: "System", hint: "Follow this device", icon: Monitor },
];

// Real radio inputs (keyboard: arrow keys move between options). The same
// preference as the profile menu — changing one updates the other.
export function ThemeChooser() {
  const { preference, setPreference } = useTheme();

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {OPTIONS.map(({ value, label, hint, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors duration-(--dur-in) ease-(--ease-ui) has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              preference === value ? "border-primary bg-primary/5" : "hover:bg-muted/60",
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={preference === value}
              onChange={() => setPreference(value)}
              className="sr-only"
            />
            <Icon aria-hidden className={cn("size-4", preference === value ? "text-primary" : "text-muted-foreground")} />
            <span className="grid">
              <span className="text-sm font-medium">{label}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
