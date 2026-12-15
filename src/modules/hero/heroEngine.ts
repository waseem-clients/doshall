import {
  BUBBLE_CLASS_PRESETS,
  BUBBLE_SPRITE_PATHS,
  DESKTOP_PRODUCT_X_RATIO,
  FINALE_STOP,
  PRODUCT_STOP,
  HERO_KEYFRAME_BUBBLES,
  HERO_TIMELINE,
  LOGO_ASPECT_RATIO,
  MIPMAP_SIZES,
  clamp,
  easeInOutCubic,
  easeOutCubic,
  isCompactViewport,
  lerp,
  randomPick,
  randomRange,
  rangeProgress,
  smoothstep,
} from "./constants";
import type {
  BubbleClass,
  BubbleSpriteKey,
  IngredientNote,
  LoadedBubbleSprite,
  ProductBounds,
  SilhouetteRow,
} from "./types";

declare global {
  interface Window {
    __hyVh?: number;
  }
}

interface HeroBubble {
  cls: BubbleClass;
  sprite: LoadedBubbleSprite;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rise: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  mass: number;
  spin: number;
  rot: number;
  noiseFreq: number;
  noisePhase: number;
  squashAmp: number;
  squashFreq: number;
  openingFactor: number;
  delay: number;
  arc: number;
  target: { x: number; y: number };
  targetRadius: number;
  jitterPhase: number;
}

interface AmbientFizzParticle {
  kind: "s" | "t" | "m" | "l";
  r: number;
  sprite: LoadedBubbleSprite;
  v: number;
  stream: { x: number } | null;
  x: number;
  y: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  alpha: number;
  vx: number;
  vy: number;
  rot: number;
  jitter: number;
  noiseFreq: number;
  extra?: boolean;
}

export interface HeroEngineRefs {
  section: HTMLElement;
  stage: HTMLDivElement;
  canvas: HTMLCanvasElement;
  logo: HTMLElement;
  leadLines: HTMLElement[];
  dots: HTMLElement[];
  noteCards: HTMLElement[];
  veil: HTMLDivElement;
  splitGrid: HTMLDivElement;
  concernPanels: HTMLElement[];
  finaleHeading: HTMLHeadingElement;
  shade: HTMLDivElement;
  copyBlock: HTMLDivElement;
}

export interface HeroEngineOptions {
  refs: HeroEngineRefs;
  backgroundSrc: string;
  photoSrc: string;
  productSrc: string;
  productX: number;
  productTop: number;
  productHeight: number;
  notes: IngredientNote[];
  stepNotes: boolean;
  overlapNext: boolean;
  bubbleDensity: number;
  bubbleSpeed: number;
  openingFizz: number;
  isBagOpenRef: { current: boolean };
  onRevealBag: () => void;
}

function loadImage(
  src: string,
  priority: "high" | "low" | "auto" = "low"
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.fetchPriority = priority;
    img.decoding = "async";
    if (new URL(src, location.href).origin !== location.origin) img.crossOrigin = "anonymous";
    img.onload = () => img.decode().then(() => resolve(img), reject);
    img.onerror = reject;
    img.src = src;
  });
}

function getViewportHeight(): number {
  return (typeof window !== "undefined" && window.__hyVh) || window.innerHeight;
}

function extractBottleSilhouette(image: HTMLImageElement): SilhouetteRow[] {
  const sampleWidth = Math.max(
    8,
    Math.round((240 * image.width) / image.height)
  );
  const offscreen = document.createElement("canvas");
  offscreen.width = sampleWidth;
  offscreen.height = 240;

  const ctx = offscreen.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0, sampleWidth, 240);

  let pixels: Uint8ClampedArray;
  try {
    pixels = ctx.getImageData(0, 0, sampleWidth, 240).data;
  } catch {
    return [];
  }

  const rows: SilhouetteRow[] = [];
  for (let row = 0; row < 240; row++) {
    let left = -1;
    let right = -1;
    for (let col = 0; col < sampleWidth; col++) {
      if (pixels[(row * sampleWidth + col) * 4 + 3] > 128) {
        if (left < 0) left = col;
        right = col;
      }
    }
    if (left >= 0) {
      rows.push({
        f: row / 239,
        l: left / (sampleWidth - 1),
        r: right / (sampleWidth - 1),
      });
    }
  }
  return rows;
}

function getSpriteMipmap(
  sprite: LoadedBubbleSprite,
  variant: "light" | "dark",
  targetSize: number
): HTMLCanvasElement | HTMLImageElement {
  const baseImage = sprite[variant];
  let idx = 0;
  while (idx < MIPMAP_SIZES.length && MIPMAP_SIZES[idx] < targetSize) {
    idx++;
  }
  if (idx >= MIPMAP_SIZES.length || MIPMAP_SIZES[idx] * 1.5 > baseImage.width) {
    return baseImage;
  }

  const cache = (sprite.mipmaps ??= {});
  const cacheKey = `${variant}${idx}`;
  if (cache[cacheKey]) return cache[cacheKey];

  const size = MIPMAP_SIZES[idx];
  const mip = document.createElement("canvas");
  mip.width = size;
  mip.height = size;
  const ctx = mip.getContext("2d");
  if (!ctx) return baseImage;

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(getSpriteMipmap(sprite, variant, size * 2), 0, 0, size, size);
  cache[cacheKey] = mip;
  return mip;
}

/**
 * Starts the interactive Web-canvas bubble physics, scroll choreography, and
 * backdrop tinting for the Hero section, returning a cleanup callback.
 */
