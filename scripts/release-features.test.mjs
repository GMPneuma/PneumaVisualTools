import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const registrations = [
  "registerThemeCustomizer", "registerFoundryThemeShortcut", "registerVisualSettings",
  "registerTokenProperties", "registerQuickStyles", "registerBottomDock", "registerWindowEscapeProtection",
  "ensureChatStyles", "registerChatCards", "registerChatDice", "registerChatDiceMenu",
  "registerSubstanceEffects", "registerHumanityEffects", "registerTokenEffects",
  "registerElectricalEffects", "registerFlashbangEffects", "registerRemainingEffects",
  "registerFireEffects", "registerIntrusionEffects", "registerEffectsPreview", "registerWeaponEffects",
];
const calls = [];
const hooks = new Map();
let weaponReady = false;
let shortcutsReady = false;
const context = vm.createContext({
  ...Object.fromEntries(registrations.map(name => [name, () => calls.push(name)])),
  registerWeaponEffects() {
    calls.push("registerWeaponEffects");
    context.Hooks.once("ready", () => { weaponReady = true; });
  },
  game: { settings: { get: () => true } },
  registerSheetShortcuts() { shortcutsReady = true; },
  Hooks: { once(name, handler) { hooks.set(name, [...(hooks.get(name) ?? []), handler]); } },
  console: { info() {}, error() {} },
});

const features = await readFile("dist/release-features.js", "utf8");
vm.runInContext(features.replace(/export /g, ""), context);
const source = (await readFile("dist/main.js", "utf8"))
  .replace(/^import .*;\s*/gm, "")
  .replaceAll("import.meta.url", "'file:///module/main.js'");
vm.runInContext(source, context);

const [init] = hooks.get("init");
init();
for (const ready of hooks.get("ready")) ready();
assert.ok(shortcutsReady, "Sheet shortcuts register on ready.");
assert.ok(weaponReady, "Attack effects handle ready even when Foundry fires it immediately after init.");
assert.deepEqual(calls, registrations, "Register settings before Foundry's synchronous init hook returns.");
assert.ok(vm.runInContext("Object.isFrozen(RELEASE_FEATURES)", context));
for (const key of ["weaponEffects", "neuralIntrusion", "fireEffects"])
  assert.equal(vm.runInContext(`RELEASE_FEATURES.${key}`, context), true);

calls.length = 0;
context.game.settings.get = () => false;
init();
assert.deepEqual(calls, registrations);

calls.length = 0;
context.registerSubstanceEffects = () => { throw Error("effect failure"); };
init();
assert.deepEqual(calls, registrations.filter(name => name !== "registerSubstanceEffects"));
console.log("Verified synchronous v13 startup, immediate ready, and handling of an effect initialization failure.");
