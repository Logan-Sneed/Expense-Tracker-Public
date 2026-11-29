# Test plan and reproduction

Scope: the local portfolio candidate. Requirements are reconstructed from the existing implementation and the authorized remediation brief, not historical stakeholder interviews. See [requirements](REQUIREMENTS.md) and [executed results](TEST-RESULTS.md).

## Commands

```sh
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm audit --json
npm run build
npm run test:e2e
```

`test:e2e` expects a successful production build and starts the loopback server on port 4321 when none is running. Local execution uses installed Google Chrome. In Linux CI, install the browser using `npx playwright install --with-deps chromium`. `npm run verify` sequences lint, type checking, units, build and browser tests. The workflow also runs `npm audit --audit-level=moderate`. The recorded local RC2 checks are separate from [hosted GitHub Actions runs](https://github.com/Logan-Sneed/Expense-Tracker-Public/actions/workflows/verify.yml) at published commits.

Tests use one worker, isolated contexts, fictional fixtures and no real financial records. Real browser captures are not generated mockups. For release verification, confirm port 4321 is unused before starting the runner so no stale server is reused. Run in a disposable local copy to retain raw logs, reports, profiles and screenshot recaptures privately; the release's selected screenshots stay unchanged. Generated reports are not automatically part of the public file selection.

## Coverage and oracles

- UNIT-001–021: decimal/cents and safe-integer boundaries, calendar/leap dates and timezone display, currency, summaries, tie handling, filters, RFC-style CSV quoting and formula prefixes, field validation and deterministic demo generation.
- UNIT-036/037: maximum safe aggregate formatting and accepted large-value decimal/CSV precision, independently expected. E2E-039 exercises edit prefill/save and real CSV download at that boundary.
- UNIT-022–035: initialization, persistence, immutable edit identity, targeted deletion, fresh reads, conflicts, malformed/schema handling, read/write faults and demo overwrite protection.
- E2E-001–039: real-browser CRUD/cancellation, prefill/identity, modal focus/Escape/keyboard outline, independent hardcoded financial totals, search/combined filters, refresh and persistent browser restart, fault injection, validation, actual downloaded CSV parsed by a separate parser, demo confirmation, desktop/tablet/mobile overflow, axe checks, cross-tab refresh and western-timezone dates.
- SCREENSHOTS-001: reproducible ten-state capture with the 30-record fixture, consistent 1440×1000 desktop and 375×812 mobile viewport, and inventory metadata.

Browser totals use independent expected numbers instead of recomputing expected values with the production helper. CSV assertions parse the real downloaded bytes independently. Storage failures are injected at the browser API boundary and verify durable data and safe UI behavior. Unit checks include invalid calendar dates that native browser date inputs may prevent entering interactively.

## Evidence and acceptance

Every executed automated case has a stable ID in its title. Exact expectations remain in the test source. The public summary records counts, execution context and limits; raw case reports with durations and errors are retained privately. Failures are preserved separately when reruns occur. The final report distinguishes a failed test oracle from a confirmed product defect. Build and process exits are recorded separately from behavioral assertions.

The accessibility checks inspect WCAG A/AA-tagged axe rules, requiring no serious/critical violations and no color-contrast violations in dashboard, form and validation states. Keyboard checks cover focus containment/return and visible outline. They do not establish complete WCAG conformance, screen-reader usability or every browser/OS combination.

Responsive checks cover 375, 768 and 1440 CSS-pixel widths and verify no document overflow and reachable controls. Real physical touch devices, Firefox and WebKit are not executed. Financial precision is bounded by safe integer cents and validated numeric round trips; this is not a bank-grade ledger.

## Reproduction boundaries

The independent audit is complete; another general audit is not required for this remediation. To reproduce checks, reinstall from the clean archive and run the commands above. Covered scenarios include edit identity, month boundaries, CSV literal formulas and multiline values, malformed/read/write storage preservation, demo non-overwrite, persistent restart and keyboard dialogs. Review screenshots against the running app. Recheck time-dependent advisories when reproducing results. Publication authorization does not establish unknown historical authorship facts. A configured workflow is not proof of a hosted pass; inspect its actual run at the relevant commit.

