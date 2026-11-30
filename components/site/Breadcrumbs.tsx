import Link from "next/link";

/** Trail of links ending in the current page (aria-current, not a link). */
export function Breadcrumbs({ label, items }: { label: string; items: { name: string; href?: string }[] }) {
  return (
    <nav className="crumbs" aria-label={label}>
      <ol>
        {items.map((it, i) =>
          it.href && i < items.length - 1 ? (
            <li key={it.name}>
              <Link href={it.href}>{it.name}</Link>
            </li>
          ) : (
            <li key={it.name} aria-current="page">
              {it.name}
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}
