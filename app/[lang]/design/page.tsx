import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Proportions } from "@/components/site/Proportions";
import { Cta, RenderNote, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { SIDE_SVG } from "@/lib/drawings";
import { DICTS, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { PAINTS, PAINT_SPECS } from "@/lib/options";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/design/", CONTENT[lang].design.meta, "detail-shoulder", CONTENT[lang].design.heroAlt);
}

export default async function Design({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const d = c.design;
  const t = DICTS[lang];

  return (
    <>
      <div className="page wrap">
        <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.design }]} />
        <div className="split-hero">
          <SectionHead kicker={d.kicker} title={d.title} lede={d.lede} level={1} className="page-head" />
          <figure className="split-hero__media">
            <Picture name="detail-shoulder" alt={d.heroAlt} sizes="(min-width: 1024px) 40vw, 100vw" priority className="pic--portrait" />
            <RenderNote>{c.renderNote}</RenderNote>
          </figure>
        </div>
      </div>

      <section className="wrap section" aria-labelledby="principles-title">
        <SectionHead kicker={d.principles.kicker} title={d.principles.title} id="principles-title" />
        <ol className="principles">
          {d.principles.items.map((p, i) => (
            <li key={p.title} data-reveal>
              <span className="chapter__num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section" aria-labelledby="elevation-title">
        <SectionHead kicker={d.elevation.kicker} title={d.elevation.title} lede={d.elevation.body} id="elevation-title" />
        <figure className="drawing drawing--side drawing--animate" data-reveal>
          <div className="drawing__svg" role="img" aria-label={t.notes.drawingSide} dangerouslySetInnerHTML={{ __html: SIDE_SVG }} />
          <figcaption className="label">
            <span dir="ltr">ARC—01 · </span>
            {t.notes.drawingSide}
          </figcaption>
        </figure>
      </section>

      <section className="wrap section" aria-labelledby="decisions-title">
        <SectionHead kicker={d.decisions.kicker} title={d.decisions.title} id="decisions-title" />
        <ol className="chapters">
          {c.arc01.story.chapters.map((ch, i) => (
            <li key={ch.title} className="chapter" data-reveal>
              <span className="chapter__num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="chapter__title">{ch.title}</h3>
              <p className="chapter__body">{ch.body}</p>
              <Link className="text-link" href={href(lang, "configure", ch.search)}>
                {ch.cta}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section feature" aria-labelledby="palette-title">
        <figure className="feature__media" data-reveal>
          <Picture name="materials" alt={d.palette.imageAlt} sizes="(min-width: 1024px) 58vw, 100vw" />
          <RenderNote>{c.renderNote}</RenderNote>
        </figure>
        <div className="feature__text">
          <SectionHead kicker={d.palette.kicker} title={d.palette.title} id="palette-title" />
          <p data-reveal>{d.palette.body}</p>
          <ul className="palette" data-reveal>
            {PAINTS.map((p) => (
              <li key={p}>
                <Link href={href(lang, "configure", `?paint=${p}`)}>
                  <span className="swatch swatch--lg" style={{ background: PAINT_SPECS[p].color }} aria-hidden="true" />
                  <span>{t.paints[p].name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="prop-title">
        <SectionHead kicker={d.proportions.kicker} title={d.proportions.title} lede={d.proportions.body} id="prop-title" />
        <Proportions lang={lang} title={c.arc01.dimensions.title} note={c.arc01.dimensions.note} plateAlt={c.arc01.dimensions.plateAlt} />
        <div className="page-foot">
          <Cta href={href(lang, "arc01")}>{c.models.arc01.explore}</Cta>
          <Cta href={href(lang, "technology")} variant="ghost">
            {c.home.technology.cta}
          </Cta>
        </div>
      </section>
    </>
  );
}
