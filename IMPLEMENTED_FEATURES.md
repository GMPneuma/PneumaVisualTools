# Implemented Features

## NET effects

NET animations run 50% longer. The full-screen CRT transition and regular Combat Tools Quickhacks retain their original timing.

- In Visual Tools settings, **NET Effects** controls NET attacks, Interface abilities, Meatspace feedback and TV transitions separately for each user. These visuals follow the Attack Effect intensity setting and respect reduced motion.
- Zap arcs between visible combatants. Program and Black ICE attacks use the Quickhack data stream. NETTools supplies resolved outcomes on its cards. Cancelled and pending exchanges have no attack effect.
- Scanner, Pathfinder, Backdoor, Eye-Dee, Control, Take Control, Slide, Cloak and Virus have distinct cues. Red rejection marks show failed checks. Pathfinder draws a local circuit pattern without revealing hidden floors.
- Meatspace shows visible runner connections, applied brain damage, unsafe disconnects, linked device captures and releases, camera views and newly discovered Access Points for their audience.
- Switching between a NET architecture and Meatspace closes the old scene like a CRT, holds black while Foundry draws the new scene, then opens on the destination. Cyan and magenta glyphs stream out from the center line on reveal and collapse into it on close. Initial loads and same-space changes skip the transition. No gameplay data is changed. The CRT transition was verified in Foundry.

- Chat dice folder selection uses the configured Foundry file picker, including hosting-provider asset tabs.

- Compact rolls keep dice separate from totals. Animated token effects reuse visibility between viewport or token changes. Attack light cleanup tracks relevant lights by scene.
- Token chat portraits, exchange defenders and Token Art Hover use active Scene Tools dynamic token artwork when available. Actor portrait preferences remain independent.

- Token Art Hover, Chat Dice Sets, attack effects and flash lighting submit Save or Apply through Foundry even if another listener cancels the click. Hidden invalid fields trigger an error.

- Token and screen effects ignore user updates that carry only NET requests or replies. Character and permission changes still refresh effects.

- **Token Art Hover** has its own settings section with an enable switch and a **Settings** button. It shows actor art for visible tokens and falls back to token art. The frame fits the artwork's aspect ratio. Choose **Always Show on Hover** (default), **Hold Hotkey to View**, or **Use Hotkey to Toggle Always Mode**. The default key is **V**, rebindable in Configure Controls. Double-tap the hotkey or click **Configure** to move the preview and choose **Small** (180 × 240), **Medium** (240 × 320, default) or **Large** (360 × 480). Save stores the size and position together for your user.

- The canvas theme styles standalone NetSpace action menus through the same menu classes used by the Combat Tools token HUD.

- In **Bottom Dock Bar Options**, select **Match native macro buttons (60 px)** under Combat portrait size to use 60 px Combat Bar portraits with the updated v13 Combat Tools module.

- **Simplified Token Properties** in UI Tweaks is a per-user opt-in setting. It gives Identity side by side name display and disposition choices and collapses secondary sections across all five tabs on placed and prototype tokens. Shift + double-click opens a placed token's properties when the user can edit it. Actor sheets show their available menu actions in the title bar. Sheets with Theatre Inserts actions use Foundry's native header menu.

- **Cyberpunk Light / Minimal** and **Cyberpunk Dark / Minimal** use the existing Minimal chat layout and the matching palette from the installed RED system independently of the global mode.
- **Quick Styles** in the Crew Tools HUD’s User Settings menu or in Visual Tools settings changes the RED palette, windows, canvas controls, sidebar, chat cards, and Cyberpunk RED light/dark mode for the current user.

- The docked macro bar has an expand arrow for all five rows and a collapse arrow for the current strip. Occupied slots in the dock and all five rows use the Foundry macro context menu. Row locks preserve the native right-click actions and permissions. Each row has its own lock and a confirmed clear action that removes its shortcuts. The five-row view stays available while the strip is collapsed.

- Visual Tools’ per-client Bottom Dock Bar groups the native player list and macro bar with optional Combat Tools portraits. The canvas-themed dock sits flush against the screen edges up to the sidebar, or spans the screen in full-width mode. Macro controls align right and dock buttons highlight on hover or keyboard focus. The square Players button shows native latency and FPS and opens the roster, and Options provides independent sizes and full-width mode. Existing Combat Tools Bottom-Docked clients migrate on first load.
- Bottom Dock telemetry updates in place when the displayed values change. Inset mode follows the active sidebar tab's width. Full-width mode sizes independently of the sidebar.
- The far right of the Bottom Dock Bar stacks **Close all windows** above the **DockBar Settings** gear. **Confirm before closing all windows** defaults on for each user. The action requests normal closure of open popups and respects each window's own prompts. Embedded panels and the Escape key behavior are unchanged.

- The compact chat column beside the sidebar sits above the Bottom Dock Bar at the current UI scale. The inset dock leaves the main sidebar at its normal height.

- The v13 settings page uses section headings between native Foundry form rows. Search hides empty headings and the standard Save footer stays outside the scrolling category.

- **UI Tweaks → Open sidebar on browser load** is a per-user, opt-in setting. Chat composer buttons use Foundry’s native icon font in all chat skins.

- Skinned dice faces are display-only. Use the roll total to inspect the breakdown.

- Select **Off (native chat)** under Chat Skin to use Foundry and CPR message visuals, dice, and controls. Switching Off also refreshes open message popouts and active chat notifications.

- Foundry and CPR roll cards show published die faces using the selected Chat Dice set. The shared DOM renderer is available as `game.modules.get("pneuma-visualtools").api.renderDiceView(faces)`. Supply an array of `{sides, value}` with optional `discarded` and `critical` (success, failure, bonus, penalty, or damage).

- Chat skins use Combat Tools card type, resolution section, and action classes for attack exchanges and damage controls. Saved markup and native CPR rolls retain their existing selectors.
- The participant rail draws its decorative arrow in CSS on the action label.

- NetSpace chat cards use the combat participant rail and roll, result, damage and application layout. The header carries circuit artwork for NET actions and crystal artwork for Black ICE exchanges. Saved NETTools chat metadata selects the decoration across scenes and chat skins. Older marked NET cards use the circuit artwork.
- On Foundry v13, chat cards and dice use `renderChatMessageHTML`. Switching between enabled skins restyles mounted cards in place. Switching Off or back on rebuilds sidebar and popout history with `ChatMessage.renderHTML`, preserving the composer and scroll position.

- The Bottom Dock Bar calls `pvtRenderDockButtons` with the container beside Players when the dock is created. GMs with Scene Tools active can toggle **Show Scene Tools Soundboard** in DockBar Settings. It defaults on per user. Turning it off closes the dock popover and hides its button. Other Soundboard launchers remain available.

- The visual skinning, chat dice and attack flash lighting windows place Save and Apply controls in the bottom-right footer.

- When the Combat Tools Performance Recorder is running on the same client, it times chat rendering, skinning, roll detail formatting and hover display, dice resizing and replacement and batched effect refreshes. Visual Tools can run independently.

- Token effects skip painting when their artwork bounds are outside the renderer viewport, retaining elapsed animation time and resuming when visible; reduced-motion effects refresh on pan. Chat dice observers ignore unrelated content changes, batch dice changes per frame, and count sixes once per dice group. Live Foundry verification pending.

- Local performance fixes: chat presentation batches relevant late card changes per frame, ignores unrelated widgets, and disconnects its card observer while applying its own formatting. Unchanged section markers, installed hover controls and dice layouts are reused. Disabled chat dice restore native images once and disconnect mounted-card observers; re-enabling resumes late-dice handling. Effect controllers share inventory snapshots only within a synchronous refresh batch. Empty pattern-state entries and deleted-actor state are removed while active effects and suppression markers remain intact. The screen-effect observer watches sidebar containers rather than chat descendants, skips unchanged bounds, and retains height-only viewport resizing. Automated browser checks cover all four chat skins, including image resizing; live Foundry verification pending.

- Persistent grenade/rocket visuals no longer rescan templates each animation frame. Template hooks update the affected marker, unchanged projected footprints are reused, and persistent area rendering is limited to 30 frames per second. The eight concurrent attack-effect limit now includes area effects; excess areas retain their native footprints. Active overlays still incur rendering cost until resolved or stopped.

- Damage recipients and critical-injury controls each span the application panel width, preventing adjacent injury controls from squeezing labels and pending-action buttons into vertical columns. Automated browser regression covers 260/300/400px widths; live Foundry verification pending.

- Compact damage cards give the ammunition label a full-width line above the dice, preventing long ammunition names from collapsing into a vertical column. v0.10.4; live Foundry verification pending.

- Area-effect masks reuse translated geometry during canvas panning and rebuild for zoom or footprint changes; area projection reads the viewport once per footprint. Token condition checks share an evaluation-local inventory snapshot. Unrelated combat updates skip token condition scans; clock/turn refreshes target existing or timed effects, and screen-effect clock hydration visits actors with condition sources. Document updates still invalidate effects and expiry remains active. v0.10.3; live Foundry verification pending.

- SceneTools Scanner reveal button uses the active chat theme's GM-action colors, hover/focus styling and GM marker through scoped CSS, including buttons inserted after card rendering. No CombatTools dependency. v0.10.3; live Foundry verification pending.

- Treatment participant sidebar (local/unreleased, 2026-10-28): medical cards show acting character, Treatment and patient in the existing left participant rail instead of a duplicate line below the roll. Saved medical participant UUIDs supply patient portraits through the existing visibility checks; historical cards can use their visible participant line. Roll values, native controls and outcomes remain unchanged. Build/type and focused browser checks passed; live Foundry verification pending.

## Movement performance optimization (0.9.1)

- Token refreshes update overlay visibility and changed dimensions without scanning scene actors or inventories. Attached graphics and the existing render-time alpha mask follow movement and rotation.
- Actor, item, and effect changes invalidate only their actor's tokens, coalesced per animation frame. Token animation reads cached effect kinds and flash timing; hidden tokens skip painting. World-time, combat, user, preview, and global preference changes retain broader invalidation for expiry and visibility.
- Screen-effect handlers batch document bursts and ignore position/render-only token updates, including CombatTools movement bookkeeping. Selected-token visibility transitions still refresh the screen. Held-condition notifications identify only actors whose state changed.
- Lifecycle and workload tests cover movement refresh storms, targeted invalidation, reduced motion, condition expiry, visibility, toggles, and teardown. Local validation does not establish live Foundry FPS or multiplayer behavior.

## 0.5.0 validation

Released scope is recorded in CHANGELOG.md. All 40 local test scripts pass, including the complete chat-card browser suite; module validation and the TypeScript build pass. Earlier dated development notes below retain their historical context. Live Foundry and multiplayer verification remain separate.

## 0.6.0 asset and documentation cleanup (2026-10-11)

Removed the obsolete prerendered fire video/poster, video preview, offline generator and comparison benchmark. Current fire rendering remains procedural through `fire-overlay.ts` / `fire-procedural.ts`, with previews available in the module. Removed the obsolete local 0.1.0 ZIP. Updated README, backlog and effect statuses to match the current source; live verification remains pending. Dated notes labeled unreleased describe their state at that time, not the current release status.

**UI Tweaks** contains per-user sidebar startup, Escape handling, simplified token properties and actor sheet title bar buttons. Title bar buttons default on. Turning them off restores the original menu on open sheets. Sheets with Theatre Inserts controls always keep their menu.

In chat notification mode, users can hide the message field while retaining the dice controls. The field defaults to visible. The newest cards can be limited to a specified count (0 by default for unlimited). Cards last 5 seconds by default, adjustable from 0 to 120 seconds. At 0 they stay until dismissed or displaced by the limit. These preferences leave the full chat log and popouts intact.

Effects groups the independent screen and token toggles with the preview menu.

## Visual skinning: base and colorization

