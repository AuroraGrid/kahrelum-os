# KAHRELUM OS public reference — local verification and support

This canonical public repository documents architecture, evidence and release records. It is not the frozen runtime archive and is not a reconstruction of the full live Firebase Hosting release. Runtime, proprietary source, restricted sports data and private founder evidence are separately governed. No application installation or package-wide dependency lock is declared at the repository root.

## Reproducibility

Work only in an authorized disposable source checkout. Use the exact Node and Python runtimes required by the applicable workflow and record their versions, commit, input cutoffs, fixture identity and command exit statuses. The public-surface workflow includes the following existing verification commands; run only the authorized non-deploying subset after checking fixtures and environment for provider/network side effects:

```sh
node --test tests/*.test.cjs
python3 tests/test_sports_intelligence.py -v
python3 scripts/sports_intelligence.py validate
node --check scripts/firebase-overlay-release.cjs
```

A source test, generated-artifact test, public-data fixture or forecast benchmark is not a production deployment or proof of broader superiority. Historical exact hosted regression receipts include PR #142 366/366 and PR #143 368/368; they are bounded to their exact commits and do not establish every current workflow. Election refresh stale-source failure and latest skip remain separate unresolved acceptance evidence; do not weaken freshness guards or silently publish stale or unofficial results. Preserve all frozen predictions, adverse benchmarks and rights restrictions. Do not invoke live sports APIs or consume protected reserves for this guide.

## Release and support boundary

The current README documents the guarded Firebase Plan / Preview / Promote wrapper, but only a separately authorized release may preview or promote. Do not run publication, storage maintenance, scheduled election publisher, external data refresh or any deploy/migration command from this guide. Existing production-only files and accepted release hashes must remain unchanged.

Use the canonical README, release record and current commercial scope for support. Report reproducible issues privately, without credentials, proprietary files, restricted data or customer information. No release rights, production trust, customer-intake permission or commercial SLA is conferred by this guide.
