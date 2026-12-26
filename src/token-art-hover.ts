import { showDynamic } from "./scene-token-art.js";
import type { NativeSettingScope } from './user-scope.js';
import {bindSettingsSave} from './settings-save.js';

const MODULE = 'pneuma-visualtools';
const ENABLED = 'tokenArtHoverEnabled';
const MODE = 'tokenArtHoverMode';
const POSITION = 'tokenArtHoverPosition';
const DOUBLE_TAP_MS = 300;
const modes = {
  hover: 'Always Show on Hover',
  hold: 'Hold Hotkey to View',
  toggle: 'Use Hotkey to Toggle Always Mode',
} as const;
type Mode = keyof typeof modes;
type Point = { x: number; y: number };
const sizes = ['Small', 'Medium', 'Large'] as const;
type FrameSize = typeof sizes[number];

declare global {
  interface SettingConfig {
    'pneuma-visualtools.tokenArtHoverEnabled': boolean;
    'pneuma-visualtools.tokenArtHoverMode': Mode;
    'pneuma-visualtools.tokenArtHoverPosition': Partial<Point> & {size?: FrameSize};
  }
}

let frame: HTMLElement | undefined;
let hovered: Token | undefined;
let timer: number | undefined;
let pressedAt: number | undefined;
let tapWindow: number | undefined;
let toggled = false;
let pointerDown = false;
let placement: Point | undefined;

function getFrame(): HTMLElement {
  if (!frame) {
    frame = document.createElement('aside');
    frame.id = 'pvt-token-art-hover';
    frame.hidden = true;
    document.body.append(frame);
  }
  return frame;
}

function positionFrame(point = placement ?? game.settings!.get(MODULE, POSITION)): Point {
  if (!frame || frame.hidden) return {x: 0, y: 0};
  const dockBounds = ['pvt-bottom-dock','hotbar'].map(id => document.getElementById(id)?.getBoundingClientRect())
    .find(bounds => bounds?.height && bounds.top > 0 && bounds.top < innerHeight);
  const bottom = dockBounds?.top ?? innerHeight;
  const gap = 12;
  const {width,height} = frame.getBoundingClientRect();
  const x = Math.min(Math.max(gap, point.x ?? gap), Math.max(gap, innerWidth - width - gap));
  const y = Math.min(Math.max(gap, point.y ?? bottom - height - gap), Math.max(gap, innerHeight - height - gap));
  Object.assign(frame.style, {left: `${x}px`, top: `${y}px`});
  return {x,y};
}

