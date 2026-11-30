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
  return pageMeta(lang, "/studio/", CONTENT[lang].studio.meta, "side-profile", CONTENT[lang].studio.imageAlt);
}

export default async function Studio({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const s = c.studio;

  return (
    <>
      <div className="page wrap">
        <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.studio }]} />
        <SectionHead kicker={s.kicker} title={s.title} lede={s.lede} level={1} className="page-head" />
        <p className="honesty honesty--strong" role="note">
          {s.disclosure}
        </p>
      </div>

      <figure className="model-hero">
        <Picture name="side-profile" alt={s.imageAlt} sizes="100vw" />
        <RenderNote>{c.renderNote}</RenderNote>
      </figure>

      <section className="wrap section manifesto" aria-labelledby="manifesto-title">
        <h2 id="manifesto-title" className="section-title" data-reveal>
          {s.manifesto.title}
        </h2>
        <div className="manifesto__body">
          {s.manifesto.paragraphs.map((p) => (
            <p key={p} data-reveal>
              {p}
            </p>
          ))}
        </div>
      </section>

      <section className="wrap section" aria-labelledby="method-title">
        <h2 id="method-title" className="section-title" data-reveal>
          {s.method.title}
        </h2>
        <ol className="process__steps">
          {s.method.steps.map((st, i) => (
            <li key={st.title} data-reveal>
              <span className="process__num label" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section refuse" aria-labelledby="refuse-title">
        <h2 id="refuse-title" className="section-title section-title--sm" data-reveal>
          {s.refuse.title}
        </h2>
        <ul className="refuse__list" data-reveal>
          {s.refuse.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <div className="page-foot">
          <Cta href={href(lang, "design")} variant="ghost">
            {s.links.design}
          </Cta>
          <Cta href={href(lang, "technology")} variant="ghost">
            {s.links.technology}
          </Cta>
          <Cta href={href(lang, "showroom")}>{s.links.showroom}</Cta>
        </div>
      </section>
    </>
  );
}
