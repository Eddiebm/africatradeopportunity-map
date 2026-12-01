"use client";

import { useEffect, useState } from "react";
import { africaCountries } from "../../lib/africa-countries";
import { deskPrimaryNav, resolveHomeCountry } from "../../lib/desk-hub";
import { parseFromCountry, streamFromPath, streamHref } from "../../lib/trade-streams";

type User = { email: string; displayName: string; role: string; country?: string };

export default function SiteHeader(props: {
  subtitle?: string;
  extra?: Array<{ href: string; label: string }>;
}) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [home, setHome] = useState("");
  const [stream, setStream] = useState<ReturnType<typeof streamFromPath>>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const homes = africaCountries.map(([name]) => name);
    const fromUrl = parseFromCountry(params, homes) || params.get("home") || "";
    setStream(streamFromPath(window.location.pathname));
    fetch("/api/auth/me")
      .then(async (response) => {
        const body = (await response.json()) as { user: User | null };
        const next = body.user ?? null;
        setUser(next);
        setHome(fromUrl || resolveHomeCountry(next?.country) || "");
      })
      .catch(() => {
        setUser(null);
        if (fromUrl) setHome(fromUrl);
      });
  }, []);

  const extras = props.extra || [];
  const signedInNav = deskPrimaryNav(home, stream);

  return (
    <header className="site-header">
      <a className="brand" href={user ? "/dashboard" : "/"}>
        <i>TS</i>
        <span>
          <b>TradeSafe Africa</b>
          <small>{props.subtitle || (user ? "Choose a desk" : "Importer or supplier")}</small>
        </span>
      </a>
      {user ? (
        <nav className="site-nav signed-in-nav" aria-label="Primary">
          {signedInNav.map((link) => (
            <a href={link.href} key={link.id}>
              {link.label}
            </a>
          ))}
          {extras.map((link) => (
            <a href={link.href} key={link.href}>
              {link.label}
            </a>
          ))}
          <a href="/signout">Sign out</a>
        </nav>
      ) : (
        <details className="nav-menu">
          <summary className="nav-toggle">Menu</summary>
          <nav className="site-nav" aria-label="Primary">
            <a href="/">Home</a>
            <a href={streamHref("import", home)}>Importer</a>
            <a href={streamHref("supply", home)}>Supplier</a>
            {extras.map((link) => (
              <a href={link.href} key={link.href}>
                {link.label}
              </a>
            ))}
            <a href="/signin">Sign in</a>
          </nav>
        </details>
      )}
    </header>
  );
}
