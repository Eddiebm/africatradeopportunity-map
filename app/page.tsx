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
        <h1>I want to find suppliers. I am a supplier.</h1>
        <p>
          Sourced origins and offtakes for one country. Not a live supplier list, not escrow.
        </p>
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
          <a className="sell-cta" href={href("buy")}>
            I want to find suppliers
          </a>
          <a className="buy-cta" href={href("sell")}>
            I am a supplier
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
