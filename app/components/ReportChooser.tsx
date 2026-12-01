"use client";

import { useEffect, useMemo, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { commodityDisplayName, commodityOptions, defaultCommodity } from "../../lib/commodities";
import { FIRST_SKU_HOME } from "../../lib/reports/sku";
import {
  parseFromCountry,
  parseWant,
  streamFromWant,
  streamHref,
  streamLead,
  streamRoleHeading,
} from "../../lib/trade-streams";
import SiteHeader from "./SiteHeader";

const HOMES = africaCountries.map(([name]) => name);

export default function ReportChooser() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [product, setProduct] = useState(defaultCommodity(FIRST_SKU_HOME));
  const [redirecting, setRedirecting] = useState(false);
  const options = useMemo(() => commodityOptions(home), [home]);
  const shown = options.some((row) => row.value === product) ? product : defaultCommodity(home);
  const display = commodityDisplayName(shown);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const from = parseFromCountry(params, HOMES);
    const nextHome = from || FIRST_SKU_HOME;
    setHome(nextHome);
    const wantedProduct = params.get("product");
    if (wantedProduct) setProduct(wantedProduct);
    const want = parseWant(params.get("want"));
    if (!want) return;
    setRedirecting(true);
    window.location.replace(streamHref(streamFromWant(want), nextHome, wantedProduct || undefined));
  }, []);

  if (redirecting) {
    return (
      <main className="simple-home">
        <SiteHeader subtitle="Opening a stream" />
        <section className="simple-hero">
          <h1>Opening a separate stream</h1>
          <p>Legacy report tabs are no longer the product. Redirecting to importer or supplier.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="simple-home">
      <SiteHeader subtitle="Choose a stream" />
      <section className="simple-hero">
        <h1>{streamLead(home)}.</h1>
        <p>
          Two separate streams — not one report with two tabs. {display} stays selected on the
          stream you enter. The importer stream lists African origins into {home}. Empty stays
          empty. Not escrow.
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
            {HOMES.map((name) => (
              <option value={name} key={name}>
                {name}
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
    </main>
  );
}
