"use client";

import { useMemo, useState } from "react";
import { africaCountryPaths } from "./africa-map-data";
import SiteHeader from "./components/SiteHeader";
import { africaCountries } from "../lib/africa-countries";
import {
  FIRST_SKU_HOME,
  FIRST_SKU_PRICE_USD,
  POSITIONING,
  hasSourcedFlows,
} from "../lib/reports/sku";

function homeFromCode(code: string): string {
  return africaCountries.find(([, iso]) => iso === code)?.[0] || FIRST_SKU_HOME;
}

function codeFromHome(home: string): string {
  return africaCountries.find(([name]) => name === home)?.[1] || "GH";
}

const ISLAND_PINS: Array<{ name: string; iso: string; x: number; y: number }> = [
  { name: "Cabo Verde", iso: "CV", x: 8, y: 30 },
  { name: "Comoros", iso: "KM", x: 84, y: 67 },
  { name: "Mauritius", iso: "MU", x: 94, y: 73 },
  { name: "São Tomé & Príncipe", iso: "ST", x: 39, y: 54 },
  { name: "Seychelles", iso: "SC", x: 91, y: 59 },
];

export default function Home() {
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [q, setQ] = useState("");
  const code = codeFromHome(home);
  const visible = useMemo(
    () =>
      africaCountries.filter(([name]) => name.toLowerCase().includes(q.toLowerCase())),
    [q],
  );
  const reportHref = `/report?home=${encodeURIComponent(home)}`;
  const sourced = hasSourcedFlows(home);

  return (
    <main className="sell-home">
      <SiteHeader ctaHref={reportHref} ctaLabel={`Get ${home} report`} />

      <section className="sell-hero">
        <p>COUNTRY REPORTS FOR AFRICAN TRADERS</p>
        <h1>Cited import and export screens for one country — before you send money.</h1>
        <aside>
          <span>{POSITIONING}</span>
          <p className="honesty">
            Research reports, not escrow, not KYC, not live counterparties. Payment for goods stays at your bank.
          </p>
          <a className="sell-cta" href={reportHref}>
            Get the {home} report
          </a>
          <small>
            Checkout is not live. Opening the report is the product. Planned PDF price for {FIRST_SKU_HOME}: ${FIRST_SKU_PRICE_USD}.
          </small>
        </aside>
      </section>

      <section className="sell-sections">
        <div>
          <p>WHAT YOU GET</p>
          <h2>Six sections. Empty stays empty.</h2>
        </div>
        <ol>
          <li>
            <b>Import</b>
            <span>Sourced buy corridors only. No invented suppliers.</span>
          </li>
          <li>
            <b>Export</b>
            <span>Sourced sell corridors only. No invented offtakers.</span>
          </li>
          <li>
            <b>When</b>
            <span>Named publication windows, or “no official seasonal print.” Comtrade monthly is reported trade, not harvest.</span>
          </li>
          <li>
            <b>Profit</b>
            <span>A blank landed-cost worksheet you fill. Never a promised margin.</span>
          </li>
          <li>
            <b>Pitfalls</b>
            <span>Tariffs, AES levy, origin papers, perishability, licensed crops — where the desk already cites them.</span>
          </li>
          <li>
            <b>Newbie</b>
            <span>Documents, deal-killers, and that TradeSafe does not hold funds.</span>
          </li>
        </ol>
      </section>

      <section className="desk sell-picker">
        <nav>
          <label>
            ⌕ <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a country…" />
          </label>
          <small>
            COUNTRIES <b>{visible.length}</b>
          </small>
          <div className="list">
            {visible.map(([name, iso]) => (
              <button
                className={iso === code ? "pick" : ""}
                onClick={() => setHome(name)}
                key={iso}
                type="button"
              >
                <i>{iso}</i>
                <span>{name}</span>
                <b>{hasSourcedFlows(name) ? "Sourced" : "Legal"}</b>
              </button>
            ))}
          </div>
        </nav>
        <div className="map">
          <div className="scale">NATURAL EARTH · COUNTRY BOUNDARIES</div>
          <svg className="africa" viewBox="0 0 100 100" role="img" aria-label="Map of Africa">
            {africaCountryPaths.map((country) => (
              <path
                key={country.code}
                d={country.path}
                className={`country ${country.code === code ? "selected" : ""}`}
                onClick={() => setHome(homeFromCode(country.code))}
              >
                <title>{country.name}</title>
              </path>
            ))}
          </svg>
          {ISLAND_PINS.map((pin) => (
            <button
              aria-label={pin.name}
              title={pin.name}
              onClick={() => setHome(pin.name)}
              className={`pin island ${pin.iso === code ? "sel" : ""}`}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              key={pin.iso}
              type="button"
            >
              <span>{pin.iso}</span>
            </button>
          ))}
          <p>Select a country, then open its report. We do not invent harvest months for the rest of the map.</p>
        </div>
        <article className="brief">
          <div className="ct">
            <i>{code}</i>
            <span>
              <small>COUNTRY REPORT</small>
              <h2>{home}</h2>
            </span>
          </div>
          <p className="picker-status">
            {sourced
              ? "This home has sourced buy or sell corridors from OECD/SWAC, IFPRI, or an official HS print."
              : "Legal screens and Comtrade lookup only. No sourced perishable corridor. Empty harvest is the report."}
          </p>
          <a className="sell-cta" href={reportHref}>
            Open {home} report
          </a>
        </article>
      </section>

      <footer>
        <b>TradeSafe Africa</b>
        <span>
          Research reports. Not a verified buyer, not escrow, not a shipment. Deal rooms exist for signed-in traders with a named counterparty — they are not the product a stranger buys.
        </span>
      </footer>
    </main>
  );
}
