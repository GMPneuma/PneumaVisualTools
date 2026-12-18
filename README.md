# Pneuma's Visual Tools

Planned work and editable statuses: [backlog.md](backlog.md).

Visual Tools 2.x supports Foundry VTT v13. The 1.x line supports Foundry VTT v12.

Version 0.9.1 enables chat-card skinning, dice replacement, combat visuals/audio, and independent Token Effects and Full Screen Effects, including On Fire and detected Neural Intrusion. Use the Effect Previews menu to inspect the available visuals. Combat-linked effects require compatible Combat Tools APIs; Electrical Shock gameplay activation remains deferred.

## Chat skins

Choose Pneuma Hub, Pneuma Hub - Compact, Cyberpunk Minimal, or Cyberpunk Minimal - Compact. Shift–Alt–C cycles those skins and OFF. Compact skins keep dice left of results, opposed rolls side-by-side, and damage dice right of ammo with no Damage collapse control.

## Custom color theme

Open **Visual Tools → Customize colors** in module settings. **Simple Recolor** generates both light/dark palettes from one color; **Manual Colors** exposes eight colors per mode. Open any real sheet or roll dialog while editing to see the live preview. **Apply Theme** enables and saves the colors; **Cancel** or closing the editor restores the saved theme.

Choose Pneuma Green, Cyan or Purple, or save both palettes into one of three named personal preset slots. Personal presets belong to your Foundry User record. Saving a slot does not apply it. **Use system colors** disables the custom theme. Hub chat keeps its own palette.

## Development

Requires Node.js 22 or newer and pnpm 11.19.0.

- Install dependencies: `pnpm install --frozen-lockfile`
- Validate: `pnpm check`
- Build: `pnpm build`
- Build and verify the Foundry v13 release ZIP with PowerShell 7: `pnpm run package:v13`

The compiler checks the module against Foundry v13 types.
Edit source under `src/`; never edit generated output.

## Structure

- `src/main.ts`: initialization hook.
- `src/chat-cards.css`: shared chat layout and components.
- `src/chat-hub.css` / `src/chat-theme.css`: Hub and Minimal appearance variables.
- `src/pneuma-visualtools.css`: screen effects.
- [Chat theme structure](docs/chat-skins.md): layout contract and maintenance guide.
- `src/en.json`: English localization.
- `scripts/`: build and validation scripts.
- `module.json`: source manifest.
- `dist/`: generated installable files with no subfolders.

## Installation

For a local v13 installation, extract `release/pneuma-visualtools.zip` into `Data/modules/pneuma-visualtools/` and enable the module in a Cyberpunk RED world.

