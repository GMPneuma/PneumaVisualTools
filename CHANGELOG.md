# Changelog

## 2.2.0 - 2027-01-01

- Added 19 NET effects, including a dedicated Zap arc, a shared Quickhack stream for program and Black ICE attacks, individual Interface effects and Meatspace feedback. Scanner radiates from the runner.
- Added a full-screen CRT transition with digital glyphs. The old scene closes, the screen stays black during loading, and the new scene opens.
- Choose NET attacks, Interface, Meatspace and transition effects separately in NET Effects settings. Reduced motion is respected.
- NET action effects run 50% longer than the original preview. CRT transitions and standard Combat Tools Quickhacks keep their original timing.
- Update NETTools to 0.9.7 for the complete set of effects.

## 2.1.2 - 2026-12-29

- Chat dice folder selection uses the configured Foundry file picker, including provider asset tabs.

## 2.1.1 - 2026-12-27

- Keep compact roll dice separate from totals.
- Reuse visibility checks for animated token effects and limit attack light cleanup to relevant scene lights.

## 2.1.0 - 2026-12-26

- Show active Scene Tools dynamic token designs on token chat portraits, exchange defenders and Token Art Hover. Preserve actor portrait preferences and standard artwork when no dynamic design is available.

## 2.0.7 - 2026-12-24

- Choose one of three Token Art Hover frame sizes and move the preview using Configure or a double-tap of the assigned hotkey.
- Fix Save and Apply in Token Art Hover, Chat Dice Sets, attack effects and flash lighting settings. Report validation errors for hidden fields.

## 2.0.6 - 2026-12-24

- Add Token Art Hover with a movable frame that fits the artwork. Visible tokens show actor art with token art as the fallback.
- Choose Always Show on Hover (default), hold to view or toggle with the hotkey. Double-tap V to move the frame. The key can be rebound.
- Make playlist repeat status easier to see and improve the active movement icon in Pneuma Hub.
- Skip unnecessary token and screen effect refreshes during NET activity.

## 2.0.5 - 2026-12-19

- Update v13 release and validation workflows for stable Latest publication.

## 2.0.4 - 2026-12-18

- Add per-user chat notification controls and optional actor sheet title bar buttons under **UI Tweaks**. Keep compact chat above the bottom dock.
- Split **Attack Visuals** into Attack Effect and Attack Lighting. Configure local animation and audio together, and edit GM lighting in a compact two-column window.
- Stack Close all windows and DockBar Settings at the right end of the dock. Confirmation defaults on. GMs can hide the Scene Tools Soundboard button.

## 2.0.3 - 2026-12-16

- Verify every file in the Foundry v13 release ZIP against the built module files.

## 2.0.2 - 2026-12-16

- Reduce Bottom Dock Bar layout work. FPS and latency update in place, inset mode follows the active sidebar tab’s width, and full-width mode sizes independently.
- Add support for a GM Soundboard button beside Players when using an updated Scene Tools build.
- Show the NET action and defense check in NetSpace chat card headers when available. Condense duplicate roll headings.
- Clarify selected controls in Pneuma Light, Dark, and Hub windows, including NET Catalog tabs and rows.
- Apply palette styling to Black ICE sheets, including window frames, hover effects, button outlines, and input focus rings.
- Keep Theatre Inserts controls in Foundry’s native actor sheet menu so their actions work.

## 2.0.1 - 2026-12-10

- Add optional Simplified Token Properties, Shift-double-click access for editable tokens, and actor sheet actions in the title bar.
- Style NetSpace chat cards with circuit and Black ICE artwork, combat roll layouts, and hidden-speaker portrait handling.
- Apply canvas menu themes to NetSpace actions and clarify disabled controls in Pneuma Hub windows. The Bottom Dock supports the Combat Tools 60 px portrait option.

## 2.0.0

- Support Foundry VTT v13 and its native chat rendering. Soundboard and Scene Previews have moved to Scene Tools.
- Add Quick Styles and a bottom dock for the Foundry player list, macro bar, and optional Combat Tools portraits.
- Register attack animations and sounds during startup so they play on new attacks even when Foundry becomes ready immediately.
- Keep critical and fumble dice square on narrow cards even when both the selected artwork and fallback images are unavailable. Both dice sit side by side with a 2 px gap.

