import { redirect } from "next/navigation";

// "/" has no content of its own yet. Once auth exists (Phase 6) this becomes:
// signed in → /dashboard, signed out → /login.
export default function HomePage() {
  redirect("/dashboard");
}
