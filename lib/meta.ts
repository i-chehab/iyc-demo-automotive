import type { Metadata } from "next";
import { imageUrl } from "@/components/Picture";
import type { Locale } from "./i18n";
import { ALLOW_INDEXING, SITE_URL } from "./site";

/** Per-route metadata: title, canonical + hreflang alternates, Open Graph image, robots. */
export function pageMeta(
  lang: Locale,
  path: string,
  m: { title: string; description: string },
  image = "campaign-hero",
  imageAlt?: string,
): Metadata {
  const og = image.startsWith("/") ? image : imageUrl(image, 1200);
  return {
    metadataBase: new URL(SITE_URL),
    title: m.title,
    description: m.description,
    applicationName: "Ostrel ARC-01 (IYC concept demo)",
    robots: ALLOW_INDEXING ? undefined : { index: false, follow: false },
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/en${path}` },
    },
    openGraph: {
      type: "website",
      title: m.title,
      description: m.description,
      url: `/${lang}${path}`,
      siteName: "Ostrel Form Studio — IYC concept demo",
      locale: lang === "ar" ? "ar" : "en",
      images: [{ url: og, alt: imageAlt ?? m.title }],
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description, images: [og] },
  };
}
