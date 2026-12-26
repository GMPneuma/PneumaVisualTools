import { showDynamic } from "./scene-token-art.js";
import type {NativeSettingScope} from "./user-scope.js";
import { decorateExchangeHeader, decorateRailDefender } from "./exchange-header.js";
import { arrangeChatCard, arrangeDamageSections, installRollPopovers } from "./chat-presentation.js";
import { bindChatPortraitControls } from "./chat-portrait-controls.js";
const MODULE_ID = "pneuma-visualtools";
declare global {
  interface SettingConfig {
    "pneuma-visualtools.chatCards": boolean;
    "pneuma-visualtools.chatSkin": string;
    "pneuma-visualtools.chatPortraitSource": string;
    "pneuma-visualtools.chatFallbackImage": string;
  }
}

const localize = (key: string) => game.i18n!.localize(key);

/** Visual Tools owns skin selection; update presentation without re-rendering
 * chat or disturbing Combat Tools handlers and expanded roll details. */
function applyChatSkin(root: HTMLElement, skin: string): void {
  const fixedMode = skin === "minimal-light" ? "light" : skin === "minimal-dark" ? "dark" : undefined;
  if (fixedMode) root.dataset.pvtMinimalMode = fixedMode;
  else delete root.dataset.pvtMinimalMode;
  const nativePalette = !!fixedMode || skin === "technical" || skin === "redline" || skin === "compact";
  root.classList.toggle("pneuma-theme-technical", nativePalette);
  root.classList.toggle("pneuma-skin-compact", skin === "compact" || skin === "compact-hub");
  root.classList.remove("pneuma-theme-redline", "pneuma-theme-header");
  root.classList.toggle("pneuma-theme-cyberpunk", !nativePalette);
  arrangeDamageSections(root);
}

/** Ignore unresolved wildcard textures and Foundry's default placeholder. */
export function portraitPath(value: string | null | undefined): string {
  const path = value?.trim() ?? "";
  return !path || path.includes("*") || path.includes("icons/svg/mystery-man.svg") ? "" : path;
}

export function choosePortrait(preference: string, token: string | null | undefined,
  actor: string | null | undefined, fallback: string): string {
  return (preference === "actor" ? portraitPath(actor) || portraitPath(token)
    : portraitPath(token) || portraitPath(actor)) || fallback.trim();
}

function portraitFor(message: ChatMessage): {src: string; actor?: string; token?: string; art?: TokenDocument | Actor["prototypeToken"]} {
  const speaker = message.speaker;
  const token = speaker.scene && speaker.token
    ? game.scenes?.get(speaker.scene)?.tokens.get(speaker.token) : undefined;
  if ((message.flags as Record<string,{space?:string}>)?.["pneuma-nettools"]?.space === "netspace" && token?.hidden && !game.user!.isGM) return {src:""};
  const ordinary = !message.isRoll && [CONST.CHAT_MESSAGE_STYLES.OOC,
    CONST.CHAT_MESSAGE_STYLES.IC, CONST.CHAT_MESSAGE_STYLES.EMOTE].some(style => style === message.style);
  // OOC chat and whispers commonly save only an alias. Use the author, never
  // the viewing client's selected token or assigned character.
  const actor = token?.actor ?? (speaker.actor ? game.actors?.get(speaker.actor) : undefined)
    ?? (ordinary ? message.author?.character : undefined);
  const preference = game.settings!.get(MODULE_ID, "chatPortraitSource");
  const src = choosePortrait(preference,
    token?.texture.src ?? actor?.prototypeToken.texture.src, actor?.img,
    (ordinary ? portraitPath(message.author?.avatar) : "") || game.settings!.get(MODULE_ID, "chatFallbackImage"));
  const art = token ?? actor?.prototypeToken;
  const useToken = src === art?.texture.src && (preference !== 'actor' || !portraitPath(actor?.img));
  return {src, actor: actor?.uuid, token: token?.uuid, art: useToken ? art : undefined};
}

