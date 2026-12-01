import { desc, eq } from "drizzle-orm";
import { requireChatGPTUser } from "../chatgpt-auth";
import { getDb } from "../../db";
import { deals } from "../../db/schema";
import SiteHeader from "../components/SiteHeader";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await requireChatGPTUser("/dashboard");
  const rows = await getDb().select().from(deals).where(eq(deals.ownerEmail, user.email)).orderBy(desc(deals.id)).limit(100);
  return <main className="portal">
    <SiteHeader subtitle="Deal operations" hideCta extra={[{ href: "/marketplace", label: "Matches" }, { href: "/deal/new", label: "Deal room" }, { href: "/disputes", label: "Disputes" }]} />
    <section className="portalhead"><div><p>SIGNED-IN DESK</p><h1>Deal rooms — not the product a stranger buys</h1></div><aside><b>{rows.length}</b><span>active records</span></aside></section>
    <section className="dealboard">
      {rows.length ? rows.map((deal) => <a href={`/deal/${deal.id}`} className="dealcard" key={deal.id}>
        <div><i>{deal.reference}</i><b>{deal.stage.replaceAll("_", " ")}</b></div>
        <h2>{deal.product}</h2><p>{deal.origin} → {deal.destination}</p>
        <span>{deal.quantity || "—"} {deal.unit}</span><small>Risk: {deal.riskStatus}</small>
      </a>) : <div className="portalempty"><h2>No deal rooms yet</h2><p>Read a country report first. Open a deal room only when you already have a named counterparty. TradeSafe still does not hold funds.</p><a href="/report">Open a country report →</a></div>}
    </section>
  </main>;
}
