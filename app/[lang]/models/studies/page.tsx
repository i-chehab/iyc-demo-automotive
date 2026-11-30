import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Cta, SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/models/studies/", CONTENT[lang].studies.meta, "side-profile");
}

export default async function Studies({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const s = c.studies;

  return (
    <div className="page wrap">
      <Breadcrumbs
        label={c.breadcrumb}
        items={[
          { name: c.nav.home, href: href(lang, "home") },
          { name: c.nav.models, href: href(lang, "models") },
          { name: c.nav.studies },
        ]}
      />
      <SectionHead kicker={s.kicker} title={s.title} lede={s.lede} level={1} className="page-head" />
      <p className="honesty" role="note">
        {s.honesty}
      </p>

      {s.items.map((st) => (
        <article key={st.id} id={st.id} className="study" aria-labelledby={`${st.id}-title`}>
          <header className="study__head" data-reveal>
            <span className="tag tag--outline">{st.status}</span>
            <h2 id={`${st.id}-title`} className="section-title">
              {st.code} · {st.name}
            </h2>
            <p className="model-card__type">{st.type}</p>
          </header>
          <figure className="study__drawing" data-reveal>
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG line drawing */}
            <img src={st.drawing} alt={st.drawingAlt} width={5490} height={1440} loading="lazy" />
            <figcaption className="study__legend">
              <span className="legend legend--solid">{s.legend.study}</span>
              <span className="legend legend--dash">{s.legend.arc}</span>
              <span className="label">{c.drawingNote}</span>
            </figcaption>
          </figure>
          <div className="study__cols">
            <p className="study__intro" data-reveal>
              {st.intro}
            </p>
            <div data-reveal>
              <h3 className="label">{s.questionTitle}</h3>
              <p className="study__question">{st.question}</p>
            </div>
            <div data-reveal>
              <h3 className="label">{s.changesTitle}</h3>
              <ul className="ticks">
                {st.changes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div data-reveal>
              <h3 className="label">{s.openTitle}</h3>
              <ul className="ticks ticks--open">
                {st.open.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      ))}

      <div className="page-foot">
        <Cta href={href(lang, "models")} variant="ghost">
          {s.back}
        </Cta>
        <Cta href={href(lang, "arc01")}>{c.models.arc01.explore}</Cta>
      </div>
    </div>
  );
}
