"use client";

import { useEffect, useState } from "react";
import { FIRST_SKU_HOME } from "../../lib/reports/sku";

type User = { email: string; displayName: string; role: string };

export default function SiteHeader(props: {
  subtitle?: string;
  hideCta?: boolean;
  ctaHref?: string;
  ctaLabel?: string;
  extra?: Array<{ href: string; label: string }>;
}) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) {
          setUser(null);
          return;
        }
        const body = (await response.json()) as { user: User };
        setUser(body.user);
      })
      .catch(() => setUser(null));
  }, []);

  const ctaHref = props.ctaHref || `/report?home=${encodeURIComponent(FIRST_SKU_HOME)}`;
  const ctaLabel = props.ctaLabel || `Get ${FIRST_SKU_HOME} report`;

  return (
    <header className="site-header">
      <a className="brand" href="/">
        <i>TS</i>
        <span>
          <b>TradeSafe Africa</b>
          <small>{props.subtitle || "Country reports"}</small>
        </span>
      </a>
      <nav className="site-nav" aria-label="Primary">
        {props.hideCta ? null : (
          <a className="nav-cta" href={ctaHref}>
            {ctaLabel}
          </a>
        )}
        <a href="/report">Reports</a>
        {(props.extra || []).map((link) => (
          <a href={link.href} key={link.href}>{link.label}</a>
        ))}
        <a href="/terms">Terms</a>
        {user ? (
          <>
            <a href="/dashboard">Desk</a>
            <a href="/signout">Sign out</a>
          </>
        ) : (
          <a href="/signin">Sign in</a>
        )}
      </nav>
    </header>
  );
}
