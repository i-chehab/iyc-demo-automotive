"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DICTS, type Locale } from "@/lib/i18n";
import { PAINT_SPECS, TRIM_SPECS, configCode, configFromSearch, configToSearch, type Config } from "@/lib/options";

const KEYS = ["paint", "wheel", "trim", "light"];

/** Shows the configuration carried in the address (from "Take it to the showroom"), if any. */
export function ShowroomConfig({
  lang,
  labels,
}: {
  lang: Locale;
  labels: { title: string; none: string; start: string; continue: string; code: string };
}) {
  const [config, setConfig] = useState<Config | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of an external source (URL)
    if (KEYS.some((k) => p.has(k))) setConfig(configFromSearch(window.location.search));
  }, []);
  const t = DICTS[lang];

  if (!config) {
    return (
      <div className="yours yours--empty" data-testid="showroom-config" data-state="empty">
        <h2 className="yours__title">{labels.title}</h2>
        <p>{labels.none}</p>
        <Link className="btn btn--solid" href={`/${lang}/configure/`}>
          <span>{labels.start}</span>
          <span className="btn__arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    );
  }
  const rows: [string, string, string][] = [
    [t.steps.paint, `${t.paints[config.paint].name} — ${t.paints[config.paint].note}`, PAINT_SPECS[config.paint].color],
    [t.steps.wheel, t.wheels[config.wheel].name, ""],
    [t.steps.trim, t.trims[config.trim].name, TRIM_SPECS[config.trim].swatch],
    [t.steps.light, t.lights[config.light].name, ""],
  ];
  return (
    <div className="yours" data-testid="showroom-config" data-state="set">
      <h2 className="yours__title">{labels.title}</h2>
      <p className="summary__code">
        <span className="label">{labels.code}</span>
        <code dir="ltr" data-testid="showroom-code">
          {configCode(config)}
        </code>
      </p>
      <dl className="summary__list">
        {rows.map(([k, v, sw]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>
              {sw ? <span className="swatch swatch--sm" style={{ background: sw }} aria-hidden="true" /> : null}
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <Link className="btn btn--ghost" href={`/${lang}/configure/${configToSearch(config, "")}`}>
        <span>{labels.continue}</span>
        <span className="btn__arrow" aria-hidden="true">
          →
        </span>
      </Link>
    </div>
  );
}
