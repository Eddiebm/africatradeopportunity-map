"use client";

import { useState } from "react";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import { FIRST_SKU_HOME, hasSourcedFlows } from "../lib/reports/sku";

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const href = (want: "buy" | "sell") =>
    `/report?home=${encodeURIComponent(home)}&want=${want}`;

  return (
    <main className="simple-home">
      <SiteHeader />
      <section className="simple-hero">
        <h1>I want to buy. I want to sell.</h1>
        <p>Places, a sourced window, then your costs and profit. Not escrow, not a buyer.</p>
        <label>
          Country
          <select value={home} onChange={(e) => setHome(e.target.value)}>
            {africaCountries.map(([name]) => (
              <option value={name} key={name}>
                {name}
                {hasSourcedFlows(name) ? "" : " (legal screens only)"}
              </option>
            ))}
          </select>
        </label>
        <div className="intent-row">
          <a className="sell-cta" href={href("sell")}>
            I want to sell
          </a>
          <a className="buy-cta" href={href("buy")}>
            I want to buy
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
