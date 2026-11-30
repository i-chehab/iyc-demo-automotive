"use client";

import { useEffect } from "react";

const KEYS = ["paint", "wheel", "trim", "light", "no3d", "view"];

/**
 * V2 shared links pointed at /<lang>/?paint=… (the configurator was the homepage).
 * Forward those to the configurator so old links keep working.
 */
export function LegacyConfigRedirect({ lang }: { lang: string }) {
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (KEYS.some((k) => p.has(k))) window.location.replace(`/${lang}/configure/${window.location.search}`);
  }, [lang]);
  return null;
}
