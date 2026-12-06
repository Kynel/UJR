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

/** The answer when the database failed: the details go to the server's log, not to the page. */
export function failed(error: unknown) {
  console.error(error);
  return Response.json({ error: "server error" }, { status: 500 });
}
