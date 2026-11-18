# PayPal.Me implementation and verification

Implemented locally on 2026-11-18. The existing FORME. palette, typography, product cards, cart and admin layout are preserved. No merchant username is hardcoded. Fixture usernames occur only in tests.

## Administrator setup

1. Sign in as an administrator with recent first-factor authentication and MFA. Sensitive payment changes require both within five minutes.
2. Open `/admin/payments`. In **PayPal.Me payment settings**, enter the commercial PayPal.Me account URL once. Only `https://paypal.me/<alphanumeric handle>` is accepted; account names are limited to PayPal's documented 20 characters. Amounts, query parameters, fragments, credentials, alternate hosts and non-HTTPS links are rejected.
3. Record the commercial-account/country eligibility review. Confirm eligibility for Goods and Services payments. Friends and Family is not supported by this checkout. This attestation is a manual merchant review, not an automated PayPal verification.
4. Verify legal business details in `/admin/settings`, configure active US shipping methods and rates, and choose a documented tax treatment. Merchant business information and the original payment link are frozen on each order.
5. For Stripe Tax, configure the actual merchant's tax settings and registrations and assign verified product tax codes in `/admin/products` → **Tax classification**. No general product tax classification is assumed. For a qualified determination that collection is not required, record the evidence and approved destination states explicitly. The store refuses destinations without an approved treatment. Live Stripe Tax calls cannot use test-mode calculations.
6. **Test payment link** opens an amount-specific $1.00 USD request for inspection. Opening a link is not a verified payment or evidence of commercial eligibility. Do not authorize an unintended payment.
7. Save settings. Saving does not override the server activation gates. The current development store remains disabled. Only after merchant eligibility, real inventory/media, real tax configuration, email delivery and operational checks are verified should a deployment operator deliberately configure both `COMMERCE_ENABLED=true` and `PAYPAL_ME_LIVE_APPROVED=true`. These flags were not enabled on the real local store.

## Customer and order behavior

- The enabled checkout collects name, email and full US delivery address. It loads eligible shipping methods from the database. Cart prices supplied by the browser are ignored.
- A server quote rechecks published products, verified media, product prices, variants and available stock. It calculates subtotal, shipping, tax and USD total. Quotes expire after at most ten minutes.
- The customer reviews the authoritative line prices and total, then uses **Continue to PayPal — Pay $…**. PayPal reviews/authorizes the actual payment and determines available funding methods. No card numbers are collected by FORME.
- The final request locks the quote, atomically reserves inventory, and saves an order as `PAYMENT_PENDING`. A quote can create only one order, including across concurrent requests with different request keys. A request key cannot be reused for another quote or owner.
- The amount URL uses integer cents and exactly two decimal places, e.g. `.../125.50USD`. Only the configured account URL is used. An order keeps its original merchant URL even after settings change.
- A signed-in owner or the guest browser's secure HTTP-only order cookie can access `/orders/<id>` and, after verification, `/orders/<id>/invoice`. IDs alone do not grant access. Guest access lasts 30 days in that browser; signed-in ownership remains available. Guests who lose browser access must contact support for an identity-verified recovery process; no public lookup by email is added.
- Redirects, return query parameters, customer screenshots and cancellation requests never mark an order paid. A customer can request cancellation on the status page. The order stays pending for review.
- **Important operational limit:** PayPal.Me links cannot be expired by this application. A previously copied link can still be paid. Cancellation requests therefore do not automatically release inventory. A payment-review reminder is recorded; administrators must review actual PayPal records and handle late payments/cancellations before adjusting inventory. There is no claim of automatically reconciling PayPal.Me payments.
- The current preview catalog, including the uploaded bags, remains non-purchasable. Real stock, product/media verification and prices must be established before selling.

## Manual payment verification and invoices

Open `/admin/orders/<id>` from the pending-payment review. Verify the actual completed commercial PayPal transaction: original merchant, payer/order identity, exact USD total and transaction ID. Record the transaction ID, amount and evidence, then explicitly confirm verification. MFA and recent reauthentication are enforced on this mutation.

One transaction reference can pay only one order. Duplicate confirmations of the same transaction/order are idempotent. A second payment cannot replace the original reference. The database transaction creates the payment ledger record, invoice snapshot/number, audit record, fulfilment reminders and one email job together. Dispatch and delivery remain unchanged until verified fulfilment updates.

Before verification there is only an order summary marked `PAYMENT_PENDING`. After verification, an authenticated/owner-authorized PDF endpoint generates the paid invoice from the immutable snapshot, including legal merchant information, customer/address, item quantities/prices, shipping, tax, total, invoice number and payment reference. The bundled Noto Sans font is openly licensed; its license is under `public/fonts`.

