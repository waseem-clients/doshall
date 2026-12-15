import { Suspense } from "react";
import Shop from "./Shop";

export const metadata = { title: "Shop skincare | Doshell" };

export default function ShopPage() {
  return (
    <Suspense fallback={null}>
      <Shop />
    </Suspense>
  );
}
