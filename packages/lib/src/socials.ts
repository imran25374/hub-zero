/**
 * Turns whatever a person pastes for a social account into one tidy entry for
 * hubs.social_links: { platform, handle, label, url }.
 *
 * Accepts a full address ("https://www.instagram.com/aini.salon.studio/"), an
 * address without https ("tiktok.com/@name"), or a platform and a handle
 * ("instagram @name", "ig: name", "whatsapp +92 300 1234567"). A bare "@name"
 * is refused: the same handle means different people on different platforms.
 *
 * Nothing is fetched: the address is built from the text alone (principle 5).
 */

export type SocialEntry = { platform: string; handle: string; label: string; url: string };
export type SocialParse = { ok: true; entry: SocialEntry } | { ok: false; error: string };

type Platform = {
  id: string;
  label: string;
  /** Other names people type: "ig", "twitter". */
  aliases?: string[];
  /** Host names, without "www." or "m.". */
  hosts: string[];
  /** Pattern a bare handle must match (after any leading @ is removed). */
  handle: RegExp;
  /** The profile address for a handle. */
  url: (handle: string) => string;
  /** Reads the handle from an address on one of `hosts`; null when the path isn't a profile. */
  fromPath: (path: string[], url: URL) => string | null;
};

const first = (path: string[]) => path[0] ?? null;
const atHandle = (path: string[]) => (path[0]?.startsWith("@") ? path[0].slice(1) : null);

