import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MadeWith, SectionItems } from "@/components/product/hub-view";
import { findSection, getHubByUsername } from "@/lib/hub";
import { hubPath } from "@/lib/product";

export async function generateStaticParams() {
  return [{ username: "imran", section: "books" }];
}

export async function generateMetadata({ params }: PageProps<"/u/[username]/[section]">): Promise<Metadata> {
  const { username, section: slug } = await params;
  const hub = await getHubByUsername(username);
  const section = findSection(hub, slug);
  if (!hub || !section) return {};
  return { title: { absolute: `${section.title} · ${hub.display_name}` }, description: section.description ?? undefined };
}

/** One venture's page: a way back to the hero card, then everything in the section. */
export default async function HubSectionPage({ params }: PageProps<"/u/[username]/[section]">) {
  const { username, section: slug } = await params;
  const hub = await getHubByUsername(username);
  const section = findSection(hub, slug);
  if (!hub || !section) notFound();
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-5xl px-6 pt-8 pb-8">
          <Link href={hubPath(hub.username)} className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
            ← {hub.display_name}
          </Link>
          <h1 className="mt-4 font-serif text-3xl sm:text-4xl">{section.title}</h1>
          {section.description && <p className="mt-2 max-w-[36em] text-lg text-muted-foreground">{section.description}</p>}
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        {section.links.length > 0 ? <SectionItems links={section.links} /> : <p className="text-muted-foreground">Nothing here yet.</p>}
      </main>
      <MadeWith />
    </>
  );
}
