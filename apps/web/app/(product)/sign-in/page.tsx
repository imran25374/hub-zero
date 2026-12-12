import type { Metadata } from "next";

import { SignInForm } from "@/components/product/forms";
import { ProductBar } from "@/components/product/product-bar";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <ProductBar />
      <main id="content" className="mx-auto w-full max-w-md flex-1 px-6 py-12">
        <h1 className="font-serif text-3xl">Sign in</h1>
        <p className="mt-2 text-muted-foreground">During the private trial, accounts are made by invitation.</p>
        <div className="mt-8">
          <SignInForm />
        </div>
      </main>
    </>
  );
}
