import { hasMemberSession } from "@/lib/member-auth";
import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(request: Request) {
  if (!(await hasMemberSession())) {
    return Response.redirect(new URL("/members/login", request.url));
  }

  const key = process.env.MINUTES_2026_12_KEY;
  if (!key) return new Response("Document unavailable", { status: 503 });

  const file = path.join(process.cwd(), "private/member-documents/meeting-minutes-2026-12-08.enc");
  const data = Buffer.from(await readFile(file, "utf8"), "base64");
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(-16));
  const pdf = Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'inline; filename="Council-Meeting-Minutes-2026-12-08.pdf"',
      "Content-Type": "application/pdf",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
