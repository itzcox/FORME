# FORME. launch audit — 2026-11-18

Status: local remediation and verification completed for the changes below. Public launch is BLOCKED by production services and verified business data. The site was not published and live payments remain disabled. Chalk & Ink and the existing layout are preserved.

## Architecture

Next.js 16.4.6 App Router, React 19, TypeScript; Node route handlers; PostgreSQL with Prisma 7 and the pg adapter; Clerk authentication; PayPal.Me manual reconciliation with optional Stripe Tax; Stripe test-only APIs; browser cart/wishlist; database-backed admin modules; PDF invoices and Resend outbox. Vercel fits the request/response architecture. PostgreSQL must be hosted separately; the embedded development database must never be deployed.

## Prioritized findings

| Priority | Finding | Required action |
|---|---|---|
| BLOCKER | No production Vercel connection, hosted database or production auth configured | Connect genuine production services; preserve separate development/test databases |
| BLOCKER | Commercial PayPal eligibility, legal seller details, shipping/tax policies and sellable stock remain unverified | Keep commerce disabled; no fabricated business data |
| BLOCKER | Missing email credentials/verified sender and authorized delivery test | Keep jobs queued; do not claim emails delivered |
| CRITICAL | Development catalog fallback can appear in a production deployment with an empty database | Restrict all reference catalog fallbacks to development; show real empty states |
| HIGH | Live visitor activity is missing | Add consent-based real events, private history/monitor, retention and managed real-time transport |
| HIGH | Admin verification previously had no renewal UI | Renewal endpoint/button implemented; actual signed-in operator flow still needs completion |
| HIGH | Published content edits are saved but public policy routes ignore them | Read published database content safely; never invent legal policies |
| HIGH | Product media can use uncontrolled hosts | Production catalog must require controlled, verified media |
| HIGH | Production metadata, sitemap/robots, readiness checks, backup/monitoring and deployment runbook incomplete | Implement and validate; no indexing of development/private pages |
| HIGH | Existing legacy Stripe checkout UI lacks the current shipping/idempotency request contract | Repair request UX or keep unavailable; do not bypass checks |
| MEDIUM | Whole reference catalog is sent to client filtering | Production uses verified database catalog; measure payload and limit source metadata |

## Initial evidence

- Production dependency advisory scan: 0 known advisories across installed production dependencies (2026-11-18); not proof of absence of application vulnerabilities.
- Configuration presence only, no values displayed: local database and Clerk development keys exist. No Stripe, email, Ably, Vercel, monitoring or cron credentials found. Commerce and PayPal live approval are false.
- Git contains substantial uncommitted work from prior commerce repairs and the PayPal feature. Review and preserve it; no destructive reset.
- The owner explicitly requires confirmation before public publishing, payment activation or DNS changes. Prepare a reviewable release before that final decision.

Final tests, measured event delivery and launch blockers will be recorded after remediation.

## Final local results

