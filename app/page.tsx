"use client";

import { useMemo, useState } from "react";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import { sourcedProducts } from "../lib/intelligence/desk";
import { FIRST_SKU_HOME, hasSourcedFlows } from "../lib/reports/sku";

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const products = useMemo(() => sourcedProducts(home), [home]);
  const [product, setProduct] = useState(products[0] || "");
  const shown = products.includes(product) ? product : products[0] || "";
  const href = (want: "buy" | "sell") => {
    const params = new URLSearchParams({ home, want });
    if (shown) params.set("product", shown);
    return `/report?${params}`;
  };

  function pickHome(next: string) {
    setHome(next);
    const nextProducts = sourcedProducts(next);
    if (!nextProducts.includes(product)) setProduct(nextProducts[0] || "");
  }

  return (
    <main className="simple-home">
      <SiteHeader />
      <section className="simple-hero">
        <h1>
          {shown
            ? `I want to find suppliers for ${shown}. I am a supplier of ${shown}.`
            : "I want to find suppliers. I am a supplier."}
        </h1>
        <p>
          Pick a country and a sourced product. Not a live supplier list, not escrow.
        </p>
        <label>
          Country
          <select value={home} onChange={(e) => pickHome(e.target.value)}>
            {africaCountries.map(([name]) => (
              <option value={name} key={name}>
                {name}
                {hasSourcedFlows(name) ? "" : " (legal screens only)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Product
          <select
            value={shown}
            onChange={(e) => setProduct(e.target.value)}
            disabled={!products.length}
          >
            {products.length ? (
              products.map((name) => (
                <option value={name} key={name}>
                  {name}
                </option>
              ))
            ) : (
              <option value="">No sourced product</option>
            )}
          </select>
        </label>
        <div className="intent-row">
          <a className="sell-cta" href={href("buy")}>
            {shown ? `I want to find suppliers for ${shown}` : "I want to find suppliers"}
          </a>
          <a className="buy-cta" href={href("sell")}>
            {shown ? `I am a supplier of ${shown}` : "I am a supplier"}
          </a>
        </div>
      </section>
      <footer>
        <b>TradeSafe Africa</b>
        <span>
          We do not hold trade funds. Payment for goods stays at your bank.{" "}
          <a href="/terms">Terms</a>
        </span>
      </footer>
    </main>
  );
}
