import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ClaimForm } from "@/components/product/forms";
import { ProductBar } from "@/components/product/product-bar";
import { myHub, requireAccount } from "@/lib/product";

export const metadata: Metadata = { title: "Claim your name" };

export default function StartPage() {
  return (
    <>
      <ProductBar signedIn />
      <main id="content" className="mx-auto w-full max-w-md flex-1 px-6 py-12">
        <h1 className="font-serif text-3xl">Claim your name</h1>
        <p className="mt-2 text-muted-foreground">One address for everything you do. You can fill it in, and keep it private, before anyone sees it.</p>
        <div className="mt-8">
          <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
            <Claim />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function Claim() {
  const account = await requireAccount();
  if (await myHub(account)) redirect("/edit");
  return <ClaimForm />;
}