| Check | Actual result |
|---|---|
| TypeScript | Passed |
| Production build | Passed on Next.js 16.4.6 / Node 24; no deployment |
| Unit tests | 59 passed across 12 files |
| PayPal PostgreSQL tests | 16 passed, including exact cents, duplicate orders, merchant snapshots, payment-reference uniqueness, pending-order stock protection and invoice/email-queue behavior |
| Existing commerce PostgreSQL tests | 16 passed, including final-unit contention, reservation recovery, event idempotency and refund accounting; provider responses are fixtures |
| Merchant account tests | 7 passed locally; no real provider account switching verified |
| Visitor database tests | 4 passed: persistence/deduplication, token/consent protection, session ending, timeout/retention |
| Browser flows | Six customer/activity tests passed across desktop, tablet and mobile; the console was rerun at actual mobile CSS width and all three additional viewport checks passed |
| Production-mode public/gated pages | 34 routes returned 200; signed-out admin pages revealed no business records; private analytics returned 403; development admin preview returned 404 |
| Production browser console | No uncaught browser errors in the completed 34-route run |
| Product/reference isolation | Production with no verified inventory shows empty states; no ASOS preview products or development banner are rendered |
| Responsive/image checks | Desktop/tablet/mobile passed; controlled editorial images decoded without failures in the recorded production run |
| Accessibility | PayPal checkout grid had no serious/critical axe findings at the three tested sizes; no claim of a full WCAG certification |
| Dependencies | Zero known production advisories in the saved audit after installing Ably; this does not prove the application is vulnerability-free |
| Secret scan | 250 version-controlled/unignored candidate files checked before staging; one template-string database URL in the local PostgreSQL helper was reviewed as a false positive. No actual credential was identified in this scan. Private environment files remain ignored |
| Backup/restore | Encrypted local test snapshot restored into a new disposable database: 28 tables, 482 rows, checksum verified, foreign keys enforced |
| Launch preflight | FAILED as expected: hosted services, legal/policy data, verified inventory and production operational configuration are missing |
| Lint | No standalone lint configuration/script existed. Type checking, tests and production compilation passed; a lint run is not claimed |

The local production browser run used development Clerk credentials for signed-out page/gate checks. This is not evidence that production authentication or the operator's signed-in MFA session works on a public hostname. PayPal destination requests were intercepted in the browser tests; no real PayPal payment or live tax provider call occurred. Invoice email was tested with a controlled transport; no real email was sent.

## Bugs and launch safeguards implemented

1. **Production reference-data leak:** restricted the reference catalog to development. Missing/empty production inventory no longer silently imports 1,056 ASOS references or uploaded-bag previews. Published production products require verified media and a controlled image path/host. Test fixtures and development helpers remain isolated.
2. **Production localhost request hang:** Clerk's same-path rewrite could loop on loopback hosts in production-mode testing. Normalize only a same-protocol, same-port loopback self-rewrite. Cross-origin, changed-port/path/query and public-domain rewrites remain intact; authentication headers are preserved. Root and health requests changed from timeouts to HTTP 200; the production-page browser run then passed.
3. **Pending PayPal inventory overwrite:** the stock editor checked only the legacy `PENDING` payment status. A `PAYMENT_PENDING` PayPal reservation could be overwritten. The shared serializable stock update now rejects any held reservation, with a real database regression test.
4. **Incomplete legacy checkout request:** added actual shipping selection and stable owner/idempotency headers to the existing Stripe test-mode UI contract. Its button is disabled when no configured provider/shipping is available. No live Stripe activation was added.
5. **Unused published policies:** public information routes now read published database content safely. Unpublished production pages show an empty state instead of development policy prose. Genuine legal policies remain merchant input.
6. **Misleading selections/links:** production new arrivals use release dates, sale uses actual compare-at prices, collection selection requires a published collection, and PayPal account-order links open the owned order/invoice page.
7. **Visitor activity:** actual consented browser events persist in PostgreSQL; server-only order-created/payment-verified events cannot be posted by the public browser-event endpoint. Added history, filters, grouping, pause/resume, optional notifications and active-within-two-minutes counts. No synthetic production events were seeded.
8. **Privacy controls:** tracking is opt-in; DNT/GPC are respected; private account/admin/order paths and query strings are excluded. No keystrokes or form contents are collected. Visitors use random session IDs and separate random write tokens. Consent withdrawal removes events and leaves a temporary revocation marker so late requests cannot recreate them. A daily sweep at six days keeps retention within seven days when the scheduled job operates; configure and monitor that job before launch.
9. **Managed transport:** Ably publishes after database persistence and issues short-lived subscribe-only tokens to verified administrators. The browser reconnects through the managed SDK. Without credentials the UI explicitly reports four-second database polling. Managed provider connectivity remains untested.
10. **Request boundaries:** added/extended bounded bodies and rate limiting for analytics, product/inventory/fulfilment mutations and newsletter subscription/unsubscribe. Existing order ownership, CSRF checks, manual payment verification, recent administrator MFA and audit history remain enforced.
11. **Controlled editorial media:** the two existing Unsplash editorial photos are stored locally, with exact source URLs, checksums and the published license recorded in `public/media/editorial/provenance.json`. The visual photos/layout are preserved; responsive Next image delivery replaces their unreliable hotlinks. No new product ownership or licensing claims were fabricated.
12. **SEO/operations:** added guarded robots/sitemap, metadata/canonical/product structured data, public health status, safe error UI, sanitized error-monitoring hooks, additive migrations, Vercel build/maintenance configuration, and backup/readiness scripts. Development/private routes stay non-indexable. Paid invoice generation stays behind ownership and genuine payment verification.

