import { weaponSilhouette } from "./weapon-silhouettes.js";
import {renderTooltipDice} from './chat-dice.js';
/** MIGRATION: visible-DOM presentation adapter only. Move with Combat Tools
 * rendering if needed; never changes rolls, flags, permissions or actions. */
export function arrangeChatCard(root: HTMLElement, message?: ChatMessage): void {
  if (root.classList.contains('pneuma-layout-participants')) return;
  const meta = root.querySelector('.message-metadata');
  if (meta) {
    const bar = document.createElement('div'); bar.className = 'pneuma-card-meta';
    const badge = meta.querySelector('.chat-mode-indicator'); if (badge) bar.append(badge);
    bar.append(meta); root.prepend(bar);
    const recipients = root.querySelector('.pneuma-chat-recipients'); if (recipients) bar.append(recipients);
  }
  const portrait = root.querySelector('.pneuma-chat-portrait');
  const identity = root.querySelector('.pneuma-chat-identity');
  if (portrait && identity) {
    const rail = document.createElement('div'); rail.className = 'pneuma-participant-rail';
    root.append(rail); rail.append(portrait, identity);
    const exchange = root.querySelector('.pneuma-exchange-header');
    if (exchange) {
      const attacker = exchange.querySelector('.pneuma-exchange-attacker');
      if (attacker) { identity.querySelector('.message-sender')?.remove(); identity.prepend(attacker); }
      const action = document.createElement('span'); action.className = 'pneuma-rail-action';
      action.textContent = 'Attack'; rail.append(action);
      const image = exchange.querySelector('.pneuma-exchange-defender-image');
      const name = exchange.querySelector('.pneuma-exchange-defender');
      if (image) rail.append(image); if (name) rail.append(name);
      exchange.querySelectorAll('.pneuma-exchange-arrow').forEach(el => el.remove());
    }
  }
  // Use visible headings only; generic concealed attacks get no inferred art.
  for (const heading of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-chat-action'))) {
    if (root.classList.contains('pvt-netspace')) break;
    const attackKind = heading.querySelector('.rollcard-subtitle-center')?.textContent ?? '';
    if (!heading.querySelector('[data-action="rollDamage"]') && !(root.matches('.pneuma-chat-type-aoe') || root.querySelector('.pneuma-aoe-card')) && !/\b(attack|throw|autofire|suppressive fire)\b/i.test(attackKind)) continue;
    const title = heading.querySelector<HTMLElement>('.pneuma-attack-name, .text-normal, h3');
    let type: string | undefined;
    // Native custom weapon names still use their category, but only when the
    // already-rendered control identifies an accessible matching item.
    const control = heading.querySelector<HTMLElement>('[data-action="rollDamage"]');
    if (control) {
      try {
        const token = control.dataset.tokenId ? canvas?.scene?.tokens.get(control.dataset.tokenId) : undefined;
        const actor = token?.actor ?? (control.dataset.actorId ? game.actors?.get(control.dataset.actorId) : undefined);
        const item = control.dataset.itemId ? actor?.items.get(control.dataset.itemId) : undefined;
        if ((!token?.hidden || game.user!.isGM) && actor?.testUserPermission(game.user!, 'LIMITED') && item?.name === title?.textContent?.trim()) type = (item!.system as {weaponType?: string}).weaponType;
      } catch { /* Detached history or unavailable canvas: visible-name fallback. */ }
    }
    const src = title && weaponSilhouette(title.textContent ?? '', type);
    if (title && src) {
      heading.classList.add('pneuma-silhouette-header'); title.classList.add('pneuma-exchange-weapon');
      const art = document.createElement('span'); art.className = 'pneuma-exchange-weapon-image';
      art.setAttribute('aria-hidden', 'true'); art.style.maskImage = `url("${src}")`; title.prepend(art);
    }
  }
  arrangeRailAction(root, message);
  const rail = root.querySelector('.pneuma-participant-rail');
  const target = rail?.querySelector('.pneuma-exchange-defender');
  const targetImage = rail?.querySelector('.pneuma-exchange-defender-image');
  if (target && targetImage) target.after(targetImage);
  root.classList.add('pneuma-layout-participants');
  arrangeCardHeader(root);
  arrangeCardSections(root);
  // Presentation-only name fitting: readable 11px floor, then word wrapping.
  const fitNames = () => {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return;
    for (const name of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-participant-rail :is(.message-sender, .pneuma-exchange-attacker, .pneuma-exchange-defender)'))) {
      const text = name.querySelector('.pvt-net-target')?.textContent ?? name.textContent?.trim() ?? '';
      name.title = name.textContent?.trim() ?? text; name.classList.add('pneuma-rail-name');
      const style = getComputedStyle(name);
      const width = (root.querySelector('.pneuma-participant-rail')?.clientWidth || 54) - 10;
      let size = 13;
      const measure = () => { context.font = `${style.fontWeight || '700'} ${size}px ${style.fontFamily || 'sans-serif'}`; return context.measureText(text).width; };
      while (size > 11 && measure() > width) size--;
      name.style.fontSize = `${size}px`;
      name.classList.toggle('pneuma-rail-name-wrap', /\s/.test(text) && measure() > width);
    }
  };
  fitNames();
  void document.fonts.ready.then(fitNames);
}


/** Layout contract: an opening rail/title/roll area followed by full-width rows.
 * Native wrappers stay in place so delegated actions and module updates retain
 * their original ancestry. Only the marked flow wrappers use display:contents.
 * New children of a flow wrapper default to full width (e.g. late recovery).
 */
export function arrangeCardSections(root: HTMLElement): void {
  if (!root.classList.contains('pneuma-unified-header')) return;
  const content = root.querySelector<HTMLElement>(':scope > :is(.pneuma-chat-section-content, .message-content)');
  if (!content) return;
  const plain = root.classList.contains('pneuma-plain-chat');
  const markers = ['pvt-opening-row', 'pvt-section-flow', 'pvt-full-section', 'pvt-opening-stack', 'pvt-opposed-divider'];
  const previous = root.querySelectorAll<HTMLElement>(markers.map(name => '.' + name).join(','));
  const wanted = new Map<HTMLElement, Set<string>>();
  const mark = (node: HTMLElement, name: string) => {
    let names = wanted.get(node);
    if (!names) wanted.set(node, names = new Set());
    names.add(name);
    if (!node.classList.contains(name)) node.classList.add(name);
  };
  const property = (node: HTMLElement, name: string, value: string) => {
    if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
  };
  let row = plain ? 1 : 2;
  const opening = (element: HTMLElement) => {
    mark(element, 'pvt-opening-row');
    property(element, '--pvt-row', String(row++));
  };
  // Combat Tools puts the type on the message and the sections inside its card body.
  const typed = root.matches('.pneuma-chat-type-exchange, .pneuma-chat-type-aoe, .pneuma-chat-type-scene-effect');
  const taggedSection = typed ? content.querySelector<HTMLElement>(':scope > * > .pneuma-chat-section[data-pneuma-section]') : null;
  const sections = taggedSection?.parentElement ?? content.querySelector<HTMLElement>(':scope > .pneuma-resolution-card, :scope > .pneuma-aoe-card, :scope > .pneuma-scene-effect-card');
  const grapple = content.querySelector<HTMLElement>(':scope > .pneuma-grapple-card');
  if (sections) {
    mark(content, 'pvt-section-flow'); mark(sections, 'pvt-section-flow');
    for (const child of Array.from(sections.children)) {
      if (child instanceof HTMLElement && child.matches(':is(.pneuma-chat-section-attack, .pneuma-resolution-attack), .pneuma-attack-result, :is(.pneuma-chat-section-pending, .pneuma-resolution-pending), :is(.pneuma-chat-section-evade, .pneuma-resolution-evade)')) opening(child);
    }
  } else if (grapple) {
    mark(content, 'pvt-section-flow'); opening(grapple);
  } else if (root.classList.contains('pneuma-adhoc-damage')) {
    mark(content, 'pvt-full-section');
  } else {
    opening(content);
  }
  property(root, '--pvt-opening-end', String(row));
  // Save the primary row for the optional side-by-side density layout.
  const attack = sections?.querySelector<HTMLElement>(':scope > :is(.pneuma-chat-section-attack, .pneuma-resolution-attack), :scope > .pneuma-attack-result');
  const defense = sections?.querySelector<HTMLElement>(':scope > :is(.pneuma-chat-section-evade, .pneuma-resolution-evade)');
  root.classList.toggle('pvt-opposed-opening', Boolean(attack && defense && !defense.nextElementSibling?.matches('.pneuma-resolution-evade')));
  if (attack && defense) property(root, '--pvt-opposed-row', attack.style.getPropertyValue('--pvt-row'));
  else if (root.style.getPropertyValue('--pvt-opposed-row')) root.style.removeProperty('--pvt-opposed-row');
  for (const [node, names] of wanted) {
    if (names.has('pvt-opening-row') && node.querySelector('.pneuma-grapple-rolls, .pneuma-quickhack-roll')) mark(node, 'pvt-opening-stack');
  }
  // An explicit marker replaces outcome-dependent selectors in theme styles.
  root.querySelectorAll<HTMLElement>(':is(.pneuma-chat-section-evade, .pneuma-resolution-evade), .pneuma-grapple-rolls > div + div, .pneuma-quickhack-roll + .pneuma-quickhack-roll')
    .forEach(node => mark(node, 'pvt-opposed-divider'));
  for (const node of Array.from(previous)) {
    for (const name of markers) if (node.classList.contains(name) && !wanted.get(node)?.has(name)) node.classList.remove(name);
    if (!wanted.get(node)?.has('pvt-opening-row') && node.style.getPropertyValue('--pvt-row')) node.style.removeProperty('--pvt-row');
  }
}

