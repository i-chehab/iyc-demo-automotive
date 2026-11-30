import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { LegacyConfigRedirect } from "@/components/site/LegacyConfigRedirect";
import { StoryCard } from "@/components/site/StoryCard";
import { Cta, RenderNote, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/", CONTENT[lang].home.meta, "campaign-hero", CONTENT[lang].home.heroAlt);
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const h = c.home;
  const m = c.models;
  const studies = c.studies.items;

  return (
    <>
      <LegacyConfigRedirect lang={lang} />

      <section className="cover" aria-labelledby="cover-title">
        <Picture name="campaign-hero" alt={h.heroAlt} sizes="100vw" className="cover__img" priority />
        <div className="cover__shade" aria-hidden="true" />
        <div className="cover__content">
          <span className="label cover__kicker">{h.kicker}</span>
          <h1 id="cover-title" className="display display--cover">
            <span className="display__clip">
              <span className="display__line display__code" dir="ltr">
                ARC—01
              </span>
            </span>
            <span className="display__clip">
              <span className="display__line display__headline">{h.headline}</span>
            </span>
          </h1>
          <p className="cover__lede">{h.lede}</p>
          <div className="cover__actions">
            <Cta href={href(lang, "arc01")} variant="light">
              {h.explore}
            </Cta>
            <Cta href={href(lang, "configure")} variant="outline-light">
              {h.configure}
            </Cta>
          </div>
        </div>
        <RenderNote tone="light">{c.renderNote}</RenderNote>
      </section>

      <section className="intro wrap" aria-labelledby="intro-title">
        <span className="label" data-reveal>
          {h.intro.kicker}
        </span>
        <h2 id="intro-title" className="intro__title" data-reveal>
          {h.intro.title}
        </h2>
        <p className="intro__body" data-reveal>
          {h.intro.body}
        </p>
      </section>

      <section className="range wrap" aria-labelledby="range-title">
        <div className="section-row">
          <SectionHead kicker={h.range.kicker} title={h.range.title} id="range-title" />
          <Link className="text-link" href={href(lang, "models")}>
            {h.range.all}
          </Link>
        </div>
        <div className="range__grid">
          <article className="model-card model-card--hero" data-reveal>
            <Link href={href(lang, "arc01")} className="model-card__media" tabIndex={-1} aria-hidden="true">
              <Picture name="front-three-quarter" alt="" sizes="(min-width: 1024px) 60vw, 100vw" />
            </Link>
            <div className="model-card__body">
              <span className="tag">{m.arc01.tag}</span>
              <h3 className="model-card__name" dir="ltr">
                {m.arc01.name}
              </h3>
              <p className="model-card__type">{m.arc01.type}</p>
              <p>{m.arc01.body}</p>
              <div className="model-card__actions">
                <Cta href={href(lang, "arc01")}>{m.arc01.explore}</Cta>
                <Cta href={href(lang, "configure")} variant="ghost">
                  {m.arc01.configure}
                </Cta>
              </div>
            </div>
          </article>
          {studies.map((s) => (
            <article key={s.id} className="model-card model-card--study" data-reveal>
              <Link href={`${href(lang, "studies")}#${s.id}`} className="model-card__link">
                <span className="model-card__drawing">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG line drawing */}
                  <img src={s.drawing} alt="" width={5490} height={1440} loading="lazy" />
                </span>
                <span className="tag tag--outline">{s.status}</span>
                <h3 className="model-card__name">
                  {s.code} · {s.name}
                </h3>
                <p className="model-card__type">{s.type}</p>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="feature wrap" aria-labelledby="design-title">
        <figure className="feature__media" data-reveal>
          <Picture name="side-profile" alt={h.design.imageAlt} sizes="(min-width: 1024px) 58vw, 100vw" />
          <RenderNote>{c.renderNote}</RenderNote>
        </figure>
        <div className="feature__text">
          <SectionHead kicker={h.design.kicker} title={h.design.title} id="design-title" />
          <p data-reveal>{h.design.body}</p>
          <Cta href={href(lang, "design")} variant="ghost">
            {h.design.cta}
          </Cta>
        </div>
      </section>

      <section className="band" aria-labelledby="band-title">
        <figure className="band__media">
          <Picture name="rear-three-quarter" alt={h.configureBand.imageAlt} sizes="100vw" />
        </figure>
        <div className="band__content wrap">
          <SectionHead kicker={h.configureBand.kicker} title={h.configureBand.title} id="band-title" className="section-head--light" />
          <p className="band__body" data-reveal>
            {h.configureBand.body}
          </p>
          <dl className="stats" data-reveal>
            {h.configureBand.stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd dir="ltr">{s.n}</dd>
              </div>
            ))}
          </dl>
          <Cta href={href(lang, "configure")} variant="light">
            {h.configureBand.cta}
          </Cta>
          <RenderNote tone="light">{c.renderNote}</RenderNote>
        </div>
      </section>

      <section className="feature feature--reverse wrap" aria-labelledby="tech-title">
        <figure className="feature__media" data-reveal>
          <Picture name="detail-light" alt={c.technology.imageAlt} sizes="(min-width: 1024px) 40vw, 100vw" className="pic--portrait" />
          <RenderNote>{c.renderNote}</RenderNote>
        </figure>
        <div className="feature__text">
          <SectionHead kicker={h.technology.kicker} title={h.technology.title} id="tech-title" />
          <p data-reveal>{h.technology.body}</p>
          <ul className="ticks" data-reveal>
            {h.technology.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <Cta href={href(lang, "technology")} variant="ghost">
            {h.technology.cta}
          </Cta>
        </div>
      </section>

      <section className="stories-teaser wrap" aria-labelledby="stories-title">
        <div className="section-row">
          <SectionHead kicker={h.stories.kicker} title={h.stories.title} id="stories-title" />
          <Link className="text-link" href={href(lang, "stories")}>
            {h.stories.all}
          </Link>
        </div>
        <div className="story-grid">
          {c.stories.items.map((s) => (
            <StoryCard key={s.slug} lang={lang} story={s} />
          ))}
        </div>
      </section>

      {/* Brand campaign: AI-generated mood images of a different car, kept apart from every ARC-01 view */}
      <section className="campaign" aria-labelledby="campaign-title">
        <div className="wrap">
          <SectionHead kicker={h.campaign.kicker} title={h.campaign.title} lede={h.campaign.lede} id="campaign-title" className="section-head--light" />
          <figure className="campaign__wide" data-reveal>
            <Picture name={h.campaign.items[0]!.image} alt={h.campaign.items[0]!.alt} sizes="(min-width: 1680px) 1600px, 100vw" />
            <figcaption>
              <RenderNote tone="light">{h.campaign.label}</RenderNote>
            </figcaption>
          </figure>
          <div className="campaign__pair">
            {h.campaign.items.slice(1).map((it) => (
              <figure key={it.image} data-reveal>
                <Picture name={it.image} alt={it.alt} sizes="(min-width: 1680px) 790px, (min-width: 760px) 48vw, 100vw" />
                <figcaption>
                  <RenderNote tone="light">{h.campaign.label}</RenderNote>
                </figcaption>
              </figure>
            ))}
          </div>
          <Link className="text-link campaign__to-model" href={`${href(lang, "arc01")}#gallery`}>
            {h.campaign.toModel}
          </Link>
        </div>
      </section>

      <section className="duo wrap" aria-label={`${h.visit.studio.kicker} · ${h.visit.showroom.kicker}`}>
        {[
          { v: h.visit.studio, route: "studio" as const },
          { v: h.visit.showroom, route: "showroom" as const },
        ].map(({ v, route }) => (
          <article key={route} className="duo__card" data-reveal>
            <span className="label">{v.kicker}</span>
            <h2 className="duo__title">{v.title}</h2>
            <p>{v.body}</p>
            <Cta href={href(lang, route)} variant="ghost">
              {v.cta}
            </Cta>
          </article>
        ))}
      </section>
    </>
  );
}