## Activity monitor evidence

The most recent isolated run measured add-to-cart click to console visibility as:

- Desktop: **2,606 ms**
- Tablet: **3,680 ms**
- Mobile: **3,160 ms**

Transport: four-second database polling, not Ably. Storefront actions and writes were real local browser/API/database operations. The separate console test browser intercepted its protected history request and read the actual fixture database through a test helper; the application's real unauthenticated analytics endpoint was separately verified to return 403. No authentication bypass was added to the application. A signed-in production administrator and managed streaming still require an authorized end-to-end test after account setup.

Browser-covered visitor events: session started, page opened, product viewed and cart added; consent withdrawal removed their history. Navigation, removal, checkout-start and PayPal-link events are wired in the application but were not individually asserted in the final monitor test. Order-created and payment-verified events are server-wired; their managed-stream delivery was not tested. Timeout/ending behavior was tested against PostgreSQL. Do not infer full event coverage from the measured cart example.

## Performance evidence and limits

Recorded local warm-cache homepage DOMContentLoaded: desktop 52 ms, tablet 46 ms, mobile 42 ms. Recorded buffered LCP: desktop 96 ms, tablet/mobile 84 ms. Browser resource entries reported zero script transfer bytes in this warmed context; this is a cache observation, not a zero-JavaScript claim. These local measurements are not Lighthouse scores, cold-load results or international-network guarantees. Public-origin performance, real provider latency and load limits remain to be tested after hosting setup.

## Remaining launch blockers and security/operational concerns

- **BLOCKER:** no public production URL, Vercel project connection, hosted PostgreSQL database or production Clerk keys/callbacks are configured. No public HTTPS/TLS check, DNS change or deployment rollback has been exercised.
- **BLOCKER:** no actual commercial PayPal account eligibility review, authorized real transaction/reconciliation test or live tax calculation has been verified. Commerce and PayPal approval remain false. Existing provider account switching remains disabled.
- **BLOCKER:** no verified invoice sender/email credentials or authorized recipient delivery test. Queue/mock tests do not establish inbox delivery.
- **BLOCKER:** seller legal country/name/address, support contact and four business policies remain unpublished/unverified. Shipping/tax/refund processes require the merchant's actual choices. Current checkout supports US shipping only; international sales are not complete.
- **BLOCKER:** the owner says the bags are ready and will provide verified stock. No positive stock or commercial photo-rights/composition verification has been invented. Use `docs/BAG-STOCK.csv` to record those details; preview bags remain available only in development.
- **HIGH:** no Ably credentials or real managed-stream/reconnection test. Polling is locally tested and accurately labeled.
- **HIGH:** production least-privilege database access, hosted backups/PITR and restore drills remain unconfigured. The encrypted local restore test is not a production backup service. `pg_dump` tooling is not installed here; the standard dump helper is prepared but was not executed.
- **HIGH:** no connected monitoring destination/alert test or scheduled production job. The Vercel configuration includes a daily maintenance task; invoice retry operations need a suitable more frequent scheduler/plan. No paid service plan was purchased.
- **HIGH:** actual production administrator login/MFA, password recovery, and authorized admin CRUD/fulfilment browser flows still need the operator's session and production services. Local authorization rejection tests do not establish these flows.
- **MEDIUM:** further cold-load/Lighthouse, complete accessibility, international-network and production-load checks remain. The old reference-photo matrix remains a development-only test with external ASOS reliability limitations; it is not a production launch gate and was not represented as passing here.