/** Decorated title over the primary roll; the rail owns participant order. */
function arrangeCardHeader(root: HTMLElement): void {
  const rail = root.querySelector<HTMLElement>('.pneuma-participant-rail');
  if (!rail) return;
  const header = document.createElement('div'); header.className = 'pneuma-card-heading';
  let title = root.querySelector<HTMLElement>('.pneuma-exchange-header, .pneuma-chat-action:not(.pneuma-relocated-heading)');
  const net = root.querySelector('.pneuma-quickhack-card');
  const grapple = root.querySelector('.pneuma-grapple-card');
  const adHocDamage = root.querySelector<HTMLElement>('.pneuma-manual-card[data-manual-kind="damage"]');
  const recovery = !!root.querySelector('.pneuma-ma-recovery-result');
  const treatment = root.classList.contains('pneuma-treatment-rail');
  const ammo = root.querySelector<HTMLElement>('.pneuma-ammo-notice');
  const noticeAction = ammo?.dataset.ammoAction === 'reload' ? 'Reload' : ammo?.dataset.ammoAction === 'change' ? 'Change Ammo'
    : root.querySelector('.pneuma-self-action-report') ? 'Get Up' : '';
  const plain = !treatment && !noticeAction && !title && !net && !grapple && !root.querySelector('.rollcard, .dice-roll, .pneuma-custom-roll-card, .pneuma-instant-card, .pneuma-injury-card, .pneuma-emp-card, .pneuma-status-cleanup-card');
  if (!title) {
    title = document.createElement('div'); title.className = 'pneuma-card-title';
    const text = document.createElement('h3');
    text.textContent = adHocDamage ? 'Damage Roll' : noticeAction ? 'Taking Action' : net ? root.querySelector('.pneuma-quickhack-heading h3')?.textContent?.trim() || 'Netrunning'
      : grapple ? rail.querySelector('.pneuma-rail-action')?.textContent?.trim() || 'Grapple'
      : root.querySelector('.dice-roll, .rollcard') ? 'Roll' : 'Chat';
    title.append(text);
  }
  const nativeKind = Array.from(title.querySelectorAll<HTMLElement>('.text-small, .rollcard-subtitle > *, span, div'))
    .find(node => !node.children.length && /^(skill|stat|role ability|initiative)$/i.test(node.textContent?.trim() ?? ''));
  const subtitle = nativeKind?.textContent?.trim() || title.querySelector('.rollcard-subtitle-center')?.textContent?.trim() || '';
  const skill = !net && !grapple && !root.querySelector('.pneuma-exchange-header, .pneuma-aoe-card')
    && !title.querySelector('[data-action="rollDamage"]') && (recovery || /skill/i.test(subtitle));
  const independent = !net && !grapple && !root.querySelector('.pneuma-exchange-header, .pneuma-aoe-card, .pneuma-scene-effect-card') && !title.querySelector('[data-action="rollDamage"]');
  const kindText = subtitle || title.textContent || '';
  const stat = independent && /\bstat\b/i.test(kindText);
  const role = independent && /role\s*ability|roleAbility/i.test(kindText);
  const initiative = independent && /initiative/i.test(kindText);
  const critical = independent && (!!root.querySelector('.pneuma-manual-card[data-manual-kind="critical"]') || /critical\s+injur/i.test(title.textContent ?? ''));
  // D6 is also used by injury tables; dice shape is not an action type.
  const damage = !!adHocDamage || independent && !critical && !skill && !stat && !role && !initiative && /\bdamage\b/i.test(kindText);
  const generic = independent && !treatment && !noticeAction && !critical && !skill && !stat && !role && !initiative && !damage && !plain;
  root.classList.toggle('pneuma-plain-chat', plain);
  if (skill || stat || role) header.classList.add('pneuma-heading-check');
  if (nativeKind && (skill || stat || role || initiative)) nativeKind.classList.add('pneuma-relocated-heading');
  if (initiative) header.classList.add('pneuma-heading-initiative');
  header.classList.add(net || root.classList.contains('pvt-netspace') ? 'pneuma-heading-net' : skill ? 'pneuma-heading-skill' : title.classList.contains('pneuma-card-title') ? 'pneuma-heading-plain' : 'pneuma-heading-attack');
  if (skill) {
    const action = rail.querySelector('.pneuma-rail-action');
    if (action) action.textContent = 'Skill';
  }
  let action = rail.querySelector<HTMLElement>('.pneuma-rail-action');
  if (!action) {
    action = document.createElement('span'); action.className = 'pneuma-rail-action';
    action.textContent = skill ? 'Skill' : net ? 'Netrunning' : root.querySelector('.dice-roll, .rollcard') ? 'Roll' : 'Chat';
  }
  if (skill || stat || role || initiative || damage) action.textContent = skill ? 'Skill' : stat ? 'Stat' : role ? 'Role Ability' : initiative ? 'Initiative' : 'Suppression';
  if (root.querySelector('.pneuma-scene-effect-card')) action.textContent = 'Hazard';
  if (noticeAction) action.textContent = noticeAction;
  if (critical) action.textContent = 'Critical Injury';
  if (treatment) action.textContent = 'Treatment';
  if (adHocDamage) {
    action.textContent = 'Damage';
    root.classList.add('pneuma-adhoc-damage');
    const originalTitle = adHocDamage.querySelector<HTMLElement>(':scope > h3');
    if (originalTitle) { title.title = originalTitle.textContent?.trim() ?? ''; originalTitle.classList.add('pneuma-relocated-heading'); }
  }
  const portrait = rail.querySelector('.pneuma-chat-portrait');
  const identity = rail.querySelector('.pneuma-chat-identity');
  const target = rail.querySelector('.pneuma-exchange-defender');
  const targetPortrait = rail.querySelector('.pneuma-exchange-defender-image');
  if (portrait) rail.append(portrait);
  if (identity) rail.append(identity);
  if (!plain && !generic) rail.append(action);
  else action.remove();
  if (target) { rail.append(target); if (targetPortrait) rail.append(targetPortrait); }

  if (critical) arrangeCriticalResult(root, title);
  title.classList.add('pneuma-action-header', 'pneuma-silhouette-header');
  const label = title.querySelector<HTMLElement>('.pneuma-exchange-weapon, .pneuma-attack-name, .text-normal, h3');
  if (label) {
    if (recovery) {
      const dv = label.textContent?.match(/\bDV\s*\d+/i)?.[0];
      label.textContent = 'Martial Arts Recovery';
      if (dv) { const detail = document.createElement('div'); detail.className = 'pneuma-check-dv'; detail.textContent = dv; label.after(detail); }
    }
    if (generic && label.textContent?.trim() === 'Roll') label.textContent = '';
    label.classList.add('pneuma-exchange-weapon');
    if (!label.querySelector('.pneuma-exchange-weapon-image')) {
      const symbol = document.createElement('i');
      symbol.className = `fas ${net ? 'fa-microchip' : initiative ? 'fa-crosshairs' : grapple ? 'fa-hand-rock' : skill || stat || role ? 'fa-bullseye' : root.querySelector('.dice-roll, .rollcard') ? 'fa-dice-d20' : 'fa-comment-alt'} pneuma-header-symbol`;
      symbol.setAttribute('aria-hidden', 'true'); label.append(symbol);
    }
  }
  root.querySelector('.message-content')?.before(header);
  header.append(rail);
  if (!plain) header.append(title);
  root.classList.add('pneuma-unified-header');
}

