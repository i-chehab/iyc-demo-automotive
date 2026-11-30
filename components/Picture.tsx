import manifest from "@/lib/image-manifest.json";
import { HeroPreload } from "./HeroPreload";

type Entry = { w: number; h: number; widths: number[] };
const IMAGES = manifest as Record<string, Entry>;

export function imageEntry(name: string): Entry {
  const e = IMAGES[name];
  if (!e) throw new Error(`Unknown image "${name}": run scripts/encode_images.py`);
  return e;
}

/** Largest WebP variant up to `max` px wide, for OG tags and other single-URL uses. */
export function imageUrl(name: string, max = 1600): string {
  const e = imageEntry(name);
  const w = [...e.widths].reverse().find((x) => x <= max) ?? e.widths[0]!;
  return `/images/campaign/${name}-${w}.webp`;
}

/**
 * Responsive AVIF/WebP picture from the encoded campaign set. Intrinsic width/height are
 * always set so the layout never shifts; `priority` is reserved for the one hero per page.
 */
export function Picture({
  name,
  alt,
  sizes,
  className,
  priority = false,
}: {
  name: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const e = imageEntry(name);
  const set = (ext: string) => e.widths.map((w) => `/images/campaign/${name}-${w}.${ext} ${w}w`).join(", ");
  const fallbackW = [...e.widths].reverse().find((x) => x <= 1600) ?? e.widths[0]!;
  // hero only: let the browser start the AVIF download from the <head>. Issued from a client
  // component: a server-side preload() also lands in the route's RSC prefetch payload, which made
  // every page that prefetched this route download its hero image too.
  const hint = priority ? <HeroPreload href={`/images/campaign/${name}-${fallbackW}.avif`} srcSet={set("avif")} sizes={sizes} /> : null;
  return (
    <>
      {hint}
      <picture className={className}>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
        <img
          src={`/images/campaign/${name}-${fallbackW}.webp`}
          alt={alt}
          width={e.w}
          height={e.h}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : undefined}
        />
      </picture>
    </>
  );
}
