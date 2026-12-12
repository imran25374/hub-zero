import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@workspace/lib/supabase/client";
import type { ProfileEntryKind, Tables } from "@workspace/lib/supabase/database.types";

/** The hub this site renders. LinkHub will route by username; Hub Zero has one. */
export const HUB_USERNAME = "imran";

export type HubLink = Tables<"links">;
export type ProfileEntry = Tables<"profile_entries">;
/**
 * links: the section's items. options: links with a parent_id, i.e. extra
 * buttons on one of those items (Kindle beside Paperback); see optionsFor().
 */
export type HubSection = Tables<"sections"> & {
  links: HubLink[];
  options: HubLink[];
  profile_entries: ProfileEntry[];
};
export type Hub = Tables<"hubs"> & { sections: HubSection[] };

const byOrder = (a: { order_index: number }, b: { order_index: number }) =>
  a.order_index - b.order_index;

/**
 * Everything the public site shows, in one query, cached for about a minute.
 * Row-level security already leaves out unpublished hubs, sections, links and
 * profile entries,
 * so a database edit appears on the site within about a minute, no redeploy.
 *
 * Returns null when Supabase is not configured or not reachable, so a build
 * without credentials still succeeds and pages show a notice instead.
 */
export async function getHub(): Promise<Hub | null> {
  return getHubByUsername(HUB_USERNAME);
}

/** The cache tag of one hub's public content; the editor expires it on save. */
export function hubTag(username: string): string {
  return `hub:${username}`;
}

/** The username rule of the database (constraint hubs_username_format). */
const USERNAME = /^[a-z0-9](?:[a-z0-9_-]{0,28}[a-z0-9])?$/;

/**
 * Any published hub by its username (Hub Zero is "imran"), shaped and cached
 * like getHub(). Tagged "hub" (every hub) and hub:<username> (this one).
 * An address that can't be a username is answered at once, without a query
 * or a cache entry.
 */
export async function getHubByUsername(username: string): Promise<Hub | null> {
  return USERNAME.test(username) ? loadHub(username) : null;
}

async function loadHub(username: string): Promise<Hub | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("hub", hubTag(username));

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("hubs")
      .select("*, sections(*, links(*), profile_entries(*))")
      .eq("username", username)
      .maybeSingle();

    if (error) {
      console.error("getHub:", error.message);
      return null;
    }
    if (!data) return null;

    return shapeHub(data);
  } catch (error) {
    console.error("getHub:", error instanceof Error ? error.message : error);
    return null;
  }
}

type HubRow = Tables<"hubs"> & {
  sections: (Tables<"sections"> & { links: HubLink[]; profile_entries: ProfileEntry[] })[];
};

/** Orders sections, links and entries, and splits links into items and options. */
export function shapeHub(data: HubRow): Hub {
  return {
    ...data,
    sections: [...data.sections]
      .sort(byOrder)
      .map((section) => {
        const links = [...section.links].sort(byOrder);
        return {
          ...section,
          links: links.filter((link) => !link.parent_id),
          options: links.filter((link) => link.parent_id),
          profile_entries: [...section.profile_entries].sort(byOrder),
        };
      }),
  };
}

export function findSection(hub: Hub | null, slug: string): HubSection | undefined {
  return hub?.sections.find((section) => section.slug === slug);
}

export function findLink(hub: Hub | null, id: string): HubLink | undefined {
  for (const section of hub?.sections ?? []) {
    const link = [...section.links, ...section.options].find((candidate) => candidate.id === id);
    if (link) return link;
  }
  return undefined;
}

/**
 * The extra buttons for an item, in order: links whose parent_id is the item
 * (e.g. Kindle beside Paperback). Only the Books layout shows them for now.
 */
export function optionsFor(section: HubSection, link: HubLink): HubLink[] {
  return section.options.filter((option) => option.parent_id === link.id);
}

/**
 * Tag on a link that belongs in a section's gift panel (Books: "gift the trilogy"
 * and the printable gift card) rather than in its list. Unpublish the links to
 * take the panel down after the season.
 */
export const GIFT_TAG = "gift";

export function isGift(link: HubLink): boolean {
  return link.tags.includes(GIFT_TAG);
}

/** Links gathered under their group_label, keeping the database order. */
export function groupLinks(links: HubLink[]): { label: string | null; links: HubLink[] }[] {
  const groups: { label: string | null; links: HubLink[] }[] = [];
  for (const link of links) {
    const last = groups.at(-1);
    if (last && last.label === link.group_label) last.links.push(link);
    else groups.push({ label: link.group_label, links: [link] });
  }
  return groups;
}

/** A group label as a path segment: "Kids and Family" → "kids-and-family". */
export function groupSlug(label: string): string {
  return label
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Layouts that show a section's links as the grouped list or grid (LinkList). */
export function usesLinkList(section: HubSection): boolean {
  return !["hero-split", "magazine-grid", "portfolio-mosaic"].includes(section.layout_id ?? "");
}

/**
 * The categories a section's links fall into, each with its own page
 * (/picks/beauty). Only a link-list section with two or more labelled groups
 * gets them; one group alone needs no sub-pages.
 */
export function categoriesOf(section: HubSection): { label: string; slug: string; links: HubLink[] }[] {
  if (!usesLinkList(section)) return [];
  const labelled = groupLinks(section.links).filter(
    (group): group is { label: string; links: HubLink[] } => Boolean(group.label),
  );
  if (labelled.length < 2) return [];
  // The same label can appear twice if the database order splits it; merge so each category has one page.
  const merged = new Map<string, { label: string; slug: string; links: HubLink[] }>();
  for (const group of labelled) {
    const slug = groupSlug(group.label);
    if (!slug) continue;
    const existing = merged.get(slug);
    if (existing) existing.links.push(...group.links);
    else merged.set(slug, { label: group.label, slug, links: [...group.links] });
  }
  return [...merged.values()];
}

/** Profile entries gathered under their group_label, keeping the database order. */
export function groupEntries(entries: ProfileEntry[]): { label: string | null; entries: ProfileEntry[] }[] {
  const groups: { label: string | null; entries: ProfileEntry[] }[] = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last && last.label === entry.group_label) last.entries.push(entry);
    else groups.push({ label: entry.group_label, entries: [entry] });
  }
  return groups;
}

