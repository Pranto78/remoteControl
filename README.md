# remoteControl

Private admin for the portfolio (`../OptimalMD`). Edits text, images, theme colors, skills,
projects, education and the AI's knowledge. Saves go to MongoDB and the portfolio refreshes instantly.

## Local vs live

Switch with two flags in `.env` (same in both apps):

| Flags | Database | Portfolio it refreshes |
|---|---|---|
| `LOCAL=true` `LIVE=false` | `portfolio_dev` | `LOCAL_URL` (http://localhost:3000) |
| `LOCAL=false` `LIVE=true` | `portfolio` | `LIVE_URL` (https://fahim-shahriyar.vercel.app) |

Restart `npm run dev` after changing them. The pill at the top of every page shows Local or Live.

## Run locally

1. In **both** `OptimalMD/.env` and `remoteControl/.env`, replace `<db_username>` / `<db_password>`
   in `MONGODB_URI`. `CONTROL_SECRET` is already the same in both.
2. In `remoteControl/.env`, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters).
3. Start the portfolio: `cd OptimalMD && npm run dev` (port 3000).
4. Start the admin: `cd remoteControl && npm run dev` (port 3001), then open http://localhost:3001.
5. The first login creates the admin in the database. To change the password later, edit `.env`
   and run `npm run seed:admin`.

## Deploy (Vercel)

1. New Vercel project from this folder.
2. Environment variables (Production): `LOCAL=false`, `LIVE=true`, `MONGODB_URI`, `LIVE_URL=https://fahim-shahriyar.vercel.app`,
   `CONTROL_SECRET` (same as the portfolio), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
3. In the **portfolio's** Vercel project add `LOCAL=false`, `LIVE=true`, `MONGODB_URI` and the same `CONTROL_SECRET`, then redeploy it.
4. MongoDB Atlas → Network Access: allow `0.0.0.0/0` (Vercel has no fixed IPs; access is still password-protected).

Random value: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## Account & panel appearance

Click the avatar (top right) → **Profile** (display name), **Change password**, **Panel appearance**.

- The password change needs the current password and is stored bcrypt-hashed in `admins`.
  `npm run seed:admin` resets it to the `.env` password.
- **Panel appearance** is the look of this admin only (not the portfolio): name, tagline, logo and
  colors (primary, secondary, sidebar gradient, sidebar active). Saved in the `panel_settings`
  collection and applied to every page, including the login screen and the browser tab icon.
- `/api/panel/logo` is public on purpose so the login page can show the logo. It only ever serves the
  logo currently set; all other media stays behind the login.

## How content works

- Each section is one document in the `content` collection; the last 20 versions are kept in `content_history`.
- Anything never saved falls back to the hardcoded data in `OptimalMD/data/*.ts` (served via `/api/control/defaults`).
- "Reset to original" deletes a section's document, so it falls back to the code again.
- Images are stored in the `media` collection and served from `/api/media/<id>` by both apps.
- `lib/content/types.ts`, `lib/content/merge.ts` and `lib/icons.ts` are copies of the portfolio's files. Keep them in sync.
