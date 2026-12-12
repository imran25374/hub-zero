/**
 * Recognises a public post someone pastes (an Instagram reel, a YouTube video)
 * and returns what links.embed_provider / embed_id store, plus a tidy address
 * for links.url. The page then renders the provider's own player from the id;
 * no HTML from the provider is ever stored.
 *
 * Shown in Sprint 1: Instagram, YouTube, TikTok, Vimeo, Spotify. Facebook,
 * Threads, Pinterest, SoundCloud and X are allowed by the database and come later.
 */

export type EmbedTarget = {
  provider: "instagram" | "youtube" | "tiktok" | "vimeo" | "spotify";
  id: string;
  /** Canonical address of the post, stored in links.url. */
  url: string;
  /** A title to use until the person writes one. */
  title: string;
};

export const EMBED_LABELS: Record<EmbedTarget["provider"], string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  vimeo: "Vimeo",
  spotify: "Spotify",
};

const bare = (hostname: string) => hostname.toLowerCase().replace(/^(www|m|mobile|music)\./, "");

/** Returns null when the address isn't a post we can show. */
export function parseEmbed(input: string): EmbedTarget | null {
  let url: URL;
  try {
    const text = input.trim();
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = bare(url.hostname);
  const path = url.pathname.split("/").filter(Boolean);

  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be") {
    let id: string | null = null;
    if (host === "youtu.be") id = path[0] ?? null;
    else if (path[0] === "watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(path[0] ?? "")) id = path[1] ?? null;
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
    const short = path[0] === "shorts";
    return {
      provider: "youtube",
      id,
      url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      title: short ? "YouTube short" : "YouTube video",
    };
  }

  if (host === "instagram.com" || host === "instagr.am") {
    // /p/<code>, /reel/<code>, /reels/<code>, /tv/<code>, also /<user>/p/<code>
    const i = path.findIndex((part) => ["p", "reel", "reels", "tv"].includes(part));
    const code = i >= 0 ? path[i + 1] : undefined;
    if (!code || !/^[A-Za-z0-9_-]{5,40}$/.test(code)) return null;
    const reel = path[i] === "reel" || path[i] === "reels";
    return {
      provider: "instagram",
      id: code,
      url: `https://www.instagram.com/${reel ? "reel" : "p"}/${code}/`,
      title: reel ? "Instagram reel" : "Instagram post",
    };
  }

  if (host === "tiktok.com") {
    // /@user/video/<digits>; vm.tiktok.com short links need the full address.
    const i = path.indexOf("video");
    const id = i >= 0 ? path[i + 1] : undefined;
    if (!id || !/^\d{8,25}$/.test(id)) return null;
    const user = path[0];
    if (!user?.startsWith("@")) return null;
    return { provider: "tiktok", id, url: `https://www.tiktok.com/${user}/video/${id}`, title: "TikTok video" };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = host === "player.vimeo.com" ? (path[0] === "video" ? path[1] : undefined) : path.find((part) => /^\d+$/.test(part));
    if (!id || !/^\d{4,12}$/.test(id)) return null;
    return { provider: "vimeo", id, url: `https://vimeo.com/${id}`, title: "Vimeo video" };
  }

  if (host === "open.spotify.com") {
    const parts = path[0]?.startsWith("intl-") ? path.slice(1) : path;
    const [type, id] = parts;
    if (!type || !id || !["track", "album", "playlist", "episode", "show", "artist"].includes(type)) return null;
    if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
    return { provider: "spotify", id: `${type}:${id}`, url: `https://open.spotify.com/${type}/${id}`, title: `Spotify ${type}` };
  }

  return null;
}

/** The player address for a stored provider and id. Null for providers not shown yet. */
export function embedSrc(provider: string, id: string): string | null {
  switch (provider) {
    case "youtube":
      return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    case "instagram":
      return `https://www.instagram.com/p/${id}/embed/`;
    case "tiktok":
      // TikTok's Embed Player (its older embed/v2 page is being retired).
      return `https://www.tiktok.com/player/v1/${id}?description=1&rel=0`;
    case "vimeo":
      return `https://player.vimeo.com/video/${id}?dnt=1`;
    case "spotify": {
      const [type, spotifyId] = id.split(":");
      return type && spotifyId ? `https://open.spotify.com/embed/${type}/${spotifyId}` : null;
    }
    default:
      return null;
  }
}

/** Where a provider's oEmbed endpoint can confirm a post is public and give its title. */
export function oembedEndpoint(target: EmbedTarget): string {
  const u = encodeURIComponent(target.url);
  switch (target.provider) {
    case "youtube":
      return `https://www.youtube.com/oembed?format=json&url=${u}`;
    case "instagram":
      // Tokenless since 15 Jun 2026: no access token or app review needed.
      return `https://graph.facebook.com/v25.0/instagram_oembed?url=${u}`;
    case "tiktok":
      return `https://www.tiktok.com/oembed?url=${u}`;
    case "vimeo":
      return `https://vimeo.com/api/oembed.json?url=${u}`;
    case "spotify":
      return `https://open.spotify.com/oembed?url=${u}`;
  }
}
