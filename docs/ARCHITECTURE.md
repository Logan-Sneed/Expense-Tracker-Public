# System architecture and data model

Expense Tracker is a single-page personal expense application built with Next.js App Router, React, TypeScript and Tailwind CSS. Next.js serves the application and its assets. Expense records are read, validated, calculated and saved in the browser; there is no expense API, remote database, account system or bank connection.

This document describes the portfolio candidate implementation. It does not imply that the original project had these documents or a production deployment. Exact dependency versions and runtime requirements are recorded in `package.json` and `package-lock.json`.

## System boundary

```mermaid
flowchart LR
  User[Person using the tracker] --> UI[React interface in browser]
  Next[Next.js application runtime] -->|HTML, JavaScript and CSS| UI
  UI <-->|Same-origin local reads and writes| Store[(Browser localStorage)]
  UI -->|User-requested CSV download| CSV[Local CSV file]
  Demo[Fictional fixture in application bundle] -->|Explicit empty-tracker initialization| UI
```

The runtime is needed to serve the Next.js application, including during local production startup. It is not a backend for expense records. The application contains no implemented route handler or server action for financial data. The candidate uses system fonts, so rendering does not require a runtime request to a font service.

## Component relationships

```mermaid
flowchart TD
  Layout[app/layout.tsx<br/>metadata, language and global styles] --> Page[app/page.tsx<br/>state and user actions]
  Page --> Form[ExpenseForm<br/>create and edit]
  Page --> List[ExpenseList<br/>search and filters]
  Page --> Summary[SummaryCards<br/>all-record totals]
  Page --> Chart[SpendingChart<br/>all-record category breakdown]
  Page --> Confirm[ConfirmDialog<br/>delete and demo confirmation]
  Page --> Storage[lib/storage.ts<br/>validated persistence and CRUD]
  Page --> Demo[fixtures/demo.ts<br/>30 fictional records]
  Form --> Utils[lib/utils.ts<br/>dates, cents, validation and CSV]
  List --> Utils
  Summary --> Utils
  Chart --> Utils
  Storage --> Utils
  Demo --> Utils
  Types[types/expense.ts<br/>Expense, Category and colors] --> Page
  Types --> Storage
  Types --> Utils
```

`app/page.tsx` owns the current expense array, loading/storage status, notifications and modal targets. Components receive data and callbacks. `ExpenseList` owns only its filter fields; filters do not replace the page's complete expense array. Summary cards, the category chart and CSV export therefore use all loaded records.

The form initializes from an optional existing record. The page mounts a new form instance for a new expense or selected record identity. Valid edits retain that identity. The storage layer also forces the original identity during an update, rather than trusting a replacement ID supplied by the form.

## User interaction and data flow

```mermaid
sequenceDiagram
  actor Person
  participant Form as ExpenseForm
  participant Page as Page state
  participant Storage as Storage helpers
  participant Local as localStorage
  Person->>Form: Enter or edit expense
  Form->>Form: Validate calendar date, cents, category and description
  alt Invalid fields
    Form-->>Person: Associated field errors and focus
  else Valid fields
    Form->>Page: Submit expense
    Page->>Storage: Add or update
    Storage->>Local: Read current saved array
    Storage->>Storage: Validate schema, IDs and supported totals
    Storage->>Storage: Apply mutation and preserve identity
    Storage->>Local: Save validated array
    alt Read or write fails
      Storage-->>Page: Safe typed error
      Page-->>Form: Keep form open and show error
    else Save succeeds
      Storage-->>Page: Updated array
      Page-->>Person: Updated list, summaries and success message
    end
  end
```

Deletion has a separate native modal confirmation. Cancel or Escape leaves the record unchanged. Demo initialization also requires confirmation and is refused unless a fresh storage read returns an empty tracker. Neither operation silently replaces unreadable saved data.

## Browser storage architecture

