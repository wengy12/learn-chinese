/** Decode `:tag` from react-router params (matches `/deck/:tag`, `/learn/:tag`, `/test/:tag`). */
export function parseDeckTagParam(raw: string | undefined): "all" | string {
  if (!raw || raw === "all") return "all";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
