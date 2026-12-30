import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Always one line. The page's name is cut short when it does not fit, as the heading below has it in full. */
export function Breadcrumbs({ trail }: { trail: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex items-center gap-1.5">
        {trail.map(({ name, href }, index) => (
          <li key={name} className="flex shrink-0 items-center gap-1.5 last:min-w-0 last:shrink">
            {index > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />}
            {href ? (
              <Link href={href} className="hover:text-forest hover:underline">
                {name}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-ink">
                {name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="shell pb-7 pt-9 sm:pb-9 sm:pt-12">
      <h1 className="text-4xl font-bold leading-[1.08] sm:text-5xl">{title}</h1>
      {children && <div className="mt-3 max-w-[60ch] text-lg leading-relaxed text-muted">{children}</div>}
    </header>
  );
}
