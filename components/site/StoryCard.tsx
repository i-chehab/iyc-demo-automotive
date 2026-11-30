import Link from "next/link";
import type { Story } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { storyHref } from "@/lib/routes";
import { Picture } from "../Picture";

export function StoryCard({ lang, story, level = 3 }: { lang: Locale; story: Story; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <article className="story-card" data-reveal>
      <Link href={storyHref(lang, story.slug)} className="story-card__link">
        <Picture name={story.hero} alt="" sizes="(min-width: 900px) 46vw, 100vw" className="story-card__img" />
        <span className="label">
          {story.number} · {story.readTime}
        </span>
        <H className="story-card__title">{story.title}</H>
        <p className="story-card__dek">{story.dek}</p>
      </Link>
    </article>
  );
}
