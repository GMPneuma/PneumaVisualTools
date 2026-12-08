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
let statsObserver: MutationObserver | undefined;
function attachPlayerButton() {
  const stats = dock?.querySelector("#players #performance-stats");
  if (!stats || stats === observedStats) return;
  statsObserver?.disconnect();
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
    const source = stats.querySelector("#"+id);
    const line = document.createElement("span");
    const value = document.createElement("span");
    line.append(id === "latency" ? "Lat " : "FPS ", value);
    button.append(line);
    return {source,line,value};
  });
  const refresh = () => {
    for (const {source,line,value} of metrics) {
      line.hidden = !source || source.hasAttribute("hidden") || (source as HTMLElement).style.display === "none";
      value.textContent = source?.querySelector(".average")?.textContent ?? "--";
      const rating = ["good","fair","poor"].find(name => source?.classList.contains(name));
      value.style.color = rating && source ? getComputedStyle(source).getPropertyValue("--color-rating-"+rating) : "";
    }
  };
  refresh();
  statsObserver = new MutationObserver(refresh);
  statsObserver.observe(stats,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","style","hidden"]});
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
  dock?.classList.remove("players-open");
  dock?.querySelector(".pvt-player-button")?.setAttribute("aria-expanded","false");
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
  const content = document.querySelector<HTMLElement>("#sidebar-content.expanded");
  const tab = content?.querySelector<HTMLElement>(".tab.active");
  const sidebar = (tab?.getClientRects().length ? tab : content)?.getBoundingClientRect();
  dock.style.right = (full || !sidebar?.width ? 0 : Math.max(0, innerWidth-sidebar.left))+"px";
  document.body.classList.toggle("pvt-full-dock",full);
  document.body.style.setProperty("--pvt-dock-height",Math.ceil(dock.getBoundingClientRect().height)+"px");
}
function sync() {
  if (!game.settings!.get(VT,"bottomDock")) {
    if (!dock) return;
    removeDockMacros();
    observer?.disconnect(); observer=undefined;
    const bar = dock.querySelector("#pneuma-combat-bar");
    if (bar) document.body.append(bar);
    statsObserver?.disconnect(); statsObserver=undefined; observedStats=undefined;
    for (const [id,slot] of slots) {
      const node=dock.querySelector("#"+id);
      if (node && slot.isConnected) slot.replaceWith(node); else slot.remove();
    }
    slots.clear(); dock.remove(); dock=undefined;
    document.body.classList.remove("pvt-full-dock");
    document.body.style.removeProperty("--pvt-dock-height");
    document.removeEventListener("pointerdown",outside);
    document.removeEventListener("keydown",escape);
    window.removeEventListener("resize",position);
    Hooks.callAll("pvtBottomDockChanged");
    return;
  }
  if (!dock) {
    dock=document.createElement("section");
    dock.id="pvt-bottom-dock";
    dock.className="themed";
    dock.setAttribute("aria-label","Bottom Dock Bar");
    dock.innerHTML='<div class="pvt-dock-users"></div><div id="pvt-dock-combat"></div>';
    (document.getElementById("interface") ?? document.body).append(dock);
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",escape);
    window.addEventListener("resize",position);
    observer=new ResizeObserver(position);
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
  document.querySelectorAll<HTMLElement>("#ui-right, #sidebar, #sidebar-content").forEach(part => observer?.observe(part));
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
  });
}
