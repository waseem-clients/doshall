"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./Ritual.module.css";

const steps = [
  ["Cleanse", "Massage Doshell Hydrating Barrier Repair Face Wash onto damp skin. Rinse and pat dry."],
  ["Apply", "Gently pat 2–3 drops of Doshell Whitening & Glowing Serum onto clean skin."],
  ["Moisturise", "Smooth Doshell Hydrating Barrier Repair Moisturizer over your face and neck."],
  ["Protect", "Finish your morning routine with Doshell Hydrating Gel Sunscreen SPF 60."],
];

function Photo({ index }: { index: number }) {
  return <div className={styles.photo} aria-hidden="true" style={{
    "--x": index % 2 ? "-75%" : "-25%",
    "--y": index >= 2 ? "-75%" : "-25%",
  } as CSSProperties} />;
}

export default function Ritual() {
  const [active, setActive] = useState(1);
  const ritual = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add(styles.nearby);
      observer.disconnect();
    }, { rootMargin: "1400px" });
    observer.observe(ritual.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section id="ritual" ref={ritual} className={styles.ritual} aria-labelledby="ritual-title">
      <div className={styles.content}>
        <h2 id="ritual-title">Your daily<br />Doshell ritual</h2>
        <p>Cleanse, apply serum and moisturise morning and night. Add sunscreen in the morning.</p>
        <div className={styles.steps}>
          {steps.map(([title, text], index) => (
            <div key={title} className={styles.step}
              onPointerEnter={event => {
                if (event.pointerType === "mouse" && matchMedia("(hover: hover) and (min-width: 810px)").matches) setActive(index);
              }}>
              <h3>
                <button type="button" aria-expanded={active === index}
                  aria-controls={"ritual-step-" + index} onClick={() => setActive(index)}>
                  <span>0{index + 1}</span>{title}
                </button>
              </h3>
              <div className={styles.panel} id={"ritual-step-" + index} aria-hidden={active !== index}>
                <div>
                  <p>{text}</p>
                  <div className={styles.mobile}><Photo index={index} /></div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Link className={styles.shopLink} href="/shop">Shop the routine ↗</Link>
      </div>
      <div className={styles.visual}>
        {steps.map(([title], index) => (
          <div key={title} className={styles.layer} data-active={index === active}>
            <Photo index={index} />
          </div>
        ))}
      </div>
    </section>
  );
}
