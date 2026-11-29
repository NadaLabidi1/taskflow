"use client";

import { useEffect } from "react";

import { useTheme } from "@/components/theme/use-theme";
import { applyTheme } from "@/lib/theme";

/** Keeps <html> in step when the preference is "system" and the OS theme
 *  changes, or when another tab changes the preference. Renders nothing. */
export function ThemeSync() {
  const { preference } = useTheme();

  useEffect(() => {
    applyTheme(preference);
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  return null;
}
