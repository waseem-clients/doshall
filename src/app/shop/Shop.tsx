"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { products, type Product } from "@/products";
import { useBag } from "@/context/BagContext";
import Bag from "../Bag";
import { ProductGrid } from "../NewArrivals";
import HomeFooter from "../HomeFooter";
import s from "./shop.module.css";

const links = [
  ["/", "Home"], ["/#intro-title", "About us"], ["#shop", "Shop"],
  ["/#ritual", "Ritual"], ["/#reviews", "Skin tips"],
];

const types = ["Serum", "Face Wash", "Moisturizer", "Sunscreen"];
const category = (p: Product) => types.find(type => p.name.includes(type)) ?? "Skincare";

function Logo() {
  return <Link href="/" className={s.logo} data-shop-logo><Image src="/doshell-logo.png" alt="Doshell" width={280} height={160} /></Link>;
}

function Banner() {

  return (
    <section className={s.banner}>
      <Image src="/shop-banner.webp" alt="" width={1774} height={887} sizes="(max-width: 809px) 190vw, 1152px" />
      <div>
        <span>— Get started</span>
        <h2>Your daily glow<br />starts with Doshell</h2>
        <p>Build your routine with Doshell, from your first cleanse to your final layer of SPF.</p>
        <Link className={s.pill} href="/#ritual">Explore the daily ritual ↗</Link>
      </div>
    </section>
  );
}

export default function Shop() {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const filter =
    selectedFilter ??
    (urlCategory && types.includes(urlCategory) ? urlCategory : "All");
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(false);
  const { quantity, openBag } = useBag();

  const items = products.filter(p => (filter === "All" || category(p) === filter) &&
    (p.name + " " + p.description).toLowerCase().includes(query.trim().toLowerCase()));
  function show(type: string) {
    setSelectedFilter(type);
    setQuery("");
    setSearch(false);
    setMenu(false);
  }
  return (
    <div className={s.page} id="shop">
      <header className={s.header}>
        <div className={s.bar}>
          <Logo />
          <nav data-open={menu}>{links.map(([url, name]) =>
            <Link key={url} href={url} onClick={() => show("All")}>{name}</Link>)}</nav>
          <div className={s.actions}>
            <button className={s.icon} aria-label="Search products" aria-expanded={search}
              onClick={() => { setSearch(!search); setQuery(""); setMenu(false); document.getElementById("shop")?.scrollIntoView(); }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            </button>
            <button className={s.pill} onClick={openBag}>Bag ({quantity})</button>
            <button className={s.toggle} aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? "×" : "☰"}</button>
          </div>
        </div>
      </header>
      <main>
        <div className={s.heading}>
          <div><span>— Shop</span><h1>Every product <br />built for real skin</h1></div>
          <div className={s.tools}>
            {search && <input type="search" autoFocus aria-label="Search by product or ingredient" placeholder="Product or ingredient" value={query} onChange={e => setQuery(e.target.value)} />}
            <select aria-label="Product category" value={filter} onChange={e => setSelectedFilter(e.target.value)}>
              {["All", ...types].map(type => <option key={type}>{type}</option>)}
            </select>
          </div>
        </div>
        <ProductGrid items={items} category={category} />
        {!items.length && <p role="status">No matching products. <button className={s.pill} onClick={() => show("All")}>Clear filters</button></p>}
        <Banner />
      </main>
      <HomeFooter onFilter={show} />
      <Bag floating={false} />
    </div>
  );
}