- Combat Tools token HUD flyouts use the canvas theme for the panel and heading. Weapon names and action icons share a transparent resting surface and use the canvas hover fill and glow on interaction.
- The canvas theme also applies to native UI buttons on the Combat Tools combat bar.
- The active Combat Bar movement icon uses the Pneuma Hub accent in docked and floating layouts.
- The Scene Tools Soundboard window uses the Canvas Controls theme for its frame and controls. Its launcher in Playlists follows the Sidebar theme.
- Sidebar themes style directory actions, button links, tabs and chat controls while preserving native and assigned folder backgrounds.
- Playlist track repeat uses the sidebar theme's active fill when on and a muted icon when off.
- The Sidebar dropdown also offers Pneuma Hub, with navy panels, dark teal fields, pale text, teal borders and amber active controls. It can be copied independently of the canvas preset.
- **Pneuma Hub** is a built-in canvas preset with navy panels, pale cyan icons, teal borders, cyan hover glow and amber selected controls. Transparency is 30% idle and 60% on hover. Customize a copy to adjust it.
- Canvas controls include Pneuma Classic (v12), with translucent black buttons, solid black borders, and an orange accent (existing client accent choices are preserved). Create a canvas theme to adjust idle and hover background transparency independently (new themes start at 30% idle and 60% hover) and set an optional hover glow with a live preview.
- Visual Skinning has four native settings rows for the RED palette, windows, canvas controls and sidebar. Each row opens the same two-pane manager at that area. The theme list and Add button sit on the left. Selecting a theme shows its settings on the right. Customize a copy starts a named personal draft from the selected built-in. Players can copy built-ins and create, edit, rename, or delete personal themes. Deleting an applied theme restores Foundry default for that area. Saving a new theme selects it in that row. Save Changes applies the choices. Chat skins remain in Chat Cards.

- Five client-local bases: **Cyberpunk Dark**, **Cyberpunk Light**, **Pneuma Dark**, **Pneuma Light**, **Pneuma Hub**. Cyberpunk Dark and Cyberpunk Light use the installed RED system's palette for windows, canvas controls and the sidebar. Windows and Sidebar can use opposite Cyberpunk modes. Each picker applies its own colors, and the separate Cyberpunk RED mode controls the system default. Pneuma Light mutes surfaces while keeping dark title-bar text and controls white; Pneuma Dark uses neutral greys with distinct alternating rows: stock rows #3c3c3c, tintable rows based on #242424 and lighter #414141 buttons, #999999 borders and #505050 hover fills; Hub is a fixed theme using the chat-card navy, cyan and amber palette; colorization and row tint are disabled. Broad Hub sheet frames use muted #303b40 and selected tabs retain dark fills with gold #f1ce72 text, glow and an inset underline; inactive tab labels use muted blue #548792, and the small diagonal tab underlays use muted blue #548792; thin header/divider/dialog accents retain cyan. Hub skill stat pills use normal-weight text, brown fill #25251c, gold text #f1ce72 and muted gold border #9b874f to balance the blue surfaces. Upper and lower character-sheet section headings, including skill categories, Armor and Ranged, use button-text pale cyan #b5f5f7 on dark #0a1217 backgrounds; header column labels and visibility icons use blue-grey #a1b6c0. Skill names, Aim/Suppress labels, armor location/type labels and secondary icons use chat blue-grey #a1b6c0; adjacent numbers, equipment names, attack/damage controls and amber headings/badges retain emphasis.
- Base skin controls Settings, roll dialogs and actor/item sheet backgrounds, text, inputs and alternating rows. Pneuma bases give text fields, numeric inputs and textareas a subtle 1px inset outline that does not change input or row dimensions. Base selection works with colorization disabled. Existing saved palettes are preserved; legacy clients keep their current native mode until selecting/applying a base.
- Pneuma Hub Windows shows disabled buttons with a darker fill, muted text and borders, and a blocked cursor.
- Pneuma Window Styles highlight selected buttons, including NET Catalog tabs and rows. Light and Dark use an orange underline with a warm neutral fill. Hub uses amber text and underline on a dark navy fill.
- Colorization maintains base-then-accent cascade order when switching bases, with visible button borders, active tabs, section dividers and input focus rings. Native CPR link hover glow and Foundry primary shadows use the exact Primary Color without changing glow size. It independently adjusts accent roles within application windows and Minimal chat. With colorization enabled, Pneuma Light/Dark skill stat-box text matches the diagonal tab-highlight color. Saved colors are adapted for base contrast without rewriting the saved palette. Optional row colorization preserves native row placement (first skill row stock, second tinted), blending 30% Main Accent into the base background; Light uses its neutral background instead of blending with native pink, adjusted for text readability, while untinted rows retain their stock base color; it defaults off. Legacy independent row colors are retained in saved data but do not drive this option. Base surfaces and ordinary text do not change when colorization is toggled. Semantic success/failure colors belong to the base, never the accent palette.
- One **Primary Color** replaces the manual Deep/Middle/Bright/Pale/Chat Names controls. The selected primary color is preserved exactly, including saturation and brightness, on main accents. Only supporting shades, text contrast and row tints are adapted; low-contrast primary choices produce feedback rather than replacement colors. Legacy manual palettes migrate from their main accent (using the saved dark palette for dark mode, otherwise light); built-in and personal presets remain usable.
- Base and its adjacent Colorize checkbox share the top row. Unchecking Colorize previews the base and disables the color options without discarding them; Apply saves and Cancel restores. Redundant saved-theme/disable controls are removed.
- Black ICE sheets use the selected RED palette for their frame, hover glow, button outlines and input focus rings.
- The editor places built-in Pneuma presets vertically on the left, personal presets on the right, and Primary Color beneath both. Colorize Button Outlines and Colorize Hover Glows are independent, default-on options that restore base styling when off; both are disabled for fixed Hub. Colorize Alternating Rows is a single-line control inside Colorization; explanatory paragraphs and successful-contrast messages are omitted.
- Three built-in color presets and three personal color preset slots remain available. Loading colors preserves the selected base. Preview is local; Apply saves both layers, Cancel/close restores the saved skin. Disabling colorization retains the base.
- TypeScript/build and browser fixtures cover all five bases, native light/dark equivalence, independent colorization, accent contrast, unchanged Settings controls when recoloring, row tint, Apply/Cancel, presets and player isolation. Screenshots are local fixtures, not live Foundry proof. Live Foundry validation remains pending.

## 0.2.0 release scope

Chat-card skinning, dice replacement, native audio tools and procedural attack visuals/audio initialize. Code-only gates in src/release-features.ts disable neural intrusion and On Fire playback. Disabled modules are not imported or registered: their settings and hooks are absent even if earlier development settings remain saved. All unfinished source and assets remain available for later development.


## Procedural attack effects runtime

- Attack visuals and sounds wait for Combat Tools' `rollsRevealed` completion flag, written after the awaited native dice display. A Smart Ammo second chance plays once after its own dice display, including when the retry also misses. Later damage receipts and card edits do not replay either attempt. Per-attempt dice timing requires the matching Combat Tools build.

- `weapon-effects.ts` registers independent client visual/audio switches, volume, and intensity. Fresh resolved Combat Tools message updates trigger effects; ready-time history is seeded without playback, and action identities prevent damage/recovery updates from replaying an attack.
- `weapon-effect-events.ts` interprets exchange, revealed area-attack, grapple, grapple-follow-up, and netrunning flags. Shared AoE plays once, after placement and attack reveal. SMG/Rifle automatic modes use representative bursts.
- `weapon-effect-player.ts` supplies the reviewed procedural weapon visuals, physical impacts, Quickhack data arcs, and cached/synthesized sounds. Screen-space overlays follow current token positions through canvas transforms and do not alter token documents or combat state.
- Projectile bodies, halos, trails, and rocket exhaust render at 65% of their previous size.
- Playback requires visible message content and current-scene participants. Player-hidden tokens, private netrunner identity, and hidden weapon categories are protected. At most eight simultaneous local effects are admitted; stopped/disabled/hidden-tab/scene-teardown effects are cleaned up. Audio requires a user gesture and does not replay cues missed before unlock.
- Coverage includes all 21 weapon profiles, known ammo colors, browser rendering/audio cleanup, old history/deduplication, privacy, scene guards, independent sound/visual controls, and reduced motion. Live Foundry multiplayer validation remains pending.

## Close-combat visual upgrade

- Melee uses a shaded weighted baton with grip detail; swords use a curved katana with a compact round guard and highlighted cutting edge. Brawling uses a rounded, shaded bare fist and forearm. Martial arts uses a shaded open-hand strike with separated fingers, thumb and palm creases. Its 864ms wind-up/strike gives the hand more time to read.
- Weapon/limb silhouettes and contact effects are 20% smaller. Four close-combat profiles have a wind-up, accelerated strike and fading recovery. Contact effects use larger directional compression waves or splitting blade cuts. Misses pass clear without contact effects. Reduced motion retains stationary hit cues.
- Runtime and standalone preview use matching strike renderers, checked by a parity assertion. Build, the full weapon-preview/runtime browser fixtures, and focused four-profile hit/miss checks pass. Live Foundry validation remains pending. Combat visuals/audio are enabled in the current module build; clients retain independent visual/audio switches.
- Review image: docs/close-combat-upgrade.png. Open docs/bullet-animation-preview.html?weapon=blade to review the animation and select the other profiles.

## Procedural pistol concept preview

- Quickhack hits use angular brackets, scan flashes, and rectangular fragments. Physical hits use directional bullet chips, splitting blade cuts, blunt compression waves, interlocking grapple arcs, or irregular explosive pressure fronts. Muzzle flashes retain their existing shape. Netrunner Quickhack adds a curved stream of data packets with procedural digital audio and a red rejection cue for failed attempts.

- Expanded manual preview includes SMG, Shotgun, Sniper Rifle, Bow, Crossbow, Grenade Throw, Rocket, Melee, Sword/Blade, Punch, Grapple, and Martial Art Attack. SMG and Rifle expose Autofire and Suppression modes with representative 5-shot bursts and 8-shot area spreads. Melee uses neutral physical effects without ammunition selection. All choices have procedural launch and outcome sounds.

- `docs/bullet-animation-preview.html` provides a standalone manual pistol preview: attacker recoil/muzzle flash, bullet travel, target hit effects, and misses that pass the target to a backstop.
- Basic, Armor Piercing, Incendiary, Expansive, Rubber, and Smart ammunition have proposed colors and procedural impact variants.
- The gun selector offers Pistol and Rifle. Rifle uses a larger muzzle flash, faster and longer narrow tracer, stronger recoil/impact sparks, and a fuller procedural report with a longer tail. Both support all ammo colors and hit/miss outcomes.
- Web Audio synthesizes shot, travel, and hit/miss cues without external sound assets. Volume, mute, stop, slow motion, reduced motion, and hidden-tab cleanup are supported.
- Revised gun reports use cached procedural broadband cracks, low/mid blast layers, pressure transients, and short reflections. Rifle has a longer blast/tail than Pistol; travel and impacts use restrained noise cues rather than prominent pitch sweeps. Generated gun-report buffers are peak-normalized.
- This preview is not connected to Foundry attacks or multiplayer playback. `scripts/pistol-preview.test.mjs` checks each ammo/outcome, audio scheduling and cleanup, and local controls; sound quality requires listening review.

## Chat cards

- Rail action labels use base-form action names: Attack, Grab, Break Grapple, Release, Choke, and Throw.

- Jack In/quickhack participant rails retain the target name from visible message content and use the existing permission-checked target portrait or fallback. Private-message visibility and concealed attacker names remain intact.

- Damage application sections have a visible boundary after the damage roll. Multiple receipts use separated recipient entries, with Undo beside the applied total and Cover Up/injury notes grouped beneath their recipient.

