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
  const [error, setError] = useState("");
  const [asOf, setAsOf] = useState("");
  const [recordStatus, setRecordStatus] = useState("");
  const [status, setStatus] = useState<"empty" | "loading" | "ready" | "missing">(sourced && hs ? "loading" : "empty");

  useEffect(() => {
    if (!sourced || !hs || !country) {
      setOutlook(null);
      setError("");
      setAsOf("");
      setRecordStatus("");
      setStatus("empty");
      return;
    }
    const ac = new AbortController();
    setOutlook(null);
    setError("");
    setAsOf("");
    setRecordStatus("");
    setStatus("loading");
    fetch(`/api/import-intelligence?country=${encodeURIComponent(country)}&hs=${encodeURIComponent(hs)}`, {
      signal: ac.signal,
    })
      .then((response) => response.json())
      .then((data: Intel & { error?: string; recordStatus?: string; asOf?: string }) => {
        if (data.error && !data.outlook) {
          setOutlook(null);
          setError(data.error);
          setStatus("missing");
          return;
        }
        setAsOf(data.asOf || "");
        setRecordStatus(data.recordStatus || "");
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
          setError("");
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
          <b>{error || empty.title}</b>
          <span>{error ? "We will not invent a chart." : empty.body}</span>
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
      <p className="prediction-kicker">
        {model.inHouse ? "In-house outlook" : model.name}
        {recordStatus === "last-good" && asOf ? ` · last-good as of ${asOf}` : asOf ? ` · as of ${asOf}` : ""}
      </p>
      <b className="prediction-figure">{usd(outlook.value)}</b>
      <p className="prediction-dir">
        {direction} in {outlook.nextYear} · {(outlook.growthRate * 100).toFixed(1)}%
      </p>
      <p className="report-note">{predictionDisclaimer(model.inHouse)}</p>
    </section>
  );
}
