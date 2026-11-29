import { redirect } from "next/navigation";

// "/" has no content of its own. Signed-out visitors never get here: proxy.ts
// sends them to /login first.
export default function HomePage() {
  redirect("/dashboard");
}
