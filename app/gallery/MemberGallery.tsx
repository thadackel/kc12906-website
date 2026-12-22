"use client";
import { useState, useEffect, FormEvent } from "react";
type Gallery = {
  code?: string;
  email?: string;
  approved: boolean;
  admin: boolean;
  more: boolean;
  audience: string;
  photos: { id: string; caption: string }[];
  members: { id: string; email: string; approved: boolean }[];
};
const button =
  "rounded-lg bg-[#082c54] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer";
const input =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 max-w-full";
async function load(view = "public", page = 0): Promise<Gallery> {
  const res = await fetch("/api/gallery?view=" + view + "&page=" + page, {
    cache: "no-store",
  });
  if (!res.ok) throw Error("Unable to load member photos.");
  return res.json();
}
export default function MemberGallery() {
  const [gallery, set] = useState<Gallery>();
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const [page, index] = useState(0);
  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) set(data);
      })
      .catch((e) => say(e.message));
    return () => {
      active = false;
    };
  }, []);
  async function run(
    action: string,
    form = new FormData(),
    view = gallery?.audience,
    next = 0,
  ) {
    wait(true);
    say("");
    try {
      if (action) {
        form.set("action", action);
        const res = await fetch("/api/gallery", {
          method: "POST",
          headers: { "x-gallery": "1" },
          body: form,
        });
        if (!res.ok) throw Error((await res.json()).error);
        if (action === "logout") set(undefined);
      }
      set(await load(view, next));
      index(next);
      if (action === "upload")
        say(
          view === "public"
            ? "Published for everyone."
            : "Shared with approved members.",
        );
      return true;
    } catch (e) {
      say(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!gallery?.approved)
      return void run(
        (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ||
          "login",
        form,
      );
    const view = String(form.get("audience"));
    if (
      view === "public" &&
      !confirm("Publish these photos for anyone to see?")
    )
      return;
    const files = form.getAll("photo") as File[];
    if (files.some((f) => f.size > 4000000)) {
      say("Each photo must be under 4 MB.");
      return;
    }
    const target = e.currentTarget;
    void (async () => {
      for (const file of files) {
        form.set("photo", file);
        if (!(await run("upload", form, view))) return;
      }
      target.reset();
    })();
  }
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-8 text-[#082c54]">
      <h2 className="text-2xl font-bold">Member photos</h2>
      <p role="status" className="my-3 font-medium">
        {busy ? "Working…" : message}
      </p>
      {gallery && (
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          {gallery.email ? (
            <div className="flex flex-wrap items-center gap-3">
              {gallery.email}
              <button
                className={button}
                onClick={() => run("logout", undefined, "public")}
              >
                Sign out
              </button>
              {!gallery.approved && (
                <p>
                  Share code {gallery.code} directly with the administrator for
                  approval. Refresh after approval.
                </p>
              )}
            </div>
          ) : (
            <>
              <p>
                Register or sign in by email. Once approved, you can view
                private photos and post to either gallery.
              </p>
              <form onSubmit={submit} className="flex flex-wrap gap-2">
                <input
                  className={input}
                  name="email"
                  type="email"
                  aria-label="Email address"
                  placeholder="Email address"
                  required
                />
                <input
                  className={input}
                  type="password"
                  name="password"
                  placeholder="Password (12+ characters)"
                  aria-label="Password"
                  required
                  minLength={12}
                  maxLength={128}
                />{" "}
                <button value="login" className={button}>
                  Sign in
                </button>
                <button value="register" className={button}>
                  Register
                </button>
              </form>
            </>
          )}
          {gallery.admin && (
            <details>
              <summary className="cursor-pointer font-bold">
                Manage gallery access
              </summary>
              <p>
                Confirm each registration code with the member using a known
                contact before approval. Email addresses are self-reported.
              </p>
              {gallery.members.length === 0 && <p>No registrations yet.</p>}
              {gallery.members.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap justify-between gap-2 border-b py-3"
                >
                  {m.email} · Code {m.id.slice(0, 8)}
                  <button
                    className={button}
                    onClick={() =>
                      run(m.approved ? "revoke" : "approve", idForm(m.id))
                    }
                  >
                    {m.approved ? "Revoke access" : "Approve"}
                  </button>
                </div>
              ))}
            </details>
          )}
          {gallery.approved && (
            <details>
              <summary className="cursor-pointer font-bold">
                Upload photos
              </summary>
              <form onSubmit={submit} className="mt-4 grid gap-3">
                <label>
                  JPEG, PNG or WebP · up to 4 MB each
                  <input
                    className="block max-w-full my-2 file:underline"
                    type="file"
                    name="photo"
                    multiple
                    required
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
                <input
                  className={input}
                  name="caption"
                  aria-label="Caption"
                  placeholder="Optional caption for this batch"
                  maxLength={150}
                />
                <select
                  className={input}
                  name="audience"
                  aria-label="Who can see these photos?"
                >
                  <option value="private">
                    Private · approved members only
                  </option>
                  <option value="public">Public · everyone</option>
                </select>
                <button className={button}>Publish immediately</button>
              </form>
            </details>
          )}
          <div className="flex gap-3">
            {(gallery.approved ? ["public", "private"] : ["public"]).map(
              (v) => (
                <button
                  key={v}
                  className={button + " capitalize aria-pressed:bg-[#895e16]"}
                  aria-pressed={gallery.audience === v}
                  onClick={() => run("", undefined, v)}
                >
                  {v} gallery
                </button>
              ),
            )}
          </div>
          {!gallery.photos.length && (
            <p>No {gallery.audience} member photos yet.</p>
          )}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.photos.map((p) => {
              const src = "/api/gallery?id=" + p.id;
              return (
                <figure key={p.id}>
                  <a href={src} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      loading="lazy"
                      className="aspect-[4/3] w-full rounded-xl object-cover"
                      alt={p.caption || "Council photo"}
                    />
                  </a>
                  <figcaption className="break-words py-2">
                    {p.caption}
                  </figcaption>
                  {gallery.admin && (
                    <button
                      onClick={() =>
                        confirm("Delete this photo permanently?") &&
                        run("remove", idForm(p.id))
                      }
                    >
                      Delete photo
                    </button>
                  )}
                </figure>
              );
            })}
          </div>
          {page > 0 && (
            <button
              className={button}
              onClick={() => run("", undefined, gallery.audience, page - 1)}
            >
              Previous
            </button>
          )}
          {gallery.more && (
            <button
              className={button}
              onClick={() => run("", undefined, gallery.audience, page + 1)}
            >
              Next
            </button>
          )}
        </fieldset>
      )}
    </section>
  );
}
function idForm(id: string) {
  const form = new FormData();
  form.set("id", id);
  return form;
}
