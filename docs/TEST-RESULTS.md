# Executed test results

Release **1.0.0-rc.2** curates the independently audited RC1 application without changing monetary or other application logic. [Public test summary](qa/public-test-results.json) records the execution context, actual outcomes, provenance and verification limits. Raw diagnostic reports, traces and historical logs remain private.

## Independent RC1 audit

The independent audit concluded **READY AFTER MINOR REMEDIATION, 90/100**. It reproduced 37 unit tests and 40 supplied browser cases, lint, TypeScript, a fresh production build/start and a zero-advisory npm audit. It additionally passed ten targeted browser checks, four grouped money checks and an independently parsed seven-record CSV. No remaining application-code defect was confirmed.

Execution used Windows, Node 24.18.0, npm 11.16.0 and real installed Chrome through Playwright 1.65.1, with an additional Chromium-based Edge check. This does not establish Firefox/WebKit or physical-device compatibility. The independent audit's complete raw evidence is retained privately.

## Focused RC2 verification

The current sanitized summary distinguishes these newly executed RC2 checks from the inherited independent audit: clean install, lint, type checking, **37 unit tests**, fresh production build/start, **40 supplied browser cases**, dependency audit, exact file selection, privacy/link checks and Git checkout integrity. Outcomes are populated only from the actual recorded command results. These are local RC2 results, not hosted CI outcomes. The public source migration is owner-authorized; [GitHub Actions](https://github.com/Logan-Sneed/Expense-Tracker-Public/actions/workflows/verify.yml) records hosted outcomes for each commit. No application deployment is included.

## Historical cents-boundary probe

The original discrepant two-line cents-boundary probe is **historical pre-fix evidence**, not proof of a current one-cent defect. Its unmodified raw bytes remain in the private frozen RC1 archive. The old label calling it a corrected probe was inaccurate and is withdrawn in this edition.

Current passing evidence is UNIT-036/037, E2E-039 and the independent auditor's money/UI/CSV checks, summarized in [public-test-results.json](qa/public-test-results.json). The accepted amount `90071992547409.90` remains `.90` through edit prefill, save and the actual CSV download. Adding one cent gives maximum safe aggregate `9007199254740991` cents and correctly displays `$90,071,992,547,409.91`; another cent is rejected. These are distinct cases. No correct monetary application logic was changed for RC2.

## Coverage and limits

Browser coverage includes CRUD/cancellation, edit identity, current local-month totals, combined filters, real persistent-browser restart, malformed/denied/failed storage, actual CSV download, formula prefixes, keyboard/modal focus and 375/768/1440-pixel layouts. Three axe states require no serious/critical or color-contrast violations under the configured rules; that is not full WCAG conformance or human screen-reader testing.

The independent audit already reproduced all ten genuine fictional-data screenshots pixel-identically; the selected images and screenshot inventory are preserved. The original failed baseline and intermediate runs are historical private evidence, not public release contents. The historical RC2 run did not execute hosted Linux CI. Non-Chromium engines, physical devices, human screen readers, deployment/penetration and exhaustive supply-chain review remain outside the recorded checks; current hosted results are tracked separately above. See [test plan](TEST-PLAN.md), [traceability](TRACEABILITY.md), [security](SECURITY.md) and [limitations](LIMITATIONS.md).
