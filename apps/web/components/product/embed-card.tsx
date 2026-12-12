"use client";

import { useState } from "react";

import { EMBED_LABELS, embedSrc } from "@workspace/lib/embeds";

type Props = { provider: string; id: string; title: string; url: string };

// Players run in the provider's own frame. The sandbox keeps them from steering
// this page; they keep what they need to play (scripts, their own cookies, popups).
const SANDBOX = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";
const ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; web-share";

/**
 * A public post shown on a hub. Nothing from the provider loads until the post
 * nears the screen (loading="lazy"); YouTube and Vimeo show a still until tapped.
 */
export function EmbedCard({ provider, id, title, url }: Props) {
  const label = EMBED_LABELS[provider as keyof typeof EMBED_LABELS] ?? provider;
  const src = embedSrc(provider, id);

  return (
    <figure className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      {src ? <Player provider={provider} id={id} src={src} title={title} url={url} /> : null}
      <figcaption className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm">
        <span className="font-semibold">{title}</span>
        <a href={url} target="_blank" rel="noopener" className="shrink-0 text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
          Open on {label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </figcaption>
    </figure>
  );
}

function Player({ provider, id, src, title, url }: { provider: string; id: string; src: string; title: string; url: string }) {
  const [playing, setPlaying] = useState(false);
  const frame = (className: string, extra?: string) => (
    <iframe
      src={extra ? `${src}${src.includes("?") ? "&" : "?"}${extra}` : src}
      title={title}
      loading="lazy"
      allow={ALLOW}
      allowFullScreen
      sandbox={SANDBOX}
      referrerPolicy="strict-origin-when-cross-origin"
      className={`block w-full border-0 ${className}`}
    />
  );

  if (provider === "youtube" || provider === "vimeo") {
    const tall = provider === "youtube" && url.includes("/shorts/");
    const shape = tall ? "aspect-[9/16]" : "aspect-video";
    if (playing) return frame(shape);
    return (
      <button
        type="button"
        onClick={() => setPlaying(true)}
        className={`group relative block w-full bg-[#111] ${shape}`}
        aria-label={`Play: ${title}`}
      >
        {provider === "youtube" && (
          // The still comes from YouTube's own image server, only once the card is near the screen.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
          />
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-black/70 text-white transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
      </button>
    );
  }

  if (provider === "instagram") {
    // Instagram's embed page sizes itself to the post; reels are taller than photos.
    const tall = url.includes("/reel/");
    return <div className="@container">{frame(tall ? "h-[calc(178cqw+120px)]" : "h-[calc(125cqw+170px)]")}</div>;
  }

  if (provider === "tiktok") {
    // TikTok's player doesn't draw its controls below 325 × 578.
    return <div className="mx-auto w-full max-w-[340px] bg-[#111]">{frame("aspect-[9/16] min-h-[578px]")}</div>;
  }

  if (provider === "spotify") {
    const compact = id.startsWith("track:") || id.startsWith("episode:");
    return frame(compact ? "h-[152px]" : "h-[352px]");
  }

  return null;
}
