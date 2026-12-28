"use client";

import { ArrowUpRight, LogOut, Menu, X } from "lucide-react";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Brand from "./brand";

function Navigation() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = [
    ["/", "Home"],
    ["/resources", "Events"],
    session?.user.role === "staff" ? ["/staff", "Staff desk"] : ["/dashboard", "My reservations"],
  ];
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Brand />
        <nav aria-label="Main" id="main-nav" className={open ? "main-nav open" : "main-nav"}>
          {links.map(([href, label]) => (
            <Link
              key={href}
              onClick={() => setOpen(false)}
              href={href}
              aria-current={
                pathname === href || pathname.startsWith(href + "/") ? "page" : undefined
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {session ? (
            <button className="btn btn-ink small" onClick={() => signOut({ callbackUrl: "/" })}>
              Sign out <LogOut size={16} />
            </button>
          ) : (
            <Link className="btn btn-ink small" onClick={() => setOpen(false)} href="/login">
              Sign in <ArrowUpRight size={17} />
            </Link>
          )}
          <button
            type="button"
            className="menu-button md:hidden"
            aria-expanded={open}
            aria-controls="main-nav"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

export default function Header() {
  return (
    <SessionProvider>
      <Navigation />
    </SessionProvider>
  );
}
