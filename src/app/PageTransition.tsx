"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import s from "./PageTransition.module.css";

const sessionKey = "doshell-intro-seen";
const drops = [
  [10, 6, 0], [16, 10, 17], [27, 5, 10], [36, 7, 28],
  [43, 4, 7], [55, 9, 19], [61, 5, 26], [68, 8, 0],
  [74, 4, 13], [82, 5, 22], [89, 9, 7], [94, 4, 18],
];

function LiquidLogo() {
  const overlay = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);

  function alignLogo() {
    const logo = document.querySelector<HTMLElement>(location.pathname === "/" ? ".hy-logo" : "[data-shop-logo]");
    const layer = overlay.current;
    if (!logo || !layer || !mark.current) return;
    const dest = logo.getBoundingClientRect();
    const from = mark.current.getBoundingClientRect();
    if (!dest.width || !from.width || dest.top < 0 || dest.bottom > innerHeight ||
        (logo.matches(".hy-logo") && window.scrollY > 4)) return;
    const x = dest.left + dest.width / 2 - from.left - from.width / 2;
    const y = dest.top + dest.height / 2 - from.top - from.height / 2;
    layer.style.setProperty("--landing", "translate(" + x + "px," + y + "px) scale(" + dest.width / from.width + ")");
  }

  useLayoutEffect(() => {
    const layer = overlay.current!;
    if (!layer.dataset.mode) {
      try {
        layer.dataset.mode = sessionStorage.getItem(sessionKey) ? "quick" : "intro";
        sessionStorage.setItem(sessionKey, "yes");
      } catch {
        layer.dataset.mode = "quick";
      }
    }
    if (layer.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      layer.hidden = true;
      return;
    }

    // The CSS clock starts with the server-rendered splash, before hydration.
    const duration = layer.dataset.mode === "quick" ? 920 : 2250;
    const elapsed = Number(layer.getAnimations()[0]?.currentTime ?? 0);
    const remaining = Math.max(0, 8000 - elapsed);
    let alive = true;
    let ready = false;
    let minimumMet = false;
    let finishTimer = 0;
    let frame = 0;
    function dismiss() {
      layer.hidden = true;
    }
    function finish() {
      if (!alive || layer.hidden || !minimumMet || !ready || layer.dataset.release) return;
      alignLogo();
      layer.dataset.release = location.pathname === "/" ? document.querySelector<HTMLElement>(".hy-hero")?.dataset.heroReady : "ready";
      finishTimer = window.setTimeout(dismiss, duration * .56);
    }
    function checkHero() {
      const hero = document.querySelector<HTMLElement>(".hy-hero");
      ready = !!hero?.dataset.heroReady;
      finish();
    }
    function checkShop() {
      if (!alive || layer.hidden) return;
      const logo = document.querySelector<HTMLImageElement>("[data-shop-logo] img");
      if (!logo) {
        frame = requestAnimationFrame(checkShop);
        return;
      }
      const complete = () => { ready = true; finish(); };
      logo.decode().then(complete, complete);
    }
    const minimum = window.setTimeout(() => {
      minimumMet = true;
      finish();
    }, Math.max(0, duration * .44 - elapsed));
    // Reserve enough time to complete the wave and logo landing on stalled loads.
    const fallback = window.setTimeout(() => {
      if (!layer.hidden && !layer.dataset.release) {
        alignLogo();
        layer.dataset.release = "timeout";
      }
    }, Math.max(0, remaining - duration * .56));
    const deadline = window.setTimeout(() => {
      if (!layer.hidden) {
        layer.dataset.release = "timeout";
        dismiss();
      }
    }, remaining);
    if (location.pathname === "/") {
      document.addEventListener("doshell:ready", checkHero);
      checkHero();
    } else if (location.pathname === "/shop") {
      checkShop();
    } else {
      ready = true;
    }
    window.addEventListener("pagehide", dismiss);
    return () => {
      alive = false;
      clearTimeout(minimum);
      clearTimeout(fallback);
      clearTimeout(deadline);
      clearTimeout(finishTimer);
      cancelAnimationFrame(frame);
      document.removeEventListener("doshell:ready", checkHero);
      window.removeEventListener("pagehide", dismiss);
    };
  }, []);
  return (
    <div className={s.overlay} ref={overlay} data-splash="" aria-hidden="true" suppressHydrationWarning>
      <div ref={mark} className={s.mark}>
        <div className={s.mask}>
          <div className={s.liquid}>
            <svg viewBox="0 0 960 180" preserveAspectRatio="none">
              <path fill="var(--aqua)" d="M0 15 Q60 -4 120 15 T240 15 T360 15 T480 15 T600 15 T720 15 T840 15 T960 15 V180 H0Z" />
              <path fill="var(--navy)" d="M0 17 Q60 36 120 17 T240 17 T360 17 T480 17 T600 17 T720 17 T840 17 T960 17 V180 H0Z" />
            </svg>
          </div>
          {drops.map(([x, size, delay]) => (
            <i key={x} style={{ left: x + "%", width: size + "px", animationDelay: "calc(var(--duration) * " + delay / 100 + ")" }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PageTransition() {
  const pathname = usePathname();
  return <LiquidLogo key={pathname} />;
}