- Default-on client setting **Compact chat cards** applies during initialization to saved history and new visible messages. The master switch requires reload.
- Four client skins: **Pneuma Hub** (`cyberpunk`, default) and **Cyberpunk Minimal** (`technical`), **Ultra Compact** (`compact`), and **Ultra Compact — Pneuma Hub** (`compact-hub`), plus **Visual Tools OFF**. Alt+Shift+C cycles all five. Ultra Compact uses Minimal colors, a 56px rail, 36px actor portrait, hidden target portraits, 36px D10s, 28px D6s, 30px major totals and tighter spacing. Switching between enabled skins changes mutually exclusive classes without rebuilding cards; transitions through OFF recreate mounted cards through native rendering while retaining the composer and drafts. Legacy Header selections display Hub; legacy Native selections display Minimal.
- Shared layout: 76px shaded participant rail beside the full right-column header and opening rolls. The rail reaches the bottom of the opening area, stopping only before a later full-width section. Privacy and timestamp/delete tabs sit above the card.
- Participants appear as portrait, then four stacked text rows: actor name, down arrow, action, and target/object name, followed by the existing 48px target portrait. Only the second arrow between action and target is removed. GM/world settings choose token or actor artwork and an optional fallback. Missing artwork stays blank; names fit down to 11px, then wrap at spaces with a full-name tooltip. Ordinary chat and generic rolls retain their name-only identity.
- Full right-column headers have consistent typography, stepped dividers and weapon masks or action symbols. Compact skill/stat/role headers suppress duplicate labels. Plain chat has no action banner. Native action controls remain usable.
- Ordinary OOC, IC, emote and whispered chat show the speaker portrait, falling back to the author's assigned character and then their user avatar when no speaker actor is saved. The configured token/actor preference and final fallback image still apply. These author fallbacks do not infer identities for system or combat cards. Invisible and blind-message guards remain in place. Focused browser checks cover both skins, real image loading, author/viewer separation and empty/default artwork.
- Actor portraits in the participant rail support hold to ping (native 500ms duration), double-click to open the sheet, and Shift-click to pan. Single-click does nothing. Enter/Space open the sheet; Shift-Enter/Space pan. Author-avatar-only portraits remain decorative. Document resolution occurs on interaction; sheet permissions, ping permissions, token visibility and the current scene are rechecked each time. Dragging, leaving, early release, cancellation and removed cards prevent held pings. The same controls apply to saved defender portraits. Build and focused browser fixtures pass; live Foundry verification remains pending.
- Single D10s retain square proportions. Critical and fumble pairs appear side by side with a 2 px gap. Standard skins balance D6s into centered rows. Compact skins scale damage dice to fit one row. Major totals are fixed 46px wells with 32px text. Secondary results are 32px wells. Single- and double-digit values use the same geometry.
- Attack and defense share the right-hand frame. Hub has normal dark roll backgrounds, cyan totals and cropped green/red outlines. Minimal has tinted outcome rows, edge stripes and neutral panel totals with native text and outcome-colored outlines. Outcomes come only from published semantic classes. No Winner/Loser labels are generated.
- Opposed dividers are 1px: Hub uses the centered 84% of the right frame, Minimal uses its full width. Nested grapple and quickhack roll wrappers have no intervening blank gutters.
- Hit/miss bars, damage, application, attached effects, recovery and AoE target sections use the full card width where published as separate sections. Their native controls, delegated event ancestry and busy/disabled states remain intact.
- Combat Tools owns active-grapple explanations and their updates. Visual Tools places the existing bulleted section below the opening area; it does not parse or generate grapple rules text.
- Minimal reads the active CPR card, text, block, panel and semantic outcome variables. Its rail mixes the card surface with 8% black; headers, silhouettes, privacy tabs, result frames and compact results follow the native palette. Effect-icon buttons use charcoal for icon contrast. Hub retains its fixed dark cyan/amber palette.
- Privacy recipients reveal on hover/focus or click; clicking pins them and Escape closes them. Existing privacy guards are retained; hidden or unavailable content is not reconstructed.
- Supported totals reveal existing saved breakdowns on hover/focus/click, without expanding the card. Visible dice are not repeated; missing/private data is not inferred. Native inline rolls, applied damage, effect resistance and undo controls are supported.
- Saved Foundry inline rolls prepare their tooltip on first interaction and reuse it while the link and saved result stay the same.
- Weapon art uses 21 replaceable 512×256 transparent WebP masks. Visible saved titles or accessible matching item categories choose the asset; concealed generic titles disclose no category.
- The sidebar choice controls the composer. Switching card skins preserves draft text and the native roll-mode selection.
- Result hover breakdowns use right-aligned text and tabular numerals in both themes. Hub GM controls share Roll Damage's dark brown surface, amber text and amber border, including an amber-tinted hover state; Minimal retains native control colors.

## Maintainable presentation structure

- `src/chat-cards.css` owns card geometry and component rules.
- `src/chat-hub.css` and `src/chat-theme.css` contain appearance variables only; neither contains layout declarations or `!important` overrides.
- `arrangeCardSections` in `src/chat-presentation.ts` marks opening rows and transparent flow wrappers without moving native workflow sections. Additional flow children default to full width. The existing observer refreshes annotations on additions and removals.
- `src/pneuma-visualtools.css` contains only screen effects. The manifest and cached-manifest fallback load the separated chat files.
- The layout contract and extension guidance are documented in `docs/chat-skins.md`.

## Neural Intrusion screen effects

Optional player screen distortion uses four localized styles and three strengths, with one or two regions totaling 10–24% of the screen. Bursts last 1.8 seconds, initially after one second and then after 6–10-second pauses. The client setting stops effects immediately; reduced motion and hidden tabs suspend them. Without the active Combat Tools integration API, no glitches run. Jack-In mechanics, statuses, detection and ejection remain in Combat Tools.

## Validation and packaging

Strict TypeScript, Foundry v12 definitions and flat generated `dist/` output. Browser fixtures cover both themes at 260/300/400px; matching geometry; light, dark and custom native palettes; privacy; native/delegated controls; busy states; roll hovers; late sections; nested opposed rolls and grapple section boundaries. Theme ownership is checked through the browser CSS parser. Live Foundry and third-party skin verification remain separate; no v13 compatibility is claimed.


## Built-in chat dice replacement

- Independent client master switch, enabled by default; the default set is Pneuma's existing 31-image artwork. Roll mechanics and values remain native.
- Client selection from a GM-managed world list of named custom folders. Native settings menu supports folder browsing, common-format selection (WebP/PNG/SVG), availability validation, addition and removal. Players can select sets but cannot change the shared list.
- Predictable filenames and a downloadable complete template ZIP. Custom images fall back to bundled images, then native images; disabling restores native paths. Switches apply to existing messages immediately.
- Standard and critical D10 faces/symbols, standard D6 faces and multi-six PREEM damage mapping are preserved. Secondary popup dice use the same selection service; cloned images retain original paths for master-switch restoration.
- Child-list observation covers late-added dice. Native-only chat cards receive the missing d6-60 size rule independently of the skin master switch. All runtime assets remain flat in dist.
- Browser fixtures check asset presence, face mapping, PREEM rules, custom set selection, missing-image fallback, restoration, cloned/late dice and GM menu permissions. Existing chat-card geometry/control tests pass. Live Foundry menu rendering remains a separate check.
- Disable the older standalone Pneuma Chat Dice module when using this integration.

## On Fire screen effect

Procedural heat-field flames and embers run through `fire-overlay.ts` / `fire-procedural.ts`. Mild, Strong and Deadly native burning statuses control intensity. One controlled visible owned token takes precedence over the assigned character. Disabled and suppressed effects are ignored; Combat Tools is not required.

Full Screen Effects controls the screen display; Token Effects independently controls token flames. Status removal, hidden tabs and canvas teardown stop screen rendering. Reduced motion uses a stationary rendering. The in-module Effect Previews menu uses the current renderer. Live Foundry performance and multiplayer verification remain separate from local checks.

## Compact area chat cards

Tighter target rows, area toolbar, rules notes and damage receipts. Reset/exclude controls expand through a keyboard-accessible Target controls disclosure; pending responses and recovery controls remain visible. Receipt labels omit the repeated Damage prefix. Application boundaries, totals, undo and recipient notes remain. Damage dice use available width without a five-die cap. Participant rail dimensions remain unchanged.

Attack and defense opening sections use tighter vertical padding; the Evasion heading uses 12px text. Participant rail and dice dimensions remain unchanged.

Combat Tools owns lower damage/application/effects sections. The adapter supports effect-generated damage rows inside `.pneuma-instant-damage`, preserving roll breakdowns and native controls.

Combined AoE recipient rows retain inline effect results/actions and compact damage receipts without repeating the recipient name. Shared styles keep portrait/name/damage on the first line and individual named, color-bordered effect rows underneath; native roll/undo details remain available.

Combat Tools compact effect rows retain effect glyphs in labeled Apply buttons and plain completion icons. Resistance/application and the far-right GM menu have reserved positions; Visual Tools preserves this structure and the existing participant rail. Effect-selection locks and extinguishing placement remain Combat Tools behavior.

Target effect rows (2026-10-04, unreleased): Combat Tools owns the stacked damage/effect structure and separate GM overrides. Both skins preserve visible effect names, colored left borders, labeled Resist/Apply buttons and completion icons. Attached effects share one recipient heading; the participant rail is unchanged. Browser geometry and source checks do not establish live Foundry verification.
Direct GM actions and icon contrast (2026-10-04, unreleased): target controls no longer gain a submenu; saved disclosure wrappers are flattened while preserving handlers. Minimal uses dark effect images, Hub uses a cyan tint. Glyph, selection and completion images remain the original status assets. Supersedes the earlier disclosure behavior; live Foundry verification pending.
RTD resistance details (2026-10-04, unreleased): compact effect totals expose saved calculation text on hover or keyboard focus, including full-width sibling disclosures supplied by Combat Tools. Visible effect names remain; resistance labels belong in the hover.

Applied-damage details (unreleased, 2026-10-04): applied totals expose saved recipient breakdowns on hover or keyboard focus. Undo remains an actionable control beside its total. Existing DOM ancestry and saved calculation content are preserved.
- Right-aligned resolution actions (2026-10-04, unreleased): Combat Tools now collapses empty GM slots and sizes action groups to their contents; visible GM controls are right-most, and completed effect icons/applied totals reach the right edge. Both skins retain the Combat Tools layout and full-width expansion contract. Automated browser verification; live Foundry verification pending.
- Effect selection icon correction (2026-10-04, unreleased): Combat Tools selection images are transparent glyphs, with tinting applied independently of the normal themed button surface. Minimal uses dark glyphs; Hub retains cyan tint. Nested image wells no longer render as solid rectangles. Automated browser checks; live Foundry verification pending.

Roll details and section rails (2026-10-04, unreleased): all recognized native and compact roll totals support hover/focus details, including AoE effects and totals with empty modifier disclosures. Missing saved breakdowns show the saved total only. Resist and effect-damage result labels move into the hover; effect names and pending action buttons remain visible. Damage, Apply and Effects headings use a thin left rail with rotated text. Focused browser checks cover both skins at 260/300/400px; build and TypeScript checks pass. Live Foundry verification pending.

Effect hover and compact-result refinement (2026-10-04, unreleased): Combat Tools native disclosure markers no longer suppress Visual Tools hover listeners; registration is tracked per DOM element. Native-marked resistance and damage, moved sibling breakdowns, and totals without saved roll HTML are covered by browser checks. Effect totals are 24px tall with smaller type and no visible Resist prefix: resistance uses an outlined rounded shield-style box and shield icon, while damage uses a filled square and droplet icon. Lower section rails have tinted backgrounds and inset borders. Both skins pass at 260/300/400px, including native CSS loaded after Visual Tools and keyboard focus/Escape. Live Foundry verification remains pending.

Hover formatting (2026-10-04, unreleased): roll popovers use a short contextual header and horizontal rule above their breakdown. All nested content, including native receipt text and dice rows, aligns right. Copies remove blank wrapper elements, redundant HTML breaks, and blank calculation lines without changing saved card details; resistance skill labels are not duplicated. Build, TypeScript, and focused browser checks pass, including conflicting native CSS and inline left alignment. Live Foundry verification pending.

