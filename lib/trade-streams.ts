import type { WorksheetLineId } from "./landed-cost.ts";

function streamCommodityName(value: string): string {
  if (!value) return "";
  return value.includes(" — ") ? value.split(" — ")[1] : value;
}

export type TradeStream = "import" | "supply";

export type TradeWant = "buy" | "sell";

export function parseTradeStream(value: string | null | undefined): TradeStream | null {
  if (value === "import" || value === "supply") return value;
  return null;
}

export function parseWant(value: string | null | undefined): TradeWant | null {
  if (value === "buy" || value === "sell") return value;
  return null;
}

export function streamFromWant(want: TradeWant): TradeStream {
  switch (want) {
    case "buy":
      return "import";
    case "sell":
      return "supply";
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

export function wantFromStream(stream: TradeStream): TradeWant {
  switch (stream) {
    case "import":
      return "buy";
    case "supply":
      return "sell";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function otherStream(stream: TradeStream): TradeStream {
  switch (stream) {
    case "import":
      return "supply";
    case "supply":
      return "import";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamPath(stream: TradeStream): "/import" | "/supply" {
  switch (stream) {
    case "import":
      return "/import";
    case "supply":
      return "/supply";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function deskStreamPath(stream: TradeStream): "/dashboard/import" | "/dashboard/supply" {
  switch (stream) {
    case "import":
      return "/dashboard/import";
    case "supply":
      return "/dashboard/supply";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamFromPath(pathname: string): TradeStream | null {
  const path = pathname.split("?")[0] || "";
  if (path === "/import" || path.startsWith("/import/") || path === "/dashboard/import" || path.startsWith("/dashboard/import/")) {
    return "import";
  }
  if (path === "/supply" || path.startsWith("/supply/") || path === "/dashboard/supply" || path.startsWith("/dashboard/supply/")) {
    return "supply";
  }
  return null;
}

export function streamQuery(from: string, product?: string): string {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (product) params.set("product", product);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function streamHref(stream: TradeStream, from: string, product?: string): string {
  return `${streamPath(stream)}${streamQuery(from, product)}`;
}

export function deskStreamHref(stream: TradeStream, from: string, product?: string): string {
  return `${deskStreamPath(stream)}${streamQuery(from, product)}`;
}

export function parseFromCountry(params: URLSearchParams, homes: readonly string[]): string | null {
  const raw = params.get("from") || params.get("home");
  if (raw && homes.includes(raw)) return raw;
  return null;
}

export function streamLead(from: string): string {
  const x = from || "your country";
  return `You come here to learn what ${x} imports from where in Africa`;
}

export function streamRoleHeading(stream: TradeStream, from: string): string {
  const x = from || "this country";
  switch (stream) {
    case "import":
      return `What ${x} imports from Africa`;
    case "supply":
      return `I am a supplier from ${x}`;
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamHeading(stream: TradeStream, from: string, _product?: string): string {
  switch (stream) {
    case "import":
      return streamLead(from);
    case "supply":
      return streamRoleHeading(stream, from);
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamSwitchLabel(stream: TradeStream, from: string): string {
  const next = otherStream(stream);
  const x = from || "X";
  switch (next) {
    case "import":
      return `See what ${x} imports from Africa`;
    case "supply":
      return `Switch to supplier-from-${x} stream`;
    default: {
      const _never: never = next;
      return _never;
    }
  }
}

export function streamHonesty(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "Sourced African origin countries into this country — not named firms, not live suppliers on this site.";
    case "supply":
      return "Recorded offtakes from this country — not named live buyers on this site.";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamEmptyCopy(stream: TradeStream, from: string, product: string): { title: string; body: string } {
  const display = streamCommodityName(product);
  switch (stream) {
    case "import":
      return {
        title: display
          ? `No sourced African origins of ${display} into ${from}`
          : `No sourced African origins into ${from}`,
        body: display
          ? `We do not have which African countries send ${display} into ${from}. We will not invent an origin.`
          : `We do not have which African countries send this into ${from}. We will not invent an origin.`,
      };
    case "supply":
      return {
        title: display
          ? `No sourced offtake for ${display} from ${from}`
          : `No sourced offtake from ${from}`,
        body: "We will not invent a buyer. Empty is the supplier report.",
      };
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamEmptyMarketCopy(stream: TradeStream, from: string, product: string): { title: string; body: string } {
  const display = streamCommodityName(product);
  switch (stream) {
    case "import":
      return {
        title: display
          ? `No sourced physical market for importing ${display} into ${from}`
          : `No sourced physical market for importing into ${from}`,
        body: "We will not invent a market.",
      };
    case "supply":
      return {
        title: display
          ? `No sourced physical market for supplying ${display} from ${from}`
          : `No sourced physical market for supplying from ${from}`,
        body: "We will not invent a market.",
      };
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamSeasonLead(stream: TradeStream, monthLabel: string, yearRound: boolean): string {
  if (yearRound) {
    return "No sourced season. Recorded print is year-round, not a harvest calendar.";
  }
  switch (stream) {
    case "import":
      return `Import season: you can source into this country ${monthLabel}.`;
    case "supply":
      return `Export season: you can sell from this country ${monthLabel}.`;
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamCorridorKicker(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "African origins into this country";
    case "supply":
      return "Sourced offtake from this country";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamOriginsKicker(stream: TradeStream, from: string, product: string): string {
  const display = streamCommodityName(product);
  const x = from || "this country";
  switch (stream) {
    case "import":
      return display ? `African origins of ${display} into ${x}` : `African origins into ${x}`;
    case "supply":
      return display ? `Sourced offtake for ${display} from ${x}` : `Sourced offtake from ${x}`;
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamMarketsKicker(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "Physical markets and border posts for sourcing into this country";
    case "supply":
      return "Physical markets and yards for offtake from this country";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamCostsKicker(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "Import-side costs we can offer from sourced print, and holes we do not have. Unknown stays unknown, not $0.";
    case "supply":
      return "Export-side costs we can offer from sourced print, and holes we do not have. Unknown stays unknown, not $0.";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamPredictionHeading(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "In-house import outlook";
    case "supply":
      return "In-house offtake outlook";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamWorksheetLabels(stream: TradeStream): Record<WorksheetLineId, string> {
  switch (stream) {
    case "import":
      return {
        buy: "Origin cost into this country ($)",
        sell: "Expected sale in this country ($)",
        freight: "Freight into this country ($)",
        border: "Import duty, VAT, border ($)",
        loss: "Loss / spoilage (%)",
        finance: "Finance / FX ($)",
      };
    case "supply":
      return {
        buy: "Origin cost in this country ($)",
        sell: "Expected offtake revenue ($)",
        freight: "Export freight ($)",
        border: "Export-side duty, border ($)",
        loss: "Loss / spoilage (%)",
        finance: "Finance / FX ($)",
      };
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}

export function streamHeroCopy(stream: TradeStream): string {
  switch (stream) {
    case "import":
      return "African origin countries first. Physical markets, seasons, cost offers and in-house outlook sit under that list. Not a live supplier list, not escrow.";
    case "supply":
      return "Outbound only. Offtake from this country, export season, and export-side costs. Not a find-suppliers desk.";
    default: {
      const _never: never = stream;
      return _never;
    }
  }
}