/** Keep native injury links/controls, but separate table title from its result. */
function arrangeCriticalResult(root: HTMLElement, title: HTMLElement): void {
  const body = root.querySelector<HTMLElement>('.message-content');
  if (!body) return;
  const nativeHeader = root.querySelector<HTMLElement>('.pneuma-manual-card[data-manual-kind="critical"] .rollcard-top') ?? title;
  const category = (nativeHeader.textContent ?? '').match(/critical\s+injur(?:y|ies)\s*\(?(body|head)\)?/i)
    ?? (body.textContent ?? '').match(/critical\s+injur(?:y|ies)\s*\(?(body|head)\)?/i);
  const heading = document.createElement('h3');
  heading.textContent = category ? `Critical Injury (${category[1]!.toLowerCase() === 'head' ? 'Head' : 'Body'})` : 'Critical Injury';
  const result = document.createElement('section'); result.className = 'pneuma-critical-result';
  // A repeated plain injury name is already present in the native result body.
  const bodyCopy = body.cloneNode(true) as HTMLElement;
  bodyCopy.querySelectorAll('.rollcard-top').forEach(node => node.remove());
  const existing = bodyCopy.textContent ?? '';
  for (const leaf of Array.from(nativeHeader.querySelectorAll<HTMLElement>('*'))) {
    if (leaf.children.length || leaf.matches('a, button, img, input, i') || leaf.closest('a, button')) continue;
    const text = leaf.textContent?.trim() ?? '';
    if (/^critical\s+injur(?:y|ies)(?:\s*\((?:body|head)\))?$/i.test(text) || (text && existing.includes(text))) leaf.remove();
  }
  while (nativeHeader.firstChild) result.append(nativeHeader.firstChild);
  title.replaceChildren(heading);
  if (nativeHeader !== title) nativeHeader.remove();
  const roll = body.querySelector('.d6-rollcard-data, .generic-rollcard-data, .dice-roll');
  if (result.textContent?.trim() || result.querySelector('a, button, img')) {
    if (roll) roll.after(result); else body.append(result);
  }
}

/** Visual Tools-only adapters for published Combat Tools markup. Names come
 * from rendered headings, never concealed actor documents. Preserve controls
 * and outcome/rules text; only the action/participant heading is relocated. */
function arrangeRailAction(root: HTMLElement, message?: ChatMessage): void {
  const rail = root.querySelector('.pneuma-participant-rail');
  const identity = rail?.querySelector('.pneuma-chat-identity');
  if (!rail || !identity) return;
  const setName = (text: string) => {
    let name = identity.querySelector<HTMLElement>('.message-sender, .pneuma-exchange-attacker');
    if (!name) { name = document.createElement('span'); name.className = 'pneuma-exchange-attacker'; identity.append(name); }
    name.textContent = text;
  };
  const setAction = (text: string) => {
    let action = rail.querySelector<HTMLElement>('.pneuma-rail-action');
    if (!action) { action = document.createElement('span'); action.className = 'pneuma-rail-action'; identity.after(action); }
    action.textContent = text;
  };
  const setTarget = (text: string) => {
    let target = rail.querySelector<HTMLElement>('.pneuma-exchange-defender');
    if (!target) { target = document.createElement('span'); target.className = 'pneuma-exchange-defender'; rail.append(target); }
    target.textContent = text;
  };
  const patient = root.querySelector<HTMLElement>('.pneuma-treatment-patient');
  if (patient && message?.visible && message.isContentVisible !== false && (!message.blind || game.user!.isGM)) {
    const medical = (message.flags as Record<string, {medicalParticipants?: {attackerName?: string; defenderName?: string}}> | undefined)?.['pneuma-combattools']?.medicalParticipants;
    const names = patient.textContent?.trim().match(/^(.+?)\s*→\s*Treatment\s*→\s*(.+)$/);
    const source = medical?.attackerName ?? names?.[1], target = medical?.defenderName ?? names?.[2];
    if (typeof source === 'string' && source.trim() && typeof target === 'string' && target.trim()) {
      setName(source); setAction('Treatment'); setTarget(target);
      patient.classList.add('pneuma-relocated-heading');
      root.classList.add('pneuma-treatment-rail');
      return;
    }
  }
  const grappleHeading = root.querySelector<HTMLElement>('.pneuma-grapple-card > .rollcard > .rollcard-top');
  const grapple = grappleHeading?.textContent?.trim().match(/^(Grab|Break Grapple|Release|Choke|Throw):\s*(.+?)\s*→\s*(.+)$/);
  if (grapple) {
    setName(grapple[2]!);
    setAction(grapple[1]!);
    setTarget(grapple[3]!); grappleHeading!.classList.add('pneuma-relocated-heading');
    return;
  }
  const participants = root.querySelector<HTMLElement>('.pneuma-quickhack-participants');
  if (participants) {
    const names = participants.textContent?.trim().match(/^(.+?)\s*→\s*(.+)$/);
    const heading = root.querySelector<HTMLElement>('.pneuma-quickhack-heading h3');
    if (names && heading) {
      setName(names[1]!); setTarget(names[2]!); setAction(heading.textContent?.trim() ?? '');
      participants.classList.add('pneuma-relocated-heading'); heading.classList.add('pneuma-relocated-heading');
      // The moved outer heading can be empty; its divider is no longer needed.
      root.querySelector('.pneuma-chat-action')?.classList.add('pneuma-relocated-heading');
      return;
    }
  }
  const flags = (message?.flags as Record<string, {aoe?: {kind?: string; exchange?: {thrownSource?: unknown}}}> | undefined)?.['pneuma-combattools'];
  const aoe = flags?.aoe;
  const heading = root.querySelector<HTMLElement>('.pneuma-chat-action');
  if ((root.matches('.pneuma-chat-type-aoe') || root.querySelector('.pneuma-aoe-card'))) {
    const title = heading?.textContent?.trim() ?? '';
    if (aoe?.exchange?.thrownSource && /grenade/i.test(title)) {
      setAction('Throw'); setTarget('Grenade');
      const name = heading?.querySelector<HTMLElement>('.pneuma-attack-name');
      if (name) {
        const detail = name.textContent?.replace(/\bgrenade\b/i, '').replace(/^\s*[—–:·-]\s*|\s*[—–:·-]\s*$/g, '').trim() ?? '';
        const art = name.querySelector('.pneuma-exchange-weapon-image');
        name.textContent = detail || 'Grenade';
        if (art) name.prepend(art);
      }
    } else if (aoe?.kind === 'suppression') setAction('Suppress');
    else setAction('Attack');
  } else if (root.matches('.pneuma-chat-type-exchange') || root.querySelector('.pneuma-exchange-header')) {
    if (!root.classList.contains('pvt-netspace')) setAction('Attack');
    else {
      const header=(message?.flags as Record<string,{header?:{action?:string;defenseLabel?:string}}>)?.['pneuma-nettools']?.header;
      const action=header?.action;
      setAction(action || 'NetSpace');
      if (action) {
        const target=rail.querySelector<HTMLElement>('.pneuma-exchange-defender');
        const check=header?.defenseLabel;
        if (target && check) {
          const name=document.createElement('span');
          name.className='pvt-net-target';
          name.textContent=target.textContent;
          const label=document.createElement('small');
          label.className='pvt-net-check';
          label.textContent=' ('+check+')';
          target.replaceChildren(name,label);
          root.querySelector('.pnt-check-dv')?.classList.add('pneuma-relocated-heading');
        }
        // Watcher rolls keep their individual headings. Never hide interactive controls.
        for (const section of Array.from(root.querySelectorAll('.pneuma-chat-section-attack, .pneuma-chat-section-evade'))) {
          if (section.classList.contains('pneuma-chat-section-evade') && !(target && check)) continue;
          for (const heading of Array.from(section.querySelectorAll('.rollcard-top, .pneuma-resolution-label'))) {
            if (!heading.querySelector('button,a,input,[data-action],[data-visible-element]')) heading.classList.add('pneuma-relocated-heading');
          }
        }
      }
    }
  } else {
    const subtitle = heading?.querySelector<HTMLElement>('.rollcard-subtitle-center');
    if (subtitle && !subtitle.querySelector('a, button') && subtitle.textContent?.trim()) {
      setAction(subtitle.textContent.trim()); subtitle.classList.add('pneuma-relocated-heading');
    }
  }
  // Initial attack labels duplicate the rail verb. Keep weapon/ammunition,
  // defensive skill labels, pending-state messages and all outcome text.
  root.querySelectorAll<HTMLElement>('.pneuma-attack-result .rollcard-subtitle-center, :is(.pneuma-chat-section-attack, .pneuma-resolution-attack) .rollcard-subtitle-center, .pneuma-resolution-attack-label').forEach(label => {
    if (label.textContent?.trim() === 'Attack' && !label.querySelector('a, button')) label.classList.add('pneuma-relocated-heading');
  });
}
let popup: HTMLElement | undefined;
let owner: HTMLElement | undefined;
let listening = false;
let damageDiceObserver: ResizeObserver | undefined;
const observedCards = new WeakMap<HTMLElement, MutationObserver>();
const queuedCards = new WeakSet<HTMLElement>();
const diceLayouts = new WeakMap<HTMLElement, {width: number; compact: boolean; dice: HTMLImageElement[]}>();
const observedDice = new WeakSet<HTMLElement>();
const installedPopoverTriggers = new WeakSet<HTMLElement>();
/** Balance rows rather than letting flex-wrap leave a single die on its own.
 * Use available width; smaller areas retain balanced rows. */
