import type { CSSProperties } from "react";

export interface ImageAsset {
  src: string;
  srcSet?: string;
  alt?: string;
}

export interface IngredientNote {
  title: string;
  text: string;
  side: "left" | "right";
  height: number;
}

export interface SkinConcern {
  image?: string | ImageAsset;
  title: string;
  text: string;
}

export interface FontConfig {
  fontFamily?: string;
}

export interface HeroProps {
  logo?: string | ImageAsset;
  background?: string | ImageAsset;
  photo?: string | ImageAsset;
  product?: string | ImageAsset;
  productX?: number;
  productTop?: number;
  productHeight?: number;
  notes?: IngredientNote[];
  concerns?: SkinConcern[];
  closingLine?: string;
  headline?: string;
  description?: string;
  price?: string;
  buttonLabel?: string;
  buttonAction?: "bag" | "link";
  buttonLink?: string;
  customFonts?: boolean;
  displayFont?: FontConfig;
  bodyFont?: FontConfig;
  waterColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  scrollLength?: number;
  stepNotes?: boolean;
  overlapNext?: boolean;
  bubbleDensity?: number;
  bubbleSpeed?: number;
  openingFizz?: number;
  style?: CSSProperties;
}

export type BubbleSpriteKey = "a" | "b" | "c" | "d";

export interface BubbleSpriteConfig {
  light: string;
  dark: string;
  scaleFactor: number;
}

export interface LoadedBubbleSprite {
  light: HTMLImageElement;
  dark: HTMLImageElement;
  scaleFactor: number;
  mipmaps?: Record<string, HTMLCanvasElement>;
}

export type BubbleClass = "giant" | "mid" | "small" | "fizz";

export interface SilhouetteRow {
  f: number;
  l: number;
  r: number;
}

export interface ProductBounds {
  cx: number;
  top: number;
  h: number;
}
