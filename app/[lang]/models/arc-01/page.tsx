import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { Picture } from "@/components/Picture";
import { WheelGlyph } from "@/components/WheelGlyph";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Gallery } from "@/components/site/Gallery";
import { Proportions } from "@/components/site/Proportions";
import { Cta, RenderNote, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { SIDE_SVG } from "@/lib/drawings";
import { DICTS, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { LIGHTS, PAINTS, PAINT_SPECS, TRIMS, TRIM_SPECS, WHEELS } from "@/lib/options";
import { href, storyHref } from "@/lib/routes";

const LIGHT_SWATCH = { studio: "#e4e1db", dusk: "#c98f62", night: "#121315" } as const;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/models/arc-01/", CONTENT[lang].arc01.meta, "front-three-quarter", CONTENT[lang].arc01.heroAlt);
}

export default async function Arc01({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const a = c.arc01;
  const t = DICTS[lang];
  const cfg = (search: string) => href(lang, "configure", search);
  const g = a.gallery;

  return (
    <>
      <div className="page wrap">
        <Breadcrumbs
          label={c.breadcrumb}
          items={[
            { name: c.nav.home, href: href(lang, "home") },
            { name: c.nav.models, href: href(lang, "models") },
            { name: c.nav.arc01 },
          ]}
        />
        <header className="model-head">
          <span className="label">{a.kicker}</span>
          <h1 className="display model-head__title">
            <span className="display__clip">
              <span className="display__line display__code" dir="ltr">
                ARC—01
              </span>
            </span>
            <span className="display__clip">
              <span className="display__line model-head__type">{a.type}</span>
            </span>
          </h1>
          <p className="model-head__lede">{a.lede}</p>
          <div className="model-card__actions">
            <Cta href={href(lang, "configure")}>{a.configure}</Cta>
            <a className="btn btn--ghost" href="#gallery">
              <span>{a.toGallery}</span>
              <span className="btn__arrow btn__arrow--down" aria-hidden="true">
                ↓
              </span>
            </a>
          </div>
        </header>
      </div>

      <figure className="model-hero">
        <Picture name="front-three-quarter" alt={a.heroAlt} sizes="100vw" priority />
        <RenderNote>{c.renderNote}</RenderNote>
      </figure>

      <section id="gallery" className="wrap section" aria-labelledby="gallery-title">
        <SectionHead kicker={g.kicker} title={g.title} id="gallery-title" />
        <Gallery
          labels={{ title: `${g.kicker}: ${g.title}`, prev: g.prev, next: g.next, open: g.open, close: g.close, of: g.of }}
          rtl={lang === "ar"}
          captions={g.items.map((it) => it.caption)}
          slides={g.items.map((it) => (
            <Fragment key={it.image}>
              <Picture name={it.image} alt={it.alt} sizes="(min-width: 1280px) 1200px, 100vw" />
              {it.editorial ? <span className="gallery__flag">{g.editorialFlag}</span> : null}
            </Fragment>
          ))}
          full={g.items.map((it) => (
            <Picture key={it.image} name={it.image} alt={it.alt} sizes="100vw" />
          ))}
          thumbs={g.items.map((it) => (
            <Picture key={it.image} name={it.image} alt="" sizes="120px" />
          ))}
        />
        <p className="fine">{c.renderNote}.</p>
        {g.items.some((it) => it.editorial) ? <p className="fine">{g.editorialNote}</p> : null}
      </section>

      <section className="wrap section" aria-labelledby="story-title">
        <SectionHead kicker={a.story.kicker} title={a.story.title} lede={a.story.lede} id="story-title" />
        <figure className="drawing drawing--side drawing--animate" data-reveal>
          <div className="drawing__svg" role="img" aria-label={t.notes.drawingSide} dangerouslySetInnerHTML={{ __html: SIDE_SVG }} />
          <figcaption className="label">
            <span dir="ltr">ARC—01 · </span>
            {t.notes.drawingSide}
          </figcaption>
        </figure>
        <ol className="chapters">
          {a.story.chapters.map((ch, i) => (
            <li key={ch.title} className="chapter" data-reveal>
              <span className="chapter__num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="chapter__title">{ch.title}</h3>
              <p className="chapter__body">{ch.body}</p>
              <Link className="text-link" href={cfg(ch.search)}>
                {ch.cta}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section materials" aria-labelledby="materials-title">
        <div className="materials__intro">
          <SectionHead kicker={a.materials.kicker} title={a.materials.title} id="materials-title" />
          <p data-reveal>{a.materials.body}</p>
        </div>
        <figure className="materials__image" data-reveal>
          <Picture name="materials" alt={a.materials.imageAlt} sizes="(min-width: 1024px) 60vw, 100vw" />
          <RenderNote>{c.renderNote}</RenderNote>
        </figure>
        <div className="option-lists">
          <div className="option-list" data-reveal>
            <h3 className="label">{a.materials.paintsTitle}</h3>
            <ul>
              {PAINTS.map((p) => (
                <li key={p}>
                  <span className="swatch" style={{ background: PAINT_SPECS[p].color }} aria-hidden="true" />
                  <span className="option-list__text">
                    <strong>{t.paints[p].name}</strong>
                    <span>{t.paints[p].note}</span>
                  </span>
                  <Link className="option-list__try" href={cfg(`?paint=${p}`)} aria-label={`${a.materials.tryIt}: ${t.paints[p].name}`}>
                    {a.materials.tryIt}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="option-list" data-reveal>
            <h3 className="label">{a.materials.trimsTitle}</h3>
            <ul>
              {TRIMS.map((p) => (
                <li key={p}>
                  <span className="swatch" style={{ background: TRIM_SPECS[p].swatch }} aria-hidden="true" />
                  <span className="option-list__text">
                    <strong>{t.trims[p].name}</strong>
                    <span>{t.trims[p].note}</span>
                  </span>
                  <Link className="option-list__try" href={cfg(`?trim=${p}`)} aria-label={`${a.materials.tryIt}: ${t.trims[p].name}`}>
                    {a.materials.tryIt}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="fine">{t.trimNote}</p>
          </div>
          <div className="option-list" data-reveal>
            <h3 className="label">{a.materials.wheelsTitle}</h3>
            <ul>
              {WHEELS.map((w) => (
                <li key={w}>
                  <WheelGlyph wheel={w} />
                  <span className="option-list__text">
                    <strong>{t.wheels[w].name}</strong>
                    <span>{t.wheels[w].note}</span>
                  </span>
                  <Link className="option-list__try" href={cfg(`?wheel=${w}&view=wheel`)} aria-label={`${a.materials.tryIt}: ${t.wheels[w].name}`}>
                    {a.materials.tryIt}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="option-list" data-reveal>
            <h3 className="label">{a.materials.lightsTitle}</h3>
            <ul>
              {LIGHTS.map((l) => (
                <li key={l}>
                  <span className="swatch" style={{ background: LIGHT_SWATCH[l] }} aria-hidden="true" />
                  <span className="option-list__text">
                    <strong>{t.lights[l].name}</strong>
                    <span>{t.lights[l].note}</span>
                  </span>
                  <Link className="option-list__try" href={cfg(`?light=${l}`)} aria-label={`${a.materials.tryIt}: ${t.lights[l].name}`}>
                    {a.materials.tryIt}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="dims-title">
        <SectionHead kicker={a.dimensions.kicker} title={a.dimensions.title} id="dims-title" />
        <Proportions lang={lang} title={t.notes.proportionsTitle} note={a.dimensions.note} plateAlt={a.dimensions.plateAlt} />
        <aside className="note-card" aria-labelledby="cabin-title" data-reveal>
          <h3 id="cabin-title">{a.cabin.title}</h3>
          <p>{a.cabin.body}</p>
        </aside>
      </section>

      <section className="cta-band" aria-labelledby="next-title">
        <div className="wrap cta-band__inner" data-reveal>
          <h2 id="next-title" className="cta-band__title">
            {a.next.title}
          </h2>
          <p>{a.next.body}</p>
          <div className="model-card__actions">
            <Cta href={href(lang, "configure")} variant="light">
              {a.next.cta}
            </Cta>
            <Cta href={storyHref(lang, "one-line")} variant="outline-light">
              {a.next.story}
            </Cta>
          </div>
        </div>
      </section>
    </>
  );
}
