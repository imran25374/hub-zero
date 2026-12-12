import Link from "next/link";

import { EMBED_LABELS } from "@workspace/lib/embeds";

import type { Hub } from "@/lib/hub";
import { hubPath, POSTS_SLUG } from "@/lib/product";

import { AddPostForm, CardForm, PublishForm, RemovePostButton, SocialsForm } from "./forms";
import { SocialMark } from "./social-icons";

const box = "rounded-xl border border-border bg-card p-5 sm:p-6";

/** The one-screen editor: publish switch, hero card, social accounts, posts. Phone first. */
export function EditorView({ hub }: { hub: Hub }) {
  const posts = hub.sections.find((section) => section.slug === POSTS_SLUG)?.links ?? [];
  const socialsText = hub.social_links.map((link) => link.url).join("\n");
  const path = hubPath(hub.username);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl">Your page</h1>
        <p className="mt-2 text-muted-foreground">
          <Link href={path} className="font-semibold text-foreground underline underline-offset-4 hover:text-primary">
            {path}
          </Link>
          {" · "}
          {hub.is_published ? "Public" : "Private: only you can see it while signed in here"}
        </p>
      </div>

      <section aria-labelledby="publish" className={box}>
        <h2 id="publish" className="font-serif text-xl">
          {hub.is_published ? "Your page is public" : "Your page is private"}
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          {hub.is_published ? "Anyone with the link can see it." : "Fill it in first. Visitors see a “No page here” notice until you make it public."}
        </p>
        <PublishForm isPublished={hub.is_published} />
      </section>

      <section aria-labelledby="card" className={box}>
        <h2 id="card" className="mb-4 font-serif text-xl">
          Hero Card
        </h2>
        <CardForm displayName={hub.display_name} statement={hub.identity_statement ?? ""} photo={hub.profile_image_url ?? ""} />
      </section>

      <section aria-labelledby="socials-heading" className={box}>
        <h2 id="socials-heading" className="mb-4 font-serif text-xl">
          Social Accounts
        </h2>
        {hub.social_links.length > 0 && (
          <ul className="mb-5 flex flex-wrap gap-2">
            {hub.social_links.map((link) => (
              <li key={link.url} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm">
                <SocialMark platform={link.platform} className="size-4" />
                <span className="font-semibold">{link.label}</span>
                {link.handle && link.platform !== "website" && <span className="text-muted-foreground">{link.handle}</span>}
              </li>
            ))}
          </ul>
        )}
        <SocialsForm saved={socialsText} />
      </section>

      <section aria-labelledby="posts-heading" className={box}>
        <h2 id="posts-heading" className="mb-4 font-serif text-xl">
          Posts
        </h2>
        <AddPostForm />
        {posts.length > 0 && (
          <ul className="mt-6 divide-y divide-border border-t border-border">
            {posts.map((post) => (
              <li key={post.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{post.title}</p>
                  <p className="text-sm text-muted-foreground">{EMBED_LABELS[post.embed_provider as keyof typeof EMBED_LABELS] ?? "Link"}</p>
                </div>
                <RemovePostButton id={post.id} title={post.title} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
