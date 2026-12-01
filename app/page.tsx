"use client";

import { useState } from "react";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import { FIRST_SKU_HOME, hasSourcedFlows } from "../lib/reports/sku";

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const reportHref = `/report?home=${encodeURIComponent(home)}`;

  return (
    <main className="simple-home">
      <SiteHeader />
      <section className="simple-hero">
        <h1>One country. What you can sell, and what to watch.</h1>
        <p>
          Sourced corridors only. If we do not have an official print, the page stays empty.
          This is a research report, not escrow and not a buyer.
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
        <a className="sell-cta" href={reportHref}>
          Open {home} report
        </a>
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
