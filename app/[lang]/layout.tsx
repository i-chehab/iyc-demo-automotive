import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVars } from "@/lib/fonts";
import { DICTS, DIR, LOCALES, isLocale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = DICTS[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: t.meta.title,
    description: t.meta.description,
    applicationName: "Ostrel ARC-01 (IYC concept demo)",
    alternates: {
      canonical: `/${lang}/`,
      languages: { en: "/en/", ar: "/ar/", "x-default": "/en/" },
    },
    openGraph: {
      type: "website",
      title: t.meta.title,
      description: t.meta.description,
      url: `/${lang}/`,
      siteName: "Ostrel Form Studio — IYC concept demo",
      locale: lang === "ar" ? "ar" : "en",
      images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: t.meta.ogAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.title,
      description: t.meta.description,
      images: ["/images/og-image.jpg"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#ecebe6",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} dir={DIR[lang]} className={fontVars} data-motion="full">
      <body>{children}</body>
    </html>
  );
}
