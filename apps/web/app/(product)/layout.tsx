import type { Metadata } from "next";

import { PRODUCT_NAME } from "@/lib/product";

// The LinkHub product: people's own hubs (/u/<username>) and the pages they
// build them with (/sign-in, /start, /edit). Kept out of search engines until
// the public launch. The root layout leaves Hub Zero's footer off these pages
// (components/hub-zero-only.tsx); the titles below replace Hub Zero's.
export const metadata: Metadata = {
  title: { absolute: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  openGraph: { type: "website", siteName: PRODUCT_NAME },
  robots: { index: false, follow: false },
};

export default function ProductLayout({ children }: LayoutProps<"/">) {
  return children;
}