function balanceDamageDice(group: HTMLElement): void {
  const dice = Array.from(group.children).filter((node): node is HTMLImageElement => node instanceof HTMLImageElement);
  if (!dice.length) return;
  const compact = !!group.closest(".pneuma-skin-compact");
  if (group.style.width) group.style.removeProperty("width");
  if (compact) return; // Compact faces share one responsive row in CSS.
  const width = group.clientWidth;
  if (!dice.length || !width) return;
  const previous = diceLayouts.get(group);
  if (previous?.width === width && previous.compact === compact && previous.dice.length === dice.length
    && previous.dice.every((die, index) => die === dice[index])) return;
  diceLayouts.set(group, {width, compact, dice});
  const capacity = Math.max(1, Math.floor((width + 2) / 46));
  const rows = Math.ceil(dice.length / capacity);
  const perRow = Math.floor(dice.length / rows), extra = dice.length % rows;
  const columns = perRow + (extra ? 1 : 0);
  const size = Math.min(48, (width - (columns - 1) * 4) / columns);
  const trackSize = size;
  group.style.setProperty('--pvt-damage-size', `${size}px`);
  group.style.gridTemplateColumns = `repeat(${columns * 2}, ${trackSize / 2}px)`;
  // Half-width tracks allow odd short rows to be centered exactly.
  group.style.columnGap = '0px';
  let index = 0;
  for (let row = 0; row < rows; row++) {
    const count = perRow + (row < extra ? 1 : 0);
    for (let col = 0; col < count; col++) {
      const die = dice[index++]!;
      die.style.gridRow = String(row + 1);
      die.style.gridColumn = `${columns - count + 1 + col * 2} / span 2`;
    }
  }
}
function closePopup(): void { popup?.remove(); popup = undefined; owner?.removeAttribute('aria-describedby'); owner = undefined; }