Damage section layout (2026-10-05, unreleased): lower rails use 13px type, zero label padding, and explicit section/rail separators. Nested damage sections lose their outer inset so their rail aligns with Apply. The repeated native Damage heading is hidden; ammo appears on the left of the effect-control footer, with Add Effects controls on the right, and Basic is hidden. Cover Up explanations move into the recipient's captured damage breakdown while its saved math and controls remain intact. AoE defenders default to collapsed after a damage total appears and can be reopened; adapter reruns retain that choice, and removing the damage roll restores the visible list. Browser checks cover both skins at 260/300/400px, ammo changes, retained recipient math, and native action visibility. Build and TypeScript pass; live Foundry verification pending.

Effect dice hover restoration (2026-10-04, unreleased): Visual Tools uses preserved native rendered HTML from compact effect disclosures to show actual saved dice faces, including D6 artwork and configured dice styling. Headers, separators and right alignment remain. Integration checks run the actual Combat Tools conversion and verify saved 3/1/3 faces, unchanged total 7, and both skins at 260/300/400px. Live Foundry verification pending.

AoE response-stage collapse (2026-10-04, unreleased): the Defenders disclosure includes the GM area controls and cover/terrain note. Reopening reveals all response-stage controls together. Removing the damage roll restores these controls and text to their original stage outside a disclosure. Native control nodes and handlers are retained. Build, TypeScript, and focused browser checks pass; live Foundry verification pending.

AoE receipt alignment (2026-10-04, unreleased): remove the redundant inner divider above the first applied recipient while retaining the outer section boundary. Reversal status is anchored immediately left of the receipt totals; damage, location and Undo positions remain stable. Recipient-name space accounts for the status. Browser checks verify identical total x positions before and after reversal at 260/300/400px in both skins. Live Foundry verification pending.

Visual Tools OFF skin (2026-10-04, unreleased): Shift-Alt-C cycles Pneuma Hub, Cyberpunk Minimal, and Visual Tools OFF. OFF restores native cards using ChatMessage.getHTML for mounted cards in the sidebar and popouts; ChatLog.render is not used because v12 skips rendering an already mounted log. The composer and drafts remain in place. OFF suppresses Visual Tools dice replacement. Cycling again re-enables Hub without changing the underlying chatCards setting. Enabled-to-enabled changes retain existing card nodes. The shortcut uses priority precedence and consumes both keyboard phases while the master setting is enabled. Queued presses await card restoration. Build, TypeScript and a browser fixture using actual v12 KeyboardManager dispatch cover the full cycle, an overlapping normal-priority selection action, native DOM/dice restoration, re-enable, popouts, mounted-only refresh, preserved native handlers and rapid presses. The keyboard fixture requires local Foundry source through PNEUMA_FOUNDRY_SOURCE (or its temporary cached source). Live client verification pending.

Collapsible damage roll (2026-10-04, unreleased): the damage-roll rail is a keyboard-accessible toggle. Sections start expanded; collapsing hides the saved roll and ammo/effect-control footer behind a compact horizontal Damage label, without hiding application receipts or effects results. Expanding restores the same native DOM and controls. Adapter reruns preserve the selected collapse state. Build, TypeScript and browser checks pass; live Foundry verification pending.

Damage collapse rail refinement (2026-10-04, unreleased): retain the shaded vertical Damage label. A separate transparent arrow button sits at the top of the left rail, using the card ink rather than native button surface colors. Collapsed sections retain the shaded rail and a compact horizontal label. Browser checks verify placement and transparent button treatment in both skins.

Scene compendium previews moved to Scene Tools on the v13 branch.

## Escape handling

- Native sidebar and compendium pop-outs ignore Escape close-all requests. Their native X buttons and explicit/programmatic closes still work; character sheets and other windows retain native Escape behavior. Protection wraps each rendered sidebar/compendium instance once.
- Escape protection now allows the currently focused native sidebar/compendium to close. Background pop-outs remain open. Focus is captured when Escape is pressed so native close-all processing cannot shift focus and close additional protected windows.
- Escape protection listens to native renderSidebarTab and renderCompendium hooks because Foundry base-class hook dispatch may omit renderApplication. Native front-window tracking takes precedence over stale DOM input focus after clicking a title bar. Tests dispatch only native sidebar/compendium hooks and cover title-bar focus.
- Escape now closes only the frontmost current window universally, including skill dialogs, character sheets, native sidebar/compendium pop-outs and framed ApplicationV2 windows. Each Escape snapshots native window registries and frontmost z-index before native close-all runs, so background parents stay open. Native context menu/tour/canvas/menu dismiss sequencing and explicit X/programmatic close operations remain intact. Targeted tests cover dialog-over-sheet, repeated Escape, modern windows and custom base render hooks; live Foundry validation remains pending.
- Escape on an empty canvas no longer opens the native logout/settings menu. Window closing, context-menu dismissal, tour dismissal and native GM deselection continue normally. Targeted tests cover the idle-canvas suppression and those exceptions.
- Default-on client master setting Fix Escape Key controls both focused-window-only closing and idle-canvas menu suppression. Its hint matches the requested wording. Switching it off restores native Escape immediately without reload; tests cover native close-all and idle-canvas passthrough when disabled.
- Privacy/timestamp tabs meet the card top edge; the former 2px metadata offset is removed.

Ultra Compact (2026-10-06, unreleased): third enabled skin, using the Minimal palette with reduced component sizes and hidden target portraits. Build/TypeScript, all-three-skin rail checks at 260/300/400px, and native keyboard skin cycling pass. Full chat regression still stops at the existing button-color assertion (chat-cards.test.mjs:349). Live Foundry verification pending.

Ultra Compact opposed rolls (2026-10-06, unreleased): attack/evasion, grapple and paired QuickHack rolls appear side-by-side with a vertical divider. Each column places dice left and the total right. Hub and Minimal retain stacked opposed rows. Native wrappers and controls remain intact. Browser placement and overflow checks pass for all three skins at 260/300/400px; live Foundry verification pending.

Ultra Compact dice placement (2026-10-06, unreleased): explicitly place D10 dice and total cells, reset native image positioning, and use a reduced 48px diagonal critical-pair grid. Browser checks verify single/pair 36px dice, dice left of totals without overlap and no clipping at 260/300/400px. Live Foundry verification pending.

Ultra Compact opposed alignment (2026-10-06, unreleased): dice remain left of results; critical pairs use a 48px diagonal footprint. Matching attack/defense label bands and 48px dice rows align single and critical dice regardless of the Evasion heading. Browser checks pass at 260/300/400px.

Ultra Compact controls (2026-10-06, unreleased): reduce standard buttons to 24px with 11px type and 2px/4px padding; Roll Damage uses a 26px minimum height. Major result squares are 30px with 22px type, receipt wells 24px, effect totals 28x22px. Other skins retain their dimensions.

Ultra Compact header separator (2026-10-06, unreleased): replace the angled divider with a straight 1px line using the current card border color and remove the grey header dots, hatch marks and bars. Other skins retain their header decoration.

Ultra Compact Damage/Apply spacing (2026-10-06, unreleased): reduce section gutters to 2px vertical, damage block/footer spacing to 1px, remove nested application-control padding, and tighten recipient/receipt gaps. Section rails, application boundaries and controls remain intact.

Ultra Compact multi-target density (2026-10-06, unreleased): zero damage-to-ammo footer margin, 2px damage-dice row gaps, 24px recipient/effect rows, 20px recipient portraits, 1px effect gaps/padding, and 2px recipient separators. Native receipt disclosure and application ancestry remain intact.

Ultra Compact damage row (2026-10-06, unreleased): ammo appears on its own line below the dice; balanced damage dice and result align right. Damage stays expanded with no collapse control. Switching to another skin restores ammo to its footer and recreates the collapse control. Existing ammo/control nodes retain identity.

Ultra Compact damage spacing correction (2026-10-06, unreleased): add 2px horizontal space to balanced damage dice tracks, use a 90px dice group, allow native damage grid rows to size to content, and hide footers containing only empty effect slots.

Ultra Compact damage dice refinement (2026-10-06, unreleased): damage dice increase to 32px with 2px horizontal separation; the right-aligned group is 102px wide. Damage sections have a 50px minimum height so the vertical label fits.

Ultra Compact damage rows (2026-10-06, unreleased): up to five damage dice stay on one line; larger pools use balanced rows with at most five dice per row. The right-aligned group grows with the dice count, reducing face size only when available card width requires it.

Ultra Compact roll-grid coverage (2026-10-07, unreleased): apply the explicit dice-left/total-right grid to every native D10, D6 and generic roll, including medical, skill, role and ordinary cards. Previously only opposed workflow wrappers received the grid definition although dice/total cells were assigned universally, allowing mismatched native grid areas to overlap. Damage/ammo three-column rules retain precedence.

Ultra Compact — Pneuma Hub (2026-10-07, unreleased): additional skin selection using Hub colors with the existing Ultra Compact layout, plain border-colored separator, hidden target portraits and always-expanded damage. Existing Ultra Compact retains native colors.

Release 0.4.0 (2026-10-07): includes current chat, themes, audio, scene previews, Escape handling and procedural combat effects. Neural Intrusion/On Fire gates remain false; their runtime files/media are omitted from the release ZIP. Build and focused feature/browser checks pass. Broad chat regression reaches the legacy popup-frame assertion and stops at chat-cards.test.mjs:443; full-suite success and live multiplayer verification are not claimed.

Settings organization (2026-10-07, unreleased): native settings grouped by feature with master switches first and inactive dependent rows greyed/inert without dropping submitted values. New scene-preview and audio/soundboard client switches require reload; a custom-color switch mirrors existing theme enable state while preserving palettes. Fallback chat portrait has an image file browser. Visual and sound switches remain independent.

Theme editor preset layout (2026-10-07, unreleased): Pneuma presets occupy the left column; always-visible player preset slots occupy a bordered fieldset on the right. Saved appearance and palette editing controls have distinct labels and a brief explanation. Preview, Apply/Cancel and preset behavior remain intact.

