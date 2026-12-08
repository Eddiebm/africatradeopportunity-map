"use client";

import { useMemo, useState } from "react";
import {
  costStackLines,
  extraPrintOffers,
  scenarioHoldCopy,
  type SourcedCostOffer,
} from "../../lib/intelligence/cost-offers";
import { type ClaimStatus, knowledgeLabel } from "../../lib/intelligence/types";
import {
  estimateScenarioEconomics,
  moneyLabel,
  parseWorksheetField,
  scheduleTaxHint,
  SCENARIO_LINES,
  type ScenarioLineId,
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

const EMPTY_SCENARIO: Record<ScenarioLineId, string> = {
  kg: "",
  purchase: "",
  freight: "",
  tax: "",
  sell: "",
  spoilage: "",
};

function scenarioLineLabel(id: ScenarioLineId, currency: string): string {
  switch (id) {
    case "kg":
      return "Quantity (kg)";
    case "purchase":
      return `Purchase (${currency})`;
    case "freight":
      return `Freight (${currency})`;
    case "tax":
      return `Tax / duty / VAT (${currency})`;
    case "sell":
      return `Expected sale (${currency})`;
    case "spoilage":
      return "Spoilage (%)";
    default: {
      const _never: never = id;
      return _never;
    }
  }
}

export default function CostStack(props: {
  id: string;
  className: string;
  kicker?: string;
  heading: string;
  offers: SourcedCostOffer[];
  currency: string;
}) {
  const [overrides, setOverrides] = useState<Record<ScenarioLineId, string>>(EMPTY_SCENARIO);
  const lines = costStackLines(props.offers);
  const printOffers = extraPrintOffers(props.offers);
  const cetPct = props.offers.find((offer) => offer.id.startsWith("cet:") && offer.ratePct != null)?.ratePct ?? null;
  const vatPct = props.offers.find((offer) => offer.id.startsWith("vat:") && offer.ratePct != null)?.ratePct ?? null;
  const parsed = {
    kg: parseWorksheetField(overrides.kg),
    purchase: parseWorksheetField(overrides.purchase),
    freight: parseWorksheetField(overrides.freight),
    tax: parseWorksheetField(overrides.tax),
    sell: parseWorksheetField(overrides.sell),
    spoilage: parseWorksheetField(overrides.spoilage),
  };
  const worksheet = useMemo(() => estimateScenarioEconomics(parsed), [overrides]);
  const hint = scheduleTaxHint({
    purchase: parsed.purchase,
    freight: parsed.freight,
    cetPct,
    vatPct,
  });

  const hold = scenarioHoldCopy({
    currency: props.currency,
    unknownTitles: worksheet.excluded.map((id) => scenarioLineLabel(id, props.currency)),
    decision: worksheet.decision,
  });

  return (
    <section className={props.className} id={props.id}>
      {props.kicker ? <p>{props.kicker}</p> : null}
      <div className="report-kicker">
        <h2>{props.heading}</h2>
      </div>
      <p className="report-note">
        Scenario, not a quote, not TradeSafe profit. Type kg and money in {props.currency}. Pre-filled percents are
        cited schedules only — amounts stay blank until you type them. Empty is unknown, not $0.
      </p>
      <ul className="cost-stack">
        {lines.map((line) => (
          <li key={line.id} className={line.kind}>
            <b>{line.title}</b>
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
          <small>SCENARIO LANDED COST</small>
          <b>{moneyLabel(worksheet.landed, props.currency)}</b>
        </span>
        <span>
          <small>SCENARIO SURPLUS</small>
          <b>{moneyLabel(worksheet.surplus, props.currency)}</b>
        </span>
        <span>
          <small>SCENARIO BREAK-EVEN</small>
          <b>{moneyLabel(worksheet.breakEven, props.currency)}</b>
        </span>
        {worksheet.breakEvenPerKg != null ? (
          <span>
            <small>BREAK-EVEN PER KG</small>
            <b>{moneyLabel(worksheet.breakEvenPerKg, props.currency)}</b>
          </span>
        ) : null}
        <p>{hold}</p>
      </div>
      <div className="scenario-form">
        <p className="report-note">Your figures. Optional. This is a scenario, not a binding quote.</p>
        {cetPct != null || vatPct != null ? (
          <p className="report-note">
            Cited schedule: {cetPct != null ? `CET ${cetPct}%` : "CET unknown"}
            {vatPct != null ? ` · VAT ${vatPct}%` : " · VAT unknown"}. Amounts are not filled.
            {hint.tax != null
              ? ` If you apply those percents to the purchase and freight you typed, schedule arithmetic would be ${moneyLabel(hint.tax, props.currency)} — type it into tax if you want it in the scenario.`
              : hint.duty != null
                ? ` CET on the purchase you typed would be ${moneyLabel(hint.duty, props.currency)}; VAT still needs freight.`
                : ""}
          </p>
        ) : null}
        <div className="worksheet-grid">
          {SCENARIO_LINES.map((id) => (
            <label key={id}>
              {scenarioLineLabel(id, props.currency)}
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
      </div>
    </section>
  );
}
