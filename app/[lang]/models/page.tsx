import type { Metadata } from "next";
import Link from "next/link";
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
  return pageMeta(lang, "/models/", CONTENT[lang].models.meta, "front-three-quarter", CONTENT[lang].models.arc01.imageAlt);
}

export default async function Models({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const m = c.models;

  return (
    <div className="page wrap">
      <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.models }]} />
      <SectionHead kicker={m.kicker} title={m.title} lede={m.lede} level={1} className="page-head" />

      <article className="flagship" aria-labelledby="arc01-name" data-reveal>
        <Link href={href(lang, "arc01")} className="flagship__media" tabIndex={-1} aria-hidden="true">
          <Picture name="front-three-quarter" alt="" sizes="(min-width: 1024px) 64vw, 100vw" />
        </Link>
        <RenderNote>{c.renderNote}</RenderNote>
        <div className="flagship__body">
          <span className="tag">{m.arc01.tag}</span>
          <h2 id="arc01-name" className="flagship__name" dir="ltr">
            {m.arc01.name}
          </h2>
          <p className="model-card__type">{m.arc01.type}</p>
          <p className="flagship__status label">{m.arc01.status}</p>
          <p>{m.arc01.body}</p>
          <div className="model-card__actions">
            <Cta href={href(lang, "arc01")}>{m.arc01.explore}</Cta>
            <Cta href={href(lang, "configure")} variant="ghost">
              {m.arc01.configure}
            </Cta>
          </div>
        </div>
      </article>

      <section className="studies-list" aria-labelledby="studies-title">
        <div className="section-row">
          <SectionHead kicker={c.nav.studies} title={m.studiesTitle} lede={m.studiesBody} id="studies-title" />
          <Cta href={href(lang, "studies")} variant="ghost">
            {m.studiesCta}
          </Cta>
        </div>
        <div className="range__grid range__grid--studies">
          {c.studies.items.map((s) => (
            <article key={s.id} className="model-card model-card--study" data-reveal>
              <Link href={`${href(lang, "studies")}#${s.id}`} className="model-card__link">
                <span className="model-card__drawing">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG line drawing */}
                  <img src={s.drawing} alt={s.drawingAlt} width={5490} height={1440} loading="lazy" />
                </span>
                <span className="tag tag--outline">{s.status}</span>
                <h3 className="model-card__name">
                  {s.code} · {s.name}
                </h3>
                <p className="model-card__type">{s.type}</p>
                <p>{s.question}</p>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="matrix" aria-labelledby="matrix-title" data-reveal>
        <h2 id="matrix-title" className="section-title section-title--sm">
          {m.matrix.title}
        </h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="matrix-title">
          <table>
            <caption className="sr-only">{m.matrix.caption}</caption>
            <thead>
              <tr>
                <td />
                {m.matrix.cols.map((col) => (
                  <th key={col} scope="col">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.matrix.rows.map((r) => (
                <tr key={r.name}>
                  <th scope="row">
                    <bdi>{r.name}</bdi>
                  </th>
                  {r.cells.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
