import { registerChatCards } from "./chat-cards.js";
import { ensureChatStyles } from "./chat-styles.js";
import { registerChatDice } from './chat-dice.js';
import { registerChatDiceMenu } from './chat-dice-settings.js';
import { RELEASE_FEATURES } from './release-features.js';
import { registerWindowEscapeProtection } from './sidebar-escape.js';
import { registerThemeCustomizer } from './theme-customizer.js';
import { registerFoundryThemeShortcut } from './foundry-theme-shortcut.js';
import { registerBottomDock } from "./bottom-dock.js";
import { registerQuickStyles } from './quick-styles.js';
import { registerVisualSettings } from "./settings-layout.js";
import { registerSubstanceEffects } from './substance-effects.js';
import { registerHumanityEffects } from './humanity-effects.js';
import { registerTokenEffects } from './token-effects.js';
import { registerElectricalEffects } from './electrical-effects.js';
import { registerFlashbangEffects } from './flashbang-effects.js';
import {registerRemainingEffects} from './remaining-effects.js';
import {registerFireEffects} from './fire-effects.js';
import {registerIntrusionEffects} from './intrusion-effects.js';
import {registerEffectsPreview} from './effects-preview.js';
import {registerNetEffects} from './net-effects.js';
import {registerWeaponEffects} from './weapon-effects.js';
import { registerTokenProperties } from './token-properties.js';
import { registerSheetShortcuts } from './sheet-shortcuts.js';
import { registerChatNotifications } from './chat-notifications.js';
import { registerTokenArtHover } from './token-art-hover.js';
const MODULE_ID = "pneuma-visualtools";

Hooks.once("init", () => {
  registerThemeCustomizer();
  registerFoundryThemeShortcut();
  registerVisualSettings();
  registerSheetShortcuts();
  registerChatNotifications();
  registerTokenArtHover();
  registerTokenProperties();
  registerQuickStyles();
  registerBottomDock();
  registerWindowEscapeProtection();
  if (RELEASE_FEATURES.chatCards) {
    ensureChatStyles(import.meta.url);
    registerChatCards();
  }
  if (RELEASE_FEATURES.chatDice) {
    registerChatDice();
    registerChatDiceMenu();
  }
  // Foundry dispatches init synchronously. Install ready listeners during this hook.
  for (const [name, register] of [
    ['Substance effects', registerSubstanceEffects],
    ['Humanity effects', registerHumanityEffects],
    ['Token effects', registerTokenEffects],
    ['Electrical effects', registerElectricalEffects],
    ['Flashbang effects', registerFlashbangEffects],
    ['Remaining effects', registerRemainingEffects],
    ['Fire effects', registerFireEffects],
    ['Intrusion effects', registerIntrusionEffects],
    ['Effect previews', registerEffectsPreview],
  ] as const) {
    try { register(); }
    catch (error) { console.error(`${MODULE_ID} | ${name} initialization failed`, error); }
  }
  if (RELEASE_FEATURES.weaponEffects) {registerWeaponEffects();registerNetEffects();}
  console.info(MODULE_ID + " | Initialized");
});