## 1.0.2 - 2026-11-25

- Align Save and Apply at the bottom right in Visual Skinning, Chat Dice Sets, and Attack Flash Lighting.
- Keep current attack visuals running when sound or intensity settings change, and preserve audio playback when animation settings change.

## 1.0.1 - 2026-11-20

- Adds detailed timings to Combat Tools 1.0.1 performance recordings for chat rendering and skinning, roll-detail formatting, hover pop-ups, dice replacement and resizing, and batched effect refreshes.
- Saved inline rolls prepare their tooltip on first interaction and reuse it while the saved roll stays the same. Visual Tools continues to work independently.

## 1.0.0 - 2026-11-18

- Skip canvas allocation and animation frames during sound-only weapon playback while preserving sound timing and cleanup.
- Skip clearing fire simulation buffers when the screen overlay is already stopped.

## 0.10.15 - 2026-11-16

- Ignore unrelated chat-widget changes when scheduling card formatting and reuse installed hover controls.
- Stop dice scanning and observation when custom dice or chat skins are disabled; restore native images and resume processing when enabled again.
- Share actor inventory snapshots within each synchronous effect-refresh batch without retaining them across updates.
- Remove empty pattern-effect entries and deleted-actor state while preserving active effects and suppression markers.
- Skip unnecessary screen-effect checks while screen effects are disabled.

Validation: build and targeted chat, dice, resizing, inventory, expiry and effect-lifecycle regressions passed. Live Foundry performance remains unverified. The separate skin-cycle fixture requires a local Foundry source file unavailable in this checkout; direct dice skin-toggle regressions passed.

## 0.10.14 - 2026-11-16

- Hide empty settings-group headings when Foundry search filters out their settings. Groups with matching descendants remain visible; clearing search restores the headings.
- Extend native-search browser regressions to check group visibility and nested groups. Builds and browser checks pass; live Foundry verification remains pending.

## 0.10.13 - 2026-11-16

- Fix Foundry settings search hiding matching module settings after they are organized into groups. Preserve the native category identifier on each row's immediate container, including nested groups.
- Add regression coverage using Foundry v12's native search method for labels, hints, clearing search and retaining draft controls. Original layouts reproduce the bug; corrected layouts pass. Live Foundry verification remains pending.

## 0.10.12

- Clear radiation and poison visuals when their source effect is removed or disabled.
- Respect expired durations and Cyberpunk system suppression for poison and fire.
- Refresh fire visuals when source Items change or are deleted, and when world time or combat advances.
- Preserve explicitly triggered timed exposure visuals.

## 0.10.11 - 2026-11-15

- Skip off-screen token-effect painting while preserving animation timing and resuming when artwork becomes visible.
- Ignore unrelated chat-card mutations, batch dice updates, and count sixes once per dice group.

Validation: builds and relevant automated regression checks passed. Live Foundry verification remains pending.

## 0.10.10 - 2026-11-14

- Batch late chat-card formatting and prevent the formatter from observing its own edits. Reuse unchanged section markers and dice layouts.
- Exclude chat descendants from screen-effect observation and skip unchanged resize callbacks while preserving viewport and sidebar resizing.
- Remove template scans from grenade/rocket animation frames and reuse unchanged footprint projections. Persistent areas render at up to 30 FPS and count toward the eight-effect limit; excess areas retain native footprints.
- Correct card-layout regression fixtures and verify all four chat skins at narrow widths.

Validation: build and focused browser/observer regressions. Live Foundry verification remains pending.

## 0.10.9 - 2026-11-12

- Reduced the damage-edit pencil to 18 pixels and tucked it at the right edge of the ammo line. Ultra Compact now displays ammunition below the dice and damage total.

## 0.10.8 - 2026-11-12

- Removed Rajdhani from chat skins so enabling another module that supplies it no longer changes the preferred typeface. Cards now prefer Roboto Condensed, then Arial Narrow and sans-serif.
- Restored normal font inheritance by removing the forced font override on individual chat-card elements.

## 0.10.7 - 2026-11-11

