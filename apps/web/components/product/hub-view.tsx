import Link from "next/link";

import { groupLinks, navLabel, type Hub, type HubLink, type HubSection } from "@/lib/hub";
import { hubPath, PRODUCT_NAME } from "@/lib/product";

import { EmbedCard } from "./embed-card";
import { SocialRow } from "./social-icons";

/**
 * The hero card: who this is, in one look. The person's photo, name, one line
 * about them and their social accounts. Every hub opens with it (principle 3:
 * hero card first, then the ventures).
 */
export function HubHero({ hub }: { hub: Hub }) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-14 pb-10 text-center sm:pt-20">
        {hub.profile_image_url ? (
          // A person's own photo, at any https address until uploads arrive (Sprint 2).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hub.profile_image_url}
            alt={`Photo of ${hub.display_name}`}
            width={144}
            height={144}
            referrerPolicy="no-referrer"
            className="size-28 rounded-full border border-border object-cover sm:size-36"
          />
        ) : (
          <span aria-hidden="true" className="flex size-28 items-center justify-center rounded-full bg-secondary font-serif text-4xl text-primary sm:size-36">
            {initials(hub.display_name)}
          </span>
        )}
        <h1 className="mt-6 font-serif text-3xl leading-tight sm:text-4xl">{hub.display_name}</h1>
        {hub.identity_statement && (
          <p className="mt-3 max-w-[34em] text-lg leading-snug text-muted-foreground">{hub.identity_statement}</p>
        )}
        <SocialRow links={hub.social_links} className="mt-6 justify-center" />
      </div>
    </header>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/** A section's items: posts as players, everything else as a card that leads out. */
export function SectionItems({ links }: { links: HubLink[] }) {
  return (
    <div className="space-y-10">
      {groupLinks(links).map((group, index) => (
        <div key={`${group.label}-${index}`}>
          {group.label && <h3 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{group.label}</h3>}
          {/* Columns rather than a grid: a tall reel beside a short track leaves no hole. */}
          <ul className="gap-6 sm:columns-2">
            {group.links.map((link) => (
              <li key={link.id} className="mb-6 break-inside-avoid">
                {link.embed_provider && link.embed_id ? (
                  <EmbedCard provider={link.embed_provider} id={link.embed_id} title={link.title} url={link.url} />
                ) : (
                  <a
                    href={link.url}
                    target="_blank"
                    rel={link.is_affiliate ? "sponsored noopener" : "noopener"}
                    className="block rounded-xl border border-border bg-card px-5 py-4 transition-colors hover:border-primary"
                  >
                    <span className="font-semibold">{link.title}</span>
                    {link.is_affiliate && link.disclosure_line && (
                      <span className="ml-2 text-sm text-muted-foreground">{link.disclosure_line}</span>
                    )}
                    {link.description && <span className="mt-1 block text-sm text-muted-foreground">{link.description}</span>}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Below the hero: sections marked "inline" in full, in order, then one tile
 * per remaining section, each leading to its own page (the drill-down).
 */
export function HubBody({ hub }: { hub: Hub }) {
  const inline = hub.sections.filter((section) => section.home_display === "inline" && section.links.length > 0);
  const tiles = hub.sections.filter((section) => section.home_display === "tile");
  if (inline.length === 0 && tiles.length === 0) {
    return (
      <main id="content" className="mx-auto w-full max-w-3xl flex-1 px-6 py-16 text-center text-muted-foreground">
        Nothing here yet.
      </main>
    );
  }
  return (
    <main id="content" className="mx-auto w-full max-w-5xl flex-1 space-y-16 px-6 py-14">
      {inline.map((section) => (
        <section key={section.id} aria-labelledby={`s-${section.id}`}>
          <h2 id={`s-${section.id}`} className="mb-6 font-serif text-2xl">
            {section.title}
          </h2>
          <SectionItems links={section.links} />
        </section>
      ))}
      {tiles.length > 0 && <SectionTileGrid hub={hub} sections={tiles} />}
    </main>
  );
}

function SectionTileGrid({ hub, sections }: { hub: Hub; sections: HubSection[] }) {
  return (
    <nav aria-label="Sections">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((section) => (
          <li key={section.id}>
            <Link
              href={hubPath(hub.username, section.slug)}
              className="group block h-full overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary"
            >
              {section.icon_image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={section.icon_image_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[16/10] w-full object-cover" />
              )}
              <span className="block px-5 py-4">
                <span className="block font-serif text-xl group-hover:text-primary">{navLabel(section)}</span>
                {section.description && <span className="mt-1 block text-sm text-muted-foreground">{section.description}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The free tier's small badge (spec §6), on every public hub. */
export function MadeWith() {
  return (
    <footer className="border-t border-border py-8 text-center text-[0.8125rem] text-muted-foreground">
      Made with {PRODUCT_NAME}
    </footer>
  );
}
