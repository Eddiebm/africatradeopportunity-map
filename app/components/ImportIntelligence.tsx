"use client";
import { useEffect, useState } from "react";
import { PRODUCT_OPTIONS } from "../../lib/prices/catalog";
import { outlookIsOfferable } from "../../lib/forecast/in-house";
import {
  emptyPredictionCopy,
  forecastModelLabel,
  OUR_PREDICTION_HEADING,
  predictionDisclaimer,
  publicForecastMethod,
} from "../../lib/forecast/labels";

type Outlook = {
  nextYear: number;
  value: number;
  direction: string;
  growthRate: number;
  confidence: number;
  method: string;
  evidenceCategory?: "in-house" | "timesfm";
  provider?: string;
  modelId?: string;
  modelVersion?: string;
  usedTimesfm?: boolean;
  horizon?: number;
  sourceDate?: string;
  forecastValues?: Array<{ period: string; value: number }>;
};

type Intel = {
  country: string;
  hs: string;
  product: string;
  recordStatus?: "live" | "last-good";
  asOf?: string;
  annual: Array<{ period: string; value: number; status: string }>;
  current: { year: number; monthsReported: number; value: number; annualizedValue: number; status: string };
  outlook: Outlook;
  supply: {
    period: number;
    worldImports: number;
    africanSuppliers: Array<{ country: string; value: number; share: number; status: string }>;
    status: string;
  };
  sources: Array<{ name: string; type: string; url: string }>;
  warnings: string[];
};

const products = PRODUCT_OPTIONS;
const usd = (n: number) =>
  n ? new Intl.NumberFormat("en", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(n) : "No record";

function modelCopy(outlook: Outlook) {
  return forecastModelLabel({
    usedTimesfm: outlook.usedTimesfm === true,
    evidenceCategory: outlook.evidenceCategory === "timesfm" ? "timesfm" : "in-house",
    modelId: outlook.modelId || "",
    modelVersion: outlook.modelVersion || "",
  });
}

export default function ImportIntelligence({ country }: { country: string }) {
  const [product, setProduct] = useState(products[1]);
  const [data, setData] = useState<Intel | null>(null);
  const [state, setState] = useState("Enter any HS2, HS4 or HS6 code, or choose a product.");
  useEffect(() => {
    setData(null);
    setState(`Ready to examine ${country}.`);
  }, [country]);
  async function run() {
    setState("Checking historical, current and African supplier records…");
    setData(null);
    const hs = (product.match(/^\d{2,6}/)?.[0] || product).replace(/\D/g, "").slice(0, 6);
    if (hs.length < 2) {
      setState("Enter a valid 2, 4 or 6 digit HS code.");
      return;
    }
    const response = await fetch(`/api/import-intelligence?country=${encodeURIComponent(country)}&hs=${hs}`);
    const result = (await response.json()) as Intel & { error?: string };
    if (response.ok) {
      setData(result);
      setState("");
    } else setState(result.error || "No result was returned.");
  }
  const model = data ? modelCopy(data.outlook) : null;
  const offerable = data
    ? outlookIsOfferable({
        value: data.outlook.value,
        forecastValues: data.outlook.forecastValues || [],
      })
    : false;
  const emptyOutlook = data ? emptyPredictionCopy(data.country, data.product) : null;
  return (
    <section className="intel">
      <div className="intelhead">
        <div>
          <p>Official records</p>
          <h2>What is {country} importing?</h2>
          <span>Search an HS code or product. Official records stay separate from projections and buyer claims.</span>
        </div>
        <div>
          <label>
            Product / HS code
            <input list="hs-products" value={product} onChange={(e) => setProduct(e.target.value)} placeholder="e.g. 0703 or onions" />
            <datalist id="hs-products">
              {products.map((x) => (
                <option value={x} key={x} />
              ))}
            </datalist>
          </label>
          <button onClick={run}>Run TradeSafe Predictions</button>
        </div>
      </div>
      {data && model ? (
        <div className="intelbody">
          <div className="history">
            <small>REPORTED IMPORT HISTORY{data.recordStatus === "last-good" ? ` · LAST-GOOD AS OF ${data.asOf}` : data.asOf ? ` · AS OF ${data.asOf}` : ""}</small>
            <h3>{data.product}</h3>
            {data.annual.map((x) => {
              const max = Math.max(...data.annual.map((a) => a.value), 1);
              return (
                <div className="bar" key={x.period}>
                  <i>{x.period}</i>
                  <span>
                    <b style={{ width: `${(x.value / max) * 100}%` }} />
                  </span>
                  <strong>{usd(x.value)}</strong>
                  <em>{x.status}</em>
                </div>
              );
            })}
          </div>
          <div className="now">
            <small>IMPORTING NOW</small>
            <b>{usd(data.current.value)}</b>
            <p>
              {data.current.monthsReported
                ? `${data.current.monthsReported} month(s) reported for ${data.current.year}. Annualized pace: ${usd(data.current.annualizedValue)}.`
                : `No ${data.current.year} monthly record returned yet. Do not interpret this as zero demand.`}
            </p>
            <i>{data.current.status}</i>
          </div>
          {offerable ? (
            <div className="forecast">
              <small>{OUR_PREDICTION_HEADING.toUpperCase()}</small>
              <em className="model">{model.inHouse ? "In-house outlook" : model.kicker}</em>
              <b>{usd(data.outlook.value)}</b>
              <h3>
                {data.outlook.direction} · {(data.outlook.growthRate * 100).toFixed(1)}%
              </h3>
              <p>
                {predictionDisclaimer(model.inHouse)} {publicForecastMethod(data.outlook.method)} This is a market signal, not verified buyer demand.
              </p>
              <div>
                <span style={{ width: `${data.outlook.confidence}%` }} />
                <i>{data.outlook.confidence}% confidence</i>
              </div>
            </div>
          ) : (
            <div className="forecast">
              <small>{OUR_PREDICTION_HEADING.toUpperCase()}</small>
              <p>
                {emptyOutlook?.title}. {emptyOutlook?.body}
              </p>
            </div>
          )}
          <div className="suppliers">
            <small>RECORDED AFRICAN SUPPLIERS · {data.supply.period}</small>
            {data.supply.africanSuppliers.length ? (
              data.supply.africanSuppliers.map((x, i) => (
                <article key={x.country}>
                  <i>{String(i + 1).padStart(2, "0")}</i>
                  <span>
                    <b>{x.country}</b>
                    <small>{(x.share * 100).toFixed(1)}% of recorded world imports</small>
                  </span>
                  <strong>{usd(x.value)}</strong>
                </article>
              ))
            ) : (
              <p>No African partner record was returned. This is a sourcing gap to investigate, not proof that supply is unavailable.</p>
            )}
          </div>
          <details className="report-details intel-sources">
            <summary>Source links and provenance</summary>
            <div className="provenance">
              <small>FREE INSTITUTIONAL SOURCES</small>
              {data.sources
                .filter((x) => x.url && !/times\s*fm|google\s*research/i.test(`${x.name} ${x.url}`))
                .map((x) => (
                  <a href={x.url} target="_blank" rel="noreferrer" key={x.name}>
                    <b>{x.name}</b>
                    <span>{x.type} ↗</span>
                  </a>
                ))}
            </div>
          </details>
          <footer>
            {data.warnings
              .filter((x) => !/times\s*fm/i.test(x))
              .map((x) => (
                <span key={x}>• {x}</span>
              ))}
          </footer>
        </div>
      ) : (
        <div className="intelstate">{state}</div>
      )}
    </section>
  );
}
