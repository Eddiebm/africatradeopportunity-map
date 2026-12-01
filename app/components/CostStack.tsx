"use client";

import { useMemo, useState } from "react";
import {
  costHoldCopy,
  costStackLines,
  extraPrintOffers,
  type SourcedCostOffer,
} from "../../lib/intelligence/cost-offers";
import { type ClaimStatus, knowledgeLabel } from "../../lib/intelligence/types";
import {
  estimateWorksheetEconomics,
  moneyLabel,
  parseWorksheetField,
  WORKSHEET_LINES,
  type WorksheetLineId,
} from "../../lib/landed-cost";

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

function kindLabel(kind: "offered" | "hole"): string {
  switch (kind) {
    case "offered":
      return "Offered";
    case "hole":
      return "Hole";
    default: {
      const _never: never = kind;
      return _never;
    }
  }
}

function OfferBody({ offer }: { offer: SourcedCostOffer }) {
  return (
    <div className="cost-offer">
      <span>{offer.display}</span>
      <small>
        {statusLabel(offer.status)} · {knowledgeLabel(offer.knowledge)} · {offer.sourceName} · as of{" "}
        {offer.asOf}
        {offer.sourceUrl ? (
          <>
            {" "}
            ·{" "}
            <a href={offer.sourceUrl} target="_blank" rel="noreferrer">
              Source
            </a>
          </>
        ) : null}
      </small>
    </div>
  );
}

const EMPTY_OVERRIDES: Record<WorksheetLineId, string> = {
  buy: "",
  sell: "",
  freight: "",
  border: "",
  loss: "",
  finance: "",
};

export default function CostStack(props: {
  id: string;
  className: string;
  kicker?: string;
  heading: string;
  offers: SourcedCostOffer[];
  labels: Record<WorksheetLineId, string>;
}) {
  const [overrides, setOverrides] = useState<Record<WorksheetLineId, string>>(EMPTY_OVERRIDES);
  const lines = costStackLines(props.offers);
  const printOffers = extraPrintOffers(props.offers);
  const worksheet = useMemo(
    () =>
      estimateWorksheetEconomics({
        buy: parseWorksheetField(overrides.buy),
        sell: parseWorksheetField(overrides.sell),
        freight: parseWorksheetField(overrides.freight),
        border: parseWorksheetField(overrides.border),
        loss: parseWorksheetField(overrides.loss),
        finance: parseWorksheetField(overrides.finance),
      }),
    [overrides],
  );

  function lineTitle(id: WorksheetLineId): string {
    return props.labels[id].replace(/\s*\(\$\)$/, "").replace(/\s*\(%\)$/, "");
  }

  const hold = costHoldCopy({
    offeredTitles: lines.filter((line) => line.kind === "offered").map((line) => lineTitle(line.id)),
    unknownTitles: worksheet.excluded.map(lineTitle),
    decision: worksheet.decision,
  });

  return (
    <section className={props.className} id={props.id}>
      {props.kicker ? <p>{props.kicker}</p> : null}
      <div className="report-kicker">
        <h2>{props.heading}</h2>
      </div>
      <p className="report-note">
        We offer sourced public print. Holes are research gaps, not homework. Empty is unknown, not
        $0. Not a quote, not escrow, and not a TradeSafe price.
      </p>
      <ul className="cost-stack">
        {lines.map((line) => (
          <li key={line.id} className={line.kind}>
            <b>{lineTitle(line.id)}</b>
            <em>{kindLabel(line.kind)}</em>
            {line.offers.map((offer) => (
              <OfferBody offer={offer} key={offer.id} />
            ))}
            {line.gap ? <span>{line.gap}</span> : null}
          </li>
        ))}
      </ul>
      {printOffers.length ? (
        <ul className="sourced-offers">
          {printOffers.map((offer) => (
            <li key={offer.id}>
              <b>{offer.title}</b>
              <OfferBody offer={offer} />
            </li>
          ))}
        </ul>
      ) : null}
      <div className={`worksheet-result${worksheet.decision === "HOLD" ? " hold" : ""}`}>
        <span>
          <small>POTENTIAL COST</small>
          <b>{moneyLabel(worksheet.landed)}</b>
        </span>
        <span>
          <small>POTENTIAL PROFIT</small>
          <b>{moneyLabel(worksheet.implied)}</b>
        </span>
        <p>{hold}</p>
      </div>
      <details className="your-figure">
        <summary>Your figure (optional)</summary>
        <p className="report-note">
          Only if you already have a number. This is not required to see the desk.
        </p>
        <div className="worksheet-grid">
          {WORKSHEET_LINES.map((id) => (
            <label key={id}>
              {props.labels[id]}
              <input
                type="number"
                min={0}
                inputMode="decimal"
                value={overrides[id]}
                placeholder="Unknown"
                onChange={(e) => setOverrides((prev) => ({ ...prev, [id]: e.target.value }))}
              />
            </label>
          ))}
        </div>
      </details>
    </section>
  );
}
