"use client";

import { useEffect, useState } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

type TouchPoint = { id: string; x: number; y: number };

function NeftisTouchFX() {
  const [points, setPoints] = useState<TouchPoint[]>([]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const id = crypto.randomUUID();
      setPoints((current) => [...current.slice(-5), { id, x: event.clientX, y: event.clientY }]);
      window.setTimeout(() => setPoints((current) => current.filter((point) => point.id !== id)), 760);
    };
    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <svg className="neftis-touch-layer" aria-hidden="true">
      {points.map((point) => (
        <g key={point.id} transform={`translate(${point.x} ${point.y})`}>
          <g className="neftis-touch-burst">
            <circle r="17" fill="none" stroke="#c8d5ff" strokeWidth="1.5" />
            <circle r="25" fill="none" stroke="#aebfff" strokeWidth="1" opacity=".55" />
            <path d="M0-31v8M0 23v8M-31 0h8M23 0h8M-21-21l6 6M15 15l6 6M21-21l-6 6M-15 15l-6 6" fill="none" stroke="#e4eaff" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M0-7l2.4 5.2L8 0l-5.6 2.4L0 8l-2.4-5.6L-8 0l5.6-1.8Z" fill="#e7edff" opacity=".85" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export default function NeftisMotion({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({ autoRaf: false, anchors: true, smoothWheel: !reduceMotion, lerp: reduceMotion ? 1 : 0.085 });
    const syncScroll = () => ScrollTrigger.update();
    const tick = (time: number) => lenis.raf(time * 1000);

    lenis.on("scroll", syncScroll);
    if (!reduceMotion) gsap.ticker.add(tick);

    const context = gsap.context(() => {
      if (reduceMotion) return;
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
        gsap.fromTo(element,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: "power3.out",
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          }
        );
      });
    });

    return () => {
      context.revert();
      lenis.off("scroll", syncScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return <>{children}<NeftisTouchFX /></>;
}
