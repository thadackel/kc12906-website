import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { test } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const sharp = require("sharp");
const code = ts.transpileModule(
  fs.readFileSync("app/api/gallery/route.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  },
).outputText;
test("Vercel gallery registration, visibility and revocation", async () => {
  Object.assign(process.env, {
    BLOB_READ_WRITE_TOKEN: "mock",
    MEMBER_AUTH_SECRET: "mock",
    GALLERY_ADMIN_PASSWORD: "test-admin-password",
  });
  let cookie = "";
  const jar = {
    get: () => ({ value: cookie }),
    set: (_, v) => (cookie = v),
    delete: () => (cookie = ""),
  };
  const blobs = new Map();
  const storage = {
    get: (key) =>
      blobs.has(key)
        ? { statusCode: 200, stream: blobs.get(key), blob: { etag: "1" } }
        : null,
    put: (key, data) => blobs.set(key, data),
    del: (key) => blobs.delete(key),
    list: ({ prefix }) => ({
      blobs: [...blobs.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((pathname) => ({ pathname })),
    }),
  };
  const api = {};
  new Function("exports", "require", code)(api, (name) =>
    name === "next/headers"
      ? { cookies: () => jar }
      : name === "@vercel/blob"
        ? storage
        : require(name),
  );
  const url = "https://example.org/api/gallery";
  const get = (q = "") => api.GET(new Request(url + q));
  const read = async (q = "") => (await get(q)).json();
  async function post(action, fields = {}) {
    const body = new FormData();
    body.set("action", action);
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    return (
      await api.POST(
        new Request(url, {
          method: "POST",
          headers: { "x-gallery": "1" },
          body,
        }),
      )
    ).status;
  }
  const admin = {
    email: "12906koc@gmail.com",
    password: "test-admin-password",
  };
  const member = {
    email: "test@example.org",
    password: "test-member-password",
  };
  assert.equal(await post("register", admin), 401);
  assert.equal(await post("register", member), 200);
  const pending = cookie;
  assert.equal(await post("login", { ...admin, email: "koc12906@gmail.com" }), 401);
  assert.equal(await post("upload"), 403);
  assert.equal(await post("login", admin), 200);
  const root = cookie;
  assert.equal((await read()).admin, true);
  const { id } = (await read()).members[0];
  assert.equal(await post("approve", { id }), 200);
  cookie = pending;
  const photo = new Blob([
    await sharp({
      create: { width: 3, height: 3, channels: 3, background: "red" },
    })
      .png()
      .toBuffer(),
  ]);
  for (const audience of ["private", "public"])
    assert.equal(
      await post("upload", { photo, audience, caption: "Council event" }),
      200,
    );
  const hidden = (await read("?view=private")).photos[0];
  assert.equal(hidden.caption, "Council event");
  const link = "?id=" + hidden.id;
  assert.equal((await get(link)).status, 200);
  cookie = "";
  assert.equal((await get(link)).status, 404);
  assert.equal((await get("?id=" + (await read()).photos[0].id)).status, 200);
  cookie = root;
  assert.equal(await post("revoke", { id }), 200);
  cookie = pending;
  assert.equal((await get(link)).status, 404);
  assert.equal(await post("upload"), 403);
});
