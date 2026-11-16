# Audit test results

See [the full audit](../WEBSITE-AUDIT.md) and [48 screenshots](screenshots/index.html).

| Check | Result |
|---|---|
| Unit suite | **31 passed**, four files. Service handlers use mocked Stripe/Prisma; these are not real payment or database integration tests. |
| TypeScript | **Passed**. |
| Functional browser suite | **36 passed** across desktop, tablet and mobile, without retries. Command: `node node_modules/@playwright/test/cli.js test --grep-invert 'every category has 22 working product images' --workers 1`. |
| Final semantic-role / intrinsic-image recheck | **3 passed**, one at each size. |
| Full route audit | **173 page/device visits**, all HTTP 200; caught one tablet overflow subsequently fixed and retested. |
| Every product URL | **1,056 / 1,056** returned the expected product page/name. |
| Real HTTP boundary requests | **11 / 11** expected status codes. |
| Initial full image matrix | All 1,056 decoded in that run. Later fresh-browser/performance runs received media HTTP 403. **External photo reliability fails**, despite later representative dresses checks passing. |
| Final accessibility/responsive recheck | **42 checked; zero automated violations, overflow, unhandled broken-image icons or transparent swatches**. There were 117 photo fallback occurrences across these captures, with contrast manual-review flags retained. Automated results are not a WCAG certification. |
| Production build | **Passed**; temporary catalog-import route absent. |
| Impeccable source detector | No findings. |
| Dependency advisory audit | No known advisories at audit time. |
| Production performance | **Failed**: blocked photos and excessive catalog requests. Generated fallback font-family counting is a documented false positive. |
| Real PostgreSQL, authenticated admin and Stripe sandbox integration | **Not tested: configured services unavailable.** |

The functional suite excludes repeating the 1,056-image matrix because independent fresh loads already established that the external media is unreliable. The matrix remains available in the normal full suite; rerun it after moving to approved, reliable media. Product URL checks verify routing, not every photograph, stock value or commercial fact.

Intermediate failures were investigated: stale removal locators in the new test were corrected; saved-state startup timing, early image errors, keyboard focus and tablet image sizing were fixed. One browser-worker allocation failure was avoided with sequential execution. A development refresh aborted an in-flight navigation; the final functional run started after source edits stopped and passed without retries.

Browser: installed Microsoft Edge/Chromium, including mobile emulation and synthesized menu touch. Physical devices, Safari/iOS, screen readers and hosted production were not tested.
