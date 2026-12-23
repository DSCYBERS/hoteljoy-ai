/**
 * The Supabase dashboard shows the REST endpoint (…/rest/v1) and a trailing
 * slash next to the project URL. supabase-js appends those paths itself, so a
 * pasted `/rest/v1` would produce `/rest/v1/rest/v1/...` and break every call.
 */
export function normalizeSupabaseUrl(raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  return value
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "")
    .replace(/\/+$/, "");
}
