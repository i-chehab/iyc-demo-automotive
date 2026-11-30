import Link from "next/link";
import { CONTENT } from "@/lib/content";
import { DICTS, INQUIRY_URL, type Locale } from "@/lib/i18n";
import { href, type RouteKey } from "@/lib/routes";
import { BrandMark } from "./SiteHeader";

const EXPLORE: RouteKey[] = ["models", "arc01", "studies", "configure"];
const BRAND: RouteKey[] = ["design", "technology", "stories", "studio"];

export function SiteFooter({ lang }: { lang: Locale }) {
  const c = CONTENT[lang];
  const t = DICTS[lang];
  const col = (title: string, keys: RouteKey[]) => (
    <div className="footer-col">
      <h2 className="label">{title}</h2>
      <ul>
        {keys.map((k) => (
          <li key={k}>
            <Link href={href(lang, k)}>{c.nav[k]}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="footer-brand">
          <Link className="brand" href={href(lang, "home")} aria-label={`Ostrel — ${c.nav.home}`}>
            <BrandMark />
            <span className="brand__word" dir="ltr">
              OSTREL
            </span>
          </Link>
          <p>{t.footer.disclaimer}</p>
        </div>
        {col(c.footer.explore, EXPLORE)}
        {col(c.footer.brand, BRAND)}
        <div className="footer-col">
          <h2 className="label">{c.footer.contact}</h2>
          <ul>
            <li>
              <Link href={href(lang, "showroom")}>{c.nav.showroom}</Link>
            </li>
            <li>
              <a href={INQUIRY_URL} target="_blank" rel="noopener noreferrer">
                <bdi>{c.footer.external}</bdi> <span aria-hidden="true">↗</span>
                <span className="sr-only"> ({c.footer.externalNote})</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="site-footer__assets">{t.footer.assets}</p>
      <div className="site-footer__row">
        <span className="label">{t.footer.copyright}</span>
        <span className="label">{c.footer.noindex}</span>
      </div>
    </footer>
  );
}
