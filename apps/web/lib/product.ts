import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createUserClient } from "@workspace/lib/supabase/user";

import { shapeHub, type Hub } from "./hub";

/** Working name until the product name is chosen (an open decision, due December). One place to change. */
export const PRODUCT_NAME = "LinkHub";

/** Where a hub is seen in the product. A product domain arrives with the name; until then, /u/<username>. */
export function hubPath(username: string, section?: string): string {
  return section ? `/u/${username}/${section}` : `/u/${username}`;
}

/** The slug of the section the editor's "Posts" box writes to. */
export const POSTS_SLUG = "posts";

/** A Supabase client acting as the signed-in person: row-level security decides what it can read and change. */
export async function accountClient() {
  const store = await cookies();
  return createUserClient({
    getAll: () => store.getAll(),
    setAll(list) {
      // Pages cannot set cookies (the proxy refreshes the session before they
      // render); server actions can, so a refresh during an action is kept.
      try {
        for (const { name, value, options } of list) store.set(name, value, options);
      } catch {}
    },
  });
}

export type Account = Awaited<ReturnType<typeof requireAccount>>;

/** The signed-in person, or a redirect to sign-in. Every product page and action starts here. */
export async function requireAccount() {
  const db = await accountClient();
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/sign-in");
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;
  return { db, userId, email };
}

/**
 * The hub this person runs, published or not, with every section and link
 * (row-level security shows a member their own drafts). Null when they have
 * none yet. Not cached: the editor always shows the latest state.
 */
export async function myHub(account: Account): Promise<Hub | null> {
  const { data: membership } = await account.db
    .from("hub_members")
    .select("hub_id")
    .eq("user_id", account.userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!membership) return null;

  const { data, error } = await account.db
    .from("hubs")
    .select("*, sections(*, links(*), profile_entries(*))")
    .eq("id", membership.hub_id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load your page: ${error.message}`);
  return data ? shapeHub(data) : null;
}

/** A database error as a sentence for the person. claim_hub's own messages are already written for them. */
export function explain(error: { code?: string; message: string }): string {
  if (error.code === "P0001") return error.message;
  if (error.code === "42501" || /row-level security/.test(error.message)) return "You can't change that page.";
  if (error.code === "23505") return "That's already in use. Try another.";
  if (error.code === "23514") return "Something in that isn't allowed. Check the addresses start with https://.";
  return `That didn't save: ${error.message}`;
}
