import { readFileSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { ConfigPanel } from "@/components/ConfigPanel";
import { InquiryCode } from "@/components/InquiryCode";
import { LangSwitch } from "@/components/LangSwitch";
import { Reveal } from "@/components/Reveal";
import { StudioLink } from "@/components/StudioLink";
import { StudioProvider } from "@/components/StudioProvider";
import { Viewer } from "@/components/Viewer";
import { DICTS, INQUIRY_URL, isLocale, type Locale } from "@/lib/i18n";
import { MODEL_FACTS, type Config, type View } from "@/lib/options";

// The elevation is inlined so its stroke inherits colour and can be drawn in on scroll.
const SIDE_SVG = readFileSync(path.join(process.cwd(), "public/drawings/arc01-side.svg"), "utf8").replace(
  /<title>.*?<\/title>/,
  "",
);

// Each close-up links back to the live model in the same configuration and framing.
const STORY_SHOTS: { src: string; view: View; patch: Partial<Config> }[] = [
  { src: "/images/story-wheel.webp", view: "wheel", patch: { paint: "chalk", trim: "titanium", wheel: "monolith", light: "studio" } },
  { src: "/images/story-light.webp", view: "front", patch: { paint: "fjord", trim: "graphite", wheel: "vane", light: "night" } },
  { src: "/images/story-glass.webp", view: "threeQuarter", patch: { paint: "basalt", trim: "bronze", wheel: "vane", light: "studio" } },
];

const CHAPTER_ACTIONS: { view: View; patch?: Partial<Config> }[] = [
  { view: "profile" },
  { view: "top" },
  { view: "wheel" },
  { view: "front", patch: { light: "night" } },
];

function fmt(locale: Locale, n: number) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : "en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = DICTS[lang];

  return (
    <StudioProvider locale={lang}>
      <a className="skip" href="#studio">
        {t.skip}
      </a>

      <header className="site-header">
        <a className="brand" href={`/${lang}/`} aria-label="Ostrel Form Studio">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="22" height="22">
              <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <path d="M4 19.5 C 11 13.5, 21 13.5, 28 19.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </span>
          <span className="brand__word" dir="ltr">
            OSTREL
          </span>
          <span className="brand__sub">{t.brandSub}</span>
        </a>
        <nav className="site-nav" aria-label={t.nav.label}>
          <ul>
            <li>
              <a href="#studio">{t.nav.configure}</a>
            </li>
            <li>
              <a href="#notes">{t.nav.notes}</a>
            </li>
            <li>
              <a href="#process">{t.nav.process}</a>
            </li>
            <li>
              <a href="#inquire" className="site-nav__cta">
                {t.nav.inquire}
              </a>
            </li>
          </ul>
        </nav>
        <LangSwitch />
      </header>

      <p className="demo-ribbon" role="note">
        {t.demoBadge}
      </p>

      <main id="main">
        <section id="studio" className="studio" aria-labelledby="studio-title" tabIndex={-1}>
          <div className="masthead">
            <span className="label">{t.hero.kicker}</span>
            {t.hero.meta.map((m) => (
              <span key={m} className="label masthead__meta">
                {m}
              </span>
            ))}
          </div>
          <div className="hero">
            <h1 id="studio-title" className="display">
              <span className="display__clip">
                <span className="display__line display__code" dir="ltr">
                  ARC—01
                </span>
              </span>
              <span className="display__clip">
                <span className="display__line display__headline">{t.hero.headline}</span>
              </span>
            </h1>
            <p className="lede">{t.hero.lede}</p>
          </div>
          <div className="studio__grid">
            <Viewer />
            <ConfigPanel />
          </div>
        </section>

        <section className="story" aria-labelledby="story-title">
          <header className="section-head story__head" data-reveal>
            <span className="label">{t.story.kicker}</span>
            <h2 id="story-title" className="section-title">
              {t.story.title}
            </h2>
            <p className="story__lede">{t.story.lede}</p>
          </header>
          <figure className="story__cinematic" data-reveal>
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered still, static export */}
            <img
              src="/images/story-cinematic.webp"
              alt={t.story.cinematicAlt}
              width={2100}
              height={900}
              loading="lazy"
              decoding="async"
            />
            <figcaption className="label">{t.story.cinematicCaption}</figcaption>
          </figure>
          <ul className="story__details">
            {t.story.details.map((d, i) => {
              const shot = STORY_SHOTS[i]!;
              return (
                <li key={d.title} className="detail" data-reveal>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered still, static export */}
                  <img src={shot.src} alt={d.alt} width={1000} height={1000} loading="lazy" decoding="async" />
                  <h3 className="detail__title">{d.title}</h3>
                  <p className="detail__body">{d.body}</p>
                  <StudioLink view={shot.view} patch={shot.patch}>
                    {d.cta}
                  </StudioLink>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="notes" className="notes" aria-labelledby="notes-title">
          <header className="section-head" data-reveal>
            <span className="label">{t.notes.kicker}</span>
            <h2 id="notes-title" className="section-title">
              {t.notes.title}
            </h2>
          </header>

          <figure className="drawing drawing--side drawing--animate" data-reveal>
            <div
              className="drawing__svg"
              role="img"
              aria-label={t.notes.drawingSide}
              dangerouslySetInnerHTML={{ __html: SIDE_SVG }}
            />
            <figcaption className="label">
              <span dir="ltr">ARC—01 · 1:1 · </span>
              {t.notes.drawingSide}
            </figcaption>
          </figure>

          <ol className="chapters">
            {t.notes.chapters.map((c, i) => {
              const action = CHAPTER_ACTIONS[i]!;
              return (
                <li key={c.title} className="chapter" data-reveal>
                  <span className="chapter__num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="chapter__title">{c.title}</h3>
                  <p className="chapter__body">{c.body}</p>
                  <StudioLink view={action.view} patch={action.patch}>
                    {c.cta}
                  </StudioLink>
                </li>
              );
            })}
          </ol>

          <div className="proportions" data-reveal>
            <figure className="drawing drawing--plan">
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG drawing */}
              <img src="/drawings/arc01-plan.svg" alt={t.notes.drawingPlan} width={5020} height={2400} loading="lazy" />
            </figure>
            <div className="proportions__table">
              <h3 className="proportions__title">{t.notes.proportionsTitle}</h3>
              <dl>
                {(
                  [
                    [t.notes.proportions.length, MODEL_FACTS.lengthM],
                    [t.notes.proportions.wheelbase, MODEL_FACTS.wheelbaseM],
                    [t.notes.proportions.width, MODEL_FACTS.widthM],
                    [t.notes.proportions.height, MODEL_FACTS.heightM],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>
                      <span dir="ltr">{fmt(lang, v)}</span> {t.unit}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="proportions__note">{t.notes.proportionsNote}</p>
            </div>
          </div>
        </section>

        <section id="process" className="process" aria-labelledby="process-title">
          <header className="section-head" data-reveal>
            <span className="label">{t.process.kicker}</span>
            <h2 id="process-title" className="section-title">
              {t.process.title}
            </h2>
          </header>
          <ol className="process__steps">
            {t.process.steps.map((s, i) => (
              <li key={s.title} data-reveal>
                <span className="process__num label" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <dl className="facts" data-reveal>
            <div>
              <dt className="label">{t.process.facts.size}</dt>
              <dd dir="ltr">{(MODEL_FACTS.glbKiB / 1024).toFixed(2)} MiB GLB</dd>
            </div>
            <div>
              <dt className="label">{t.process.facts.tris}</dt>
              <dd dir="ltr">{MODEL_FACTS.triangles.toLocaleString("en")}</dd>
            </div>
            <div>
              <dt className="label">{t.process.facts.source}</dt>
              <dd dir="ltr">
                <code>{t.process.facts.sourceValue}</code>
              </dd>
            </div>
          </dl>
        </section>

        <section id="inquire" className="inquiry" aria-labelledby="inquiry-title">
          <div className="inquiry__inner" data-reveal>
            <span className="label">{t.inquiry.kicker}</span>
            <h2 id="inquiry-title" className="inquiry__title">
              {t.inquiry.title}
            </h2>
            <p className="inquiry__body">{t.inquiry.body}</p>
            <div className="inquiry__actions">
              <a className="btn btn--light" href={INQUIRY_URL} target="_blank" rel="noopener noreferrer">
                {t.inquiry.cta}
                <span className="btn__arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
              <p className="inquiry__current">
                <span className="label">{t.inquiry.current}</span>
                <InquiryCode />
              </p>
            </div>
            <p className="inquiry__note">{t.inquiry.note}</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p className="site-footer__disclaimer">{t.footer.disclaimer}</p>
        <p className="site-footer__assets">{t.footer.assets}</p>
        <div className="site-footer__row">
          <span className="label">{t.footer.copyright}</span>
          <LangSwitch />
        </div>
      </footer>

      <Reveal />
    </StudioProvider>
  );
}
