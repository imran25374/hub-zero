"use client";

import { useActionState, useState } from "react";

import {
  addPost,
  claimHub,
  removePost,
  saveCard,
  saveSocials,
  setPublished,
  signIn,
  type FormState,
} from "@/app/(product)/actions";

const button =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60";
export const primaryButton = `${button} bg-primary text-primary-foreground hover:bg-horizon-glow`;
export const quietButton = `${button} border border-border bg-card text-foreground hover:border-primary/50 hover:text-primary`;
const input = "mt-1.5 block w-full rounded-md border border-input bg-card px-3 py-2.5 text-base";
const label = "block text-sm font-semibold";
const hint = "mt-1 text-sm text-muted-foreground";

function Result({ state }: { state: FormState }) {
  return (
    <div aria-live="polite" className="min-h-5 text-sm">
      {state.error ? <p className="font-semibold text-[#9b3424]">{state.error}</p> : state.done ? <p className="text-muted-foreground">{state.done}</p> : null}
      {state.problems && state.problems.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[#9b3424]">
          {state.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="email" className={label}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </div>
      <div>
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function ClaimForm() {
  const [state, action, pending] = useActionState(claimHub, {});
  const [name, setName] = useState("");
  const preview = name.trim().toLowerCase() || "yourname";
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="username" className={label}>
          Your address
        </label>
        <p className={hint}>Lowercase letters, numbers, - or _. This is the name in your link; choose carefully.</p>
        <input
          id="username"
          name="username"
          required
          maxLength={30}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setName(e.currentTarget.value)}
          className={input}
        />
        <p className="mt-2 text-sm">
          Your page: <span className="font-semibold">/u/{preview}</span>
        </p>
      </div>
      <div>
        <label htmlFor="display_name" className={label}>
          Your name, as visitors see it
        </label>
        <input id="display_name" name="display_name" required maxLength={80} autoComplete="name" className={input} />
      </div>
      <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
        {pending ? "Claiming…" : "Claim this name"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function CardForm({ displayName, statement, photo }: { displayName: string; statement: string; photo: string }) {
  const [state, action, pending] = useActionState(saveCard, {});
  const [length, setLength] = useState(statement.length);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="display_name" className={label}>
          Name
        </label>
        <input id="display_name" name="display_name" defaultValue={displayName} required maxLength={80} className={input} />
      </div>
      <div>
        <label htmlFor="identity_statement" className={label}>
          One line about you
        </label>
        <textarea
          id="identity_statement"
          name="identity_statement"
          defaultValue={statement}
          rows={3}
          maxLength={160}
          onChange={(e) => setLength(e.currentTarget.value.length)}
          className={input}
        />
        <p className={`text-right text-xs tabular-nums ${length > 150 ? "text-[#9b3424]" : "text-muted-foreground"}`}>{length} of 160</p>
      </div>
      <div>
        <label htmlFor="profile_image_url" className={label}>
          Photo address
        </label>
        <p className={hint}>An https address of your photo for now. Uploading from your phone comes in the next update.</p>
        <input id="profile_image_url" name="profile_image_url" type="url" defaultValue={photo} placeholder="https://" className={input} />
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function SocialsForm({ saved }: { saved: string }) {
  const [state, action, pending] = useActionState(saveSocials, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="socials" className={label}>
          Your accounts, one per line
        </label>
        <p className={hint}>
          Paste the address (instagram.com/yourname), or write the platform and your name (tiktok @yourname, whatsapp +92 300 1234567).
        </p>
        <textarea
          key={state.text === undefined ? saved : "unsaved"}
          id="socials"
          name="socials"
          defaultValue={state.text ?? saved}
          rows={6}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={`${input} font-mono text-sm`}
        />
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Saving…" : "Save accounts"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function AddPostForm() {
  const [state, action, pending] = useActionState(addPost, {});
  return (
    <form action={action} className="space-y-3">
      <label htmlFor="post-url" className={label}>
        Add a post
      </label>
      <p className={hint}>Paste the address of one public Instagram post or reel, YouTube video, TikTok video, Vimeo video or Spotify track.</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          key={state.text === undefined ? "empty" : `kept-${state.text}`}
          id="post-url"
          name="url"
          type="url"
          inputMode="url"
          defaultValue={state.text ?? ""}
          placeholder="https://www.instagram.com/reel/…"
          className={`${input} mt-0 sm:flex-1`}
        />
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

export function RemovePostButton({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(removePost, {});
  return (
    <form action={action} className="shrink-0 text-right">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className={quietButton} aria-label={`Remove ${title}`}>
        {pending ? "Removing…" : "Remove"}
      </button>
      {state.error && <p className="mt-1 text-xs font-semibold text-[#9b3424]">{state.error}</p>}
    </form>
  );
}

export function PublishForm({ isPublished }: { isPublished: boolean }) {
  const [state, action, pending] = useActionState(setPublished, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="publish" value={isPublished ? "false" : "true"} />
      <button type="submit" disabled={pending} className={isPublished ? quietButton : primaryButton}>
        {pending ? "Saving…" : isPublished ? "Hide my page" : "Make my page public"}
      </button>
      <Result state={state} />
    </form>
  );
}
