"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin", label: "Özet", exact: true },
  { href: "/admin/users", label: "Kullanıcılar" },
  { href: "/admin/requests", label: "Uzatma talepleri", badge: true },
  { href: "/admin/books", label: "Kitaplar" },
];

export default function AdminNav({ pendingRequests }: { pendingRequests: number }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-stone-200">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm ${
              active
                ? "border-emerald-800 font-medium text-emerald-900"
                : "border-transparent text-stone-600 hover:text-emerald-800"
            }`}
          >
            {tab.label}
            {tab.badge && pendingRequests > 0 && (
              <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                {pendingRequests}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
