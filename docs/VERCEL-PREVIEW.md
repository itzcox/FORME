# Vercel preview — 27 November 2026

Source: private repository itzcox/FORME, branch codex/launch-readiness-20261118, commit 5a6e221621b1718b5190265934eee5579a0285d6.

The initial Git push unexpectedly triggered a production-target build. It was canceled before completion (dpl_6QEcpMXueuPeq25wKoJ6j9rzC8HD). A separate staging/preview deployment was explicitly requested: dpl_BVXnZ9wXUA6H2ktBnyRM8fMo8Ukn. Its build is pending verification. Do not promote it automatically.

Preview gates: COMMERCE_ENABLED=false; PAYPAL_ME_LIVE_APPROVED=false; SITE_INDEXABLE=false. Vercel Authentication remains enabled. Production database and Supabase credentials have not been copied into Preview. The preview therefore shows an empty production catalog and unavailable sign-in, preserving fail-closed behavior. Existing FORME layout, colors and typography are unchanged.

Validation: 66 unit tests passed, fresh local production build passed with webpack (existing Ably/keyv warning). No real payment, hosted database persistence, customer email, account verification or authenticated admin operation is claimed as verified.

Remaining public-store blockers: verified sellable stock, production migrations/persistence verification, business/policy details, real authentication and MFA verification, transactional email, secure scheduled maintenance, monitoring/backups, and commerce provider eligibility and payment tests. Default production hostname and Git automatic-deployment branch must be reviewed before future pushes or production deployment.

## Verified hosted result

Deployment dpl_44ShfYriiRw7pyL1pw4fi7uz2HXJ (commit ab06b6af79a02bf4f30ac2679fdaf81f4199fb32) is READY in staging:
https://forme-ojd61idja-coxx1.vercel.app

The original staging attempt failed because pnpm required an explicit decision for the Linux embedded test-database install script. That script is now explicitly denied in pnpm-workspace.yaml; normal Prisma/esbuild approvals remain unchanged. Installation and hosted build succeeded. Automatic Git deployment is disabled in vercel.json; explicit deployments remain possible.

Verified hosted HTTP 200: homepage, /bags, /account, /admin, /api/checkout, /api/paypal-me, /robots.txt. Both checkout configuration endpoints returned enabled=false and shipping=[]. robots.txt disallows all indexing; homepage includes noindex and no development-preview banner. Homepage was opened and visually inspected in the actual browser; screenshot: shots/vercel-preview-home.jpg. The catalog is empty and account services are unconfigured in this isolated preview. A 200 administrator gate is not proof of authenticated admin access.

This is a protected online preview, not a completed public-commerce launch. No live payment activation or production promotion was performed. Next: verify business inventory/policies, hosted database migrations and persistence, authentication/admin MFA, email, maintenance, monitoring/backups and real provider test transactions before public sales.
