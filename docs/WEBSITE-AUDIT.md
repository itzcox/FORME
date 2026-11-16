# FORME. website audit

Audit date: November 15, 2026, America/Los_Angeles. Scope: the complete repository against `master-brief.txt`, local development browsing, and the local production build. **Verdict: not production-ready.** Keep `COMMERCE_ENABLED=false`.

The approved Chalk & Ink identity was preserved. This audit fixes behavior, accessibility and responsive defects; it does not replace the palette, typography, editorial composition or homepage sequence.

## Evidence and limits

- Visited 173 page/device combinations: all 48 subcategories on desktop, all main customer routes and all 13 admin sections, plus representative product, account, tracking and order-detail routes. Desktop 1440×900, tablet 768×1024, mobile 390×844.
- Requested every one of the 1,056 product URLs: 1,056 returned HTTP 200 and the expected product name. This verifies routing, not inventory or every product's commercial facts.
- Captured 42 major-page screenshots, plus six populated cart/checkout screenshots. See [screenshot gallery](audit/screenshots/index.html).
- Tested real local HTTP protections with 11 API requests. Unauthorized admin writes return 403; unconfigured commerce/newsletter/webhook services fail closed; the temporary import endpoint returns 404.
- Unit tests cover business rules and mocked route handlers. Mocked Stripe/Prisma tests are **not** evidence of actual payments, committed database transactions, concurrent stock safety or working credentials.
- No PostgreSQL, authenticated Clerk admin account or Stripe test environment was available. No live payment or sandbox payment was processed. No database persistence, real inventory change or real order creation is certified.
- Browser coverage is Microsoft Edge/Chromium, with mobile emulation and a synthesized menu tap. Physical devices, Safari/iOS, screen readers and production hosting were not tested.

## Fully verified within the preview

| Feature | Tested behavior |
|---|---|
| Catalog | 22 records in each of 48 subcategories; 1,056 unique source products, names and routes; original 12 product routes retained |
| Browsing | Five main sections, category directories, breadcrumbs, 44-item incremental loading and expected category counts |
| Search and filters | Search input and initial URL query; category, size, color, material and price filtering; ascending price sort; empty-state recovery |
| Product selection | Required size validation, selected color/size controls, bag addition and source links |
| Wishlist | Add, remove, reload persistence, and readiness protection while saved data loads |
| Bag | Add, increment, decrement, ten-item cap, remove, reload persistence, separate USD/GBP subtotals |
| Checkout safety | Preview payment button disabled; server refuses unconfigured checkout and foreign-origin requests |
| Accessibility behavior | Skip link, dialog keyboard containment, Escape, focus restoration, reduced-motion scrolling and mobile account/wishlist navigation |
| Failure states | Corrupt saved bag discarded; blocked/full browser storage does not crash this session; unavailable photos have labeled fallbacks |
| Route protection | Malformed nested routes and unknown products/admin sections return 404; anonymous admin mutations return 403 |

Photos are a significant qualification: the initial full image matrix decoded all 1,056 photos, and the representative dresses tests subsequently passed. However, independent fresh browser and performance runs received HTTP 403 / blocked responses from ASOS media. A fallback is an honest failure state, **not** a repaired photograph. Reliable product photography remains a release blocker.

## Partially implemented or unverified

| Area | Code present | What remains unverified or incomplete |
|---|---|---|
| Database | Prisma PostgreSQL models and initial migration | Migration execution, real writes/restarts, backups, restore, concurrent transactions and data retention |
| Identity | Clerk sign-in/profile integration; server-side admin metadata check; customer ownership query | Actual registration, login/recovery, MFA, sessions and authenticated role/ownership tests |
| Payments | Server-priced Stripe Checkout, stock reservation, signed webhook handler, event deduplication and amount/session checks | Real test-key checkout, signed HTTP webhook delivery, duplicate delivery against PostgreSQL, decline/expiration/concurrency and reconciliation |
| Product management | Draft creation, patch API, publish/archive, variant stock form and audit writes | Authenticated operation and persistence; full edit/delete/bulk/image-upload workflow |
| Orders | Historical order-item snapshots, payment status, account list, admin order detail | Real order creation, customer access, guest access and complete order lifecycle |
| Fulfilment | Paid-only sequential staff milestones, evidence fields and audit events | Actual staff writes, carrier evidence and customer timeline backed by persisted events |
| Gallery and fit | Full-image link; conditional thumbnail code; size-guide disclosure | Multi-angle asset coverage, mobile swipe gallery, garment measurements and stock-aware size/color combinations |
| Newsletter | Consent validation and subscription/unsubscribe handlers | Live database persistence, delivery provider, double opt-in/abuse controls and outgoing unsubscribe links |
| Analytics/payments/customers | A shared table and totals over the latest 100 orders | Dedicated operational reports, financial transaction ledger, customer management, charts and exports |

## Admin coverage

