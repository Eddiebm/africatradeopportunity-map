import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { deals } from "../../db/schema";
import { deskStreamPath, streamHeading, type TradeStream } from "../../lib/trade-streams";
import { requireChatGPTUser } from "../chatgpt-auth";
import DeskHub from "../components/DeskHub";
import SiteHeader from "../components/SiteHeader";

export default async function DeskShell(props: { stream: TradeStream | null }) {
  const returnTo = props.stream ? deskStreamPath(props.stream) : "/dashboard";
  const user = await requireChatGPTUser(returnTo);
  const rows = await getDb()
    .select()
    .from(deals)
    .where(eq(deals.ownerEmail, user.email))
    .orderBy(desc(deals.id))
    .limit(100);
  const subtitle = props.stream
    ? streamHeading(props.stream, user.country || "your country")
    : "Choose a desk";
  return (
    <main className="portal desk-portal">
      <SiteHeader subtitle={subtitle} />
      <DeskHub
        stream={props.stream}
        email={user.email}
        displayName={user.displayName}
        country={user.country || ""}
        deals={rows.map((deal) => ({
          id: deal.id,
          reference: deal.reference,
          product: deal.product,
          origin: deal.origin,
          destination: deal.destination,
          stage: deal.stage,
          quantity: deal.quantity,
          unit: deal.unit,
          riskStatus: deal.riskStatus,
        }))}
      />
    </main>
  );
}
