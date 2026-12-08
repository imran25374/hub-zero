import Image from "next/image";
import Link from "next/link";

import type { HubSection } from "@/lib/hub";

/**
 * The band that opens a branded section's pages (Studio Tools on /picks) in
 * place of the sky band: the brand's logo and name, then the page's own
 * opening. It carries no site menu and no portrait, so a visitor has no way
 * from here to the rest of the site. data-storefront also hides the footer's
 * personal contact line (see globals.css).
 */
export function StoreBand({
  section,
  children,
}: {
  section: HubSection & { brand_name: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="store-band" data-storefront>
      <div className="mx-auto flex max-w-6xl items-center px-6 py-5">
        <Link
          href={`/${section.slug}`}
          className="flex items-center gap-3 text-[1.25rem] font-bold tracking-[0.01em] text-white no-underline"
        >
          {section.brand_logo_url && (
            <Image
              src={section.brand_logo_url}
              alt=""
              width={88}
              height={88}
              priority
              className="store-logo size-11"
            />
          )}
          {section.brand_name}
        </Link>
      </div>
      {children && <div className="mx-auto w-full max-w-6xl px-6 pt-8 pb-12 sm:pt-12 sm:pb-14">{children}</div>}
    </header>
  );
}

/** The page title inside the brand band. */
export function StoreTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.01em] text-white">
      {children}
    </h1>
  );
}

/** A line under the brand band's title. */
export function StoreLead({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-white/80 sm:text-lg">{children}</p>;
}
