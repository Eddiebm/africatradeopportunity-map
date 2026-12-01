"use client";

import { useEffect, useState } from "react";

type User = { email: string; displayName: string; role: string };

export default function SiteHeader(props: {
  subtitle?: string;
  extra?: Array<{ href: string; label: string }>;
}) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const body = (await response.json()) as { user: User | null };
        setUser(body.user ?? null);
      })
      .catch(() => setUser(null));
  }, []);

  return (
    <header className="site-header">
      <a className="brand" href="/">
        <i>TS</i>
        <span>
          <b>TradeSafe Africa</b>
          <small>{props.subtitle || "Country reports"}</small>
        </span>
      </a>
      <details className="nav-menu">
        <summary className="nav-toggle">Menu</summary>
        <nav className="site-nav" aria-label="Primary">
          <a href="/">Home</a>
          <a href="/report">Reports</a>
          {(props.extra || []).map((link) => (
            <a href={link.href} key={link.href}>{link.label}</a>
          ))}
          {user ? (
            <>
              <a href="/dashboard">Desk</a>
              <a href="/signout">Sign out</a>
            </>
          ) : (
            <a href="/signin">Sign in</a>
          )}
        </nav>
      </details>
    </header>
  );
}
