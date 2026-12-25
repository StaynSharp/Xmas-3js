## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues on `StaynSharp/Xmas-3js` via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role triage vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at repo root, created lazily). See `docs/agents/domain.md`.

## Reliability & WebView rules

1. Never throw blocking UI errors on missing optional data or 3D models — degrade gracefully (e.g. snowy village fallback).
2. Never instantiate bare `THREE.WebGLRenderer({ antialias: true })` without a `try/catch` and `antialias: false, powerPreference: 'low-power'` + `webgl1` fallback.
3. Avoid WebView-incompatible APIs (`AbortSignal.timeout`, unguarded `CompressionStream`, `crypto.randomUUID`, `navigator.clipboard`) without feature detection or fallbacks.
4. Test real-world and agent-generated inputs: 2-decimal rounded coordinates, custom city names, and slow or failed chunk fetches.
