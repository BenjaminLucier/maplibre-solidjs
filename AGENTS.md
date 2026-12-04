# maplibre-solidjs

A published Solid 2 library (`src/`) and its docs site (`site/`). Contributor workflow and commands
are in `CONTRIBUTING.md`.

## Conventions

- Browser support: Baseline 2025 (tsconfig `target`/`lib` ES2024). Newer or Limited availability
  features (Temporal, `field-sizing`, `scheduler.yield`, anchor positioning, ...) only as
  progressive enhancement behind `@supports` or feature detection, with conditionally loaded
  polyfills.
