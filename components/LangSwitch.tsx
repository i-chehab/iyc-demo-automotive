"use client";

import { DICTS, type Locale } from "@/lib/i18n";
import { configToSearch } from "@/lib/options";
import { useStudio } from "./StudioProvider";

/** Switches locale and carries the current configuration across. */
export function LangSwitch() {
  const { locale, config } = useStudio();
  const target: Locale = locale === "en" ? "ar" : "en";
  const t = DICTS[locale];
  return (
    <a
      className="lang"
      href={`/${target}/${configToSearch(config, "")}`}
      hrefLang={target}
      lang={target}
      aria-label={`${t.langSwitch.label}: ${t.langSwitch.target}`}
    >
      {t.langSwitch.target}
    </a>
  );
}