## Deployment status, code checkpoint and next operations

**Not published.** Vercel is prepared as the hosting target because this Next.js app uses request-scoped Node routes and hosted PostgreSQL. Its local embedded database must not be deployed. A local code checkpoint may be saved on `codex/launch-readiness-20261118`; it is not a production-ready certification or a deployed release. No code has been pushed as part of this launch pass until the blocked release can be reviewed safely.

Read `docs/CONNECT-SERVICES.md` for the account setup sequence and private environment-variable names. Sign in/create the Vercel and Neon accounts first; no passwords or secret keys belong in chat. Configure production Clerk, Resend and Ably next. Complete legal policies, verified bag stock/media and shipping/tax settings, then rerun `scripts/check-launch.mts` and the authorized provider/browser checks.

Operational routes once configured:

- `/admin/analytics`: private visitor activity and actual commerce metrics.
- `/admin/payments`: configure the commercial PayPal.Me link; no credentials are exposed here.
- `/admin/orders/<id>`: reconcile a real completed PayPal transaction and maintain verified fulfilment updates. Reconciliation never claims shipment/delivery automatically.
- `/orders/<id>/invoice`: owner-authorized paid PDF download after verification.
- `/api/jobs/maintenance`: authenticated retention, expired quote/counter cleanup and a bounded invoice retry batch.
- `/api/health`: non-sensitive database-backed availability check.

For a failed deployment, promote the previously verified immutable Vercel deployment; leave additive schema changes in place unless a separate reviewed recovery is approved. Restore into a separate database before any production recovery. Do not delete historical orders/payments to make tests pass.

The owner explicitly requires final confirmation before public publishing, live payment collection, DNS changes or destructive production operations. Those actions have not been performed. No successful launch is claimed.

## Evidence files

Raw results: `docs/repair/launch-preflight.json`, `production-browser-tests.json`, `dependency-audit.json`, `paypal-me-database-tests.json`, `activity-database-tests.json`, `database-tests.json`, `merchant-account-tests.json`, `backup-restore-test.json`, and `activity-latency-{desktop,tablet,mobile}.json`.

Local screenshots: `shots/production-home-{desktop,tablet,mobile}.png`, `production-empty-bags-{desktop,tablet,mobile}.png`, `activity-console-{desktop,tablet,mobile}.png`, `paypal-checkout-{desktop,tablet,mobile}.png` and `paypal-order-{desktop,tablet,mobile}.png`. Paid invoice fixture: `shots/paypal-me-invoice-test.pdf`. These artifacts are local test evidence, not real customer records or a public deployment.

## Supabase migration (18 November 2026)

Clerk has been replaced in application code with Supabase SSR authentication so the approved free Vercel hostname can be used. See SUPABASE-AUTH.md for setup, ownership migration limits and evidence. Production remains blocked until actual user email verification, TOTP, administrator authorization, production environment configuration and remaining launch checks are completed. No deployment or live commerce activation was performed.

## Vercel preview preparation, 27 November 2026

The owner requested a Vercel launch. The preflight still fails: email, scheduler secret, monitoring, inventory/policies/business verification and real administrator/commerce verification remain incomplete. Prepare only a Vercel-authenticated preview, with COMMERCE_ENABLED=false, PAYPAL_ME_LIVE_APPROVED=false and SITE_INDEXABLE=false. Do not promote this as a production-ready store. Preview has no production database or authentication credentials; the catalog correctly remains empty and sign-in unavailable. Existing design is preserved. Vercel Node was corrected from 26.x to the project's 24.x; the build now explicitly uses the previously verified webpack compiler. All 66 unit tests pass. Hosted build/runtime checks are recorded separately when complete.
