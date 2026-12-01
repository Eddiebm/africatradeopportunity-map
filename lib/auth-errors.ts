export function accountDeskError(err: unknown): Response {
  const message = err instanceof Error ? err.message : String(err);
  if (/no such table/i.test(message)) {
    return Response.json(
      { error: "Account desk is not ready. Try again shortly." },
      { status: 503 },
    );
  }
  return Response.json({ error: "Could not complete sign-in." }, { status: 500 });
}
