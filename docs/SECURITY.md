# Security and privacy

Scope: a browser-local expense portfolio application, not a hosted financial service. The [sanitized test summary](qa/public-test-results.json) distinguishes independent RC1 audit results from the focused RC2 verification. Raw diagnostic evidence remains private. No security certification or public deployment is claimed.

## Data boundary and safeguards

Expense records are stored under `expense-tracker-data` in localStorage for the current origin and browser profile. There is no account, bank connection, remote expense API, database or application expense-upload integration. System fonts avoid a remote font request.

Storage is not encrypted or tamper-proof. Same-origin scripts, sufficiently privileged extensions or another person using the profile may access it. Clearing site data can remove records. There is no automatic backup, import/recovery workflow or cross-device synchronization. Use fictional records for demonstrations and export before clearing data.

The app validates record shapes, unique identities, allowed categories, real calendar dates, bounded nonblank descriptions, exact positive cents and safe aggregate totals. Malformed/unreadable data is preserved. Failed writes produce controlled feedback instead of false success; editing retains the original identity. Demo loading rechecks empty storage before writing. Fresh reads and storage-event updates reduce stale state, but simultaneous read/modify/write operations can still race. Prefer one active tab.

## Rendering and CSV

React renders descriptions as text. Export includes all saved records, regardless of list filters. CSV quotes every cell, doubles embedded quotes, uses CRLF record separators and preserves Unicode/newlines. Formula-like prefixes, including after leading whitespace/control characters, receive a protective apostrophe. CSV quoting and formula neutralization address separate risks.

Apostrophes may remain visible or affect importer interpretation. Spreadsheet programs and later edits/re-saves can remove protection; this is not a guarantee across all importers. Never automatically remove protective prefixes from untrusted data.

## Dependencies and verification limits

The candidate retains Next.js/eslint-config-next 16.4.5 and React/react-dom 19.2.9. The recorded [Next.js November security release](https://nextjs.org/blog/november-2026-security-release), [October update](https://nextjs.org/blog/nextjs-security-update-october-14-2026) and [React 19.2.9 release](https://github.com/react/react/releases/tag/v19.2.9) informed the earlier compatible updates. Runtime and lockfile verification matter together, including Next.js's bundled server implementation.

The independent audit reported zero npm advisories and no detected credential/private-key/token patterns within its documented scan scope. Fresh RC2 advisory and selected-file privacy screening results are recorded in the sanitized summary. Reproduce dependency checks with `npm audit --json` and `npm audit --audit-level=moderate`. Advisory results are time-dependent, and pattern screening cannot prove that every secret or vulnerability is absent. Raw scan patterns, logs and historical traces are retained privately rather than included in this curated source package.

The configured production headers were exercised locally; hosting, transport configuration, deployment logs, penetration testing and exhaustive dependency-license/binary-malware review are outside these checks. [Limitations](LIMITATIONS.md) and [attribution](../ATTRIBUTION.md) describe the remaining scope and factual provenance uncertainty. Recorded local RC2 checks predate publication. See [GitHub Actions verification](https://github.com/Logan-Sneed/Expense-Tracker-Public/actions/workflows/verify.yml) for hosted runs at published commits.
