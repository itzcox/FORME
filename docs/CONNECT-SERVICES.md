# Current authentication setup

Use [Supabase Auth](SUPABASE-AUTH.md) for the approved free vercel.app address. Earlier Clerk instructions below are historical and must not be used for this migration.

# Connect FORME. services

No secret keys should be pasted into chat, committed to GitHub or entered into a product/payment URL field. The current `.env.local` remains local and ignored by Git.

## 1. Vercel and the production database

1. Sign into [Vercel](https://vercel.com) with the GitHub account that owns `itzcox/FORME`. Do not import/deploy yet: the owner requested final confirmation before publishing.
2. Create a separate PostgreSQL project at [Neon](https://neon.com) (or another supported hosted PostgreSQL provider). Keep it separate from all local/test databases. Use the provider's pooled TLS connection string for the application. Store it as `DATABASE_URL` in the future Vercel Production environment.
3. Enable the provider's backup/PITR features available on the chosen plan and verify a restore into a separate disposable database. A local backup test does not establish that production recovery is configured.
4. When the release is approved, import the existing GitHub repo into Vercel, framework **Next.js**, root directory repository root, production branch `main`. The included `vercel.json` supplies the install/build commands. Do not deploy the embedded PostgreSQL process or `.local` directory.
5. Apply `prisma migrate deploy` once to the correct production database using its private connection configuration before serving the release. Migrations are additive, but inspect the target and create/verify a backup first. Avoid running migrations independently from multiple concurrent builds.

## 2. Production Clerk sign-in

In the existing [Clerk dashboard](https://dashboard.clerk.com), create/configure the application's production instance for the final website hostname. Copy its production publishable and secret keys into the corresponding Vercel environment fields. Configure the real sign-in domain and callback settings there, and enable/authenticate the authorized administrator with MFA. Development keys and users do not establish production access. Administrator roles must be assigned through trusted Clerk metadata, never a public sign-up field.

Required names: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `APP_URL`. `APP_URL` must exactly match the public HTTPS origin. Test password recovery, login/logout and the actual administrator's verification prompt on the final hostname.

## 3. Invoice email

Create a [Resend](https://resend.com) account and verify a domain you own using the DNS records supplied by Resend. Domain/DNS changes require the owner's approval. Create an email-sending API key and store it as `RESEND_API_KEY`; set `EMAIL_FROM` to a verified sender such as the actual business's invoice address. Do not invent a sender domain. Arrange an explicitly authorized test recipient and record the genuine provider acknowledgement and recipient delivery result. The site leaves invoice jobs queued until configured.

## 4. Live activity streaming

Create an app in [Ably](https://ably.com). Create a server-only key scoped to the `forme:activity` channel with the publish and token-issuance permissions required by the official provider. Store it as `ABLY_API_KEY`; it must never have a `NEXT_PUBLIC_` name. The server issues short-lived subscribe-only tokens to authorized administrators with recent MFA. Visitor events are persisted in PostgreSQL first. Until Ably is configured, the console reports its four-second polling transport honestly. Verify real delivery and automatic reconnection after connection; no managed stream has yet been tested.

## 5. Payments, products, policies and operations

- Enter the eligible commercial PayPal.Me URL through `/admin/payments`. Review [PAYPAL-ME.md](PAYPAL-ME.md). No Friends and Family transactions; no automatic paid status from redirects.
- Provide actual stock quantities for each uploaded bag/color. The prepared bag data/photos are retained in development. Do not assign invented inventory or mark media/product verification complete without the merchant's confirmation.
- Record legal business identity, address and support contact in `/admin/settings`; publish genuine privacy, terms, shipping/returns and contact pages in `/admin/content`.
- Configure real shipping rates, applicable destination/tax treatment, refund/support procedures and product tax classifications before enabling purchases. Current shipping checkout supports US destinations only. International visitors can browse; international sales are not implemented or claimed.
- Generate a strong private `CRON_SECRET` of at least 32 characters in a password manager or trusted secret generator and configure it in Vercel. The included daily maintenance cron supports retention and retry housekeeping on a basic plan. Invoice delivery should use a more frequent authenticated scheduler on a suitable plan; daily retries are not instant delivery. Check your actual plan limits before changing the schedule.
- Configure a production monitoring/log-drain destination. The application's optional `MONITORING_INGEST_URL` and `MONITORING_TOKEN` accept sanitized server-error reports; no customer form contents, tokens or raw exception messages are included. Verify alerts and retention in the selected service.

## Configuration names

| Name | Where / purpose |
|---|---|
| `DATABASE_URL` | Server-only pooled PostgreSQL connection with TLS |
| `APP_URL` | Final public HTTPS origin |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk production public key |
| `CLERK_SECRET_KEY` | Clerk production server key |
| `RESEND_API_KEY`, `EMAIL_FROM` | Invoice mail service and verified sender |
| `ABLY_API_KEY` | Server-only managed real-time connection |
| `CRON_SECRET` | Private scheduler authorization |
| `PRODUCT_MEDIA_HOST` | Optional controlled external product-media hostname; local `/media` assets work without it |
| `MONITORING_INGEST_URL`, `MONITORING_TOKEN` | Optional sanitized error-ingest destination and server authorization |
| `SITE_INDEXABLE` | Keep false until the real public release is ready for search indexing |
| `COMMERCE_ENABLED`, `PAYPAL_ME_LIVE_APPROVED` | Keep both false until all commercial checks pass and the owner approves activation |
| `STRIPE_SECRET_KEY` | Only needed for the configured Stripe/Stripe Tax integration; no live provider calls have been verified |

Run `node --env-file=<private environment file> node_modules/tsx/dist/cli.mjs scripts/check-launch.mts` to get a redacted blocker report. It reports configuration presence and local/database readiness; it cannot independently prove provider eligibility, inbox delivery, backups or legal compliance.

## Rollback

Record the deployment URL and immutable Git commit when publishing is approved. Promote the previously verified deployment in Vercel to roll application code back. Additive database migrations should be left in place unless a reviewed database rollback is separately approved; do not delete orders or payment records. Restore backups into a separate database first, verify them, then plan a controlled recovery if necessary.

Publishing, DNS changes and real payment activation still require the owner's final confirmation. The current work does not authorize purchasing paid service plans automatically.
