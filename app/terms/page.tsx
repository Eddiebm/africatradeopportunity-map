import { DESK_ACCESS_COPY } from "../../lib/reports/sku";
import SiteHeader from "../components/SiteHeader";

export default function Terms() {
  return (
    <main className="portal">
      <SiteHeader subtitle="Trading terms" />
      <section className="portalhead">
        <div>
          <p>WHAT THIS SITE IS</p>
          <h1>A country report is not a counterparty</h1>
        </div>
      </section>
      <section className="termsbody">
        <article>
          <h2>The desk is free</h2>
          <p>
            {DESK_ACCESS_COPY} TradeSafe Africa publishes cited country intelligence: import, export, when,
            sourced cost offers and honest holes where we have no print, pitfalls, and newbie screens.
            Empty harvest and insufficient official print stay empty. We do not invent buyers, demand,
            prices, harvest calendars, or profit.
          </p>
        </article>
        <article>
          <h2>What this site is not</h2>
          <p>
            This site is not escrow, not a licensed bank, not KYC, not a customs broker, and not a
            verified live marketplace for strangers. Payment for goods must be executed by a licensed
            bank or payment partner. TradeSafe does not hold trade funds. Checkout is not live. A paid
            report is not live.
          </p>
        </article>
        <article>
          <h2>Accounts and listings</h2>
          <p>You must use a real business contact. Classifieds stay pending until an administrator reviews identity, authority and the claimed goods or demand. Contact details are withheld until both sides confirm interest and an administrator approves the introduction. Creating an account does not send a verification email until that mailer is wired.</p>
        </article>
        <article>
          <h2>Quotes and deals</h2>
          <p>
            A quote is binding only for the stated validity period and quantity. Accepting a quote
            opens a deal room; it does not move money. Deal rooms are a file for traders who already
            have a named counterparty. They are not the public desk.
          </p>
        </article>
        <article>
          <h2>Documents and verification</h2>
          <p>Uploading a file records evidence for review. A verified status means a reviewer inspected that evidence. It is not a guarantee of performance, title, quality, customs clearance or recovery of funds.</p>
        </article>
        <article>
          <h2>Prohibited use</h2>
          <p>Do not post fictitious demand or supply, request cash advances from unverified counterparties, or treat this site as a licensed financial institution, customs broker or insurer.</p>
        </article>
      </section>
    </main>
  );
}
