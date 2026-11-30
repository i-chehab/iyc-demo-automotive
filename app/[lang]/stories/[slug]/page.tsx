import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { StoryCard } from "@/components/site/StoryCard";
import { Cta, RenderNote } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { LOCALES, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { STORY_SLUGS, href } from "@/lib/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => STORY_SLUGS.map((slug) => ({ lang, slug })));
}

function find(lang: string, slug: string) {
  if (!isLocale(lang)) return null;
  return CONTENT[lang].stories.items.find((s) => s.slug === slug) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const story = find(lang, slug);
  if (!story || !isLocale(lang)) return {};
  return pageMeta(
    lang,
    `/stories/${slug}/`,
    { title: `${story.title} — ${CONTENT[lang].stories.meta.title}`, description: story.dek },
    story.hero,
    story.heroAlt,
  );
}

export default async function StoryPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const story = find(lang, slug);
  if (!story || !isLocale(lang)) notFound();
  const c = CONTENT[lang];
  const others = c.stories.items.filter((s) => s.slug !== slug);

  return (
    <article className="article">
      <div className="wrap article__head">
        <Breadcrumbs
          label={c.breadcrumb}
          items={[
            { name: c.nav.home, href: href(lang, "home") },
            { name: c.nav.stories, href: href(lang, "stories") },
            { name: story.title },
          ]}
        />
        <p className="label">
          {story.number} · {c.stories.by} · {story.readTime}
        </p>
        <h1 className="article__title">{story.title}</h1>
        <p className="article__dek">{story.dek}</p>
      </div>
      <figure className="article__hero">
        <Picture name={story.hero} alt={story.heroAlt} sizes="100vw" priority />
        <figcaption className="wrap">
          <span>{story.heroCaption}</span>
          <RenderNote>{c.renderNote}</RenderNote>
        </figcaption>
      </figure>
      <div className="article__body wrap">
        {story.blocks.map((b, i) => {
          if (b.type === "h") return <h2 key={i}>{b.text}</h2>;
          if (b.type === "quote")
            return (
              <blockquote key={i} className="pull" data-reveal>
                <p>{b.text}</p>
              </blockquote>
            );
          if (b.type === "figure" && b.image)
            return (
              <figure key={i} className="article__figure" data-reveal>
                <Picture name={b.image} alt={b.alt ?? ""} sizes="(min-width: 900px) 720px, 100vw" />
                <figcaption>
                  <span>{b.caption}</span> <RenderNote>{c.renderNote}</RenderNote>
                </figcaption>
              </figure>
            );
          return <p key={i}>{b.text}</p>;
        })}
        <p className="article__cta">
          <Cta href={href(lang, "configure", story.cta.search)}>{story.cta.label}</Cta>
        </p>
      </div>
      <aside className="wrap section" aria-labelledby="more-title">
        <h2 id="more-title" className="section-title section-title--sm">
          {c.stories.more}
        </h2>
        <div className="story-grid story-grid--single">
          {others.map((s) => (
            <StoryCard key={s.slug} lang={lang} story={s} />
          ))}
        </div>
      </aside>
    </article>
  );
}