- Moved the Modify Damage pencil from the damage total to the right side of the ammo line in all four chat skins. The pencil now has its own click target.

## 0.10.6 - 2026-11-11

- Show base values, individual modifiers, dice and total together in a compact roll hover. Align the rows, use the skin colors for bonuses and penalties, and omit redundant Attack Bonus suffixes.
- Place Ultra Compact ammo labels above the dice so long names stay readable on grenade damage cards.
- Use shared chat button colors for pharmaceutical offers and pending effects.
- Protect skinned chat text from competing font rules while preserving icon fonts.

## 0.10.5 - 2026-11-01

- Give damage recipients and critical-injury controls full-width rows so injury actions cannot squeeze recipient labels into vertical columns.
- Cover initial and pending injury actions alongside CombatTools styles at narrow chat widths.

Validation: production build and browser layout regression. Live Foundry verification remains pending.

## 0.10.4 - 2026-11-01

- Place ammunition labels on a full-width line above compact damage dice, preventing long names from collapsing into a vertical column.

Validation: production build and automated checks. Live Foundry verification remains pending.

## 0.10.3 - 2026-10-28

- Reuse grenade area masks during camera pans and reduce repeated viewport reads.
- Share actor effect snapshots across condition checks and limit clock refreshes to relevant effect sources.
- Clear effect tracking on canvas teardown and refresh membership when token actor links change.

Validation: production build and automated checks. Live Foundry multiplayer verification remains pending.

## 0.10.2 - 2026-10-28

- Move treatment actor, action and patient details into the chat-card left rail, keeping roll results readable.
- Style the Scene Tools Scanner reveal button consistently with GM chat actions.
- Make Preview effects a GM-only settings button and exclude it from the Crew Tools User Settings list.

Validation: production build and automated checks. Live Foundry multiplayer verification remains pending.

## 0.10.1 - 2026-10-26

- Restore independent Full Custom colorization alongside Primary Color mode, with collapsible Advanced controls and side-by-side Light/Dark palettes.
- Save both configurations and the active mode in themes and player presets. Changing Primary Color or selecting built-in presets preserves custom palettes.
- Add exact controls for section headings, stat badge fill/text, inactive tabs, accent colors and alternating rows; Full Custom does not regenerate or automatically adjust entered colors.
- Keep Pneuma Hub fixed and non-customizable.

Validation: strict TypeScript/module build, theme/settings browser checks, and custom-palette Apply/Cancel and preset round trips. Live Foundry multiplayer validation remains pending.

## 0.10.0 - 2026-10-26

- Separate base appearance from colorization with Dark, Light, Pneuma Dark, Pneuma Light and fixed Pneuma Hub skins.
- Replace manual shade controls with one exact Primary Color, automatically deriving supporting accents and readable text. Existing manual presets migrate using their main accent.
- Add independent Colorize Button Outlines, Colorize Hover Glows and Colorize Alternating Rows options. Preserve native row order and stock rows; apply a moderate theme tint only to alternating rows.
- Refine Hub with thinner neutral structural frames, gold selected-tab text and underlines, muted blue diagonal accents, pale cyan section headings, dark header backgrounds, blue buttons and normal-weight gold stat badges.
- Add an Enable visual skinning master switch for base skins and colorization, including Hub. Turning it off restores native styling while preserving saved choices.
- Improve Pneuma Dark button visibility, Pneuma Light title-bar contrast, and field outlines without increasing row height.
- Simplify the editor: a half-width Base dropdown and centrally placed Colorize checkbox on one row, built-in presets on the left, player presets on the right, Primary Color and options below. Disabled color options retain their values; remove redundant footer controls.

Validation: strict TypeScript/module build and theme/settings browser regression fixtures. Live Foundry multiplayer validation remains pending.


## 0.9.2 - 2026-10-23

- Batch poison/radiation hydration for affected actors instead of rescanning all scene actors on individual document edits.
- Resume pending area effects from indexed messages instead of traversing chat history.
- Poll audio progress only for visible, playing rows and remove duplicate soundboard-indicator updates during seeking.
- Ignore Region-membership and vehicle-footprint movement metadata when refreshing effects; retain updates containing actual condition changes.

