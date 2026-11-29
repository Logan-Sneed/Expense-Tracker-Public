# Installation and use

## Requirements and installation

Use Node.js 24 LTS and npm. The recorded local environment was Windows, Node 24.18.0, npm 11.16.0 and installed Google Chrome. No environment variables, API credentials, database or paid service are required.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For the verified production path:

```sh
npm run build
npm run start -- --hostname 127.0.0.1 --port 4321
```

Open http://127.0.0.1:4321. Keep the same origin (scheme, hostname and port) to see the same browser data. `localhost:3000` and `127.0.0.1:4321` have separate storage. Stop the server with Ctrl+C. No public deployment is included.

The lockfile fixes resolved package versions. `npm ci` installs dependencies; it needs registry access. In the implementation environment, npm initially could not verify the registry certificate chain. Setting `NODE_USE_SYSTEM_CA=1` used the existing Windows certificate store; TLS verification remained enabled. This is an environment-specific remedy, not a reason to disable certificate verification.

## Demonstration

In a clean browser profile, choose **Load fictional demo**, review the confirmation and choose **Load demo expenses**. Thirty fictional transactions cover all six categories and the current and previous local calendar months. Loading is refused if existing expenses are present, including if another tab saved after the confirmation opened. It never silently replaces existing data.

The reusable fixture is `fixtures/demo.ts`. Tests and screenshots use November 28, 2026 as a fixed reference; interactive demo generation follows the actual local date. To return to a clean demo, use a separate browser profile or deliberately clear this origin's site data after exporting anything you want to keep. There is no bulk reset button or CSV import.

## Expense management

Choose **+ Add Expense**. Enter a description, a positive USD amount with at most two decimal places, a real transaction date and one of the six categories. The date defaults to the browser's local date. Save to update the list and overview. Zero, negative, fractional-cent, invalid and unsafe amounts are refused. Descriptions are trimmed and limited to 1,000 characters. Future dates are allowed; this is an expense organizer, not an accounting-period lock.

**Edit** opens the selected expense's existing values. **Save changes** preserves its identifier. **Cancel**, the close button or Escape dismisses the form without saving. **Delete** opens a confirmation; cancelling preserves the record, while confirmation removes it from this browser. Failed saves display controlled feedback and do not claim success.

## Overview, filters and export

The overview shows all-time spending, spending in the current local calendar month, and the top category across all saved records. The six category bars include both amounts and percentages; color is supplemental. Ties use the fixed category order. Amounts are calculated as integer cents before display.

Search matches descriptions without case sensitivity. Category and inclusive From/To calendar dates combine with search. **Clear filters** restores the full list. A reversed date range displays an error. The overview and **Export CSV** always use all records, regardless of filters; the list explains this while filtering.

**Export CSV** downloads `expense-tracker.csv`. Preserve a copy before clearing browser data. CSV is an export, not a restorable backup format in this app. Spreadsheet formula-like values receive a protective apostrophe; importers may show that prefix. See [security notes](SECURITY.md).

## Storage and accessibility

Data stays in this browser profile at this origin. Refresh and a normal browser restart preserve it when the browser permits persistent storage. Private browsing, extensions, browser policy and clearing site data can change persistence. Storage is unencrypted; use fictional data for demonstrations.

Malformed or denied storage produces a safe error and prevents accidental overwrite. **Retry reading saved expenses** retries the read. The app does not automatically delete, repair or migrate malformed data. An advanced recovery requires inspecting/exporting the raw browser data outside the app; it is not an implemented workflow.

Labels identify controls, errors are associated with fields, keyboard focus is visible, and native modal dialogs constrain focus and support Escape. Reduced-motion preferences are respected. Automated accessibility checks supplement, rather than replace, screen-reader and human accessibility review.
