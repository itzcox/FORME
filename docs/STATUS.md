# Delivery status

## Latest full audit

See [WEBSITE-AUDIT.md](WEBSITE-AUDIT.md) for the current feature matrix, confirmed fixes, security concerns, test evidence and screenshot gallery. The preview remains **not production-ready**. Browser interactions pass; PostgreSQL/Clerk/Stripe service-backed flows are unverified, external ASOS media is unreliable, and payment reconciliation plus several admin modules remain launch blockers. Keep commerce disabled.

## Working in the no-services preview
- Owner's Chalk & Ink palette and Instrument Serif / Geist typography.
- Editorial homepage in the requested section order; curated edit instead of fabricated bestsellers.
- Desktop navigation and full-height accessible mobile menu.
- Category routes, text search, category/size/color/material/price filters and price/name sorting.
- Product pages, size validation, color selection, full-size image link and related pieces.
- Wishlist and variant-aware bag persisted on the current browser, quantity controls and removal.
- Checkout summary, explicit preview labeling and disabled preview purchases.
- Informational/support/policy routes with honest launch limitations.
- Admin preview denies access to business records; mutation endpoints independently require admin authorization.

## Implemented code, requires connected-service testing
- PostgreSQL schema and Prisma client; products and per-size/color SKU inventory.
- Clerk sign-in/account integration and server-checked administrator claims.
- Admin product draft creation, publish/archive, per-variant stock and audit logs.
- Order overview and details, database-derived metrics scoped to latest 100 orders, category counts.
- Paid-order-only fulfilment updates and sequential, audited tracking milestones.
- Server-priced Stripe hosted checkout with atomic inventory decrement and idempotent session creation.
- Signed Stripe webhook, duplicate-event ledger, payment-amount validation and expired-session stock release.
- Owned order history and tracking; newsletter consent persistence and token unsubscribe.

## Not implemented / not ready for launch
- Production catalog import into PostgreSQL, nested category/collection records, tags and detailed product attributes.
- Real photography, variant-specific image associations, verified composition/fit/measurements, mobile swipe gallery, reviews and recently viewed.
- Product editing form, media uploads/Cloudinary, advanced catalog management.
- Complete customer/address/discount/collection/content/support/settings admin modules; richer analytics and charts.
- Redis/BullMQ jobs, processing reminders, Resend mail delivery and Sentry integration.
- Guest order lookup, invoice downloads, return requests, refunds/disputes and reconciliation UI.
- PayPal, crypto and manual checks. Eligibility must be verified first; none are advertised as enabled.
- Shipping rates/methods, verified tax configuration and promotion codes.
- Cross-device bag/wishlist, persistent address book and role management.
- Persistent rate limiting, bot/fraud controls, enforced administrator MFA, comprehensive CSP, backups and recovery testing.
- Reservation recovery when Stripe accepts a checkout but the database cannot record its session ID. Current code retains that reservation and logs it for reconciliation, rather than risking overselling. This must have an operational recovery path before commerce is enabled.
- Production migration deployment, Vercel hosting, domain, business policies and merchant service setup.
- Real-database concurrency/integration tests, signed Stripe test-mode payment matrix, accessibility audit, real iOS/Safari and hardware testing.

## Test evidence
Production build and strict type check pass. Five unit tests cover reference catalog provenance and safety, plus cart quantity/shape validation, duplicate-variant consolidation and fulfilment transition rules. Six browser tests (three flows on desktop/mobile Chromium) cover all 12 imported ASOS photos and renamed listings, shopping variant validation, wishlist persistence, preview payment blocking, catalog filtering and unauthorized admin mutation rejection. Responsive screenshots at 1440, 1024, 768, 390 and 320 show all images loaded and no horizontal overflow.

Visual gate findings are recorded separately. The skill's universal marketing-page rules conflict with parts of the owner's specific commerce layout (for example, supplied hero copy, two-column phone catalog, full-bleed editorial imagery and a simple newsletter). No claim is made that the skill gate passed.


## Womenswear reference update
Twelve ASOS DESIGN garments now replace the original women's stand-ins, with new FORME display names, original brand/source links and source-price snapshots. See ASOS-REFERENCES.md. These are non-purchasable preview records, not verified inventory.


## Expanded catalog update
The preview now contains exactly 22 distinct products in each of the 48 categories from the master brief: Women 286, Men 242, Footwear 176, Bags 154, Accessories 198. Total: 1,056 unique source product IDs and photographs. All have new display names and original ASOS brand/source metadata. The original 12 renamed ASOS pieces and their routes are preserved inside these counts.

All category routes and category directories are implemented, with 44-item incremental loading for main sections. Six UK-only watch references retain GBP prices and region-availability notes; no exchange-rate conversion is invented. Bag subtotals are grouped by currency. Nine unit tests verify the catalog contract, distinct source identities, genuine watch types, money precision, separate currency totals and the commerce trust boundary. The full browser matrix decoded all 1,056 images and verified 22 items on all 48 category pages. Separate mobile/desktop checks cover browsing, filters, wishlist, bag, disabled preview purchases and admin access.

Source snapshots are in `src/data/asos-source.json`; `pnpm catalog:build` validates and regenerates `asos-products.json` and `catalog-taxonomy.json`. Coordinating outfits may be listed as separate co-ord pieces; their display names and original descriptions do not promise a complete set.