Validation: strict TypeScript/module builds and automated runtime/browser regression fixtures. Live Foundry performance and multiplayer verification remain pending.

## 0.9.1 - 2026-10-22

- Remove full-scene condition scans from token movement refreshes and inventory scans from the token-effects animation loop.
- Cache token effect state, batch document updates, and refresh only affected actors' tokens.
- Skip position-only screen-effect updates, including CombatTools movement bookkeeping; retain selected-token visibility transitions.
- Publish held-condition changes only for affected actors and preserve expiry, previews, reduced motion, preferences, and teardown.

Validation: strict TypeScript/module build and nine focused test scripts. A simulated 100 movement frames caused zero additional condition scans. Live Foundry performance and multiplayer verification remain pending; additional browser tests could not run because Playwright was unavailable.


## 0.9.0 - 2026-10-21

- Reduce projectile bodies, halos, trails and rocket exhaust by 35%.
- Add crowbar, sword, knife and katana/Wakizashi visuals. Start close-combat strikes at the attacker-facing edge, preserve readable weapon size and remove backward travel.
- Use a fist for brawling and a fist with a floating black-belt emblem for martial arts. Replace grapple arcs with two reaching hands and distinct grip/miss motion.
- Add spinning axes for improvised throws/Tomahawks, boomerangs and Mono-Star throwing stars, selected by weapon names.
- Add glowing Monowire/Mono-Guard lashes with a short wind-up, extension, waist-level wrap, pullback and subtle flicker.
- Add distinct punch, crowbar clank, blade swish and martial-arts whoosh sounds. Lower grenade/rocket explosions and debris accents by 10%.
- Toggle soundboard sounds on repeated clicks and overlay animated playing indicators; clear indicators when playback ends and use static indicators with reduced motion.
- Refresh combat previews and expand audio, motion, matching and soundboard regression coverage.

Validation: strict TypeScript/module build and targeted runtime, browser, audio and motion checks. Live Foundry/multiplayer verification remains pending.


## 0.8.1 - 2026-10-18

- Rename the soundboard and related controls to Visual Tools - Soundboard.
- Give hazard chat cards full-width sections and a Hazard header label.



## 0.8.0 - 2026-10-14

- Add Rocket Match target area alongside the existing Grenade option in Attack flash lighting.
- Match the rocket impact flash to the target area: Bright reaches the edge and Dim extends 2 scene units farther. Keep the small projectile light during travel and expand at impact.
- Save grenade and rocket matching independently; disable matching to use manual Bright/Dim radii. Matching defaults on, with Bright 5 / Dim 7 when blast geometry is unavailable.
- Record optional suppressor sound softening as a future idea after v13 support; it is not implemented in this release.

Validation: strict TypeScript/build and focused lighting/settings regressions. Live Foundry/multiplayer verification remains pending.

## 0.7.1 - 2026-10-14

- Add native Ambient Light flashes synchronized with gunfire, shotgun blasts, grenade impacts and rocket travel/impact. Reuse a bounded light pool with local pulses instead of per-bullet server writes.
- Add GM attack-lighting controls: master enable switch, Provides Vision (off by default), and separate color, intensity and bright/dim radii for Gunfire, Shotgun, Grenade and Rocket.
- Add optional matching to animation ammo colors and grenade target-area size. Rocket lights follow the actual projectile path and expand at impact.
- Allow public vision-providing flashes outside current player vision without revealing projectile artwork or playing attack sounds for unseen attacks. Preserve hidden-token, private-message and reduced-motion restrictions.
- Keep public weapon-category effects visible when Combat Tools hides NPC weapon names.
- Handle delayed light delivery, overlapping attacks, cancellation, scene teardown and interrupted-light recovery; refresh the generated previews.

Validation: strict TypeScript/build and targeted lighting, settings, lifecycle, audio and rendering checks. Live Foundry wall occlusion, vision appearance and multiplayer performance verification remain pending.

## 0.7.0 - 2026-10-14