function hideArt(): void {
  window.clearTimeout(timer);
  timer = undefined;
  if (!frame || placement) return;
  frame.hidden = true;
  const video = frame.querySelector('video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  frame.replaceChildren();
}

function visibleToken(token: Token | undefined): token is Token {
  return !!token && !!canvas?.ready && !!canvas.tokens?.active && token.isVisible
    && (!token.document.hidden || !!game.user?.isGM);
}

function canPreview(token: Token | undefined): token is Token {
  return visibleToken(token) && !pointerDown && !placement && game.settings!.get(MODULE, ENABLED);
}

function showArt(token: Token): void {
  const actorArt = token.actor?.img;
  const tokenArt = token.document.texture.src;
  const sources = [...new Set([actorArt === CONST.DEFAULT_TOKEN ? undefined : actorArt, tokenArt].filter(Boolean))];
  const panel = getFrame();
  function load(index: number): void {
    const source = sources[index];
    if (!source || hovered !== token || !canPreview(token)) return hideArt();
    const video = /\.(?:webm|mp4|m4v|ogv)(?:[?#]|$)/i.test(source);
    const media = video ? document.createElement('video') : document.createElement('img');
    const current = () => panel.firstElementChild === media && hovered === token && canPreview(token);
    media.addEventListener(video ? 'loadeddata' : 'load', () => {
      if (!current()) return;
      const [width,height] = media instanceof HTMLVideoElement
        ? [media.videoWidth, media.videoHeight] : [media.naturalWidth, media.naturalHeight];
      panel.style.setProperty('--pvt-art-ratio', String(width && height ? width / height : 3 / 4));
      const saved = game.settings!.get(MODULE, POSITION);
      panel.dataset.size = saved.size ?? 'Medium';
      panel.hidden = false;
      positionFrame(saved);
    }, {once: true});
    media.addEventListener('error', () => { if (current()) load(index + 1); }, {once: true});
    if (media instanceof HTMLVideoElement) {
      media.muted = true;
      media.autoplay = true;
      media.loop = true;
      media.playsInline = true;
      media.setAttribute('aria-hidden', 'true');
    } else media.alt = '';
    panel.replaceChildren(media);
    if (index === 0 && media instanceof HTMLImageElement && showDynamic(media,token.document,true)) return;
    media.src = source;
  }
  load(0);
}

function refreshArt(immediate = false): void {
  hideArt();
  const mode = game.settings!.get(MODULE, MODE);
  const token = hovered;
  if (!canPreview(token) || (mode === 'hold' && pressedAt === undefined) || (mode === 'toggle' && !toggled)) return;
  if (immediate || mode === 'hold') showArt(token);
  else timer = window.setTimeout(() => showArt(token), 200);
}

function clearHover(): void {
  hovered = undefined;
  hideArt();
}

function cancelHotkeyGesture(): void {
  window.clearTimeout(tapWindow);
  tapWindow = pressedAt = undefined;
}

function configureFrame(trigger?: HTMLElement): void {
  if (placement) {
    frame?.querySelector<HTMLButtonElement>('.pvt-art-grip')?.focus();
    return;
  }
  cancelHotkeyGesture();
  hideArt();
  const panel = getFrame();
  const saved = game.settings!.get(MODULE, POSITION);
  let size = saved.size ?? 'Medium';
  let anchor: Partial<Point> = saved;
  panel.dataset.placing = 'true';
  panel.dataset.size = size;
  panel.innerHTML = `<button type="button" class="pvt-art-grip" aria-label="Move frame with the pointer or arrow keys"><i class="fa-solid fa-grip-lines" aria-hidden="true"></i> Move Frame</button>
    <i class="fa-regular fa-image pvt-art-placeholder" aria-hidden="true"></i>
    <div class="pvt-art-sizes" role="group" aria-label="Frame size">
      ${sizes.map(label => `<button type="button" aria-pressed="${label === size}">${label}</button>`).join('')}
    </div>
    <div class="pvt-art-actions"><button type="button" data-cancel>Cancel</button><button type="button" data-save>Save</button></div>`;
  panel.hidden = false;
  placement = positionFrame(anchor);
  const grip = panel.querySelector<HTMLButtonElement>('.pvt-art-grip')!;
  const save = panel.querySelector<HTMLButtonElement>('[data-save]')!;
  const buttons = panel.querySelectorAll<HTMLButtonElement>('.pvt-art-sizes button');
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (!placement || save.disabled) return;
    size = sizes[index]!;
    panel.dataset.size = size;
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    placement = positionFrame(anchor);
  }));
  let drag: {pointerId: number; x: number; y: number} | undefined;
  const finish = () => {
    placement = undefined;
    delete panel.dataset.placing;
    hideArt();
    window.removeEventListener('keydown', escape, true);
    if (trigger?.isConnected) trigger.focus();
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || save.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    finish();
  };
  window.addEventListener('keydown', escape, true);
  grip.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || !placement || save.disabled) return;
    drag = {pointerId: event.pointerId, x: event.clientX - placement.x, y: event.clientY - placement.y};
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', event => {
    if (drag?.pointerId === event.pointerId && !save.disabled) {
      anchor = placement = positionFrame({x:event.clientX - drag.x,y:event.clientY - drag.y});
    }
  });
  grip.addEventListener('lostpointercapture', () => { drag = undefined; });
  grip.addEventListener('keydown', event => {
    const direction: Record<string, [number, number]> = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const step = direction[event.key];
    if (!step || !placement || save.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    anchor = placement = positionFrame({x:placement.x + step[0]*10,y:placement.y + step[1]*10});
  });
  const cancel = panel.querySelector<HTMLButtonElement>('[data-cancel]')!;
  cancel.onclick = finish;
  save.onclick = async () => {
    if (!placement) return;
    save.disabled = cancel.disabled = true;
    try {
      await game.settings!.set(MODULE, POSITION, {...placement, size});
      finish();
    } catch (error) {
      console.error(`${MODULE} | Could not save token art frame`, error);
      ui.notifications?.error('Could not save the token art frame size and position.');
      save.disabled = cancel.disabled = false;
    }
  };
  grip.focus();
}

