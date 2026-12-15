import type {
  BubbleClass,
  BubbleSpriteConfig,
  BubbleSpriteKey,
  ImageAsset,
  IngredientNote,
  SkinConcern,
} from "./types";

export const FINALE_STOP = 0.818;
// Hold the fully revealed product before the outro starts at 0.717.
export const PRODUCT_STOP = 0.71;
export const LOGO_ASPECT_RATIO = 478 / 167;
export const DESKTOP_PRODUCT_X_RATIO = 0.281;

export const COMPACT_MEDIA_QUERY =
  "(max-width:760px),(max-width:1100px) and (max-aspect-ratio:10/11)";
export const DESKTOP_MEDIA_QUERY =
  "(min-width:761px) and (min-aspect-ratio:10/11),(min-width:1101px)";

const ASSET_BASE = "/hydratea/";

export const BUBBLE_SPRITE_PATHS: Record<BubbleSpriteKey, BubbleSpriteConfig> = {
  a: {
    light: `${ASSET_BASE}7qG1BtTxzpvplWTdAtwDFTG7UE4.jpg`,
    dark: `${ASSET_BASE}fVmgYUJjfid4R00Jvqn12oNDoWY.jpg`,
    scaleFactor: 1.0569620253164558,
  },
  b: {
    light: `${ASSET_BASE}dq2HMjRcAAlAVbjqkLHGdxNIzk.jpg`,
    dark: `${ASSET_BASE}JYBfNklfGyLh2XRWU9mmpLAeY8.jpg`,
    scaleFactor: 1.055944055944056,
  },
  c: {
    light: `${ASSET_BASE}4zg3ZbGstCr6i1bMx67GreTGyqI.jpg`,
    dark: `${ASSET_BASE}CEJReKNpcqP6jHNg8lu8wlWvTpg.jpg`,
    scaleFactor: 1.048780487804878,
  },
  d: {
    light: `${ASSET_BASE}Zq4t3VjG6E4qjIjvZWjqxs0UKo.jpg`,
    dark: `${ASSET_BASE}v1V10W95KtY5muc5qVgb5yO6fgw.jpg`,
    scaleFactor: 1.06,
  },
};

export const DEFAULT_HERO_ASSETS = {
  logo: {
    src: `${ASSET_BASE}Lk3B5bx6bMEBnPRzYcwhACSYSP0.png`,
    alt: "Doshell",
  } satisfies ImageAsset,
  background: {
    src: `${ASSET_BASE}hero-water.webp`,
    alt: "",
  } satisfies ImageAsset,
  photo: {
    src: `${ASSET_BASE}hero-photo.webp`,
    alt: "",
  } satisfies ImageAsset,
  product: {
    src: "/doshell-hero.webp",
    alt: "Doshell Whitening Serum",
  } satisfies ImageAsset,
};

export const DEFAULT_NOTES: IngredientNote[] = [
  {
    title: "Alpha Arbutin",
    text: "Helps soften the look of dark spots for a more even skin tone.",
    side: "right",
    height: 47.8,
  },
  {
    title: "Niacinamide",
    text: "Supports the skin barrier and helps smooth uneven texture.",
    side: "left",
    height: 67.2,
  },
  {
    title: "Vitamin C + Glutathione",
    text: "Two antioxidants that help brighten dull-looking skin.",
    side: "right",
    height: 86.6,
  },
];

export const FALLBACK_CONCERN_IMAGES: SkinConcern[] = [
  {
    image: {
      src: `${ASSET_BASE}5KjF4NiD1HZEIrxWJaS2v16KmQ.jpg`,
      alt: "Close-up of cheek and lips with visible redness",
    },
    title: "Sensitive skin",
    text: "With panthenol to help soothe skin and support its moisture barrier.",
  },
  {
    image: {
      src: `${ASSET_BASE}zUNqlaO7MmDzTwpyuMvPX6elY.jpg`,
      alt: "Close-up of skin texture",
    },
    title: "Dehydrated skin",
    text: "Helps replenish moisture for skin that feels softer, smoother and more comfortable.",
  },
  {
    image: {
      src: `${ASSET_BASE}8M9EZjuryhnrxU7wwEsiaYnnoys.jpg`,
      alt: "Close-up of fine lines around the eye",
    },
    title: "Fine lines",
    text: "Helps plump skin with moisture, making fine lines look less noticeable.",
  },
];

export const HERO_TIMELINE = {
  logo: [0, 0.062] as const,
  gather: [0.01, 0.1] as const,
  gatherDur: 0.08,
  photo: [0.187, 0.24] as const,
  melt: [0.193, 0.247] as const,
  notes: [
    [0.265, 0.332],
    [0.343, 0.411],
    [0.423, 0.489],
  ] as const,
  notesOut: [0.55, 0.584] as const,
  move: [0.563, 0.653] as const,
  copy: [0.584, 0.667] as const,
  outro: [0.717, 0.754] as const,
  fizzUp: [0.7, 0.783] as const,
  finale: [0.746, 0.808] as const,
  finaleOut: [0.83, 0.875] as const,
  split: [0.825, 0.94] as const,
  pan: [0.935, 1] as const,
};

export interface BubbleClassPreset {
  sprites: BubbleSpriteKey[];
  radiusRange: [number, number];
  velocityRange: [number, number];
  wobbleRange: [number, number];
}

export const BUBBLE_CLASS_PRESETS: Record<BubbleClass, BubbleClassPreset> = {
  giant: {
    sprites: ["d", "a"],
    radiusRange: [170, 250],
    velocityRange: [26, 42],
    wobbleRange: [6, 12],
  },
  mid: {
    sprites: ["a", "b", "d"],
    radiusRange: [75, 140],
    velocityRange: [44, 72],
    wobbleRange: [9, 18],
  },
  small: {
    sprites: ["b", "c", "a"],
    radiusRange: [24, 58],
    velocityRange: [66, 110],
    wobbleRange: [12, 24],
  },
  fizz: {
    sprites: ["c", "b"],
    radiusRange: [2.5, 11],
    velocityRange: [95, 190],
    wobbleRange: [10, 26],
  },
};

export const HERO_KEYFRAME_BUBBLES: Array<
  [BubbleSpriteKey, number, number, number, BubbleClass]
> = [
  ["a", 232, 368, 158, "mid"],
  ["b", 610, 205, 143, "mid"],
  ["c", 1095, 167, 82, "small"],
  ["d", 790, 497, 200, "giant"],
  ["a", 1115, 590, 158, "mid"],
  ["c", 390, 625, 72, "small"],
  ["b", 485, 700, 82, "small"],
  ["d", 1250, 1000, 230, "giant"],
];

export const MIPMAP_SIZES = [24, 48, 96, 192, 384, 768] as const;

export const randomRange = (min: number, max: number) =>
  min + Math.random() * (max - min);

export const randomPick = <T,>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const lerp = (start: number, end: number, t: number) =>
  start + (end - start) * t;

export const rangeProgress = (
  value: number,
  [start, end]: readonly [number, number]
) => clamp((value - start) / (end - start));

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export const smoothstep = (t: number) => t * t * (3 - 2 * t);

export const isCompactViewport = (width: number, height: number) =>
  width < 760 || (width <= 1100 && height > width * 1.1);

export function resolveImageAsset(
  input: string | ImageAsset | undefined,
  fallback: ImageAsset
): ImageAsset {
  if (typeof input === "string" && input) {
    return { src: input };
  }
  if (input && typeof input === "object" && input.src) {
    return input;
  }
  return fallback;
}
