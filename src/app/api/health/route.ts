/** Lightweight health check for uptime monitors and deploy checks. Reveals nothing sensitive. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
