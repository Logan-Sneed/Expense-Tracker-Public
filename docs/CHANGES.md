# Remediation and change log

Initial portfolio remediation: version 1.0.0-rc.1, prepared November 28, 2026 from private source commit `e2eddcc49bace3d9540b3167379fa2fc0878f7a6`. Changes are in an isolated local copy. No GitHub push, repository modification or deployment is part of this work.

## Confirmed findings and corrections

| ID | Confirmed original finding / cause | Affected files and correction | Verification |
|---|---|---|---|
| ET-01 | README contained generic create-next-app instructions, without product context or evidence. | `README.md`, `docs/*.md`: accurate product, install, usage, requirements, architecture, results and limitations. | Documentation/link and package review; independent reviewer should assess readability. |
| ET-02 | Generic Next metadata did not identify the product. | `app/layout.tsx`: descriptive title, description, application name and local-candidate noindex metadata. | Production build, browser title inspection. |
| ET-03 | Form always initialized blank values and generated a new ID; update spread that replacement ID into storage. Original browser reproduction confirmed both failures. | `components/ExpenseForm.tsx`, `app/page.tsx`, `lib/storage.ts`: initialize existing fields and pin the existing ID during update. | UNIT-024; E2E-003/016; baseline browser evidence retained. |
| ET-04 | CSV joined unquoted values with commas and allowed formula prefixes. | `lib/utils.ts`: quote every cell, double quotes, CRLF rows and protective apostrophes for dangerous prefixes. | UNIT-016–018; E2E-029 independently parses actual downloaded bytes. |
| ET-05 | Date-only values used UTC Date parsing and the new form default used toISOString. | `lib/utils.ts`, form and summary components: local-calendar default/display and string month classification. | UNIT-005–007/010; E2E-009/038. |
| ET-06 | JSON parse, storage access and writes had no error handling/schema guard. | `lib/storage.ts`, page/form: validate complete record sets, controlled errors, no automatic reset, success only after write. | UNIT-022–035; E2E-018–021/037. |
| ET-07 | Source contained no actual app screenshot package. | `tests/e2e/screenshots.spec.ts`, `docs/screenshots/`: actual deterministic fictional-data captures. | SCREENSHOTS-001 and inventory; images visually reviewed. |
| ET-08 | No dedicated tests or test scripts were present. | `tests/`, `playwright.config.ts`, package scripts and prepared workflow. | Executed local unit/browser reports; hosted results are reported separately for each published commit. |
| ET-09 | No app license or proof of provenance/publication permission was present. | `ATTRIBUTION.md`, `docs/SECURITY.md`: record evidence, Sophia uncertainty, contributions and release decisions. No LICENSE added. | Source/provenance review; the original app origin and any supplied starter assets remain unconfirmed. No project-specific institutional ban is established. |
| ET-10 | No reusable fictional fixture/init path existed. | `fixtures/demo.ts`, page/storage: 30 records, current/previous month, confirmation and fresh-read empty-only guard. | UNIT-020/021/033; E2E-030; screenshots. |
| ET-11 | Stock framework favicon/assets and font dependency remained. | `app/icon.svg`, layout/CSS: original ledger icon/system fonts; remove stock favicon and five unused framework SVGs. | Successful offline-font production build, actual screenshots and title/header check. |
| ET-12 | Unassociated labels, inaccessible overlay/focus behavior and weak focus/error semantics were visible in source. | All `components/*.tsx`, `app/globals.css`, page: associated labels/errors, dialogs, keyboard controls, visible focus, responsive light dashboard. | E2E-007/008/022/031–036 and actual screenshots. Automated checks do not certify full accessibility. The first browser run exposed native Chrome Tab escape; shared `lib/dialog.ts` now wraps forward/reverse boundaries in both dialog types. Four other first-run failures were ambiguous test selectors, corrected without relaxing assertions. |
| ET-13 | Summaries added binary floating-point dollar values without bounded validation. | `lib/utils.ts`, storage, form, cards/chart: safe integer cents and numeric round-trip validation, preserved dollar schema. | UNIT-001–004/008–013/036/037; E2E-009/023–028/039. Final boundary QA also confirmed and fixed fractional-number formatting at very large accepted values; edit prefill, CSV and currency rendering now format directly from integer cents. |
| ET-14 | Baseline lint failed synchronous setState in an effect; production build depended on unreachable Google Fonts. | `app/page.tsx`, layout/CSS: deferred post-hydration storage initialization and system-font stack. | Final lint/type/build logs; baseline failures retained. |
| ET-15 | Audit identified vulnerable framework and transitive dependency versions. | `package.json`, `package-lock.json`: compatible Next/React security upgrades and non-force audit fixes. | Recorded audit JSON; no certificate checks or validators disabled. |

The sanitized public summary records execution outcomes; exact case assertions remain in the test source and full raw results are retained privately. This table maps fixes to verification methods; it does not turn an unexecuted workflow or unresolved rights decision into a pass.

## Scope decisions

Preserved Next.js, React, TypeScript, Tailwind CSS, the five-field expense schema, storage key and six original categories. No backend, account system, bank integration, budget engine, cloud sync, public hosting or dependency-heavy chart library was added. Small new helpers centralize existing business logic and validation. Playwright, axe and tsx support meaningful browser/accessibility/unit verification.

All changed, added and removed files are listed in `docs/qa/source-changes.json`, with the delivered file hashes in `docs/qa/file-inventory.json`. The inventory covers only this curated selection, including screenshots and sanitized documentation; internal raw evidence remains private.


## RC2 focused release corrections

- **ET-AUD-01:** retain the approved 54-path selection (52 existing files plus `.gitattributes` and `docs/qa/public-test-results.json`); keep the 69 excluded paths in frozen private RC1. Synchronize public links, attribution, source-selection records and status wording. No inherited raw logs, machine diagnostics, traces or internal handoff is included.
- **ET-AUD-02:** restore the exact npx/npm commands in TEST-PLAN.md and label the discrepant cents probe historical pre-fix evidence. Current unit/browser/independent checks establish the separate exact `.90` expense and `.91` maximum-aggregate cases.
- **ET-AUD-03:** add root `.gitattributes` with `* -text`, regenerate exact sizes/SHA-256 and verify a fresh disposable Git checkout with `core.autocrlf=true`.
- Set release metadata to `1.0.0-rc.2`; dependency versions and application/test logic remain unchanged. The existing screenshots and architecture are preserved. Raw new verification evidence stays private.
- At the RC2 freeze, hosted CI had not executed and no push, publication, deployment or application license action had occurred. The public edition below records the subsequent owner-authorized migration.

## Public portfolio edition

The owner authorized publication to `Logan-Sneed/Expense-Tracker-Public` on `main`. The same 54-path selection is used with no application behavior, dependency, architecture, test or screenshot changes. README now presents the actual dashboard and mobile screenshots, includes Learn more links, and removes obsolete unpublished-status wording. Supporting attribution, limitations, requirements and testing/security status distinguish historical local evidence from current hosted runs. Provenance and change records identify this public edition; the exact-byte inventory is regenerated. Hosted outcomes are reported at the workflow run for the relevant commit, not inferred from the local results. No application deployment, GitHub Pages site or open-source license is added.

The first public-release workflow completed successfully at commit `3f510696095c447b2e3627c6eb2a7e4146635629` (37 unit tests and 40 browser cases, lint, types, audit and production build). The supporting limitations and sanitized test summary were synchronized with that observed hosted result; later results remain commit-specific in GitHub Actions.
