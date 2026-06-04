"use client";

import Link from "next/link";

export function BackButton({
  href,
  label = "Back",
}: {
  href: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      className="mono inline-flex items-center gap-2 border border-edge bg-panel px-3 py-1.5 text-[11px] tracking-wide text-muted transition-colors hover:border-edge-strong hover:text-fg"
    >
      <span aria-hidden>←</span>
      {label}
    </Link>
  );
}