export const PLATFORMS: Platform[] = [
  {
    id: "instagram",
    label: "Instagram",
    aliases: ["ig", "insta"],
    hosts: ["instagram.com", "instagr.am"],
    handle: /^[A-Za-z0-9._]{1,30}$/,
    url: (h) => `https://www.instagram.com/${h}/`,
    fromPath: (p) => (["p", "reel", "reels", "tv", "stories", "explore", "accounts"].includes(p[0] ?? "") ? null : first(p)),
  },
  {
    id: "tiktok",
    label: "TikTok",
    aliases: ["tt"],
    hosts: ["tiktok.com"],
    handle: /^[A-Za-z0-9._]{2,24}$/,
    url: (h) => `https://www.tiktok.com/@${h}`,
    fromPath: atHandle,
  },
  {
    id: "youtube",
    label: "YouTube",
    aliases: ["yt"],
    hosts: ["youtube.com"],
    handle: /^(channel\/UC[A-Za-z0-9_-]{22}|[A-Za-z0-9._-]{3,30})$/,
    url: (h) => (h.startsWith("channel/") ? `https://www.youtube.com/${h}` : `https://www.youtube.com/@${h}`),
    fromPath: (p) => {
      if (p[0]?.startsWith("@")) return p[0].slice(1);
      if (p[0] === "channel" && p[1]) return `channel/${p[1]}`;
      if ((p[0] === "c" || p[0] === "user") && p[1]) return p[1];
      return null;
    },
  },
  {
    id: "facebook",
    label: "Facebook",
    aliases: ["fb"],
    hosts: ["facebook.com", "fb.com"],
    handle: /^[A-Za-z0-9.]{5,50}$/,
    url: (h) => (/^\d+$/.test(h) ? `https://www.facebook.com/profile.php?id=${h}` : `https://www.facebook.com/${h}`),
    fromPath: (p, url) => {
      if (p[0] === "profile.php") return url.searchParams.get("id");
      if (["groups", "events", "watch", "share", "photo", "photos", "story.php"].includes(p[0] ?? "")) return null;
      return first(p);
    },
  },
  {
    id: "x",
    label: "X",
    aliases: ["twitter"],
    hosts: ["x.com", "twitter.com"],
    handle: /^[A-Za-z0-9_]{1,15}$/,
    url: (h) => `https://x.com/${h}`,
    fromPath: (p) => (["i", "home", "search", "intent", "share"].includes(p[0] ?? "") ? null : first(p)),
  },
  {
    id: "threads",
    label: "Threads",
    hosts: ["threads.com", "threads.net"],
    handle: /^[A-Za-z0-9._]{1,30}$/,
    url: (h) => `https://www.threads.com/@${h}`,
    fromPath: atHandle,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    aliases: ["li"],
    hosts: ["linkedin.com"],
    handle: /^(company\/)?[A-Za-z0-9-]{3,100}$/,
    url: (h) => (h.startsWith("company/") ? `https://www.linkedin.com/${h}/` : `https://www.linkedin.com/in/${h}/`),
    fromPath: (p) => {
      if (p[0] === "in" && p[1]) return p[1];
      if ((p[0] === "company" || p[0] === "school") && p[1]) return `company/${p[1]}`;
      return null;
    },
  },
  {
    id: "pinterest",
    label: "Pinterest",
    hosts: ["pinterest.com"],
    handle: /^[A-Za-z0-9_]{3,30}$/,
    url: (h) => `https://www.pinterest.com/${h}/`,
    fromPath: (p) => (["pin", "search", "ideas"].includes(p[0] ?? "") ? null : first(p)),
  },
  {
    id: "snapchat",
    label: "Snapchat",
    aliases: ["snap"],
    hosts: ["snapchat.com"],
    handle: /^[A-Za-z0-9._-]{3,15}$/,
    url: (h) => `https://www.snapchat.com/add/${h}`,
    fromPath: (p) => (p[0] === "add" ? p[1] ?? null : null),
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    aliases: ["wa"],
    hosts: ["wa.me", "api.whatsapp.com", "whatsapp.com"],
    handle: /^\d{7,15}$/,
    url: (h) => `https://wa.me/${h}`,
    fromPath: (p, url) => (url.hostname.endsWith("wa.me") ? first(p) : url.searchParams.get("phone")),
  },
  {
    id: "telegram",
    label: "Telegram",
    aliases: ["tg"],
    hosts: ["t.me", "telegram.me"],
    handle: /^[A-Za-z0-9_]{5,32}$/,
    url: (h) => `https://t.me/${h}`,
    fromPath: first,
  },
  {
    id: "github",
    label: "GitHub",
    hosts: ["github.com"],
    handle: /^[A-Za-z0-9-]{1,39}$/,
    url: (h) => `https://github.com/${h}`,
    fromPath: first,
  },
  {
    id: "behance",
    label: "Behance",
    hosts: ["behance.net"],
    handle: /^[A-Za-z0-9_-]{3,40}$/,
    url: (h) => `https://www.behance.net/${h}`,
    fromPath: (p) => (p[0] === "gallery" ? null : first(p)),
  },
  {
    id: "dribbble",
    label: "Dribbble",
    hosts: ["dribbble.com"],
    handle: /^[A-Za-z0-9_-]{2,40}$/,
    url: (h) => `https://dribbble.com/${h}`,
    fromPath: (p) => (p[0] === "shots" ? null : first(p)),
  },
  {
    id: "substack",
    label: "Substack",
    hosts: ["substack.com"],
    handle: /^[a-z0-9-]{1,63}$/,
    url: (h) => `https://${h}.substack.com`,
    fromPath: (p, url) => {
      const sub = url.hostname.replace(/^www\./, "").replace(/\.substack\.com$/, "");
      if (sub && sub !== "substack.com") return sub;
      return atHandle(p);
    },
  },
  {
    id: "medium",
    label: "Medium",
    hosts: ["medium.com"],
    handle: /^[A-Za-z0-9._-]{1,40}$/,
    url: (h) => `https://medium.com/@${h}`,
    fromPath: (p, url) => {
      const sub = url.hostname.replace(/^www\./, "").replace(/\.medium\.com$/, "");
      if (sub && sub !== "medium.com") return sub;
      return atHandle(p);
    },
  },
  {
    id: "twitch",
    label: "Twitch",
    hosts: ["twitch.tv"],
    handle: /^[A-Za-z0-9_]{3,25}$/,
    url: (h) => `https://www.twitch.tv/${h}`,
    fromPath: (p) => (["videos", "directory"].includes(p[0] ?? "") ? null : first(p)),
  },
  {
    id: "soundcloud",
    label: "SoundCloud",
    hosts: ["soundcloud.com"],
    handle: /^[A-Za-z0-9_-]{3,25}$/,
    url: (h) => `https://soundcloud.com/${h}`,
    fromPath: first,
  },
  {
    id: "vimeo",
    label: "Vimeo",
    hosts: ["vimeo.com"],
    handle: /^[A-Za-z0-9_]{3,40}$/,
    url: (h) => `https://vimeo.com/${h}`,
    fromPath: (p) => (p[0] && !/^\d+$/.test(p[0]) ? p[0] : null),
  },
  {
    id: "bluesky",
    label: "Bluesky",
    aliases: ["bsky"],
    hosts: ["bsky.app"],
    handle: /^[A-Za-z0-9.-]{3,253}$/,
    url: (h) => `https://bsky.app/profile/${h}`,
    fromPath: (p) => (p[0] === "profile" ? p[1] ?? null : null),
  },
  {
    id: "spotify",
    label: "Spotify",
    hosts: ["open.spotify.com"],
    handle: /^(artist|user|show)\/[A-Za-z0-9]{1,64}$/,
    url: (h) => `https://open.spotify.com/${h}`,
    fromPath: (p) => {
      const parts = p[0]?.startsWith("intl-") ? p.slice(1) : p;
      return ["artist", "user", "show"].includes(parts[0] ?? "") && parts[1] ? `${parts[0]}/${parts[1]}` : null;
    },
  },
];

