"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { useBag } from "@/context/BagContext";
import {
  DEFAULT_HERO_ASSETS,
  DEFAULT_NOTES,
  FALLBACK_CONCERN_IMAGES,
  FINALE_STOP,
  PRODUCT_STOP,
  resolveImageAsset,
} from "./constants";
import { startHeroEngine } from "./heroEngine";
import type { HeroProps } from "./types";
import "./hero.css";

function useViewportHeightCssVar() {
  useEffect(() => {
    let prevWidth = 0;
    const update = () => {
      if (window.innerWidth !== prevWidth || !prevWidth) {
        prevWidth = window.innerWidth;
        window.__hyVh = window.innerHeight;
        document.documentElement.style.setProperty(
          "--hy-vh",
          `${window.innerHeight}px`
        );
      }
    };
    const handleOrientation = () => {
      setTimeout(() => {
        prevWidth = 0;
        update();
      }, 250);
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", handleOrientation);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", handleOrientation);
    };
  }, []);
}

/** Scroll-driven Web-canvas hero section with interactive bubbles and product reveal. */
export default function Hero({
  logo,
  background,
  photo,
  product,
  productX = 50.1,
  productTop = 11.6,
  productHeight = 76.2,
  notes = DEFAULT_NOTES,
  concerns = FALLBACK_CONCERN_IMAGES,
  closingLine,
  headline,
  description,
  price,
  buttonLabel,
  buttonAction = "bag",
  buttonLink,
  customFonts = false,
  displayFont,
  bodyFont,
  waterColor = "#cfe5e2",
  buttonColor = "#ffffff",
  buttonTextColor = "#0d2e30",
  scrollLength = 11.6,
  stepNotes = true,
  overlapNext = true,
  bubbleDensity = 1,
  bubbleSpeed = 1,
  openingFizz = 0.35,
  style,
}: HeroProps) {
  const { isOpen: isBagOpen, addToBag, revealBag } = useBag();
  const isBagOpenRef = useRef(isBagOpen);
  useEffect(() => {
    isBagOpenRef.current = isBagOpen;
  }, [isBagOpen]);

  const logoAsset = resolveImageAsset(logo, DEFAULT_HERO_ASSETS.logo);
  const bgAsset = resolveImageAsset(background, DEFAULT_HERO_ASSETS.background);
  const photoAsset = resolveImageAsset(photo, DEFAULT_HERO_ASSETS.photo);
  const productAsset = resolveImageAsset(product, DEFAULT_HERO_ASSETS.product);
  for (const src of [logoAsset.src, bgAsset.src, productAsset.src, photoAsset.src]) {
    preload(src, { as: "image", fetchPriority: "high" });
  }

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLHeadingElement>(null);
  const leadRefs = useRef<HTMLElement[]>([]);
  const dotRefs = useRef<HTMLElement[]>([]);
  const noteRefs = useRef<HTMLElement[]>([]);
  const veilRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<HTMLElement[]>([]);
  const finaleRef = useRef<HTMLHeadingElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  const [concernsReady, setConcernsReady] = useState(false);

  useViewportHeightCssVar();

  useEffect(() => {
    if (concerns.length === 0) return;

    let done = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const activate = () => {
      if (done) return;
      done = true;
      setConcernsReady(true);
      cleanup();
    };
    const onScroll = () => {
      if (window.scrollY > 40) activate();
    };
    const onLoad = () => {
      timerId = setTimeout(activate, 5000);
    };
    const cleanup = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("load", onLoad);
      clearTimeout(timerId);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad);
    }
    onScroll();
    return cleanup;
  }, [concerns.length]);

  const notesSignature = notes.map((n) => `${n.side}${n.height}`).join("|");

  useEffect(() => {
    if (
      !sectionRef.current ||
      !stageRef.current ||
      !canvasRef.current ||
      !logoRef.current ||
      !veilRef.current ||
      !splitRef.current ||
      !finaleRef.current ||
      !shadeRef.current ||
      !copyRef.current
    ) {
      return;
    }

    return startHeroEngine({
      refs: {
        section: sectionRef.current,
        stage: stageRef.current,
        canvas: canvasRef.current,
        logo: logoRef.current,
        leadLines: leadRefs.current,
        dots: dotRefs.current,
        noteCards: noteRefs.current,
        veil: veilRef.current,
        splitGrid: splitRef.current,
        concernPanels: panelRefs.current,
        finaleHeading: finaleRef.current,
        shade: shadeRef.current,
        copyBlock: copyRef.current,
      },
      backgroundSrc: bgAsset.src,
      photoSrc: photoAsset.src,
      productSrc: productAsset.src,
      productX,
      productTop,
      productHeight,
      notes,
      stepNotes,
      overlapNext,
      bubbleDensity,
      bubbleSpeed,
      openingFizz,
      isBagOpenRef,
      onRevealBag: revealBag,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bgAsset.src,
    photoAsset.src,
    productAsset.src,
    logoAsset.src,
    productX,
    productTop,
    productHeight,
    notesSignature,
    stepNotes,
    overlapNext,
    bubbleDensity,
    bubbleSpeed,
    openingFizz,
    revealBag,
  ]);

  const themeVars = {
    "--hy-display":
      customFonts && displayFont?.fontFamily
        ? displayFont.fontFamily
        : `"Italiana", "Didot", "Bodoni 72", Georgia, serif`,
    "--hy-sans":
      customFonts && bodyFont?.fontFamily
        ? bodyFont.fontFamily
        : `"Montserrat", "Helvetica Neue", Arial, sans-serif`,
    "--hy-water": waterColor,
    "--hy-btn": buttonColor,
    "--hy-btn-text": buttonTextColor,
  } as React.CSSProperties;

  const handleCtaClick = () => {
    if (buttonAction === "link" && buttonLink) {
      window.location.href = buttonLink;
      return;
    }
    addToBag("08-whitening-serum");
  };

  return (
    <section
      ref={sectionRef}
      className="hy-hero"
      aria-label={headline}
      style={{
        ...style,
        ...themeVars,
        position: "relative",
        width: "100%",
        height: `calc(var(--hy-vh, 100vh) * ${overlapNext
          ? 2 + (scrollLength - 2) * PRODUCT_STOP
          : 1 + (scrollLength - 2) * FINALE_STOP})`,
        marginBottom: overlapNext ? "calc(-1 * var(--hy-vh, 100vh))" : 0,
      }}
    >
      <div className="hy-stage" ref={stageRef} style={{ backgroundImage: `url("${bgAsset.src}")` }}>
        <canvas ref={canvasRef} className="hy-fx" aria-hidden="true" />

        <h1 className="hy-logo" ref={logoRef}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoAsset.src}
            srcSet={logoAsset.srcSet}
            alt={logoAsset.alt || "Logo"}
            width={823}
            height={256}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        </h1>

        <div className="hy-notes">
          {notes.map((note, idx) => (
            <div key={note.title}>
              <i
                className={`hy-lead${note.side === "left" ? " l" : ""}`}
                ref={(el) => {
                  if (el) leadRefs.current[idx] = el;
                }}
              />
              <i
                className="hy-dot"
                ref={(el) => {
                  if (el) dotRefs.current[idx] = el;
                }}
              />
              <article
                className="hy-note"
                ref={(el) => {
                  if (el) noteRefs.current[idx] = el;
                }}
              >
                <h2>{note.title}</h2>
                <p>{note.text}</p>
              </article>
            </div>
          ))}
        </div>

        <div className="hy-veil" ref={veilRef} />

        <div
          className="hy-split"
          ref={splitRef}
          aria-label={concerns.length ? "Skin concerns" : undefined}
          role={concerns.length ? "region" : undefined}
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, concerns.length)}, 1fr)`,
          }}
        >
          {concerns.map((concern, idx) => {
            const fallbackImage =
              FALLBACK_CONCERN_IMAGES[idx % FALLBACK_CONCERN_IMAGES.length]
                .image;
            const resolvedFallback = resolveImageAsset(fallbackImage, {
              src: "",
            });
            const resolvedImage = resolveImageAsset(
              concern.image,
              resolvedFallback
            );
            const backgroundImage =
              resolvedImage.src === resolvedFallback.src
                ? `url("${resolvedFallback.src}")`
                : `url("${resolvedImage.src}"), url("${resolvedFallback.src}")`;

            return (
              <article
                key={concern.title}
                className="hy-panel"
                tabIndex={-1}
                aria-label={resolvedImage.alt || concern.title}
                ref={(el) => {
                  if (el) panelRefs.current[idx] = el;
                }}
              >
                <div
                  className="hy-pimg"
                  role="img"
                  aria-label={resolvedImage.alt || ""}
                  data-src={resolvedImage.src}
                  style={{
                    backgroundImage: concernsReady ? backgroundImage : undefined,
                  }}
                />
                <div className="hy-ptext">
                  <h3>{concern.title}</h3>
                  <p>{concern.text}</p>
                </div>
              </article>
            );
          })}
        </div>

        <h2 className="hy-finale" ref={finaleRef}>
          {closingLine}
        </h2>

        <div className="hy-shade" ref={shadeRef}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>

        <div className="hy-copy" ref={copyRef}>
          <h2 className="hy-headline">{headline}</h2>
          <p className="hy-desc">{description}</p>
          <div className="hy-buyrow">
            <p className="hy-price">{price}</p>
            <button type="button" onClick={handleCtaClick}>
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

