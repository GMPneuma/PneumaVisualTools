import type {NativeSettingScope} from "./user-scope.js";
const MODULE = 'pneuma-visualtools';
declare global {interface SettingConfig {
 'pneuma-visualtools.screenEffects': boolean;
 'pneuma-visualtools.expandSidebarOnLoad': boolean;
}}
const groups = [
 ['Chat Cards','chatCards','chatSkin','chatDiceMenu','chatPortraitSource','chatFallbackImage'],
 ['Visual Skinning','visualSkinningEnabled','quickStyles','paletteTheme','windowTheme','canvasTheme','sidebarTheme'],
 ['Attack Visuals','weaponAnimations','weaponEffectMenu','weaponLighting','weaponLightMenu'],
 ['NET Effects','netEffects','netAttacks','netInterface','netMeatspace','netTransition'],
 ['Bottom Dock Bar','bottomDock','dockOptions'],
 ['UI Tweaks','expandSidebarOnLoad','fixEscapeKey','simplifiedTokenProperties','actorHeaderButtons','hideNotificationInput','notificationLimit','notificationDuration'],
 ['Token Art Hover','tokenArtHoverEnabled','tokenArtHoverSettings'],
 ['Effects','screenEffects','tokenEffects','effectsPreview'],
] as const;
const settingsCleanup = new WeakMap<HTMLElement, () => void>();

function arrangeSettings(parent: HTMLElement, rows: Map<string, HTMLElement>): void {
  settingsCleanup.get(parent)?.();
  const headings = new Map<string, HTMLElement>();
  for (const heading of Array.from(parent.querySelectorAll<HTMLElement>(':scope > fieldset[data-pvt-settings-master]'))) {
    headings.set(heading.dataset.pvtSettingsMaster!, heading);
  }
  let next: Element | null = Array.from(parent.children).find(el => el.matches('fieldset[data-pvt-settings-master]') || Array.from(rows.values()).includes(el as HTMLElement)) ?? null;
  const place = (el: HTMLElement) => {
    if (el === next) next = el.nextElementSibling;
    else parent.insertBefore(el, next);
  };
  const sections: {heading: HTMLElement; rows: HTMLElement[]}[] = [];
  const dependencies = new Map<HTMLElement, HTMLInputElement>();
  for (const [title, master, ...keys] of groups) {
    const members: HTMLElement[] = [];
    for (const key of [master, ...keys]) {
      const row = rows.get(key);
      if (!row) continue;
      members.push(row);
      if (title === 'UI Tweaks' || title === 'Effects') continue;
      const driver = key === 'weaponLightMenu' ? 'weaponLighting' : master;
      if (key !== driver && key !== 'weaponLighting' && key !== 'chatDiceMenu' && key !== 'quickStyles') {
        const toggle = rows.get(driver)?.querySelector<HTMLInputElement>('input[type="checkbox"]');
        if (toggle) dependencies.set(row, toggle);
      }
    }
    if (!members.length) continue;
    const heading = headings.get(master) ?? document.createElement('fieldset');
    headings.delete(master);
    heading.dataset.pvtSettingsMaster = master;
    const legend = document.createElement("legend");
    legend.textContent = title;
    heading.replaceChildren(legend);
    place(heading);
    for (const row of members) {
      row.classList.add('pvt-boxed-setting');
      place(row);
    }
    sections.push({heading, rows: members});
  }
  headings.forEach(el => el.remove());
  const syncControls = () => {
    for (const [row, toggle] of dependencies) {
      row.inert = !toggle.checked;
      row.classList.toggle('pvt-setting-disabled', row.inert);
      row.setAttribute('aria-disabled', String(row.inert));
    }
  };
  const syncHeadings = () => {
    for (const section of sections) {
      const visible = section.rows.filter(row => !row.hidden && !row.classList.contains('hidden') && getComputedStyle(row).display !== 'none');
      section.heading.hidden = !visible.length;
      for (const row of section.rows) row.classList.toggle('pvt-box-end', row === visible.at(-1));
    }
  };
  const sample = parent.querySelector("fieldset[data-pvt-settings-master]");
  if (sample) {
    const frame = getComputedStyle(sample);
    parent.style.setProperty("--pvt-settings-edge", frame.borderInlineStart);
    parent.style.setProperty("--pvt-settings-radius", frame.borderTopLeftRadius);
  }
  syncControls();
  syncHeadings();
  parent.addEventListener('change', syncControls);
  const observer = new MutationObserver(syncHeadings);
  for (const row of rows.values()) observer.observe(row, {attributes: true, attributeFilter: ['hidden', 'class', 'style']});
  settingsCleanup.set(parent, () => {observer.disconnect(); parent.removeEventListener('change', syncControls);});
}

export function groupVisualSettings(root: HTMLElement): void {
  const prefix = MODULE + '.';
  const categories = new Map<HTMLElement, Map<string, HTMLElement>>();
  for (const control of Array.from(root.querySelectorAll<HTMLElement>(
    '[name^="' + prefix + '"], button[data-key^="' + prefix + '"], button[data-submenu^="' + prefix + '"]'
  ))) {
    const row = control.closest<HTMLElement>('.form-group');
    const parent = row?.parentElement;
    if (!row || !parent) continue;
    let rows = categories.get(parent);
    if (!rows) categories.set(parent, rows = new Map());
    rows.set((control.getAttribute('name') ?? (control.dataset.key ?? control.dataset.submenu)!).slice(prefix.length), row);
  }
  for (const [parent, rows] of categories) arrangeSettings(parent, rows);
}

export function registerVisualSettings(): void {
 game.settings!.register(MODULE, 'expandSidebarOnLoad', {
  name: 'Open sidebar on browser load',
  hint: 'Expand the sidebar when you open or reload Foundry in your browser. You can still collapse it during play.',
  scope: "user" as NativeSettingScope, config: true, type: Boolean, default: false,
 });
 Hooks.once('ready', () => {
  const sidebar = ui.sidebar as {readonly expanded: boolean; expand(): void} | undefined;
  if (game.settings!.get(MODULE, 'expandSidebarOnLoad') && sidebar && !sidebar.expanded) sidebar.expand();
 });
 game.settings!.register(MODULE,'screenEffects',{name:'Enable Full Screen Effects',hint:'Show status effects across your screen.',scope:"user" as NativeSettingScope,config:true,type:Boolean,default:true,onChange:()=>{Hooks.callAll('pneumaVisualToolsScreenEffectsChanged');}});
 Hooks.on('renderSettingsConfig',(_app:unknown,root:HTMLElement)=>groupVisualSettings(root));
}
