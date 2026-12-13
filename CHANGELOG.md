# Changelog

All notable changes to FitHub are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-12

First stable release. Tag `v1.0.0`; the GitHub Release carries `fithub-1.0.0.tar.gz`.

### Added
- Admin order export as CSV (`GET /api/admin/export/orders`), with spreadsheet-formula characters neutralised.
- Design-by-contract helpers `requires`, `ensures`, `invariant` and the errors they throw.
- Central levelled logger (`debug`, `info`, `warn`, `error`) controlled by `LOG_LEVEL`.
- 431 automated server tests (75.29 % line coverage) and a 70 % coverage gate.
- GitHub Actions workflow: tests, coverage gate, code metrics, client build, and release packaging on `v*` tags.
- Code-quality evidence in `docs/quality/` (own metrics script and ESLint, before and after).
- Design documentation in `docs/` (patterns, specifications, error handling, concurrency, test plan, defects, refactoring report).

### Changed
- `placeOrder` split into small, tested steps; behaviour unchanged.
- Order totals, coupon discounts and membership end dates are checked with pre/postconditions.
- Calorie and BMI calculators use named constants and a lookup table.
- Duplicated cancellation and date code removed.

### Fixed
- Errors that were silently swallowed (failed file clean-up, rejected login tokens) are now logged.
- Order totals are checked after cancelled amounts are removed (`total = subtotal - discount`).
- Release notes stated 430 tests; the correct number is 431.

### Known issues
- The booking lock is in memory and protects a single server process only.
- Controllers are about 48 % covered; the React client has no automated tests.
- Uploaded images are stored on local disk.

[1.0.0]: https://github.com/muhammadbilalkhalidmbk/fit-hub/releases/tag/v1.0.0