/**
 * What an entry was published as: a video that plays on the page, a set of
 * panels to turn through, or a piece with (at most) one picture.
 */
export function mediaOf(entry: ProfileEntry): "video" | "gallery" | "image" {
  if (entry.video_url) return "video";
  if (entry.gallery_urls && entry.gallery_urls.length > 0 && entry.kind !== "thesis") return "gallery";
  return "image";
}

/** A video length as m:ss. */
export function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Whether a section stands on its own under a brand of its own (Studio Tools on
 * /picks): its pages carry the brand's band, with no menu back to the rest of the site.
 */
export function isStorefront(section: HubSection): section is HubSection & { brand_name: string } {
  return Boolean(section.brand_name?.trim());
}

/**
 * Whether a section is a profile page: a record with header lines in the sky
 * band. A writing page also keeps its pieces in profile_entries, but has no header.
 */
export function isProfilePage(section: HubSection): boolean {
  return section.profile_entries.some((entry) => entry.kind === "header");
}

/** The newest pieces of writing (publications, not the thesis), newest first. */
export function latestWriting(section: HubSection, count: number): ProfileEntry[] {
  return entriesOf(section, "publication")
    .filter((entry) => entry.image_url)
    .sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? ""))
    .slice(0, count);
}

/** Splits long-form text into paragraphs on blank lines. */
export function paragraphs(text: string | null): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/**
 * Where a section's "read more" link should go. A path on this site that
 * names a section only counts while that section is published; otherwise the
 * link falls back to the section's own page (so "Full profile" points to
 * /about until /profile is live).
 */
export function ctaHref(hub: Hub, section: HubSection): string {
  const href = section.cta_href;
  if (!href) return `/${section.slug}`;
  if (!href.startsWith("/")) return href;
  const slug = href.slice(1).split(/[/?#]/)[0];
  if (slug === "" || hub.sections.some((candidate) => candidate.slug === slug)) return href;
  return `/${section.slug}`;
}

/** Top-level entries of one kind, in order. Nested entries come from childrenOf. */
export function entriesOf(section: HubSection, kind: ProfileEntryKind): ProfileEntry[] {
  return section.profile_entries.filter((entry) => entry.kind === kind && !entry.parent_id);
}

/** Entries nested under another, such as appointments within an army career. */
export function childrenOf(section: HubSection, parent: ProfileEntry): ProfileEntry[] {
  return section.profile_entries.filter((entry) => entry.parent_id === parent.id);
}

/** The short name used in menus and tiles. */
export function navLabel(section: HubSection): string {
  return section.nav_label ?? section.title;
}

/**
 * An unlisted section: off the menu and off the home page, reachable only by its
 * link (Picks, for visitors arriving from Instagram or Pinterest). It stays out of
 * the sitemap and search results, so a search for the owner's name doesn't surface it.
 */
export function isUnlisted(section: HubSection): boolean {
  return section.show_in_nav === false && section.home_display === "hidden";
}

/**
 * Whether a section gets a menu entry. A Hero Split section shown in full on
 * the home page without a record of its own (the short About) lives there;
 * its menu entry would only lead to the same text again.
 */
export function inNav(section: HubSection): boolean {
  // Unlisted sections (show_in_nav = false) keep their page but stay off the menu.
  if (section.show_in_nav === false) return false;
  return !(
    section.home_display === "inline" &&
    section.layout_id === "hero-split" &&
    !section.form_provider &&
    section.profile_entries.length === 0
  );
}

export type TextBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "heading"; text: string };

/**
 * Reads an entry's plain-text body: blank lines separate paragraphs, lines
 * starting "- " are bullets, and a line starting "### " is a sub-heading.
 */
export function textBlocks(text: string | null): TextBlock[] {
  const blocks: TextBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (const raw of (text ?? "").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ type: "heading", text: line.slice(4).trim() });
    } else if (line.startsWith("- ")) {
      flush();
      const last = blocks.at(-1);
      if (last?.type === "list") last.items.push(line.slice(2).trim());
      else blocks.push({ type: "list", items: [line.slice(2).trim()] });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date column (yyyy-mm-dd) shown at the entry's precision: 2024, Dec 2024 or 3 Dec 2024. */
export function formatDate(date: string, precision: ProfileEntry["date_precision"]): string {
  const [year, month, day] = date.split("-").map(Number);
  if (precision === "year") return String(year);
  if (precision === "month") return `${MONTHS[month - 1]} ${year}`;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** An entry's period as text, e.g. "2017 – 2019", "Jul 2026 – present" or "2024". */
export function formatPeriod(entry: ProfileEntry): string | null {
  const start = entry.start_date && formatDate(entry.start_date, entry.date_precision);
  const end = entry.is_current
    ? "present"
    : entry.end_date && formatDate(entry.end_date, entry.date_precision);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end || null;
}
