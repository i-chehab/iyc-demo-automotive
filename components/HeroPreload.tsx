"use client";

import { preload } from "react-dom";

/**
 * Preloads the page hero. Server-side rendering still writes the <link rel="preload"> into <head>,
 * but because this runs in a client component the hint is not written into the route's RSC
 * payload, so a page that merely prefetches this route does not download its hero image.
 */
export function HeroPreload({ href, srcSet, sizes }: { href: string; srcSet: string; sizes: string }) {
  preload(href, { as: "image", imageSrcSet: srcSet, imageSizes: sizes, type: "image/avif", fetchPriority: "high" });
  return null;
}
