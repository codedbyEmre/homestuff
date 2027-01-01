import Link from "next/link";

/** A door as a floor plan draws it: the wall, the open leaf and the light that comes through. */
export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-end gap-[0.3em] font-bold tracking-[-0.035em] ${className}`} aria-label="Antre, home page">
      <svg viewBox="0 0 34 30" className="h-[1.12em] w-auto" aria-hidden="true">
        <path d="M5 27V4A23 23 0 0 1 28 27Z" fill="var(--color-lamp)" />
        <path d="M0 27.5H5M28 27.5H34" stroke="currentColor" strokeWidth="5" />
        <path d="M5 30V3" stroke="currentColor" strokeWidth="4" />
      </svg>
      <span className="leading-[0.82]">antre</span>
    </Link>
  );
}
