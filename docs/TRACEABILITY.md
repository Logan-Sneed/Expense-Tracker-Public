# Requirements traceability

Requirements below were reconstructed for this candidate. Test IDs refer to the actual test source and executed result register; the [results](TEST-RESULTS.md) determine outcome. A source mapping alone is not proof of verification.

| Requirement | Verification IDs |
|---|---|
| FR-01 create | UNIT-023, E2E-002 |
| FR-02 read/order/empty | UNIT-014/015/022, E2E-001/012 |
| FR-03 editing/identity | UNIT-024/027, E2E-003/016/039 |
| FR-04 deletion/confirmation | UNIT-025, E2E-004/005/008 |
| FR-05 entry cancellation | E2E-006/007/008 |
| FR-06 field/schema and amount boundaries | UNIT-001–005/013/019/029/032/036/037, E2E-019/022–028/039 |
| FR-07 local calendar dates | UNIT-005–007/010, E2E-009/038 |
| FR-08 total and currency precision | UNIT-001–004/008/009/013/036/037, E2E-009/028/039 |
| FR-09 current month | UNIT-010, E2E-009/038 |
| FR-10 top category/tie/empty | UNIT-011/012, E2E-001/009 |
| FR-11 category totals and bars | UNIT-011, E2E-009, SHOT-05 visual review |
| FR-12 search | UNIT-014/015, E2E-010/014 |
| FR-13 category filter | UNIT-014, E2E-011/013 |
| FR-14 inclusive dates/reversed range | UNIT-014/015, E2E-012/015 |
| FR-15 combined/clear/empty scopes | UNIT-014/015, E2E-010/013/014/029 |
| FR-16 persistence/fresh reads/tab refresh | UNIT-022/023/026, E2E-016/017/037 |
| FR-17 read/write/malformed safeguards | UNIT-027–032/034/035, E2E-018–021 |
| FR-18 all-record CSV/headers/filename | UNIT-018, E2E-001/029/039, SCREENSHOTS-001 |
| FR-19 CSV escaping/formulas | UNIT-016/017/037, E2E-029/039 |
| FR-20 fictional demo/non-overwrite | UNIT-020/021/028/033, E2E-030, SCREENSHOTS-001 |
| FR-21 keyboard/labels/errors/contrast | E2E-007/008/022/034–036; screenshot review |
| FR-22 responsive/metadata/light branding | E2E-031–033, production header/title probe, SHOT-01–10 review |

Rounded percentage labels and relative bar lengths are also inspected in the screenshot review. Reduced-motion CSS is source-reviewed; no claim of a separate assistive-technology conformance audit is made. Long-lived month rollover, physical devices, other browser engines, simultaneous write races and public hosting are disclosed limitations rather than passing test claims.

[Sanitized public test summary](qa/public-test-results.json) records executed counts, context and limitations. Exact per-case expectations remain in the stable-ID test source; raw case reports are retained privately. [Functional requirements](REQUIREMENTS.md) define the business rules precisely.
