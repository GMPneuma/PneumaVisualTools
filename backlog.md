# Visual Tools backlog

Foundry v13. See [implemented features](IMPLEMENTED_FEATURES.md), [release history](CHANGELOG.md) and [combat header ownership](docs/combat-header-migration.md) for prior decisions.

## Test coverage

- [ ] **BL-007 - Extend CI coverage.** CI installs Chromium and runs the standalone subset after packaging. Identify which remaining cross-module and native Foundry fixtures can run repeatably, document dependencies and report any separately run checks.

## Design decisions

- [ ] **BL-008 - Cyberpsychosis.** Specify which existing visuals to change, including intensity and reduced-motion behavior.
- [ ] **BL-006 - Electrical Shock.** Define the gameplay trigger and clearing rules for the existing renderer and preview. Keep EMP behavior independent.
- [ ] **BL-010 - Action-only chat notifications.** Add an optional per-user tray mode for pending responses such as Evade, Take Hit and Roll Defense. Use explicit action markers and existing handlers. Remove resolved or unavailable actions, handle late controls, respect visibility and keep full Chat history unchanged.
