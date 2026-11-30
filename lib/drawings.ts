import { readFileSync } from "node:fs";
import path from "node:path";

/** The side elevation, inlined so its stroke inherits colour and can be drawn in on scroll. */
export const SIDE_SVG = readFileSync(path.join(process.cwd(), "public/drawings/arc01-side.svg"), "utf8").replace(
  /<title>.*?<\/title>/,
  "",
);
