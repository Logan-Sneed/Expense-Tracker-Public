# Expense Tracker

A browser-local expense dashboard for recording everyday purchases, finding transactions and understanding spending by category. Built with Next.js, React and TypeScript; no account or bank connection is required.

**Portfolio release: 1.0.0-rc.2.** Independently reviewed and verified for this browser-local scope. Run the application locally with the commands below.

![Actual populated dashboard with fictional expenses](docs/screenshots/01-dashboard-desktop.png)

## Why this project

A small personal spending log should make basic questions easy: what did I spend, where did it go, and which transactions match a description or date? Expense Tracker keeps that workflow in one page and stores records in the current browser. It is a portfolio application, not a financial institution or accounting ledger.

## Implemented features

- Create, read, edit and confirm deletion of expenses across six categories; editing preserves record identity.
- Exact integer-cent totals, current local-month spending, top category and labelled category bars.
- Description search, category filtering and inclusive calendar-date ranges with clear empty/error states.
- Browser persistence with schema validation, controlled read/write failures and no automatic data reset.
- CSV download with quoted/escaped cells and spreadsheet formula-prefix mitigation.
- Thirty reusable fictional demo records, loaded only after confirmation into an empty tracker.
- Responsive light interface, associated labels/errors, visible keyboard focus and modal focus/Escape behavior.

## Mobile view

![Actual mobile expense dashboard with fictional data, summary cards and accessible actions](docs/screenshots/08-dashboard-mobile.png)

## Run locally

Use Node.js 24 LTS and npm. No environment file or service account is needed.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build:

```sh
npm run build
npm run start -- --hostname 127.0.0.1 --port 4321
```

Open http://127.0.0.1:4321. Data is separate for each origin, port and browser profile. See the [installation and user guide](docs/GUIDE.md) for browser-storage and environment details.

## Explore fictional data

In a clean profile choose **Load fictional demo**, then **Load demo expenses**. Existing expenses are not replaced. The fixture includes 18 records in the current local month and 12 in the previous month. Screenshot and automated-test fixtures use November 28, 2026 for reproducibility. All demonstrated transactions are fictional.

[Add form](docs/screenshots/02-add-expense.png) · [Edit form](docs/screenshots/03-edit-expense.png) · [Filtered results](docs/screenshots/06-search-filtered-results.png) · [Mobile dashboard](docs/screenshots/08-dashboard-mobile.png) · [All screenshots and state metadata](docs/screenshots/inventory.json)

## Stack and architecture

Next.js 16.4.5, React 19.2.9, TypeScript and Tailwind CSS. Typed React components call shared validation, date, cents, filtering and CSV helpers. `lib/storage.ts` validates and persists the five-field Expense records in browser localStorage. Next.js serves the UI; there is no expense API, database or authentication system. Playwright, axe and the Node test runner via tsx provide verification. [Architecture and data-model diagrams](docs/ARCHITECTURE.md) show the implemented boundaries and data flow.

## Verify

```sh
npm run lint
npm run typecheck
npm run test:unit
npm audit --json
npm run build
npm run test:e2e
```

The browser suite uses installed Google Chrome locally. In Linux CI it uses Playwright Chromium after `npx playwright install --with-deps chromium`. Browser tests require a production build and start the local production server automatically. `npm run verify` sequences the code checks, unit tests, build and browser tests.

Recorded local verification: **37 unit tests and 40 browser cases passed; lint, type checking, production build/start passed; npm audit reported zero known vulnerabilities.** Execution context and sanitized outcomes are in [Executed test results](docs/TEST-RESULTS.md) and the [public test summary](docs/qa/public-test-results.json). Raw verification evidence is retained privately. The [GitHub Actions verification workflow](https://github.com/Logan-Sneed/Expense-Tracker-Public/actions/workflows/verify.yml) reports hosted checks for each published commit. The recorded RC2 results describe local verification before publication. Automated accessibility checks do not establish complete WCAG conformance.

## Limitations

Storage is unencrypted, tied to this browser/profile/origin and subject to clearing or permission/quota failures. There is no cloud sync, import/recovery flow or automatic backup. Export before clearing site data. Concurrent tabs can still race despite fresh reads and storage-event refresh. Overview totals and CSV use all records; filters affect only the list. Current-month summaries update on render rather than a background month-rollover timer. One currency and six fixed categories are intentional current scope. CSV prefix protection varies across spreadsheet importers and subsequent re-saves.

## Origin, contribution and licensing

Derived from the private [Logan-Sneed/expense-tracker](https://github.com/Logan-Sneed/expense-tracker) snapshot at `e2eddcc49bace3d9540b3167379fa2fc0878f7a6`. Logan directs the product and approval decisions. This portfolio preparation is AI-assisted through Codex implementation, review, test and documentation work. Historical human/AI contribution proportions are not established.

The factual origin of the initial application and any supplied starter assets remain unconfirmed; no Sophia affiliation or project-specific publication ban is established. No application license has been selected or granted. This public portfolio edition is owner-authorized; no hosted application deployment is included. See [attribution and licensing status](ATTRIBUTION.md).

## Learn more

- [Functional requirements and rules](docs/REQUIREMENTS.md)
- [Architecture, storage and data model](docs/ARCHITECTURE.md)
- [Installation and user guide](docs/GUIDE.md)
- [Test plan](docs/TEST-PLAN.md), [executed results](docs/TEST-RESULTS.md) and [requirements traceability](docs/TRACEABILITY.md)
- [Security/privacy assessment](docs/SECURITY.md)
- [Remediation and change log](docs/CHANGES.md)
- [Exact release file inventory](docs/qa/file-inventory.json) and [release changes](docs/qa/source-changes.json)

