# Supabase sign-in migration — 18 November 2026

FORME now uses Supabase Auth; its commerce data stays in the existing Prisma PostgreSQL database. The approved free project is `wtujqgsaecnkgmlhuzhn`. No service-role or secret API key is required by the application.

## Configuration

Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in ignored .env.local and Vercel. Use the publishable key, never a secret/service-role key. APP_URL must match the actual website origin. Keep COMMERCE_ENABLED=false, PAYPAL_ME_LIVE_APPROVED=false and SITE_INDEXABLE=false pending launch checks.

Approved Site URL: https://forme-ten-fawn.vercel.app
Approved exact redirect URLs (saved in Supabase):
- https://forme-ten-fawn.vercel.app/account/callback
- https://forme-ten-fawn.vercel.app/account/callback?next=/account/reset
- http://127.0.0.1:3000/account/callback
- http://127.0.0.1:3000/account/callback?next=/account/reset

Configure production SMTP before customer registration/password recovery. Keep email confirmation enabled. Google OAuth is not configured or advertised. Supabase dashboard sign-in is separate from a customer account in this project.

## Administrator setup

1. Create and confirm a FORME account at /account.
2. A trusted project owner must assign app_metadata.role=admin to that exact confirmed Supabase user through a server-side administrative tool or Supabase SQL. Never assign roles from user_metadata, signup data, or email matching. This permission change requires the owner's explicit confirmation.
3. In FORME Account & security, verify the current password and enroll/verify a TOTP authenticator. Administrator access requires aal2 and a TOTP verification within ten minutes; payment configuration requires both factors within five minutes.
4. Return to /admin and verify access. Test role revocation and sign-out.

Do not automatically relink historical Clerk orders to Supabase accounts by email. Existing order ownership IDs remain unchanged; any historical account migration requires a separately verified mapping.

## Verification so far

66 automated tests passed, including server role/claim/session rejection and factor timestamp tests. TypeScript passed. Next production build passed using --webpack, with an existing Ably/keyv dynamic dependency warning. Turbopack failed locally while spawning its CSS helper, including on elevated retry; default compiler build remains an unresolved environment check. Actual customer signup, email delivery, TOTP enrollment, administrator access and payment operations require real user-assisted verification and are not yet claimed as passed. Nothing has been deployed or activated.

## Follow-up verification, 26 November 2026

The approved Supabase project was INACTIVE when checked. Restore returned success and its observed status changed to COMING_UP; real login remains unverified until it is healthy. Another project, AUTO VAULT, occupies port 3000; it was left running. FORME uses port 3001 and its ignored local APP_URL was updated accordingly. Existing Supabase callback allowlisting still uses port 3000, so signup/recovery on 3001 needs the additional exact callback URLs before testing those flows.

Prior migration browser evidence: the sign-in form passed layout, empty-form, navigation and scoped serious/critical accessibility checks at desktop, tablet and mobile sizes (docs/repair/supabase-auth-browser.json). These checks did not submit a real signup or verify email/TOTP. The three PayPal fixture checkout tests passed; visitor monitoring passed on tablet/mobile, while desktop testing failed twice because its helper subprocess exhausted local memory. Default Turbopack build failed in its CSS helper; --webpack build passed with the existing Ably/keyv warning. A later repeated type check exhausted local memory. None of these results establish production readiness. No site deployment or payment activation has occurred.

Vercel showed save success after submitting the public Supabase configuration and APP_URL, then its session expired; saved environment rows still require verification after reconnecting. No secret/service-role key was obtained or used.
