import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import "../site.css";
import { Reveal } from "@/components/Reveal";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CONTENT } from "@/lib/content";
import { fontVars } from "@/lib/fonts";
import { DICTS, DIR, LOCALES, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Route pages override title/description/canonical; this is the fallback for the segment.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/", CONTENT[lang].home.meta);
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
  const c = CONTENT[lang];
  const t = DICTS[lang];
  return (
    <html lang={lang} dir={DIR[lang]} className={fontVars} data-motion="full">
      <body>
        <a className="skip" href="#main">
          {lang === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}
        </a>
        <SiteHeader
          lang={lang}
          t={{
            brandSub: t.brandSub,
            navLabel: c.nav.label,
            menu: c.nav.menu,
            close: c.nav.close,
            configure: c.nav.configureCta,
            links: {
              home: c.nav.home,
              models: c.nav.models,
              arc01: c.nav.arc01,
              studies: c.nav.studies,
              configure: c.nav.configure,
              design: c.nav.design,
              technology: c.nav.technology,
              stories: c.nav.stories,
              studio: c.nav.studio,
              showroom: c.nav.showroom,
            },
            langLabel: t.langSwitch.label,
            langTarget: t.langSwitch.target,
          }}
        />
        <p className="demo-ribbon" role="note">
          {t.demoBadge}
        </p>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter lang={lang} />
        <Reveal />
      </body>
    </html>
  );
}