Invoice email uses Resend with a PDF attachment. Set `RESEND_API_KEY` and a verified `EMAIL_FROM` outside the dashboard; no secrets belong in the PayPal.Me URL field. Without email configuration the job remains queued, and no delivery is claimed. A successful provider response means accepted for sending, not proven inbox delivery. Configure an authenticated scheduler to POST `/api/jobs/invoices` with `Authorization: Bearer <CRON_SECRET>`; the secret must be at least 32 characters. The worker uses an atomic lease and stable provider idempotency key, retries failures, and routes jobs beyond the safe provider deduplication window or retry budget to manual review. It does not deliver unrelated pre-existing outbox job types.

## Security checks and remaining release blockers

Checked: strict official-domain validation; server-only totals; bounded JSON requests; rate limiting by ingress and checkout owner; CSRF origin checks; current server-side administrator role; recent first and second factors; guest cookie/signed-in ownership; no paid state from browser navigation; transactional inventory and payment-reference deduplication; merchant/invoice snapshots; no credential entry or card handling; no live activation by saving settings.

Production blockers remain: actual commercial PayPal account/country eligibility, a real end-to-end payment and manual reconciliation exercise, actual Stripe Tax calculation/registrations if used, genuine email delivery with a verified sender, authenticated administrator browser verification with the operator's recent MFA session, approved sellable inventory/media, legally complete merchant/tax invoice details, public HTTPS deployment configuration, trusted ingress/proxy settings, scheduled jobs, monitoring and backup/recovery checks. PayPal.Me is not represented as PayPal Checkout API or a sandbox-tested merchant-account switching integration. No real PayPal transaction, real tax provider call or real email was exercised in this task. The implementation was not deployed.

## Recorded test results

| Check | Result and scope |
|---|---|
| Unit suite | 41/41 passed, including URL/amount validation, empty carts, authorization, malformed/recent MFA claims and disabled commerce |
| Local PostgreSQL PayPal integration | 15/15 passed; persistence/audit, cents/quantities/shipping, pending order creation, duplicate/concurrent requests, final-unit contention, owner/key binding, expired quotes/price changes, merchant snapshot retention, cancellation, reconciliation mismatches, duplicate/reference protection, PDF generation and email retry/lease behavior |
| Browser | Desktop, tablet and mobile passed against a separate fixture database on port 3002; real local API/database calls, intercepted PayPal destination, exact button/URL, pending redirect/return state, protected invoices/orders, unauthorized admin denial, cancellation and paid invoice download |
| Accessibility | No serious or critical axe findings in the new checkout grid at all three tested sizes |
| PDF | Generated, extracted and rendered; customer name with an accent, merchant snapshot, address and exact USD amount checked; rendered layout visually inspected |
| Production build | Passed; no deployment or live activation |

The initial browser run exposed test-harness module loading/navigation races; those were corrected and all three projects reran successfully. The broader unit run exposed five stale Stripe mock tests from earlier commerce changes; fixtures now include the current request keys, shipping, inventory and payment snapshot contracts, and the complete suite passes. This is not evidence of a real Stripe transaction.

Raw database test results: `docs/repair/paypal-me-database-tests.json`.

Screenshots and PDF examples (local test fixtures only):

- `shots/paypal-checkout-desktop.png`
- `shots/paypal-checkout-tablet.png`
- `shots/paypal-checkout-mobile.png`
- `shots/paypal-order-desktop.png`
- `shots/paypal-order-mobile.png`
- `shots/paypal-me-invoice-test.pdf`
- `shots/paypal-invoice-review.png`

Reproduce with `pnpm test`, `pnpm typecheck`, `node node_modules/tsx/dist/cli.mjs scripts/test-paypal-me.mts`, `pnpm exec playwright test --config playwright.paypal.config.ts`, and `pnpm build`. The database scripts require the existing isolated local PostgreSQL instance; they never use the business development database. The browser fixture server enables payment flow only in its separate disposable fixture environment and intercepts the PayPal destination, so it cannot establish payment-provider functionality.

## Provider references

- [PayPal.Me FAQ: commercial accounts, specific amounts, explicit currency and account-name limits](https://www.paypal.com/us/cshelp/article/paypalme-frequently-asked-questions-help432)
- [PayPal.Me commercial-use terms](https://www.paypal.com/paypalme/pages/terms?country.x=GB&locale.x=en_GB) — the merchant must review the agreement applicable to its actual country.
- [Stripe Tax calculation API](https://docs.stripe.com/api/tax/calculations/create)
- [Resend idempotency window](https://resend.com/changelog/idempotency-keys)
