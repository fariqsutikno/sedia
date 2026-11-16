// Open on purpose: only tells the browser that the server answers (online sign in the top bar). No data, no session lookup.
export const GET = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
