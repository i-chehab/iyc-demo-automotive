"use client";

import type { Config, View } from "@/lib/options";
import { useStudio } from "./StudioProvider";

export function StudioLink({ view, patch, children }: { view: View; patch?: Partial<Config>; children: React.ReactNode }) {
  const { showInStudio } = useStudio();
  return (
    <button type="button" className="link-btn" onClick={() => showInStudio(view, patch)}>
      <span>{children}</span>
      <span className="link-btn__arrow" aria-hidden="true">
        ↑
      </span>
    </button>
  );
}
