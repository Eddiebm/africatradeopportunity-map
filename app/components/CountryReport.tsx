"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { boardsFor } from "../../lib/opportunities/boards";
import {
  cardMatchesCommodity,
  commodityOptions,
  resolveCommodityValue,
  sourcedCommoditySelected,
} from "../../lib/commodities";
import { costOffersForSelection } from "../../lib/intelligence/cost-offers";
import { selectionCoverage } from "../../lib/intelligence/coverage";
import { type CountryDesk, type DeskCard } from "../../lib/intelligence/desk";
import { localCurrencyForCountry } from "../../lib/money";
import { resolveHs } from "../../lib/prices/catalog";
import {
  africanOriginsOnCard,
  groupAfricanOrigins,
  type AfricanOriginGroup,
} from "../../lib/intelligence/origins";
import { collectPhysicalPlaces, placeKindLabel } from "../../lib/intelligence/places";
import { type ClaimStatus } from "../../lib/intelligence/types";
import { FIRST_SKU_HOME } from "../../lib/reports/sku";
import CostStack from "./CostStack";
import {
  deskStreamHref,
  otherStream,
  parseFromCountry,
  streamCostsKicker,
  streamEmptyCopy,
  streamEmptyMarketCopy,
  streamHeading,
  streamHeroCopy,
  streamHonesty,
  streamHref,
  streamMarketsKicker,
  streamOriginsKicker,
  streamPredictionHeading,
  streamSeasonLead,
  streamSwitchLabel,
  wantFromStream,
  type TradeStream,
} from "../../lib/trade-streams";
import CoverageReport from "./CoverageReport";
import ImportIntelligence from "./ImportIntelligence";
import OurPrediction from "./OurPrediction";
import SiteHeader from "./SiteHeader";

const HOMES = africaCountries.map(([name]) => name);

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

