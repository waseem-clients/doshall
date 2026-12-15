// Snapshot of the Doshell Care shop. Sizes come from the package photographs.
export const products = [
  { id: "08-whitening-serum", name: "Whitening & Glowing Serum", size: "30 ml", price: 1799,
    description: "A lightweight brightening serum with alpha arbutin, niacinamide, vitamin C and glutathione." },
  { id: "06-hydrating-facewash", name: "Hydrating Barrier Repair Face Wash", size: "150 ml", price: 899,
    description: "A gentle daily cleanser with hyaluronic acid, ceramide NP and aloe vera." },
  { id: "05-moisturizer", name: "Hydrating Barrier Repair Moisturizer", size: "100 g", price: 1499,
    description: "A daily cream with ceramide NP, hyaluronic acid and panthenol B5 for dry and sensitive skin." },
  { id: "09-b5-serum", name: "B5 + Ceramide Barrier Repair Serum", size: "30 ml", price: 1799,
    description: "A hydrating serum with panthenol, ceramide NP, hyaluronic acid and allantoin. Layer it under moisturizer." },
  { id: "07-whitening-facewash", name: "Whitening & Glowing Face Wash", size: "150 ml", price: 899,
    description: "A brightening cleanser with niacinamide, vitamin C, alpha arbutin and licorice extract." },
  // The shop lists PA++++ but the package reads PA+++. Leave the rating off pending confirmation.
  { id: "10-sunscreen", name: "Hydrating Gel Sunscreen SPF 60", size: "50 ml", price: 1299,
    description: "A gel sunscreen with zinc oxide, titanium dioxide and niacinamide." },
] as const;

export type Product = (typeof products)[number];
export type ProductId = Product["id"];
export const rupees = (amount: number) => "Rs. " + amount.toLocaleString("en-PK");
