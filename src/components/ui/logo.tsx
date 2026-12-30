import Link from "next/link";

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 font-bold tracking-[-0.03em] ${className}`}
      aria-label="HomeStuff, home page"
    >
      <svg viewBox="0 0 32 32" className="size-[1.35em]" aria-hidden="true">
        <path
          d="M4.5 27.5V13.6L16 4l11.5 9.6v13.9h-6.4"
          fill="none"
          stroke="var(--color-forest)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14.2" cy="21" r="4" fill="var(--color-forest)" />
      </svg>
      HomeStuff
    </Link>
  );
}
