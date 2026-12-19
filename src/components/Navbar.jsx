"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Cloud, GitCompareArrows, LayoutDashboard } from "lucide-react";
import ConnectionBadge from "@/components/ConnectionBadge";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/how-we-decide", label: "How we decide", icon: BookOpen },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-20 border-b border-blue-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight tracking-tight text-slate-900">
              CloudWise
            </p>
            <p className="text-[11px] font-medium text-blue-700">
              ABES Cloud Hackathon · Problem 2
            </p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:block">
          <ConnectionBadge />
        </div>
      </div>
    </header>
  );
}
