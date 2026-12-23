import { get, put, list, del } from "@vercel/blob";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import sharp from "sharp";

const derive = promisify(scrypt);
const adminEmail = "12906koc@gmail.com";
const session = "gallery_session";
const headers = { "Cache-Control": "private, no-store" };
const reply = (body: object, status = 200) =>
  Response.json(body, { headers, status });
const fail = (error: string, status = 400) => reply({ error }, status);
const access = "private";
const accounts = "gallery/accounts.json";
type Member = {
  id: string;
  email: string;
  salt: string;
  hash: string;
  approved: boolean;
  version: number;
};
const equal = (a: string, b: string) =>
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
const photoPattern =
  /^(public|private)\/[0-9]{13}-[a-f0-9]{32}-[A-Za-z0-9_-]{0,800}\.webp$/;

async function handle(req: Request) {
  const secret = process.env.MEMBER_AUTH_SECRET;
  const password = process.env.GALLERY_ADMIN_PASSWORD;
  if (!secret || !password || !process.env.BLOB_READ_WRITE_TOKEN)
    return fail("Gallery is unavailable.", 503);
  const sign = (value: string) =>
    createHmac("sha256", secret)
      .update("gallery-v1:" + value)
      .digest("hex");
  const params = new URL(req.url).searchParams;
  const photo = params.get("id");
  const post = req.method === "POST";
  if (post && req.headers.get("x-gallery") !== "1")
    return fail("Forbidden", 403);
  const jar = await cookies();
  const form = post ? await req.formData() : new FormData();
  const field = (key: string) => String(form.get(key) ?? "").trim();
  const action = field("action");
  if (action === "logout") {
    jar.delete(session);
    return reply({});
  }
  const [uid, until, mac] = (jar.get(session)?.value || "").split(".");
  const editing = action === "register" || action === "login";
  const snapshot =
    editing || uid ? await get(accounts, { access, useCache: false }) : null;
  const members: Member[] =
    snapshot?.statusCode === 200
      ? await new Response(snapshot.stream).json()
      : [];
  async function save() {
    // Conditional writes prevent one registration or approval overwriting another.
    await put(accounts, JSON.stringify(members), {
      access,
      addRandomSuffix: false,
      contentType: "application/json",
      ...(snapshot
        ? { allowOverwrite: true, ifMatch: snapshot.blob.etag }
        : {}),
    });
  }
  const admin = {
    id: "admin",
    email: adminEmail,
    approved: true,
    version: sign(adminEmail + ":" + password),
  };
  const lookup = (id: string) =>
    id === "admin" ? admin : members.find((m) => m.id === id);
  const candidate = lookup(uid);
  const user =
    candidate &&
    Number(until) > Date.now() &&
    mac &&
    equal(mac, sign([uid, until, candidate.version].join(".")))
      ? candidate
      : null;
  const approved = !!user?.approved;
  const isAdmin = user === admin;
  if (editing) {
    const email = field("email").toLowerCase();
    const pass = String(form.get("password") ?? "");
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      pass.length < 12 ||
      pass.length > 128
    )
      return fail("Enter an email and a password of 12–128 characters.");
    let account = members.find((m) => m.email === email);
    if (email === adminEmail) {
      if (action !== "login" || !equal(pass, password))
        return fail("Check your sign-in details.", 401);
    } else {
      const salt = account?.salt ?? randomBytes(16).toString("hex");
      const hash = ((await derive(pass, salt, 64)) as Buffer).toString("hex");
      if (action === "register") {
        if (account)
          return fail(
            "Already registered. Sign in or contact the administrator.",
          );
        account = {
          id: randomBytes(16).toString("hex"),
          email,
          salt,
          hash,
          approved: false,
          version: 1,
        };
        members.push(account);
        await save();
      } else if (!account || !equal(account.hash, hash))
        return fail("Check your sign-in details.", 401);
    }
    const identity = email === adminEmail ? admin : account!;
    const expiry = Date.now() + 28800000;
    const body = identity.id + "." + expiry;
    jar.set(session, body + "." + sign(body + "." + identity.version), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 28800,
    });
    return reply({});
  }
  if (!post) {
    if (photo) {
      if (
        !photoPattern.test(photo) ||
        (!approved && photo.startsWith("private/"))
      )
        return fail("Unavailable", 404);
      const result = await get("gallery/" + photo, { access, useCache: false });
      if (!result || result.statusCode !== 200) return fail("Unavailable", 404);
      return new Response(result.stream, {
        headers: {
          ...headers,
          "Content-Type": "image/webp",
          "Cross-Origin-Resource-Policy": "same-origin",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    const audience =
      approved && params.get("view") === "private" ? "private" : "public";
    const page = Math.max(0, parseInt(params.get("page") || "0") || 0);
    let cursor: string | undefined;
    let photos: { id: string; caption: string }[] = [];
    do {
      const batch = await list({
        prefix: "gallery/" + audience + "/",
        cursor,
        limit: 1000,
      });
      for (const blob of batch.blobs) {
        const id = blob.pathname.slice(8);
        if (photoPattern.test(id))
          photos.push({
            id,
            caption: Buffer.from(
              id.split("/")[1].slice(47, -5),
              "base64url",
            ).toString(),
          });
      }
      cursor = batch.cursor;
    } while (cursor && photos.length <= page * 12 + 12);
    photos = photos.slice(page * 12, page * 12 + 13);
    return reply({
      email: user?.email,
      code: user?.id.slice(0, 8),
      approved,
      admin: isAdmin,
      audience,
      photos: photos.slice(0, 12),
      more: photos.length > 12,
      members: isAdmin
        ? members.map(({ id, email, approved }) => ({ id, email, approved }))
        : [],
    });
  }
  if (!approved) return fail("Sign in with an approved account.", 403);
  if (isAdmin && (action === "approve" || action === "revoke")) {
    const member = members.find((m) => m.id === field("id"));
    if (!member) return fail("Member unavailable.");
    member.approved = action === "approve";
    if (!member.approved) member.version++;
    await save();
    return reply({});
  }
  if (isAdmin && action === "remove" && photoPattern.test(field("id"))) {
    await del("gallery/" + field("id"));
    return reply({});
  }
  const file = form.get("photo");
  const audience = field("audience");
  if (
    action !== "upload" ||
    !(file instanceof File) ||
    file.size > 4000000 ||
    !["public", "private"].includes(audience)
  )
    return fail("Choose a gallery and a photo under 4 MB.");
  const input = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 40000000,
  });
  const meta = await input.metadata().catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format))
    return fail("Choose a JPEG, PNG or WebP photo.");
  const bytes = await input
    .rotate()
    .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
    .webp()
    .toBuffer();
  const caption = Buffer.from(field("caption").slice(0, 150)).toString(
    "base64url",
  );
  const name = [
    9999999999999 - Date.now(),
    randomBytes(16).toString("hex"),
    caption,
  ].join("-");
  await put("gallery/" + audience + "/" + name + ".webp", bytes, {
    access,
    contentType: "image/webp",
    addRandomSuffix: false,
  });
  return reply({});
}
export async function GET(req: Request) {
  try {
    return await handle(req);
  } catch {
    return fail("Could not complete the request. Refresh and try again.", 503);
  }
}
export const POST = GET;
