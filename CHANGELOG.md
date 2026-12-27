## 0.1.25 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#76).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.

## 0.1.24 (2026-12-24)

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

# Changelog
## 0.1.23 (2026-12-19)

- DSH 0.3 Desktop (#70): one-click updater honors admitted owner Peer from DSH 0.3 WebServer; legacy checks remain.
- Compatibility (#72): added engines.dsh with 0.3 arm.
- Hygiene (#71): replaced two void-catch blocks in client.js with debug logging.


Notable changes to `@goodandready/dsh-usage-guard`.

## 0.1.22

### Fixed
- DSH 0.3.0-rc.1 compatibility: the guard patched `sessionProjections.registrations`, a field that no longer exists in 0.3. The registry now exposes `register(definition)`, so the patch wraps `definition.apply` before registration (`detectRegistryShape` → `register`) and keeps the `registrations` map hook for 0.2.x; an unknown registry shape logs a warning instead of disabling protection silently (#65).
- The updater resolved the profile from `~/.dsh` only; it now honours `DSH_HOME` first, so installations into a non-default home no longer target a different profile (#66).

### Changed
- Telemetry separates `fixedFields` (repaired fields) from `clampedTokens` (tokens shaved by `maxStepTokens`) and adds `recoveredTokens`; the old `fixedTokens` mixed both units. The settings card shows two distinct counters (#67).

### Docs
- `docs/design/DESIGN.md` records the 0.3.x registry contract, the telemetry counters, the profile resolution and the single-module client exemption with its 1100-line guard (`test/client-size.test.mjs`) (#68).

## 0.1.21

### Fixed
- Server modules no longer call `console.*`: the `ctx.logger` fallback in `lib/index.js` now writes to `process.stderr`, so a bare Cordis context still produces diagnostics while the canonical logger path stays primary (#63).

### Tests
- Added `test/logger-usage.test.mjs`, failing when any server module under `lib/` (client bundle excluded) uses `console.*` (#63).

## 0.1.20

### Added
- Standardized project documentation: added root `index.md` project card with full test coverage matrix and `AGENTS.md` specifying repository governance, identity 4-way match, and publication safety rules (#60).
- Declared `packageManager: "npm@12.0.1"` in `package.json` and generated committed `package-lock.json` with reproducible dependency resolution (#61).
- Added `.gitattributes` with `export-ignore` rules for internal docs and worktrees (#60).

### Security
- Verified zero production vulnerabilities via `npm audit --omit=dev` against locked dependencies (#61).

### Documentation
- Cleaned up `README.md`, `README.ru.md`, and `README.zh.md` to remove references to unpublished `docs/design/` directories (#60).

## 0.1.19

### Fixed
- Removed `--config.minimumReleaseAge=0` override flag from one-click plugin updater arguments in `lib/updater.js` to strictly respect profile supply-chain release age policies (#58).
- Exported `buildInstallArgs` helper for transparent and testable command construction (#58).

## 0.1.18

### Fixed
- Allowed non-HTTP referer schemes (e.g. `dsh-app://` from Electron in DSH Desktop) to pass through to loopback socket authorization in `isTrustedSettingsRequest`, resolving `403 Forbidden` on telemetry and reset calls (#55).

## 0.1.17

### Added
- Declared all `Config` schema fields (`repair`, `report`, `maxStepTokens`) with `.volatile()` for reactive Settings Forms in DSH 0.2 (#48).
- Implemented `plainConfig()` unwrapping helper to safely decode reactive proxies and `get()` getter references (#49).
- Subscribed to `loader/volatile-update` and `settings/document-updated` events to dynamically refresh running `live` config without restarting the harness (#49).
- Added 15-second network timeouts (`AbortSignal.timeout(15000)`) with localized error feedback (`request_timeout`) across all client `fetch` calls in `lib/client.js` (#52).

### Security
- Hardened `isTrustedSettingsRequest` in `lib/telemetry.js`: unconditionally reject `cross-site` and `same-site` calls, strictly enforce `origin == host` on browser calls, and prevent origin bypasses on loopback connections (#51).

### Removed
- Removed obsolete `settings.register()` call and unreached fallback scopes (`scope.get()`, `scope.watch()`) from plugin `apply()`, eliminating startup warnings and failure risks under DSH 0.2 (#47, #50).
- Removed internal test helper `resetTelemetry` from public module exports in `lib/telemetry.js` (#53).

## 0.1.16

### Security
- Protected `/api/dsh-usage-guard/telemetry` route with fail-closed caller verification (`isTrustedSettingsRequest`), returning HTTP 403 on cross-site and unauthenticated remote calls (#45).
- Redacted raw usage samples (`sample`) and provider names (`provider`) from incident records and telemetry snapshots to prevent session metadata leakage (#45).

## 0.1.15

### Fixed
- Resolved symlinks in `findDshCliEntry` via `realpathSync` so symlinked global `dsh` CLI binaries reliably locate `@deepseek-ai/dsh/lib/bin.js` for automatic updates (#37).
- Unified `/api/dsh-usage-guard/telemetry` route registration via `registerTelemetryRoute` and eliminated duplicate inline handler (#38).
- Avoided V8 array deoptimization in `damage()` by preserving `bad` as a pure packed array, storing clamping metadata in a module WeakMap (#39).
- Prioritized canonical property check in `borrowed()` before iterating alias synonyms (#40).
- Updated design contract documentation for `plugins.item` primary slot, fallbacks, and theme CSS variables (#41).

## 0.1.14

### Fixed
- Settings no longer wait on the removed settingsScope service. The client uses configForms (#42).

## 0.1.13

### Fixed
- **Settings reachable again on the plugin's own page**: the current DSH core
  (0.1.6-alpha.2) renders a plugin's configuration page only for entries registered
  in the plugin-list seat `plugins.item`. The view-aware card is now registered there
  (`id: 'dsh-usage-guard'`, order 60, static label); the row seat and the legacy
  `settings.plugin.item` card stay as fallbacks. The client test now expects the three
  seats in order.

## 0.1.12

### Fixed
- **Settings reachable again**: the card registered into `settings.plugin.item`, a
  slot the current DSH core (0.1.6-alpha.2) no longer renders, so the plugin's
  settings were unreachable. The surface now registers into the Plugins page row
  seat `plugins.row.config`, keyed
  `@goodandready/dsh-usage-guard#dsh-usage-guard`
  (`rowConfigKey(package, rowId)`): the plugin's row gains a configure control whose
  page is the settings form (`view: 'page'`, without our card chrome and header —
  the host page draws the title, icon, crumb and padding) plus a one-line state for
  `view: 'summary'`. The legacy seat stays registered as a fallback for older cores.

### Changed
- `test/client.test.mjs` now expects both seats in order (row seat first, legacy
  seat second) and checks the row key and locale of each.