```mermaid
flowchart TD
  Start[Client hydration] --> Read[Read expense-tracker-data]
  Read --> Missing{Key absent?}
  Missing -->|Yes| Empty[Show empty tracker]
  Missing -->|No| Parse[Parse JSON]
  Parse --> Validate[Validate complete expense array]
  Validate --> Valid{Valid records, unique IDs<br/>and safe aggregate cents?}
  Valid -->|Yes| State[Load React state]
  Valid -->|No| Error[Show safe error and preserve stored value]
  Parse -->|Malformed JSON| Error
  Read -->|Storage unavailable| Error
  Other[Storage event from another tab] --> Read
  Retry[User retries read] --> Read
```

The persisted value is an ordinary JSON array under `expense-tracker-data`, preserving the original application's storage key and `Expense` shape. There is no versioned envelope or migration engine. Accepted reads create a fresh array containing the known fields. Unexpected extra properties are not retained in that normalized array.

Every mutation reads the current saved array before changing it. The page listens for relevant browser `storage` events and refreshes when another tab changes the key. This reduces stale-list behavior but does not create transactional synchronization: two nearly simultaneous read/modify/write operations can still race. The app is intended for one person's local use, preferably in one active tab.

Data is scoped to the browser profile and origin, including its port. Moving between development/production ports or browser profiles can show different records. Refreshing a tab reloads persisted data; clearing site data removes it. CSV export is a download, not an import, restore or cloud backup system.

## Expense data model

```mermaid
erDiagram
  EXPENSE {
    string id PK "Stable nonempty identifier"
    string date "YYYY-MM-DD calendar date"
    number amount "Positive USD amount, exact to cents"
    string category "One of six categories"
    string description "Nonblank, at most 1000 characters"
  }
```

| Field | Stored representation | Validation and use |
|---|---|---|
| `id` | String | Nonblank, at most 128 characters and unique in the array. New records use `crypto.randomUUID()`; edits preserve the ID. Demo IDs are deterministic for their reference date. |
| `date` | String | Valid Gregorian calendar date in four-digit `YYYY-MM-DD` form, year 0001–9999. No time or timezone is stored. Future dates are allowed. |
| `amount` | Number | Positive USD value with at most two decimal places, accepted only when its integer-cent value is safely representable and survives conversion back through the existing numeric schema. |
| `category` | String enum | `Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills` or `Other`. |
| `description` | String | Nonblank, at most 1000 characters. Form submissions trim surrounding whitespace. Rendered as React text, not HTML. |

The application converts accepted amounts to integer cents for total, month and category aggregation. Aggregate sums must also remain safe integers. It retains a numeric dollar amount in storage for compatibility with the original schema. This is not arbitrary-precision financial accounting or a multicurrency ledger.

Date display constructs a local calendar date rather than parsing the stored value as UTC midnight. Current-month membership compares the stored year/month with the user's local calendar month. Summaries are recalculated when React renders; no background midnight rollover timer is implemented.

## Architectural decisions and limits

- Preserve the existing Next.js/React/TypeScript/Tailwind stack and component boundaries. Shared validation, filtering, summary and CSV functions keep UI behavior and tests aligned.
- Save successfully before reporting a successful mutation. Invalid or inaccessible stored data is not automatically erased or replaced. Error messages omit stack traces and browser exception details.
- Use native modal dialogs for focus containment, keyboard cancellation and background interaction blocking. The form associates labels and errors with controls; chart totals are also available as text.
- Export all loaded records. List filtering never silently narrows summaries or the exported file.
- Use fictional, explicitly initialized demo data. Existing records cannot be silently overwritten by the initializer.
- localStorage is readable and editable by scripts on the same origin and by someone controlling the browser. It is not encrypted, authenticated, tamper-resistant or appropriate for highly sensitive financial information.
- No authentication, server persistence, sharing, bank integration, budgets, recurring-transaction engine or production deployment is implemented. A future service would need separately approved requirements and security architecture.

Testing evidence, remaining limitations and publication/licensing status belong to the candidate's separate QA and attribution records. These diagrams describe implemented structure; they do not certify test results or publication rights.