The [v13 installation feed](https://raw.githubusercontent.com/GMPneuma/PneumaVisualTools/foundry-v13-feed/module.json) becomes available with the first published v13 prerelease. Foundry v12 uses its [existing installation feed](https://github.com/GMPneuma/PneumaVisualTools/releases/latest/download/module.json).

To publish an approved v13 build, upload the verified ZIP and its sibling `module.json` from `release/` to the GitHub prerelease tagged `v13-<package version>` with `--prerelease --latest=false`. After verifying both published assets, copy that same manifest to the root of the `foundry-v13-feed` branch.

## UI Tweaks

Each user can hide the message field in chat notification mode, limit the number of visible cards and set their duration from 0 to 120 seconds. The defaults show the field, leave the card count unlimited and dismiss cards after 5 seconds. A count of 0 means unlimited. A duration of 0 keeps cards until dismissed or replaced at the limit. The full chat history stays intact.

**Show actor sheet title bar buttons** defaults on. Turn it off to use the original menu. Sheets with Theatre Inserts controls always use the menu.

## Attack effects

Newly resolved Combat Tools attacks play local visuals and synthesized audio on the current scene. Pistol, SMG, Rifle, Sniper Rifle, Shotgun, Bow/Crossbow, thrown grenades, rockets, melee/blades, unarmed/martial attacks, grapple, and netrunning results are supported. SMG/Rifle Autofire and Suppression use representative bursts. Area attacks play once after their saved attack is revealed, rather than once per damage recipient.

Gunfire also pulses native Foundry lighting at the muzzle for each animated shot. Shotgun flashes are brighter and longer. Grenades flash only at impact. Rockets carry a small light along the projectile path, then flash at full size at impact. The active GM moves and configures an off Ambient Light from a reusable scene pool on the Lighting layer. Attack animation and sound start immediately. If the light becomes available during a flash, the client shows only the remaining portion. Clients skip lighting when the active GM is on another scene or the GM’s viewed scene is unknown. Lights respect walls and each client's Attack Effect and reduced-motion preferences. Completed lights stay off for the next attack. Overlapping attacks use separate pooled lights.

Under **Attack Visuals**, **Attack Lighting** is the GM world master switch. Open **Configure lighting** to toggle **Provides Vision** for all attack lights (off by default) and edit Gunfire, Shotgun, Grenade and Rocket colors, intensity and bright/dim radii. Grenades and rockets default to **Match target area**: Bright reaches from blast center to edge, and Dim adds 2 scene units. Disable matching to use manual radii. Rocket travel uses at most half a grid space Bright and one grid space Dim, capped by its explosion profile; impact restores the full profile. **Match animation ammo color** defaults on and preserves manual colors. Changes apply to new attacks; disabling attack lighting also turns off active attack lights.

With **Provides Vision** enabled, public flashes can run even when the attacker or target is outside a player's current vision. Those unseen attacks run native light pulses only, without projectile artwork or sound. Foundry controls the revealed area and wall occlusion. Hidden tokens, private messages, reduced motion and disabled attack visuals still prevent those flashes.

Under **Attack Visuals**, **Attack Effect** controls local animation and sound together. **Configure effects** opens **Attack visual intensity**, **Play attack sounds** and **Attack sound volume**. Sounds unlock after a click or keypress. Reduced motion keeps stationary contact cues. Scene teardown, hidden tabs, and disabled settings stop local effects.

Message privacy, hidden tokens and concealed netrunners are respected. Concealed-source netrunning effects are GM-only. Combat Tools' NPC weapon-name hiding still permits public weapon-category effects. Old chat history and later damage/recovery updates do not replay attacks. Native CPR cards without Combat Tools action metadata do not automatically animate.

Ammo colors cover Basic, Armor Piercing, Incendiary, Expansive, Rubber, and Smart; other types use Basic. Saved area ammo takes priority; ordinary weapons use accessible native installed ammunition. No combat rolls, damage, conditions, or token documents are changed. Blade and Crossbow variants use the accessible item name when the category alone does not distinguish them.

After building, run `node scripts/weapon-effects.test.mjs` with Playwright available. Browser fixtures verify event routing and rendering; multiplayer timing and canvas placement still require a live Foundry check.

## Chat card settings

In Configure Settings → Pneuma's Visual Tools:

- **Enable Chat Card Re-Skin** is the master switch for chat-card skinning (per client, enabled by default).
- **Chat card skin** selects **Pneuma Hub** (default), **Pneuma Hub - Compact**, **Cyberpunk Minimal**, or **Cyberpunk Minimal - Compact**. Hub uses its own palette; Minimal follows native theme colors. Each palette offers standard and compact layouts.
- **Chat portrait image** is a GM-controlled world setting: everyone uses the same token/actor artwork preference for attackers and defenders. Reload to apply. After upgrading from the client setting, the GM should select the world preference once (default: Actor image); old per-client choices are no longer used.
- **Fallback chat portrait** is a GM/world image path or URL. Leave it empty for a blank portrait.

The skin changes immediately when saved. Other chat settings marked for reload still require it. Click Self/Whisper/Blind to reveal recipients; hover, focus or click a supported roll total for its saved breakdown. Native damage buttons remain available beside the action details. Combat Tools exchange/AoE layouts and controls are supported. All four skins preserve native controls; the Minimal palette inherits system CSS variables for light/dark chat surfaces.

Browser checks: after building, run node scripts/chat-cards.test.mjs with Playwright available and Edge installed. Set PNEUMA_PLAYWRIGHT_MODULE to a module URL if using a separately installed Playwright runtime.

These settings now use the Visual Tools namespace. Reapply any custom portrait preference, fallback image or disabled master switch under Visual Tools after enabling it.

Neural Intrusion visuals are enabled and require the matching Combat Tools integration for detected Jack-In state. Combat Tools remains usable without this visual module.

Chat style hotkey: **Alt+Shift+C** cycles **Pneuma Hub → Pneuma Hub - Compact → Cyberpunk Minimal → Cyberpunk Minimal - Compact → OFF**. Rebind Cycle chat styles in Foundry Configure Controls. Existing cards update without replacing their nodes or expanded details.

### Replaceable weapon artwork
All 21 weapon silhouettes are individual **512 × 256 transparent WebP files**, named `weapon-*.webp`. Source files live directly in `src/`; installed files live directly in the module folder. The same canvas and aspect ratio is used for every weapon, with no per-weapon CSS scaling rules.

The renderer uses a CSS alpha mask: image RGB is ignored, and `--pvt-art-color` supplies one flat theme color. Replace a file with a transparent WebP of the same name and dimensions, then reload. Module updates may overwrite replacements, so keep backups.

Coverage: medium/heavy/very-heavy pistols, SMG/heavy SMG, assault/sniper rifles, shotgun, grenade/rocket launchers, bow, crossbow, four melee weights, unarmed, martial arts, thrown weapon, grenade, and flamethrower. Unknown or concealed weapon titles receive no guessed category.

The original assault-rifle art was retained and resized; the remaining artwork was generated with the built-in image tool. Prompts and source-image provenance are recorded in `docs/weapon-art-generation.json`. A labeled review sheet is in `docs/weapon-art-contact-sheet.html`.


## Chat dice

Chat dice replacement is now built into Visual Tools and uses your selected artwork on skinned chat cards. Disable the separate **Pneuma Chat Dice** module when using this version.

- **Manage dice sets** (under **Chat Cards**, below **Chat Skin**): choose Pneuma (default) or a registered custom set. The GM can name a set, choose its folder and file format, validate its images, and add/remove it for the world. Each player selects their preferred set.
- Your existing purple/green standard dice, red/blue critical dice and PREEM D6 are bundled. Missing custom images fall back to these, then to native images if needed.

See [custom set specification](docs/chat-dice-sets.md). A template ZIP is included in the menu. Keep custom images in a world or other shared Foundry data folder outside the Visual Tools module directory so updates do not overwrite them.

On Fire uses procedural flames and embers, with strength following Mild / Strong / Deadly burning statuses. Full Screen Effects and Token Effects control the two displays independently. Use the Effect Previews menu to inspect the current renderer.

### Visual effect previews

Open module settings, then **Effects > Preview effects**. Select one token to preview token visuals. Choose an effect and display mode, then **Preview**, or use **Play All** to cycle through the full list. **Stop** or closing the dialog clears the preview. These are local visual tests; character data and saved settings are unchanged. Humanity previews are screen-only.

Macro/API entry point:

```javascript
game.modules.get('pneuma-visualtools').api.effectsPreview.open();
```
