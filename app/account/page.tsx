import { eq } from "drizzle-orm";
import { requireChatGPTUser } from "../chatgpt-auth";
import { getDb } from "../../db";
import { organizations } from "../../db/schema";
import { EMAIL_UNVERIFIED_COPY } from "../../lib/desk-hub";
import SiteHeader from "../components/SiteHeader";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireChatGPTUser("/account");
  const [org] = await getDb()
    .select({
      legalName: organizations.legalName,
      country: organizations.country,
      verificationStatus: organizations.verificationStatus,
    })
    .from(organizations)
    .where(eq(organizations.ownerEmail, user.email))
    .limit(1);

  const orgStatus = org?.verificationStatus || "reported";
  const country = user.country || org?.country || "";

  return (
    <main className="portal">
      <SiteHeader subtitle="Account" />
      <section className="desk-hub">
        <p className="desk-banner" role="status">
          {EMAIL_UNVERIFIED_COPY}
        </p>
        <section className="desk-hero">
          <p>ACCOUNT</p>
          <h1>{user.displayName || user.email}</h1>
          <span>{user.email}</span>
        </section>
        <section className="desk-section" id="account">
          <p>SESSION</p>
          <h2>What this account actually is</h2>
          <dl className="account-facts">
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Email verification</dt>
              <dd>Unverified. We do not send a verification email yet.</dd>
            </div>
            <div>
              <dt>Country</dt>
              <dd>{country || "Not set. Pick a country on your desk."}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role || "trader"}</dd>
            </div>
            <div>
              <dt>Business record</dt>
              <dd>
                {org?.legalName || "No separate legal name on file"}. Status: {orgStatus.replaceAll("_", " ")}.
                This is not a completed KYC check.
              </dd>
            </div>
          </dl>
          <p className="report-note">
            Creating an account does not verify identity, does not make you a live counterparty, and does not
            move money. TradeSafe does not hold trade funds. Not escrow.
          </p>
          <a className="desk-report-link" href="/terms">
            Trading terms
          </a>
          <a className="desk-report-link" href="/dashboard">
            Back to your desk
          </a>
          <a className="desk-report-link" href="/signout">
            Sign out
          </a>
        </section>
      </section>
    </main>
  );
}
