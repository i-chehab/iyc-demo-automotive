import type { Locale } from "../i18n";
import { ar } from "./ar";
import { en } from "./en";
import type { SiteContent } from "./types";

export const CONTENT: Record<Locale, SiteContent> = { en, ar };
export type { SiteContent, Story, Study } from "./types";
