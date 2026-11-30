import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfigPanel } from "@/components/ConfigPanel";
import { InquiryCode } from "@/components/InquiryCode";
import { Picture } from "@/components/Picture";
import { StudioLink } from "@/components/StudioLink";
import { StudioProvider } from "@/components/StudioProvider";
import { Viewer } from "@/components/Viewer";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ExternalCta } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { DICTS, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import type { Config, View } from "@/lib/options";
import { href } from "@/lib/routes";

// Each close-up loads the live model in the same configuration and framing.
const STORY_SHOTS: { image: string; view: View; patch: Partial<Config> }[] = [
  { image: "story-wheel", view: "wheel", patch: { paint: "chalk", trim: "titanium", wheel: "monolith", light: "studio" } },
  { image: "story-light", view: "front", patch: { paint: "fjord", trim: "graphite", wheel: "vane", light: "night" } },
  { image: "story-glass", view: "threeQuarter", patch: { paint: "basalt", trim: "bronze", wheel: "vane", light: "studio" } },
];

const CHAPTER_ACTIONS: { view: View; patch?: Partial<Config> }[] = [
  { view: "profile" },
  { view: "top" },
  { view: "wheel" },
  { view: "front", patch: { light: "night" } },
];

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/configure/", CONTENT[lang].configure.meta, "/images/og-image.jpg", DICTS[lang].meta.ogAlt);
}

export default async function Configure({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = DICTS[lang];
  const c = CONTENT[lang];

  return (
    <StudioProvider locale={lang}>
      <section id="studio" className="studio" aria-labelledby="studio-title" tabIndex={-1}>
        <Breadcrumbs
          label={c.breadcrumb}
          items={[
            { name: c.nav.home, href: href(lang, "home") },
            { name: c.nav.arc01, href: href(lang, "arc01") },
            { name: c.nav.configure },
          ]}
        />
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

      <section className="story" aria-labelledby="looks-title">
        <header className="section-head story__head" data-reveal>
          <span className="label">{c.configure.looks.kicker}</span>
          <h2 id="looks-title" className="section-title">
            {c.configure.looks.title}
          </h2>
          <p className="story__lede">{c.configure.looks.lede}</p>
        </header>
        <figure className="story__cinematic" data-reveal>
          <Picture name="story-cinematic" alt={t.story.cinematicAlt} sizes="(min-width: 1680px) 1600px, 100vw" />
          <figcaption className="label">{t.story.cinematicCaption}</figcaption>
        </figure>
        <ul className="story__details">
          {t.story.details.map((d, i) => {
            const shot = STORY_SHOTS[i]!;
            return (
              <li key={d.title} className="detail" data-reveal>
                <Picture name={shot.image} alt={d.alt} sizes="(min-width: 720px) 32vw, 100vw" />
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
          <span className="label">{c.configure.closer.kicker}</span>
          <h2 id="notes-title" className="section-title">
            {c.configure.closer.title}
          </h2>
        </header>
        <ol className="chapters">
          {t.notes.chapters.map((ch, i) => {
            const action = CHAPTER_ACTIONS[i]!;
            return (
              <li key={ch.title} className="chapter" data-reveal>
                <span className="chapter__num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="chapter__title">{ch.title}</h3>
                <p className="chapter__body">{ch.body}</p>
                <StudioLink view={action.view} patch={action.patch}>
                  {ch.cta}
                </StudioLink>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="inquire" className="inquiry" aria-labelledby="inquiry-title">
        <div className="inquiry__inner" data-reveal>
          <span className="label">{t.inquiry.kicker}</span>
          <h2 id="inquiry-title" className="inquiry__title">
            {t.inquiry.title}
          </h2>
          <p className="inquiry__body">{t.inquiry.body}</p>
          <div className="inquiry__actions">
            <ExternalCta note={t.summary.ctaNote}>{t.inquiry.cta}</ExternalCta>
            <p className="inquiry__current">
              <span className="label">{t.inquiry.current}</span>
              <InquiryCode />
            </p>
          </div>
          <p className="inquiry__note">{t.inquiry.note}</p>
        </div>
      </section>
    </StudioProvider>
  );
}
