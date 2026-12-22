# Council photo gallery

Production requires a dedicated private Vercel Blob store with BLOB_READ_WRITE_TOKEN, the existing MEMBER_AUTH_SECRET and an independent random GALLERY_ADMIN_PASSWORD (12–128 characters). Rotate the admin password in Vercel and redeploy to invalidate administrator sessions. Keep production storage credentials away from untrusted builds.

At /gallery, sign in as koc12906@gmail.com. Under Manage gallery access, compare each registration code with the member via a previously known phone number or in person before approval. Addresses are self-reported. Approved members can post immediately. Revoking blocks further private requests and uploads. Previously downloaded copies cannot be recalled.

The account index is intended for a small council. Passwords are salted and hashed with scrypt. Sessions expire after eight hours. There is no automated password recovery. Monitor Blob usage and apply Vercel firewall rate limits to POST /api/gallery for abuse protection. Each image must be JPEG, WebP or PNG up to 4 MB and 40 megapixels. Uploads are resized to 1800 pixels and re-encoded without EXIF metadata.

Run node gallery.test.mjs to check the gallery route with in-memory storage.
