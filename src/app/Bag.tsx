"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { products, rupees } from "@/products";
import { useBag } from "@/context/BagContext";

/** Floating shopping-bag trigger and slide-over modal backed by BagContext. */
export default function Bag({ floating = true }: { floating?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    isVisible,
    isOpen,
    quantity,
    openBag,
    closeBag,
    items,
    changeQuantity,
  } = useBag();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <>
      {floating && isVisible && (
        <button className="bag" aria-label="Open bag" onClick={openBag}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path d="M5 8h14l-1 13H6L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />
          </svg>
          {quantity > 0 && <span>{quantity}</span>}
        </button>
      )}
      <dialog ref={dialogRef} aria-label="Shopping bag" onClose={closeBag}>
        <form method="dialog">
          <button aria-label="Close">×</button>
        </form>
        <h2>Your bag</h2>
        {quantity ? (
          <>
            {products.map(product => {
              const count = items[product.id] ?? 0;
              if (!count) return null;
              return (
                <div className="bag-item" key={product.id}>
                  <Image src={"/products/" + product.id + ".png"} width={62} height={88} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <div>{product.size} · {rupees(count * product.price)}</div>
                    <button aria-label={"Decrease " + product.name} onClick={() => changeQuantity(product.id, -1)}>−</button>
                    {count}
                    <button aria-label={"Increase " + product.name} onClick={() => changeQuantity(product.id, 1)}>+</button>
                  </div>
                </div>
              );
            })}
            <p aria-live="polite">Subtotal <strong>{rupees(products.reduce((total, p) => total + (items[p.id] ?? 0) * p.price, 0))}</strong></p>
          </>
        ) : <p>Your bag is empty.</p>}
      </dialog>
    </>
  );
}
