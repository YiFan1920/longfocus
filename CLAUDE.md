# LongFocus: notes for Claude

Read README.md first for how the app fits together (engine, items, scenes, screens, audio). This file covers how the owner likes to work and the parts that aren't obvious from the code.

## The owner's rules (always follow)
- **Never push to `main` without asking first.** `main` is the live app at https://longfocus.vercel.app (Vercel deploys every push). Build new features on the `test` branch, push there, and let the owner try the preview link before anything goes live.
- **Sound or music changes: don't push at all until the owner has listened.** Send the audio file(s) first.
- **Never share or commit secrets** (Supabase service_role / secret key, .env files). The Supabase URL, publishable key and Google client ID in `src/cloud.ts` are public by design.
- When putting a test-branch feature live, cherry-pick only that feature's commits onto `main`. Never merge `test` into `main`: `test` carries test-only tools.
- Explain things in plain words; the owner isn't a developer. Keep replies short.

## Branches and test links
- `main` = live. `test` = preview at https://longfocus-git-test-study-sync4.vercel.app (Vercel scope `study-sync4`).
- On `test`, `src/state.ts` has `PREVIEW_HOST` (any *.vercel.app host except longfocus.vercel.app) and `TESTING = DEV || PREVIEW_HOST`. Test tools (fast minutes, the two-tap "Reset everything" button on home) show only there. `main` has `TESTING = DEV` only.
- Cloud sync is off on preview links and localhost unless `?cloud` is in the address (on `test`).
- `npm run build` must pass before any push. Local fast mode: `http://localhost:5173/?fast`.

## Accounts and tracking (Supabase)
- Project `qsqsgfneorioqaitxlvf`. Schema in `supabase/schema.sql` (profiles/saves, `events`, `usage_daily`, `usage_by_length`, `delete_my_account`).
- Sign-in: Google's own button (Google Identity Services) + `supabase.auth.signInWithIdToken` with a hashed nonce, so Google's window names longfocus.vercel.app, not the Supabase address. Falls back to the old redirect sign-in if Google's script can't load. Authorised JavaScript origins in Google Cloud include longfocus.vercel.app and the test preview URL; a new domain must be added there too.
- Google branding verification was abandoned: it needs a domain the owner owns (not *.vercel.app). Revisit only if a custom domain is bought.
- `track(name, props)` in `src/cloud.ts` logs to `public.events` with a random per-browser `device_id` (guests) and `user_id` when signed in. Events: app_open, signin_prompt, signin_click, sign_in, sign_out, account_deleted, welcome_gift, welcome_gift_opened, session_started {minutes, series, hasSubject}, session_completed {minutes, series}, session_ended_early {minutes, minutesLeft}, box_opened {series, rarity, item}, study_log_opened {sessions}, gift_sent {minutes, via}, gift_viewed {minutes}, gift_opened {minutes} (Christmas gifts; names and notes are never logged; box_opened uses series 'christmas' for these boxes). Nothing is logged from localhost or preview links. If you add an event, tell the owner and update the `activity` view's wording.
- Dashboard-only views the owner created by hand in the SQL editor (not in schema.sql): `public.activity` (every event with email and plain-English description) and `public.sessions` (one row per session: email, length, box, status completed / ended early / in progress / left without finishing, minutes studied). Both use `security_invoker = on` and `revoke all ... from anon, authenticated`; any new view that reads `auth.users` must do the same.
- Public pages: `public/about.html` (served as /about) and `public/privacy.html` (/privacy, includes a Google user data section). Update the privacy policy if the app starts collecting anything new.

## Christmas event (temporary)
- Ends by itself after 5 January 2027. The owner wants the code removed after that: follow `src/christmas/REMOVE.md` (keep `src/engine/christmas.ts`, or people lose items they won).
- New event code goes in `src/christmas/`; mark any line in a shared file with `XMAS`.

## Art and look
- Biscuit sprites are 47x30 cells; the neck must not show a gap between head and body in any pose (the owner checks this closely).
- The owner likes a cosy, hand-drawn/comic, pixel-art feel; white backgrounds for marketing images.
