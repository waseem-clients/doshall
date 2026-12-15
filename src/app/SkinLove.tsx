"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useBag } from "@/context/BagContext";
import { products, rupees } from "@/products";
import { BUBBLE_SPRITE_PATHS } from "@/modules/hero/constants";
import styles from "./SkinLove.module.css";

const serum = products[0];
const notes = [
  { product: products[1], label: "Gentle cleanse", x: .06, duration: .29,
    text: "Start with damp skin. Massage in this gentle wash with aloe vera and hyaluronic acid, then rinse and pat dry." },
  { product: serum, label: "Daily glow", x: .52, duration: .27,
    text: "Pat two or three drops onto clean skin. Let the serum sink in before you reach for your moisturizer." },
  { product: products[2], label: "Lasting moisture", x: .94, duration: .3,
    text: "Smooth this cream over your face and neck after serum. Ceramide NP and panthenol help care for dry skin." },
  { product: products[3], label: "Barrier care", x: .22, duration: .28,
    text: "When your skin feels dry, layer this blend of panthenol, ceramide NP and hyaluronic acid under your moisturizer." },
  { product: products[4], label: "Brightening cleanse", x: .78, duration: .27,
    text: "For a brightening start to your routine, choose a wash with vitamin C, niacinamide, alpha arbutin and licorice extract." },
  { product: products[5], label: "Morning finish", x: .02, duration: .29,
    text: "Finish your morning routine with SPF 60. This gel pairs zinc oxide and titanium dioxide with niacinamide." },
];

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function bubbleField(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const load = (path: string) => {
    const image = new window.Image();
    image.src = path;
    return image;
  };
  const sprites = Object.values(BUBBLE_SPRITE_PATHS).slice(0, 3).map(s => ({
    light: load(s.light), dark: load(s.dark),
  }));
  const drops = Array.from({ length: 120 }, () => {
    const chance = Math.random();
    const type = chance < .65 ? 2 : chance < .92 ? 1 : 0;
    return { sprite: sprites[type], size: [31, 12, 5][type] * (1 + Math.random()),
      speed: [10, 23, 45][type], x: Math.random(), y: Math.random(), vx: 0, vy: 0 };
  });
  let mx = -500, my = -500;
  canvas.onpointermove = e => { mx = e.offsetX; my = e.offsetY; };
  canvas.onpointerleave = () => { mx = my = -500; };
  return (width: number, height: number, time: number, dt: number, travel: number) => {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, width, height);
    for (const drop of drops) {
      const { sprite, size } = drop;
      const dx = drop.x * width - mx, dy = drop.y * height - my;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const push = Math.max(0, 1 - distance / 170) ** 2 * 1800 * dt / distance;
      const friction = Math.pow(.08, dt);
      drop.vx = (drop.vx + dx * push) * friction;
      drop.vy = (drop.vy + dy * push) * friction;
      drop.x += (drop.vx + Math.cos(time / 900 + size) * 4) * dt / width;
      drop.y += ((drop.vy - drop.speed) * dt - travel * (.35 + size / 120)) / height;
      drop.y -= Math.floor(drop.y);
      drop.x -= Math.floor(drop.x);
      const x = drop.x * (width + size) - size, y = drop.y * (height + size) - size;
      if (!sprite.dark.naturalWidth || !sprite.light.naturalWidth) continue;
      ctx.globalCompositeOperation = "multiply";
      ctx.drawImage(sprite.dark, x, y, size, size);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(sprite.light, x, y, size, size);
    }
  };
}

