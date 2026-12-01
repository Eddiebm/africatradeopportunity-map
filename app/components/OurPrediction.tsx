"use client";

import { useEffect, useState } from "react";
import { commodityDisplayName } from "../../lib/commodities";
import { outlookIsOfferable } from "../../lib/forecast/in-house";
import {
  emptyPredictionCopy,
  forecastModelLabel,
  OUR_PREDICTION_HEADING,
  predictionDirectionLabel,
  predictionDisclaimer,
} from "../../lib/forecast/labels";
import type { OutlookDirection } from "../../lib/forecast/types";
import { resolveHs } from "../../lib/prices/catalog";

type Outlook = {
  nextYear: number;
  value: number;
  direction: OutlookDirection;
  growthRate: number;
  method: string;
  evidenceCategory?: "in-house" | "timesfm";
  provider?: string;
  modelId?: string;
  modelVersion?: string;
  usedTimesfm?: boolean;
  forecastValues?: Array<{ period: string; value: number }>;
};

type Intel = {
  outlook: Outlook;
};

const usd = (n: number) =>
  new Intl.NumberFormat("en", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(n);

function asDirection(value: string): OutlookDirection {
  switch (value) {
    case "rising":
    case "falling":
    case "stable":
      return value;
    default:
      return "stable";
  }
}

export default function OurPrediction({
  country,
  product,
  sourced,
  heading,
}: {
  country: string;
  product: string;
  sourced: boolean;
  heading?: string;
}) {
  const display = commodityDisplayName(product);
  const title = heading || OUR_PREDICTION_HEADING;
  const empty = emptyPredictionCopy(country, display);
  const hs = resolveHs(product);
  const [outlook, setOutlook] = useState<Outlook | null>(null);
  const [status, setStatus] = useState<"empty" | "loading" | "ready" | "missing">(sourced && hs ? "loading" : "empty");

  useEffect(() => {
    if (!sourced || !hs || !country) {
      setOutlook(null);
      setStatus("empty");
      return;
    }
    const ac = new AbortController();
    setOutlook(null);
    setStatus("loading");
    fetch(`/api/import-intelligence?country=${encodeURIComponent(country)}&hs=${encodeURIComponent(hs)}`, {
      signal: ac.signal,
    })
      .then((response) => response.json())
      .then((data: Intel & { error?: string }) => {
        const next = data.outlook;
        if (
          next &&
          outlookIsOfferable({
            value: next.value,
            forecastValues: next.forecastValues || [],
          })
        ) {
          setOutlook({ ...next, direction: asDirection(next.direction) });
          setStatus("ready");
          return;
        }
        setOutlook(null);
        setStatus("missing");
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setOutlook(null);
          setStatus("missing");
        }
      });
    return () => ac.abort();
  }, [country, hs, sourced]);

  if (!product) return null;

  if (status === "loading") {
    return (
      <section className="report-section prediction" id="prediction">
        <div className="report-kicker">
          <h2>{title}</h2>
        </div>
        <p className="report-note">Checking reported series for {display} in {country}…</p>
      </section>
    );
  }

  if (status !== "ready" || !outlook) {
    return (
      <section className="report-section prediction" id="prediction">
        <div className="report-kicker">
          <h2>{title}</h2>
        </div>
        <div className="report-empty">
          <b>{empty.title}</b>
          <span>{empty.body}</span>
        </div>
      </section>
    );
  }

  const model = forecastModelLabel({
    usedTimesfm: outlook.usedTimesfm === true,
    evidenceCategory: outlook.evidenceCategory === "timesfm" ? "timesfm" : "in-house",
    modelId: outlook.modelId || "",
    modelVersion: outlook.modelVersion || "",
  });
  const direction = predictionDirectionLabel(outlook.direction);

  return (
    <section className="report-section prediction" id="prediction">
      <div className="report-kicker">
        <h2>{title}</h2>
      </div>
      <p className="prediction-kicker">{model.inHouse ? "In-house outlook" : model.name}</p>
      <b className="prediction-figure">{usd(outlook.value)}</b>
      <p className="prediction-dir">
        {direction} in {outlook.nextYear} · {(outlook.growthRate * 100).toFixed(1)}%
      </p>
      <p className="report-note">{predictionDisclaimer(model.inHouse)}</p>
    </section>
  );
}
