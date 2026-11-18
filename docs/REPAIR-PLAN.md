# Production repair plan

Commerce remains disabled. Preserve the approved FORME. visual system throughout.

1. **R1 — Test infrastructure:** discover existing credentials without exposing them; create a loopback-only isolated PostgreSQL cluster, migrate it, and verify persistence. Clerk/Stripe/PayPal/email sandbox verification waits for actual credentials. Never add a production authentication bypass.
2. **R2 — Reservation correctness:** implement request idempotency, atomic reservation/release, recovery after definite provider rejection, conservative handling of ambiguous provider outcomes, expiry/reconciliation, signed-event deduplication and concurrent-stock tests against PostgreSQL.
3. **R3 — Controlled media:** remove runtime hotlinks. Only ingest photographs with documented authorization into controlled storage. Preserve image frames; clearly identify unavailable media until authorized assets arrive. Keep original source metadata as provenance, not as runtime image delivery.
4. **R4 — Security:** shared database-backed rate limiting, bounded request bodies, enforced recent administrator MFA, ownership checks, auditable mutations and job authorization. Verify real Clerk MFA when credentials are supplied.
5. **R5 — Payments:** build audited payment/refund records and provider boundaries; implement Stripe, PayPal and manual-check operations in sandbox-first mode. Crypto requires an eligible merchant and approved provider; do not present an invented integration as available. Never mark manual payments paid on shopper assertion.
6. **R6 — Orders:** persist shipping/customer/tax/discount snapshots; verified shipping-rate configuration, invoices, outbox emails, processing reminders, internal notes and delivery exceptions. Reminders do not advance fulfilment.
7. **R7 — Admin:** replace placeholder modules with validated database-backed collections, discounts, analytics, payments, customers, content, support and settings, using the existing light-theme components and layout.
8. **R8 — Customers:** owned order details, secure guest lookup, addresses, stock-aware variants, availability filtering, verified reviews/recent history and truthful collection/new/sale selection. Real garment measurements remain merchant input.
9. **R9 — Performance:** stop unnecessary product prefetch, reduce catalog payload and client dependencies, serve controlled appropriately sized images; repeat production measurements.
10. **R10 — Operations/SEO:** metadata, robots, sitemap, conditional truthful product structured data, tested headers, monitoring hooks, backup and restore tooling. Business identity, policies, eligibility and production hosting remain explicit external inputs.

For each issue: implement, run affected checks, record actual results and blockers. Finish with browser regressions at desktop/tablet/mobile and a detailed readiness report. No live activation.
