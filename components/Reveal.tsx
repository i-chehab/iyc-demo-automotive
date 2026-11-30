"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "@/lib/motion";

/**
 * One-shot entrance reveals for [data-reveal] blocks, re-armed on every route.
 * Content is visible by default (no-JS, reduced motion); GSAP only animates it in.
 * Also mirrors the motion preference onto <html data-motion>. No scroll hijacking.
 */
export function Reveal() {
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? "reduced" : "full";
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".display__line", {
        yPercent: 105,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.08,
        delay: 0.1,
      });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0, // opacity only: visibility:hidden would drop content from the a11y tree and tab order
          y: 28,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });
      gsap.utils.toArray<SVGPathElement>(".drawing--animate path.body").forEach((p) => {
        const len = p.getTotalLength();
        gsap.fromTo(
          p,
          { strokeDasharray: len, strokeDashoffset: len },
          {
            strokeDashoffset: 0,
            duration: 2.2,
            ease: "power2.inOut",
            scrollTrigger: { trigger: p, start: "top 85%", once: true },
          },
        );
      });
    });
    return () => ctx.revert();
  }, [reducedMotion, pathname]);
  return null;
}