/** Decode Foundry's saved result only on demand. Keep the source outside the chat DOM. */
function savedRollOpener(trigger: HTMLElement, display: (details: HTMLElement) => void) {
  let cached: {data: string; details: Promise<HTMLElement>; failed?: boolean} | undefined;
  let latest = 0;
  return (activate = false): boolean => {
    const data = trigger.dataset.roll;
    if (!data || (cached?.data === data && cached.failed)) return false;
    if (cached?.data !== data) {
      try {
        const roll = Roll.fromJSON(decodeURIComponent(data));
        cached = {data, details: roll.getTooltip().then(html => {
          const source = document.createElement('div');
          const formula = document.createElement('div'); formula.textContent = roll.formula;
          const rendered = document.createElement('div'); rendered.innerHTML = html;
          source.append(formula, rendered);
          return source;
        })};
      } catch { return false; }
    }
    const entry = cached;
    const request = ++latest;
    closePopup(); owner = trigger;
    const stillOpen = () => request === latest && owner === trigger && trigger.isConnected && trigger.dataset.roll === data;
    void entry.details.then(details => {
      if (stillOpen()) display(details);
    }, () => {
      entry.failed = true;
      if (stillOpen()) {
        closePopup();
        if (activate) trigger.click(); // Let Foundry handle the original activation.
      }
    });
    return true;
  };
}
/** Works while Foundry's render hook still owns a detached message element. */
function isShown(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (node.hasAttribute('hidden') || node.classList.contains('hide') || node.classList.contains('pneuma-popover-source')
      || getComputedStyle(node).display === 'none' || getComputedStyle(node).visibility === 'hidden') return false;
    if (node instanceof HTMLDetailsElement && !node.open && !node.querySelector('summary')?.contains(element)) return false;
  }
  return true;
}
/** Compact only already-rendered results; never reconstruct hidden roll data. */
function arrangeMiniResults(root: HTMLElement): void {
  // Published receipt notes follow their native card. Keep each note with its
  // recipient while preserving the actual receipt and actionable descendants.
  for (const receipt of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-damage-applied'))) {
    while (receipt.nextElementSibling?.matches('.pneuma-cover-up-damage, .pneuma-injury-damage')) {
      receipt.append(receipt.nextElementSibling);
    }
    const breakdown = receipt.querySelector('.pneuma-applied-details, .d6-data-details');
    if (breakdown) receipt.querySelectorAll(':scope > .pneuma-cover-up-damage').forEach(note => breakdown.append(note));
    const undo=receipt.querySelector<HTMLElement>(':is(.pneuma-chat-button-reverse-damage, [data-action="reverseDamage"])');
    if(undo){
      undo.title ||= 'Reverse damage';undo.classList.add('pneuma-damage-undo');
      const row=receipt.querySelector('.pneuma-damage-applied-row');
      if(row&&undo.parentElement!==row)row.append(undo);
    }
  }
  const row = (label: HTMLElement, result: HTMLElement, color?: string) => {
    const wrapper = document.createElement('div'); wrapper.className = 'pneuma-mini-result-row';
    result.before(wrapper); wrapper.append(label, result);
    if (color) result.style.setProperty('--pvt-mini-color', color);
    return wrapper;
  };
  for (const effect of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-instant-effect'))) {
    if (effect.dataset.pvtMini || effect.classList.contains('pneuma-aoe-inline-effect')) continue;
    effect.dataset.pvtMini = 'true';
    const heading = effect.querySelector<HTMLElement>(':scope > strong');
    const rolls = Array.from(effect.querySelectorAll<HTMLElement>(':scope > .pneuma-inline-roll, :scope > strong + strong, :scope > .pneuma-instant-damage > .pneuma-inline-roll'));
    for (const roll of rolls) {
      const summary = roll.querySelector('summary');
      const isDamage = summary?.getAttribute('aria-label')?.startsWith('Damage roll');
      if (isDamage) {
        const label = roll.previousElementSibling;
        if (!(label instanceof HTMLElement) || label.textContent?.trim() !== 'Damage') continue;
        // The applied receipt belongs with damage, including armor interaction.
        const receipt = effect.querySelector<HTMLElement>(':scope > span');
        if (effect.dataset.state === 'applied' && receipt && receipt !== label) {
          roll.querySelector('.pneuma-inline-roll-details')?.prepend(receipt);
        }
        const details = roll.querySelector('.pneuma-inline-roll-details');
        if (details) {
          const spacer = document.createElement('span');
          row(spacer, roll); details.prepend(label);
        } else row(label, roll);
      } else if (heading) {
        if (!summary) roll.classList.add('pneuma-mini-value');
        if (summary) summary.dataset.pvtRollLabel = summary.getAttribute('aria-label') || 'Resist';
        const state = effect.dataset.state;
        row(heading, roll, state === 'resisted' ? 'var(--pvt-success, #20ee79)' : ['failed', 'applied', 'applying', 'review'].includes(state ?? '') ? 'var(--pvt-failure, #ff354d)' : undefined);
      }
    }
    const resistance = effect.querySelector('.pneuma-mini-result-row .pneuma-inline-roll-details');
    if (resistance && ['resisted', 'applied', 'skipped'].includes(effect.dataset.state ?? '')) {
      for (const note of Array.from(effect.querySelectorAll(':scope > span:not([class])'))) resistance.append(note);
    }
  }
  for (const response of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-aoe-response'))) {
    const roll = response.querySelector<HTMLElement>(':scope > .pneuma-inline-roll, :scope > strong');
    if (!roll) continue;
    if (roll.tagName === 'STRONG') roll.classList.add('pneuma-mini-value');
    const label = document.createElement('span');
    label.textContent = roll.querySelector('summary')?.getAttribute('aria-label')?.split(' — ')[0] || 'Defense';
    const state = response.closest<HTMLElement>('.pneuma-aoe-target')?.dataset.state;
    const wrapper = row(label, roll, state === 'miss' ? 'var(--pvt-success, #20ee79)' : state === 'hit' ? 'var(--pvt-failure, #ff354d)' : undefined);
    response.after(wrapper);
  }
  for (const applied of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-damage-applied-row'))) {
    if (applied.dataset.pvtMini || applied.closest('.pneuma-aoe-resolution-target')) continue;
    applied.dataset.pvtMini = 'true';
    const total = applied.querySelector<HTMLElement>('.pneuma-applied-number');
    if (!total) continue;
    const label = document.createElement('span');
    const parts='.pneuma-applied-name, .pneuma-applied-location';
    for (const part of Array.from(applied.querySelectorAll(parts))) {
      if (label.childNodes.length) label.append(' · ');
      label.append(part);
    }
    if (!label.childNodes.length) label.textContent = 'Damage';
    applied.prepend(label); applied.classList.add('pneuma-mini-result-row');
  }
}

/** CPR saves the individual modifiers as BR-separated text on its subtotal. */
function groupRollDetails(copy: HTMLElement, table: HTMLTableElement): void {
  const base: string[] = [];
  const modifiers: string[] = [];
  const expanded: string[] = [];
  for (const region of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('[class]'))]) {
    if (!Array.from(region.classList).some(name => name.endsWith('-data-details'))) continue;
    for (const row of Array.from(region.children)) {
      if (!row.matches('.text-normal, .text-small')) continue;
      const tooltip = row.getAttribute('data-tooltip');
      if (tooltip?.trim()) {
        expanded.push(...tooltip.split(/<br\s*\/?\s*>/i).map(line => line.trim()).filter(Boolean));
      } else {
        const rows = row.matches('.text-nowrap') ? modifiers : base;
        rows.push(row.textContent?.trim() ?? '');
      }
      row.remove();
    }
  }
  modifiers.push(...expanded);
  for (const [heading, entries] of [['Base', base], ['Modifiers', modifiers]] as const) {
    if (!entries.length) continue;
    const section = table.createTBody();
    for (const entry of entries) {
      const row = section.insertRow();
      if (section.rows.length === 1) {
        const title = document.createElement('th');
        title.scope = 'rowgroup';
        title.rowSpan = entries.length;
        title.textContent = heading;
        row.append(title);
      }
      const line = entry.replace(/\s+/g, ' ').trim();
      const values = /([+\-\u2212]?\s*\d+(?:\.\d+)?(?:\s*,\s*[+\-\u2212]?\s*\d+(?:\.\d+)?)*)$/.exec(line);
      const label = row.insertCell();
      label.className = 'pvt-roll-item';
      if (!values) {
        label.colSpan = 2;
        label.textContent = line;
        continue;
      }
      const name = line.slice(0, values.index).trim().replace(/:$/, '').trimEnd();
      label.textContent = heading === 'Modifiers' ? name.replace(/\s+\(Attack Bonus\)$/i, '') : name;
      const amount = row.insertCell();
      for (const part of values[0].trim().split(/(\s*,\s*)/)) {
        const value = Number(part.replace(/\s/g, '').replace(/\u2212/g, '-'));
        const span = document.createElement('span');
        span.textContent = part;
        if (heading === 'Modifiers' && value > 0) span.style.color = 'var(--pvt-success)';
        if (heading === 'Modifiers' && value < 0) span.style.color = 'var(--pvt-failure)';
        amount.append(span);
      }
    }
  }
}

function rollSummaryCell(table: HTMLTableElement, heading: string): HTMLTableCellElement {
  const row = table.createTBody().insertRow();
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = heading;
  row.append(label);
  const cell = row.insertCell();
  cell.colSpan = 2;
  return cell;
}

