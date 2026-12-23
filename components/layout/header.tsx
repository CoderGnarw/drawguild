"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NibMark } from "@/components/brand/logo";
import { Icon } from "@/components/ui/icon";
import { site } from "@/lib/config/site";
import { ThemeToggle } from "./theme";

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/path", label: "Lessons" },
  { href: "/practice", label: "Practice" },
  { href: "/homework", label: "Homework" },
  { href: "/equipment", label: "Equipment" },
  { href: "/community", label: "Community" },
  { href: "/glossary", label: "Glossary" },
];

export function Header() {
  const pathname = usePathname();
  // The menu remembers the page it was opened on, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`) || (href === "/path" && pathname.startsWith("/learn"));

  return (
    <header className="site sticky top-0 z-40 border-b bg-paper">
      <div className="shell flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl" aria-label={`${site.name}, home`}>
          <NibMark className="size-8" />
          <span className="whitespace-nowrap">{site.name}</span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden lg:block">
          <ul className="flex">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className="relative block px-3 py-2 text-[0.98rem] hover:text-guide-ink aria-[current=page]:font-semibold aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:bottom-0.5 aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-guide"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center lg:ml-0">
          <ThemeToggle />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-sm hover:bg-guide-wash lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            <Icon name={open ? "close" : "menu"} className="size-6" />
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="shell border-t pb-4 lg:hidden">
          <ul>
            {nav.map((n) => (
              <li key={n.href} className="border-b last:border-0">
                <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} className="flex min-h-12 items-center text-lg aria-[current=page]:font-semibold aria-[current=page]:text-guide-ink">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
