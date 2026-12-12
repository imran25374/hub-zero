"use client";

import { useSelectedLayoutSegment } from "next/navigation";

/**
 * Shows its children everywhere except on the LinkHub product's pages
 * (app/(product): people's hubs and the editor). The root layout wraps Hub
 * Zero's footer in it, so the Associates statement and Imran's address stay on
 * every Hub Zero page, as before, and never appear on someone else's hub.
 */
export function HubZeroOnly({ children }: { children: React.ReactNode }) {
  const segment = useSelectedLayoutSegment();
  return segment === "(product)" ? null : children;
}
