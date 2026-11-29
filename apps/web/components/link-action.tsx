import type { HubLink } from "@/lib/hub";

/** The button text: the link's own cta_label, or one worded from its URL. */
function actionLabel(link: HubLink): string {
  if (link.cta_label) return link.cta_label;
  return labelFromUrl(link.url);
}

function labelFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (/(^|\.)amazon\./.test(host)) {
      // Amazon's add-to-cart link (ASIN.1, ASIN.2, …): Amazon asks the buyer to confirm first.
      if (parsed.pathname.includes("/cart/add")) {
        const items = [...parsed.searchParams.keys()].filter((key) => /^ASIN\.\d+$/i.test(key)).length;
        return items > 1 ? `Add all ${items} to Amazon cart` : "Add to Amazon cart";
      }
      return "Buy on Amazon";
    }
    if (/\.pdf$/i.test(parsed.pathname)) return "Download the PDF";
    return `Visit ${host}`;
  } catch {
    return "Open link";
  }
}

type Variant = "solid" | "outline";

/**
 * One button. It goes through /go/<id> so the click is counted. The outline
 * variant is for a second, quieter button beside a main one.
 */
function ActionButton({ link, compact, variant }: { link: HubLink; compact: boolean; variant: Variant }) {
  const look =
    variant === "outline"
      ? "border border-primary text-primary hover:bg-secondary"
      : "bg-primary text-primary-foreground hover:bg-horizon-glow";
  return (
    <a
      href={`/go/${link.id}`}
      target="_blank"
      rel={link.is_affiliate ? "sponsored noopener" : "noopener"}
      className={`inline-flex items-center rounded-[3px] py-2 leading-snug font-semibold transition-colors ${look} ${
        compact ? "min-h-10 px-4 text-[0.8125rem]" : "min-h-11 px-[18px] text-sm"
      }`}
    >
      {actionLabel(link)}
      <span className="sr-only">
        {" "}
        for {link.title} (opens in a new tab)
      </span>
    </a>
  );
}

/** The disclosures of the affiliate links among these, each wording once. */
function Disclosures({ links }: { links: HubLink[] }) {
  const lines = [...new Set(links.filter((link) => link.is_affiliate && link.disclosure_line).map((link) => link.disclosure_line))];
  return lines.map((line) => (
    <span key={line} className="text-xs text-muted-foreground">
      {line}
    </span>
  ));
}

/**
 * The button for a link, with its disclosure ("(paid link)") beside it when it
 * is an affiliate link.
 */
export function LinkAction({
  link,
  compact = false,
  variant = "solid",
}: {
  link: HubLink;
  compact?: boolean;
  variant?: Variant;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <ActionButton link={link} compact={compact} variant={variant} />
      <Disclosures links={[link]} />
    </div>
  );
}

/**
 * A link's button followed by its options' buttons (e.g. Paperback, then
 * Kindle): the first solid, the rest outlined, and the disclosure shown once
 * after them all. With no options it is the same as LinkAction.
 */
export function LinkActions({ link, options, compact = false }: { link: HubLink; options: HubLink[]; compact?: boolean }) {
  const all = [link, ...options];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {all.map((each, index) => (
        <ActionButton key={each.id} link={each} compact={compact} variant={index === 0 ? "solid" : "outline"} />
      ))}
      <Disclosures links={all} />
    </div>
  );
}
