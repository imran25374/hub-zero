import { MadeWith } from "@/components/product/hub-view";

export default function HubNotFound() {
  return (
    <>
      <main id="content" className="mx-auto w-full max-w-3xl flex-1 px-6 py-24 text-center">
        <h1 className="font-serif text-3xl">No page here</h1>
        <p className="mt-4 text-lg text-muted-foreground">This name hasn&apos;t been claimed, or its page isn&apos;t public yet.</p>
      </main>
      <MadeWith />
    </>
  );
}
