import type { NativeSettingScope } from './user-scope.js';

const MODULE = 'pneuma-visualtools';
const SETTING = 'simplifiedTokenProperties';
let radioGroupId = 0;

declare global {
  interface SettingConfig {
    'pneuma-visualtools.simplifiedTokenProperties': boolean;
  }
}

function formRow(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector(selector)?.closest<HTMLElement>('.form-group') ?? null;
}

function collapse(elements: HTMLElement[], label: string, before = elements[0]): void {
  if (!before || !elements.length) return;
  const details = document.createElement('details');
  details.className = 'pvt-token-details';
  const summary = document.createElement('summary');
  summary.textContent = label;
  before.before(details);
  details.append(summary, ...elements);
}

function collapseFieldset(fieldset: HTMLFieldSetElement): void {
  const legend = fieldset.querySelector('legend');
  if (!legend?.textContent?.trim()) return;
  collapse([fieldset], legend.textContent.trim());
  if (!legend.querySelector('a, button, input, [data-action]')) legend.classList.add('pvt-token-repeated-legend');
}

function radioChoices(select: HTMLSelectElement, row: HTMLElement): void {
  const title = row.querySelector('label');
  if (!title?.textContent?.trim() || !select.options.length) return;
  const choices = document.createElement('fieldset');
  choices.className = 'pvt-token-radio-choices';
  const legend = document.createElement('legend');
  legend.textContent = title.textContent.trim();
  choices.append(legend);
  const group = `${MODULE}-token-choice-${++radioGroupId}`;

  for (const option of Array.from(select.options)) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = group;
    // Only the original select belongs to the Foundry form and is serialized.
    radio.setAttribute('form', group);
    radio.disabled = select.matches(':disabled') || option.matches(':disabled') || option.disabled;
    radio.checked = option.selected;
    radio.addEventListener('input', event => event.stopPropagation());
    radio.addEventListener('change', event => {
      event.stopPropagation();
      if (!radio.checked || select.matches(':disabled')) return;
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    select.addEventListener('change', () => { radio.checked = option.selected; });
    label.append(radio, option.label);
    choices.append(label);
  }

  select.classList.add('pvt-token-native-choice');
  title.classList.add('pvt-token-native-choice');
  select.after(choices);
}

function simplifyIdentity(tab: HTMLElement): void {
  const primary = new Set(['name', 'actorId', 'actorLink', 'displayName', 'disposition']
    .map(name => formRow(tab, `[name="${name}"]`)));
  const rows = Array.from(tab.querySelectorAll<HTMLElement>('.form-group'));
  const extra = rows.filter(row => !primary.has(row) && !row.parentElement?.closest('.form-group'));
  // Group rows by their native container so their local form structure is preserved.
  for (const parent of new Set(extra.map(row => row.parentElement))) {
    const group = extra.filter(row => row.parentElement === parent);
    const lastPrimary = rows.filter(row => primary.has(row) && row.parentElement === parent).at(-1);
    if (lastPrimary) lastPrimary.after(...group);
    collapse(group, game.i18n!.localize('PNEUMA_VISUALTOOLS.TokenAdditionalIdentity'));
  }

  const display = tab.querySelector<HTMLSelectElement>('select[name="displayName"]');
  const disposition = tab.querySelector<HTMLSelectElement>('select[name="disposition"]');
  const displayRow = display?.closest<HTMLElement>('.form-group');
  const dispositionRow = disposition?.closest<HTMLElement>('.form-group');
  if (!display || !disposition || !displayRow || !dispositionRow || displayRow === dispositionRow) return;
  if (displayRow.parentElement !== dispositionRow.parentElement) return;
  radioChoices(display, displayRow);
  radioChoices(disposition, dispositionRow);
  const columns = document.createElement('div');
  columns.className = 'pvt-token-radio-columns';
  displayRow.before(columns);
  columns.append(displayRow, dispositionRow);
}

function simplifyAppearance(tab: HTMLElement): void {
  const selectors = [
    '[name="shape"]', '[name="hexagonalShape"]', '[name="texture.fit"]', '[name^="texture.anchor"]',
    '[name^="mirror"]', '[name^="texture.mirror"]', '[name="texture.tint"]', '[name="alpha"]', '[name="lockRotation"]',
  ];
  const advanced = new Set(Array.from(tab.querySelectorAll(selectors.join(', ')),
    control => control.closest<HTMLElement>('.form-group')).filter(row => row !== null));
  for (const parent of new Set(Array.from(advanced, row => row.parentElement))) {
    const rows = Array.from(parent?.children ?? []).filter((row): row is HTMLElement => advanced.has(row as HTMLElement));
    const scale = formRow(tab, '[name="scale"], [name="texture.scale"], [name="texture.scaleX"]');
    if (scale?.parentElement === parent && !advanced.has(scale)) scale.after(...rows);
    collapse(rows, game.i18n!.localize('PNEUMA_VISUALTOOLS.TokenAdditionalAppearance'));
  }
  collapseNamedGroups(tab, '[name^="ring."]');
}

function topFieldsets(tab: HTMLElement): HTMLFieldSetElement[] {
  return Array.from(tab.querySelectorAll('fieldset')).filter(group =>
    !group.parentElement?.closest('fieldset, .pvt-token-details'));
}

function collapseNamedGroups(tab: HTMLElement, selector: string): void {
  topFieldsets(tab).filter(group => group.querySelector(selector)).forEach(collapseFieldset);
}

function collapseAdvancedGroups(tab: HTMLElement, basicControl: string): void {
  const groups = topFieldsets(tab);
  const basic = groups.find(group => group.querySelector(basicControl)) ?? groups[0];
  groups.filter(group => group !== basic).forEach(collapseFieldset);
}

const tabLayouts: Record<string, (tab: HTMLElement) => void> = {
  identity: simplifyIdentity,
  appearance: simplifyAppearance,
  vision: tab => collapseAdvancedGroups(tab, '[name="sight.enabled"], [name="sight.range"]'),
  light: tab => collapseAdvancedGroups(tab, '[name="light.dim"], [name="light.bright"]'),
  lighting: tab => collapseAdvancedGroups(tab, '[name="light.dim"], [name="light.bright"]'),
  resources: tab => collapseNamedGroups(tab, '[name^="turnMarker."]'),
};

function simplifySheet(_app: unknown, root: HTMLElement): void {
  if (!game.settings!.get(MODULE, SETTING)) return;
  for (const tab of Array.from(root.querySelectorAll<HTMLElement>('.tab[data-tab]'))) {
    const layout = tabLayouts[tab.dataset.tab ?? ''];
    if (!layout || tab.dataset.pvtTokenSimplified) continue;
    layout(tab);
    tab.dataset.pvtTokenSimplified = 'true';
  }
}

export function registerTokenProperties(): void {
  game.settings!.register(MODULE, SETTING, {
    name: 'PNEUMA_VISUALTOOLS.SimplifiedTokenProperties',
    hint: 'PNEUMA_VISUALTOOLS.SimplifiedTokenPropertiesHint',
    scope: 'user' as NativeSettingScope,
    config: true,
    type: Boolean,
    default: false,
  });
  Hooks.on('renderTokenConfig', simplifySheet);
  Hooks.on('renderPrototypeTokenConfig', simplifySheet);
}
