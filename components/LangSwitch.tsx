"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { localPath } from "@/lib/routes";
import { CONFIG_EVENT } from "./StudioProvider";

const CARRIED = ["paint", "wheel", "trim", "light"];

/** The configuration parameters in the current address, so a language switch keeps them. */
function carriedSearch(): string {
  const src = new URLSearchParams(window.location.search);
  const out = new URLSearchParams();
  CARRIED.forEach((k) => {
    const v = src.get(k);
    if (v) out.set(k, v);
  });
  const s = out.toString();
  return s ? `?${s}` : "";
}

/** Switches locale on the same page and carries the current configuration across. */
export function LangSwitch({ target, label, targetName }: { target: Locale; label: string; targetName: string }) {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  useEffect(() => {
    const sync = () => setSearch(carriedSearch());
    sync();
    window.addEventListener(CONFIG_EVENT, sync);
    return () => window.removeEventListener(CONFIG_EVENT, sync);
  }, [pathname]);
  return (
    <a className="lang" href={`/${target}${localPath(pathname)}${search}`} hrefLang={target} lang={target} aria-label={`${label}: ${targetName}`}>
      {targetName}
    </a>
  );
}
