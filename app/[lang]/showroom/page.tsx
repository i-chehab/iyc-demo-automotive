import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ShowroomConfig } from "@/components/site/ShowroomConfig";
import { Cta, ExternalCta, RenderNote, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/showroom/", CONTENT[lang].showroom.meta, "campaign-hero", CONTENT[lang].showroom.imageAlt);
}

export default async function Showroom({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const s = c.showroom;

  return (
    <>
      <div className="page wrap">
        <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.showroom }]} />
        <div className="split-hero split-hero--wide">
          <SectionHead kicker={s.kicker} title={s.title} lede={s.lede} level={1} className="page-head" />
          <ShowroomConfig lang={lang} labels={s.yours} />
        </div>
      </div>

      <figure className="model-hero">
        <Picture name="campaign-hero" alt={s.imageAlt} sizes="100vw" />
        <RenderNote>{c.renderNote}</RenderNote>
      </figure>

      <section className="wrap section" aria-labelledby="ways-title">
        <h2 id="ways-title" className="section-title" data-reveal>
          {s.ways.title}
        </h2>
        <ul className="ways">
          {s.ways.items.map((w) => (
            <li key={w.title} data-reveal>
              <h3>{w.title}</h3>
              <p>{w.body}</p>
              <Cta href={href(lang, w.route)} variant="ghost">
                {w.cta}
              </Cta>
            </li>
          ))}
        </ul>
      </section>

      <section className="inquiry" aria-labelledby="contact-title">
        <div className="inquiry__inner" data-reveal>
          <span className="label">{s.contact.kicker}</span>
          <h2 id="contact-title" className="inquiry__title">
            {s.contact.title}
          </h2>
          <p className="inquiry__body">{s.contact.body}</p>
          <div className="inquiry__actions">
            <ExternalCta note={c.footer.externalNote}>{s.contact.cta}</ExternalCta>
          </div>
          <p className="inquiry__note">{s.contact.note}</p>
        </div>
      </section>

      <section className="wrap section faq" aria-labelledby="faq-title">
        <SectionHead kicker={s.kicker} title={s.faqTitle} id="faq-title" />
        <div className="faq__list">
          {s.faq.map((f) => (
            <details key={f.q} className="faq__item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