- Repair Fix Escape Key handling: ignore persistent panels and detached application roots when detecting popups, and capture Escape before Foundry's document handlers. Preserve native popup, token, context-menu and tour dismissal.
- Fade gunshot buffers to exact silence over their final 200 ms to prevent abrupt audio endings.
- Add distinct cached stereo grenade and rocket blasts with pressure transients, bass impact, reflections and longer decay: 2.6 seconds for grenades and 3.2 seconds for rockets.
- Strengthen rocket launch audio and refine spatialized debris accents.
- Update combat previews to use the revised audio and allow explosion tails to finish during Play All.

Validation: strict TypeScript/module build and focused Escape, offline audio and startup checks. Live Foundry/multiplayer and listening verification remain pending.

## 0.6.1

- Fix missing EMP token and full-screen visuals when the native EMP status is applied manually. Visuals recognize the status as well as existing Combat Tools item disablements.
- Respect status removal, disablement, suppression and expiry. No gameplay state is changed.
- Record the planned Cyberpsychosis effects enhancement in the backlog.

Validation: module build and focused EMP, token, preview and startup regression checks. Live Foundry verification remains pending.

## 0.6.0

- Remove obsolete prerendered fire media and its preview/generation tools, reducing unpacked runtime assets by approximately 4.4 MB. Current procedural fire effects are unchanged.
- Update chat-skin names, hotkey order, effect statuses and release documentation. Reconcile the backlog with outstanding live verification and deferred work.

Validation: TypeScript/module build and focused fire, preview and startup checks. Live Foundry and multiplayer verification remain pending.

## 0.5.0

- Add independent Token Effects and Full Screen Effects controls, shared artwork masking, reduced-motion support, and an effects preview menu.
- Enable On Fire and detected Neural Intrusion visuals; add Poison, Blue Glass, Smash, Radiation, Tear Gas, Flashbang and Humanity screen effects. Humanity remains private to the full-screen view.
- Add and refine Black Lace, Boost, Synthcoke, Berserker, Prime Time, Sixgun and Timewarp visuals. Black Lace uses cached screen artwork and a faint static token mesh; Boost uses yellow jets; Prime Time keeps fixed-size triangle geometry when resizing.
- Add Choking 1/2 visuals tied to native statuses, with stronger pulses at level 2.
- Redesign EMP with procedural white pixel grids that build and clear square by square, plus occasional typed diagnostic messages in changing positions. Token EMP includes a compact warning indicator.
- Improve attack sounds across all 15 animation profiles. Render recognizable bullets, pellets, rockets, arrows and grenades with ammo-colored outlines, restrained exterior glow and trails.
- Replace AoE measurement markers locally at animation start, show matching effects over affected cells on impact, and retain them until damage resolution. Add organic inward-fading boundaries and cleanup for deleted templates and ended encounters.
- Restore the VTT-style combat preview using the current animation/audio runtime.
- Refine compact chat layout, skin cycling, custom-color controls and settings organization. Isolate optional visual-effect initialization from core chat/theme features.

Combat-linked effects require compatible Combat Tools APIs. Electrical Shock gameplay activation remains deferred. Local automated checks do not establish complete live Foundry or multiplayer verification.

## 0.4.0

- Add Ultra Compact and Ultra Compact — Pneuma Hub skins, side-by-side opposed rolls, compact damage/ammo rows, smaller controls, and roll-grid overlap fixes.
- Refine chat portraits, interaction gestures, hover details, damage receipts, effect rows, and skin switching.
- Add theme customization with light/dark palettes and personal presets.
- Add scene previews, native audio seeking and soundboard tools, and Escape behavior improvements.
- Keep Neural Intrusion and On Fire full-screen effects disabled.

- Integrate procedural attack visuals and synthesized sounds for resolved Combat Tools weapon, AoE, grapple, and netrunning actions, with client controls, privacy guards, and history/replay protection.

## 0.2.0

- Enable chat-card skinning and integrated dice replacement.
- Gate unfinished attack effects, neural intrusion glitches, and On Fire playback out of initialization. Their settings are hidden and their hooks never register; source and assets are retained.
- Move compact chat cards from Combat Tools: portraits, thin stock-color frames, collapsible recipients, dice sizing and master switch.

## 0.1.0

- Initialize the Foundry v12 TypeScript module scaffold.
- Add source validation, a flat dist build, and CI checks.
