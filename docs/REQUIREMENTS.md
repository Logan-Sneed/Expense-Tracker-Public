# Functional requirements

These requirements were reconstructed for the portfolio candidate from the existing Expense Tracker implementation and the authorized remediation scope. They are not presented as historical stakeholder requirements, an original approved BRD or evidence of interviews. They describe the delivered local application; executed test results and the final traceability matrix must be read separately.

## Purpose and boundaries

The application helps one person record everyday expenses, review spending patterns, find transactions and download a CSV copy. It uses US dollars and browser-local storage. The implemented scope retains the original six categories and CRUD, summary, chart, search/filter and export features.

No account, remote database, bank connection, payment processing, shared household/team access or financial advice is included. The curated public source edition is owner-authorized; application deployment remains outside this implementation.

## Implemented requirements

| ID | Requirement and expected behavior | Main implementation |
|---|---|---|
| FR-01 | Create an expense with description, positive USD amount, transaction date and one available category. Show the saved record and updated overview only after persistence succeeds. | `ExpenseForm`, page save handler, `addExpense` |
| FR-02 | Display saved expenses with description, category, calendar date and formatted amount. Show a distinct first-use empty state when no records exist. Sort the list newest date first, with stable ID ordering for equal dates. | `ExpenseList`, `filterExpenses` |
| FR-03 | Open an existing record with all current values populated. Save changes to that same record without creating a duplicate or changing its identity. Refuse an update if the selected record no longer exists. | `ExpenseForm`, `updateExpense` |
| FR-04 | Ask for explicit confirmation before deleting the selected expense. Delete only that identity after confirmation. Cancel and Escape leave it unchanged. No undo feature is implied. | `ConfirmDialog`, `deleteExpense` |
| FR-05 | Allow cancellation of expense entry or editing through Cancel, the close control or Escape, without changing saved data. | `ExpenseForm` |
| FR-06 | Reject missing/whitespace-only descriptions, unsupported categories, invalid calendar dates, zero/negative/nonfinite/invalid numeric amounts and more than two decimal places. Limit descriptions to 1000 characters and accept amounts only when exact cents and aggregate totals remain safely representable. Associate errors with fields and focus the first invalid field. | Shared field/schema validators; form |
| FR-07 | Preserve date-only values without UTC-induced day shifts. Default new records to the current local calendar date. Permit valid future dates; no future-date restriction is implemented. | `localDateString`, `isValidDateString`, `formatDate` |
| FR-08 | Show total spending across all loaded expenses using integer-cent aggregation and US-dollar formatting. List search/filter choices do not change this total. | `SummaryCards`, `summarizeExpenses` |
| FR-09 | Show spending for the user's current local calendar month, using stored date year/month values. Recalculate with the dashboard render. | `SummaryCards`, `summarizeExpenses` |
| FR-10 | Show the highest-spending category and its amount across all loaded records. If totals tie, use the first category in the fixed category order. Show an explicit no-expenses state when appropriate. | `SummaryCards`, shared category order |
| FR-11 | Show all six category totals with amounts and rounded whole-number shares of total spending. Bars compare each category with the largest category; labels and values remain available independently of color. | `SpendingChart` |
| FR-12 | Search expense descriptions using a case-insensitive substring match after trimming the query. | `ExpenseList`, `filterExpenses` |
| FR-13 | Filter the list by one category or all categories. | `ExpenseList`, `filterExpenses` |
| FR-14 | Filter by optional inclusive From/To calendar dates. Either bound may be blank. Explain a reversed range and show no result list until the range is corrected or cleared. | `ExpenseList`, `filterExpenses` |
| FR-15 | Combine description, category and date filters. Provide Clear filters and a meaningful no-match state that is distinct from an empty tracker. Keep overview totals and export scope unchanged. | `ExpenseList` |
| FR-16 | Load persisted records after client hydration and retain successful saves across refresh/restart when the browser retains site data. Read current storage before mutations and respond to relevant changes from other tabs. | Page initialization/storage subscription; storage helpers |
| FR-17 | Detect malformed JSON, invalid stored records, duplicate identities, unsupported totals, unavailable storage and failed writes. Display safe actionable feedback without automatically deleting or replacing the stored value. Keep entered form values after a failed save; allow retrying the storage read. | `StorageError`, validators, page/form error states |
| FR-18 | Download a CSV named `expense-tracker.csv` containing all loaded expenses, regardless of active list filters. Disable export when storage is unreadable or no records exist. Use the headers Date, Category, Description and Amount; format amounts with two decimal places. | Page export handler; `exportToCSV`, `downloadCSV` |
| FR-19 | Quote CSV cells, double embedded quotes, preserve commas/newlines/Unicode and use CRLF record separators. Neutralize spreadsheet-formula prefixes separately from CSV quoting, including dangerous prefixes after leading whitespace/control characters. | `exportToCSV` |
| FR-20 | Offer explicit initialization of 30 fictional expenses only when a fresh storage read confirms an empty tracker. Include all six categories, varied descriptions/amounts and dates in the current and previous local month. Require confirmation; refuse existing or unreadable data rather than overwrite it. | `createDemoExpenses`, `initializeDemoExpenses`, confirmation dialog |
| FR-21 | Support keyboard-accessible controls and modal operation: associated form labels, visible focus, dialog labeling, focus containment, Escape cancellation and focus restoration. Provide textual status/error feedback and avoid color-only meaning. | Components and global styles |
| FR-22 | Present a coherent light dashboard at desktop, tablet and mobile widths without requiring a different functional workflow. Respect reduced-motion preferences; use application-specific page metadata and branding. | Components, `app/layout.tsx`, `app/globals.css` |

