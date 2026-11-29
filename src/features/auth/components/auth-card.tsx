import Link from "next/link";

import { Card } from "@/components/ui/card";

/** The white card every auth page sits in: title, one-line description, form, footer. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <Card className="gap-6 px-6 py-7 shadow-[0_1px_3px_rgb(0_0_0/0.05)] ring-1 ring-black/[0.07] sm:px-8">
        <div className="space-y-1.5 text-center">
          <h1 className="font-heading text-xl font-medium tracking-[-0.02em]">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {children}
      </Card>
      {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
    </>
  );
}

/** A footer link styled consistently across auth pages. */
export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-foreground underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
