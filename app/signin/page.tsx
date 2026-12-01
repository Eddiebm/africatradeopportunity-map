"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import SiteHeader from "../components/SiteHeader";
import { TurnstileField, tokenFromTurnstile, type TurnstileFieldHandle } from "../components/TurnstileField";

export default function SignInPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, setState] = useState("");
  const [returnTo, setReturnTo] = useState("/dashboard");
  const turnstile = useRef<TurnstileFieldHandle>(null);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("return_to");
    if (value?.startsWith("/") && !value.startsWith("//")) setReturnTo(value);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let turnstileToken = tokenFromTurnstile(turnstile.current, form);
    if (!turnstileToken) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      turnstileToken = tokenFromTurnstile(turnstile.current, form);
    }
    if (!turnstileToken) {
      setState("Complete the verification checkbox first.");
      return;
    }
    setState(mode === "signin" ? "Signing in…" : "Creating your desk…");
    const body = Object.fromEntries(form.entries());
    if (mode === "signup") body.terms = form.get("terms") ? "accepted" : "";
    body.turnstileToken = turnstileToken;
    const response = await fetch(mode === "signin" ? "/api/auth/signin" : "/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json() as { error?: string };
    if (response.ok) location.href = returnTo;
    else {
      turnstile.current?.reset();
      setState(result.error || "Could not complete sign-in.");
    }
  }

  return (
    <main className="portal">
      <SiteHeader subtitle="Account" />
      <section className="portalhead authhead">
        <div>
          <p>ACCOUNT</p>
          <h1>{mode === "signin" ? "Sign in" : "Create an account"}</h1>
          <p className="authlead">
            Reports stay readable without an account. Sign in to open your desk — report, markets,
            costs, predictions, intelligence, and account. We do not send a verification email yet.
          </p>
        </div>
      </section>
      <form className="dealform authform" onSubmit={submit}>
        {mode === "signup" ? (
          <>
            <label>Full name<input name="displayName" required placeholder="Ama Mensah" autoComplete="name" /></label>
            <label>Country<input name="country" required placeholder="Ghana" autoComplete="country-name" /></label>
          </>
        ) : null}
        <label>Work email<input name="email" type="email" required placeholder="you@company.com" autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} /></label>
        {mode === "signup" ? (
          <label className="terms">
            <input name="terms" type="checkbox" required />
            I confirm I am acting for a real trading business and accept the <a href="/terms">trading terms</a>.
          </label>
        ) : null}
        <TurnstileField ref={turnstile} action={mode === "signup" ? "signup" : "login"} />
        <button type="submit">{mode === "signin" ? "Sign in" : "Create account"}</button>
        <strong>{state}</strong>
      </form>
      <p className="authswitch">
        {mode === "signin" ? "No account yet?" : "Already registered?"}
        {" "}
        <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setState(""); turnstile.current?.reset(); }}>
          {mode === "signin" ? "Create one" : "Sign in"}
        </button>
      </p>
    </main>
  );
}
