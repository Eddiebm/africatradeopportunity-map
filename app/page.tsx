"use client";

import { useMemo, useState } from "react";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import { commodityDisplayName, commodityOptions, defaultCommodity } from "../lib/commodities";
import { DESK_ACCESS_COPY, FIRST_SKU_HOME, hasSourcedFlows } from "../lib/reports/sku";
import { streamHref, streamLead, streamRoleHeading } from "../lib/trade-streams";

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [product, setProduct] = useState(defaultCommodity(FIRST_SKU_HOME));
  const options = useMemo(() => commodityOptions(home), [home]);
  const shown = options.some((row) => row.value === product) ? product : defaultCommodity(home);
  const display = commodityDisplayName(shown);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");

  return (
    <main className="simple-home">
      <SiteHeader />
      <section className="simple-hero">
        <h1>{streamLead(home)}.</h1>
        <p>
          Pick {home} and an optional commodity. The importer stream lists which African countries
          send {display} into {home} when we have a sourced print. Empty if we do not. The
          supplier stream stays separate. Where we have a reported series, the importer stream
          includes our in-house outlook. Not a live price, not a guaranteed profit, not named live
          counterparties, and not escrow.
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
          <a className="sell-cta" href={streamHref("import", home, shown)}>
            {streamRoleHeading("import", home)}
          </a>
          <a className="buy-cta" href={streamHref("supply", home, shown)}>
            {streamRoleHeading("supply", home)}
          </a>
        </div>
      </section>
      <footer>
        <b>TradeSafe Africa</b>
        <span>
          We do not hold trade funds. Payment for goods stays at your bank. {DESK_ACCESS_COPY}{" "}
          <a href="/terms">Terms</a>
        </span>
      </footer>
    </main>
  );
}
