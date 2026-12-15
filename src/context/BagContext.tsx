"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { products, type ProductId } from "@/products";

type Counts = Partial<Record<ProductId, number>>;

interface BagContextValue {
  isVisible: boolean;
  isOpen: boolean;
  quantity: number;
  items: Counts;
  revealBag: () => void;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (id: ProductId) => void;
  changeQuantity: (id: ProductId, delta: number) => void;
}

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [isVisible, setIsVisible] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<Counts>({});
  const quantity = products.reduce((sum, p) => sum + (items[p.id] ?? 0), 0);
  const revealBag = useCallback(() => setIsVisible(true), []);
  const openBag = useCallback(() => {
    setIsVisible(true);
    setIsOpen(true);
  }, []);
  const closeBag = useCallback(() => setIsOpen(false), []);
  const changeQuantity = useCallback((id: ProductId, delta: number) => {
    setItems(prev => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + delta) }));
  }, []);
  const addToBag = useCallback((id: ProductId) => {
    changeQuantity(id, 1);
    openBag();
  }, [changeQuantity, openBag]);

  return (
    <BagContext.Provider value={{ isVisible, isOpen, quantity, items, revealBag, openBag, closeBag, addToBag, changeQuantity }}>
      {children}
    </BagContext.Provider>
  );
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used within a BagProvider");
  return ctx;
}