const byName = new Map<string, Platform>();
for (const platform of PLATFORMS) {
  byName.set(platform.id, platform);
  for (const alias of platform.aliases ?? []) byName.set(alias, platform);
  byName.set(platform.label.toLowerCase(), platform);
}

/** The platform an entry came from, for icons and labels. */
export function platformOf(id: string | undefined): Platform | undefined {
  return id ? byName.get(id) : undefined;
}

function hostMatches(hostname: string, host: string): boolean {
  const bare = hostname.replace(/^(www|m|mobile)\./, "");
  return bare === host || bare.endsWith(`.${host}`);
}

function entry(platform: Platform, handle: string): SocialParse {
  if (!platform.handle.test(handle)) {
    return { ok: false, error: `"${handle}" doesn't look like a ${platform.label} name.` };
  }
  return { ok: true, entry: { platform: platform.id, handle, label: platform.label, url: platform.url(handle) } };
}

/** Reads one pasted line. */
export function parseSocial(input: string): SocialParse {
  const text = input.trim();
  if (!text) return { ok: false, error: "Nothing to read." };

  // "instagram @name", "ig: name", "whatsapp +92 300 1234567"
  const named = /^([A-Za-z]+)\s*[:\s]\s*(.+)$/.exec(text);
  if (named && !/[./]/.test(named[1]) && byName.has(named[1].toLowerCase())) {
    const platform = byName.get(named[1].toLowerCase())!;
    const rest = named[2].trim();
    if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(rest)) return parseSocial(rest);
    const handle = platform.id === "whatsapp" ? rest.replace(/[^\d]/g, "") : rest.replace(/^@/, "");
    return entry(platform, handle);
  }

  if (/^@/.test(text)) {
    return { ok: false, error: `Add the platform before "${text}", for example "instagram ${text}", or paste the full address.` };
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return { ok: false, error: `Couldn't read "${text}". Paste the full address, or a platform and a name.` };
  }
  if (!url.hostname.includes(".")) {
    return { ok: false, error: `Couldn't read "${text}". Paste the full address, or a platform and a name.` };
  }

  const path = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  for (const platform of PLATFORMS) {
    if (!platform.hosts.some((host) => hostMatches(url.hostname, host))) continue;
    const handle = platform.fromPath(path, url);
    if (!handle) return { ok: false, error: `That ${platform.label} address isn't a profile. Paste the profile's address.` };
    return entry(platform, platform.id === "whatsapp" ? handle.replace(/[^\d]/g, "") : handle);
  }

  // Any other site: kept as a website link, https only.
  url.protocol = "https:";
  url.hash = "";
  const site = url.hostname.replace(/^www\./, "");
  return { ok: true, entry: { platform: "website", handle: site, label: site, url: url.href.replace(/\/$/, "") } };
}

/** Reads one entry per line; blank lines are skipped, duplicates kept once. */
export function parseSocials(text: string): { entries: SocialEntry[]; errors: string[] } {
  const entries: SocialEntry[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const result = parseSocial(line);
    if (!result.ok) {
      errors.push(result.error);
    } else if (!seen.has(result.entry.url.toLowerCase())) {
      seen.add(result.entry.url.toLowerCase());
      entries.push(result.entry);
    }
  }
  return { entries, errors };
}
