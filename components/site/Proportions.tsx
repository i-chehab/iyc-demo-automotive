import { DICTS, type Locale } from "@/lib/i18n";
import { MODEL_FACTS } from "@/lib/options";

function fmt(locale: Locale, n: number) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : "en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/** Plan drawing + measured study proportions (illustrative, from the digital model). */
export function Proportions({ lang, title, note, plateAlt }: { lang: Locale; title: string; note: string; plateAlt: string }) {
  const t = DICTS[lang];
  const rows = [
    [t.notes.proportions.length, MODEL_FACTS.lengthM],
    [t.notes.proportions.wheelbase, MODEL_FACTS.wheelbaseM],
    [t.notes.proportions.width, MODEL_FACTS.widthM],
    [t.notes.proportions.height, MODEL_FACTS.heightM],
  ] as const;
  return (
    <div className="proportions" data-reveal>
      <figure className="drawing drawing--plan">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG drawing */}
        <img src="/drawings/arc01-plan.svg" alt={plateAlt} width={5020} height={2400} loading="lazy" />
      </figure>
      <div className="proportions__table">
        <h3 className="proportions__title">{title}</h3>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>
                <span dir="ltr">{fmt(lang, v)}</span> {t.unit}
              </dd>
            </div>
          ))}
        </dl>
        <p className="proportions__note">{note}</p>
      </div>
    </div>
  );
}