export function startHeroEngine(options: HeroEngineOptions): () => void {
  const {
    refs,
    backgroundSrc,
    photoSrc,
    productSrc,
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
    onRevealBag,
  } = options;

  const {
    section,
    stage,
    canvas,
    logo: logoEl,
    leadLines,
    dots,
    noteCards,
    veil,
    splitGrid,
    concernPanels,
    finaleHeading,
    shade,
    copyBlock,
  } = refs;

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const parsedNotes = notes.map((note) => ({
    side: note.side === "left" ? -1 : 1,
    f: clamp(note.height / 100),
  }));

  let active = true;
  let rafId = 0;
  let isInView = true;
  let bagRevealed = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let scaleUnit = 1;
  let maxDpr = 2;
  let elapsedSeconds = 0;
  let lastProgress = -1;
  let lastUiUpdateTime = 0;
  let smoothedDt = 1 / 60;
  let frameCostAvg = 0;
  let frameCounter = 0;

  const sprites: Partial<Record<BubbleSpriteKey, LoadedBubbleSprite>> = {};
  const loadedImages: {
    bg?: HTMLImageElement;
    photo?: HTMLImageElement;
    product?: HTMLImageElement;
  } = {};

  const coverTransform = { s: 1, ox: 0, oy: 0 };
  const sceneDimensions = { w: 1672, h: 941 };
  const defaultProductBounds: ProductBounds = {
    cx: (productX / 100) * sceneDimensions.w,
    top: (productTop / 100) * sceneDimensions.h,
    h: (productHeight / 100) * sceneDimensions.h,
  };
  let desktopBounds: ProductBounds = defaultProductBounds;
  let activeBounds: ProductBounds = defaultProductBounds;

  const pointer = {
    x: -10000,
    y: -10000,
    vx: 0,
    vy: 0,
    on: false,
    t: 0,
    k: 0,
  };

  const cleanupCallbacks: Array<() => void> = [];
  const addListener = <K extends keyof WindowEventMap>(
    target: EventTarget,
    type: K | string,
    handler: EventListenerOrEventListenerObject,
    listenerOptions?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, handler, listenerOptions);
    cleanupCallbacks.push(() =>
      target.removeEventListener(type, handler, listenerOptions)
    );
  };

  const effectiveDensity = () =>
    (isCompactViewport(width, height) ? 0.6 : 1) * bubbleDensity;

  let heroBubbles: HeroBubble[] = [];
  let silhouetteRows: SilhouetteRow[] = [];
  let ambientFizz: AmbientFizzParticle[] = [];
  let fizzUpFactor = 0;

  const getProductDrawBox = () => {
    const productImg = loadedImages.product;
    const aspect =
      productImg && productImg.height > 0
        ? productImg.width / productImg.height
        : 540 / 1620;
    const boxWidth = activeBounds.h * aspect;
    return {
      x: activeBounds.cx - boxWidth / 2,
      y: activeBounds.top,
      w: boxWidth,
      h: activeBounds.h,
    };
  };

  const getSilhouetteRowAt = (fraction: number): SilhouetteRow =>
    silhouetteRows[
      Math.max(
        0,
        Math.min(
          silhouetteRows.length - 1,
          Math.round(fraction * (silhouetteRows.length - 1))
        )
      )
    ] || { l: 0.4, r: 0.6, f: fraction };

  function pickBottleTarget() {
    const box = getProductDrawBox();
    const row = silhouetteRows.length
      ? randomPick(silhouetteRows)
      : { f: 0.5, l: 0.4, r: 0.6 };
    const leftEdge = box.x + row.l * box.w;
    const rightEdge = box.x + row.r * box.w;
    const halfSpan = (rightEdge - leftEdge) / 2;
    const center = (leftEdge + rightEdge) / 2;

    return {
      x:
        Math.random() < 0.7
          ? center +
            (Math.random() < 0.5 ? -1 : 1) * halfSpan * randomRange(0.86, 0.98)
          : center + randomRange(-halfSpan * 0.85, halfSpan * 0.85),
      y: box.y + row.f * box.h,
    };
  }

  function getNoteAnchor(note: { side: number; f: number }) {
    const box = getProductDrawBox();
    const row = getSilhouetteRowAt(note.f);
    return {
      x: box.x + (note.side > 0 ? row.r : row.l) * box.w,
      y: box.y + row.f * box.h,
    };
  }

  function createHeroBubble(
    cls: BubbleClass,
    x?: number,
    y?: number,
    radiusOverride?: number
  ): HeroBubble {
    const preset = BUBBLE_CLASS_PRESETS[cls];
    const spriteKey = randomPick(preset.sprites);
    const sprite = sprites[spriteKey] ?? (Object.values(sprites)[0] as LoadedBubbleSprite);
    const radius =
      (radiusOverride ?? randomRange(preset.radiusRange[0], preset.radiusRange[1])) *
      scaleUnit;

    return {
      cls,
      sprite,
      r: radius,
      x: x ?? randomRange(-0.05, 1.05) * width,
      y: y ?? height + radius + randomRange(0, height * 0.3),
      vx: 0,
      vy: 0,
      rise:
        randomRange(preset.velocityRange[0], preset.velocityRange[1]) *
        Math.max(0.8, scaleUnit),
      wobbleAmp: randomRange(preset.wobbleRange[0], preset.wobbleRange[1]),
      wobbleFreq: randomRange(0.25, cls === "fizz" ? 2.2 : 0.7),
      phase: randomRange(0, 6.3),
      mass: (radius / 40) ** 0.85 + 0.35,
      spin: cls === "fizz" ? 0 : randomRange(-0.04, 0.04),
      rot: randomRange(-0.3, 0.3),
      noiseFreq: randomRange(1.4, 3.8),
      noisePhase: randomRange(0, 6.3),
      squashAmp: cls === "fizz" ? 0 : randomRange(0.012, 0.028),
      squashFreq: randomRange(1.1, 2.4),
      openingFactor:
        cls === "fizz" && Math.random() < openingFizz
          ? randomRange(0.55, 0.95)
          : 0,
      delay: randomRange(HERO_TIMELINE.gather[0], HERO_TIMELINE.gather[1]),
      arc: randomRange(0.08, 0.3),
      target: pickBottleTarget(),
      targetRadius: cls === "fizz" ? randomRange(3, 6) : randomRange(6, 11),
      jitterPhase: randomRange(0, 6.3),
    };
  }

  const sortHeroBubbles = () => {
    heroBubbles.sort((a, b) => a.r - b.r);
  };

  function createAmbientParticle(
    target: Partial<AmbientFizzParticle> | null,
    randomY: boolean,
    stream?: { x: number }
  ): AmbientFizzParticle {
    const p = (target || {}) as AmbientFizzParticle;
    const roll = Math.random();
    p.kind = stream ? "s" : roll < 0.62 ? "t" : roll < 0.9 ? "m" : "l";

    const scale = Math.max(0.75, Math.min(1.3, width / 1440));
    p.r =
      (p.kind === "s"
        ? randomRange(2.2, 3.6)
        : p.kind === "t"
          ? randomRange(2.6, 5)
          : p.kind === "m"
            ? randomRange(6.5, 13)
            : randomRange(17, 30)) * scale;

    const spriteKey: BubbleSpriteKey =
      p.r < 5
        ? "c"
        : p.r < 12
          ? Math.random() < 0.5
            ? "b"
            : "c"
          : Math.random() < 0.5
            ? "a"
            : "b";
    p.sprite = sprites[spriteKey] ?? (Object.values(sprites)[0] as LoadedBubbleSprite);
    p.v =
      (p.kind === "s"
        ? randomRange(55, 85)
        : p.kind === "t"
          ? randomRange(30, 60)
          : p.kind === "m"
            ? randomRange(16, 30)
            : randomRange(7, 13)) * scale;
    p.stream = stream || null;
    p.x = stream ? stream.x + randomRange(-2, 2) : randomRange(-0.02, 1.02) * width;
    p.y = randomY
      ? randomRange(0, height)
      : height + p.r + randomRange(0, stream ? 8 : 60);
    p.wobbleAmp = p.kind === "l" ? randomRange(1, 3) : randomRange(2, 6);
    p.wobbleFreq = p.kind === "l" ? randomRange(0.3, 0.7) : randomRange(1.2, 3.2);
    p.phase = randomRange(0, 6.3);
    p.alpha =
      p.kind === "l"
        ? randomRange(0.6, 0.8)
        : p.kind === "m"
          ? randomRange(0.75, 0.95)
          : 1;
    p.vx = 0;
    p.vy = 0;
    p.rot = randomRange(-0.3, 0.3);
    p.jitter = p.kind === "l" ? 0 : randomRange(20, 60);
    p.noiseFreq = randomRange(1.4, 3.8);
    return p;
  }

  function initAmbientFizz() {
    ambientFizz = [];
    const areaFactor = (width * height) / 1166400;
    const count = Math.round(
      95 * Math.max(0.45, Math.min(1.4, areaFactor)) * effectiveDensity()
    );

    for (let i = 0; i < count; i++) {
      ambientFizz.push(createAmbientParticle(null, true));
    }

    const streams = Array.from(
      { length: isCompactViewport(width, height) ? 3 : 6 },
      () => ({ x: randomRange(0.06, 0.94) * width })
    );
    for (const stream of streams) {
      for (let i = 0; i < 14; i++) {
        ambientFizz.push(createAmbientParticle(null, true, stream));
      }
    }

    for (let i = 0; i < Math.round(count * 1.6); i++) {
      const extra = createAmbientParticle(null, true);
      extra.extra = true;
      ambientFizz.push(extra);
    }

    for (const p of ambientFizz) {
      if (p.stream) p.y = randomRange(0, height);
    }
    ambientFizz.sort((a, b) => a.r - b.r);
  }

  function drawBubble(
    sprite: LoadedBubbleSprite,
    x: number,
    y: number,
    radius: number,
    rotation: number,
    squashAmp: number,
    phase: number,
    squashFreq: number,
    alpha: number
  ) {
    if (!ctx) return;
    const half = radius * sprite.scaleFactor;
    const size = half * 2;
    if (
      alpha <= 0.01 ||
      x + half < 0 ||
      x - half > width ||
      y + half < 0 ||
      y - half > height
    ) {
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    if (squashAmp) {
      const squash = 1 + Math.sin(elapsedSeconds * squashFreq + phase) * squashAmp;
      ctx.scale(squash, 1 / squash);
    }
    if (alpha < 1) ctx.globalAlpha = alpha;

    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(
      getSpriteMipmap(sprite, "dark", size * dpr),
      -half,
      -half,
      size,
      size
    );
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(
      getSpriteMipmap(sprite, "light", size * dpr),
      -half,
      -half,
      size,
      size
    );
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function updateAmbientFizz(
    dt: number,
    timeSec: number,
    speedMultiplier: number,
    visibility: number
  ) {
    const repelRadiusBase = Math.max(130, Math.min(210, width * 0.14));
    for (const p of ambientFizz) {
      if (p.jitter) {
        p.vx +=
          Math.sin(timeSec * p.noiseFreq + p.phase * 1.7) *
          p.jitter *
          0.9 *
          dt *
          speedMultiplier;
      }

      if (pointer.on) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const repelDist = repelRadiusBase + p.r;
        if (dist < repelDist && dist > 0.1) {
          const falloff = 1 - dist / repelDist;
          const massDiv = 1 + p.r / 9;
          const force = (falloff * falloff * 3000 * pointer.k) / massDiv;
          p.vx += (dx / dist) * force * dt;
          p.vy += (dy / dist) * force * dt;
          p.vx += (pointer.vx * falloff * 1.3 * dt) / massDiv;
          p.vy += (pointer.vy * falloff * 1.3 * dt) / massDiv;
        }
      }

      const damping = 0.08 ** dt;
      p.vx *= damping;
      p.vy *= damping;
      p.x +=
        (p.vx +
          Math.cos(timeSec * p.wobbleFreq + p.phase) *
            p.wobbleAmp *
            p.wobbleFreq *
            0.35) *
        dt;
      p.y += (p.vy - p.v * speedMultiplier * (1 + fizzUpFactor * 1.1)) * dt;

      if (p.y < -p.r * 2 - 6) {
        createAmbientParticle(p, false, p.stream ?? undefined);
        if (p.stream) p.y = height + p.r + randomRange(0, 6);
      }

      drawBubble(
        p.sprite,
        p.x,
        p.y,
        p.r,
        p.rot,
        0,
        0,
        0,
        p.alpha * visibility * (p.extra ? fizzUpFactor : 1)
      );
    }
  }

  function initHeroBubbles() {
    heroBubbles = [];
    const coverScale = Math.max(width / 1344, height / 896);
    const offsetX = (width - 1344 * coverScale) / 2;
    const offsetY = (height - 896 * coverScale) / 2;

    for (const [key, kx, ky, kr, cls] of HERO_KEYFRAME_BUBBLES) {
      const bubble = createHeroBubble(
        cls,
        offsetX + kx * coverScale,
        offsetY + ky * coverScale,
        1
      );
      bubble.r = kr * coverScale;
      if (sprites[key]) bubble.sprite = sprites[key]!;
      bubble.rot = 0;
      heroBubbles.push(bubble);
    }

    const targets: Record<BubbleClass, number> = {
      giant: 2,
      mid: isCompactViewport(width, height) ? 4 : 5,
      small: isCompactViewport(width, height) ? 6 : 8,
      fizz: Math.round(210 * effectiveDensity()),
    };

    (Object.keys(targets) as BubbleClass[]).forEach((cls) => {
      const existing = heroBubbles.filter((b) => b.cls === cls).length;
      const preset = BUBBLE_CLASS_PRESETS[cls];
      for (let i = existing; i < targets[cls]; i++) {
        const y =
          cls === "fizz"
            ? randomRange(-0.1, 1.1) * height
            : height +
              preset.radiusRange[1] * scaleUnit +
              randomRange(0.02, 0.55) * height;
        heroBubbles.push(createHeroBubble(cls, undefined, y));
      }
    });

    for (const bubble of heroBubbles) {
      if (bubble.cls !== "fizz") {
        bubble.delay = randomRange(
          HERO_TIMELINE.gather[0] + 0.06,
          HERO_TIMELINE.gather[1]
        );
      }
    }
    sortHeroBubbles();
  }

  let noteHeights: number[] = [];
  let cachedCopyHeight = 300;
  let cachedSectionHeight = section.offsetHeight;
  let lastStageFilter = "";

  function measureUiBoxes() {
    cachedSectionHeight = section.offsetHeight;
    noteHeights = parsedNotes.map((_, i) => noteCards[i]?.offsetHeight || 110);
    cachedCopyHeight = copyBlock.offsetHeight || 300;
  }

  function updateLayoutMetrics() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    lastProgress = -1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureUiBoxes();

    scaleUnit = Math.max(
      0.55,
      Math.min(1.5, Math.max(width, height * 1.4) / 1440)
    );

    const coverScale = Math.max(
      width / sceneDimensions.w,
      height / sceneDimensions.h
    );
    coverTransform.s = coverScale;
    coverTransform.ox = (width - sceneDimensions.w * coverScale) / 2;
    coverTransform.oy = (height - sceneDimensions.h * coverScale) / 2;

    activeBounds = isCompactViewport(width, height)
      ? {
          cx: (width / 2 - coverTransform.ox) / coverScale,
          top: (height * 0.147 - coverTransform.oy) / coverScale,
          h: (height * 0.5) / coverScale,
        }
      : desktopBounds;
  }

  const sceneToViewport = (x: number, y: number) => ({
    x: coverTransform.ox + x * coverTransform.s,
    y: coverTransform.oy + y * coverTransform.s,
  });

  const tintedBackdrops: Partial<Record<"bg" | "photo", HTMLCanvasElement>> =
    {};

  function getTintedBackdrop(key: "bg" | "photo"): HTMLCanvasElement | null {
    const img = loadedImages[key];
    if (!img) return null;

    const existing = tintedBackdrops[key];
    if (
      existing &&
      existing.width === canvas.width &&
      existing.height === canvas.height
    ) {
      return existing;
    }

    const buffer = existing || (tintedBackdrops[key] = document.createElement("canvas"));
    buffer.width = canvas.width;
    buffer.height = canvas.height;

    const bCtx = buffer.getContext("2d");
    if (!bCtx) return null;

    const coverScale = Math.max(
      buffer.width / img.width,
      buffer.height / img.height
    );
    const drawW = img.width * coverScale;
    const drawH = img.height * coverScale;
    bCtx.drawImage(
      img,
      (buffer.width - drawW) / 2,
      (buffer.height - drawH) / 2,
      drawW,
      drawH
    );

    const palette = getComputedStyle(document.documentElement);
    const gradient = bCtx.createLinearGradient(
      0,
      0,
      buffer.width,
      buffer.height * 0.3
    );
    const stops =
      key === "bg"
        ? ["--mist", "--aqua", "--mist"]
        : ["--aqua", "--mist", "--steel", "--deep-blue"];

    stops.forEach((name, idx) => {
      gradient.addColorStop(
        idx / (stops.length - 1),
        palette.getPropertyValue(name).trim() || "#bdcfe7"
      );
    });

    bCtx.fillStyle = gradient;
    bCtx.globalCompositeOperation = "color";
    bCtx.fillRect(0, 0, buffer.width, buffer.height);
    bCtx.globalCompositeOperation = "source-over";
    bCtx.globalAlpha = key === "bg" ? 0.25 : 0.48;
    bCtx.fillRect(0, 0, buffer.width, buffer.height);
    return buffer;
  }

  function drawBackdrop(key: "bg" | "photo", alpha: number) {
    if (!ctx || !canvas.width || !canvas.height) return;
    const backdrop = getTintedBackdrop(key);
    if (!backdrop) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(backdrop, 0, 0, width, height);
    ctx.globalAlpha = 1;
  }

  function updateLogoTransform(logoProgress: number, copyProgress: number) {
    const eased = easeInOutCubic(logoProgress);
    const compact = isCompactViewport(width, height);
    const startW = Math.min(height * 0.085 * LOGO_ASPECT_RATIO, width * 0.6);
    const endW = compact
      ? Math.min(120, width * 0.31)
      : Math.min(height * 0.045 * LOGO_ASPECT_RATIO, width * 0.34);
    const currentW = lerp(startW, endW, eased);
    const margin = Math.max(16, Math.min(40, width * 0.028));
    const endX = compact
      ? lerp((width - endW) / 2, 16, easeInOutCubic(copyProgress))
      : margin;
    const endY = compact ? 18 : margin;
    const x = lerp((width - startW) / 2, endX, eased);
    const y = lerp((height - startW / LOGO_ASPECT_RATIO) / 2, endY, eased);

    logoEl.style.width = `${startW}px`;
    logoEl.style.left = "0";
    logoEl.style.top = "0";
    logoEl.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(currentW / startW).toFixed(4)})`;
  }

  function updateNotes(progress: number) {
    const compact = isCompactViewport(width, height);
    const noteWidth = compact
      ? Math.min(338, width - 52)
      : width >= 1200
        ? 338
        : Math.max(260, Math.min(width * 0.3, 338));
    const horizontalGap = compact ? 14 : Math.max(56, Math.min(width * 0.081, 130));
    const totalNotes = parsedNotes.length;

    parsedNotes.forEach((note, index) => {
      const range = HERO_TIMELINE.notes[Math.min(index, 2)];
      const cardEl = noteCards[index];
      const leadEl = leadLines[index];
      const dotEl = dots[index];
      if (!cardEl || !leadEl || !dotEl) return;

      const fadeOut = 1 - smoothstep(rangeProgress(progress, HERO_TIMELINE.notesOut));
      const p = rangeProgress(progress, range);
      const lineScale = smoothstep(clamp(p / 0.45)) * fadeOut;
      const cardOpacity = smoothstep(clamp((p - 0.35) / 0.65)) * fadeOut;
      const anchor = sceneToViewport(getNoteAnchor(note).x, getNoteAnchor(note).y);
      const cardHeight = noteHeights[index] || 110;

      cardEl.style.setProperty("--nw", `${noteWidth}px`);

      if (compact) {
        const nextP =
          index < totalNotes - 1 && index < 2
            ? rangeProgress(progress, HERO_TIMELINE.notes[index + 1])
            : 0;
        const opacity = cardOpacity * (1 - smoothstep(clamp(nextP / 0.45)));
        const bottleBottom = sceneToViewport(0, activeBounds.top + activeBounds.h).y;
        const y = Math.min(
          height - 16 - cardHeight,
          bottleBottom + (height / 844) * 80
        );

        leadEl.style.transform = "scaleX(0)";
        dotEl.style.transform = "scale(0)";
        dotEl.style.opacity = "0";
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.transform = `translate(${((width - noteWidth) / 2).toFixed(1)}px,${(y + (1 - cardOpacity) * 16).toFixed(1)}px)`;
        cardEl.style.filter =
          opacity < 1 ? `blur(${((1 - opacity) * 6).toFixed(1)}px)` : "none";
        return;
      }

      let x =
        note.side > 0
          ? anchor.x + horizontalGap
          : anchor.x - horizontalGap - noteWidth;
      x = clamp(x, 16, width - 16 - noteWidth);
      const y = clamp(anchor.y - cardHeight / 2, 16, height - 16 - cardHeight);
      const lineEdgeX = note.side > 0 ? x : x + noteWidth;
      const lineWidth = Math.max(0, (lineEdgeX - anchor.x) * note.side);

      leadEl.style.width = `${lineWidth}px`;
      leadEl.style.transform = `translate(${note.side > 0 ? anchor.x : anchor.x - lineWidth}px,${anchor.y}px) scaleX(${lineWidth > 8 ? lineScale : 0})`;
      dotEl.style.transform = `translate(${anchor.x}px,${anchor.y}px) scale(${smoothstep(clamp(p / 0.18)) * fadeOut})`;
      dotEl.style.opacity = lineWidth > 8 ? "1" : "0";
      cardEl.style.opacity = cardOpacity.toFixed(3);
      cardEl.style.transform = `translate(${(x + (1 - cardOpacity) * 18 * note.side).toFixed(1)}px,${y.toFixed(1)}px)`;
      cardEl.style.filter =
        cardOpacity < 1
          ? `blur(${((1 - cardOpacity) * 8).toFixed(1)}px)`
          : "none";
    });
  }

  function getBottleMoveTransform(
    progress: number,
    bottleCenter: { x: number; y: number }
  ) {
    const move = easeInOutCubic(rangeProgress(progress, HERO_TIMELINE.move));
    if (isCompactViewport(width, height)) {
      return {
        dx: 0,
        dy: -height * 0.1125 * move,
        s: lerp(1, 0.66, move),
      };
    }
    return {
      dx: (width * DESKTOP_PRODUCT_X_RATIO - bottleCenter.x) * move,
      dy: height * 0.035 * move,
      s: 1,
    };
  }

  function triggerBagReveal() {
    if (bagRevealed) return;
    bagRevealed = true;
    onRevealBag();
  }

  function updateCopyAndFinale(progress: number) {
    const copyP = rangeProgress(progress, HERO_TIMELINE.copy);
    let copyOpacity = smoothstep(clamp(copyP / 0.8));
    const box = getProductDrawBox();
    const center = sceneToViewport(box.x + box.w / 2, box.y + box.h / 2);
    const move = getBottleMoveTransform(1, center);
    const compact = isCompactViewport(width, height);
    const rightMargin = Math.max(16, Math.min(64, width * 0.045));
    const copyHeight = cachedCopyHeight;

    if (compact) {
      copyBlock.style.width = `${width - 32}px`;
      const bottleBottom =
        center.y + move.dy + box.h * coverTransform.s * 0.5 * move.s;
      const y = Math.min(
        height - 24 - copyHeight,
        Math.max(bottleBottom + 40, height * 0.5616)
      );
      copyBlock.style.transform = `translate(16px,${(y + (1 - copyOpacity) * 16).toFixed(1)}px)`;
    } else {
      const bottleRight = center.x + move.dx + box.w * coverTransform.s * 0.5;
      const x = Math.max(width * 0.548, bottleRight + Math.max(48, width * 0.06));
      const copyWidth = Math.min(487, width - x - rightMargin);
      copyBlock.style.width = `${copyWidth}px`;
      copyBlock.style.transform = `translate(${(x + (1 - copyOpacity) * 30).toFixed(1)}px,${(height / 2 - copyHeight / 2).toFixed(1)}px)`;
    }

    const outroFade = 1 - smoothstep(rangeProgress(progress, HERO_TIMELINE.outro));
    const finaleIn = smoothstep(rangeProgress(progress, HERO_TIMELINE.finale));
    shade.style.opacity = (
      easeInOutCubic(rangeProgress(progress, HERO_TIMELINE.move)) * outroFade
    ).toFixed(3);
    veil.style.opacity = finaleIn.toFixed(3);

    const finaleOut = smoothstep(rangeProgress(progress, HERO_TIMELINE.finaleOut));
    finaleHeading.style.opacity = (finaleIn * (1 - finaleOut)).toFixed(3);
    finaleHeading.style.transform = `translate(-50%,calc(-50% + ${((1 - finaleIn) * 24 - finaleOut * 90).toFixed(1)}px)) scale(${(lerp(0.97, 1, finaleIn) + finaleOut * 0.06).toFixed(4)})`;
    const finaleBlur = (1 - finaleIn) * 10 + finaleOut * 12;
    finaleHeading.style.filter =
      finaleBlur > 0.05 ? `blur(${finaleBlur.toFixed(1)}px)` : "none";

    const splitP = rangeProgress(progress, HERO_TIMELINE.split);
    concernPanels.forEach((panel, idx) => {
      if (!panel) return;
      const panelP = easeInOutCubic(clamp((splitP - idx * 0.16) / 0.68));
      const imgChild = panel.firstElementChild as HTMLElement | null;
      panel.style.clipPath = `inset(${((1 - panelP) * 100).toFixed(2)}% 0 0 0)`;
      if (imgChild) {
        imgChild.style.transform = `translateY(${((1 - panelP) * 18).toFixed(2)}%) scale(${lerp(1.22, 1, panelP).toFixed(4)})`;
      }
    });

    splitGrid.classList.toggle("on", splitP > 0.98);
    if (compact) {
      const count = concernPanels.length;
      const panelH = (440 / 844) * height;
      const panP = rangeProgress(progress, HERO_TIMELINE.pan);
      const panOffset = smoothstep(panP) * Math.max(0, panelH * count - height);
      splitGrid.style.height = `${panelH * count}px`;
      splitGrid.style.transform = `translateY(${(-panOffset).toFixed(1)}px)`;
      const activeIdx = Math.min(count - 1, Math.floor(panP * count));
      concernPanels.forEach((panel, idx) => {
        if (panel) panel.classList.toggle("act", idx === activeIdx && splitP > 0.6);
      });
    } else if (splitGrid.style.height) {
      splitGrid.style.height = "";
      splitGrid.style.transform = "";
    }

    copyOpacity *= outroFade;
    if (copyOpacity > 0.15 || progress >= HERO_TIMELINE.copy[1]) {
      triggerBagReveal();
    }
    copyBlock.style.opacity = copyOpacity.toFixed(3);
    copyBlock.style.filter =
      copyOpacity < 1 ? `blur(${((1 - copyOpacity) * 8).toFixed(1)}px)` : "none";
    copyBlock.classList.toggle("on", copyOpacity > 0.6);
  }

  const getSectionTop = () => section.getBoundingClientRect().top + window.scrollY;
  // The last viewport of sticky travel belongs to the incoming section.
  const stop = overlapNext ? PRODUCT_STOP : FINALE_STOP;
  const getScrollSpan = () =>
    (cachedSectionHeight - getViewportHeight() * (overlapNext ? 2 : 1)) / stop;

  function getScrollProgress(): number {
    const rect = section.getBoundingClientRect();
    const span = getScrollSpan();
    return span > 0 ? clamp(-rect.top / span, 0, stop) : 0;
  }

  function updateOverlapDimming() {
    if (!bagRevealed && getScrollProgress() >= HERO_TIMELINE.copy[1]) {
      triggerBagReveal();
    }
    if (!overlapNext) {
      if (lastStageFilter !== "") {
        lastStageFilter = "";
        stage.style.filter = "";
      }
      return;
    }
    const rect = section.getBoundingClientRect();
    const remaining = rect.top + cachedSectionHeight - getViewportHeight();
    const dim = clamp(1 - remaining / getViewportHeight());
    const nextFilter =
      dim > 0 ? `brightness(${(1 - 0.45 * dim).toFixed(3)})` : "";
    if (nextFilter !== lastStageFilter) {
      lastStageFilter = nextFilter;
      stage.style.filter = nextFilter;
    }
  }

  function updatePointer(clientX: number, clientY: number) {
    const rect = stage.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const now = performance.now();
    if (pointer.on) {
      const dt = Math.max(8, now - pointer.t) / 1000;
      const vx = clamp((x - pointer.x) / dt, -2400, 2400);
      const vy = clamp((y - pointer.y) / dt, -2400, 2400);
      pointer.vx += (vx - pointer.vx) * 0.45;
      pointer.vy += (vy - pointer.vy) * 0.45;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.on = true;
    pointer.t = now;
  }

  const resetPointer = () => {
    pointer.on = false;
    pointer.x = -10000;
    pointer.y = -10000;
    pointer.vx = 0;
    pointer.vy = 0;
    pointer.k = 0;
  };

  function setupStepScrollSnapping() {
    const getStops = () =>
      [
        HERO_TIMELINE.melt[1],
        ...parsedNotes.map(
          (_, idx) => HERO_TIMELINE.notes[Math.min(idx, 2)][1]
        ),
      ].map((p) => Math.round(getSectionTop() + p * getScrollSpan()));

    let animRaf = 0;
    let lastWheelTime = 0;
    let lastWheelDelta = 0;
    let wheelLocked = false;
    let wheelCoasting = false;
    let lastScrollY = window.scrollY;
    let scrollDirection = 1;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    function animateScrollTo(targetY: number) {
      if (animRaf) return;
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 2) return;

      const startTime = performance.now();
      const duration = reducedMotion ? 1 : 560;
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        window.scrollTo(0, startY + distance * easeInOutCubic(t));
        if (t < 1 && active) {
          animRaf = requestAnimationFrame(step);
        } else {
          animRaf = 0;
          lastScrollY = window.scrollY;
        }
      };
      animRaf = requestAnimationFrame(step);
    }

    function findNextStop(forward: boolean): number | null {
      const stops = getStops();
      const y = window.scrollY;
      const lastIdx = stops.length - 1;
      if (forward) {
        return y >= stops[0] - 2 && y < stops[lastIdx] - 2
          ? (stops.find((s) => s > y + 2) ?? null)
          : null;
      }
      return y > stops[0] + 2 && y <= stops[lastIdx] + 2
        ? ([...stops].reverse().find((s) => s < y - 2) ?? null)
        : null;
    }

    addListener(
      window,
      "wheel",
      (ev) => {
        const event = ev as WheelEvent;
        if (isBagOpenRef.current) return;

        const now = performance.now();
        const absDelta = Math.abs(event.deltaY);
        if (
          now - lastWheelTime > 200 ||
          (wheelCoasting && absDelta > lastWheelDelta * 1.6 + 4)
        ) {
          wheelLocked = false;
          wheelCoasting = false;
        } else if (absDelta < lastWheelDelta) {
          wheelCoasting = true;
        }
        lastWheelTime = now;
        lastWheelDelta = absDelta;

        const stops = getStops();
        if (animRaf) {
          if (
            findNextStop(event.deltaY > 0) !== null ||
            (window.scrollY > stops[0] - 2 &&
              window.scrollY < stops[stops.length - 1] + 2)
          ) {
            event.preventDefault();
          }
          return;
        }

        const lastStop = stops[stops.length - 1];
        const y = window.scrollY;
        if (
          event.deltaY < 0 &&
          y > lastStop + 2 &&
          y + event.deltaY <= lastStop &&
          !wheelLocked
        ) {
          event.preventDefault();
          window.scrollTo(0, lastStop);
          wheelLocked = true;
          lastScrollY = lastStop;
          return;
        }

        const nextStop = findNextStop(event.deltaY > 0);
        if (nextStop == null) {
          if (wheelLocked) event.preventDefault();
        } else {
          event.preventDefault();
          if (!wheelLocked) {
            wheelLocked = true;
            animateScrollTo(nextStop);
          }
        }
      },
      { passive: false }
    );

    addListener(window, "keydown", (ev) => {
      const event = ev as KeyboardEvent;
      const forward =
        ["PageDown", "ArrowDown", " ", "Spacebar"].includes(event.key) &&
        !event.shiftKey;
      const backward =
        ["PageUp", "ArrowUp"].includes(event.key) ||
        (event.key === " " && event.shiftKey);

      if (
        !(forward || backward) ||
        isBagOpenRef.current ||
        /INPUT|TEXTAREA|BUTTON|SELECT/.test(
          document.activeElement?.tagName || ""
        )
      ) {
        return;
      }
      const nextStop = findNextStop(forward);
      if (animRaf || nextStop != null) {
        event.preventDefault();
        if (!animRaf && nextStop != null) animateScrollTo(nextStop);
      }
    });

    addListener(
      window,
      "scroll",
      () => {
        const y = window.scrollY;
        if (y !== lastScrollY) {
          scrollDirection = y > lastScrollY ? 1 : -1;
          lastScrollY = y;
        }
        clearTimeout(settleTimer);
        if (!(animRaf || performance.now() - lastWheelTime < 400)) {
          settleTimer = setTimeout(() => {
            if (!active || performance.now() - lastWheelTime < 400) return;
            const stops = getStops();
            const currentY = window.scrollY;
            if (
              currentY > stops[0] + 4 &&
              currentY < stops[stops.length - 1] - 4
            ) {
              animateScrollTo(
                (scrollDirection > 0
                  ? stops.find((s) => s > currentY)
                  : [...stops].reverse().find((s) => s < currentY)) ?? currentY
              );
            }
          }, 140);
        }
      },
      { passive: true }
    );

    cleanupCallbacks.push(() => {
      cancelAnimationFrame(animRaf);
      clearTimeout(settleTimer);
    });
  }

  let lastTimestamp = performance.now();
  let animationOrigin = lastTimestamp;
  let smoothedScroll = 0;
  let animationActive = false;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const wakeEvents = [
    "pointermove",
    "pointerdown",
    "touchstart",
    "wheel",
    "scroll",
    "keydown",
  ] as const;

  const activateAnimation = () => {
    if (animationActive || !active) return;
    animationActive = true;
    clearTimeout(idleTimer);
    wakeEvents.forEach((ev) => window.removeEventListener(ev, activateAnimation));
    animationOrigin = lastTimestamp = performance.now();
    if (!rafId && isInView) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  function scheduleStartup() {
    wakeEvents.forEach((ev) =>
      window.addEventListener(ev, activateAnimation, { passive: true })
    );
    // The first frame is painted immediately. Don't continuously redraw the
    // entire canvas behind an opaque splash while the other assets decode.
    const splash = document.querySelector<HTMLElement>("[data-splash]:not([hidden])");
    if (splash) {
      const observer = new MutationObserver(() => {
        if (splash.hidden) {
          observer.disconnect();
          activateAnimation();
        }
      });
      observer.observe(splash, { attributes: true, attributeFilter: ["hidden"] });
      cleanupCallbacks.push(() => observer.disconnect());
    }
    idleTimer = setTimeout(activateAnimation, splash ? 8000 : 100);
  }

  function renderFrame(timestamp: number) {
    if (!active || !ctx) return;
    rafId = 0;

    const frameStart = performance.now();
    smoothedDt += (Math.min(0.05, (timestamp - lastTimestamp) / 1000) - smoothedDt) * 0.3;
    const dt = smoothedDt;
    lastTimestamp = timestamp;

    const tSec = (timestamp - animationOrigin) / 1000;
    const speedMult = (reducedMotion ? 0.15 : 1) * bubbleSpeed;
    const ramp = animationActive ? Math.min(1, tSec / 1.6) : 0;
    const rampEased = ramp * ramp * (3 - 2 * ramp);

    elapsedSeconds = tSec;
    pointer.k += ((pointer.on ? 1 : 0) - pointer.k) * Math.min(1, dt * 5);

    const drift =
      (Math.sin(tSec * 0.21) * 6 + Math.sin(tSec * 0.47 + 1.3) * 3) *
      rampEased *
      speedMult;

    const targetScroll = getScrollProgress();
    smoothedScroll +=
      (targetScroll - smoothedScroll) *
      Math.min(1, dt * (reducedMotion ? 30 : 8));
    if (Math.abs(targetScroll - smoothedScroll) < 2e-5) {
      smoothedScroll = targetScroll;
    }

    if (smoothedScroll !== lastProgress || timestamp - lastUiUpdateTime > 400) {
      updateLogoTransform(
        rangeProgress(smoothedScroll, HERO_TIMELINE.logo),
        rangeProgress(smoothedScroll, HERO_TIMELINE.copy)
      );
      updateNotes(smoothedScroll);
      updateCopyAndFinale(smoothedScroll);
      lastProgress = smoothedScroll;
      lastUiUpdateTime = timestamp;
    }

    ctx.globalCompositeOperation = "source-over";
    const photoReveal = smoothstep(rangeProgress(smoothedScroll, HERO_TIMELINE.photo));
    if (photoReveal < 1) {
      drawBackdrop("bg", 1);
    }

    if (photoReveal > 0) {
      drawBackdrop("photo", photoReveal);
      fizzUpFactor = smoothstep(rangeProgress(smoothedScroll, HERO_TIMELINE.fizzUp));
      updateAmbientFizz(dt, tSec, speedMult, photoReveal);

      if (loadedImages.product) {
        const box = getProductDrawBox();
        const popScale = lerp(0.965, 1, easeOutCubic(photoReveal));
        const bottleCenter = sceneToViewport(
          box.x + box.w / 2,
          box.y + box.h / 2 + (1 - photoReveal) * 10
        );
        const move = getBottleMoveTransform(smoothedScroll, bottleCenter);
        const drawW = box.w * popScale * coverTransform.s * move.s;
        const drawH = box.h * popScale * coverTransform.s * move.s;

        ctx.save();
        ctx.translate(bottleCenter.x + move.dx, bottleCenter.y + move.dy);
        ctx.globalAlpha =
          photoReveal *
          (1 - smoothstep(rangeProgress(smoothedScroll, HERO_TIMELINE.outro)));
        ctx.drawImage(
          loadedImages.product,
          -drawW / 2,
          -drawH / 2,
          drawW,
          drawH
        );
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }

    const heroRepelBase = Math.max(120, Math.min(200, width * 0.13));
    let needsResort = false;
    const meltP = smoothstep(rangeProgress(smoothedScroll, HERO_TIMELINE.melt));

    if (meltP < 1) {
      for (const bubble of heroBubbles) {
        const gatherT = clamp(
          (smoothedScroll - bubble.delay) / HERO_TIMELINE.gatherDur
        );
        const freeWeight = 1 - smoothstep(Math.min(1, gatherT * 3));

        if (freeWeight > 0.001) {
          if (bubble.cls === "fizz") {
            bubble.vx +=
              Math.sin(tSec * bubble.noiseFreq + bubble.noisePhase) *
              46 *
              dt *
              speedMult;
          }

          if (pointer.on) {
            const dx = bubble.x - pointer.x;
            const dy = bubble.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            const repelDist = heroRepelBase + bubble.r * 0.9;
            if (dist < repelDist && dist > 0.1) {
              const falloff = 1 - dist / repelDist;
              const force = (falloff * falloff * 3600 * pointer.k) / bubble.mass;
              bubble.vx += (dx / dist) * force * dt;
              bubble.vy += (dy / dist) * force * dt;
              bubble.vx += (pointer.vx * falloff * 1.5 * dt) / bubble.mass;
              bubble.vy += (pointer.vy * falloff * 1.5 * dt) / bubble.mass;
            }
          }

          const damping = 0.08 ** dt;
          bubble.vx *= damping;
          bubble.vy *= damping;
          bubble.x +=
            (bubble.vx +
              Math.cos(tSec * bubble.wobbleFreq + bubble.phase) *
                bubble.wobbleAmp *
                bubble.wobbleFreq +
              drift / bubble.mass) *
            dt *
            freeWeight;
          bubble.y +=
            (bubble.vy -
              bubble.rise *
                speedMult *
                rampEased *
                (1 +
                  Math.sin(tSec * bubble.wobbleFreq * 1.7 + bubble.noisePhase) *
                    0.16)) *
            dt *
            freeWeight;
          bubble.rot += bubble.spin * dt * freeWeight;

          if (gatherT === 0) {
            if (bubble.y < -bubble.r * bubble.sprite.scaleFactor - 20) {
              Object.assign(bubble, createHeroBubble(bubble.cls));
              needsResort = true;
            } else if (bubble.x < -bubble.r * 1.2 - 60) {
              bubble.x = width + bubble.r;
            } else if (bubble.x > width + bubble.r * 1.2 + 60) {
              bubble.x = -bubble.r;
            }
          }
        }

        let drawX = bubble.x;
        let drawY = bubble.y;
        let drawR = bubble.r;
        let alpha = 1;

        if (gatherT > 0) {
          const easedGather = easeInOutCubic(gatherT);
          const inv = 1 - easedGather;
          const targetPt = sceneToViewport(bubble.target.x, bubble.target.y);
          const ctrlX =
            lerp(bubble.x, targetPt.x, 0.5) +
            (bubble.y - targetPt.y) * bubble.arc * 0.6;
          const ctrlY =
            lerp(bubble.y, targetPt.y, 0.5) -
            (bubble.x - targetPt.x) * bubble.arc * 0.6;

          drawX =
            inv * inv * bubble.x +
            2 * inv * easedGather * ctrlX +
            easedGather * easedGather * targetPt.x +
            Math.sin(tSec * 1.7 + bubble.jitterPhase) * 1.2 * easedGather;
          drawY =
            inv * inv * bubble.y +
            2 * inv * easedGather * ctrlY +
            easedGather * easedGather * targetPt.y +
            Math.cos(tSec * 1.3 + bubble.jitterPhase) * 1.2 * easedGather -
            meltP * 6;
          drawR = lerp(
            bubble.r,
            bubble.targetRadius * Math.max(0.7, coverTransform.s),
            smoothstep(Math.min(1, gatherT * 1.25))
          );
          alpha = 1 - meltP;
        }

        if (bubble.cls === "fizz") {
          alpha *= Math.max(
            bubble.openingFactor * rampEased,
            smoothstep(clamp(gatherT * 2.2))
          );
        }

        drawBubble(
          bubble.sprite,
          drawX,
          drawY,
          drawR,
          bubble.rot,
          bubble.squashAmp,
          bubble.phase,
          bubble.squashFreq,
          alpha
        );
      }
    }

    if (needsResort) sortHeroBubbles();

    const pointerDecay = 6e-4 ** dt;
    pointer.vx *= pointerDecay;
    pointer.vy *= pointerDecay;

    if (animationActive) {
      frameCostAvg += (performance.now() - frameStart - frameCostAvg) * 0.08;
      if (++frameCounter > 90 && frameCostAvg > 11 && dpr > 1) {
        maxDpr = Math.max(1, dpr - 0.5);
        frameCostAvg = 0;
        frameCounter = 0;
        updateLayoutMetrics();
      }
    }

    if (isInView && animationActive) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  const resumeIfVisible = () => {
    if (!rafId && active && isInView && animationActive) {
      lastTimestamp = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  // Decode the actual DOM logo rather than issuing a second CORS request.
  const logoPromise = logoEl.querySelector("img")!.decode();

  const photoPromise = loadImage(photoSrc, "high").then((img) => {
    if (!active) return;
    loadedImages.photo = img;
    sceneDimensions.w = img.width;
    sceneDimensions.h = img.height;
    desktopBounds = {
      cx: (productX / 100) * img.width,
      top: (productTop / 100) * img.height,
      h: (productHeight / 100) * img.height,
    };
    activeBounds = desktopBounds;
    updateLayoutMetrics();
  });

  let productFallback = false;
  const productPromise = loadImage(productSrc, "high").catch((error) => {
    if (!active || productSrc !== "/doshell-hero.webp") throw error;
    productFallback = true;
    return loadImage("/doshell.png", "high");
  }).then((img) => {
    if (!active) return;
    loadedImages.product = img;
    silhouetteRows = extractBottleSilhouette(img);
    for (const bubble of heroBubbles) {
      bubble.target = pickBottleTarget();
    }
  });

  const scene = Promise.all([
    loadImage(backgroundSrc, "high"),
    ...(Object.keys(BUBBLE_SPRITE_PATHS) as BubbleSpriteKey[]).map((key) =>
      Promise.all([
        loadImage(BUBBLE_SPRITE_PATHS[key].dark, "high"),
        loadImage(BUBBLE_SPRITE_PATHS[key].light, "high"),
      ]).then(([dark, light]) => {
        sprites[key] = {
          dark,
          light,
          scaleFactor: BUBBLE_SPRITE_PATHS[key].scaleFactor,
        };
      })
    ),
  ])
    .then(([bgImg]) => {
      if (!active) return;
      loadedImages.bg = bgImg;

      updateLayoutMetrics();
      initHeroBubbles();
      initAmbientFizz();

      addListener(window, "resize", () => {
        const prevW = width;
        const prevH = height;
        updateLayoutMetrics();
        if (!(width === prevW && Math.abs(height - prevH) < 200)) {
          for (const bubble of heroBubbles) {
            bubble.x *= width / prevW;
            bubble.y *= height / prevH;
            bubble.target = pickBottleTarget();
          }
          initAmbientFizz();
        }
      });

      addListener(
        window,
        "pointermove",
        (ev) => updatePointer((ev as PointerEvent).clientX, (ev as PointerEvent).clientY),
        { passive: true }
      );
      addListener(
        window,
        "pointerdown",
        (ev) => updatePointer((ev as PointerEvent).clientX, (ev as PointerEvent).clientY),
        { passive: true }
      );
      addListener(document.documentElement, "pointerleave", resetPointer);
      addListener(window, "touchend", resetPointer, { passive: true });
      addListener(window, "blur", resetPointer);
      addListener(window, "scroll", updateOverlapDimming, { passive: true });
      addListener(window, "resize", updateOverlapDimming);

      updateOverlapDimming();
      if (stepNotes) setupStepScrollSnapping();

      const observer = new IntersectionObserver(
        ([entry]) => {
          isInView = entry.isIntersecting;
          resumeIfVisible();
        },
        { threshold: 0 }
      );
      observer.observe(section);
      cleanupCallbacks.push(() => observer.disconnect());

      scheduleStartup();
      cleanupCallbacks.push(() => {
        clearTimeout(idleTimer);
        wakeEvents.forEach((ev) =>
          window.removeEventListener(ev, activateAnimation)
        );
      });

      rafId = requestAnimationFrame(renderFrame);
    });

  // The backdrop can start independently. Signal the loader only after the
  // decoded assets and a frame using the final layout are both available.
  void Promise.allSettled([scene, logoPromise, photoPromise, productPromise]).then(results => {
    if (!active) return;
    const fallback = productFallback || results.some(result => result.status === "rejected");
    if (results[0].status === "fulfilled" && !rafId) {
      rafId = requestAnimationFrame(renderFrame);
    }
    const frame = requestAnimationFrame(() => {
      if (!active) return;
      section.dataset.heroReady = fallback ? "fallback" : "ready";
      section.dispatchEvent(new Event("doshell:ready", { bubbles: true }));
    });
    cleanupCallbacks.push(() => cancelAnimationFrame(frame));
  });

  return () => {
    active = false;
    delete section.dataset.heroReady;
    cancelAnimationFrame(rafId);
    cleanupCallbacks.forEach((fn) => fn());
    stage.style.filter = "";
  };
}
