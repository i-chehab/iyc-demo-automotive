import Link from "next/link";

export default function LanguageGate() {
  return (
    <main className="gate">
      <meta httpEquiv="refresh" content="0; url=/en/" />
      <p className="label">OSTREL · ARC—01 · IYC concept demo</p>
      <ul className="gate__list">
        <li>
          <Link href="/en/" hrefLang="en" lang="en">
            English
          </Link>
        </li>
        <li>
          <Link href="/ar/" hrefLang="ar" lang="ar" dir="rtl">
            العربية
          </Link>
        </li>
      </ul>
    </main>
  );
}
