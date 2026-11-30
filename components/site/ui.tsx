import Link from "next/link";
import { INQUIRY_URL } from "@/lib/i18n";

/** Kicker + section title. The heading level is a prop so each page keeps a clean outline. */
export function SectionHead({
  kicker,
  title,
  lede,
  id,
  level = 2,
  className = "",
}: {
  kicker: string;
  title: string;
  lede?: string;
  id?: string;
  level?: 1 | 2;
  className?: string;
}) {
  const H = level === 1 ? "h1" : "h2";
  return (
    <header className={`section-head ${className}`} data-reveal>
      <span className="label">{kicker}</span>
      <H id={id} className={level === 1 ? "page-title" : "section-title"}>
        {title}
      </H>
      {lede ? <p className="section-lede">{lede}</p> : null}
    </header>
  );
}

/** Internal call to action; the arrow mirrors in RTL. */
export function Cta({
  href,
  children,
  variant = "solid",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "ghost" | "light" | "outline-light" | "text";
  className?: string;
}) {
  return (
    <Link href={href} className={`btn btn--${variant} ${className}`}>
      <span>{children}</span>
      <span className="btn__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}

/** The only external destination on the site. Opens in a new tab; nothing is submitted. */
export function ExternalCta({ children, note, variant = "light" }: { children: React.ReactNode; note: string; variant?: "light" | "solid" }) {
  return (
    <a className={`btn btn--${variant}`} href={INQUIRY_URL} target="_blank" rel="noopener noreferrer">
      <span>{children}</span>
      <span className="sr-only"> ({note})</span>
      <span className="btn__arrow" aria-hidden="true">
        ↗
      </span>
    </a>
  );
}

/** Small honesty label under every render. */
export function RenderNote({ children, tone = "dark" }: { children: React.ReactNode; tone?: "dark" | "light" }) {
  return <span className={`render-note render-note--${tone}`}>{children}</span>;
}
