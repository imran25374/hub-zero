import Link from "next/link";

import { signOut } from "@/app/(product)/actions";
import { PRODUCT_NAME } from "@/lib/product";

/** The product's own top bar on the pages where people build their hub. */
export function ProductBar({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-4">
        <Link href={signedIn ? "/edit" : "/sign-in"} className="font-serif text-lg font-bold no-underline">
          {PRODUCT_NAME}
        </Link>
        {signedIn && (
          <form action={signOut}>
            <button type="submit" className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Sign out
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
