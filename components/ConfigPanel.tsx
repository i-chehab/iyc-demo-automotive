"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { DICTS, INQUIRY_URL } from "@/lib/i18n";
import {
  LIGHTS,
  PAINTS,
  PAINT_SPECS,
  TRIMS,
  TRIM_SPECS,
  WHEELS,
  DEFAULT_CONFIG,
  configCode,
  configToSearch,
  type Config,
} from "@/lib/options";
import { useStudio } from "./StudioProvider";
import { WheelGlyph } from "./WheelGlyph";

const LIGHT_SWATCH = { studio: "#e4e1db", dusk: "#c98f62", night: "#121315" } as const;

function OptionGroup<K extends keyof Config>({
  index,
  field,
  legend,
  options,
  swatch,
  names,
  note,
}: {
  index: number;
  field: K;
  legend: string;
  options: readonly Config[K][];
  swatch?: (v: Config[K]) => string;
  names: Record<string, { name: string; note: string }>;
  note?: string;
}) {
  const { config, update } = useStudio();
  const id = useId();
  const current = config[field];
  return (
    <fieldset className="group" data-field={field}>
      <legend className="group__legend">
        <span className="group__index label" aria-hidden="true">
          {String(index).padStart(2, "0")}
        </span>
        <span className="group__title">{legend}</span>
        <span className="group__current" aria-hidden="true">
          {names[current]?.name}
        </span>
      </legend>
      <div className={`group__options group__options--${field}`}>
        {options.map((opt) => {
          const optId = `${id}-${opt}`;
          return (
            <div className="option" key={opt}>
              <input
                type="radio"
                id={optId}
                name={`${id}-${field}`}
                value={opt}
                checked={current === opt}
                onChange={() => update({ [field]: opt } as Partial<Config>)}
              />
              <label htmlFor={optId}>
                {swatch ? (
                  <span className="option__swatch" style={{ background: swatch(opt) }} aria-hidden="true" />
                ) : (
                  <WheelGlyph wheel={opt as Config["wheel"]} />
                )}
                <span className="option__name">{names[opt]?.name}</span>
                <span className="option__note">{names[opt]?.note}</span>
              </label>
            </div>
          );
        })}
      </div>
      {note ? <p className="group__note">{note}</p> : null}
    </fieldset>
  );
}

export function ConfigPanel() {
  const { locale } = useStudio();
  const t = DICTS[locale];
  return (
    <div className="panel" aria-label={t.nav.configure} role="region">
      <OptionGroup
        index={1}
        field="paint"
        legend={t.steps.paint}
        options={PAINTS}
        swatch={(v) => PAINT_SPECS[v].color}
        names={t.paints}
      />
      <OptionGroup index={2} field="wheel" legend={t.steps.wheel} options={WHEELS} names={t.wheels} />
      <OptionGroup
        index={3}
        field="trim"
        legend={t.steps.trim}
        options={TRIMS}
        swatch={(v) => TRIM_SPECS[v].swatch}
        names={t.trims}
        note={t.trimNote}
      />
      <OptionGroup
        index={4}
        field="light"
        legend={t.steps.light}
        options={LIGHTS}
        swatch={(v) => LIGHT_SWATCH[v]}
        names={t.lights}
      />
      <Summary />
    </div>
  );
}

export function Summary() {
  const { locale, config, reset } = useStudio();
  const t = DICTS[locale];
  const [msg, setMsg] = useState("");
  const isDefault = (Object.keys(DEFAULT_CONFIG) as (keyof Config)[]).every((k) => config[k] === DEFAULT_CONFIG[k]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMsg(t.summary.copied);
    } catch {
      setMsg(t.summary.copyFail);
    }
    window.setTimeout(() => setMsg(""), 3500);
  };

  const rows: [string, string][] = [
    [t.steps.paint, `${t.paints[config.paint].name} — ${t.paints[config.paint].note}`],
    [t.steps.wheel, t.wheels[config.wheel].name],
    [t.steps.trim, t.trims[config.trim].name],
    [t.steps.light, t.lights[config.light].name],
  ];

  return (
    <section className="summary" aria-labelledby="summary-title" data-testid="summary">
      <div className="summary__head">
        <h3 id="summary-title" className="summary__title">
          {t.summary.title}
        </h3>
        <p className="summary__code">
          <span className="label">{t.summary.code}</span>
          <code dir="ltr" data-testid="config-code">
            {configCode(config)}
          </code>
        </p>
      </div>
      <dl className="summary__list">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="summary__actions">
        <button type="button" className="btn btn--ghost" onClick={reset} disabled={isDefault}>
          {t.summary.reset}
        </button>
        <button type="button" className="btn btn--ghost" onClick={copy}>
          {t.summary.copy}
        </button>
        <Link className="btn btn--ghost" href={`/${locale}/showroom/${configToSearch(config, "")}`} data-testid="to-showroom">
          {t.summary.showroom}
        </Link>
        <a className="btn btn--solid" href={INQUIRY_URL} target="_blank" rel="noopener noreferrer">
          {t.summary.cta}
          <span className="sr-only"> ({t.summary.ctaNote})</span>
          <span className="btn__arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      </div>
      <p className="summary__status" role="status" aria-live="polite">
        {msg}
      </p>
      <p className="summary__note">{t.summary.note}</p>
    </section>
  );
}
