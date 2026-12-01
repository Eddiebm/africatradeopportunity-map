import SiteHeader from "../components/SiteHeader";

export default function Built() {
  return (
    <main className="built">
      <SiteHeader subtitle="Product status" />
      <section className="answerPage">
        <p>STRAIGHT ANSWERS</p>
        <h1>Can a stranger complete a trade here?</h1>
        <div className="shortAnswer noAnswer">
          <b>No.</b>
          <span>
            The product a stranger gets is a country report. We do not hold funds, verify live counterparties, or complete a shipment. Deal rooms are a file for signed-in traders who already have a named counterparty.
          </span>
        </div>
        <div className="answerGrid">
          <article>
            <b>WHAT YOU CAN DO</b>
            <p>Open a cited country report: import, export, when we can defend, a blank profit worksheet, pitfalls, newbie screens, and Comtrade lookup.</p>
          </article>
          <article>
            <b>WHAT YOU CANNOT DO</b>
            <p>Pay for goods on this site. Receive a verified buyer. Receive a harvest calendar we did not source. Receive a promised margin.</p>
          </article>
          <article>
            <b>CHECKOUT</b>
            <p>Paid PDF checkout is not live. Stripe, when wired, charges for the digital report only — never for a shipment.</p>
          </article>
        </div>
        <a className="primaryLink" href="/report?home=Ghana">Open the Ghana report →</a>
      </section>
    </main>
  );
}
