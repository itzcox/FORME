# Uploaded-bag hosted catalog transfer

The owner requested a public catalog without the Vercel sign-in gate and transfer to the existing hosted Prisma database. Import only the 12 owner-uploaded bags from src/data/user-bags.json, with their existing USD prices (150–200 dollars) and controlled /media/user-bags JPEG files. No ASOS reference products, customer accounts, orders, credentials or payment records are copied. Unknown stock stays zero. Descriptions explain that availability awaits confirmation and purchases are unavailable.

scripts/import-user-bags.mts validates all 12 unique records and image files, creates products and audit records in one transaction, preserves existing records and inventory, and verifies persistence. Isolated database test passed: first run created 12; second run created 0 and found 12. TypeScript passed. Commerce remains disabled.

The opt-in FORME_IMPORT_USER_BAGS build flag runs additive Prisma migrations and the idempotent import inside the FORME Vercel build, using its private DATABASE_URL without exporting that credential. The flag must be disabled after successful import. Hosted connection scope and final import/public-access evidence remain pending.

## Hosted import completed, 27 November 2026

The owner explicitly approved the FORME database connection. The existing Production DATABASE_URL scope was preserved and Preview was added; the sensitive credential was neither read nor exported. An initial approval review rejection was resolved by checking the existing scope and documenting that Production access was unchanged.

Vercel build dpl_DsVrxY8k32RnyMSc6TQYPLdkp7b7 successfully applied the existing additive migrations and logged: created=12, existing=0, verifiedProducts=12, checkoutEnabled=false, stockInvented=false. The one-time FORME_IMPORT_USER_BAGS flag was reset to false after that confirmation. Public route verification follows after the deployment becomes ready. The Vercel SSO gate was removed at the owner's request; an anonymous HTTP request returned 200 without redirect, while the admin activity endpoint still returned 403 and checkout returned enabled=false.

Public verification passed after deployment became READY: /bags returned 200 with 12 distinct product links, the Orchid Charm Bag detail returned 200, its JPEG returned 200/image-jpeg, and no route redirected to Vercel login. /api/admin/activity remained 403; /api/checkout returned enabled=false. Actual browser inspection showed the uploaded bag photographs and prices. Screenshot: shots/hosted-bags.jpg. The stable public alias now points to dpl_DsVrxY8k32RnyMSc6TQYPLdkp7b7. Only the uploaded bags were transferred; no ASOS-reference clothing was imported or represented as verified stock.

## Full catalog authorized by owner

The owner confirmed possession/stock of the remaining catalog and requested that everything be added. Prepared 1,056 catalog entries with 1,056 downloaded and validated controlled JPEG files (no missing downloads). Names, existing prices, USD/GBP currencies and five catalog sections are preserved. No stock quantities were supplied, so every newly created variant starts at zero and checkout remains disabled. GBP products are explicitly rejected by the USD checkout paths.

Isolated PostgreSQL import: first run created 1,056 and verified persistence; second run created zero and found 1,056. No existing product or stock data is overwritten. The additive currency/section migration was tested locally. Hosted deployment and anonymous section/image checks remain pending until the new build completes.
