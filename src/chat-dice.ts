import type {NativeSettingScope} from "./user-scope.js";
/** Artwork only. Read published face images; never evaluate or change rolls. */
const MODULE = 'pneuma-visualtools';
export interface DiceSet { id: string; name: string; folder: string; extension: 'webp' | 'png' | 'svg'; }
declare global {
  interface SettingConfig {
    'pneuma-visualtools.chatDiceSet': string;
    'pneuma-visualtools.chatDiceSets': DiceSet[];
  }
}
export const diceFiles = [
  ...Array.from({length: 10}, (_, i) => `d10_${i + 1}`), 'd10_preem', 'd10_fail',
  ...Array.from({length: 10}, (_, i) => `critical_d10_${i + 1}`), 'critical_d10_preem', 'critical_d10_fail',
  ...Array.from({length: 6}, (_, i) => `d6_${i + 1}`), 'd6_6_preem',
];
const failed = new Set<string>();
const states = new WeakMap<HTMLImageElement, {native: string; candidates: string[]; index: number}>();
const observed = new WeakMap<HTMLElement,MutationObserver>();
const queued = new WeakSet<HTMLElement>();
function diceEnabled(root?: HTMLElement): boolean {
  return game.settings!.get(MODULE,'chatCards') && game.settings!.get(MODULE,'chatSkin') !== 'off'
    && (!root?.matches('.chat-message') || root.classList.contains('pneuma-chat-card'));
}
function observeDice(root:HTMLElement):void {
  if(observed.has(root)||!diceEnabled(root))return;
  const observer=new MutationObserver(records=>{
    if(!diceEnabled(root)||queued.has(root)||!records.some(record=>record.target instanceof Element && !!record.target.closest('.dice-rolls') || [...Array.from(record.addedNodes),...Array.from(record.removedNodes)].some(containsDice)))return;
    queued.add(root);
    requestAnimationFrame(()=>{queued.delete(root);if(root.isConnected&&diceEnabled(root))replaceChatDice(root);});
  });
  observed.set(root,observer);observer.observe(root,{childList:true,subtree:true});
}
function containsDice(node:Node):boolean {
  if(!(node instanceof Element) || node.closest('.pvt-dice-view'))return false;
  if(node.matches('.dice-roll, .dice-tooltip, .dice-rolls') || node.querySelector('.dice-roll, .dice-tooltip, .dice-rolls'))return true;
  const images=node instanceof HTMLImageElement?[node]:Array.from(node.querySelectorAll<HTMLImageElement>('img[src]'));
  return images.some(image=>!!systemDie(states.get(image)?.native||image.dataset.pvtDieOriginal||image.getAttribute('src')||''));
}
export function diceSets(): DiceSet[] { return game.settings!.get(MODULE, 'chatDiceSets') || []; }
export function selectedDiceSet(): DiceSet | undefined {
  return diceSets().find(set => set.id === game.settings!.get(MODULE, 'chatDiceSet'));
}
export function bundledDicePath(file: string): string { return `modules/${MODULE}/dice-pneuma-${file}.webp`; }
export function customDicePath(set: DiceSet, file: string): string { return `${set.folder.replace(/\/+$/, '')}/${file}.${set.extension}`; }
export function systemDie(source: string): {file: string; face: number; die: string} | undefined {
  const match = source.match(/systems\/cyberpunk-red-core\/icons\/dice\/(black|red)\/(d10|d6)_(\d+)(?:_(preem|fail))?\.svg(?:[?#].*)?$/i);
  if (!match) return;
  const [, color, die, faceText, special] = match;
  const face = Number(faceText);
  if (face < 1 || face > (die === 'd10' ? 10 : 6)) return;
  const file = die === 'd10' ? `${color === 'red' ? 'critical_' : ''}d10_${special || face}` : `d6_${face}${special === 'preem' && face === 6 ? '_preem' : ''}`;
  return {file, face, die: die!};
}
function setImage(image: HTMLImageElement, native: string, file: string): void {
  let state = states.get(image);
  if (!state) {
    state = {native, candidates: [], index: 0}; states.set(image, state);
    image.addEventListener('error', () => {
      const current = states.get(image)!;
      if (image.getAttribute('src') !== current.candidates[current.index]) return;
      failed.add(current.candidates[current.index]!);
      const next = current.candidates[++current.index];
      if (next) image.setAttribute('src', next);
    });
  }
  const custom = selectedDiceSet();
  const enabled = diceEnabled();
  state.candidates = enabled ? [...(custom ? [customDicePath(custom, file)] : []), bundledDicePath(file), state.native].filter(path => !failed.has(path) || path === state!.native) : [state.native];
  state.index = 0;
  if (image.getAttribute('src') !== state.candidates[0]) image.setAttribute('src', state.candidates[0]!);
}
/** One published die face. The optional artwork variant comes from the roll display. */
export interface DiceViewFace {
  sides: number;
  value: number;
  discarded?: boolean;
  critical?: 'success' | 'failure' | 'bonus' | 'penalty' | 'damage';
}

/** Shared by chat, roll previews and other callers with already-visible results. */
export function renderDiceView(faces: readonly DiceViewFace[]): HTMLElement {
  const view = document.createElement('span');
  view.className = 'pvt-dice-view';
  view.addEventListener('click', ignoreFaceClick);
  view.setAttribute('role', 'group');
  view.setAttribute('aria-label', 'Dice results');
  if (faces.length === 2 && faces[0]?.sides === 10 && (faces[1]?.critical === 'bonus' || faces[1]?.critical === 'penalty')) view.classList.add('pvt-critical-pair');
  for (const {sides, value, critical, discarded} of faces) {
    const sign = critical === 'penalty' ? '−' : critical === 'bonus' ? '+' : '';
    if (sign) {
      const operator = document.createElement('span');
      operator.className = 'pvt-die-operator';
      operator.textContent = sign;
      view.append(operator);
    }
    let face: HTMLElement;
    if ((sides === 6 || sides === 10) && Number.isInteger(value) && value >= 1 && value <= sides) {
      const red = !!critical;
      const suffix = critical === 'success' || critical === 'damage' ? '_preem' : critical === 'failure' ? '_fail' : '';
      const native = `systems/cyberpunk-red-core/icons/dice/${red ? 'red' : 'black'}/d${sides}_${value}${suffix}.svg`;
      const image = document.createElement('img');
      image.alt = String(value);
      image.dataset.pvtDieOriginal = native;
      setImage(image, native, systemDie(native)!.file);
      face = image;
    } else {
      face = document.createElement('span');
      face.className = 'pvt-numeric-die';
      face.textContent = String(value);
    }
    face.setAttribute('aria-label', `d${sides}: ${value}${discarded ? ' (discarded)' : ''}`);
    face.classList.toggle('pvt-die-discarded', !!discarded);
    view.append(face);
  }
  return view;
}

function readTermFaces(list: Element, damage: boolean): DiceViewFace[] {
  const term = list.closest('.tooltip-part')?.querySelector('.part-formula')?.textContent ?? '';
  const group: DiceViewFace[] = [];
  for (const result of Array.from(list.children)) {
    const denomination = Array.from(result.classList).find(name => /^d\d+$/.test(name));
    const sides = Number(denomination?.slice(1) ?? /^\s*\d*d(\d+)/i.exec(term)?.[1]);
    const label = result.textContent?.trim() ?? '';
    const value = Math.abs(Number(label));
    // Preserve the original display for symbolic dice and custom result labels.
    if (!Number.isSafeInteger(sides) || !/^[+-]?\d+$/.test(label) || value < 1 || value > sides) return [];
    const face: DiceViewFace = {sides, value, discarded: result.matches('.discarded, .rerolled')};
    if (sides === 10 && result.querySelector('.cpr-crit-failure')) face.critical = 'penalty';
    if (sides === 10 && result.querySelector('.cpr-crit-success')) face.critical = 'bonus';
    group.push(face);
  }
  if (group.length === 2 && group[0]?.sides === 10) {
    if (group[1]?.critical === 'bonus' && group[0].value === 10) group[0].critical = 'success';
    if (group[1]?.critical === 'penalty' && group[0].value === 1) group[0].critical = 'failure';
  }
  if (damage && group.filter(face => face.sides === 6 && face.value === 6 && !face.discarded).length >= 2) {
    for (const face of group) if (face.sides === 6 && face.value === 6 && !face.discarded) face.critical = 'damage';
  }
  return group;
}

/** The popover contains a display-only copy of the native breakdown. */
export function renderTooltipDice(copy: HTMLElement): void {
  if (copy.querySelector('img[data-pvt-die-original], img[src*="/icons/dice/"]')) replaceChatDice(copy);
  if (!diceEnabled()) return;
  copy.querySelectorAll('.pvt-dice-view[data-pvt-faces]').forEach(view => view.remove());
  for (const list of Array.from(copy.querySelectorAll('.dice-rolls'))) {
    const faces = readTermFaces(list, !!list.closest('.d6-dice-div'));
    if (!faces.length) continue;
    const view = renderDiceView(faces);
    view.classList.add('pvt-tooltip-faces');
    list.closest('.tooltip-part')?.classList.add('pneuma-dice-art-part');
    list.replaceWith(view);
  }
}

function publishedFaces(roll: HTMLElement): DiceViewFace[] {
  const faces: DiceViewFace[] = [];
  for (const list of Array.from(roll.querySelectorAll('.dice-tooltip .dice-rolls'))) {
    if (list.closest('.dice-roll') !== roll) continue;
    const group = readTermFaces(list, !!roll.closest('.d6-dice-div'));
    if (!group.length) return [];
    faces.push(...group);
  }
  return faces;
}

// Foundry delegates expandRoll to the parent. A face click must stop at the artwork.
function ignoreFaceClick(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function updateNativeDiceViews(root: HTMLElement): void {
  const rolls = root.matches('.dice-roll') ? [root] : root.querySelectorAll<HTMLElement>('.dice-roll');
  for (const roll of Array.from(rolls)) {
    const result = roll.querySelector<HTMLElement>(':scope > .dice-result');
    if (!result) continue;
    const old = result.querySelector<HTMLElement>(':scope > .pvt-dice-view');
    const faces = publishedFaces(roll);
    if (!faces.length) { old?.remove(); continue; }
    const signature = JSON.stringify(faces);
    if (old?.dataset.pvtFaces === signature) {
      old.addEventListener('click', ignoreFaceClick); // Cloned views start without listeners.
      continue;
    }
    const view = renderDiceView(faces);
    view.dataset.pvtFaces = signature;
    if (old) old.replaceWith(view); else result.prepend(view);
  }
}

export function replaceChatDice(root: HTMLElement): void {
  const finish=globalThis.pneumaPerformance?.work('pneuma-visualtools','chat.dice',root.dataset?.messageId);
  try { replaceChatDiceContent(root); } finally { finish?.(); }
}
function replaceChatDiceContent(root: HTMLElement):void {
  if(!diceEnabled(root)){
    observed.get(root)?.disconnect();observed.delete(root);
    // Untouched cards need no image scan while the feature is off.
    if(!root.classList.contains('pvt-chat-dice'))return;
    root.classList.remove('pvt-chat-dice');
    root.querySelectorAll('.pvt-dice-view[data-pvt-faces]').forEach(view=>view.remove());
    root.querySelectorAll<HTMLImageElement>('img[data-pvt-die-original]').forEach(image=>{
      const native=states.get(image)?.native||image.dataset.pvtDieOriginal!;
      const state=states.get(image);if(state){state.candidates=[native];state.index=0;}
      if(image.getAttribute('src')!==native)image.setAttribute('src',native);
    });
    return;
  }
  root.classList.add('pvt-chat-dice');
  updateNativeDiceViews(root);
  const images = Array.from(root.querySelectorAll<HTMLImageElement>('img[src]'));
  const data = images.map(image => {
    const native=states.get(image)?.native||image.dataset.pvtDieOriginal||image.getAttribute('src')||'';
    return {image,native,die:systemDie(native),group:image.closest('.pvt-dice-view') ? null : image.closest('.d6-dice-div')};
  });
  const sixes=new Map<Element,number>();
  for(const {die,group} of data)if(group&&die?.die==='d6'&&die.face===6)sixes.set(group,(sixes.get(group)??0)+1);
  for (const {image, native,die,group} of data) {
    if (!die) continue;
    image.dataset.pvtDieOriginal = native; // Copies used by saved-roll popovers retain their original image.
    let file = die.file;
    if (die.die === 'd6' && die.face === 6) {
      if (group&&(sixes.get(group)??0)>=2) file = 'd6_6_preem';
    }
    setImage(image, native, file);
  }
}
export function refreshChatDice(): void {
  failed.clear(); // Allow newly uploaded or repaired custom files to be retried.
  document.querySelectorAll<HTMLElement>('.chat-message, #pneuma-roll-popover').forEach(root=>{replaceChatDice(root);if(root.matches('.chat-message'))observeDice(root);});
}
export function registerChatDice(): void {
  const module = game.modules?.get(MODULE);
  if (module) Object.assign(module, {api: {...Reflect.get(module, 'api'), renderDiceView}});
  game.settings!.register(MODULE, 'chatDiceSet', {scope: "user" as NativeSettingScope, config: false, type: String, default: 'pneuma', onChange: refreshChatDice});
  game.settings!.register(MODULE, 'chatDiceSets', {scope: 'world', config: false, type: Array, default: [], onChange: refreshChatDice});
  Hooks.on('renderChatMessageHTML', (message: ChatMessage, root: HTMLElement) => {
    if (message.visible === false || message.isContentVisible === false) return;
    replaceChatDice(root);
    observeDice(root);
  });
  Hooks.on('updateSetting',(setting:Setting)=>{if(setting.key===`${MODULE}.chatSkin` || setting.key===`${MODULE}.chatCards`)refreshChatDice();});
}
