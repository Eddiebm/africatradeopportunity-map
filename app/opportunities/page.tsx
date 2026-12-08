"use client";
import { useEffect, useState, type FormEvent } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { MONTH_NAMES, knowledgeLabel } from "../../lib/intelligence/types";
import { isCurrentOpportunityPack, type OpportunityPack, type ParsedOrder } from "../../lib/opportunities/types";
import SiteHeader from "../components/SiteHeader";

const HOMES: string[] = africaCountries.map(([name]) => name);

function roleLabel(role: string): string {
  switch (role) {
    case "wanted":
      return "Wanted";
    case "for_sale":
      return "For sale";
    case "freight_available":
      return "Freight";
    default:
      return role.replaceAll("_", " ");
  }
}

export default function Opportunities() {
  const nowMonth = new Date().getUTCMonth() + 1;
  const [home, setHome] = useState("Ghana");
  const [month, setMonth] = useState(nowMonth);
  const [pack, setPack] = useState<OpportunityPack | null>(null);
  const [state, setState] = useState("Loading country opportunities…");
  const [signedIn, setSignedIn] = useState(false);
  const [paste, setPaste] = useState("");
  const [parsed, setParsed] = useState<ParsedOrder | null>(null);
  const [pasteState, setPasteState] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("home");
    if (wanted && HOMES.includes(wanted)) setHome(wanted);
    fetch("/api/auth/me")
      .then((response) => setSignedIn(response.ok))
      .catch(() => setSignedIn(false));
  }, []);

  useEffect(() => {
    setState("Loading country opportunities…");
    fetch(`/api/opportunities?home=${encodeURIComponent(home)}&month=${month}`)
      .then((response) => response.json())
      .then((body: OpportunityPack) => {
        if (!isCurrentOpportunityPack(body)) {
          setPack(null);
          setState("Opportunity snapshot is a different version than this page. Refresh or open the country report.");
          return;
        }
        setPack(body);
        setState("");
      })
      .catch(() => setState("Opportunity desk is temporarily unavailable."));
  }, [home, month]);

  async function readPaste(event: FormEvent) {
    event.preventDefault();
    setPasteState("Reading…");
    const response = await fetch("/api/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "parse", text: paste, home }),
    });
    const body = await response.json() as { parsed?: ParsedOrder; error?: string };
    if (!response.ok || !body.parsed) {
      setPasteState(body.error || "Could not read that text.");
      return;
    }
    setParsed(body.parsed);
    setPasteState(body.parsed.notes[0] || "Check the fields, then post for verification.");
  }

  async function submitPaste(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signedIn) {
      location.href = "/signin?return_to=/opportunities";
      return;
    }
    setPasteState("Posting…");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        text: paste,
        home,
        role: String(form.get("role") || ""),
        product: String(form.get("product") || ""),
        origin: String(form.get("origin") || ""),
        destination: String(form.get("destination") || ""),
        volume: String(form.get("volume") || ""),
        targetPrice: String(form.get("targetPrice") || ""),
        contact: String(form.get("contact") || ""),
      }),
    });
    if (response.status === 401) {
      location.href = "/signin?return_to=/opportunities";
      return;
    }
    if (!response.ok) {
      const body = await response.json() as { error?: string };
      setPasteState(body.error || "Complete every field.");
      return;
    }
    setPasteState("Listed pending verification. Contact stays private.");
    setPaste("");
    setParsed(null);
    const next = await fetch(`/api/opportunities?home=${encodeURIComponent(home)}&month=${month}`).then((r) => r.json()) as OpportunityPack;
    if (isCurrentOpportunityPack(next)) setPack(next);
    else setPack(null);
  }

  return (
    <main className="finder">
      <SiteHeader subtitle="Sourced notes" extra={[{ href: `/report?home=${encodeURIComponent(home)}`, label: `${home} report` }]} />

      <section className="finderhead">
        <div>
          <p>NOT A LIVE MARKETPLACE</p>
          <h1>Sourced notes for {home} — the report is the product</h1>
          <span>
            This page is not a list of buyers. Live orders appear only if someone posted one. Empty is correct.
            For import, export, when, pitfalls and newbie screens, open the country report.
          </span>
        </div>
        <form>
          <label>
            Home country
            <select value={home} onChange={(e) => setHome(e.target.value)}>
              {HOMES.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Month
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTH_NAMES.map((name, i) => <option value={i + 1} key={name}>{name}</option>)}
            </select>
          </label>
        </form>
      </section>

      <section className="finder-paste">
        <div>
          <p>OPTIONAL · SIGNED-IN FILE</p>
          <h2>Paste an order you already have. This is not a buyer list.</h2>
          <span>
            We cannot scrape WhatsApp. If you already have a message, you can file it. Strangers should open the country report instead of waiting for a live listing.
          </span>
        </div>
        <form onSubmit={readPaste}>
          <textarea
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder="Need 20 tonnes onions from Burkina Faso to Ghana. Call 024…"
            rows={5}
            required
          />
          <button type="submit">Read this order</button>
        </form>
        {parsed && (
          <form className="finder-parsed" onSubmit={submitPaste}>
            <p>
              Knowledge: {knowledgeLabel(parsed.knowledge)}.
              {parsed.confidence === 0 ? " Fields stay empty until you supply them — the paste is not a product." : ""}
            </p>
            <label>Type
              <select name="role" defaultValue={parsed.role}>
                <option value="wanted">Wanted</option>
                <option value="for_sale">For sale</option>
                <option value="freight_available">Freight available</option>
              </select>
            </label>
            <label>Product<input name="product" defaultValue={parsed.product} required /></label>
            <label>Origin<input name="origin" defaultValue={parsed.origin} required /></label>
            <label>Destination<input name="destination" defaultValue={parsed.destination} required /></label>
            <label>Volume<input name="volume" defaultValue={parsed.volume} required /></label>
            <label>Price note<input name="targetPrice" defaultValue={parsed.targetPrice} /></label>
            <label>Private contact<input name="contact" defaultValue={parsed.contact} required placeholder="Phone or email" /></label>
            <button type="submit">{signedIn ? "Post for verification" : "Sign in to post"}</button>
          </form>
        )}
        {pasteState && <strong>{pasteState}</strong>}
      </section>

      {state && <p className="finder-state">{state}</p>}

      {pack && (
        <>
          <section className="finder-layer">
            <div className="layerhead">
              <p>SOURCED BUY/SELL · {pack.monthName.toUpperCase()}</p>
              <h2>{pack.researchWindows.length} cited notes — not bids</h2>
            </div>
            {pack.researchWindows.length ? pack.researchWindows.map((card) => (
              <article key={card.id} className={card.stance}>
                <small>HS {card.hsCode} · {card.monthLabel} · {card.stance}</small>
                <h3>{card.headline}</h3>
                <p>{card.why}</p>
                <p><b>Measured:</b> {card.measured}</p>
                <ul>
                  {card.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>
                      <span> as of {source.asOf}</span>
                    </li>
                  ))}
                </ul>
                <a href={`/report?home=${encodeURIComponent(pack.home)}`}>Open {pack.home} report →</a>
              </article>
            )) : (
              <div className="findempty">
                <b>No sourced buy or sell window for {pack.home} in {pack.monthName}.</b>
                <span>Empty is the desk, not a missing market. Open the country report for legal screens and Comtrade.</span>
              </div>
            )}
          </section>

          <section className="finder-layer">
            <div className="layerhead">
              <p>LIVE ORDERS ON THIS SITE</p>
              <h2>{pack.liveListings.length} listings touching {pack.home}</h2>
            </div>
            {pack.liveListings.length ? pack.liveListings.map((row) => (
              <article key={row.id}>
                <div>
                  <i>{roleLabel(row.role)}</i>
                  <b className={row.status === "verified" ? "verified" : "pending"}>{row.status.replaceAll("_", " ")}</b>
                </div>
                <h3>{row.product}</h3>
                <p>{row.origin} → {row.destination}</p>
                <strong>{row.volume}</strong>
                <a href="/marketplace">Request introduction →</a>
              </article>
            )) : (
              <div className="findempty">
                <b>No live order for {pack.home}.</b>
                <span>That empty list is correct. It is not hidden demand. The country report is what you can read now.</span>
              </div>
            )}
          </section>

          {pack.avoidNotes.length > 0 && (
            <section className="finder-layer avoid">
              <div className="layerhead">
                <p>NOT AN OPPORTUNITY</p>
                <h2>{pack.avoidNotes.length} documented no-go{pack.avoidNotes.length === 1 ? "" : "s"}</h2>
              </div>
              {pack.avoidNotes.map((note) => (
                <article key={note.id}>
                  <h3>{note.headline}</h3>
                  <p>{note.why}</p>
                </article>
              ))}
            </section>
          )}

          {pack.referenceLanes.length > 0 && (
            <section className="finder-layer">
              <div className="layerhead">
                <p>LAYER 3 · NAMED CORRIDORS</p>
                <h2>Corridor names only — no prices on this list</h2>
              </div>
              {pack.referenceLanes.map((lane) => (
                <article key={lane.hsCode + lane.origin + lane.destination}>
                  <small>HS {lane.hsCode} · {lane.unit}</small>
                  <h3>{lane.product}</h3>
                  <p>{lane.origin} → {lane.destination}</p>
                  <strong>{lane.signal}</strong>
                  <a href={`/report?home=${encodeURIComponent(pack.home)}`}>Open {pack.home} report →</a>
                </article>
              ))}
            </section>
          )}

          <section className="finder-layer boards">
            <div className="layerhead">
              <p>LAYER 4 · PUBLIC PLACES ORDERS ARE POSTED</p>
              <h2>Open these. This app does not scrape them.</h2>
            </div>
            {pack.publicBoards.map((board) => (
              <article key={board.id}>
                <small>{board.coverage} · {board.publisher}</small>
                <h3>{board.name}</h3>
                <p>{board.whatYouFind}</p>
                <a href={board.url} target="_blank" rel="noreferrer">Open board ↗</a>
              </article>
            ))}
          </section>

          <footer className="findnote">
            <b>{pack.disclaimer}</b>
            Snapshot v{pack.version}. A quote is only binding when a verified counterparty submits it on this site.
          </footer>
        </>
      )}
    </main>
  );
}
