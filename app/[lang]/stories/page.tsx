import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { StoryCard } from "@/components/site/StoryCard";
import { SectionHead } from "@/components/site/ui";
import { CONTENT } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { href } from "@/lib/routes";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/stories/", CONTENT[lang].stories.meta, "detail-light");
}

export default async function Stories({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = CONTENT[lang];
  return (
    <div className="page wrap">
      <Breadcrumbs label={c.breadcrumb} items={[{ name: c.nav.home, href: href(lang, "home") }, { name: c.nav.stories }]} />
      <SectionHead kicker={c.stories.kicker} title={c.stories.title} lede={c.stories.lede} level={1} className="page-head" />
      <div className="story-grid story-grid--index">
        {c.stories.items.map((s) => (
          <StoryCard key={s.slug} lang={lang} story={s} level={2} />
        ))}
      </div>
    </div>
  );
}
