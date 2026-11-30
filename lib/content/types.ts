import type { RouteKey, StorySlug } from "../routes";

export interface PageMeta {
  title: string;
  description: string;
}

export interface Section {
  kicker: string;
  title: string;
  body: string;
}

export interface StoryBlock {
  /** "p" paragraph, "h" subheading, "quote" pull quote, "figure" an image by campaign name */
  type: "p" | "h" | "quote" | "figure";
  text?: string;
  image?: string;
  alt?: string;
  caption?: string;
}

export interface Story {
  slug: StorySlug;
  number: string;
  title: string;
  dek: string;
  readTime: string;
  hero: string;
  heroAlt: string;
  heroCaption: string;
  blocks: StoryBlock[];
  cta: { label: string; search: string };
}

export interface Study {
  id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  drawing: string;
  drawingAlt: string;
  intro: string;
  question: string;
  changes: string[];
  open: string[];
}

export interface Faq {
  q: string;
  a: string;
}

export interface SiteContent {
  nav: Record<RouteKey, string> & { label: string; menu: string; close: string; configureCta: string };
  breadcrumb: string;
  renderNote: string;
  /** Label for the owner-supplied AI-generated editorial concept images (not model-exact renders). */
  editorialNote: string;
  drawingNote: string;
  readMore: string;
  footer: {
    explore: string;
    brand: string;
    contact: string;
    external: string;
    externalNote: string;
    noindex: string;
  };
  notFound: { title: string; body: string; home: string };

  home: {
    meta: PageMeta;
    kicker: string;
    headline: string;
    lede: string;
    explore: string;
    configure: string;
    /** Open Graph alt: the OG image stays the model-exact campaign render. */
    heroAlt: string;
    /** Alt for the AI-generated editorial concept image on the cover. */
    coverAlt: string;
    intro: { kicker: string; title: string; body: string };
    range: { kicker: string; title: string; all: string };
    design: Section & { cta: string; imageAlt: string };
    configureBand: Section & { cta: string; imageAlt: string; stats: { n: string; label: string }[] };
    technology: Section & { cta: string; points: string[] };
    stories: { kicker: string; title: string; all: string };
    visit: { studio: Section & { cta: string }; showroom: Section & { cta: string } };
  };

  models: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    arc01: { tag: string; name: string; type: string; status: string; body: string; explore: string; configure: string; imageAlt: string };
    studiesTitle: string;
    studiesBody: string;
    studiesCta: string;
    matrix: { title: string; caption: string; cols: string[]; rows: { name: string; cells: string[] }[] };
  };

  arc01: {
    meta: PageMeta;
    kicker: string;
    type: string;
    lede: string;
    heroAlt: string;
    configure: string;
    toGallery: string;
    gallery: {
      kicker: string;
      title: string;
      prev: string;
      next: string;
      open: string;
      close: string;
      of: string;
      /** `editorial`: an AI-generated concept image, flagged on the slide and explained in `editorialNote`. */
      items: { image: string; alt: string; caption: string; editorial?: boolean }[];
      editorialFlag: string;
      editorialNote: string;
    };
    story: { kicker: string; title: string; lede: string; chapters: { title: string; body: string; cta: string; search: string }[] };
    materials: {
      kicker: string;
      title: string;
      body: string;
      imageAlt: string;
      paintsTitle: string;
      trimsTitle: string;
      wheelsTitle: string;
      lightsTitle: string;
      tryIt: string;
    };
    dimensions: { kicker: string; title: string; note: string; plateAlt: string };
    cabin: { title: string; body: string };
    next: { title: string; body: string; cta: string; story: string };
  };

  studies: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    honesty: string;
    changesTitle: string;
    questionTitle: string;
    openTitle: string;
    legend: { study: string; arc: string };
    items: Study[];
    back: string;
  };

  configure: {
    meta: PageMeta;
    showroom: string;
    looks: { kicker: string; title: string; lede: string };
    closer: { kicker: string; title: string };
  };

  design: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    heroAlt: string;
    principles: { kicker: string; title: string; items: { title: string; body: string }[] };
    elevation: { kicker: string; title: string; body: string };
    decisions: { kicker: string; title: string };
    palette: Section & { imageAlt: string };
    proportions: Section;
  };

  technology: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    honesty: string;
    imageAlt: string;
    sections: { title: string; body: string }[];
    facts: { title: string; items: { k: string; v: string }[] };
    pipeline: { title: string; steps: string[] };
    cta: { title: string; body: string; label: string };
  };

  studio: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    disclosure: string;
    manifesto: { title: string; paragraphs: string[] };
    method: { title: string; steps: { title: string; body: string }[] };
    refuse: { title: string; items: string[] };
    imageAlt: string;
    links: { design: string; technology: string; showroom: string };
  };

  stories: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    by: string;
    items: Story[];
    more: string;
  };

  showroom: {
    meta: PageMeta;
    kicker: string;
    title: string;
    lede: string;
    yours: {
      title: string;
      none: string;
      start: string;
      continue: string;
      code: string;
    };
    ways: { title: string; items: { title: string; body: string; cta: string; route: RouteKey }[] };
    contact: { kicker: string; title: string; body: string; cta: string; note: string };
    faqTitle: string;
    faq: Faq[];
    imageAlt: string;
  };
}
