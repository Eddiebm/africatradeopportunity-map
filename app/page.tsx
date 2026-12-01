"use client";

import { useMemo, useState } from "react";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import { commodityDisplayName, commodityOptions, defaultCommodity } from "../lib/commodities";
import { FIRST_SKU_HOME, hasSourcedFlows } from "../lib/reports/sku";

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [product, setProduct] = useState(defaultCommodity(FIRST_SKU_HOME));
  const options = useMemo(() => commodityOptions(home), [home]);
  const shown = options.some((row) => row.value === product) ? product : defaultCommodity(home);
  const display = commodityDisplayName(shown);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");
  const href = (want: "buy" | "sell") => {
    const params = new URLSearchParams({ home, want });
    if (shown) params.set("product", shown);
    return `/report?${params}`;
  };

  return (
    <main className="simple-home">
      <SiteHeader />
      <section className="simple-hero">
        <h1>
          I want to find suppliers for {display}. I am a supplier of {display}.
        </h1>
        <p>
          Every listed commodity is selectable. Sourced corridors only — empty if we have no official print.
          Not a live supplier list, not escrow.
        </p>
        <label>
          Country
          <select
            value={home}
            onChange={(e) => {
              const next = e.target.value;
              setHome(next);
              const nextOptions = commodityOptions(next);
              if (!nextOptions.some((row) => row.value === product)) {
                setProduct(defaultCommodity(next));
              }
            }}
          >
            {africaCountries.map(([name]) => (
              <option value={name} key={name}>
                {name}
                {hasSourcedFlows(name) ? "" : " (legal screens only)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Commodity
          <select value={shown} onChange={(e) => setProduct(e.target.value)}>
            {sourced.length ? (
              <optgroup label="Sourced on this country">
                {sourced.map((row) => (
                  <option value={row.value} key={`sourced-${row.value}`}>
                    {row.label}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <optgroup label="All commodities">
              {rest.map((row) => (
                <option value={row.value} key={`all-${row.value}`}>
                  {row.label}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <div className="intent-row">
          <a className="sell-cta" href={href("buy")}>
            I want to find suppliers for {display}
          </a>
          <a className="buy-cta" href={href("sell")}>
            I am a supplier of {display}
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
