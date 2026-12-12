/**
 * Hubs that have a domain of their own. Such a hub is served only there; its
 * product address (/u/<username>) redirects to the domain in production, and
 * the product's own pages (/u, /edit, /start, /sign-in) don't exist on it.
 *
 * HUB_DOMAINS lists them as "domain=username" pairs, comma-separated. Hub Zero
 * is the default, so nothing needs setting on Vercel today. In Stage 5 this
 * moves to a hub_domains table, when paid users bring their own domains.
 */
const pairs = (process.env.HUB_DOMAINS ?? "imransyednaqvi.com=imran,www.imransyednaqvi.com=imran")
  .split(",")
  .map((pair) => pair.trim().toLowerCase().split("="))
  .filter((pair): pair is [string, string] => pair.length === 2 && Boolean(pair[0]) && Boolean(pair[1]));

const byDomain = new Map(pairs);
const byUsername = new Map<string, string>();
for (const [domain, username] of pairs) if (!byUsername.has(username)) byUsername.set(username, domain);

/** The username a domain belongs to, or undefined for any other host (previews, the product's own address). */
export function hubForDomain(host: string | null): string | undefined {
  if (!host) return undefined;
  return byDomain.get(host.toLowerCase().replace(/:\d+$/, ""));
}

/** The domain a hub lives on, if it has one. */
export function domainForHub(username: string): string | undefined {
  return byUsername.get(username.toLowerCase());
}
