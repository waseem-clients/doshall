"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBag } from "@/context/BagContext";
import styles from "./NewArrivals.module.css";

import { products, rupees, type Product } from "@/products";

function ProductImage({ product, boxed = false }: { product: Product; boxed?: boolean }) {
  const src = boxed ? "/products/originals/" + product.id + ".jpg" : "/products/" + product.id + ".png";
  return <Image className={styles.product} src={src} alt={boxed ? product.name + " with packaging" : ""}
    width={250} height={250} sizes="250px" />;
}
export default function NewArrivals() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const grid = section.current;
    if (!grid) return;
    // Pin only after the final row has entered, even on a single-column phone.
    const observer = new ResizeObserver(() => {
      grid.style.setProperty("--catalog-height", grid.offsetHeight + "px");
    });
    observer.observe(grid, { box: "border-box" });
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className={styles.section} id="new-arrivals" aria-labelledby="arrivals-title">
      <p>— New Arrivals</p>
      <h2 id="arrivals-title">Newest additions<br />to your glow ritual</h2>
      <ProductGrid items={products} />
      <Link className={styles.shopLink} href="/shop">Shop all products ↗</Link>
    </section>
  );
}

export function ProductGrid({ items, category }: { items: readonly Product[]; category?: (product: Product) => string }) {
  const { addToBag } = useBag();
  const [selected, select] = useState<Product>(products[0]);
  const [boxed, setBoxed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.grid}>
        {items.map(product => (
          <button type="button" className={styles.card} key={product.name}
            aria-haspopup="dialog"
            onClick={() => { select(product); setBoxed(false); dialog.current?.showModal(); }}>
            <span className={styles.badge} data-category={category?.(product)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" aria-hidden="true">
                <path d="M9 6Q10 13 16 14Q10 15 9 22Q8 15 2 14Q8 13 9 6ZM17 2Q18 6 22 7Q18 8 17 12Q16 8 12 7Q16 6 17 2Z" />
              </svg>
              {category?.(product) ?? "New"}
            </span>
            <span className={styles.photo}><ProductImage product={product} /></span>
            <span className={styles.name}>{product.name}</span>
            <span className={styles.meta}>{rupees(product.price)} · {product.size} <span aria-hidden="true">↗</span></span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} className={styles.details} aria-labelledby="product-title">
        <form method="dialog"><button aria-label="Close product">×</button></form>
        <div className={styles.photo}><ProductImage product={selected} boxed={boxed} /></div>
        <button className={styles.switch} onClick={() => setBoxed(!boxed)}>
          {boxed ? "Show product only" : "View original packaging"}
        </button>
        <h3 id="product-title">{selected.name}</h3>
        <p>{selected.size} · {rupees(selected.price)}</p>
        <p>{selected.description}</p>
        <button className={styles.add} onClick={() => { dialog.current?.close(); addToBag(selected.id); }}>Add to bag</button>
      </dialog>
    </>
  );
}
