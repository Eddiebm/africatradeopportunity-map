import { turnstileConfigured } from "../../../lib/turnstile";

export async function GET() {
  return Response.json({
    ok: true,
    turnstile: turnstileConfigured(),
  });
}
