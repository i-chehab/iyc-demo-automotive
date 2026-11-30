import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Cta, RenderNote, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/technology/", CONTENT[lang].technology.meta, "detail-light", CONTENT[lang].technology.imageAlt);
}

export default async function Technology({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const x = c.technology;

  return (
    <>
      <div className="page wrap">
        <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.technology }]} />
        <div className="split-hero">
          <div>
            <SectionHead kicker={x.kicker} title={x.title} lede={x.lede} level={1} className="page-head" />
            <p className="honesty" role="note">
              {x.honesty}
            </p>
          </div>
          <figure className="split-hero__media">
            <Picture name="detail-light" alt={x.imageAlt} sizes="(min-width: 1024px) 40vw, 100vw" priority className="pic--portrait" />
            <RenderNote>{c.renderNote}</RenderNote>
          </figure>
        </div>
      </div>

      <section className="wrap section" aria-label={x.kicker}>
        <ol className="tech-grid">
          {x.sections.map((s, i) => (
            <li key={s.title} data-reveal>
              <span className="chapter__num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="tech-grid__title">{s.title}</h2>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section" aria-labelledby="pipeline-title">
        <h2 id="pipeline-title" className="section-title section-title--sm" data-reveal>
          {x.pipeline.title}
        </h2>
        <ol className="pipeline" data-reveal>
          {x.pipeline.steps.map((s, i) => (
            <li key={s}>
              <span className="label" dir="ltr">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section" aria-labelledby="facts-title">
        <h2 id="facts-title" className="section-title section-title--sm" data-reveal>
          {x.facts.title}
        </h2>
        <dl className="facts facts--wide" data-reveal>
          {x.facts.items.map((f) => (
            <div key={f.k}>
              <dt className="label">{f.k}</dt>
              <dd>
                <bdi>{f.v}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="cta-band" aria-labelledby="tech-cta-title">
        <div className="wrap cta-band__inner" data-reveal>
          <h2 id="tech-cta-title" className="cta-band__title">
            {x.cta.title}
          </h2>
          <p>{x.cta.body}</p>
          <Cta href={href(lang, "configure")} variant="light">
            {x.cta.label}
          </Cta>
        </div>
      </section>
    </>
  );
}
