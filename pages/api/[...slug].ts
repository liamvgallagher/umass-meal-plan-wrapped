// Edge runtime API route — uses Web Fetch and is compatible with Cloudflare Pages
export const runtime = "edge";

export default async function handler(req: Request) {
  try {
    // Derive path segments from the incoming URL
    const url = new URL(req.url);
    // In Next Edge handlers the pathname includes the /api prefix; remove it
    const path = url.pathname.replace(/^\/api\/?/, "");

    const target = `https://4vcrjlfd70.execute-api.us-east-2.amazonaws.com/${path}${url.search}`;

    // Copy headers — omit host to avoid conflicts
    const incoming = req.headers;
    const headers = new Headers();
    for (const [k, v] of incoming.entries()) {
      if (k.toLowerCase() === "host") continue;
      headers.set(k, v);
    }

    const init: RequestInit = {
      method: req.method,
      headers,
      body:
        req.method && req.method !== "GET" && req.method !== "HEAD"
          ? (req.body ?? req)
          : undefined,
      // keep redirect behavior default
    } as RequestInit;

    // Perform the fetch to upstream
    const upstream = await fetch(target, init);

    // Build a response with upstream status, headers and body
    const respHeaders = new Headers(upstream.headers);
    // Remove hop-by-hop headers that shouldn't be forwarded
    respHeaders.delete("transfer-encoding");

    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      headers: respHeaders,
    });
  } catch (err) {
    console.error("Edge proxy error:", err);
    return new Response(
      JSON.stringify({ error: "Proxy error", details: String(err) }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}