Every navigation destination was opened. Without authentication/database configuration each correctly shows a protected-state notice and no business records. That is the only admin state verified in the browser.

| Section | Implementation found in source |
|---|---|
| Overview | Latest-100-order summary and table |
| Products | Product/variant listing; draft form; publish/archive control |
| Categories | Read-only grouping of product categories |
| Collections | Placeholder notice |
| Inventory | Variant stock listing and stock-setting form |
| Orders | Latest orders, detail, event history and next-milestone controls |
| Payments | Shared order summary/table; no dedicated payment ledger |
| Customers | Shared order summary/table; no customer editor |
| Discounts | Placeholder notice |
| Analytics | Shared latest-100-order metrics; no full analytics module |
| Content | Placeholder notice |
| Support | Placeholder notice |
| Settings | Placeholder notice |

## Tracking truthfulness

Customer tracking renders stored `TrackingEvent` records scoped to the signed-in owner. No timer or elapsed-day code was found that advances delivery. The Stripe handler records `PAYMENT_CONFIRMED`, not a delivery event. Mocked handler tests verify that unpaid orders, skipped milestones, blank shipping/delivery evidence and invalid checkout-session references are rejected. Shipment now sets `deliveryStatus=IN_TRANSIT`.

This is verified code behavior under controlled tests. A real, paid order progressing through PostgreSQL and the authenticated admin remains untested. Guest tracking is explicitly unavailable. Follow-up reminders, carrier exceptions, internal notes and customer contact tools are missing.

## Confirmed issues fixed

| Issue | Fix | Validation |
|---|---|---|
| Partial/corrupt local bag data could reach rendering | Validate required product, variant, money and quantity fields before restoring | Unit tests and three-size browser checks |
| Storage quota/privacy failures could crash updates | Catch persistence failures and retain usable session state | Three-size blocked-storage tests |
| Wishlist updates could race initial saved-data restoration | Disable save/add controls until storage initialization finishes | Final persistence/browser checks |
| Bag closing left keyboard focus on the page body | Restore focus to the actual opener; retain dialog containment | Keyboard tests at all three sizes |
| Product image's intrinsic 900px width overflowed tablet columns | Constrain grid tracks and the existing gallery image frame | Loaded-image fixture and failed-image tests at all three sizes; refreshed screenshot |
| Photo errors before hydration could miss the error handler | Check already-failed images after mount; render a labeled fallback | Forced network-failure tests |
| Compound source color names produced transparent CSS swatches | Use supported color tokens or the existing stone fallback; keep original labels | Final rendered swatch scan |
| Editorial paragraph contrast was 4.23:1 on Stone | Use the approved Ink token for that text | Automated accessibility recheck |
| Size/color group labels were attached to generic containers | Give the labeled containers semantic group roles | Targeted browser assertions and accessibility recheck |
| Extra/unknown URL segments silently rendered valid pages | Enforce supported route shapes and admin section names | Three-size 404 tests |
| Database footwear/bags could land in the wrong main section | Resolve recognized footwear/bag categories through the taxonomy | Unit regression tests |
| New search URL could reuse stale catalog state | Key the catalog by path and initial query | Initial query browser coverage; remount behavior inspected in source |
| Delivery evidence could be blank/whitespace | Trim evidence and require it for shipment and delivery milestones | Mocked authorized-handler tests |
| Shipped orders retained `AWAITING_DISPATCH` | Write `IN_TRANSIT` with the shipment milestone | Mocked transaction assertions |
| Signed event could reference a different stored checkout session | Check the stored Stripe session identity | Mocked mismatch rejection test |
| Newsletter database/form errors lacked usable responses | Return safe retry errors and reject malformed unsubscribe bodies | Mocked handler tests |
| Generic unit-test discovery included Playwright specs | Add an explicit unit-test configuration | Standard unit command passes |

## Remaining findings, in priority order

