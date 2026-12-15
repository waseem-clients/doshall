"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useBag } from "@/context/BagContext";
import { subscribe } from "./shop/subscribe";
import s from "./HomeFooter.module.css";

const questions = [
  ["What does the Whitening & Glowing Serum do?", "It helps brighten dull-looking skin and even out the look of skin tone. The formula combines alpha arbutin, niacinamide, vitamin C and glutathione."],
  ["How do I use it?", "Gently pat the serum onto clean skin in the morning and at night. Let it absorb, then apply moisturizer."],
  ["Does it replace my moisturizer?", "Keep both steps in your routine. Apply your serum first, then smooth Doshell Hydrating Barrier Repair Moisturizer over your face and neck."],
  ["Which serum should I choose?", "Choose Whitening & Glowing Serum for dull or uneven-looking skin. For hydration, try B5 + Ceramide Barrier Repair Serum with panthenol and hyaluronic acid."],
  ["How much serum should I use?", "Use two or three drops of Whitening & Glowing Serum per application. Each bottle contains 30 ml."],
  ["Where does sunscreen fit in?", "Finish your morning routine with Doshell Hydrating Gel Sunscreen SPF 60 after your moisturizer and before makeup."],
];

function Faq() {
  const [active, setActive] = useState<number | null>(0);
  return (
    <section id="faq" className={s.faq} aria-labelledby="faq-heading">
      <div className={s.layout}>
        <div>
          <h2 id="faq-heading">A little more clarity</h2>
          <p>Your questions, answered.</p>
        </div>
        <div>
          {questions.map(([question, answer], index) => (
            <div key={question} className={s.row}>
              <h3>
                <button type="button" aria-expanded={active === index} aria-controls={"answer-" + index}
                  onClick={() => setActive(active === index ? null : index)}>
                  {question}<span aria-hidden="true" />
                </button>
              </h3>
              <div className={s.answer} id={"answer-" + index} aria-hidden={active !== index}>
                <div><p>{answer}</p></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomeFooter({ onFilter }: { onFilter?: (type: string) => void }) {
  const { quantity, openBag } = useBag();
  const [message, action, pending] = useActionState(subscribe, "");
  const top = onFilter ? "#shop" : "#top";
  return (
    <>
      <Faq />
      <footer className={s.footer}>
        <div className={s.inner}>
          <div className={s.columns}>
            <div id="newsletter" className={s.news}>
              <h2>Stay glowing</h2>
              <p>Get skincare tips, simple routines and a first look at new Doshell products.</p>
              <form action={action}>
                <input name="email" autoComplete="email" aria-label="Email address" type="email" placeholder="Email address" maxLength={254} required />
                <button disabled={pending}>{pending ? "Joining…" : "Subscribe"}</button>
              </form>
              <div role="status">{message}</div>
            </div>
            <nav aria-label="Shop">
              <h3>Shop</h3>
              {["All", "Serum", "Face Wash", "Moisturizer", "Sunscreen"].map(type =>
                <Link key={type} href={onFilter ? "#shop" : type === "All" ? "/shop" : "/shop?category=" + encodeURIComponent(type)}
                  onClick={() => onFilter?.(type)}>{type === "All" ? "All products" : type}</Link>
              )}
            </nav>
            <nav aria-label="Explore">
              <h3>Explore</h3>
              <Link href="/#intro-title">About us</Link>
              <Link href="/#new-arrivals">New arrivals</Link>
              <Link href="/#ritual">Daily ritual</Link>
            </nav>
            <nav aria-label="Help">
              <h3>Help</h3>
              <a href="#faq">FAQ</a>
              <Link href="/#reviews">Skin tips</Link>
              <button onClick={openBag}>Your bag ({quantity})</button>
            </nav>
          </div>
          <Link className={s.wordmark} href="/" aria-label="Doshell home">
            <svg viewBox="0 0 1080 280" aria-hidden="true">
              <text x="12" y="245" textLength="1050" lengthAdjust="spacingAndGlyphs">doshell</text>
              <path d="M19 207 C170 302 262 55 388 158 S580 241 695 166 S867 206 952 231 Q980 240 1019 240 T1076 260" />
            </svg>
          </Link>
          <div className={s.bottom}>
            <span>© 2026 Doshell</span>
            <div><Link href="/">Home</Link><a href="#newsletter">Newsletter</a><a href={top}>Back to top ↑</a></div>
          </div>
        </div>
      </footer>
    </>
  );
}