Preset colors (2026-10-07, unreleased): rename Pneuma Violet to Pneuma Purple with RGB 85/71/92 (#55475c); Pneuma Cyan uses RGB 100/69/182 (#6445b6). Light/dark shades derive from those seed colors.

Theme mode simplification (2026-10-07, unreleased): Override System checkbox replaces saved-appearance and separate palette-edit controls. Unchecked follows system mode; checked reveals one Light/Dark selector which controls preview, editing and saved mode. Both saved palettes remain intact.

Custom Color Theme editor (2026-10-07, unreleased): top Override Cyberpunk Theme control, horizontal built-in presets, boxed custom editor with three player slots and saved Main Accent swatches. Always show one Main Accent picker; Manually Select Colors reveals the other seven. Selecting player presets refreshes the preview and displayed accent; simple accent edits generate both palettes.

Settings group boxes (2026-10-07, unreleased): native settings groups use bordered fieldsets with inset legends instead of heading/divider lines. Master-first ordering, inactive dependent rows and native form submission remain intact.

Pneuma Cyan correction (2026-10-07, unreleased): preset seed is RGB 100/169/182 (#64a9b6).

**Attack Visuals** pairs each switch with a settings button. **Attack Effect** controls local animation and sound. **Configure effects** opens visual intensity, Play attack sounds and volume. **Attack Lighting** and **Configure lighting** manage world lighting for the GM. Existing user and world values are retained.

The Attack Effect window places sliders below their labels, keeps the sound checkbox beside its label and gives each hint a full line.

Attack Lighting shows Gunfire and Shotgun above Grenade and Rocket in a two-column grid. Narrow windows use one column. Each intensity slider sits below its label. Hover over Match target area for the radius calculation.

Changing attack sound leaves active animations running. Visual intensity adjusts their opacity in place. Disabling animations restores the native area markers. Enabling animations restores eligible pending area effects.

Skin names/order (2026-10-07, unreleased): Pneuma Hub, Pneuma Hub - Compact, Cyberpunk Minimal, Cyberpunk Minimal - Compact. OFF is hidden from the settings dropdown but retained in the hotkey cycle and as a valid saved value.

Damage dice overlap correction (2026-10-07, unreleased): compact dice group grows for up to five faces; actual image dimensions follow the balanced track size instead of a fixed 32px override. Dice retain 2px separation and reduce size when card width requires it.

Compact damage rows (2026-10-07, unreleased): allow six separated damage dice per row; larger pools wrap into balanced rows.

Compact damage face-size restoration (2026-10-07, unreleased): expand the dice group for up to six 32px faces rather than squeezing them into the fixed 102px group. Reserve result space and shrink only at genuinely constrained widths.

Compact critical-injury dice (2026-10-07, unreleased): all compact D6 groups receive a face-count-based width, including native critical-injury cards outside the Damage section. Prevent intrinsic grid feedback shrinking two dice to tiny faces; retain 32px faces where space permits.

Compact D6 total alignment (2026-10-07, unreleased): protect native roll grid columns/cells and fill the available frame so critical-injury results align to the right edge, separated from dice. The ammo caption spans the roll width.

Critical-injury native grid mapping (2026-10-07, unreleased): map rollcard-critinjury-data to the compact details row. Its native d6-data area previously created an implicit column, causing overlap and incorrect total alignment. Regression includes the actual extra injury-description row.

Poison and Blue Glass screen effects (2026-10-08, unreleased): Poison listens to Combat Tools poison exposure events and displays green edge haze/wisps until the affected actor's next turn or combat end. Outside combat it expires after six seconds of game time. Blue Glass follows an enabled, unsuppressed Active Effect named Blue Glass (or blue-glass status), checks native duration expiry, and shows irregular psychedelic swirl bursts every 10-24 seconds. Both follow the single controlled owned visible token, otherwise the assigned character; independent client toggles, click-through overlays, hidden-page cleanup and reduced-motion stationary rendering. Build and lifecycle regression passed; browser launch failed in the sandbox, so visual/live Foundry verification remains pending.

Humanity screen effects (2026-10-08, unreleased): current system.derivedStats.humanity.value automatically selects Dissociative (20–29, pale haze/drifting rings), Psychopathy (10–19, cold edges/red pulses), or Cyberpsycho (below 10, crimson pulses/fractured peripheral shapes). At 30+ or absent/invalid Humanity the overlay clears. Follows a single controlled owned visible token, otherwise assigned character; independent client preference, click-through transparent center, reduced-motion stationary rendering and visibility/canvas cleanup. Build and threshold/lifecycle regression passed; live Foundry visual verification pending.

Separate Token Effects feature (2026-10-08, unreleased): independent client Enable Token Effects setting adds click-through PIXI overlays attached to visible map tokens. Shares Poison exposure state and next-turn/combat-end expiry with screen effects, Blue Glass Active Effect detection/expiry, Humanity stage thresholds, and native On Fire status detection (mild/strong/deadly). Green poison wisps, intermittent multicolor Blue Glass spirals, escalating Humanity borders and bottom-edge flame shapes. All applicable effects can coexist. Token parenting follows movement/zoom; one shared animation ticker, stationary reduced-motion rendering, and cleanup on disable, invisibility, token removal and canvas teardown. Build and token/substance/Humanity regressions passed; live Foundry visual verification pending.

Settings/startup correction (2026-10-08, unreleased): register new effects synchronously after existing chat/cards/dice/theme setup, before the first asynchronous import. Isolate each new effect registration failure. Exactly one Full Screen Effects preference replaces individual Poison/Blue Glass/Humanity/On Fire/neural-intrusion switches; Token Effects remains independent. Shared screen-change hook immediately resynchronizes enabled screen renderers. Existing chat/theme setting keys and stored values are unchanged. Build, synchronous-init/failure-isolation, substance/Humanity and token tests passed; live Foundry verification pending.

Existing Poison detection correction (2026-10-08, unreleased): hydrate Poison overlay state from enabled native Poison/Poisoned Active Effects/statuses and Combat Tools' current hasMonitorExposure query when a token is selected or canvas/state changes. Screen and token rendering still share one exposure map. Suppress reactivation from lingering native/monitor markers after next-turn/combat-end expiry; a fresh exposure or newly activated status rearms it. Native status hydration works independently; reading a preexisting transient Biomonitor event needs the updated Combat Tools build. Build and existing-status/monitor/next-turn regression passed; live Foundry confirmation pending.

Native Blue Glass activation correction (2026-10-08, unreleased): recognize localized Blue Glass Primary/Primary Effect names and legacy Blue Glass status ID, scan enabled native drug Item effects directly as well as actor applicable effects, and resync screen/token rendering on item changes. Inventory with disabled effects, addiction alone, and suppressed primary effects do not start the overlay. Build, native-item activation/disable/addiction tests, token regression and synchronous-startup tests passed; live Foundry verification pending.

Poison fog visual revision (2026-10-08, unreleased): replace token poison border/orbiting circles with six overlapping soft cloud sprites from one shared procedural cloud texture, masked to token bounds. Cloud patches swell/fade locally with independent phases; no orbital motion. Full screen Poison uses ten denser multilobed green fog patches along edges and across selected interior areas, with staggered phases/durations and independent opacity peaks. Reduced motion uses stationary fog. Trigger, expiry and master preferences unchanged. Build, fog animation/resource tests, token/substance lifecycle and startup regressions passed; live Foundry visual review pending.

Token artwork alpha mask (2026-10-08, unreleased): every token effect shares one GPU filter per affected token, borrowing its current native artwork texture. The filter uses alpha only, preserving effects over dark/black artwork and respecting transparent holes and soft edges. Render-time alignment follows the native mesh across rotation, scale, mirroring, anchor, movement and canvas pan/zoom; texture replacements update the same mask. Missing/unloaded textures suppress the overlay. Cleanup destroys only owned filter/sprite objects, retaining native/shared textures. Fog bounds redraw only after token dimensions change. Production build, lifecycle regressions and real Pixi/WebGL pixel comparisons passed; live Foundry verification remains pending.

Poison screen edge-only correction (2026-10-08, unreleased): relocate all fog patches to the screen perimeter and mask the overlay's central ellipse fully transparent, with a soft transition to edge fog. Independent dense pulses remain; token fog unchanged. Build passed.

Refresh-safe Poison rendering (2026-10-08, unreleased): read Combat Tools hasReportedExposure before transient Biomonitor/native fallback. Saved exposure state lives on Combat flags, with next-affected-turn/combat-end expiry; an expired record overrides a stale monitor lamp. Screen and token rendering continue to share one local map hydrated from the combat API. Both updated module builds are required to restore new exposure reports after refresh; earlier unsaved events cannot be recovered. Build and saved-state/stale-monitor regressions passed; live Foundry pending.

Humanity token privacy correction (2026-10-08, unreleased): remove Dissociative, Psychopathy and Cyberpsycho detection/rendering from Token Effects and remove their token roadmap rows. Humanity visuals remain full-screen only. Token overlays now show Poison, Blue Glass and On Fire; token settings description reflects this scope. Preserve existing effects-list edits. Build and token privacy/Humanity screen regression passed.

Smash emoji effects (2026-10-08, unreleased): screen smiley emojis rise bottom-to-top only within clipped left/right side strips, with staggered lifetimes and independent wobble. Token smileys rise/wobble across the artwork under the existing shared image-alpha transparency filter, with no additional rectangular border. Both detect enabled native Smash primary effects/statuses, respect expiry/disable/removal, ignore addiction alone, and use existing Full Screen Effects/Token Effects switches. Reduced motion displays stationary smileys. Update Smash roadmap rows without restoring removed entries. Build, native activation, masked-token lifecycle, side confinement, upward-motion, reduced-motion and startup tests passed; live Foundry visual confirmation pending.

Electrical Shock, EMP and token Neural Intrusion (2026-10-08, unreleased): Electrical Shock renderer draws brief blue-white SVG arcs anywhere on screen and masked token lightning. EMP renderer uses subdued electromagnetic wave arcs/ripples distinct from cyan/magenta Neural Intrusion glitch bands. Electrical/EMP gameplay triggers are explicitly deferred; prepared module API activateElectricalEffect(actor, 'electrical' or 'emp') drives both renderers with next-affected-turn/combat-end expiry, six game seconds outside combat. No named-effect auto-trigger added. Neither deferred renderer persists across refresh. Token Neural Intrusion reads Combat Tools hasNeuralIntrusion(actor), based on detected/alerted incoming connections, without requiring token selection and clears when that connection ends. All token effects use shared artwork-alpha mask; no new settings. Build and prepared API/next-turn, token/connection cleanup, Humanity, substance and startup regressions passed; live rendering pending.

EMP gameplay integration (2026-10-08, unreleased): both EMP visuals now read Combat Tools hasActorEMP(actor), which reports actual applied item disable records and checks their native duration/combat lifetime. Read at startup/refresh and item/effect/combat/world-time updates. Pending/resisted requests and unrelated Short Circuit/Cyberware Malfunction disablements do not activate EMP. The actual state persists after refresh and does not expire merely because the target takes a turn. Both updated module builds required. Electrical Shock remains deferred. Build and applied-state/refresh/expiry/source-isolation, renderer integration and token/startup regression passed; live Foundry pending.

Flashbang / Dazzled visuals (2026-10-08, unreleased): successful Combat Tools flashbang application records a combat-scoped visual marker, separate from ordinary Damaged Eye/Tear Gas effects, with the existing 60-second native combat duration. Full screen displays an initial bright white flash fading over 1.1 seconds into static white perimeter haze with a clear center. Tokens use a white flash and soft gradient haze under the shared artwork-alpha mask. Haze restores after refresh; old flashes are not replayed. Reduced motion suppresses the initial flash. Existing two master settings apply. Build, source-isolation/refresh/native-expiry, fresh-hit/no-repeat/reduced-motion, token and startup tests passed; live Foundry pending. Noncombat flashbang state recording is not yet connected.

Remaining roadmap effects (2026-10-08, unreleased): add screen/token Radiation Exposure, Gas/Tear Gas, Black Lace, Boost and Synthcoke. Full-screen haze/patterns stay peripheral. Token layers share the existing artwork-alpha mask and release child resources when inactive. Native drugs read primary effects directly, including Synthcoke Addicted Primary; addiction alone remains excluded. Tear Gas uses a separate Combat Tools duration query, distinct from Flashbang. Other transient renderers read matching enabled named effects or activatePatternEffect(actor, kind); no new game mechanics or native statuses are created. Single-round effects clear at next affected turn/combat end, six game seconds outside combat; named gas follows its active effect. Electrical Shock gameplay integration stays explicitly deferred. Enable existing full-screen Fire and Neural Intrusion code gates and register them synchronously. Noncombat Flashbang/Tear Gas live events now render for their one-minute game-time duration; those events are session-local, while combat records survive refresh. Roadmap statuses updated without restoring removed entries. Build and all focused visual lifecycle/startup/privacy/source-isolation tests passed; live visual critique pending. Both module builds required.

Visual effect preview control (2026-10-08, unreleased): add Settings > Visual Tools > Effect Previews > Preview effects with effect dropdown, screen/token/both mode, duration, Preview, Play All and Stop. Dialog remains open during playback; Close, visibility loss, canvas teardown and page exit stop local preview. Expose module.api.effectsPreview.open/show/stop/tour for macros. Screen previews use renderer factories; token preview overrides the chosen token's local renderer key and uses the existing artwork-alpha filter. No actor, item, combat, native-status, Humanity or saved-setting writes. Preview ignores display toggles for its own local layers and restores actual token rendering on stop. Humanity stages stay screen-only even in token/both mode. Build and preview-mode/tour/timeout/privacy plus startup/token lifecycle tests passed; live Foundry UI verification pending.

Procedural On Fire restoration (2026-10-09, unreleased): replace token polygon flame shapes with a fixed pool of soft procedurally generated flame sprites and ember particles. Fresh emission paths vary per lifetime; particles rise, sway, shrink and fade. Mild/Strong/Deadly use 24/48/72 visible particles with increasing flame reach. Token artwork-alpha mask remains shared with all other effects. Restore full-screen fire-overlay to the existing procedural advected heat-field implementation; live effects and previews use it, with no video playback. Reduced motion uses stationary fire. Build and fire status/token/preview/startup plus procedural particle strength/motion/pool/texture-cleanup regressions passed. Live Foundry visual review pending.

Blue Glass intensity/tie-dye revision (2026-10-09, unreleased): replace token wire spirals and rectangular outline with three overlapping soft procedural multicolor spiral-cloud sprites. Broad smoothly blended bands, feathered edges, counter-rotation and local swelling give tie-dye cloud coverage under the existing artwork-alpha mask. Token coverage stays strong rather than disappearing for long gaps. Full-screen blooms use the same cloud texture, larger regions, three overlapping blooms per burst, peak opacity .95 and shorter 6.5–10 second burst intervals. Reduced motion keeps stationary clouds. Native trigger/expiry and preview controls unchanged. Build and cloud coverage/color blending/motion/resource, native drug, masked-token and preview tests passed; live visual critique pending.

Blue Glass intensity adjustment (2026-10-09, unreleased): substantially reduce token cloud opacity (main .86 to .38, secondary .42 to .15), footprint and rotation speed while retaining soft tie-dye spirals and transparency masking. Screen uses two blooms instead of three, peak opacity .6 instead of .95, smaller footprint, lower saturation and 9–13 second intervals. Build and cloud/token/preview checks passed.

Blue Glass spiral seam correction (2026-10-09, unreleased): make a complete angular turn span the full color palette, removing the discontinuity at atan2's wrap that appeared as a rotating radial line. Soft spiral pattern, subdued intensity and token transparency masking remain. Build and angular-seam continuity regression passed.

Synthcoke full-screen intensity (2026-10-09, unreleased): increase peripheral streak count from 8 to 14, broaden and thicken cyan-white streaks, add glow, raise animated peak opacity to .9 and shorten pulse cycles. Center masking and reduced-motion behavior remain. Token effect unchanged. Build and remaining-effects lifecycle regression passed.

Sidebar-aware screen effects (2026-10-09, unreleased): shared screen-effect-area host measures expanded native sidebar bounds, tracks collapse/resize/replacement with filtered observers, and smoothly adjusts effect width. Fog/haze/cloud/fire/glitch layers extend up to 110px beneath the sidebar with a transparent fade; distinct particles/arcs/geometric effects use the unobstructed play area. Horizontal effect sizes and motion use container-relative units. Initial flashbang pulse remains viewport-wide; lingering haze follows the play area. Smash side rails doubled to 160–220px, remove inner clipping, center emoji paths with 36px clearance for rotation/wobble. Shared helper releases observers/listeners with the last overlay and ignores its own mutations to avoid refresh loops. Token rendering unchanged. Build plus expanded/collapsed/resized bounds, fade, observer cleanup, emoji clearance, screen flash, preview, startup and token regressions passed; live transparent-sidebar visual review pending.

Smash bubbles and confetti (2026-10-09, unreleased): retain existing smileys, add four softly highlighted iridescent bubbles to each screen side band and four rising bubble accents on tokens. Screen lower-corner confetti bursts first appear after six seconds, then at 14–21 second intervals; token confetti has brief 2.8-second bursts separated by quiet periods. All token accents remain under the shared artwork-alpha mask. Wide screen bands and whole-emoji clearance preserved. Stop/teardown cancels the confetti timer and removes burst nodes; reduced motion keeps stationary smileys/bubbles and suppresses confetti. Native Smash activation/expiry unchanged. Build and smiley/bubble counts, occasional bursts, timer cleanup, token and preview tests passed; live visual review pending.

Smash confetti direction/token density (2026-10-09, unreleased): screen confetti now starts above the screen and falls through its full height over 6.5–9 seconds, remaining occasional and inside sidebar-aware side bands. Token Smash is smileys only: remove bubbles/confetti, halve face count to three, reduce size from .23 to .18 of token width, lower peak opacity to .65, and slow ascent/wobble. Artwork-alpha mask and native expiry unchanged. Build and full-height confetti/token smileys-only lifecycle checks passed.

Smash confetti quantity (2026-10-09, unreleased): triple each screen burst from 12 to 36 pieces per side (72 total). Top-to-bottom motion, occasional timing and token smileys-only behavior unchanged. Build and Smash regression passed.

Combat sound enhancement (2026-10-09, unreleased): all 15 attack animation profiles retain launch/swing and outcome audio. Firearms now use distinct cached report envelopes with stronger low-frequency bodies, layered reflections and subtle pitch variation. Explosions add longer bass/rumble tails and debris; melee adds timed swings, heavier contacts and blade resonance; quickhacks add a descending electronic launch layer. Rubber, expansive and smart ammunition have extra impact cues. No downloaded audio assets. docs/combat-sound-preview.html previews the built runtime locally; regenerate after building with node scripts/combat-sound-preview.mjs. Offline browser audio rendering verifies every hit/miss profile, ammo, burst modes, tails, mute, cancellation and source cleanup; combat integration fixtures pass. Sound quality listening review and live Foundry/multiplayer verification remain pending.

Smash confetti spread (2026-10-09, unreleased): each side burst fans out from its top center during the first tenth of the animation, covering roughly 90% of the smiley rail before drifting downward through the full height. Existing burst count, cadence, reduced-motion behavior and cleanup are preserved. Build and Smash motion/coverage/cleanup checks passed; live Foundry visual review pending.

Unsupported effect removal (2026-10-09, unreleased): removed Sonic Concussion, Stunned/Disoriented, Nausea and Fear/Panic from the roadmap, screen/token renderers, named-effect detection, pattern API accepted kinds and preview choices. Remaining Radiation, Gas/Tear Gas and drug effects are retained. Planned drug entries are restricted to the Combat Tools status catalog: Berserker, Prime Time, Sixgun and Timewarp. Visual/trigger/expiry details remain undefined. Build and remaining-effects, preview, token, substance and startup regressions passed, including rejection of the removed names/API kinds. Live Foundry verification remains pending.

Four status-list drug effects (2026-10-09, unreleased): Berserker uses dark green aggressive lines with red halos; Prime Time uses controlled violet geometry; Sixgun uses six cyan/amber data packets and circuit paths; Timewarp uses drifting cyan-violet contours and trailing echoes. Screen effects follow sidebar-aware bounds with a clear center; tokens use the existing artwork-alpha mask. Read existing active drug effects/status IDs, respecting disablement, suppression, expiry and removal; addiction alone does not activate them. Added all four to the local Effect Previews menu and docs/drug-effects-preview.html. Build, status lifecycle, preview, masking, reduced-motion, cleanup and existing regression checks passed. Live Foundry/native drug-use verification pending; Choking remains planned.

Prime Time mosaic replacement (2026-10-10, unreleased): replaces the violet reticle geometry with the approved blue-gray mosaic on screen and token. Tiles average about 30% smaller in linear size than the first mosaic preview, mixing triangles, irregular quadrilaterals, pentagons and hexagons. Individually staggered cyan highlights brighten over 0.3 seconds and fade back over 4.5 seconds. Screen side bands retain a transparent center and sidebar-aware bounds; tokens retain the shared artwork-alpha mask. Reduced motion keeps all tiles static. Local preview pages now use the built module implementation. Build, geometry/coverage/size, highlight scheduling, status/preview/token lifecycle, reduced-motion and browser rendering checks passed. Live Foundry verification remains pending.

Prime Time shield lattice (2026-10-10, unreleased): replaces the filled mosaic with uniform, perfectly aligned rows of downward-pointing triangle outlines. Quadratic curves round all three corners. Screen and masked token motifs remain unfilled blue-gray outlines with occasional bright cyan highlights and a 4.5-second fade. Build and browser alignment, outline/curve, status lifecycle, reduced-motion and cleanup checks passed. Live Foundry verification pending.

Prime Time continuous mesh (2026-10-10, unreleased): triangle outlines now share edges in a continuous fabric, alternating right/left vertically and between columns. Rounded corners, cyan highlight/fade, clear center and token artwork masking remain. Build and shared-edge/orientation, rendering, reduced-motion and cleanup checks passed; live Foundry verification pending.

Prime Time mesh refinement (2026-10-10, unreleased): added narrow gaps and more pronounced rounded corners to screen and token triangles. Full-screen highlights now stagger every 1.2 seconds, maintaining four cyan highlights per side at different fade stages. Build and drug-effect rendering, highlight-count, reduced-motion and cleanup checks passed; live Foundry verification pending.

Prime Time surface shading (2026-10-10, unreleased): softened triangle edges and added translucent blue-gray shading, with small muted amber diamonds at mesh junctions on screen and masked tokens. Four cyan highlights per screen side remain. Build, browser rendering, reduced-motion and cleanup checks passed; live Foundry verification pending.

Combat map preview (2026-10-10, unreleased): restored the grid, cover and attacker/target tokens. Both docs/bullet-animation-preview.html and docs/combat-sound-preview.html are now generated from one template and the exact compiled weapon-effect-player runtime during every module build. Weapon and ammo choices come from the runtime catalogs; melee placement, hit/miss, automatic modes, volume and play-all/stop controls use the shared renderer. Reload an open preview after building.
Validation: module build, exact preview/runtime parity, all 15 attack hit/miss paths, responsive map positioning, mode controls, reduced motion, play-all cancellation, offline audio output, mute and audio cleanup checks passed.

Projectile appearance (2026-10-10, unreleased): gun and launcher muzzle flashes now use warm combustion colors independent of ammo type. Bullets have copper bodies, shotgun rounds show separate metallic pellets, arrows have shafts/heads/fletching, rockets have shaded bodies/fins and warm exhaust, and grenades have shaded bodies and levers. All projectile silhouettes carry the ammo-type outline color. Arrow rotation follows the arc; smart projectiles follow their curved path. Shared runtime changes reach both combat previews during builds.

Projectile visibility (2026-10-10, unreleased): increased ammo outline width to 2.25px (1.8px for pellets), added a soft ammo-colored glow, and added short fading trails sampled from each projectile's flight path. Trails follow arcs, pellet spread and smart-ammo curves. Build and projectile rendering checks passed. Both combat previews regenerated.

Grenade AoE bursts (2026-10-10, unreleased): grenade/rocket area impacts use Combat Tools' actual wall-clipped affected cells through its read-only getAreaEffectCells API. Incendiary, smoke, poison, biotoxin, EMP, flashbang, sleep and teargas keep their saved ammo identity and render a matching area burst. A union mask fades inward at outer edges and excluded cells, with no hard per-square cutoff. No gameplay state or persistent statuses are written. Local map preview includes the nine supported grenade profiles and a five-by-five demonstration footprint. Build, excluded-cell/feather/seam pixel checks, grenade playback and shared attack regressions passed. Requires both updated local module builds; live Foundry verification pending.

Projectile outer glow (2026-10-10, unreleased): reduced halo opacity to 25% and blur to 4px; subtracts the projectile silhouette from the glow before compositing the clean shaded body and ammo outline. Cached sprites keep repeated shots inexpensive. Build and pixel checks for unchanged opaque interiors, exterior glow and all ammo colors passed. Combat previews regenerated.

Attack pacing (2026-10-10, unreleased): increased the shared attack timeline duration by 15% for slightly slower playback. Launch, burst and impact audio scheduling uses the same timeline scale.

Foundry AoE playback repair (2026-10-10, unreleased): hides the area's template and grid highlights before flight, keeps them hidden during playback, and restores their prior visibility on completion/cancellation. Falls back to the native template's affected cells when the Combat Tools footprint API is absent or empty; an unavailable footprint no longer suppresses every impact visual. Build and browser fixtures verified immediate hiding, a visible incendiary landing burst without the new API, and cleanup restoration. Live Foundry verification pending.

Persistent AoE marker hiding (2026-10-10, unreleased): attack-area markers stay hidden after playback or cancellation. Combat Tools persists the hidden flag through its existing GM show/hide workflow; explicit Show attack area restores them. Requires updated Combat Tools and Visual Tools builds.

Combat-owned AoE lifecycle (2026-10-10, unreleased): supersedes permanent marker hiding. Measurement markers hide locally at animation start; impact creates a continuing subdued area effect. The effect follows Combat Tools resolutionComplete/areaHidden state and fades on completion. Visual Tools never persists marker visibility or resolution. Disabling visuals, leaving the scene or cancelling restores the normal unresolved marker; returning reconstructs unresolved areas without replaying flight/audio. The map preview includes Finish resolution to demonstrate the same lifecycle.
Validation: both module builds, 56 Combat Tools AoE checks, immediate marker hiding, visible landing effects, persistence beyond the initial burst, template refresh suppression, scene recovery without replay, resolution-driven fade, and cancellation fallback passed locally. Live Foundry verification remains pending.

Organic AoE perimeter (2026-10-10, unreleased): the union mask now retreats irregularly into outer affected cells, leaving those cells partially filled with a soft inward fade. Interior cells stay connected and unaffected squares remain clear. The contour is stable across animation frames. Existing start-of-animation marker hiding and resolution-driven effect lifetime remain. Build and AoE rendering/preview checks passed.

Prime Time screen refinement (2026-10-10, unreleased): triangle geometry uses fixed pixel dimensions, adding rows as screen height changes instead of stretching the mesh. Side bands are limited to 20% of the play area and 240px, with an earlier inward fade and lower base opacity. Token artwork is unchanged. Both drug previews regenerated; build and browser checks passed, including identical triangle dimensions across viewport sizes, cyan highlight cadence, reduced motion and cleanup.

Orphaned AoE cleanup (2026-10-10, unreleased): deleting an area's main measurement template immediately cancels its cached visual. Recovery requires a surviving visible main template, so historical unresolved chat cards cannot recreate deleted areas through the footprint API. Encounter-bound areas also stop when their original combat ends, is deleted, changes scenes, or has a different encounter epoch. Noncombat areas remain supported. Module build and browser lifecycle regressions passed, including normal completion, template deletion, stale history, ended/reset/deleted encounters and noncombat recovery. The specific source of the reported live artifact was not confirmed; deployment and live verification remain pending.

Boost frost screen (2026-10-10, unreleased): replaced the floating geometric screen motif with full-height peripheral frost banks. Branching ice needles grow and fade independently over translucent facets and drifting mist, fading inward to leave the center clear. Crystal dimensions remain fixed on resize; reduced motion uses static frost. Token rendering is unchanged. Drug preview now includes Boost. Build, browser resize/reduced-motion/cleanup checks, and effect activation tests passed locally; live Foundry verification remains pending.

Boost yellow jets (2026-10-10, unreleased): supersedes the frost screen. Three layers of stylized yellow exhaust stream downward in seamless loops along both full-height edges. Continuous bands and tapered flame shapes maintain uniform coverage, with an inward fade and fixed pixel proportions on resize. Reduced motion shows stationary flames. Module and preview rebuilt; browser checks for downward travel, resize, reduced motion and cleanup passed. Live Foundry verification pending.

Boost jet tuning (2026-10-10, unreleased): downward flow speed reduced 20% and flame/streak alpha reduced 20%. Module and shared drug previews rebuilt.

Boost token jets (2026-10-10, unreleased): replaced the blue token diamonds with the screen effect's yellow layered flame silhouettes, flowing downward along both token edges at the same cadence and opacity. Uses the existing artwork mask and supports stationary reduced motion. Module and previews rebuilt; browser tests verified animation, stationary reduced motion, transparent-artwork clipping and cleanup.

Black Lace openwork (2026-10-10, unreleased): replaced red screen clouds and token fog with curved dark lattice threads, floral loops and knotted junctions. Gaps remain transparent; screen bands fade inward and drift subtly. Matching token lace is artwork-masked and softer toward its center. Reduced motion is static. Build and browser pixel checks passed for darkening without brightening, clear gaps, token clipping, animation, reduced motion and cleanup. Drug preview includes Black Lace; live Foundry verification pending.

Black Lace density tuning (2026-10-10, unreleased): broad dark strands now cover the majority of the outer screen band, preserving open holes and thinning toward the center. Token weave also thickens toward its sides. Build and browser checks passed, including measured outer dark coverage above 50%, retained holes, lower inward density and token masking.

Black Lace opaque weave (2026-10-10, unreleased): broad lace cores are pure opaque black with layered feathering into transparent holes, retaining the overall inward edge fade. Removed screen opacity pulsing so core opacity persists during movement. Token weave uses matching black cores and feathered edges. Build and browser pixel checks passed for opaque black, intermediate alpha, clear holes, clipping and reduced motion.

Black Lace simplified glow (2026-10-10, unreleased): replaced the overlapping density layers with one opaque black lace silhouette and a soft black glow, equivalent to inverted glowing white lace. Strands are 18px per 96px screen tile (50% thicker than the initial simplified design); token proportions match. Overall screen edge fade remains. Build and pixel checks passed for black cores, soft transitions, open holes, token clipping and reduced motion.

Black Lace floral rebuild (2026-10-10, unreleased): discarded the thick geometric motif. New shared screen/token artwork has seven-petal embroidered flowers, smaller blossoms, climbing stems, veined leaves, curled tendrils, picot scallops and fine open netting. Uses black thread cores with a restrained soft halo, transparent openings and peripheral fade. Token motifs remain artwork-masked. Module and both previews rebuilt; rendered screenshot reviewed and browser checks passed for black cores, transparent holes, token clipping, movement, reduced motion and cleanup.

Black Lace openwork refinement (2026-10-10, unreleased): replaced prominent flowers and leaves with repeating shell scallops, fan stitches, open oval eyelets, knotted rings and paired interwoven threads over fine mesh. Matching screen and token motifs retain black cores, soft edges, subtle movement and transparency. Build and browser rendering checks passed.

Black Lace performance simplification (2026-10-10, unreleased): replaced fine embroidery/mesh with six basic loop-and-scallop shapes per repeat. Removed all lace SVG blur filters (24 screen paths total including soft edge strokes). Token geometry now rebuilds only when dimensions change; movement updates its position. Build and browser checks passed, including no filters, bounded path count, no geometry rebuild during animation, transparency, clipping and reduced motion. Live Foundry performance remains unmeasured.

Black Lace cached textile renderer (2026-10-10, unreleased): replaced the oversized loop motif with connected scalloped fan embroidery over open netting. A 384px transparent tile is rasterized once, including soft black edges; screen animation moves two repeating backgrounds and each token uses one shared-texture TilingSprite under the existing artwork mask. No runtime SVG filters or per-frame geometry generation. Module and previews rebuilt; screenshot inspected and browser tests passed for shared cached texture, black cores, clear openings, token clipping, motion, reduced motion and cleanup. Live Foundry performance remains unverified.

Black Lace token restraint (2026-10-10, unreleased): token overlay now uses a separate cached 64px simple curved mesh tile at 22% opacity. Removed large fan motifs and token motion; screen lace unchanged. Build and browser checks passed for static rendering, faint opacity, shared token texture, transparency and artwork clipping.

EMP redesign and Choking (2026-10-10, unreleased): EMP screen/token rings replaced with muted blue-gray interrupted scan bands and dark dropouts, using bounded geometry and retaining Combat Tools disablement ownership. Added Choking 1/2 screen edge pulses and masked token shading; level 2 is stronger/faster. Reads native catalog status IDs, honors expiry/disablement/suppression/removal, and gives level 2 precedence. No gameplay state changes. Both effects are in the module preview and standalone drug preview. Build, token/preview integration tests, electrical/remaining-effect tests and focused status/rendering tests passed. Screenshot review completed; live Foundry/multiplayer verification pending.

EMP distinction from Synthcoke (2026-10-10, unreleased): replaced moving scan bands with stationary clusters of dark and muted gray dead pixels that briefly appear and fade. Screen clusters are staggered along both sides; tokens use cached sparse pixel geometry with alpha-only animation. No streaks or lateral movement. Build and focused condition rendering/lifecycle tests passed.

Radiation activation correction (2026-10-10, unreleased): named-effect detection now recognizes Radiation (Low) and Radiation (High) plus their exact Combat Tools catalog status IDs, including localized effect names. Existing next-affected-turn/combat-end exposure lifetime is retained. Added Radiation to the standalone shared preview. Build and native-name/ID, disabled/suppressed/expired-state and screen/token trigger tests passed.

EMP malfunction alert (2026-10-10, unreleased): added prominent amber MALFUNCTION / EMP SIGNAL FAULT panels at both screen sides with restrained signal jitter. Token EMP now shows a persistent compact amber warning triangle and broken brackets, with subtle residual dead pixels. Geometry remains cached; reduced motion is static. Build and focused condition rendering/lifecycle tests passed; preview screenshot inspected.

EMP diagnostic readout (2026-10-10, unreleased): replaced amber screen alert panels with white monospace text typing Malfunction, Power Failure and System Reset in order, then holding/fading/repeating. Increased pixel squares from 12px to 16px, raised peak opacity and changed most to near-white; token pixel faults are also brighter. Reduced motion shows complete static text. Build and typed-text/condition rendering tests passed.

EMP scattered readouts (2026-10-10, unreleased): diagnostic messages now type individually at six peripheral positions: Malfunction, Power Failure, System Reset, Signal Lost, Voltage Drop and Reinitializing. One starts every 2.4 seconds and fades out by 3.6 seconds, limiting overlap to two. Reduced motion displays two static messages. Build and browser checks passed, including progressive typing and a maximum of two visible readouts across repeated cycles.

EMP varying readout positions (2026-10-10, unreleased): each readout now picks a different vertical position and horizontal inset for its next appearance during its invisible interval. Alternating sides preserve separation between simultaneous messages; the two-message limit and typing cadence remain. Position timer is cleared on stop and disabled for reduced motion. Build and browser checks passed for relocation across multiple cycles and maximum simultaneous visibility.

EMP procedural grids and quieter text (2026-10-10, unreleased): screen faults regenerate with varied 2-5 row/column layouts, square sizes, spacing and shuffled cell order; squares appear and disappear individually. Six bounded screen clusters, with old animations canceled before replacement. Token grids vary per cycle and redraw only when their pixel step changes. Readouts now start every five seconds, remain for 3.6 seconds, then leave a gap. Build and browser tests passed for square progression, readout positions/visibility, reduced motion and cleanup.

## Native EMP status recognition (0.6.1)

Screen and token EMP visuals now recognize the native EMP status ID, including manual application. Disabled, suppressed, expired and removed statuses do not activate visuals. Existing Combat Tools item-disablement recognition remains supported; no gameplay state is modified. Local regression reproduces the missing manual-status trigger before the fix; live Foundry verification remains pending.

## Escape menu suppression repair (0.7.0)

With Fix Escape Key enabled, empty-canvas Escape now ignores persistent non-popup panels and detached application roots when deciding whether a popup exists. Keyboard handling captures at window level before document handlers. Existing focused-window close protection and native token/context-menu/tour dismissal remain. Build, regression checks and a headless Edge event-order fixture passed; live Foundry verification remains pending.

## Combat sound tails and explosive impacts (0.7.0)

Gunshot buffers now taper their final 200 ms to exact silence, removing the nonzero endpoint found most strongly in shotgun, sniper and rifle reports. Grenades and rockets use distinct cached stereo blast buffers with pressure transients, low-frequency impact, turbulent decay and staggered reflections; rockets have a stronger launch and deeper, longer detonation. Debris accents remain spatialized. Grenade blast buffers last 2.6 seconds and rocket buffers 3.2 seconds after impact. No convolution/reverb processing is added; each cached blast uses one buffer source and one stereo panner. Both explosion caches together use approximately 2.2 MB at 48 kHz.

The generated combat previews use the same runtime. Play All allows five seconds for each grenade/rocket so their tails finish. Offline browser audio checks cover all 15 attack profiles, bounded full-volume peaks, exact cached endpoints, extended explosion tails, natural silence, cache reuse, mute/stop and source cleanup. A rocket buffer generated in about 16 ms in the headless test; this is local timing, not a live Foundry performance guarantee. Live Foundry/listening verification remains pending.

## Native attack lighting (0.7.1)

A small scene pool retains real Ambient Light documents OFF between attacks. The active GM reuses an available light, moving and configuring it OFF at the prepared muzzle/impact position with native wall blocking. A new document is created only when no slot is free; overlapping attacks receive different slots. The pool is capped at eight lights. No light is created for each bullet or maintained on every idle token. Attack animation and sound start immediately. On the active GM’s viewed scene, clients can use a light already drawn or attach one when Foundry draws or reassigns it. A flash in progress uses only its remaining duration. Clients skip lighting when the GM is absent, on another scene, or their viewed scene is unknown.

During playback each client uses the document's synchronous updateSource and the native AmbientLight.initializeLightSource path to move/flash its own rendering. There are no per-pulse document.update/server writes: the persisted scene light remains OFF. Player clients require no scene-edit permission. Pulses follow each client's animation, visual preference and reduced-motion state independently; clients need not start at the same wall-clock time for their own bullets and light to match. The GM prepares lights even if its own visuals are disabled, allowing player visuals to remain independent.

Combat Tools' NPC weapon-name hiding does not suppress player attack effects or light pulses: that setting still exposes weapon categories. Player fixtures cover a non-owner seeing the animation and five Autofire pulses with weapon-name hiding enabled; private messages, hidden tokens and private netrunner sources remain guarded.

Standard gunfire pulses 70 ms per represented bullet (including five-round Autofire and eight-round Suppression). Shotgun is brighter/wider and lasts 140 ms. Grenade flashes occur only at impact for 220 ms. Rockets carry a small moving light before their 300 ms impact flash. Native distance units scale the radius with the scene grid. Public lights are not prepared for private/whispered, concealed-source or hidden-token attacks; persistent area recovery does not repeat flashes.

On local completion/cancellation the original OFF position/state is restored. The GM allows five seconds for slower clients, then releases the light for reuse without deleting it. A twenty-second lease timeout and periodic recovery return interrupted slots to the pool. Preparation and release are serialized to prevent duplicate reservations. Per-attack keys stop old pulse/cleanup callbacks from changing a light after reassignment. Cancellation discards any pending flash. Scene teardown cancels playback and releases the original scene slot. Legacy expired transient lights are deleted, but pooled lights and user-created lighting are preserved.

Build, two isolated client fixtures with delayed delivery/drawing, and browser integration checks cover immediate playback, skipped lighting across scenes, delayed native drawing, independent timers, zero pulse network writes, reuse, GM-only creation/deletion, timeout, cancellation, scene teardown, burst counts, source/impact placement and existing animation privacy/lifecycle behavior. Live native appearance, wall occlusion and multiplayer performance remain to be verified in Foundry.

## GM flash-light customization (0.7.1)

Configure Settings > Visual Tools > Attack Visuals has world master Attack Lighting (default on) with a global Provides Vision switch (default off) in Configure lighting. That GM menu retains paired Color / Intensity and Bright / Dim rows for Gunfire, Shotgun, Grenade and Rocket. Per-profile vision checkboxes are removed. Radii are nonnegative and dim is at least bright. Grenade and Rocket Match target area each default on: saved Combat Tools circle radius or half square side is converted from canvas pixels to scene units; Bright reaches the edge and Dim adds 2. Disable matching for manual radii. Without saved blast geometry the fallback is Bright 5 / Dim 7 scene units. Changes apply to new attacks.

Rocket light travel follows the actual projectile coordinates, including Smart ammo curvature, using the same pooled native document. Local source updates are limited to about 30 per second and use at most half a grid space Bright / one grid space Dim, capped by configured explosion ranges. Impact immediately restores the full rocket profile and luminosity for 300 ms. Completion/cancellation restores the off state and full profile. No per-frame server writes or full vision rebuilds are added. The lighting master stops existing controllers immediately without stopping projectile animations or audio. Build and automated checks cover switches, area sizing, local travel, impact expansion, pooling and privacy; live appearance and multiplayer performance remain pending.

Match animation ammo color defaults on and overrides manual colors using the actual shared animation palette, including grenade-area ammo. Manual colors are retained and their controls become inert while matching is enabled. Only the preparing GM writes the configured Ambient Light; clients still flash its native local rendering with zero per-pulse light-document writes. Provides Vision enables the native document property and requests a vision refresh when toggling locally. GM-only saving, normalization, independent profiles, native creation fields, color matching, preservation of manual colors and the existing preparation/pulse lifecycle are covered by targeted checks; live Foundry menu/vision rendering remains pending.

Provides Vision outside current token visibility (0.7.1): the player attack handler previously stopped before activating any light if the attacker or target was unseen. A new public attack with Provides Vision enabled now runs its existing native flash timeline even outside current vision. This light-only path attaches no projectile canvas, schedules no audio, skips projectile/area painting and does not keep persistent AoE playback running. Foundry still determines the vision mask, walls and fog exploration. Hidden TokenDocuments, private/whispered/blind messages, history replay, disabled visuals, reduced motion and missing GM retain their guards. Pulse duration, pooling, native perception refresh and zero per-pulse server writes are unchanged; no full vision rebuild is added. Automated coverage includes unseen attacker/target bursts, privacy negatives, cancellation before readiness, source/impact timing and reduced motion. Live multiplayer rendering and frame cost remain unverified; access to the available Foundry browser session timed out.

- Soundboard toolbar, window and related labels now read Visual Tools - Soundboard. Existing soundboard behavior and control identifiers are unchanged.


Hazard scene-effect cards use the shared full-width section flow rather than squeezing their entire contents beside the participant rail. Existing saved scene-effect cards are recognized as well.

Combat and soundboard update (0.9.0):

- Generic melee uses a hooked crowbar; swords, knives and katana/Wakizashi names select matching blade artwork. Full-size weapons swing from the attacker-facing edge without backward travel. Fists advance toward the defender and fade at contact.
- Brawling uses a fist; martial arts adds a separate floating black-belt emblem. Grapple uses two hands with a closing grip and short pull on success, or separation and withdrawal on misses.
- Improvised thrown weapons and Tomahawks use spinning axes; Boomerang/Boomarang uses a curved boomerang; Mono-Star uses a four-point throwing star. Grenade/Molotov area routing is preserved.
- Monowire/Mono-Guard uses a glowing, flickering lash: compact wind-up, rapid extension, a flattened waist-level wrap on hits, and a short pullback. Misses do not wrap.
- Distinct synthesized close-combat sounds cover punch/slap impacts, crowbar clanks, blade air swishes and exaggerated martial-arts whooshes. Misses retain swings without impact. Grenade/rocket explosion and debris amplitudes are 10% lower; launch/throw audio is unchanged.
- Soundboard tiles toggle play/stop and show animated equalizer overlays during playback. Indicators clear on completion; reduced motion uses a static indicator and accessible labels switch between Play and Stop.
- Generated previews share the runtime renderers. Build and targeted automated checks are separate from live Foundry/multiplayer validation.

## Refresh performance

- Poison and radiation hydration batches affected actors on actor, item, effect, and token edits; scene entry and world-time changes retain full hydration.
- Weapon-effect resume uses pending area-message candidates maintained at startup and chat-message create/update/delete, preserving encounter and visibility checks.

Validated with local compilation and automated regression fixtures; live Foundry performance is not established by those checks.

Region-membership and SceneTools vehicle-footprint metadata no longer invalidate actor effects during movement. Combined updates containing actual condition changes still refresh effects.

Hub configuration tabs use gold selected text and an inset underline. Links and buttons use stronger cyan hover/focus glows; native shadow variables use Hub cyan. Character-sheet tabs share the gold selected text, glow and underline on dark fills, with muted blue inactive labels; diagonal accents use muted blue.

Hub standard window buttons match blue chat controls: #16313d fill, #b5f5f7 text, #548792 border, 3px corners and #234653 hover/focus fill.

Hub sheet structural pane borders, detail/stat frame padding and internal grid dividers use 2px widths instead of native 0.313rem. Input outlines are unchanged.

Hub section headers set the native --cpr-background-header variable locally so CPR's important list-header rule uses dark #0a1217. Browser coverage includes that native rule and reproduced the previous failure before the fix.

Visual Skinning now has an Enable visual skinning master switch (visualSkinningEnabled) controlling both base and colorization, including fixed Hub. Off restores native styling while preserving the saved theme and presets; on restores both layers. Initial default reflects an existing base or enabled palette instead of inheriting the obsolete colorization-only checkbox. Applying a skin enables the master. Browser tests cover off/on restoration, saved-value preservation and Hub remaining free of custom colorization.

The visual-skinning Base dropdown occupies 45% of its control row, keeping the adjacent Colorize checkbox near the center instead of the far edge.

Full Custom colorization: a separate mode with collapsible Advanced controls and independent Light/Dark palettes. All saved palette fields and Primary Color are retained across mode changes, Apply, Cancel and player presets. Full Custom applies exact colors without primary generation or contrast fitting; primary mode generates its palette from the seed at render time. Independent controls include section heading text/background, skill badge fill/text, inactive tab text, main/interaction/icon/diagonal/tab-text/chat accents and both alternating rows. Optional row/glow/button switches still apply. Built-in presets change Primary Color without replacing custom palettes. Hub remains fixed and disables all color editing. Browser checks cover a yellow-frame/cyan-heading/cyan-badge example and mode/preset round trips.
Full Custom displays Light and Dark palette fields side by side in compact equal-width columns.

- Preview effects is a GM-only settings menu using Foundry native restricted-menu visibility; it is excluded from the Crew Tools User Settings menu.
Roll hovers use a content-sized table capped at the viewport width with 14px type and right-aligned labels, item names and values. Horizontal section labels use the active theme accent and are vertically centered beside their rows. A contrasting theme-derived background, border and shadow distinguish the hover from the card beneath it. The generic Roll details heading is omitted. Full-width rules separate sections, with a thicker rule before Total. They group native base values and expanded modifiers, show saved dice, and separate the final total. Positive and negative modifiers use the active theme colors. Modifier labels omit the trailing (Attack Bonus) tag.

Administer Pharma offer buttons use the active chat skin for Use Now and Reject, including saved CrewTools offers.

- Radiation visuals triggered by an Actor status now stop when the last matching effect is deleted, disabled, suppressed, or expires. Status-triggered cached visuals are distinguished from explicit API-triggered timed visuals. Regression checks cover screen/token state, combat and noncombat cleanup, multiple radiation effects, reapplication, and timed API expiry. Build and automated checks passed; live Foundry validation pending.

- Poison visuals now clear when their detected source is removed, disabled, suppressed, or expired; explicit Combat Tools exposure pulses retain their timed/combat lifetime. Poison and fire ignore Cyberpunk system suppression and expired native durations. Fire screen overlays refresh on Item changes/deletion and world-time/combat updates. Regression fixtures cover source removal, multiple poison sources, reapplication, expiry, suppression, Item deletion, and explicit exposure timing. Compilation, build, and relevant effect/rendering tests passed; live Foundry validation pending.

Settings search correction (v0.10.13, 2026-11-16): grouped native setting rows preserve their category on the immediate parent so Foundry v12 search keeps matching module categories visible. Labels, hints, menu buttons, nested groups, clear-search behavior and draft controls are covered by a browser regression using the native search method. Live Foundry validation remains pending.

Settings-search layout follow-up (v0.10.14, 2026-11-16): hide empty group headings when native search filters out all descendant settings; nested groups with matches remain visible, and clearing the filter restores headings. Native category identifiers and draft controls are preserved. Browser regression reproduced the original empty groups and verifies the correction.

### Foundry v13 light and dark shortcut

Alt+Shift+Y toggles Foundry’s native interface and application windows between light and dark on the current client. The shortcut can be rebound under Configure Controls, under Visual Tools. Foundry saves the choice in its UI Configuration. The Visual Tools chat skin cycle has its own shortcut.

Weapon lighting and visual effect previews use Foundry v13 windows. Screen effects follow the expanded sidebar. Grenades use the Combat Tools footprint and preserve the native template when no footprint is available.
