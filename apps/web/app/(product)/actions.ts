"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { oembedEndpoint, parseEmbed } from "@workspace/lib/embeds";
import { parseSocials } from "@workspace/lib/socials";
import type { SocialLink } from "@workspace/lib/supabase/database.types";

import { hubTag, type Hub } from "@/lib/hub";
import { domainForHub } from "@/lib/hub-domains";
import { accountClient, explain, myHub, POSTS_SLUG, requireAccount, type Account } from "@/lib/product";

export type FormState = { error?: string; done?: string; problems?: string[]; text?: string };

/** Most posts a hub shows in Sprint 1; the editor for sections (Sprint 2) lifts it. */
const MAX_POSTS = 24;
const MAX_SOCIALS = 20;

// ---------------------------------------------------------------------------
// Signing in and out. Accounts are made by hand during the private trial
// (public sign-up is off in Supabase), so there is no sign-up form.
// ---------------------------------------------------------------------------

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const db = await accountClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.code === "invalid_credentials" ? "That email and password don't match." : `Sign-in failed: ${error.message}` };
  }
  redirect("/edit");
}

export async function signOut(): Promise<void> {
  const db = await accountClient();
  await db.auth.signOut();
  redirect("/sign-in");
}

// ---------------------------------------------------------------------------
// Claiming a name
// ---------------------------------------------------------------------------

export async function claimHub(_: FormState, form: FormData): Promise<FormState> {
  const account = await requireAccount();
  const username = String(form.get("username") ?? "");
  const displayName = String(form.get("display_name") ?? "");
  const { error } = await account.db.rpc("claim_hub", { p_username: username, p_display_name: displayName });
  if (error) return { error: explain(error) };
  redirect("/edit");
}

// ---------------------------------------------------------------------------
// The editor. Each action works on the signed-in person's own hub; row-level
// security refuses anything else even if a request is forged.
// ---------------------------------------------------------------------------

/** The person's hub, if it can be edited here. Hubs with their own domain (Hub Zero) are edited elsewhere for now. */
async function editableHub(): Promise<{ account: Account; hub: Hub } | { error: string }> {
  const account = await requireAccount();
  const hub = await myHub(account);
  if (!hub) return { error: "Claim your name first." };
  if (domainForHub(hub.username)) return { error: "This page lives on its own domain and isn't edited here yet." };
  return { account, hub };
}

function saved(hub: Hub, done: string): FormState {
  updateTag(hubTag(hub.username));
  refresh();
  return { done };
}

export async function saveCard(_: FormState, form: FormData): Promise<FormState> {
  const found = await editableHub();
  if ("error" in found) return { error: found.error };
  const { account, hub } = found;

  const displayName = String(form.get("display_name") ?? "").trim();
  const statement = String(form.get("identity_statement") ?? "").trim();
  const photo = String(form.get("profile_image_url") ?? "").trim();
  if (!displayName) return { error: "Your name can't be empty." };
  if (displayName.length > 80) return { error: "Keep your name to 80 characters." };
  if (statement.length > 160) return { error: "Keep the line about you to 160 characters." };
  if (photo && !/^https:\/\/\S+$/.test(photo)) return { error: "The photo address must start with https://." };

  const { error } = await account.db
    .from("hubs")
    .update({ display_name: displayName, identity_statement: statement || null, profile_image_url: photo || null })
    .eq("id", hub.id);
  if (error) return { error: explain(error) };
  return saved(hub, "Saved.");
}

export async function saveSocials(_: FormState, form: FormData): Promise<FormState> {
  const found = await editableHub();
  if ("error" in found) return { error: found.error };
  const { account, hub } = found;

  const text = String(form.get("socials") ?? "");
  const { entries, errors } = parseSocials(text);
  if (errors.length > 0) return { error: "Nothing saved yet. Fix these lines, then save again:", problems: errors, text };
  if (entries.length > MAX_SOCIALS) return { error: `Up to ${MAX_SOCIALS} accounts.`, text };

  const socialLinks: SocialLink[] = entries.map(({ label, url, platform, handle }) => ({ label, url, platform, handle }));
  const { error } = await account.db.from("hubs").update({ social_links: socialLinks }).eq("id", hub.id);
  if (error) return { error: explain(error), text };
  return saved(hub, entries.length === 1 ? "Saved 1 account." : `Saved ${entries.length} accounts.`);
}

/** The post's title from the provider's oEmbed, if it answers within 3 seconds; it also shows the post is public. */
async function oembedTitle(endpoint: string): Promise<string | null> {
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(3000), headers: { accept: "application/json" } });
    if (!response.ok) return null;
    const body = (await response.json()) as { title?: unknown };
    const title = typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
    return title ? (title.length > 120 ? `${title.slice(0, 117)}…` : title) : null;
  } catch {
    return null;
  }
}

export async function addPost(_: FormState, form: FormData): Promise<FormState> {
  const found = await editableHub();
  if ("error" in found) return { error: found.error };
  const { account, hub } = found;

  const input = String(form.get("url") ?? "").trim();
  if (!input) return { error: "Paste a post's address." };
  const target = parseEmbed(input);
  if (!target) {
    return {
      error: "That isn't a post we can show yet. Paste the address of one Instagram post or reel, YouTube video, TikTok video, Vimeo video or Spotify track.",
      text: input,
    };
  }

  let section = hub.sections.find((candidate) => candidate.slug === POSTS_SLUG);
  if (!section) {
    const { data, error } = await account.db
      .from("sections")
      .insert({ hub_id: hub.id, slug: POSTS_SLUG, title: "Posts", layout_id: "portfolio-mosaic", home_display: "inline", order_index: 0 })
      .select("*")
      .single();
    if (error) return { error: explain(error), text: input };
    section = { ...data, links: [], options: [], profile_entries: [] };
  }

  if (section.links.length >= MAX_POSTS) return { error: `Up to ${MAX_POSTS} posts for now. Remove one first.`, text: input };
  if (section.links.some((link) => link.embed_provider === target.provider && link.embed_id === target.id)) {
    return { error: "That post is already on your page.", text: input };
  }

  const title = (await oembedTitle(oembedEndpoint(target))) ?? target.title;
  const order = Math.max(-1, ...section.links.map((link) => link.order_index)) + 1;
  const { error } = await account.db.from("links").insert({
    section_id: section.id,
    title,
    url: target.url,
    embed_provider: target.provider,
    embed_id: target.id,
    order_index: order,
  });
  if (error) return { error: explain(error), text: input };
  return saved(hub, `Added: ${title}`);
}

export async function removePost(_: FormState, form: FormData): Promise<FormState> {
  const found = await editableHub();
  if ("error" in found) return { error: found.error };
  const { account, hub } = found;

  const id = String(form.get("id") ?? "");
  const { data, error } = await account.db.from("links").delete().eq("id", id).select("id");
  if (error) return { error: explain(error) };
  if (!data?.length) return { error: "That post isn't on your page." };
  return saved(hub, "Removed.");
}

export async function setPublished(_: FormState, form: FormData): Promise<FormState> {
  const found = await editableHub();
  if ("error" in found) return { error: found.error };
  const { account, hub } = found;

  const publish = form.get("publish") === "true";
  const { error } = await account.db.from("hubs").update({ is_published: publish }).eq("id", hub.id);
  if (error) return { error: explain(error) };
  return saved(hub, publish ? "Your page is public." : "Your page is hidden again.");
}