export default function SkinLove() {
  const root = useRef<HTMLElement>(null);
  const { addToBag, revealBag } = useBag();
  useEffect(() => {
    const section = root.current!;
    const stage = section.querySelector("div")!;
    const title = section.querySelector("h2")!;
    const cards = section.querySelectorAll("figure");
    const panel = section.querySelector("article")!;
    const media = matchMedia("(min-width: 760px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)");
    let frame = 0, previous = 0, lastTop = 0, visible = false;
    let stageW = 0, stageH = 0, sectionH = 0;
    let cardSizes: { w: number; h: number }[] = [];
    let draw: ReturnType<typeof bubbleField> | undefined;

    function measure() {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
      sectionH = section.offsetHeight;
      cardSizes = Array.from(cards, c => ({ w: c.offsetWidth || 320, h: c.offsetHeight || 220 }));
    }
    const resizeObserver = new ResizeObserver(measure);

    function animate(time: number) {
      const top = section.getBoundingClientRect().top;
      const w = stageW, h = stageH;
      const span = sectionH - h;
      const progress = span > 0 ? (h - top) / span : 0;
      const reveal = smooth((progress - .66) / .08);
      title.style.opacity = String(smooth(1 - top / h) * (1 - reveal));
      title.style.transform = `translateY(${30 * (1 - smooth(1 - top / h)) - reveal * 40}px) scale(${1 - reveal * .04})`;
      title.style.filter = reveal > .01 && reveal < .99 ? `blur(${(10 * reveal).toFixed(1)}px)` : "none";
      cards.forEach((card, i) => {
        const t = (progress - i * .085 + .05) / notes[i].duration;
        const size = cardSizes[i];
        const x = 16 + (w - 32 - size.w) * notes[i].x;
        const y = h + 20 - (h + 40 + size.h) * t;
        card.style.opacity = String(smooth(t * 6) * smooth((1 - t) * 6) * (1 - reveal));
        card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      });
      panel.style.opacity = String(reveal);
      panel.inert = reveal < .6;
      panel.style.transform = `translateY(${40 * (1 - reveal)}px) scale(${.97 + reveal * .03})`;
      draw ??= bubbleField(section.querySelector("canvas")!);
      draw(w, h, time, Math.min(.05, (time - previous) / 1000), lastTop - top);
      previous = time;
      lastTop = top;
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      panel.inert = media.matches && !visible;
      if (!visible) return;
      revealBag();
      if (media.matches) {
        measure();
        resizeObserver.observe(stage);
        lastTop = section.getBoundingClientRect().top;
        frame = requestAnimationFrame(animate);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(section);
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      media.removeEventListener("change", sync);
    };
  }, [revealBag]);

  return (
    <section className={styles.love} id="reviews" ref={root} aria-labelledby="love-title">
      <div className={styles.stage}>
        <canvas aria-hidden="true" />
        <h2 id="love-title">A little love for your daily glow</h2>
        <div className={styles.track}>
          {notes.map(({ product, label, text }) => (
            <figure key={product.id}>
              <small><span aria-hidden="true">✧</span> {label}</small>
              <p>{text}</p>
              <figcaption>
                <Image src={`/products/originals/${product.id}.jpg`} alt="" width={44} height={44} />
                {product.name}
              </figcaption>
            </figure>
          ))}
        </div>
        <article>
          <div className={styles.photo}>
            <Image src={`/products/originals/${serum.id}.jpg`} alt={`Doshell ${serum.name}`} fill sizes="(max-width: 759px) 100vw, 510px" />
          </div>
          <div className={styles.info}>
            <h3>{serum.name}</h3>
            <small>{serum.size} / 1.01 fl oz</small>
            <p>{serum.description}</p>
            <ul>
              <li>Brightens dull-looking skin</li>
              <li>Helps even the look of skin tone</li>
              <li>Layers easily under moisturizer</li>
            </ul>
            <div className={styles.price}>{rupees(serum.price)}</div>
            <div className={styles.buy}>
              <button type="button" onClick={() => addToBag(serum.id)}>Add to bag<span> for {rupees(serum.price)}</span></button>
              <small>Pat 2–3 drops onto clean skin morning and night.</small>
            </div>
            <Link className={styles.shopLink} href="/shop">Explore all products ↗</Link>
          </div>
        </article>
      </div>
    </section>
  );
}