/** Compact only the copied tooltip DOM; saved card breakdowns stay intact. */
function tidyPopoverDetails(copy: HTMLElement): void {
  for (const element of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('*'))]) {
    element.style.removeProperty('text-align');
    if (element.matches('.pneuma-calculation-text, pre')) {
      element.textContent = element.textContent?.split(/\r?\n/).map(line => line.trim()).filter(Boolean).join('\n') ?? '';
    }
  }
  for (const element of Array.from(copy.querySelectorAll('div, p, span, section, header, footer')).reverse()) {
    if (!element.textContent?.trim() && !element.querySelector('img, svg, i, hr')) element.remove();
  }
  const adjacent = (node: Node, direction: 'previousSibling' | 'nextSibling'): Node | null => {
    let sibling = node[direction];
    while (sibling?.nodeType === Node.TEXT_NODE && !sibling.textContent?.trim()) sibling = sibling[direction];
    return sibling;
  };
  const isBlock = (node: Node | null) => node instanceof Element && node.matches('div, p, section, header, footer, ul, ol, hr, h1, h2, h3, h4');
  for (const br of Array.from(copy.querySelectorAll('br'))) {
    const before = adjacent(br, 'previousSibling'), after = adjacent(br, 'nextSibling');
    if (!before || !after || before instanceof HTMLBRElement || after instanceof HTMLBRElement || isBlock(before) || isBlock(after)) br.remove();
  }
}

