# Project guidance

Use strict TypeScript under src/, Foundry v13 definitions, and pnpm.
Build scripts may use JavaScript. Never edit generated dist files.
Match the compiler-based tooling in PneumaCombatTools.
All generated runtime files belong directly in dist/, with no subfolders.
Keep IMPLEMENTED_FEATURES.md aligned with implemented behavior.
Prefer native Foundry functionality and minimal custom styling.
Be factual and concise. Never imply personal firsthand experience.

## Version branches and releases

Use 1.x for Foundry v12 patches and 2.x for every Foundry v13 build. Maintain Foundry v12 on main and develop v13 on foundry-v13, using the separate D:/Git/PneumaVisualTools-v12 and D:/Git/PneumaVisualTools-v13 folders. V13 releases must use a separate persistent manifest URL in both the update feed and packaged module. Publish matching assets before updating a manifest. This branch split alone does not establish v13 compatibility; only change compatibility after migration and validation. Selectively port v12 fixes into foundry-v13. Never merge the v13 migration into main while main maintains v12.

Publish every new v13 build as a stable GitHub release and explicitly mark it Latest (`--latest` or `make_latest=true`). Verify the Latest manifest, ZIP and v13 update feed after publication. Use version-specific manifest URLs for v12 installs.

