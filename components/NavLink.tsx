"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`text-sm transition-colors ${
        active
          ? "font-medium text-coffee-900 underline decoration-coffee-400 decoration-2 underline-offset-[10px]"
          : "text-sand-700 hover:text-coffee-800"
      }`}
    >
      {children}
    </Link>
  );
}
