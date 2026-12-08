"use client";

import { useEffect, useMemo, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import {
  cardMatchesCommodity,
  commodityOptions,
  defaultCommodity,
  sourcedCommoditySelected,
} from "../../lib/commodities";
import {
  DESK_EMPTY,
  EMAIL_UNVERIFIED_COPY,
  resolveHomeCountry,
} from "../../lib/desk-hub";
import { costOffersForSelection } from "../../lib/intelligence/cost-offers";
import { selectionCoverage } from "../../lib/intelligence/coverage";
import { type CountryDesk } from "../../lib/intelligence/desk";
import { localCurrencyForCountry } from "../../lib/money";
import { resolveHs } from "../../lib/prices/catalog";
import { groupAfricanOrigins } from "../../lib/intelligence/origins";
import { collectPhysicalPlaces, placeKindLabel } from "../../lib/intelligence/places";
import { boardsFor } from "../../lib/opportunities/boards";
import { FIRST_SKU_HOME } from "../../lib/reports/sku";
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
  streamRoleHeading,
  streamSwitchLabel,
  wantFromStream,
  type TradeStream,
} from "../../lib/trade-streams";
import CostStack from "./CostStack";
import CoverageReport from "./CoverageReport";
import OurPrediction from "./OurPrediction";

const HOMES = africaCountries.map(([name]) => name);

export type DeskDeal = {
  id: number;
  reference: string;
  product: string;
  origin: string;
  destination: string;
  stage: string;
  quantity: number | null;
  unit: string;
  riskStatus: string;
};

