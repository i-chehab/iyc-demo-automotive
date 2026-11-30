"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_CONFIG,
  VIEWS,
  configFromSearch,
  configToSearch,
  type Config,
  type View,
} from "@/lib/options";

/** Fired on window after the configuration is written to the URL (the locale switch listens). */
export const CONFIG_EVENT = "ostrel:config";
import type { Locale } from "@/lib/i18n";

interface ViewRequest {
  view: View;
  nonce: number;
}

interface StudioCtx {
  locale: Locale;
  config: Config;
  update: (patch: Partial<Config>) => void;
  reset: () => void;
  view: View | null;
  viewRequest: ViewRequest;
  requestView: (v: View) => void;
  clearView: () => void;
  /** Story CTA: apply a patch, frame a view, bring the stage into view and focus it. */
  showInStudio: (v: View, patch?: Partial<Config>) => void;
  reducedMotion: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
}

const Ctx = createContext<StudioCtx | null>(null);

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function StudioProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [view, setView] = useState<View | null>("threeQuarter");
  const [viewRequest, setViewRequest] = useState<ViewRequest>({ view: "threeQuarter", nonce: 0 });
  // State (not a ref) so the URL-writing effect never runs with the pre-restore default config,
  // including StrictMode's double-invoked effects in development.
  const [hydrated, setHydrated] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  // Restore a shared configuration (and an optional ?view= camera deep link) from the URL once.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = configFromSearch(window.location.search);
    const v = params.get("view");
    if (v !== null) {
      // the camera is a one-off instruction, not part of the configuration: drop it from the address
      params.delete("view");
      const rest = params.toString();
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from an external source (URL)
    setConfig(fromUrl);
    if (v && (VIEWS as readonly string[]).includes(v)) {
      setView(v as View);
      setViewRequest((r) => ({ view: v as View, nonce: r.nonce + 1 }));
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const search = configToSearch(config, window.location.search);
    const url = `${window.location.pathname}${search}${window.location.hash}`;
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(CONFIG_EVENT));
  }, [config, hydrated]);

  const update = useCallback((patch: Partial<Config>) => setConfig((c) => ({ ...c, ...patch })), []);
  const reset = useCallback(() => setConfig(DEFAULT_CONFIG), []);
  const requestView = useCallback((v: View) => {
    setView(v);
    setViewRequest((r) => ({ view: v, nonce: r.nonce + 1 }));
  }, []);
  const clearView = useCallback(() => setView(null), []);

  const showInStudio = useCallback(
    (v: View, patch?: Partial<Config>) => {
      if (patch) update(patch);
      requestView(v);
      const el = stageRef.current;
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
    },
    [update, requestView, reducedMotion],
  );

  const value = useMemo<StudioCtx>(
    () => ({
      locale,
      config,
      update,
      reset,
      view,
      viewRequest,
      requestView,
      clearView,
      showInStudio,
      reducedMotion,
      stageRef,
    }),
    [locale, config, update, reset, view, viewRequest, requestView, clearView, showInStudio, reducedMotion],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStudio(): StudioCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStudio must be used inside <StudioProvider>");
  return v;
}
