import type {NativeSettingScope} from "./user-scope.js";
import {registerDockMacros,removeDockMacros,syncDockMacros} from "./dock-macros.js";
const VT = "pneuma-visualtools";
const CT = "pneuma-combattools";
declare global { interface SettingConfig {
  "pneuma-visualtools.bottomDock": boolean;
  "pneuma-visualtools.dockMacroSize": string;
  "pneuma-visualtools.dockFullWidth": boolean;
  "pneuma-visualtools.dockMigrated": boolean;
  "pneuma-combattools.playersMode": "online" | "all" | "minimized";
  "pneuma-combattools.combatBarDock": string;
  "pneuma-combattools.combatBarSize": string;
  "pneuma-combattools.combatBarFullWidth": boolean;
  "pneuma-combattools.combatBarResizeMacros": boolean;
}}
const sizes = Object.fromEntries([32,40,48,60,64,80,96].map(size => [size, size+" px"]));
const hasCombat = () => !!game.settings!.settings.has("pneuma-combattools.combatBarSize");
let dock: HTMLElement | undefined;
let observer: ResizeObserver | undefined;
let observedSidebar: HTMLElement | undefined;
let sidebarWidth: number | undefined;
let positionFrame = 0;
const slots = new Map<string, Comment>();

function placeNative(id: string, host: HTMLElement) {
  const node = document.getElementById(id);
  if (!node || node.parentElement === host) return;
  if (!slots.get(id)?.isConnected) {
    const slot = document.createComment(id);
    node.before(slot);
    slots.set(id,slot);
  }
  host.append(node);
}
let observedStats: Element | undefined;
let stopStats: (() => void) | undefined;
function attachPlayerButton() {
  const stats = dock?.querySelector("#players #performance-stats");
  if (!stats || stats === observedStats) return;
  stopStats?.();
  observedStats = stats;
  const host = dock!.querySelector(".pvt-dock-users")!;
  host.querySelector(".pvt-player-button")?.remove();
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-control pvt-player-button";
  button.title = "Players";
  button.setAttribute("aria-label", "Players");
  button.setAttribute("aria-controls", "players");
  button.setAttribute("aria-expanded", String(dock!.classList.contains("players-open")));
  button.innerHTML = '<i class="fa-solid fa-users" aria-hidden="true"></i>';
  const metrics = ["latency","fps"].map(id => {
    const line = document.createElement("span");
    const value = document.createElement("span");
    const text = document.createTextNode("");
    value.append(text);
    line.append(id === "latency" ? "Lat " : "FPS ", value);
    button.append(line);
    return {id, line, value, text, color: ""};
  });
  let statsFrame = 0;
  const refresh = () => {
    statsFrame = 0;
    const samples = metrics.map(({id}) => {
      const source = stats.querySelector<HTMLElement>("#" + id);
      const hidden = !source || source.hidden || source.style.display === "none";
      const text = source?.querySelector(".average")?.textContent ?? "--";
      const rating = ["good", "fair", "poor"].find(name => source?.classList.contains(name));
      const color = rating && source ? getComputedStyle(source).getPropertyValue("--color-rating-" + rating) : "";
      return {hidden, text, color};
    });
    for (const [index, metric] of metrics.entries()) {
      const sample = samples[index]!;
      if (metric.line.hidden !== sample.hidden) metric.line.hidden = sample.hidden;
      if (metric.text.data !== sample.text) metric.text.data = sample.text;
      if (metric.color !== sample.color) {
        metric.color = sample.color;
        metric.value.style.color = sample.color;
      }
    }
  };
  refresh();
  const statsObserver = new MutationObserver(() => {
    if (!statsFrame) statsFrame = requestAnimationFrame(refresh);
  });
  statsObserver.observe(stats,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","style","hidden"]});
  stopStats = () => {
    statsObserver.disconnect();
    cancelAnimationFrame(statsFrame);
  };
  stats.closest("#players")!.before(button);
  button.addEventListener("click", () => {
    const open = dock!.classList.toggle("players-open");
    button.setAttribute("aria-expanded", String(open));
    if (!open) return;
    ui.players?.toggleExpanded(true);
    const settings = game.settings!;
    if (settings.settings.has("pneuma-combattools.playersMode") && settings.get(CT,"playersMode") !== "all") {
      void settings.set(CT,"playersMode","all").catch(error => ui.notifications?.error(String(error)));
    }
  });
}
function closePlayers() {
  if (!dock?.classList.contains("players-open")) return;
  dock.classList.remove("players-open");
  dock.querySelector(".pvt-player-button")?.setAttribute("aria-expanded","false");
}
function outside(event: PointerEvent) {
  if (!dock?.querySelector(".pvt-dock-users")?.contains(event.target as Node)) closePlayers();
}
function escape(event: KeyboardEvent) {
  if (event.key === "Escape" && dock?.classList.contains("players-open")) {
    closePlayers();
    dock.querySelector<HTMLButtonElement>(".pvt-player-button")?.focus();
  }
}
function position() {
  if (!dock) return;
  const full = game.settings!.get(VT,"dockFullWidth");
  const content = full ? undefined : document.querySelector<HTMLElement>("#sidebar-content.expanded");
  const tab = content?.querySelector<HTMLElement>(".tab.active");
  const sidebar = tab?.getClientRects().length ? tab : content ?? undefined;
  if (sidebar !== observedSidebar) {
    if (observedSidebar) observer?.unobserve(observedSidebar);
    observedSidebar = sidebar;
    sidebarWidth = undefined;
    if (sidebar) observer?.observe(sidebar);
  }
  const bounds = sidebar?.getBoundingClientRect();
  const right = (bounds?.width ? Math.max(0, innerWidth - bounds.left) : 0) + "px";
  if (dock.style.right !== right) dock.style.right = right;
  document.body.classList.toggle("pvt-full-dock",full);
  const height = Math.ceil(dock.getBoundingClientRect().height) + "px";
  if (document.body.style.getPropertyValue("--pvt-dock-height") !== height)
    document.body.style.setProperty("--pvt-dock-height", height);
}
function schedulePosition() {
  if (!dock || positionFrame) return;
  positionFrame = requestAnimationFrame(() => {
    positionFrame = 0;
    position();
  });
}
function sync() {
  if (!game.settings!.get(VT,"bottomDock")) {
    if (!dock) return;
    removeDockMacros();
    observer?.disconnect(); observer=undefined; observedSidebar=undefined; sidebarWidth=undefined;
    cancelAnimationFrame(positionFrame); positionFrame=0;
    const bar = dock.querySelector("#pneuma-combat-bar");
    if (bar) document.body.append(bar);
    stopStats?.(); stopStats=undefined; observedStats=undefined;
    for (const [id,slot] of slots) {
      const node=dock.querySelector("#"+id);
      if (node && slot.isConnected) slot.replaceWith(node); else slot.remove();
    }
    slots.clear(); dock.remove(); dock=undefined;
    document.body.classList.remove("pvt-full-dock");
    document.body.style.removeProperty("--pvt-dock-height");
    document.removeEventListener("pointerdown",outside);
    document.removeEventListener("keydown",escape);
    window.removeEventListener("resize",schedulePosition);
    Hooks.callAll("pvtBottomDockChanged");
    return;
  }
  if (!dock) {
    dock=document.createElement("section");
    dock.id="pvt-bottom-dock";
    dock.className="themed";
    dock.setAttribute("aria-label","Bottom Dock Bar");
    dock.innerHTML='<div class="pvt-dock-start"><div class="pvt-dock-users"></div></div><div id="pvt-dock-combat"></div>';
    (document.getElementById("interface") ?? document.body).append(dock);
    Hooks.callAll("pvtRenderDockButtons",dock.querySelector<HTMLElement>(".pvt-dock-start")!);
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",escape);
    window.addEventListener("resize",schedulePosition);
    observer=new ResizeObserver(entries => {
      for (const {target, contentRect} of entries) {
        if (target === dock) schedulePosition();
        if (target !== observedSidebar || contentRect.width === sidebarWidth) continue;
        sidebarWidth = contentRect.width;
        schedulePosition();
      }
    });
    observer.observe(dock);
    Hooks.callAll("pvtBottomDockChanged");
  }
  const theme=document.getElementById("scene-controls")?.closest(".themed");
  for(const mode of ["theme-light","theme-dark"]) dock.classList.toggle(mode,!!theme?.classList.contains(mode));
  dock.style.setProperty("--pvt-macro-size",game.settings!.get(VT,"dockMacroSize")+"px");
  placeNative("players",dock.querySelector(".pvt-dock-users")!);
  attachPlayerButton();
  placeNative("hotbar",dock);
  const hotbar=dock.querySelector<HTMLElement>("#hotbar");if(hotbar) syncDockMacros(hotbar);
  position();
}
export function registerBottomDock() {
  document.documentElement.dataset.pvtDockAvailable = '';
  registerDockMacros(sync);
  const settings=game.settings!;
  settings.register(VT,"bottomDock",{name:"Enable Bottom Dock Bar",hint:"Dock players, combat portraits and macros along the bottom of the screen.",scope:"user" as NativeSettingScope,config:true,type:Boolean,default:false,onChange:sync});
  settings.register(VT,"dockMacroSize",{scope:"user" as NativeSettingScope,config:false,type:String,choices:sizes,default:"40",onChange:sync});
  settings.register(VT,"dockFullWidth",{scope:"user" as NativeSettingScope,config:false,type:Boolean,default:false,onChange:sync});
  settings.register(VT,"dockMigrated",{scope:"user" as NativeSettingScope,config:false,type:Boolean,default:false});
  class DockOptions extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2)<Record<string,unknown>> {
    static override DEFAULT_OPTIONS={id:"pvt-dock-options",window:{title:"Bottom Dock Bar Options"},position:{width:400}};
    static override PARTS={content:{template:"modules/pneuma-visualtools/bottom-dock.hbs"}};
    protected override async _prepareContext() {
      return {sizes,macro:settings.get(VT,"dockMacroSize"),full:settings.get(VT,"dockFullWidth"),combat:hasCombat(),
        portraits:settings.settings.get("pneuma-combattools.combatBarSize")?.choices,portrait:hasCombat()?settings.get(CT,"combatBarSize"):undefined};
    }
    protected override _attachPartListeners(part:string,root:HTMLElement,options:object) {
      super._attachPartListeners(part,root,options);
      root.addEventListener("change",async event=>{
        const field=event.target as HTMLInputElement;
        if(field.name==="macro") await settings.set(VT,"dockMacroSize",field.value);
        if(field.name==="portrait" && hasCombat()) await settings.set(CT,"combatBarSize",field.value);
        if(field.name==="full") await settings.set(VT,"dockFullWidth",field.checked);
      });
      root.querySelector("button")!.addEventListener("click",()=>void this.close());
    }
  }
  settings.registerMenu(VT,"dockOptions",{name:"Bottom Dock Bar Options",label:"Options",hint:"Set macro and portrait sizes and dock width.",icon:"fas fa-sliders",type:DockOptions,restricted:false});
  Hooks.once("ready",async()=>{
    if(hasCombat() && !settings.get(VT,"dockMigrated")) {
      if(settings.get(CT,"combatBarDock")==="bottom-docked" && !settings.get(VT,"bottomDock")) {
        await settings.set(VT,"dockMacroSize",settings.get(CT,"combatBarResizeMacros")?settings.get(CT,"combatBarSize"):"60");
        await settings.set(VT,"dockFullWidth",settings.get(CT,"combatBarFullWidth"));
        await settings.set(VT,"bottomDock",true);
      }
      await settings.set(VT,"dockMigrated",true);
    }
    sync();
    for(const hook of ["renderPlayers","renderHotbar","renderSidebar","collapseSidebar","canvasReady","renderSceneControls"] as const) Hooks.on(hook,sync);
    Hooks.on("changeSidebarTab", schedulePosition);
  });
}