function offtakePlaces(card: DeskCard, home: string): string[] {
  const named = card.countries.length
    ? card.countries
    : [card.origin, card.destination].filter((value): value is string => Boolean(value));
  return uniquePlaces([home, ...named]);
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
  stream,
}: {
  card: DeskCard;
  home: string;
  stream: TradeStream;
}) {
  const origins = africanOriginsOnCard(card, home);
  let places: ReactNode = null;
  switch (stream) {
    case "import":
      places = origins.length ? <p className="origin-line">From {origins.join(" and ")}</p> : null;
      break;
    case "supply":
      places = (
        <ul className="place-list">
          {offtakePlaces(card, home).map((place) => (
            <li key={place}>{place}</li>
          ))}
        </ul>
      );
      break;
    default: {
      const _never: never = stream;
      return _never;
    }
  }
  return (
    <article className={`report-brief ${card.stance}`}>
      {places}
      <h3>{card.product}</h3>
      <p className="time-line">{streamSeasonLead(stream, card.monthLabel, card.months.length >= 12)}</p>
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

function StreamBody({
  stream,
  home,
  originGroups,
  cards,
  empty,
}: {
  stream: TradeStream;
  home: string;
  originGroups: AfricanOriginGroup[];
  cards: DeskCard[];
  empty: { title: string; body: string };
}) {
  switch (stream) {
    case "import":
      if (!originGroups.length) return <EmptySection title={empty.title} body={empty.body} />;
      return (
        <>
          <ul className="origin-list">
            {originGroups.map((group) => (
              <li key={group.origin}>
                <b>{group.origin}</b>
                <small>{group.products.join(", ")}</small>
              </li>
            ))}
          </ul>
          {cards.map((card) => (
            <CorridorBlock card={card} home={home} stream={stream} key={card.id} />
          ))}
        </>
      );
    case "supply":
      if (!cards.length) return <EmptySection title={empty.title} body={empty.body} />;
      return (
        <>
          {cards.map((card) => (
            <CorridorBlock card={card} home={home} stream={stream} key={card.id} />
          ))}
        </>
      );
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export default function CountryReport(props: { stream: TradeStream }) {
  const stream = props.stream;
  const want = wantFromStream(stream);
  const month = new Date().getUTCMonth() + 1;
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [product, setProduct] = useState("");
  const [desk, setDesk] = useState<CountryDesk | null>(null);
  const [state, setState] = useState("Loading…");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const from = parseFromCountry(params, HOMES);
    if (from) setHome(from);
    const wantedProduct = params.get("product");
    if (wantedProduct) setProduct(wantedProduct);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const next = new URL(window.location.href);
    next.searchParams.set("from", home);
    next.searchParams.delete("home");
    next.searchParams.delete("want");
    if (product) next.searchParams.set("product", product);
    else next.searchParams.delete("product");
    window.history.replaceState(null, "", next);
  }, [ready, home, product]);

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

  const buyCards = stream === "import" ? desk?.buyAll || [] : desk?.buy || [];
  const sellCards = desk?.sell || [];
  const avoidCards = (desk?.avoid || []).filter((card) => card.id !== "desk-complete");
  const deskComplete = (desk?.avoid || []).find((card) => card.id === "desk-complete");
  const boards = boardsFor(home);
  const options = commodityOptions(home);
  const selected = resolveCommodityValue(home, product);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");
  const stanceCards = want === "buy" ? buyCards : sellCards;
  const cards = product ? stanceCards.filter((card) => cardMatchesCommodity(card, product)) : stanceCards;
  const originGroups = stream === "import" ? groupAfricanOrigins(cards, home) : [];
  const empty = streamEmptyCopy(stream, home, product);
  const markets = collectPhysicalPlaces(cards, want);
  const marketEmpty = streamEmptyMarketCopy(stream, home, product);
  const heading = streamHeading(stream, home, product);
  const currency = localCurrencyForCountry(home) || "local";
  const hs = resolveHs(product);
  const costOffers = useMemo(() => costOffersForSelection(cards, hs, home), [cards, hs, home]);
  const coverage = selectionCoverage({
    home,
    product,
    originCount: stream === "import" ? originGroups.length : cards.length,
    cards,
    offers: costOffers,
  });

  return (
    <main className="report">
      <SiteHeader subtitle={heading} />

      <section className="report-hero">
        <h1>{heading}</h1>
        <p className="report-note">{streamHeroCopy(stream)}</p>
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
        </form>
        <a className="stream-switch" href={streamHref(otherStream(stream), home, product)}>
          {streamSwitchLabel(stream, home)}
        </a>
      </section>

      {state ? <p className="report-state">{state}</p> : null}

      {desk ? (
        <section className="report-section" id={stream}>
          <div className="report-kicker">
            <h2>{streamOriginsKicker(stream, home, product)}</h2>
          </div>
          <p className="report-note">{streamHonesty(stream)}</p>
          <StreamBody
            stream={stream}
            home={home}
            originGroups={originGroups}
            cards={cards}
            empty={empty}
          />
          <div className="report-kicker" id="markets">
            <h2>{streamMarketsKicker(stream)}</h2>
          </div>
          <p className="report-note">
            Sourced markets, yards and border posts from official print — not a live trading floor. Not escrow.
          </p>
          {markets.length ? (
            <ul className="when-list">
              {markets.map((market) => (
                <li key={`${market.name}-${market.place}-${market.product}-${market.when}`}>
                  <b>{market.name}</b>
                  <span>
                    {placeKindLabel(market.kind)} · {market.place}
                  </span>
                  <small>{market.when}</small>
                </li>
              ))}
            </ul>
          ) : (
            <EmptySection title={marketEmpty.title} body="We will not invent a market." />
          )}
        </section>
      ) : null}

      {desk && product ? (
        <OurPrediction
          country={home}
          product={product}
          sourced={sourcedCommoditySelected(home, product)}
          heading={streamPredictionHeading(stream)}
        />
      ) : null}

      {desk ? (
        <>
          <CoverageReport report={coverage} />
          <CostStack
            id="numbers"
            className="report-section worksheet"
            kicker={streamCostsKicker(stream)}
            heading="Scenario calculator — not a quote"
            offers={costOffers}
            currency={currency}
          />
        </>
      ) : null}

      {desk ? (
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
          {stream === "import" ? <ImportIntelligence country={home} /> : null}
        </details>
      ) : null}

      <footer className="report-foot">
        <b>TradeSafe Africa</b>
        <span>We do not hold trade funds. Not a buyer. Not escrow.</span>
        <a className="desk-report-link" href={deskStreamHref(stream, home, product)}>
          Open the signed-in {stream === "import" ? "importer" : "supplier"} desk
        </a>
      </footer>
    </main>
  );
}
