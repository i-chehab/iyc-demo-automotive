"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ArcEngine } from "@/lib/engine";
import { DICTS } from "@/lib/i18n";
import { VIEWS, type View } from "@/lib/options";
import { useStudio } from "./StudioProvider";

type Status = "idle" | "loading" | "ready" | "error" | "fallback";

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Viewer() {
  const { locale, config, view, viewRequest, requestView, clearView, reducedMotion, stageRef } = useStudio();
  const t = DICTS[locale];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ArcEngine | null>(null);
  const configRef = useRef(config);
  const motionRef = useRef(reducedMotion);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    configRef.current = config;
    engineRef.current?.applyConfig(config);
  }, [config]);

  useEffect(() => {
    motionRef.current = reducedMotion;
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Lazy-start the 3D engine when the stage approaches the viewport.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    let engine: ArcEngine | null = null;
    let cancelled = false;

    const start = async () => {
      const forced = new URLSearchParams(window.location.search).has("no3d");
      if (forced || !hasWebGL()) {
        setStatus("fallback");
        return;
      }
      setStatus("loading");
      const { ArcEngine } = await import("@/lib/engine");
      if (cancelled) return;
      try {
        engine = new ArcEngine(stage, canvas, {
          reducedMotion: motionRef.current,
          onStatus: (s, p) => {
            if (cancelled) return;
            setStatus(s);
            if (p !== undefined) setProgress(p);
          },
          onCamera: (az, pol, dist) => {
            stage.dataset.azimuth = String(az);
            stage.dataset.polar = String(pol);
            stage.dataset.distance = String(dist);
          },
          onInteract: () => clearView(),
          onApplied: (rims) => {
            stage.dataset.rims = rims.join(",");
          },
        });
      } catch (err) {
        console.error("[arc01] WebGL renderer could not start", err);
        setStatus("fallback");
        return;
      }
      engineRef.current = engine;
      engine.applyConfig(configRef.current);
      await engine.load("/models/arc01.glb");
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(stage);

    return () => {
      cancelled = true;
      io.disconnect();
      engine?.dispose();
      engineRef.current = null;
    };
  }, [stageRef, clearView]);

  useEffect(() => {
    if (viewRequest.nonce === 0) return;
    engineRef.current?.goTo(viewRequest.view, motionRef.current);
  }, [viewRequest]);

  // A view requested before the model was ready (e.g. a ?view= deep link) is applied once it is.
  const pendingView = useRef(viewRequest);
  useEffect(() => {
    pendingView.current = viewRequest;
  }, [viewRequest]);
  useEffect(() => {
    if (status !== "ready") return;
    const req = pendingView.current;
    if (req.nonce > 0 && req.view !== "threeQuarter") engineRef.current?.goTo(req.view, true);
  }, [status]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng || status !== "ready") return;
    const step = e.shiftKey ? 30 : 12;
    let handled = true;
    switch (e.key) {
      case "ArrowLeft":
        eng.nudge(-step, 0);
        break;
      case "ArrowRight":
        eng.nudge(step, 0);
        break;
      case "ArrowUp":
        eng.nudge(0, -6);
        break;
      case "ArrowDown":
        eng.nudge(0, 6);
        break;
      case "+":
      case "=":
        eng.nudge(0, 0, 0.88);
        break;
      case "-":
      case "_":
        eng.nudge(0, 0, 1.14);
        break;
      case "0":
      case "Home":
        requestView("threeQuarter");
        break;
      default: {
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= VIEWS.length) requestView(VIEWS[n - 1] as View);
        else handled = false;
      }
    }
    if (handled) e.preventDefault();
  };

  const caption = t.caption({
    paint: t.paints[config.paint].name,
    wheel: t.wheels[config.wheel].name,
    trim: t.trims[config.trim].name,
    light: t.lights[config.light].name,
    view: view ? t.views[view] : locale === "ar" ? "مخصّصة" : "custom",
  });

  const showPoster = status !== "ready";

  return (
    <figure className="viewer" data-light={config.light}>
      <div
        ref={stageRef}
        className="viewer__stage"
        data-status={status}
        data-testid="stage"
        tabIndex={0}
        role="group"
        aria-roledescription={locale === "ar" ? "عارض ثلاثي الأبعاد" : "3D viewer"}
        aria-label={t.viewer.label}
        aria-describedby="viewer-instructions viewer-caption"
        onKeyDown={onKeyDown}
      >
        <canvas ref={canvasRef} className="viewer__canvas" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized still */}
        <img
          className="viewer__poster"
          src="/images/poster-hero.webp"
          alt={showPoster ? t.meta.ogAlt : ""}
          aria-hidden={showPoster ? undefined : true}
          data-hidden={!showPoster}
          width={1920}
          height={1080}
          fetchPriority="high"
        />
        {status === "loading" || status === "idle" ? (
          <div className="viewer__overlay" aria-live="polite">
            <span className="label">
              {t.viewer.loading} · {t.viewer.loadingSize}
            </span>
            <div
              className="viewer__progress"
              role="progressbar"
              aria-label={t.viewer.loading}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <span style={{ transform: `scaleX(${progress})` }} />
            </div>
          </div>
        ) : null}
        {status === "fallback" || status === "error" ? (
          <div className="viewer__overlay viewer__overlay--notice" role="status" data-testid="fallback">
            <strong>{t.viewer.fallbackTitle}</strong>
            <p>{status === "error" ? t.viewer.error : t.viewer.fallbackBody}</p>
          </div>
        ) : null}
        <p className="viewer__hint label" aria-hidden="true">
          {t.viewer.hint}
        </p>
      </div>

      <div className="viewer__bar">
        <div className="viewer__views" role="toolbar" aria-label={t.viewer.viewsLabel}>
          {VIEWS.map((v, i) => (
            <button
              key={v}
              type="button"
              className="chip"
              aria-pressed={view === v}
              disabled={status !== "ready"}
              onClick={() => requestView(v)}
            >
              <span className="chip__num" aria-hidden="true">
                {i + 1}
              </span>
              {t.views[v]}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="chip chip--ghost"
          disabled={status !== "ready"}
          onClick={() => requestView("threeQuarter")}
        >
          {t.viewer.resetView}
        </button>
      </div>

      <p id="viewer-instructions" className="sr-only">
        {t.viewer.instructions}
      </p>
      <figcaption id="viewer-caption" className="viewer__caption" aria-live="polite">
        {caption}
      </figcaption>
    </figure>
  );
}