export function registerTokenArtHover(): void {
  const settings = game.settings!;
  settings.register(MODULE, ENABLED, {
    name: 'Enable Token Art Hover', hint: 'Show a movable art frame for visible tokens.',
    scope: 'user' as NativeSettingScope, config: true, type: Boolean, default: true,
    onChange: () => { cancelHotkeyGesture(); toggled = false; refreshArt(); },
  });
  settings.register(MODULE, MODE, {
    scope: 'user' as NativeSettingScope, config: false, type: String, choices: modes, default: 'hover',
    onChange: () => { cancelHotkeyGesture(); toggled = false; refreshArt(); },
  });
  settings.register(MODULE, POSITION, {scope:'user' as NativeSettingScope, config:false, type:Object, default:{}});
  class TokenArtHoverSettings extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2)<Record<string,unknown>> {
    static override DEFAULT_OPTIONS = {
      id:'pvt-token-art-settings', tag:'form', window:{title:'Token Art Hover Settings',contentClasses:['standard-form']}, position:{width:420},
      form:{closeOnSubmit:true, async handler(_event:Event,_form:HTMLFormElement,data:{object:Record<string,unknown>}) {
        const mode = data.object.mode;
        if (typeof mode === 'string' && Object.hasOwn(modes,mode)) await settings.set(MODULE,MODE,mode as Mode);
      }},
    };
    static override PARTS = {content:{template:'modules/pneuma-visualtools/token-art-hover-settings.hbs'}};
    protected override async _prepareContext() { return {choices:modes, mode:settings.get(MODULE,MODE)}; }
    protected override _attachPartListeners(part:string,root:HTMLElement,options:object): void {
      super._attachPartListeners(part,root,options);
      bindSettingsSave(root);
      const configure = root.querySelector<HTMLButtonElement>('[data-pvt-configure-art-frame]');
      configure?.addEventListener('click', () => configureFrame(configure));
    }
  }
  settings.registerMenu(MODULE, 'tokenArtHoverSettings', {
    name:'Token Art Hover Settings', label:'Settings', hint:'Choose the hover mode, frame size and position.',
    icon:'fa-solid fa-image', type:TokenArtHoverSettings, restricted:false,
  });
  game.keybindings!.register(MODULE, 'viewTokenArt', {
    name: 'View token art', hint: 'Hold to view or tap to toggle according to your hover mode. Double-tap to resize or move the frame.',
    editable: [{key:'KeyV'}], repeat: false,
    onDown: () => {
      if (placement || !settings.get(MODULE, ENABLED) || !canvas?.ready || !canvas.tokens?.active) return false;
      if (pressedAt !== undefined) return true;
      if (tapWindow !== undefined) {
        const focused = document.activeElement;
        configureFrame(focused instanceof HTMLElement ? focused : undefined);
        return true;
      }
      pressedAt = performance.now();
      if (game.settings!.get(MODULE, MODE) === 'hold') {
        hovered = canvas.tokens.hover ?? hovered;
        refreshArt();
      }
      return true;
    },
    onUp: () => {
      if (pressedAt === undefined) return false;
      const duration = performance.now() - pressedAt;
      pressedAt = undefined;
      const mode = game.settings!.get(MODULE, MODE);
      if (mode === 'hold') hideArt();
      const finishTap = () => {
        tapWindow = undefined;
        if (mode !== 'toggle') return;
        toggled = !toggled;
        hovered = canvas?.tokens?.hover ?? hovered;
        refreshArt(true);
      };
      if (duration < DOUBLE_TAP_MS) tapWindow = window.setTimeout(finishTap, DOUBLE_TAP_MS);
      else finishTap();
      return true;
    },
  });
  Hooks.on('hoverToken', (token, inside) => {
    if (inside && token !== hovered) { hovered = token; refreshArt(); }
    else if (!inside && token === hovered) clearHover();
  });
  Hooks.on('refreshToken', token => { if (token === hovered && !visibleToken(token)) clearHover(); });
  Hooks.on('preUpdateToken', (document, changes) => {
    if (hovered?.document === document && ('hidden' in changes || 'x' in changes || 'y' in changes)) clearHover();
  });
  Hooks.on('deleteToken', document => { if (hovered?.document === document) clearHover(); });
  const reset = () => { cancelHotkeyGesture(); pointerDown = false; clearHover(); };
  Hooks.on('canvasTearDown', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  window.addEventListener('resize', () => { if (placement) placement = positionFrame(); else if (frame && !frame.hidden) positionFrame(); });
  window.addEventListener('pointerdown', event => {
    if (event.target === canvas?.app?.view) { pointerDown = true; hideArt(); }
  }, true);
  const resume = () => {
    if (!pointerDown) return;
    pointerDown = false;
    refreshArt();
  };
  window.addEventListener('pointerup', resume, true);
  window.addEventListener('pointercancel', reset, true);
}