// Only structures consumed by the formatter can require another formatting pass.
// Unrelated chat badges, clocks and module widgets must not reformat the card.
const lateCardContent=[
  '.rollcard','.dice-roll','.inline-roll','.d10-rollcard-data','.d6-rollcard-data','.generic-rollcard-data',
  '.d6-dice-div','.d10-number-div','.d6-number-div','.generic-number-div','.dice-total',
  '.pneuma-inline-roll','.pneuma-effect-resistance','.pneuma-instant-damage','.pneuma-instant-effect',
  '.pneuma-aoe-response','.pneuma-damage-applied','.pneuma-damage-applied-row','.pneuma-applied-number',
  '.pneuma-resolution-card','.pneuma-aoe-card','.pneuma-scene-effect-card','.pneuma-grapple-card',
  ':is(.pneuma-chat-section-attack, .pneuma-resolution-attack)','.pneuma-attack-result',':is(.pneuma-chat-section-pending, .pneuma-resolution-pending)',':is(.pneuma-chat-section-evade, .pneuma-resolution-evade)',
  '.pneuma-grapple-rolls','.pneuma-quickhack-roll','.pneuma-damage-heading','.pneuma-damage-ammo',
  ':is(.pneuma-chat-section-damage-roll, .pneuma-resolution-damage-roll)',':is(.pneuma-chat-section-damage-apply, .pneuma-resolution-damage-apply)',':is(.pneuma-chat-section-effects, .pneuma-resolution-effects)',
  '.pneuma-damage-result','.pneuma-attached-effects','.pvt-target-controls',':is(.pneuma-chat-button-reverse-damage, [data-action="reverseDamage"])',
].join(',');
function relevantCardChange(record:MutationRecord):boolean {
  const nodes=[...Array.from(record.addedNodes),...Array.from(record.removedNodes)];
  return nodes.some(node=>node instanceof Element&&(node.matches(lateCardContent)||!!node.querySelector(lateCardContent)))
    || record.target instanceof Element&&!!record.target.closest('.d6-dice-div, .pneuma-effect-resistance, .pneuma-instant-damage, .pneuma-aoe-response');
}
export function installRollPopovers(root: HTMLElement): void {
  const finish=globalThis.pneumaPerformance?.work('pneuma-visualtools','chat.format',root.dataset?.messageId);
  try { installRollPopoversContent(root); } finally { finish?.(); }
}
function installRollPopoversContent(root: HTMLElement):void {
  // Saved cards may have the former target-controls disclosure. Keep live
  // controls and their handlers while restoring direct GM actions.
  for (const menu of Array.from(root.querySelectorAll('.pvt-target-controls'))) {
    menu.replaceWith(...Array.from(menu.querySelectorAll('button')));
  }
  arrangeCardSections(root);
  arrangeMiniResults(root);
  arrangeDamageSections(root);
  root.querySelectorAll<HTMLElement>('.pneuma-effect-resistance > strong, .pneuma-instant-damage > strong').forEach(total => {
    total.classList.add('pneuma-mini-value');
  });
  for (const section of Array.from(root.querySelectorAll<HTMLElement>(':is(.pneuma-chat-section-damage-roll, .pneuma-resolution-damage-roll), :is(.pneuma-chat-section-damage-apply, .pneuma-resolution-damage-apply), :is(.pneuma-chat-section-effects, .pneuma-resolution-effects), .pneuma-damage-result, .pneuma-attached-effects'))) {
    if (section.closest('.pvt-section-rail') || section.classList.contains('pvt-section-rail')) continue;
    const heading = section.querySelector<HTMLElement>(':scope > .pneuma-resolution-label, :scope > .pneuma-damage-heading, :scope > h4');
    if (!heading) continue;
    if (section.matches('.pneuma-chat-section-damage-roll, .pneuma-resolution-damage-roll')) heading.textContent = 'Damage';
    else if (section.matches('.pneuma-chat-section-damage-apply, .pneuma-resolution-damage-apply')) heading.textContent = 'Apply';
    section.classList.add('pvt-section-rail'); heading.classList.add('pvt-section-rail-label');
  }
  // MIGRATION: Combat Tools appends effects/application results after render.
  // Observe child-list changes only; never modify message documents or combat state.
  if (!observedCards.has(root)) {
    const observer = new MutationObserver(records => {
      if (queuedCards.has(root) || !records.some(relevantCardChange)) return;
      queuedCards.add(root);
      requestAnimationFrame(() => {
        queuedCards.delete(root);
        if(!root.isConnected){observer.disconnect();observedCards.delete(root);return;}
        // Our own formatting must not schedule another whole-card pass.
        observer.disconnect();
        try { installRollPopovers(root); }
        finally { observer.observe(root, {childList: true, subtree: true}); }
      });
    });
    observedCards.set(root, observer);
    observer.observe(root, {childList: true, subtree: true});
  }
  damageDiceObserver ??= new ResizeObserver(entries => {
    const finish = globalThis.pneumaPerformance?.work('pneuma-visualtools','chat.diceResize');
    for (const entry of entries) {
      if (!entry.target.isConnected) { damageDiceObserver!.unobserve(entry.target); observedDice.delete(entry.target as HTMLElement); continue; }
      balanceDamageDice(entry.target as HTMLElement);
    }
    finish?.();
  });
  root.querySelectorAll<HTMLElement>('.d6-dice-div').forEach(group => {
    group.classList.add('pneuma-balanced-dice'); balanceDamageDice(group);
    if (!observedDice.has(group)) { observedDice.add(group); damageDiceObserver!.observe(group); }
  });
  if (!listening) {
    listening = true;
    window.addEventListener('scroll', closePopup, {capture: true, passive: true});
    window.addEventListener('resize', closePopup);
  }
  for (const trigger of Array.from(root.querySelectorAll<HTMLElement>('.d10-number-div, .d6-number-div, .generic-number-div, .dice-total, .pneuma-applied-number, .pneuma-mini-value, .pneuma-inline-roll > summary, .inline-roll.inline-result[data-roll]'))) {
    const inline = trigger.closest('.pneuma-inline-roll');
    // The summary owns the entire compact roll; ignore its concealed totals.
    if (inline && trigger.tagName !== 'SUMMARY') continue;
    const effect = trigger.closest('.pneuma-instant-effect');
    const isEffectDamage = !!trigger.closest('.pneuma-instant-damage') || (trigger.dataset.pvtRollLabel || trigger.getAttribute('aria-label') || '').startsWith('Damage roll');
    if (effect) {
      trigger.classList.add(isEffectDamage ? 'pvt-effect-damage-total' : 'pvt-effect-resist-total');
      if (!trigger.querySelector(':scope > .pvt-effect-roll-icon')) {
        const icon = document.createElement('i');
        icon.className = `pvt-effect-roll-icon fas ${isEffectDamage ? 'fa-droplet' : 'fa-shield-halved'}`;
        icon.setAttribute('aria-hidden', 'true'); trigger.prepend(icon);
      }
    }
    // Existing handlers read their live DOM when opened; no detail lookup is needed again.
    if (installedPopoverTriggers.has(trigger)) continue;
    const scope = inline ?? trigger.closest('.d10-rollcard-data, .d6-rollcard-data, .generic-rollcard-data, .dice-roll, .pneuma-damage-applied, .pneuma-instant-effect, .cpr-block');
    const disclosure = trigger.matches('[data-visible-element]') ? trigger : trigger.querySelector<HTMLElement>('[data-visible-element]');
    const detailClass = disclosure?.dataset.visibleElement;
    // Follow the actual disclosure contract, including uniquely scoped defense
    // and applied-damage classes, without interpolating untrusted CSS selectors.
    const linkedDetails = detailClass ? Array.from(scope?.querySelectorAll<HTMLElement>('[class]') ?? []).find(el => el.classList.contains(detailClass)) : undefined;
    const controlledId = trigger.getAttribute('aria-controls');
    const controlledDetails = controlledId ? Array.from(root.querySelectorAll<HTMLElement>('[id]')).find(el => el.id === controlledId) : undefined;
    const savedRoll = trigger.matches('.inline-roll.inline-result[data-roll]');
    let details = savedRoll ? undefined : inline?.querySelector<HTMLElement>('.pneuma-inline-roll-details') ?? controlledDetails
      ?? linkedDetails ?? scope?.querySelector<HTMLElement>('.d10-data-details, .d6-data-details, .generic-data-details, .pneuma-applied-details, .dice-tooltip');
    // Combat Tools uses the same DOM marker for native click disclosures.
    // Only this adapter's actual listener registration proves a hover exists.
    if (!details && !savedRoll) {
      details = document.createElement('div');
      details.textContent = trigger.getAttribute('aria-label') || `Roll total: ${trigger.textContent?.trim()}`;
      details.className = 'pneuma-popover-source'; trigger.after(details);
    }
    // Keep native undo actionable outside the now-hover-only breakdown.
    const undo = details?.querySelector<HTMLElement>(':is(.pneuma-chat-button-reverse-damage, [data-action="reverseDamage"])');
    if (undo) {
      undo.title ||= 'Reverse damage'; undo.classList.add('pneuma-damage-undo');
      if (trigger.classList.contains('pneuma-applied-number')) trigger.parentElement?.append(undo);
      else scope?.append(undo);
    }
    const dice = scope?.querySelector<HTMLElement>('.d10-dice-div, .d6-dice-div, .generic-dice-div');
    // Every saved total remains inspectable, including base rolls without modifiers.
    const rollLabel = trigger.dataset.pvtRollLabel || trigger.getAttribute('aria-label') || (effect ? isEffectDamage ? 'Damage roll' : 'Resistance roll' : undefined);
    installedPopoverTriggers.add(trigger);
    trigger.dataset.pvtPopover = 'true'; trigger.tabIndex = 0; trigger.removeAttribute('title');
    trigger.setAttribute('aria-label', `Roll ${trigger.textContent?.trim()}. Show roll details`);
    if (details && !isShown(details)) details.classList.add('pneuma-popover-source');
    if (inline instanceof HTMLDetailsElement) inline.open = false;
    const display = (details: HTMLElement) => {
      const finish = globalThis.pneumaPerformance?.work('pneuma-visualtools','chat.hover',root.dataset.messageId);
      closePopup(); owner = trigger;
      popup = document.createElement('div'); popup.id = 'pneuma-roll-popover'; popup.setAttribute('role', 'tooltip');
      popup.className = 'pneuma-roll-popover';
      // Popup lives under body, outside card selectors. Carry the active palette
      // explicitly; standalone popup CSS owns its compact native-roll surfaces.
      const cardStyle = getComputedStyle(root);
      for (const key of ['--pvt-bg', '--pvt-panel', '--pvt-ink', '--pvt-muted', '--pvt-line', '--pvt-accent', '--pvt-success', '--pvt-failure', '--cpr-text-chat-success', '--cpr-text-chat-failure']) popup.style.setProperty(key, cardStyle.getPropertyValue(key));
      popup.style.fontFamily = cardStyle.fontFamily;
      const effectName = effect?.querySelector(':scope > strong, :scope > .pneuma-mini-result-row > strong:not(.pneuma-mini-value)')?.textContent?.trim();
      const shortRollLabel = rollLabel?.replace(/\s*[—.]?\s*show roll details.*$/i, '').trim();
      const description = trigger.matches('.pneuma-applied-number') ? 'Applied damage'
        : effect ? `${effectName ? effectName + ' — ' : ''}${isEffectDamage ? 'Damage' : 'Resistance'}`
        : shortRollLabel
          || (trigger.closest(':is(.pneuma-chat-section-evade, .pneuma-resolution-evade), .pneuma-defense-result') ? 'Evasion roll'
            : trigger.matches('.d6-number-div') ? 'Damage roll' : 'Roll details');
      if (description.toLowerCase() !== 'roll details') {
        const label = document.createElement('div');
        label.className = 'pneuma-popover-heading';
        label.textContent = description;
        popup.append(label);
      }
      const body = document.createElement('div'); body.className = 'pneuma-popover-body'; popup.append(body);
      if (effect && !isEffectDamage && shortRollLabel && !/^Resistance roll$/i.test(shortRollLabel) && !details.textContent?.includes(shortRollLabel)) {
        const skill = document.createElement('div'); skill.textContent = shortRollLabel; body.append(skill);
      }
      const copy = details.cloneNode(true) as HTMLElement; copy.classList.remove('pneuma-popover-source');
      if (details.dataset.pneumaRollHtml) copy.innerHTML = details.dataset.pneumaRollHtml;
      renderTooltipDice(copy);
      copy.querySelectorAll('.d10-number-div, .d6-number-div, .generic-number-div, .dice-total, .rollcard-top').forEach(el => el.remove());
      for (const el of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('*'))]) {
        el.removeAttribute('id'); el.classList.remove('hide'); el.hidden = false;
        if (el.style.display === 'none') el.style.removeProperty('display');
        el.removeAttribute('data-action');
      }
      const table = document.createElement('table');
      table.className = 'pvt-roll-table';
      body.append(table);
      groupRollDetails(copy, table);
      tidyPopoverDetails(copy);
      const savedDice = copy.querySelector('.d10-dice-div, .d6-dice-div, .generic-dice-div, .dice-rolls, .pvt-tooltip-faces');
      const rollCell = rollSummaryCell(table, trigger.matches('.pneuma-applied-number') ? 'Details' : 'Roll');
      if (!savedDice && dice && !inline) {
        const faces = (dice.querySelector('.pvt-dice-view') ?? dice).cloneNode(true) as HTMLElement;
        faces.classList.remove('hide');
        faces.hidden = false;
        faces.style.removeProperty('display');
        const textPair = isShown(dice) && !!faces.querySelector('.pvt-die-operator, .fa-plus, .fa-minus');
        if (isShown(dice)) {
          // The faces are visible on the card. Repeat their values as text in the breakdown.
          for (const image of Array.from(faces.querySelectorAll<HTMLImageElement>('img'))) {
            const path = image.dataset.pvtDieOriginal || image.getAttribute('src') || '';
            const face = /\/d(?:6|10)_(\d+)(?:_|\.)/.exec(path)?.[1];
            if (face) image.replaceWith(document.createTextNode(' ' + face + ' '));
          }
          for (const icon of Array.from(faces.querySelectorAll('.fa-plus, .fa-minus'))) {
            icon.replaceWith(document.createTextNode(icon.classList.contains('fa-minus') ? ' − ' : ' + '));
          }
        }
        if (textPair && !faces.querySelector('img')) {
          // A text expression must not inherit the overlapping die-art grid.
          const expression = document.createElement('span');
          expression.className = 'pvt-roll-expression';
          expression.textContent = faces.textContent?.trim().replace(/\s+/g, ' ') ?? '';
          rollCell.append(expression);
        } else rollCell.append(faces);
      }
      rollCell.append(copy);
      const crit = trigger.querySelector<HTMLElement>(':scope > .pneuma-critical-bonus')?.dataset.label;
      if (crit?.startsWith('Crit ')) {
        const row = rollCell.closest('tbody')!.insertRow();
        const heading = document.createElement('th');
        heading.scope = 'row';
        heading.textContent = 'Crit';
        row.append(heading);
        const amount = row.insertCell();
        amount.colSpan = rollCell.colSpan;
        amount.textContent = crit.slice('Crit '.length);
      }
      const total = rollSummaryCell(table, 'Total');
      total.textContent = trigger.textContent?.trim() ?? '';
      total.parentElement?.classList.add('pneuma-popover-total');
      for (const section of Array.from(table.tBodies).slice(1)) {
        const cell = section.insertRow(0).insertCell();
        cell.className = 'pvt-roll-divider';
        cell.colSpan = 3;
        cell.append(document.createElement('hr'));
      }
      document.body.append(popup); trigger.setAttribute('aria-describedby', popup.id);
      const rect = trigger.getBoundingClientRect(); const box = popup.getBoundingClientRect();
      popup.style.left = `${Math.max(8, Math.min(rect.right - box.width, innerWidth - box.width - 8))}px`;
      popup.style.top = `${Math.max(8, Math.min(rect.top - box.height - 8, innerHeight - box.height - 8))}px`;
      finish?.();
    };
    const show = savedRoll ? savedRollOpener(trigger, display) : () => { display(details!); return true; };
    trigger.addEventListener('mouseenter', () => show()); trigger.addEventListener('focus', () => show());
    trigger.addEventListener('mouseleave', closePopup); trigger.addEventListener('blur', closePopup);
    trigger.addEventListener('click', event => { if (show(true)) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    trigger.addEventListener('keydown', event => {
      if (event.key === 'Escape') closePopup();
      if ((event.key === 'Enter' || event.key === ' ') && show(true)) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
  }
}

/** Retain native controls and calculations while compacting completed sections. */
export function arrangeDamageSections(root: HTMLElement): void {
  const compact = root.classList.contains("pneuma-skin-compact");
  for (const section of Array.from(root.querySelectorAll<HTMLElement>(':is(.pneuma-chat-section-damage-roll, .pneuma-resolution-damage-roll)'))) {
    const sectionLabel = section.querySelector<HTMLElement>(':scope > .pneuma-resolution-label');
    const sectionBody = section.querySelector<HTMLElement>(':scope > .pneuma-resolution-body');
    if (compact) {
      section.classList.remove("pvt-damage-collapsed");
      section.querySelector(":scope > .pvt-damage-toggle")?.remove();
    }
    if (!compact && sectionLabel && sectionBody && !section.querySelector(':scope > .pvt-damage-toggle')) {
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'pvt-damage-toggle';
      toggle.textContent = '▾';
      toggle.setAttribute('aria-expanded', 'true'); toggle.title = 'Collapse damage roll';
      toggle.setAttribute('aria-label', toggle.title);
      section.append(toggle);
      toggle.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation(); closePopup();
        const collapsed = section.classList.toggle('pvt-damage-collapsed');
        toggle.setAttribute('aria-expanded', String(!collapsed));
        toggle.title = collapsed ? 'Expand damage roll' : 'Collapse damage roll';
        toggle.setAttribute('aria-label', toggle.title); toggle.textContent = collapsed ? '▸' : '▾';
      });
    }
    for (const heading of Array.from(section.querySelectorAll<HTMLElement>('.pneuma-damage-heading'))) {
      const ammo = heading.querySelector<HTMLElement>('.pneuma-damage-ammo');
      const body = section.querySelector<HTMLElement>('.pneuma-resolution-damage-roll-body, .pneuma-resolution-body') ?? section;
      let footer = body.querySelector<HTMLElement>(':scope > .pvt-damage-footer');
      if (!footer) {
        footer = document.createElement('div'); footer.className = 'pvt-damage-footer'; body.append(footer);
      }
      const picker = body.querySelector(':scope > .pneuma-damage-effects-slot, :scope > .pneuma-aoe-effects-picker');
      if (picker && picker.parentElement !== footer) footer.append(picker);
      if (ammo) {
        ammo.hidden = /^basic$/i.test(ammo.textContent?.trim() ?? '');
        footer.prepend(ammo);
      }
      heading.classList.add('pvt-damage-heading-hidden');
      const top = heading.closest('.rollcard-top');
      if (top && !top.querySelector('button, a')) top.classList.add('pvt-damage-heading-hidden');
    }
    const footer = section.querySelector<HTMLElement>('.pvt-damage-footer');
    const roll = section.querySelector<HTMLElement>('.d6-rollcard-data');
    const ammo = section.querySelector<HTMLElement>('.pneuma-damage-ammo');
    const pencil = section.querySelector<HTMLButtonElement>('button:is(.pneuma-chat-button-edit-damage, .pneuma-modify-damage)');
    let caption = section.querySelector<HTMLElement>('.pvt-damage-caption');
    if (pencil && !caption) {
      caption = document.createElement('div');
      caption.className = 'pvt-damage-caption';
    }
    if (caption && pencil) {
      if (ammo && ammo.parentElement !== caption) caption.prepend(ammo);
      if (pencil.parentElement !== caption) caption.append(pencil);
      if (compact && roll) {
        if (roll.nextElementSibling !== caption) roll.after(caption);
      } else {
        const host = footer ?? section.querySelector('.pneuma-resolution-damage-roll-body, .pneuma-resolution-body') ?? section;
        if (caption.parentElement !== host) host.prepend(caption);
      }
    } else if (ammo && compact && roll && roll.nextElementSibling !== ammo) roll.after(ammo);
    else if (ammo && !compact && footer && ammo.parentElement !== footer) footer.prepend(ammo);
    section.querySelectorAll<HTMLElement>('.pneuma-damage-ammo').forEach(ammo => {
      ammo.hidden = /^basic$/i.test(ammo.textContent?.trim() ?? '');
    });
  }
  for (const card of Array.from(root.querySelectorAll<HTMLElement>('.pneuma-aoe-card'))) {
    const rolled = !!card.querySelector(':is(.pneuma-chat-section-damage-roll, .pneuma-resolution-damage-roll) :is(.d6-number-div, .dice-total, .generic-number-div)');
    const list = card.querySelector<HTMLElement>('.pneuma-aoe-targets');
    if (!list) continue;
    const existing = list.closest<HTMLDetailsElement>('.pvt-aoe-defenders');
    if (!rolled) {
      if (existing) {
        const extras = Array.from(existing.children).filter(child => child !== list && child.tagName !== 'SUMMARY');
        let anchor: Element = existing.closest(':is(.pneuma-chat-section-result, .pneuma-resolution-result)') ?? existing;
        for (const extra of extras) { anchor.after(extra); anchor = extra; }
        existing.replaceWith(list);
      }
      continue;
    }
    if (!existing) {
      const disclosure = document.createElement('details'); disclosure.className = 'pvt-aoe-defenders';
      const summary = document.createElement('summary');
      summary.textContent = `Defenders (${list.querySelectorAll('.pneuma-aoe-target').length})`;
      list.before(disclosure); disclosure.append(summary, list);
    }
    const disclosure = list.closest('.pvt-aoe-defenders')!;
    // Area controls and its cover/terrain note belong to the same response stage.
    card.querySelectorAll(':scope > .pneuma-aoe-actions, :scope > p').forEach(node => disclosure.append(node));
  }
}
