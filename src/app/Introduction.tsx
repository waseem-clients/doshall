"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import Image from "next/image";
import styles from "./Introduction.module.css";

const portraits = [
  "/intro/OjDCB1CLtWONggvUo5wCoDLvKxc.png",
  "/intro/EuYL5lMcAuJ5qBnSbyHJUS5v8Wg.png",
  "/intro/dBoAo8qqpOgmu78ImP6JbW74vs.png",
];

// The reference portraits include the card backing. Key just that flat
// colour out at display time, leaving the skin and hair tones intact.
function Portrait({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const photo = new window.Image();
    photo.onload = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(photo, 0, 0, 300, 300);
      const pixels = ctx.getImageData(0, 0, 300, 300);
      const data = pixels.data;
      const sample = (112 * 300 + 10) * 4;
      const [r, g, b] = data.slice(sample, sample + 3);
      for (let i = 100 * 300 * 4; i < data.length; i += 4) {
        const delta = Math.max(Math.abs(data[i]-r), Math.abs(data[i+1]-g), Math.abs(data[i+2]-b));
        data[i+3] *= Math.min(1, delta / 18);
      }
      ctx.putImageData(pixels, 0, 0);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      photo.src = src;
    }, { rootMargin: "1200px" });
    observer.observe(canvas);
    return () => { observer.disconnect(); photo.onload = null; };
  }, [src]);
  return <canvas ref={ref} width={300} height={300} />;
}

export default function Introduction() {
  const section = useRef<HTMLElement>(null);
  const angle = useRef(0);
  const drag = useRef<{ id: number; x: number; start: number; width: number } | null>(null);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const gallery = event.currentTarget;
    gallery.setPointerCapture(event.pointerId);
    gallery.dataset.dragging = "true";
    drag.current = {
      id: event.pointerId, x: event.clientX, start: angle.current, width: gallery.clientWidth,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || event.pointerId !== active.id) return;
    // Match the front card's horizontal movement to the pointer at the orbit's center.
    const radians = (event.clientX - active.x) / (active.width * 0.382);
    angle.current = (active.start - radians) % (2 * Math.PI);
    event.currentTarget.style.setProperty("--drag-angle", angle.current + "rad");
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => {
      root.classList.toggle(styles.active, entry.isIntersecting);
      if (entry.isIntersecting) root.classList.add(styles.revealed);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className={styles.intro} aria-labelledby="intro-title">
      <div className={styles.copy}>
        <p id="intro-title">— Introduction</p>
        <h2>At Doshell, we believe a daily routine can be simple. A few drops of our serum bring four brightening ingredients together for a more even glow.</h2>
      </div>
      <div
        className={styles.gallery}
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className={styles.orbit}>
          {Array.from({length: 6}, (_, i) => (
            <div className={styles.tile} key={i} style={{ animationDelay: "-" + i * 4 + "s" }}>
              {i % 2 === 0 ? (
                <Image src={["/doshell-hero.webp", "/products/06-hydrating-facewash.png", "/products/10-sunscreen.png"][i / 2]} width={160} height={240} alt="" style={{ objectFit: "contain" }} />
              ) : <Portrait src={portraits[(i - 1) / 2]} />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