export function renderChatCard(message: ChatMessage, root: HTMLElement): void {
  const finish=globalThis.pneumaPerformance?.work('pneuma-visualtools','chat.skin',message.id ?? undefined);
  try { renderChatCardContent(message,root); } finally { finish?.(); }
}
function renderChatCardContent(message: ChatMessage, root: HTMLElement):void {
  if (game.settings!.get(MODULE_ID, 'chatSkin') === 'off') return;
  const header = root.querySelector<HTMLElement>(".message-header");
  // Never reconstruct a header or content removed by native visibility handling.
  if (!header || root.classList.contains("pneuma-chat-card") || root.style.display === "none") return;
  if (!message.visible || message.isContentVisible === false || (message.blind && !game.user!.isGM)) return;
  root.classList.add("pneuma-chat-card");
  // Shared layout, separate palette. Keep this setting in Visual Tools if the
  // annotated exchange renderer migrates to Combat Tools.
  applyChatSkin(root, game.settings!.get(MODULE_ID, "chatSkin"));
  const portrait = document.createElement("div");
  portrait.className = "pneuma-chat-portrait";
  portrait.setAttribute("aria-hidden", "true");
  const {src, actor, token, art} = portraitFor(message);
  if (src) {
    const img = document.createElement("img");
    img.alt = "";
    if (!showDynamic(img,art)) img.src = src;
    img.addEventListener("error", () => {
      const fallback = game.settings!.get(MODULE_ID, "chatFallbackImage").trim();
      if (fallback && img.getAttribute("src") !== fallback) img.src = fallback;
      else img.remove();
    });
    portrait.append(img);
    if (actor) bindChatPortraitControls(portrait, {actor, token});
  }
  header.prepend(portrait);
  // Joining these two surfaces creates a stepped outline without covering the action.
  const identity = document.createElement("div");
  identity.className = "pneuma-chat-identity";
  for (const child of Array.from(header.children)) {
    if (child !== portrait) identity.append(child);
  }
  header.append(identity);

  // Move actual nodes, preserving native delegated and direct event handlers.
  const action = root.querySelector<HTMLElement>(":is(.pneuma-chat-section-content, .message-content) > .rollcard > :is(.pneuma-chat-section-heading, .rollcard-top)");
  if (action && (message.flags as Record<string,{space?:string}>)?.["pneuma-nettools"]?.space !== "netspace") {
    action.classList.add("pneuma-chat-action");
    header.append(action);
  }
  // MIGRATION: exchange-only DOM enrichment; see exchange-header.ts and docs/combat-header-migration.md.
  decorateExchangeHeader(message, root, {
    preference: game.settings!.get(MODULE_ID, "chatPortraitSource"),
    fallback: game.settings!.get(MODULE_ID, "chatFallbackImage"), choose: choosePortrait,
  });
  const recipients = header.querySelector<HTMLElement>(".whisper-to");
  if (recipients) {
    recipients.classList.add("pneuma-chat-recipients");
    recipients.hidden = true;
    const metadata = header.querySelector(".message-metadata") ?? header;
    let tag = metadata.querySelector<HTMLElement>(".chat-mode-indicator");
    if (!tag) {
      tag = document.createElement("span");
      tag.className = "chat-mode-indicator";
      const self = message.whisper.length === 1 && message.whisper[0] === message.author?.id;
      tag.textContent = localize(message.blind ? "CPR.chat.blind" : self ? "CPR.chat.self" : "CPR.chat.whisper");
      metadata.prepend(tag);
    }
    tag.classList.add("pneuma-chat-privacy");
    tag.setAttribute("role", "button");
    tag.tabIndex = 0;
    tag.setAttribute("aria-expanded", "false");
    tag.title = localize("PNEUMA_VISUALTOOLS.ChatRecipients");
    let pinned = false;
    const reveal = (visible: boolean) => {
      recipients.hidden = !visible;
      tag!.setAttribute("aria-expanded", String(visible));
    };
    const toggle = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      pinned = !pinned; reveal(pinned);
    };
    tag.addEventListener("click", toggle);
    tag.addEventListener("mouseenter", () => reveal(true));
    tag.addEventListener("focus", () => reveal(true));
    tag.addEventListener("mouseleave", event => {
      if (!pinned && !(event.relatedTarget instanceof Node && recipients.contains(event.relatedTarget))) reveal(false);
    });
    recipients.addEventListener("mouseleave", event => {
      if (!pinned && !(event.relatedTarget instanceof Node && tag!.contains(event.relatedTarget))) reveal(false);
    });
    tag.addEventListener("blur", () => { if (!pinned) reveal(false); });
    tag.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") toggle(event);
      if (event.key === "Escape") { pinned = false; reveal(false); }
    });
  }
}

