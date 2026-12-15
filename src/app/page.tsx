import { Suspense } from "react";
import Link from "next/link";
import Hero from "@/modules/hero/Hero";
import type { IngredientNote } from "@/modules/hero/types";
import { products, rupees } from "@/products";
import Bag from "./Bag";
import HomeFooter from "./HomeFooter";
import Introduction from "./Introduction";
import NewArrivals from "./NewArrivals";
import Ritual from "./Ritual";
import SkinLove from "./SkinLove";

const ingredients: IngredientNote[] = [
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

export default function Home() {
  return (
    <main id="top">
      <Hero
        logo={{ src: "/doshell-logo.png", alt: "Doshell" }}
        notes={ingredients}
        concerns={[]}
        headline="Whitening Serum"
        description="A brightening serum for dull, uneven skin. Pat 2–3 drops onto clean skin, then follow with moisturizer."
        price={products[0].size + " · " + rupees(products[0].price)}
        buttonLabel="Add to bag"
        closingLine="For a brighter, more even glow"
        waterColor="var(--mist)"
        buttonColor="var(--mist)"
        buttonTextColor="var(--navy)"
        stepNotes={false}
        overlapNext
      />
      <Suspense fallback={null}><Introduction /></Suspense>
      <Suspense fallback={null}><NewArrivals /></Suspense>
      <Suspense fallback={null}><Ritual /></Suspense>
      <Suspense fallback={null}><SkinLove /></Suspense>
      <Suspense fallback={null}><HomeFooter /></Suspense>
      <Link prefetch={false} href="/shop" className="shop-fab">Shop</Link>
      <Bag />
    </main>
  );
}

