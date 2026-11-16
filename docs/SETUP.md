# Open FORME locally

Requires Node 22.12+ or 24 and pnpm. Install dependencies, then run:

```
pnpm install
pnpm db:generate
pnpm dev
```

Open http://127.0.0.1:3000. No service accounts are required for the labeled preview. Purchases remain disabled.

# Connect services

1. Create a Vercel project by importing itzcox/FORME. Choose Next.js. Do not enable live commerce yet.
2. Create a managed PostgreSQL database (for example, Neon). Copy `.env.example` to `.env.local`; put its pooled connection string in `DATABASE_URL`. Keep secrets out of Git and chat. Prisma CLI reads `.env` by default; supply `DATABASE_URL` in your terminal environment for migration commands, or keep a local ignored `.env` for CLI use.
3. Run `pnpm db:generate`, then `pnpm db:migrate --name initial`. Review the generated SQL before applying to production. Use `pnpm exec prisma migrate deploy` during production releases.
4. Create a Clerk application with email sign-in, password recovery and MFA. Add its publishable key and secret key. In Clerk, set administrator **public metadata** to `{ "role": "admin" }` for the owner's user only. Customize the session token to include `"metadata": "{{user.public_metadata}}"`. Enable and require MFA for administrators in Clerk before exposing admin data. Never accept a role from browser form fields.
5. Add real products in `/admin/products`. Add each SKU, size, color and verified stock in `/admin/inventory`, then publish products. Image inputs currently accept HTTPS URLs; media uploads and Cloudinary are not connected.
6. Create a Stripe account and use **test keys first**. Add `STRIPE_SECRET_KEY`. Create a signed webhook for `/api/webhooks/stripe` with checkout session completed, expired, async payment succeeded and async payment failed events. Put its signing secret in `STRIPE_WEBHOOK_SECRET`. Enable/configure Stripe Tax before testing this checkout, which requests automatic tax. Configure and implement shipping rates before enabling real purchases.
7. Set `APP_URL` to the exact origin (local: `http://127.0.0.1:3000`, hosted: your HTTPS domain). Add all required variables in Vercel as well as locally. Keep `COMMERCE_ENABLED=false` until the remaining release checklist is completed.
8. Test with Stripe test cards: successful checkout, declined payment, expired session, duplicate webhook delivery, insufficient stock, concurrent purchase, refund and user ownership. A return to the success page alone is not evidence of payment. Local Stripe CLI forwarding needs its own local webhook secret.
9. Set up a verified Resend domain and sender, queue/worker hosting, monitoring and database backups. Email and job processing are not implemented in this version; do not promise confirmations or workflow reminders until they are connected and tested.

# Verification

```
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Browser tests currently use installed Microsoft Edge, including mobile Chromium emulation. Real Safari/iOS and physical-device testing remain necessary.

# Before taking money

Review `STATUS.md`. This version is a development foundation, not a production-ready store. Payment reconciliation, rate limiting, fraud protection, shipping rates, refunds, guest order access, invoice downloads and confirmation emails must be finished and tested. Do not change `COMMERCE_ENABLED` merely because keys have been entered.
