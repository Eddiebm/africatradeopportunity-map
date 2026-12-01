"use client";

import { useEffect, useMemo, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { boardsFor } from "../../lib/opportunities/boards";
import {
  cardMatchesCommodity,
  commodityDisplayName,
  commodityOptions,
  resolveCommodityValue,
} from "../../lib/commodities";
import { type CountryDesk, type DeskCard } from "../../lib/intelligence/desk";
import { type ClaimStatus } from "../../lib/intelligence/types";
import {
  estimateWorksheetEconomics,
  moneyLabel,
  parseWorksheetField,
} from "../../lib/landed-cost";
import { FIRST_SKU_HOME } from "../../lib/reports/sku";
import ImportIntelligence from "./ImportIntelligence";
import SiteHeader from "./SiteHeader";

const HOMES = africaCountries.map(([name]) => name);

type Want = "buy" | "sell";

function parseWant(value: string | null): Want | null {
  if (value === "buy" || value === "sell") return value;
  return null;
}

function wantHeading(want: Want | null, product: string): string {
  const display = product ? commodityDisplayName(product) : "";
  if (!want) return "Find suppliers, or be one";
  switch (want) {
    case "buy":
      return display ? `I want to find suppliers for ${display}` : "I want to find suppliers";
    case "sell":
      return display ? `I am a supplier of ${display}` : "I am a supplier";
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

function wantHonesty(want: Want): string {
  switch (want) {
    case "buy":
      return "These are sourced origins, not named live suppliers on this site.";
    case "sell":
      return "These are recorded offtakes, not named live buyers on this site.";
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

function cardsFor(want: Want, buyCards: DeskCard[], sellCards: DeskCard[]): DeskCard[] {
  switch (want) {
    case "buy":
      return buyCards;
    case "sell":
      return sellCards;
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

function emptyCopy(want: Want, home: string, product: string): { title: string; body: string } {
  const display = product ? commodityDisplayName(product) : "";
  switch (want) {
    case "buy":
      return {
        title: display
          ? `No sourced suppliers of ${display} into ${home}`
          : `No sourced supplier origins for ${home}`,
        body: "We will not invent a supplier. Empty is the report.",
      };
    case "sell":
      return {
        title: display
          ? `No sourced offtake for ${display} from ${home}`
          : `No sourced offtake for ${home}`,
        body: "We will not invent a buyer. Empty is the report.",
      };
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

function statusLabel(status: ClaimStatus): string {
  switch (status) {
    case "quote":
      return "Quote";
    case "official_print":
      return "Official print";
    case "research_calendar":
      return "Research calendar";
    case "partner_share":
      return "Partner share";
    default: {
      const _never: never = status;
      return _never;
    }
  }
}

function uniquePlaces(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

function placeNames(card: DeskCard, home: string, want: Want): string[] {
  const named = card.countries.length
    ? card.countries
    : [card.origin, card.destination].filter((value): value is string => Boolean(value));
  switch (want) {
    case "buy":
      return uniquePlaces([...named, home]);
    case "sell":
      return uniquePlaces([home, ...named]);
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

function timeCopy(card: DeskCard, want: Want): string {
  if (card.months.length < 12) {
    switch (want) {
      case "buy":
        return `You can source here ${card.monthLabel}.`;
      case "sell":
        return `You can sell here ${card.monthLabel}.`;
      default: {
        const _never: never = want;
        return _never;
      }
    }
  }
  return "No sourced season. Recorded print is year-round, not a harvest calendar.";
}

function SourceDetails({ card }: { card: DeskCard }) {
  return (
    <details className="report-details">
      <summary>Details</summary>
      <p>{card.why}</p>
      <p className="watch">
        <b>Watch:</b> {card.watch}
      </p>
      <p className="report-meta">
        HS {card.hsCode} · {statusLabel(card.status)} · {card.monthLabel}
      </p>
      <p className="measured">
        <b>Measured:</b> {card.measured}
      </p>
      <ul className="sources">
        {card.sources.map((source) => (
          <li key={source.id}>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.name}
            </a>
            <span>
              {source.publisher} · as of {source.asOf}
              {source.coverage ? ` · ${source.coverage}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function CorridorBlock({
  card,
  home,
  want,
}: {
  card: DeskCard;
  home: string;
  want: Want;
}) {
  return (
    <article className={`report-brief ${card.stance}`}>
      <h3>{card.product}</h3>
      <ul className="place-list">
        {placeNames(card, home, want).map((place) => (
          <li key={place}>{place}</li>
        ))}
      </ul>
      <p className="time-line">{timeCopy(card, want)}</p>
      <SourceDetails card={card} />
    </article>
  );
}

function AvoidBlock({ card }: { card: DeskCard }) {
  return (
    <article className={`report-brief ${card.stance}`}>
      <h3>{card.product}</h3>
      <SourceDetails card={card} />
    </article>
  );
}

function EmptySection({ title, body }: { title: string; body: string }) {
  return (
    <div className="report-empty">
      <b>{title}</b>
      <span>{body}</span>
    </div>
  );
}

export default function CountryReport() {
  const month = new Date().getUTCMonth() + 1;
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [want, setWant] = useState<Want | null>(null);
  const [product, setProduct] = useState("");
  const [desk, setDesk] = useState<CountryDesk | null>(null);
  const [state, setState] = useState("Loading…");
  const [ready, setReady] = useState(false);
  const [buy, setBuy] = useState("");
  const [sell, setSell] = useState("");
  const [freight, setFreight] = useState("");
  const [border, setBorder] = useState("");
  const [loss, setLoss] = useState("");
  const [finance, setFinance] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantedHome = params.get("home");
    if (wantedHome && HOMES.includes(wantedHome)) setHome(wantedHome);
    setWant(parseWant(params.get("want")));
    const wantedProduct = params.get("product");
    if (wantedProduct) setProduct(wantedProduct);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const next = new URL(window.location.href);
    next.searchParams.set("home", home);
    if (want) next.searchParams.set("want", want);
    else next.searchParams.delete("want");
    if (product) next.searchParams.set("product", product);
    else next.searchParams.delete("product");
    window.history.replaceState(null, "", next);
  }, [ready, home, want, product]);

  useEffect(() => {
    if (!ready) return;
    const ac = new AbortController();
    setState(`Loading ${home}…`);
    const params = new URLSearchParams({ home, month: String(month), stance: "all" });
    fetch(`/api/intelligence?${params}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((d: CountryDesk) => {
        setDesk(d);
        setState("");
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setState("Unavailable. Try again.");
      });
    return () => ac.abort();
  }, [ready, home, month]);

  const buyCards = desk?.buy || [];
  const sellCards = desk?.sell || [];
  const avoidCards = (desk?.avoid || []).filter((card) => card.id !== "desk-complete");
  const deskComplete = (desk?.avoid || []).find((card) => card.id === "desk-complete");
  const boards = boardsFor(home);
  const options = commodityOptions(home);
  const selected = resolveCommodityValue(home, product);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");
  const stanceCards = want ? cardsFor(want, buyCards, sellCards) : [];
  const cards = product ? stanceCards.filter((card) => cardMatchesCommodity(card, product)) : stanceCards;
  const empty = want ? emptyCopy(want, home, product) : null;
  const worksheet = useMemo(
    () =>
      estimateWorksheetEconomics({
        buy: parseWorksheetField(buy),
        sell: parseWorksheetField(sell),
        freight: parseWorksheetField(freight),
        border: parseWorksheetField(border),
        loss: parseWorksheetField(loss),
        finance: parseWorksheetField(finance),
      }),
    [buy, sell, freight, border, loss, finance],
  );

  function pickWant(next: Want) {
    setWant(next);
  }

  return (
    <main className="report">
      <SiteHeader subtitle={wantHeading(want, product)} />

      <section className="report-hero">
        <h1>{wantHeading(want, product)}</h1>
        <form>
          <label>
            Country
            <select value={home} onChange={(e) => setHome(e.target.value)}>
              {HOMES.map((name) => (
                <option value={name} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Commodity
            <select value={selected} onChange={(e) => setProduct(e.target.value)}>
              <option value="">All sourced products</option>
              {selected && !options.some((row) => row.value === selected) ? (
                <option value={selected}>{selected}</option>
              ) : null}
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
          <div className="intent-tabs">
            <button type="button" className={want === "buy" ? "on" : ""} onClick={() => pickWant("buy")}>
              Find suppliers
            </button>
            <button type="button" className={want === "sell" ? "on" : ""} onClick={() => pickWant("sell")}>
              I am a supplier
            </button>
          </div>
        </form>
      </section>

      {state ? <p className="report-state">{state}</p> : null}

      {desk && want && empty ? (
        <section className="report-section" id={want}>
          <p className="report-note">{wantHonesty(want)}</p>
          {cards.length ? (
            cards.map((card) => <CorridorBlock card={card} home={home} want={want} key={card.id} />)
          ) : (
            <EmptySection title={empty.title} body={empty.body} />
          )}
        </section>
      ) : null}

      {desk && want && cards.length ? (
        <section className="report-section worksheet" id="numbers">
          <div className="report-kicker">
            <h2>Potential costs and profits</h2>
          </div>
          <p className="report-note">
            Numbers you type. Empty is unknown, not $0. Not a quote and not a TradeSafe price.
          </p>
          <div className="worksheet-grid">
            <label>
              Supplier cost ($)
              <input type="number" min={0} inputMode="decimal" value={buy} placeholder="Unknown" onChange={(e) => setBuy(e.target.value)} />
            </label>
            <label>
              Expected buyer revenue ($)
              <input type="number" min={0} inputMode="decimal" value={sell} placeholder="Unknown" onChange={(e) => setSell(e.target.value)} />
            </label>
            <label>
              Freight ($)
              <input type="number" min={0} inputMode="decimal" value={freight} placeholder="Unknown" onChange={(e) => setFreight(e.target.value)} />
            </label>
            <label>
              Duty, VAT, border ($)
              <input type="number" min={0} inputMode="decimal" value={border} placeholder="Unknown" onChange={(e) => setBorder(e.target.value)} />
            </label>
            <label>
              Loss / spoilage (%)
              <input type="number" min={0} inputMode="decimal" value={loss} placeholder="Unknown" onChange={(e) => setLoss(e.target.value)} />
            </label>
            <label>
              Finance / FX ($)
              <input type="number" min={0} inputMode="decimal" value={finance} placeholder="Unknown" onChange={(e) => setFinance(e.target.value)} />
            </label>
          </div>
          <div className={`worksheet-result${worksheet.decision === "HOLD" ? " hold" : ""}`}>
            <span>
              <small>POTENTIAL COST</small>
              <b>{moneyLabel(worksheet.landed)}</b>
            </span>
            <span>
              <small>POTENTIAL PROFIT</small>
              <b>{moneyLabel(worksheet.implied)}</b>
            </span>
            <p>
              {worksheet.excluded.length
                ? `HOLD until every line is filled. Missing: ${worksheet.excluded.join(", ")}.`
                : "Arithmetic on numbers you typed — not a quote."}
            </p>
          </div>
        </section>
      ) : null}

      {desk && want ? (
        <details className="report-more">
          <summary>More (watch, papers)</summary>
          {avoidCards.map((card) => (
            <AvoidBlock card={card} key={card.id} />
          ))}
          {deskComplete ? <p className="report-note">{deskComplete.why}</p> : null}
          <p className="report-note">
            We do not hold trade funds. Payment for goods stays at your bank. Not escrow.
          </p>
          {boards.length ? (
            <div className="boards">
              {boards.map((board) => (
                <a href={board.url} target="_blank" rel="noreferrer" key={board.id}>
                  <b>{board.name}</b>
                  <span>{board.whatYouFind}</span>
                </a>
              ))}
            </div>
          ) : null}
          <ImportIntelligence country={home} />
        </details>
      ) : null}

      <footer className="report-foot">
        <b>TradeSafe Africa</b>
        <span>We do not hold trade funds. Not a buyer. Not escrow.</span>
      </footer>
    </main>
  );
}
