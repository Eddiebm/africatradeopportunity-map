"use client";

import { useEffect, useMemo, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { boardsFor } from "../../lib/opportunities/boards";
import type { CountryDesk, DeskCard } from "../../lib/intelligence/desk";
import { knowledgeLabel, MONTH_NAMES, type ClaimStatus } from "../../lib/intelligence/types";
import {
  estimateWorksheetEconomics,
  moneyLabel,
  parseWorksheetField,
} from "../../lib/landed-cost";
import {
  CHECKOUT_STATUS,
  FIRST_SKU_HOME,
  FIRST_SKU_PRICE_USD,
  hasSourcedFlows,
} from "../../lib/reports/sku";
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

function BriefBlock({ card, home }: { card: DeskCard; home: string }) {
  return (
    <article className={`report-brief ${card.stance}`}>
      <h3>{card.headline}</h3>
      <p>{card.why}</p>
      <details className="report-details">
        <summary>Details</summary>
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
      <a
        className="quiet-link"
        href={`/deal/new?product=${encodeURIComponent(card.product)}&hs=${card.hsCode}&origin=${encodeURIComponent(card.origin || card.countries[0] || home)}&destination=${encodeURIComponent(card.destination || home)}`}
      >
        Already have a named counterparty? File a deal room (not escrow)
      </a>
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
  const nowMonth = new Date().getUTCMonth() + 1;
  const [home, setHome] = useState(FIRST_SKU_HOME);
  const [month, setMonth] = useState(nowMonth);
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
  const filled = useMemo(() => {
    const n = buyCards.length + sellCards.length + avoidCards.length;
    return n;
  }, [buyCards.length, sellCards.length, avoidCards.length]);

  return (
    <main className="report">
      <SiteHeader subtitle={`${home} country report`} />

      <section className="report-hero">
        <div>
          <h1>{home}</h1>
          <p className="report-question">What can I sell, and what should I watch?</p>
          <span>
            Cited import and export screens. Empty harvest stays empty. Profit is numbers you type, not a promised margin.
          </span>
        </div>
        <form>
          <label>
            Country
            <select value={home} onChange={(e) => setHome(e.target.value)}>
              {HOMES.map((name) => (
                <option value={name} key={name}>
                  {name}
                  {hasSourcedFlows(name) ? " · sourced corridors" : " · legal + Comtrade"}
                </option>
              ))}
            </select>
          </label>
          <label>
            This month
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTH_NAMES.map((name, i) => (
                <option value={i + 1} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <details className="report-details">
            <summary>Desk counts</summary>
            <p className="report-note">
              Calendar month is used only where a source named months. It is not a harvest calendar we invented.
            </p>
            <aside>
              <b>{filled}</b>
              <small>cited screens</small>
              <b>{seasonal.length}</b>
              <small>month windows</small>
              <b>{sourced ? "Yes" : "No"}</b>
              <small>sourced buy/sell</small>
            </aside>
          </details>
        </form>
      </section>

      <p className="report-honest">{CHECKOUT_STATUS} Planned digital price for {FIRST_SKU_HOME}: ${FIRST_SKU_PRICE_USD}. We do not hold trade funds. Not a buyer. Not escrow.</p>

      {state ? <p className="report-state">{state}</p> : null}

      {desk ? (
        <>
          {sourced ? null : (
            <div className="report-empty">
              <b>Insufficient official print for a perishable corridor on {home}.</b>
              <span>
                Buy and sell cards appear only when OECD/SWAC, IFPRI or an official HS print names the flow.
                You still get legal screens, documents, and a Comtrade lookup. That emptiness is the report, not a missing file.
              </span>
            </div>
          )}

          <section className="report-section" id="sell">
            <div className="report-kicker">
              <p>What can I sell?</p>
              <h2>Send from {home}</h2>
            </div>
            {sellCards.length ? (
              sellCards.map((card) => <BriefBlock card={card} home={home} key={card.id} />)
            ) : (
              <EmptySection
                title="No sourced export corridor"
                body="Insufficient official print for a sell card on this home. Do not invent an offtaker."
              />
            )}
          </section>

          <section className="report-section" id="bring-in">
            <div className="report-kicker">
              <p>What can I bring in?</p>
              <h2>Import into {home}</h2>
            </div>
            {buyCards.length ? (
              buyCards.map((card) => <BriefBlock card={card} home={home} key={card.id} />)
            ) : (
              <EmptySection
                title="No sourced import corridor"
                body="Insufficient official print for a buy card on this home. Do not invent a supplier or a month."
              />
            )}
          </section>

          <section className="report-section" id="watch">
            <div className="report-kicker">
              <p>What should I watch?</p>
              <h2>Windows and documented problems</h2>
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
                body="This home has no sourced harvest calendar. Do not sell “import in March.” Comtrade monthly, when a reporter published it, is reported trade volume — not a farm calendar. Missing months do not prove zero demand."
              />
            )}
            {avoidCards.length ? (
              avoidCards.map((card) => <BriefBlock card={card} home={home} key={card.id} />)
            ) : (
              <EmptySection
                title="No extra no-go beyond the legal screens"
                body="AfCFTA origin still requires papers on every home. That screen is in Before you send money."
              />
            )}
          </section>

          <section className="report-section worksheet" id="numbers">
            <div className="report-kicker">
              <p>What numbers did I type?</p>
              <h2>Your landed-cost worksheet — not a TradeSafe margin</h2>
            </div>
            <p className="report-note">
              Fields start empty. Unknown stays unknown — not $0. We will not fill them with Comtrade unit values, lane screens, or an 18% guess.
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
                <small>YOUR LANDED COST</small>
                <b>{moneyLabel(worksheet.landed)}</b>
              </span>
              <span>
                <small>YOUR IMPLIED RESULT</small>
                <b>{moneyLabel(worksheet.implied)}</b>
              </span>
              <p>
                {worksheet.excluded.length
                  ? `HOLD. Excluded (not $0): ${worksheet.excluded.join(", ")}. Knowledge: ${knowledgeLabel(worksheet.knowledge)}. Fill every line before a result is shown.`
                  : "This is arithmetic on numbers you typed. It is not achievable profit, not a quote, and not a reason to send money."}
              </p>
            </div>
          </section>

          <section className="report-section newbie" id="before-money">
            <div className="report-kicker">
              <p>Before I send money</p>
              <h2>What to know on this home</h2>
            </div>
            {deskComplete ? (
              <article className="report-brief avoid">
                <h3>{deskComplete.headline}</h3>
                <p>{deskComplete.why}</p>
                <details className="report-details">
                  <summary>Details</summary>
                  <p className="measured">
                    <b>Measured:</b> {deskComplete.measured}
                  </p>
                </details>
              </article>
            ) : null}
            <ul className="newbie-list">
              <li>TradeSafe is not escrow, not a bank, not a licensed broker, and not KYC. Payment for goods stays at your bank.</li>
              <li>A WhatsApp price is not a quote. A listing is not a certificate of origin.</li>
              <li>Do not send cash advances to unverified agents. This site does not introduce live counterparties to strangers today.</li>
              <li>Usual papers: commercial invoice, packing list, waybill, customs declaration, proof of origin, insurance, SPS or product permit.</li>
              <li>Creating an account does not send a verification email yet. Do not wait for one.</li>
              <li>Comtrade undercounts informal food trade. OECD/SWAC says so where cited. Missing official tonnes are not proof the corridor is empty.</li>
            </ul>
            {boards.length ? (
              <details className="report-details">
                <summary>Public boards (Comtrade, MacMap, and others this app does not scrape)</summary>
                <div className="boards">
                  <p>Public boards this app does not scrape</p>
                  {boards.map((board) => (
                    <a href={board.url} target="_blank" rel="noreferrer" key={board.id}>
                      <b>{board.name}</b>
                      <span>
                        {board.publisher} · {board.whatYouFind}
                      </span>
                    </a>
                  ))}
                </div>
              </details>
            ) : null}
          </section>

          <section className="report-section" id="records">
            <details className="report-details intel-fold">
              <summary>Look up official import records (HS codes and Comtrade)</summary>
              <ImportIntelligence country={home} />
            </details>
          </section>
        </>
      ) : null}

      <footer className="report-foot">
        <b>TradeSafe Africa</b>
        <span>
          Research report. Not legal, tax or investment advice. Not a verified counterparty. Not custody of funds.
        </span>
      </footer>
    </main>
  );
}
