import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HubBody, HubHero, MadeWith } from "@/components/product/hub-view";
import { getHubByUsername } from "@/lib/hub";

// Cache Components needs one param at build time; with no database at build it
// renders as not found. Every other hub renders on its first visit, then is cached.
export async function generateStaticParams() {
  return [{ username: "imran" }];
}

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const hub = await getHubByUsername(username);
  if (!hub) return { title: "No page here" };
  return {
    title: { absolute: hub.display_name },
    description: hub.identity_statement ?? undefined,
    openGraph: { title: hub.display_name, description: hub.identity_statement ?? undefined, images: hub.profile_image_url ? [hub.profile_image_url] : [] },
  };
}

/** A person's hub: the hero card, then their sections. Published hubs only (row-level security). */
export default async function HubPage({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const hub = await getHubByUsername(username);
  if (!hub) notFound();
  return (
    <>
      <HubHero hub={hub} />
      <HubBody hub={hub} />
      <MadeWith />
    </>
  );
}
