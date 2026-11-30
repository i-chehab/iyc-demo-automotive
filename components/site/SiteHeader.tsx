"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { NAV, href, isActive, type RouteKey } from "@/lib/routes";
import { LangSwitch } from "../LangSwitch";

export interface HeaderLabels {
  brandSub: string;
  navLabel: string;
  menu: string;
  close: string;
  configure: string;
  links: Record<RouteKey, string>;
  langLabel: string;
  langTarget: string;
}

export function BrandMark() {
  return (
    <span className="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="22" height="22">
        <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M4 19.5 C 11 13.5, 21 13.5, 28 19.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      </svg>
    </span>
  );
}

export function SiteHeader({ lang, t }: { lang: Locale; t: HeaderLabels }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const panelId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // close the menu whenever the route changes (state derived during render, no effect needed)
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = NAV.map((key) => {
    const active = isActive(pathname, key);
    return (
      <li key={key}>
        <Link href={href(lang, key)} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
          {t.links[key]}
        </Link>
      </li>
    );
  });
  const configActive = isActive(pathname, "configure");

  return (
    <header className="site-header" data-menu={open ? "open" : "closed"}>
      <Link className="brand" href={href(lang, "home")} aria-label={`Ostrel — ${t.links.home}`}>
        <BrandMark />
        <span className="brand__word" dir="ltr">
          OSTREL
        </span>
        <span className="brand__sub">{t.brandSub}</span>
      </Link>
      <nav className="site-nav" aria-label={t.navLabel}>
        <ul>{links}</ul>
      </nav>
      <Link
        className="site-header__cta"
        href={href(lang, "configure")}
        aria-current={configActive ? "page" : undefined}
      >
        {t.configure}
      </Link>
      <LangSwitch target={lang === "en" ? "ar" : "en"} label={t.langLabel} targetName={t.langTarget} />
      <button
        ref={btnRef}
        type="button"
        className="menu-btn"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen((o) => !o);
        }}
      >
        <span className="menu-btn__icon" aria-hidden="true" />
        <span className="sr-only">{open ? t.close : t.menu}</span>
      </button>
      <div ref={panelRef} id={panelId} className="menu-panel" hidden={!open}>
        <nav aria-label={t.navLabel}>
          <ul>
            {links}
            <li>
              <Link
                href={href(lang, "configure")}
                className="menu-panel__cta"
                aria-current={configActive ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {t.configure}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
