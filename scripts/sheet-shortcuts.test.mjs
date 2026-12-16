import assert from 'node:assert/strict';

class ActorSheetV2 {}
let onRender;
globalThis.foundry = { applications: { sheets: { ActorSheetV2 } } };
globalThis.Hooks = { on(name, callback) { if (name === 'renderApplicationV2') onRender = callback; } };
globalThis.HTMLElement = class {};
globalThis.document = {
  addEventListener() {},
  createElement() {
    return {
      dataset: {},
      setAttribute() {},
      addEventListener(type, callback) { this[type] = callback; },
      remove() { buttons.splice(buttons.indexOf(this), 1); },
    };
  },
};

const { registerSheetShortcuts } = await import('../dist/sheet-shortcuts.js');
registerSheetShortcuts();

const buttons = [];
let menuHidden = false;
const controls = {
  parentElement: { querySelectorAll: () => [...buttons] },
  classList: {
    toggle(name, hidden) { menuHidden = hidden; },
    remove() { menuHidden = false; },
  },
  before(button) { buttons.push(button); },
};
let clicks = 0;
const entry = action => ({
  dataset: { action },
  textContent: action,
  matches: selector => selector.includes(`[data-action="${action}"]`),
  closest: () => null,
  querySelector: () => null,
  click: () => { clicks++; },
});
const entries = [entry('configure-sheet')];
const app = Object.assign(new ActorSheetV2(), {
  window: { controls, controlsDropdown: { querySelectorAll: () => entries } },
});

onRender(app);
assert.equal(menuHidden, true);
assert.equal(buttons.length, 1);
buttons[0].click({ stopPropagation() {} });
assert.equal(clicks, 1);

for (const action of ['configure-theatre', 'add-to-theatre-navbar']) {
  const nativeEntry = entry(action);
  entries.push(nativeEntry);
  onRender(app);
  assert.equal(menuHidden, false, `${action} stays accessible through Foundry's header menu.`);
  assert.equal(buttons.length, 0, 'Remove title-bar copies when the sheet gains a Theatre control.');
  assert.equal(entries.at(-1), nativeEntry, 'Keep the original control and its listener.');

  entries.pop();
  onRender(app);
  assert.equal(menuHidden, true);
  assert.equal(buttons.length, 1, 'Restore promotion when the Theatre control is no longer available.');
}

console.log('Verified native Theatre Insert controls and title-bar shortcuts on actor-sheet rerenders.');
