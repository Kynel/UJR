import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

/** The server's one database client (service key, no session: nothing to refresh or keep). */
export function db() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/**
 * A deadline for one request's database work, a little inside the page's 10 s wait (with room for the trip there):
 * nothing more is sent after it, so a change the page timed out on can't arrive after the page has moved on.
 */
export const deadline = () => AbortSignal.timeout(7_000);

/** Whether `v` can be a row's id (a uuid): anything else is turned away before it reaches the database. */
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** The answer when the database failed: the details go to the server's log, not to the page. */
export function failed(error: unknown) {
  console.error(error);
  return Response.json({ error: "server error" }, { status: 500 });
}
