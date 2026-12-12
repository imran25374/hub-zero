import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EditorView } from "@/components/product/editor-view";
import { ProductBar } from "@/components/product/product-bar";
import { domainForHub } from "@/lib/hub-domains";
import { myHub, requireAccount } from "@/lib/product";

export const metadata: Metadata = { title: "Your page" };

export default function EditPage() {
  return (
    <>
      <ProductBar signedIn />
      <main id="content" className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <Suspense fallback={<p className="text-muted-foreground">Loading your page…</p>}>
          <Editor />
        </Suspense>
      </main>
    </>
  );
}

async function Editor() {
  const account = await requireAccount();
  const hub = await myHub(account);
  if (!hub) redirect("/start");

  const ownDomain = domainForHub(hub.username);
  if (ownDomain) {
    return (
      <div className="space-y-3">
        <h1 className="font-serif text-3xl">{hub.display_name}</h1>
        <p className="text-muted-foreground">
          This sign-in runs the page at {ownDomain}. Editing a page that lives on its own domain comes later; sign in with a test account to try the editor.
        </p>
      </div>
    );
  }

  return <EditorView hub={hub} />;
}
