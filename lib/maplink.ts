/**
 * The map links in the shared message go through this site and on to the map app's page for the studio.
 * KakaoTalk turns the first link in a message into a big preview card, from what its bot finds there, and it
 * only makes one from a 200 page. So a person following the link is sent straight on, and a preview bot gets
 * an empty 404. A browser too old to say it is following a link (no Sec-Fetch-Mode) is sent on by a 404 page.
 */
// "bot", but not CUBOT, a phone maker whose phones say their name
const BOT = /(?<!cu)bot|crawl|spider|slurp|scrap|facebookexternalhit|preview|embed|whatsapp|yeti|daumoa/i;

export function onward(request: Request, to: string | null): Response {
  const ua = request.headers.get("user-agent") ?? "";
  const headers = { "cache-control": "private, no-store", "x-robots-tag": "noindex" };
  if (!to || !ua || BOT.test(ua)) return new Response(null, { status: 404, headers });
  if (request.headers.get("sec-fetch-mode") === "navigate") return new Response(null, { status: 307, headers: { ...headers, location: to } });
  const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="0;url=${to}"><script>location.replace(${JSON.stringify(to)})</script><a href="${to}">${to}</a>`;
  return new Response(page, { status: 404, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
}
