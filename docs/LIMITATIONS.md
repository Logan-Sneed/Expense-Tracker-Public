# Known limitations and open decisions

| Area | Current limit / remaining action |
|---|---|
| Publication and license | The factual origin of the initial app and any supplied starter assets remain unconfirmed. No project-specific institutional prohibition is established. No application license is granted; selecting an open-source license is not assumed mandatory. The public source edition is owner-authorized. No application deployment or GitHub Pages site is included. |
| Persistence | Browser-local, unencrypted, origin/profile-specific; no account, cloud sync, import, automatic backup or recovery UI. Browser clearing, private-mode policy, quota or permissions may affect data. |
| Concurrent tabs | Fresh reads and storage events are implemented, but read/modify/write is not transactional. Concurrent updates can race; prefer one active tab. |
| Money and scope | USD only, fixed six categories, positive expenses only. No refunds, budgets, tax, accounting reconciliation or bank integration. Input values must preserve exact cents in the existing numeric schema; aggregates must remain safe integers. |
| CSV | All records exported regardless of filters. Formula-like prefixes are mitigated with apostrophes, which importers may show; re-saving spreadsheets can strip protection. No restore/import feature. |
| Calendar | Date-only local-calendar values, future dates allowed. Current-month overview refreshes on render, without a scheduled midnight/month timer. Demo initialized early in a month can include later dates in that month. |
| Accessibility | Local axe, keyboard, focus, contrast and responsive checks are evidence of tested behavior, not full WCAG certification. Human screen-reader and physical-device testing remain advisable. |
| Platforms | Recorded local RC2 browser execution used Chrome on Windows at three widths. Hosted Linux Chromium verification is recorded separately in the public test summary and GitHub Actions. Firefox, WebKit and physical mobile devices remain unexecuted. |
| Supply chain/security | Point-in-time npm advisory and limited pattern/source review. No exhaustive dependency license audit, penetration test, binary malware scan or deployment review. |
| Hosted CI | The first public-release workflow passed on GitHub; its exact commit/run are recorded in the public test summary. Inspect GitHub Actions for the result at each later commit. |

The final test report identifies any known remaining failing cases. Open administrative release decisions are separate from implemented local functionality. No unrelated enterprise features are proposed as prerequisites for this portfolio scope.
