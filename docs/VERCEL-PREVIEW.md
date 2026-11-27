# Vercel preview — 27 November 2026

Source: private repository itzcox/FORME, branch codex/launch-readiness-20261118, commit 5a6e221621b1718b5190265934eee5579a0285d6.

The initial Git push unexpectedly triggered a production-target build. It was canceled before completion (dpl_6QEcpMXueuPeq25wKoJ6j9rzC8HD). A separate staging/preview deployment was explicitly requested: dpl_BVXnZ9wXUA6H2ktBnyRM8fMo8Ukn. Its build is pending verification. Do not promote it automatically.

Preview gates: COMMERCE_ENABLED=false; PAYPAL_ME_LIVE_APPROVED=false; SITE_INDEXABLE=false. Vercel Authentication remains enabled. Production database and Supabase credentials have not been copied into Preview. The preview therefore shows an empty production catalog and unavailable sign-in, preserving fail-closed behavior. Existing FORME layout, colors and typography are unchanged.

Validation: 66 unit tests passed, fresh local production build passed with webpack (existing Ably/keyv warning). No real payment, hosted database persistence, customer email, account verification or authenticated admin operation is claimed as verified.

Remaining public-store blockers: verified sellable stock, production migrations/persistence verification, business/policy details, real authentication and MFA verification, transactional email, secure scheduled maintenance, monitoring/backups, and commerce provider eligibility and payment tests. Default production hostname and Git automatic-deployment branch must be reviewed before future pushes or production deployment.
