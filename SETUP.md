# Rajib Digital Centre · deployment guide

Use this release on https://rajibdigital.cyou with the same-origin Worker at `/rdc-api/*`. The prebuilt site needs no frontend build step. Configure the backend before switching public traffic. Keep this ZIP private. No live credentials, user records or admin password are supplied.

## 1. Check the existing project

Back up the current deployment, Worker configuration and database. Verify that you can restore them. Work on a staging copy before changing a populated project. Install the SQL files one at a time as the project owner in the Supabase SQL Editor.

Run `database/00_check.sql` first. It reads the schema and returns a candidate setup path.

| Result | Action |
| --- | --- |
| EMPTY_CANDIDATE | Only for a reviewed, dedicated new project. Run 01 once, then 02 once. Existing Auth users would initially receive customer profiles. Review them first. |
| V1_CANDIDATE | Check that the existing SQL, policies and grants match the supplied 01 baseline. Run only 02 once. It checks the expected function bodies and stops on differences. |
| GUARDS_PRESENT | Skip 01 and 02. Verify the existing setup against both scripts. |
| STOP_REVIEW or any SQL error | Stop the installation and reconcile the schema with the backup. Keep existing tables and the script guards intact. Do not rerun migrations blindly. |

Run `database/03_verify.sql`. Expect 10 true results. Compare any pre-existing policy definitions and RPC functions with the supplied SQL. These checks cover structure and privileges. Test actual access separately. In the Data API settings, expose the required public schema and keep `rdc_private` unexposed. Keep RLS enabled. Never grant customers direct role changes, file reads or status updates. Review pre-existing administrator assignments privately. This bundle does not transfer legacy identities or live user data.

## 2. Configure Supabase Auth and Turnstile

- Use email OTP sign-in and allow email signup if new customers may register. The email templates for new and returning accounts must contain the code `{{ .Token }}`. The page defaults to six digits and supports 6–10. Its one-hour countdown and 60-second resend display are cues only. Enforce expiry, attempt and sending limits in Auth. If using a shorter expiry, update the display in `website/auth/client.js` to match.
- Check SMTP delivery for new and existing users. Set the site URL to `https://rajibdigital.cyou` and allow the exact redirect `https://rajibdigital.cyou/login.html`. Review unused sign-in providers and anonymous access in a dedicated project.
- Restrict the Turnstile widget to this hostname. Verify its public site key against `website/auth/client.js`. Enable Turnstile in Supabase Auth and enter the matching secret only there. The Worker requires a token. Supabase performs the server-side validation. Keep the private key out of the website.
- The Worker uses the publishable key and forwards user tokens. Supabase validates them and the database enforces permissions. Keep those controls active even when the gateway is available. Project identifiers may still appear in signed-in sessions. No client-side code can conceal a previously published credential. Rotate any private credential ever shared or committed.

## 3. Deploy the Worker

Verify the proxied DNS record, active HTTPS certificate, existing origin and route ownership. Check for other Workers already handling this path. Inspect `server/wrangler.toml`. Use a unique rate limit namespace ID if 1504 is already allocated. The combined OTP and verification limit is 12 requests per minute per connecting IP at each Cloudflare location. Check shared-IP behavior and provider limits before rollout.

From a private copy of `server/` with Node.js 22 or later, run the commands below. Sign in to your own Cloudflare account. Review the dry run before deploying. A new gateway stays unavailable until configured.

```sh
node test.mjs
npx wrangler@4.177.0 login
npx wrangler@4.177.0 deploy --dry-run
npx wrangler@4.177.0 deploy
npx wrangler@4.177.0 secret put SUPABASE_URL
npx wrangler@4.177.0 secret put PUBLISHABLE_KEY
```

Enter the project URL without a trailing slash, then the project's `sb_publishable_` key at the separate prompts. Never use a service-role or secret key. Keep credentials out of shell history, source control and request logs. Disable logging of bodies, codes and authorization headers. Restrict access to Cloudflare, source control and Supabase with account MFA.

## 4. Publish the static portion

Only publish the contents of `website/` at the web root, preserving all paths, including `CNAME` and `.nojekyll` for GitHub Pages. Use a clean publishing directory. Keep server, database, tests and owner instructions out of the public repository. Check your hosting provider's permitted uses before handling customer transactions. Use a suitable host for commercial activity.

Ensure HTTPS is enforced. Apply the response headers in `website/_headers` through your host or Cloudflare response header rules. GitHub Pages alone does not apply this file. Preserve the HTML Content Security Policies. Bypass the CDN cache for `/rdc-api/*`, `/auth/*`, `/`, `/index.html` and `/login.html`. Revalidate the service worker. Purge the old static cache on cutover. Previous users may need to sign in again.

## 5. First administrator and launch checks

If no administrator exists, sign in once using the intended owner's email. Confirm its verified UUID and email independently in Supabase Authentication → Users. In a private copy of `04_first_admin.sql` fill only the two blank declarations. Run once in SQL Editor, then sign out and back in. Skip if an administrator already exists. Keep that edited copy private.

Test with synthetic accounts before accepting any customer records.

- Confirm real email delivery, fresh CAPTCHA, wrong and expired codes, successful login, session refresh, sign-out and revocation. Check both mobile and desktop.
- Use two customer accounts to confirm isolation. Check profile edits, request submission and document visibility. Customer accounts must never be able to set roles or change statuses.
- Confirm the admin can retrieve the submitted documents and update a status. A payment reference is a customer declaration. Verify it separately before treating any payment as settled.
- Check response headers in the browser, including no-store for the gateway. Review backups, retention, deletion and access to customer records. File size and signature checks do not scan for malware. Only accept files you need, and treat uploaded documents as untrusted.
- If an essential test fails, pause intake and restore the compatible previous site and Worker version. Use the reviewed database backup plan for any database recovery. Never drop production tables to retry an installation.

## Local verification

The supplied Worker tests use mocked responses. Database tests use synthetic accounts in a disposable in-memory PostgreSQL instance. To repeat them, copy `database/` into an empty private test directory, open the copied folder and run the following commands.

```sh
npm install --no-save --ignore-scripts @electric-sql/pglite@0.3.15
node test.cjs
```

This release passed the local Worker and database tests, a Cloudflare Wrangler dry run, and Chromium checks of simulated customer and admin logins with the site's SDK and the Worker. The tests did not use live DNS, real customer accounts, SMTP, a real CAPTCHA or the production database. A pre-deployment test cannot certify a production environment.

The editable Three.js entry is `website/prism/animate.js` with Three.js 0.177.0 and esbuild 0.25.5. If the bundle changes, regenerate the SHA-384 integrity values in welcome.html and login.html. Rebuild the checksum manifests after making any changes.

## References

- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha)
- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Cloudflare rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Cloudflare Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)
