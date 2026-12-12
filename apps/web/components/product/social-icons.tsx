import {
  siBehance,
  siBluesky,
  siDribbble,
  siFacebook,
  siGithub,
  siInstagram,
  siMedium,
  siPinterest,
  siSnapchat,
  siSoundcloud,
  siSpotify,
  siSubstack,
  siTelegram,
  siThreads,
  siTiktok,
  siTwitch,
  siVimeo,
  siWhatsapp,
  siX,
  siYoutube,
  type SimpleIcon,
} from "simple-icons";

import type { SocialLink } from "@workspace/lib/supabase/database.types";

// Brand marks from Simple Icons (CC0). LinkedIn isn't in the set (LinkedIn asked
// for its removal), so it shows as its name, like any platform without a mark.
const ICONS: Record<string, SimpleIcon> = {
  instagram: siInstagram,
  tiktok: siTiktok,
  youtube: siYoutube,
  facebook: siFacebook,
  x: siX,
  threads: siThreads,
  pinterest: siPinterest,
  snapchat: siSnapchat,
  whatsapp: siWhatsapp,
  telegram: siTelegram,
  github: siGithub,
  behance: siBehance,
  dribbble: siDribbble,
  substack: siSubstack,
  medium: siMedium,
  twitch: siTwitch,
  soundcloud: siSoundcloud,
  vimeo: siVimeo,
  bluesky: siBluesky,
  spotify: siSpotify,
};

export function SocialMark({ platform, className = "size-5" }: { platform?: string; className?: string }) {
  const icon = platform ? ICONS[platform] : undefined;
  if (icon) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
        <path d={icon.path} />
      </svg>
    );
  }
  if (platform === "website") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
    );
  }
  return null;
}

/** A row of social links: round marks where a platform has one, its name where it doesn't. */
export function SocialRow({ links, className = "" }: { links: SocialLink[]; className?: string }) {
  if (links.length === 0) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {links.map((link) => {
        const hasMark = Boolean(link.platform && (ICONS[link.platform] || link.platform === "website"));
        return (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="me noopener"
              title={link.handle ? `${link.label}: ${link.handle}` : link.label}
              className={`inline-flex h-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:text-primary ${
                hasMark ? "w-11" : "px-4 text-sm font-semibold"
              }`}
            >
              {hasMark ? <SocialMark platform={link.platform} /> : link.label}
              <span className="sr-only">
                {hasMark ? link.label : ""} (opens in a new tab)
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