const chatSkinOrder = ["cyberpunk", "compact-hub", "technical", "minimal-light", "minimal-dark", "compact", "off"] as const;
let appliedSkin = 'cyberpunk';
let skinChanges: Promise<unknown> = Promise.resolve();
let skinRefresh: Promise<void> = Promise.resolve();

/** Ask Foundry to refresh active notifications so dismiss controls and expiry stay attached. */
async function refreshMountedChatCards(): Promise<void> {
  const notifications = new Set(Array.from(document.querySelectorAll<HTMLElement>('#chat-notifications .chat-message[data-message-id]'), row => row.dataset.messageId!));
  const refreshed = new Set<string>();
  const chat = ui.chat as typeof ui.chat & {updateMessage?(message: ChatMessage, options: {notify: boolean}): Promise<void>};
  for (const id of notifications) {
    const message = game.messages?.get(id);
    if (!message || !('renderHTML' in message) || !chat?.updateMessage) continue;
    await chat.updateMessage(message as ChatMessage, {notify: false});
    refreshed.add(id);
  }
  for (const popout of Array.from(document.querySelectorAll<HTMLElement>('.application.chat-popout'))) {
    const id = popout.querySelector<HTMLElement>('.chat-message[data-message-id]')?.dataset.messageId;
    const apps = id ? game.messages?.get(id)?.apps : undefined;
    const app = apps ? Reflect.get(apps, popout.id) : undefined;
    if (app) await app.render(true);
  }
  for (const scroll of Array.from(document.querySelectorAll<HTMLElement>('.chat-scroll'))) {
    const roots = Array.from(scroll.querySelectorAll<HTMLElement>('.chat-log > .chat-message[data-message-id]'));
    for (const root of roots) {
      const message = game.messages?.get(root.dataset.messageId!);
      if (!message || refreshed.has(root.dataset.messageId!) || !root.isConnected) continue;
      const replacement = await (message as ChatMessage & {renderHTML(): Promise<HTMLElement>}).renderHTML();
      if (!root.isConnected) continue;
      const expanded = Array.from(root.querySelectorAll('[data-action="expandRoll"]'), el => el.classList.contains('expanded'));
      replacement.querySelectorAll('[data-action="expandRoll"]').forEach((el, i) => el.classList.toggle('expanded', !!expanded[i]));
      replacement.hidden = root.hidden;
      const top = scroll.scrollTop;
      const atBottom = scroll.scrollHeight - scroll.clientHeight - top <= 1;
      root.replaceWith(replacement);
      scroll.scrollTop = atBottom ? scroll.scrollHeight : top;
    }
  }
}
export function registerChatCards(): void {
  game.keybindings!.register(MODULE_ID, "cycleChatSkin", {
    name: "Cycle chat styles",
    hint: "Cycle all four chat skins and Visual Tools OFF for your user. Existing cards update immediately.",
    editable: [{key:"KeyC", modifiers:[foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.ALT, foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.SHIFT]}],
    restricted: false, repeat: false,
    precedence: CONST.KEYBINDING_PRECEDENCE.PRIORITY,
    onUp: () => !!game.settings!.get(MODULE_ID, "chatCards"),
    onDown: () => {
      if (!game.settings!.get(MODULE_ID, "chatCards")) return false;
      skinChanges = skinChanges.catch(() => {}).then(async () => {
        const current = game.settings!.get(MODULE_ID, "chatSkin");
        const index = chatSkinOrder.indexOf(current as typeof chatSkinOrder[number]);
        await game.settings!.set(MODULE_ID, "chatSkin", chatSkinOrder[(index + 1) % chatSkinOrder.length]!);
        await skinRefresh;
      }).catch(error => { console.error(MODULE_ID, error); ui.notifications!.error("Could not change chat style."); });
      return true;
    },
  });
  game.settings!.register(MODULE_ID, "chatSkin", {
    name: "PNEUMA_VISUALTOOLS.ChatSkinName", hint: "PNEUMA_VISUALTOOLS.ChatSkinHint",
    scope: "user" as NativeSettingScope, config: true, type: String, default: "cyberpunk",
    choices: { cyberpunk: "PNEUMA_VISUALTOOLS.ChatSkinCyberpunk", "compact-hub": "PNEUMA_VISUALTOOLS.ChatSkinCompactHub", technical: "PNEUMA_VISUALTOOLS.ChatSkinTechnical", "minimal-light": "PNEUMA_VISUALTOOLS.ChatSkinMinimalLight", "minimal-dark": "PNEUMA_VISUALTOOLS.ChatSkinMinimalDark", compact: "PNEUMA_VISUALTOOLS.ChatSkinCompact", off: "Off (native chat)" },
    onChange: (skin: string) => {
      const rebuild = skin === 'off' || appliedSkin === 'off';
      appliedSkin = skin;
      if (rebuild) {
        document.getElementById('pneuma-roll-popover')?.remove();
        skinRefresh = skinRefresh.catch(() => {}).then(refreshMountedChatCards);
        return skinRefresh;
      }
      document.querySelectorAll<HTMLElement>(".chat-message.pneuma-chat-card")
        .forEach(root => applyChatSkin(root, skin));
    },
  });
  Hooks.once('setup', () => { appliedSkin = game.settings!.get(MODULE_ID, 'chatSkin') || 'cyberpunk'; });
  game.settings!.register(MODULE_ID, "chatCards", {
    name: "PNEUMA_VISUALTOOLS.ChatCardsName", hint: "PNEUMA_VISUALTOOLS.ChatCardsHint",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, requiresReload: true,
  });
  game.settings!.register(MODULE_ID, "chatPortraitSource", {
    name: "PNEUMA_VISUALTOOLS.ChatPortraitSourceName", hint: "PNEUMA_VISUALTOOLS.ChatPortraitSourceHint",
    // Foundry world settings are GM-controlled and shared by every client.
    scope: "world", config: true, type: String, default: "actor", requiresReload: true,
    choices: { token: "PNEUMA_VISUALTOOLS.ChatTokenImage", actor: "PNEUMA_VISUALTOOLS.ChatActorImage" },
  });
  const fallbackImageSetting = {
    name: "PNEUMA_VISUALTOOLS.ChatFallbackImageName", hint: "PNEUMA_VISUALTOOLS.ChatFallbackImageHint",
    scope: "world", config: true, filePicker: "image", type: String, default: "", requiresReload: true,
  } as const;
  game.settings!.register(MODULE_ID, "chatFallbackImage", fallbackImageSetting);
  // Register during init: saved chat history is rendered before the ready hook.
  Hooks.on("renderChatMessageHTML", (message: ChatMessage, root: HTMLElement) => {
    if (game.settings!.get(MODULE_ID, "chatCards") && game.settings!.get(MODULE_ID, 'chatSkin') !== 'off') {
      const finish=globalThis.pneumaPerformance?.work(MODULE_ID,'chat.render',message.id ?? undefined);
      renderChatCard(message, root);
      if (root.classList.contains('pneuma-chat-card')) {
        if (!root.classList.contains('pneuma-layout-participants')) arrangeChatCard(root, message);
        decorateRailDefender(message, root, {
          preference: game.settings!.get(MODULE_ID, 'chatPortraitSource'),
          fallback: game.settings!.get(MODULE_ID, 'chatFallbackImage'), choose: choosePortrait,
        });
        installRollPopovers(root);
      }
      finish?.();
    }
  });
}