## Data and calculation rules

| Rule | Implemented definition |
|---|---|
| Categories | Food, Transportation, Entertainment, Shopping, Bills and Other. No category management feature. |
| Identity | A nonblank string of at most 128 characters, unique in the stored array. New records use a UUID; edits retain their original identity. |
| Date | Valid four-digit `YYYY-MM-DD` Gregorian calendar date, year 0001–9999. Local calendar interpretation; no timestamp, time or timezone is persisted. |
| Amount | Positive numeric USD amount. Input permits digits with an optional one- or two-digit decimal part, after surrounding whitespace is trimmed. Exponent notation and nondecimal text are not valid inputs. |
| Precision | Integer cents must be safe and round-trip through the numeric dollar schema exactly. Individual values and the aggregate total are validated. Very large values can be rejected even if their decimal text looks valid. |
| Summary scope | All loaded records. “This month” follows the user's local current month; category and total figures are not filtered by list controls. |
| Top-category ties | First in the fixed category order, rather than a random or unstable winner. |
| Chart percentages | Whole-number rounding of each category's share. Rounded percentages can sum to a value slightly different from 100%. Bar length is relative to the largest category. |
| List scope | Intersection of search, category and date criteria; newest dates first. |
| Export scope | All loaded records, not just visible filtered rows. Formula protection can add a leading apostrophe to risky cell values. |
| Demo reference | `createDemoExpenses(referenceDate)` accepts a reference date for reproducibility. Eighteen records use days 1–18 of its local month; twelve use days 1–12 of the previous month. Some current-month demo dates may be later than today when initialized early in a month. |

## Nonfunctional expectations

- **Reliability:** a failed save must not be reported as success. Unreadable records must not be silently reset. Stable identifiers and exact cents support consistent updates and totals.
- **Privacy:** records remain in localStorage for the current origin/profile. No expense upload endpoint, analytics event containing expense data, account login or bank integration is implemented.
- **Security:** inputs and persisted records are validated; React text rendering avoids treating descriptions as HTML. Export quoting and formula protection address different risks. Browser-local persistence is not an authenticated or encrypted security boundary.
- **Accessibility:** the implemented controls provide a meaningful keyboard/screen-reader baseline. This requirement does not assert WCAG conformance; executed checks and remaining issues must be recorded separately.
- **Maintainability:** use shared typed data, calculation, filtering and validation helpers; retain the existing frontend stack; keep the test suite proportionate to these behaviors.
- **Presentation:** use actual application screenshots and clearly fictional demo data. Document real execution results without inventing prior activity, commercial adoption or publication rights.

## Known scope limitations

Persistence depends on browser permissions, available storage and retained site data. Origin/port changes and browser profiles can show different data. There is no import/restore flow, automatic backup, database migration engine or cloud synchronization. Storage-event refresh and fresh reads reduce stale state but do not provide transactional locking; simultaneous edits, especially to the same record, can race.

The current month is evaluated when the dashboard renders; there is no background midnight/month rollover timer. The application provides one currency, fixed categories and no budget, recurring-payment, tax, reconciliation or accounting-ledger features.

These requirements must be linked to the final executed tests and evidence in the release handoff. A requirement listed here is not by itself a passing test result.
