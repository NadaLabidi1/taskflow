import Link from "next/link";

import { LogoMark } from "@/components/layout/logo";

// Sidebar-free layout for signed-out pages (login, signup, password reset)
// and onboarding. Same route-group idea as (app): no "/auth" in the URLs.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mx-auto mb-8 flex w-fit items-center gap-2.5 rounded-md text-[0.95rem] font-semibold tracking-[-0.02em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <LogoMark className="size-6" />
          TaskFlow
        </Link>
        {children}
      </div>
    </main>
  );
}
