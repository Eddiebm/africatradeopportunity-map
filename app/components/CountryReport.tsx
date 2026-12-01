"use client";

import { useEffect, useMemo, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { boardsFor } from "../../lib/opportunities/boards";
import type { CountryDesk, DeskCard } from "../../lib/intelligence/desk";
import { type ClaimStatus } from "../../lib/intelligence/types";
import {
  estimateWorksheetEconomics,
  moneyLabel,
  parseWorksheetField,
} from "../../lib/landed-cost";
import { FIRST_SKU_HOME, hasSourcedFlows } from "../../lib/reports/sku";
import ImportIntelligence from "./ImportIntelligence";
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

function whenCopy(card: DeskCard): string {
  if (card.months.length === 12) {
    if (card.status === "official_print") {
      return `Recorded annual print (${card.monthLabel}). Not a harvest calendar.`;
    }
    return `${card.monthLabel}. No official harvest calendar on this corridor.`;
  }
  return `Sourced window: ${card.monthLabel}.`;
}

function BriefBlock({ card }: { card: DeskCard }) {
  return (
    <article className={`report-brief ${card.stance}`}>
      <h3>{card.headline}</h3>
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
        <p className="when-line">
          <b>When:</b> {whenCopy(card)}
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
  const [desk, setDesk] = useState<CountryDesk | null>(null);
  const [state, setState] = useState("Loading country report…");
  const [ready, setReady] = useState(false);
  const [buy, setBuy] = useState("");
  const [sell, setSell] = useState("");
  const [freight, setFreight] = useState("");
  const [border, setBorder] = useState("");
  const [loss, setLoss] = useState("");
  const [finance, setFinance] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("home");
    if (wanted && HOMES.includes(wanted)) setHome(wanted);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const ac = new AbortController();
    setState(`Loading ${home} report…`);
    const params = new URLSearchParams({ home, month: String(month), stance: "all" });
    fetch(`/api/intelligence?${params}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((d: CountryDesk) => {
        setDesk(d);
        setState("");
        const next = new URL(window.location.href);
        next.searchParams.set("home", d.home);
        window.history.replaceState(null, "", next);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setState("Report unavailable. Try again.");
      });
    return () => ac.abort();
  }, [ready, home, month]);

  const buyCards = desk?.buy || [];
  const sellCards = desk?.sell || [];
  const avoidCards = (desk?.avoid || []).filter((card) => card.id !== "desk-complete");
  const deskComplete = (desk?.avoid || []).find((card) => card.id === "desk-complete");
  const sourced = hasSourcedFlows(home);
  const seasonal = [...buyCards, ...sellCards].filter((card) => card.months.length < 12);
  const boards = boardsFor(home);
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
  return (
    <main className="report">
      <SiteHeader subtitle={`${home} country report`} />

      <section className="report-hero">
        <div>
          <h1>{home}</h1>
        </div>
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
        </form>
      </section>

      {state ? <p className="report-state">{state}</p> : null}

      {desk ? (
        <>
          {sourced ? null : (
            <div className="report-empty">
              <b>Insufficient official print for a perishable corridor on {home}.</b>
              <span>No official corridor print. Legal screens and Comtrade stay under More.</span>
            </div>
          )}

          <section className="report-section" id="sell">
            <div className="report-kicker">
              <h2>What can I sell?</h2>
            </div>
            {sellCards.length ? (
              sellCards.map((card) => <BriefBlock card={card} key={card.id} />)
            ) : (
              <EmptySection
                title="No sourced export corridor"
                body="Insufficient official print for a sell card on this home. Do not invent an offtaker."
              />
            )}
          </section>

          <section className="report-section" id="bring-in">
            <div className="report-kicker">
              <h2>What can I bring in?</h2>
            </div>
            {buyCards.length ? (
              buyCards.map((card) => <BriefBlock card={card} key={card.id} />)
            ) : (
              <EmptySection
                title="No sourced import corridor"
                body="Insufficient official print for a buy card on this home. Do not invent a supplier or a month."
              />
            )}
          </section>

          <section className="report-section" id="watch">
            <div className="report-kicker">
              <h2>What should I watch?</h2>
            </div>
            {seasonal.length ? (
              <ul className="when-list">
                {seasonal.map((card) => (
                  <li key={card.id}>
                    <b>
                      {card.product} · {card.stance}
                    </b>
                    <span>{whenCopy(card)}</span>
                    <details className="report-details">
                      <summary>Details</summary>
                      <small>
                        {card.sources.map((s) => s.name).join("; ")}
                      </small>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptySection
                title="No official seasonal print"
                body="No sourced harvest calendar. Missing months are not proof of zero demand."
              />
            )}
            {avoidCards.length ? (
              avoidCards.map((card) => <BriefBlock card={card} key={card.id} />)
            ) : (
              <EmptySection
                title="No extra no-go beyond the legal screens"
                body="AfCFTA origin still requires papers on every home. See More."
              />
            )}
          </section>

          <section className="report-section worksheet" id="numbers">
            <div className="report-kicker">
              <h2>Your numbers</h2>
            </div>
            <p className="report-note">Empty is unknown, not $0.</p>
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
                <small>YOUR LANDED COST</small>
                <b>{moneyLabel(worksheet.landed)}</b>
              </span>
              <span>
                <small>YOUR IMPLIED RESULT</small>
                <b>{moneyLabel(worksheet.implied)}</b>
              </span>
              <p>
                {worksheet.excluded.length
                  ? `HOLD until every line is filled. Missing: ${worksheet.excluded.join(", ")}.`
                  : "Arithmetic on numbers you typed — not a quote."}
              </p>
            </div>
          </section>

          <details className="report-more">
            <summary>More (papers, Comtrade, legal)</summary>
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
        </>
      ) : null}

      <footer className="report-foot">
        <b>TradeSafe Africa</b>
        <span>
          We do not hold trade funds. Not a buyer. Not escrow.
        </span>
      </footer>
    </main>
  );
}
