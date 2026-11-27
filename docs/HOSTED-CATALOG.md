# Uploaded-bag hosted catalog transfer

The owner requested a public catalog without the Vercel sign-in gate and transfer to the existing hosted Prisma database. Import only the 12 owner-uploaded bags from src/data/user-bags.json, with their existing USD prices (150–200 dollars) and controlled /media/user-bags JPEG files. No ASOS reference products, customer accounts, orders, credentials or payment records are copied. Unknown stock stays zero. Descriptions explain that availability awaits confirmation and purchases are unavailable.

scripts/import-user-bags.mts validates all 12 unique records and image files, creates products and audit records in one transaction, preserves existing records and inventory, and verifies persistence. Isolated database test passed: first run created 12; second run created 0 and found 12. TypeScript passed. Commerce remains disabled.

The opt-in FORME_IMPORT_USER_BAGS build flag runs additive Prisma migrations and the idempotent import inside the FORME Vercel build, using its private DATABASE_URL without exporting that credential. The flag must be disabled after successful import. Hosted connection scope and final import/public-access evidence remain pending.
