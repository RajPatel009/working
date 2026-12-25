# Deploying `jsr` (100% Free Tier Setup)

Everything runs on free plans at ~100 visits/day in Ponda, Goa.

## 1. Supabase (Database, Auth, Storage, Edge Function)
1. Create a free project at [supabase.com](https://supabase.com).
   - *Free-tier reminder:* Projects pause after 7 days of zero traffic (they wake up automatically within ~1–2 minutes on the next request).
2. Open **SQL Editor** in Supabase and run:
   - `supabase/migrations/0001_initial.sql`
   - *(Optional, for initial testing only)* `supabase/seed_sample.sql`
3. Create your admin user:
   - Sign up in the app (`/auth`), then run in Supabase SQL Editor:
     ```sql
     update public.profiles set role = 'admin' where email = 'your-email@example.com';
     ```
4. Deploy the Gemini Flash menu-extraction Edge Function:
   ```bash
   supabase functions deploy extract-menu
   supabase secrets set GEMINI_API_KEY=your_google_ai_studio_key
   ```
   - Get a free `GEMINI_API_KEY` from [aistudio.google.com](https://aistudio.google.com). Never put this key in `VITE_*` frontend variables.

## 2. Ola Maps (Optional — OpenStreetMap fallback works with no key)
1. Sign up on [maps.olakrutrim.com](https://maps.olakrutrim.com) and create an API key.
2. Restrict the key by HTTP referrer (`https://your-site.pages.dev/*`) in the Ola Maps dashboard.
3. Stay within the monthly free allowance (map only loads when the user opens Map view or Pick on Map).

## 3. Cloudflare Pages (Public HTTPS URL)
1. Push this `jsr` folder to a GitHub repo, OR deploy the `dist/` build directly with Wrangler:
   ```bash
   npm install
   npm run build
   npx wrangler pages deploy dist --project-name jsr-ponda
   ```
2. In Cloudflare Pages **Settings -> Environment variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_OLA_MAPS_API_KEY` *(optional)*
3. Cloudflare Pages automatically serves `public/_redirects` so deep links like `/results` and `/place/...` work on refresh.
4. Once your real Ponda places are imported (via `/admin` CSV or AI menu photo), click **Delete all SAMPLE places** in `/admin -> CSV & sample data`.
