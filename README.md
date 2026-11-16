# FORME.

Contemporary fashion commerce built with Next.js, TypeScript, PostgreSQL/Prisma, Clerk, Stripe, Radix UI and the owner's Chalk & Ink design system.

## Run

```sh
pnpm install
pnpm db:generate
pnpm dev
```

Open http://127.0.0.1:3000. The storefront runs without external accounts in a clearly labeled design preview. Preview products are not purchasable.

See [service setup](docs/SETUP.md), [delivery status](docs/STATUS.md), [implementation plan](docs/IMPLEMENTATION.md), and the owner's [master brief](docs/master-brief.txt).

## Checks

```sh
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

The browser suite uses Microsoft Edge on Windows. Set a different Playwright browser channel for other platforms.

## Important

This is a working development foundation, not a finished production store. Keep `COMMERCE_ENABLED=false` until the remaining launch work is implemented and verified. Enter secrets only in local ignored environment files and hosting settings, never in Git or chat.

## Design guidance credit

Design review used Unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0. Its guidance informed the review process; FORME.'s supplied brand brief remains the visual authority. Stand-in photography comes from Unsplash and must be replaced with owned, licensed product assets before launch.
