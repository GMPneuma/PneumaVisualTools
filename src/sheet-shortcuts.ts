import type {NativeSettingScope} from "./user-scope.js";
declare global {interface SettingConfig {'pneuma-visualtools.actorHeaderButtons':boolean}}
const renderingTokenSheets = new WeakSet<TokenDocument.Implementation>();

function openTokenProperties(token: TokenDocument.Implementation): boolean {
  const user = game.user;
  if (!user?.can('TOKEN_CONFIGURE') || !token.canUserModify(user, 'update')) return false;
  const sheet = token.sheet;
  if (!sheet) return false;
  if (renderingTokenSheets.has(token)) return true;

  renderingTokenSheets.add(token);
  if (sheet instanceof foundry.applications.api.ApplicationV2) {
    void sheet.render({ force: true }).catch(error => {
      console.error('pneuma-visualtools | Could not open Token Properties', error);
    }).finally(() => renderingTokenSheets.delete(token));
  } else {
    renderingTokenSheets.delete(token);
    sheet.render(true);
  }
  return true;
}

function registerTokenDoubleClick(): void {
  // Listen on the board so the shortcut also works when Shift is used for token selection.
  document.addEventListener('dblclick', event => {
    if (!event.shiftKey || event.button !== 0 || event.target !== canvas?.app?.view) return;
    const token = canvas.tokens?.active ? canvas.tokens.hover : null;
    if (!token || !openTokenProperties(token.document)) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

function promoteActorControls(app: foundry.applications.api.ApplicationV2.Any): void {
  if (!(app instanceof foundry.applications.sheets.ActorSheetV2)) return;
  const { controls, controlsDropdown } = app.window;
  if (!controls || !controlsDropdown) return;
  const header = controls.parentElement;
  if (!header) return;
  header.querySelectorAll('.pvt-actor-header-action').forEach(button => button.remove());
  if (!game.settings!.get('pneuma-visualtools','actorHeaderButtons')) {
    controls.classList.remove('pvt-actor-controls-promoted');
    return;
  }

  const entries = Array.from(controlsDropdown.querySelectorAll<HTMLElement>('[data-action]')).filter(entry => {
    const ancestor = entry.parentElement?.closest('[data-action]');
    const hidden = entry.closest('[hidden]');
    return !(ancestor && controlsDropdown.contains(ancestor)) &&
      !(hidden && hidden !== controlsDropdown && controlsDropdown.contains(hidden));
  });

  // Theatre Inserts uses custom click handlers on Foundry's original menu entries.
  const hasTheatreControls = entries.some(entry => entry.matches(
    '[data-action="configure-theatre"], [data-action="add-to-theatre-navbar"]',
  ));
  if (hasTheatreControls) {
    controls.classList.remove('pvt-actor-controls-promoted');
    return;
  }
  controls.classList.toggle('pvt-actor-controls-promoted', entries.length > 0);

  for (const entry of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'header-control pvt-actor-header-action';
    button.disabled = entry.matches(':disabled, [aria-disabled="true"]');
    const label = entry.textContent?.trim() || entry.getAttribute('aria-label') || entry.dataset.tooltip || '';
    button.setAttribute('aria-label', label);
    button.dataset.tooltip = label;
    const icon = entry.querySelector('i')?.cloneNode(true);
    if (icon instanceof HTMLElement) {
      icon.setAttribute('aria-hidden', 'true');
      button.append(icon);
    } else {
      button.textContent = label;
    }
    button.addEventListener('click', event => {
      event.stopPropagation();
      entry.click();
    });
    controls.before(button);
  }
}

export function registerSheetShortcuts(): void {
  const refresh=()=>{
    for (const app of foundry.applications.instances.values()) {
      if (app.rendered && app instanceof foundry.applications.sheets.ActorSheetV2) promoteActorControls(app);
    }
  };
  game.settings!.register('pneuma-visualtools','actorHeaderButtons',{
    name:'Show actor sheet title bar buttons',
    hint:'Show actor sheet actions on the title bar. Turn off to use the original menu. Sheets with Theatre Inserts controls always use the menu.',
    scope:'user' as NativeSettingScope,config:true,type:Boolean,default:true,onChange:refresh,
  });
  Hooks.on('renderApplicationV2', promoteActorControls);
  Hooks.once('ready',registerTokenDoubleClick);
}
