import type { Locale } from "./i18n";

/** Every page of the site, per locale. Paths are locale-relative and end with "/" (trailingSlash export). */
export const ROUTES = {
  home: "/",
  models: "/models/",
  arc01: "/models/arc-01/",
  studies: "/models/studies/",
  configure: "/configure/",
  design: "/design/",
  technology: "/technology/",
  stories: "/stories/",
  studio: "/studio/",
  showroom: "/showroom/",
} as const;

export type RouteKey = keyof typeof ROUTES;

export const STORY_SLUGS = ["one-line", "light-signature"] as const;
export type StorySlug = (typeof STORY_SLUGS)[number];

export function href(lang: Locale, key: RouteKey, search = ""): string {
  return `/${lang}${ROUTES[key]}${search}`;
}

export function storyHref(lang: Locale, slug: StorySlug): string {
  return `/${lang}/stories/${slug}/`;
}

/** Primary navigation, in order. */
export const NAV: RouteKey[] = ["models", "design", "technology", "stories", "studio", "showroom"];

/** Strip the locale prefix: "/ar/models/arc-01/" -> "/models/arc-01/". */
export function localPath(pathname: string): string {
  const m = pathname.match(/^\/(en|ar)(\/.*)?$/);
  const rest = m ? (m[2] ?? "/") : pathname;
  return rest.endsWith("/") ? rest : `${rest}/`;
}

/** Is `key` the current section? Home only matches itself; others match their subtree. */
export function isActive(pathname: string, key: RouteKey): boolean {
  const p = localPath(pathname);
  const r = ROUTES[key];
  return key === "home" ? p === "/" : p === r || p.startsWith(r);
}