| ID | Severity | Finding and required action |
|---|---|---|
| R1 | P0 | No tested service-backed commerce environment. Configure isolated PostgreSQL/Clerk/Stripe test services and verify migrations, authorized/unauthorized roles, real stock writes, orders and complete sandbox payment flow before enabling commerce. |
| R2 | P0 | Checkout commits stock reservation before Stripe session creation. A definite Stripe rejection can leave stock reserved; an ambiguous network/database failure requires reconciliation. Retries create fresh orders. Implement tested recovery, reservation expiry/reconciliation and request-level retry protection before taking money. |
| R3 | P1 | Hotlinked ASOS photographs are unreliable (fresh-load HTTP 403 observed). Source prices, stock, measurements and resale/media permissions are unverified. Replace with authorized, controlled product assets and verified commercial records. |
| R4 | P1 | No application rate limiting, request-size limits, reservation-abuse protection or verified administrator MFA configuration. Test abuse controls and the authenticated authorization boundary before public commerce. |
| R5 | P1 | Refunds, disputes, a payment ledger and PayPal/crypto/manual-check workflows are missing. Wallet availability is merchant/device dependent and untested; do not advertise support from the mere presence of Stripe code. |
| R6 | P1 | Shipping rates/methods, persisted fulfilment address, complete tax/discount breakdown, confirmation emails and invoice retrieval are incomplete. The current order model does not preserve the full shipping/customer invoice data needed to fulfil an order independently. |
| R7 | P1 | Multiple admin modules are placeholders; other modules share a limited latest-100-order view. Finish actual collections, discounts, content, support/settings and operational order/payment/customer controls. |
| R8 | P2 | Customer experience gaps: guest order lookup, address book, account order detail, verified reviews, recently viewed, real measurements, stock-aware variants and availability filter. Sale currently has no records; New In is not a dated release selection; Collections is a general catalog, not a collection-management feature. |
| R9 | P2 | Production catalog exceeded the skill's request budget (115 desktop / 122 mobile during full scroll). Parsed JS was about 690 KiB. Optimize prefetch/payload and image delivery after real media is available, then repeat controlled performance tests. |
| R10 | P2 | Business policies/contact information, media permissions, monitoring, backups/restore and SEO delivery remain incomplete. Route-specific listing metadata, sitemap/robots endpoints and product structured data are absent. Local responses have no CSP/HSTS; test CSP with real service domains and verify HTTPS/HSTS at the deployed host. |

Remaining findings: 2 P0, 5 P1, 3 P2. These are launch work and external test prerequisites, not claims that absent integrations passed.

## Design and technical quality

| Dimension | Score / 4 | Evidence |
|---|---:|---|
| Accessibility | 3 | Contrast defect fixed; automated selected-template checks and keyboard tests pass. Manual review/screen-reader work remains. |
| Performance | 1 | Local rendering is quick, but image failures and catalog request budget fail the production performance check. |
| Theming | 4 | Gallery White `#F8F7F4`, Ink `#1C1D1B`, Stone/Olive, Geist and Instrument Serif retained; no dark theme required by the approved brief. |
| Responsive design | 3 | Desktop/tablet/mobile checked; tablet image overflow fixed; four/two-column catalog retained. Physical hardware/Safari not tested. |
| Implementation integrity | 2 | Coherent FORME. visual system and honest preview labeling, but essential commerce/admin modules remain incomplete. |
| Total | **13/20** | Acceptable visual foundation with significant launch work. This is not a production certification. |

Impeccable's source detector returned no findings. Unslop's signs review found no reason to replace the approved visual world; remaining uppercase editorial marks, square photography and typography were retained under the owner's brief. Taste's performance checker was run against the production homepage and catalog; it did **not** pass. Its four-family homepage finding counts Next.js's two generated fallback faces as additional families: only two font files/families are shipped, so that specific finding is a false positive. Broken image requests and excessive catalog requests are genuine. No design gate pass is claimed.

## Performance and security results

Production measurements used three runs at 1440px and 390px. Homepage median FCP/LCP was roughly 0.52s desktop and 0.52/0.70s mobile; catalog roughly 2.31s desktop and 0.45s mobile. CLS measured 0.000. These are local CPU-browser observations on a busy host, not mobile network/field Core Web Vitals. Failed photos understate the transfer cost of a fully populated store. The performance command exited with failures; do not use these timings as a launch pass.

The dependency audit reported zero known advisories at audit time. Source scan found no live Stripe/private-key patterns in the inspected application/configuration files; only `.env.example` is tracked. Production HTTP responses include `nosniff`, `X-Frame-Options: DENY` and strict-origin referrer policy; the framework branding header is disabled. This is a bounded code/dependency/header review, not a penetration test.

## Test results and artifacts

Final command outcomes are recorded in [audit results](audit/RESULTS.md). Checked-in evidence is in `docs/audit/`; working copies are in `shots/audit/`:

- `results.json`: complete route crawl, 1,056 product requests and 11 HTTP boundary checks.
- `recheck.json`: refreshed screenshots, overflow, swatches, photo failures and automated accessibility results after fixes.
- `dependencies.json`, `security-headers.json`, `impeccable.json`: mechanical security/design evidence.
- `performance-home.json`, `performance-catalog.json`: production performance results, including failures and host-load qualifiers.
- `index.html`: device-filtered screenshot gallery.

Screenshots include home, dresses, product detail, wishlist, empty/populated cart and checkout, account, tracking, and protected admin overview/products/orders/payments/inventory/analytics at all three sizes. They faithfully retain upstream photo failure states; no replacement images or mock business records were inserted into audit screenshots.

## Production-readiness decision

**Do not launch paid commerce.** The preview is suitable for continued design/content review. First provide verified catalog assets, configure an isolated test environment, close R2/R4, and test actual database/authentication/payment/fulfilment flows. Complete shipping, customer communications, finance, policies and necessary admin modules before enabling purchases. Re-run security, accessibility and performance checks against the deployed test environment. Final visual polish should preserve the existing FORME. identity.