export default function DeskHub(props: {
  stream: TradeStream | null;
  email: string;
  displayName: string;
  country: string;
  deals: DeskDeal[];
}) {
  const stream = props.stream;
  const knownHome = resolveHomeCountry(props.country);
  const [home, setHome] = useState(knownHome || "");
  const [product, setProduct] = useState(defaultCommodity(knownHome || FIRST_SKU_HOME));
  const [desk, setDesk] = useState<CountryDesk | null>(null);
  const [deskState, setDeskState] = useState("");

  useEffect(() => {
    const fromUrl = parseFromCountry(new URLSearchParams(window.location.search), HOMES);
    if (fromUrl) setHome(fromUrl);
  }, []);

  useEffect(() => {
    const next = new URL(window.location.href);
    if (home) next.searchParams.set("from", home);
    else next.searchParams.delete("from");
    next.searchParams.delete("home");
    if (product) next.searchParams.set("product", product);
    else next.searchParams.delete("product");
    window.history.replaceState(null, "", next);
  }, [home, product]);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash || !stream) return;
    document.getElementById(hash)?.scrollIntoView({ block: "start" });
  }, [home, desk, stream]);

  useEffect(() => {
    if (!home || !stream) {
      setDesk(null);
      setDeskState(home ? "" : "Pick a country to load sourced notes.");
      return;
    }
    const ac = new AbortController();
    const month = new Date().getUTCMonth() + 1;
    setDeskState(`Loading ${home}…`);
    fetch(`/api/intelligence?home=${encodeURIComponent(home)}&month=${month}&stance=all`, {
      signal: ac.signal,
    })
      .then((response) => response.json())
      .then((body: CountryDesk) => {
        setDesk(body);
        setDeskState("");
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setDeskState("Sourced notes are unavailable. Empty is still the desk.");
      });
    return () => ac.abort();
  }, [home, stream]);

  const options = useMemo(() => commodityOptions(home || FIRST_SKU_HOME), [home]);
  const shown = options.some((row) => row.value === product) ? product : defaultCommodity(home || FIRST_SKU_HOME);
  const sourced = options.filter((row) => row.group === "sourced");
  const rest = options.filter((row) => row.group === "all");
  const boards = home ? boardsFor(home) : [];
  const want = stream ? wantFromStream(stream) : null;
  const stanceCards = !stream
    ? []
    : stream === "import"
      ? desk?.buyAll || []
      : desk?.sell || [];
  const cards = shown ? stanceCards.filter((card) => cardMatchesCommodity(card, shown)) : stanceCards;
  const originGroups = stream === "import" && home ? groupAfricanOrigins(cards, home) : [];
  const avoidCards = (desk?.avoid || []).filter((card) => card.id !== "desk-complete");
  const deskComplete = (desk?.avoid || []).find((card) => card.id === "desk-complete");
  const markets = stream && want ? collectPhysicalPlaces(cards, want) : [];
  const currency = localCurrencyForCountry(home) || "local";
  const hs = resolveHs(shown);
  const costOffers = costOffersForSelection(cards, hs, home);
  const coverage = selectionCoverage({
    home: home || "this country",
    product: shown,
    originCount: originGroups.length || (stream === "supply" ? cards.length : 0),
    cards,
    offers: costOffers,
  });
  const empty = stream ? streamEmptyCopy(stream, home || "this country", shown) : null;
  const marketEmpty = stream ? streamEmptyMarketCopy(stream, home || "this country", shown) : null;

  function onHome(next: string) {
    setHome(next);
    const nextOptions = commodityOptions(next);
    if (!nextOptions.some((row) => row.value === product)) {
      setProduct(defaultCommodity(next));
    }
  }

  return (
    <div className="desk-hub">
      <p className="desk-banner" role="status">
        {EMAIL_UNVERIFIED_COPY}
      </p>

      <section className="desk-hero">
        <p>{stream ? (stream === "import" ? "SIGNED-IN IMPORTER DESK" : "SIGNED-IN SUPPLIER DESK") : "SIGNED-IN DESK"}</p>
        <h1>
          {stream
            ? streamHeading(stream, home || "your country")
            : `Choose a desk${props.displayName ? `, ${props.displayName}` : ""}`}
        </h1>
        <span>
          {stream
            ? streamHeroCopy(stream)
            : "Importer desk and supplier desk are separate streams. Pick one and stay in it. Empty stays empty. TradeSafe does not hold trade funds. Not escrow."}
        </span>
        <label>
          Country
          <select value={home} onChange={(e) => onHome(e.target.value)}>
            <option value="">Choose your country</option>
            {HOMES.map((name) => (
              <option value={name} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Commodity
          <select value={shown} onChange={(e) => setProduct(e.target.value)} disabled={!home}>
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
        {stream ? (
          <div className="intent-row">
            <a className="sell-cta" href={streamHref(stream, home, shown)}>
              Open the public {stream === "import" ? "importer" : "supplier"} stream
            </a>
            <a className="buy-cta" href={deskStreamHref(otherStream(stream), home, shown)}>
              {streamSwitchLabel(stream, home || "X")}
            </a>
          </div>
        ) : (
          <div className="intent-row">
            <a className="sell-cta" href={deskStreamHref("import", home, shown)}>
              {streamRoleHeading("import", home || "this country")}
            </a>
            <a className="buy-cta" href={deskStreamHref("supply", home, shown)}>
              {streamRoleHeading("supply", home || "this country")}
            </a>
          </div>
        )}
      </section>

      {deskState ? <p className="desk-state">{deskState}</p> : null}

      {stream === "import" ? (
        <section className="desk-section" id="origins">
          <p>AFRICAN ORIGINS</p>
          <h2>{streamOriginsKicker(stream, home || "this country", shown)}</h2>
          <span>{streamHonesty(stream)}</span>
          {originGroups.length ? (
            <ul className="origin-list">
              {originGroups.map((group) => (
                <li key={group.origin}>
                  <b>{group.origin}</b>
                  <small>{group.products.join(", ")}</small>
                </li>
              ))}
            </ul>
          ) : (
            <div className="report-empty">
              <b>{empty?.title || `No sourced African origins into ${home || "this country"}`}</b>
              <span>
                {empty?.body ||
                  `We do not have which African countries send this into ${home || "this country"}.`}
              </span>
            </div>
          )}
        </section>
      ) : null}

      {stream ? (
        <section className="desk-section" id="markets">
          <p>PHYSICAL MARKETS</p>
          <h2>{streamMarketsKicker(stream)}</h2>
          <span>Sourced places and public boards only. Time is the as-of on the source. Not live stalls.</span>
          {stream !== "import" && empty ? <p className="report-note">{streamHonesty(stream)}</p> : null}
          {markets.length ? (
            <ul className="place-list">
              {markets.map((market) => (
                <li key={`${market.name}-${market.place}-${market.product}-${market.when}`}>
                  {market.name} · {placeKindLabel(market.kind)} · {market.place}
                  <small className="time-line">{market.when}</small>
                </li>
              ))}
            </ul>
          ) : (
            <div className="report-empty">
              <b>{marketEmpty?.title || `No sourced here-places for ${home || "this country"}`}</b>
              <span>{marketEmpty?.body || DESK_EMPTY.markets}</span>
            </div>
          )}
          {stream !== "import" && cards.length === 0 && empty ? (
            <div className="report-empty">
              <b>{empty.title}</b>
              <span>{empty.body}</span>
            </div>
          ) : null}
          {boards.length ? (
            <div className="boards">
              {boards.map((board) => (
                <a href={board.url} target="_blank" rel="noreferrer" key={board.id}>
                  <b>{board.name}</b>
                  <span>
                    {board.whatYouFind} · {board.publisher}
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <div className="report-empty">
              <b>No public board listed</b>
              <span>{DESK_EMPTY.markets}</span>
            </div>
          )}
        </section>
      ) : null}

      {stream ? (
        <>
          <CoverageReport report={coverage} className="desk-section coverage-report" />
          <CostStack
            id="costs"
            className="desk-section worksheet"
            kicker="SCENARIO"
            heading={streamCostsKicker(stream)}
            offers={costOffers}
            currency={currency}
          />
        </>
      ) : null}

      {stream ? (
        <section className="desk-section" id="predictions">
          <p>OUR PREDICTION</p>
          <span>TimesFM is off. A series is shown only when one exists.</span>
          {home && shown ? (
            <OurPrediction
              country={home}
              product={shown}
              sourced={sourcedCommoditySelected(home, shown)}
              heading={streamPredictionHeading(stream)}
            />
          ) : (
            <div className="report-empty">
              <b>Pick a country and commodity</b>
              <span>{DESK_EMPTY.predictions}</span>
            </div>
          )}
        </section>
      ) : null}

      {stream ? (
        <section className="desk-section" id="intelligence">
          <p>INTELLIGENCE</p>
          <h2>Country desk, avoid cards, legal screens</h2>
          <p className="desk-lead">{streamHonesty(stream)}</p>
          {avoidCards.length ? (
            avoidCards.map((card) => (
              <article className="report-brief avoid" key={card.id}>
                <h3>{card.product}</h3>
                <p>{card.why}</p>
                <p className="watch">
                  <b>Watch:</b> {card.watch}
                </p>
              </article>
            ))
          ) : (
            <div className="report-empty">
              <b>No extra avoid notes for {home || "this country"}</b>
              <span>{DESK_EMPTY.intelligence}</span>
            </div>
          )}
          {deskComplete ? <p className="report-note">{deskComplete.why}</p> : null}
          <p className="report-note">We do not hold trade funds. Payment for goods stays at your bank. Not escrow.</p>
          <a className="desk-report-link" href={streamHref(stream, home, shown)}>
            Open legal screens on the {stream === "import" ? "importer" : "supplier"} stream
          </a>
        </section>
      ) : null}

      <section className="desk-section" id="session">
        <p>ALSO ON THIS SESSION</p>
        <h2>Real routes — empty if unused</h2>
        <div className="desk-also">
          <a href={`/opportunities${home ? `?home=${encodeURIComponent(home)}` : ""}`}>
            <b>Sourced notes</b>
            <span>Cited windows and public boards. Not a live buyer list.</span>
          </a>
          <a href="/marketplace">
            <b>Quotes and matching</b>
            <span>{DESK_EMPTY.quotes}</span>
          </a>
          <a href="/notifications">
            <b>Notifications</b>
            <span>Match requests and dispute updates. Empty until something happens.</span>
          </a>
          <a href="/account">
            <b>Account</b>
            <span>
              {props.email}. Email unverified. This is not a completed KYC check.
            </span>
          </a>
          <a href="/terms">
            <b>Trading terms</b>
            <span>A country report is not a counterparty.</span>
          </a>
        </div>
      </section>

      <section className="desk-section" id="deals">
        <p>DEAL ROOMS</p>
        <h2>Named counterparty files — not the stranger product</h2>
        {props.deals.length ? (
          <div className="dealboard desk-deals">
            {props.deals.map((deal) => (
              <a href={`/deal/${deal.id}`} className="dealcard" key={deal.id}>
                <div>
                  <i>{deal.reference}</i>
                  <b>{deal.stage.replaceAll("_", " ")}</b>
                </div>
                <h2>{deal.product}</h2>
                <p>
                  {deal.origin} → {deal.destination}
                </p>
                <span>
                  {deal.quantity || "—"} {deal.unit}
                </span>
                <small>Risk: {deal.riskStatus}</small>
              </a>
            ))}
          </div>
        ) : (
          <div className="report-empty">
            <b>No deal rooms yet</b>
            <span>{DESK_EMPTY.deals}</span>
          </div>
        )}
        <a className="desk-report-link" href="/deal/new">
          Open a deal room
        </a>
      </section>
    </div>
  );
}
