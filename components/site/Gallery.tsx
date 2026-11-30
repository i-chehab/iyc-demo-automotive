"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export interface GalleryLabels {
  title: string;
  prev: string;
  next: string;
  open: string;
  close: string;
  of: string;
}

/**
 * Exterior gallery: one large frame, previous/next, thumbnails, arrow keys (mirrored in RTL),
 * horizontal swipe (vertical scrolling is never captured) and a full-screen <dialog>.
 * Slides are server-rendered <picture>s; hidden ones stay lazy until shown.
 */
export function Gallery({
  labels,
  slides,
  full,
  thumbs,
  captions,
  rtl,
}: {
  labels: GalleryLabels;
  slides: ReactNode[];
  full: ReactNode[];
  thumbs: ReactNode[];
  captions: string[];
  rtl: boolean;
}) {
  const [i, setI] = useState(0);
  const n = slides.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const forward = (e.key === "ArrowRight") !== rtl;
    go(forward ? 1 : -1);
    e.preventDefault();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") start.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) go((dx < 0) !== rtl ? 1 : -1);
  };

  const counter = (
    <span className="gallery__count label" dir="ltr">
      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
    </span>
  );

  return (
    <div className="gallery" role="region" aria-roledescription="carousel" aria-label={labels.title} onKeyDown={onKey}>
      <div className="gallery__stage" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (start.current = null)}>
        {slides.map((s, k) => (
          <figure
            key={k}
            className="gallery__slide"
            hidden={k !== i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} ${labels.of} ${n}`}
          >
            {s}
          </figure>
        ))}
        <button type="button" className="gallery__nav gallery__nav--prev" onClick={() => go(-1)} aria-label={labels.prev}>
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" className="gallery__nav gallery__nav--next" onClick={() => go(1)} aria-label={labels.next}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="gallery__bar">
        <p className="gallery__caption" aria-live="polite">
          {counter}
          <span>{captions[i]}</span>
        </p>
        <button type="button" className="chip" onClick={() => dialogRef.current?.showModal()} data-testid="gallery-open">
          {labels.open}
        </button>
      </div>
      <ul className="gallery__thumbs">
        {thumbs.map((t, k) => (
          <li key={k}>
            <button
              type="button"
              aria-current={k === i ? "true" : undefined}
              aria-label={`${captions[k]} (${k + 1} ${labels.of} ${n})`}
              onClick={() => setI(k)}
            >
              {t}
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialogRef} className="lightbox" aria-label={labels.title} onKeyDown={onKey}>
        <div className="lightbox__frame">{full[i]}</div>
        <div className="lightbox__bar">
          <button type="button" className="chip" onClick={() => go(-1)}>
            {labels.prev}
          </button>
          <p className="lightbox__caption">
            {counter} <span>{captions[i]}</span>
          </p>
          <button type="button" className="chip" onClick={() => go(1)}>
            {labels.next}
          </button>
          <button type="button" className="chip chip--close" onClick={() => dialogRef.current?.close()} autoFocus>
            {labels.close}
          </button>
        </div>
      </dialog>
    </div>
  );
}
