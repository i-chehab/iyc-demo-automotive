/** Absolute origin used for canonical/OG URLs. Override at build time for a real host. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:4172").replace(/\/$/, "");
