/** Absolute origin used for canonical/OG URLs. Override at build time for a real host. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:4172").replace(/\/$/, "");

/**
 * Search indexing stays off (robots noindex) until the owner approves publication.
 * Build with NEXT_PUBLIC_ALLOW_INDEXING=1 to drop the noindex directive.
 */
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "1";
