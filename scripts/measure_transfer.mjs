#!/usr/bin/env node
// Wire transfer per page, measured in Chromium through CDP (encodedDataLength, i.e. bytes on the
// wire after gzip), split into html / js / css / image / font / other. Two states per page:
// "initial" (load + network idle, no scrolling) and "scrolled" (after scrolling to the bottom so
// lazy images load). Run against two static servers to compare builds with the same method:
//
//   node scripts/serve-static.mjs --port 4301 --dir <baseline out> &
//   node scripts/serve-static.mjs --port 4302 --dir out &
//   E2E_CHROMIUM=/path/to/chrome node scripts/measure_transfer.mjs http://127.0.0.1:4301 http://127.0.0.1:4302
import { chromium } from "@playwright/test";

const bases = process.argv.slice(2);
if (!bases.length) {
  console.error("usage: measure_transfer.mjs <base url> [<base url> ...]");
  process.exit(1);
}
const PAGES = ["/en/", "/ar/", "/en/models/arc-01/", "/ar/models/arc-01/", "/en/showroom/"];
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true },
};

const kind = (url, mime = "") => {
  if (/\.glb(\?|$)/.test(url)) return "glb";
  if (mime.startsWith("image/") || /\.(avif|webp|png|jpe?g|svg)(\?|$)/.test(url)) return "image";
  if (mime.includes("javascript") || /\.js(\?|$)/.test(url)) return "js";
  if (mime.includes("css") || /\.css(\?|$)/.test(url)) return "css";
  if (mime.includes("html")) return "html";
  if (/\.woff2?(\?|$)/.test(url)) return "font";
  return "other";
};

async function measure(browser, base, path, vp) {
  const ctx = await browser.newContext(VIEWPORTS[vp]);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  const reqs = new Map();
  const done = [];
  cdp.on("Network.responseReceived", (e) => reqs.set(e.requestId, { url: e.response.url, mime: e.response.mimeType }));
  cdp.on("Network.loadingFinished", (e) => {
    const r = reqs.get(e.requestId);
    if (r) done.push({ ...r, bytes: e.encodedDataLength });
  });
  const snap = () => {
    const t = { total: 0, html: 0, js: 0, css: 0, image: 0, font: 0, glb: 0, other: 0 };
    for (const d of done) {
      t[kind(d.url, d.mime)] += d.bytes;
      t.total += d.bytes;
    }
    return { t, images: done.filter((d) => kind(d.url, d.mime) === "image").map((d) => `${d.url.replace(/^.*\/images\//, "")} ${(d.bytes / 1024).toFixed(1)}`) };
  };
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const initial = snap();
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  const scrolled = snap();
  await ctx.close();
  return { initial, scrolled };
}

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });
const kb = (n) => (n / 1024).toFixed(1).padStart(7);
for (const vp of Object.keys(VIEWPORTS)) {
  console.log(`\n## ${vp}  (KiB on the wire, cache disabled)`);
  console.log(`${"page".padEnd(22)} ${"build".padEnd(24)} ${"state".padEnd(9)} ${"total".padStart(7)} ${"html".padStart(7)} ${"js".padStart(7)} ${"css".padStart(7)} ${"image".padStart(7)} ${"font".padStart(7)} ${"glb".padStart(7)}`);
  for (const path of PAGES) {
    for (const base of bases) {
      const r = await measure(browser, base, path, vp);
      for (const state of ["initial", "scrolled"]) {
        const t = r[state].t;
        console.log(`${path.padEnd(22)} ${base.padEnd(24)} ${state.padEnd(9)} ${kb(t.total)} ${kb(t.html)} ${kb(t.js)} ${kb(t.css)} ${kb(t.image)} ${kb(t.font)} ${kb(t.glb)}`);
      }
      if (process.env.VERBOSE) console.log("   initial images: " + r.initial.images.join(" | "));
    }
  }
}
await browser.close();
