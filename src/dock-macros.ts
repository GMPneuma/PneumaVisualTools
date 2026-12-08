import type {NativeSettingScope} from "./user-scope.js";
const VT = "pneuma-visualtools";
declare global { interface SettingConfig {
  "core.hotbarLock": boolean;
  "pneuma-visualtools.dockHideEmptyRows": boolean;
  "pneuma-visualtools.dockLockedRows": number;
  "pneuma-visualtools.dockMacrosCollapsed": boolean;
}}
let expanded = false;
let pinned = false;
let savingLock = false;
let controller: AbortController | undefined;
let boundBar: HTMLElement | undefined;
const bit = (page: number) => 1 << (page - 1);
const locked = (page: number) => Boolean(ui.hotbar?.locked || (game.settings!.get(VT,"dockLockedRows") & bit(page)));

export function registerDockMacros(sync: () => void) {
  game.settings!.register(VT,"dockHideEmptyRows",{scope:"user" as NativeSettingScope,config:false,type:Boolean,default:false,onChange:sync});
  game.settings!.register(VT,"dockLockedRows",{scope:"user" as NativeSettingScope,config:false,type:Number,default:0,onChange:sync});
  game.settings!.register(VT,"dockMacrosCollapsed",{scope:"user" as NativeSettingScope,config:false,type:Boolean,default:false,onChange:sync});
}
export function removeDockMacros() {
  controller?.abort(); controller=undefined;
  boundBar?.querySelectorAll(".pvt-macro-arrows,.pvt-macro-grid").forEach(node=>node.remove());
  boundBar?.classList.remove("pvt-macros-collapsed");
  boundBar=undefined; expanded=false; pinned=false;
}
function button(glyph: string,label: string,action: () => void | Promise<void>) {
  const b=document.createElement("button");
  b.type="button"; b.className="ui-control icon fa-solid "+glyph;
  b.title=label; b.setAttribute("aria-label",label);
  b.addEventListener("click",()=>{void Promise.resolve(action()).catch(error=>ui.notifications?.error(String(error)));});
  return b;
}
async function toggleLock(page: number) {
  if (savingLock) return;
  savingLock=true;
  try {
    // Unlocking one page of a previously globally locked hotbar keeps the other four locked.
    const global=ui.hotbar?.locked;
    const mask=global?31:game.settings!.get(VT,"dockLockedRows");
    await game.settings!.set(VT,"dockLockedRows",mask ^ bit(page));
    if(global) await game.settings!.set("core","hotbarLock",false);
    if(boundBar) syncDockMacros(boundBar);
  } finally {savingLock=false;}
}
async function clearRow(page: number) {
  if(locked(page)) return;
  const yes=await foundry.applications.api.DialogV2.confirm({window:{title:"Clear macro row "+page+"?"},content:"<p>Remove all macro shortcuts from row "+page+"?</p>",modal:true,rejectClose:false});
  if(!yes || locked(page)) return;
  const changes: Record<string,null>={};
  for(const {slot} of game.user!.getHotbarMacros(page)) {
    if(Object.hasOwn(game.user!.hotbar,slot)) changes["hotbar.-="+slot]=null;
  }
  if(Object.keys(changes).length) await game.user!.update(changes);
}
function drawRows(bar:HTMLElement) {
  const grid=document.createElement("section");
  grid.id="pvt-dock-macro-rows"; grid.className="pvt-macro-grid"; grid.setAttribute("aria-label","All macro rows");
  const native=bar.querySelector<HTMLElement>("#action-bar .slot");
  if(!native) return;
  const hideEmpty = game.settings!.get(VT,"dockHideEmptyRows");
  const filter = button("fa-eye","Toggle Empty rows",async () => {
    filter.disabled = true;
    try {
      await game.settings!.set(VT,"dockHideEmptyRows",!hideEmpty);
      bar.querySelector<HTMLButtonElement>(".pvt-macro-row-filter")?.focus();
    } finally {
      filter.disabled = false;
    }
  });
  filter.className = "ui-control pvt-macro-row-filter";
  const eye = document.createElement("i");
  eye.className = "fa-solid fa-eye";
  eye.setAttribute("aria-hidden","true");
  filter.append(eye,"Empty Rows");
  filter.setAttribute("aria-pressed",String(!hideEmpty));
  grid.append(filter);
  for(let page=1;page<=5;page++) {
    const slots = game.user!.getHotbarMacros(page);
    if (hideEmpty && !slots.some(({macro}) => macro)) continue;
    const row=document.createElement("div"); row.className="pvt-macro-row";
    const label=document.createElement("strong"); label.textContent=String(page);row.append(label);
    for(const [index,{slot,macro}] of slots.entries()) {
      const el=document.createElement("button");el.type="button";
      el.className="slot "+(macro?"full":"open");el.dataset.slot=String(slot);el.dataset.action="execute";
      el.setAttribute("aria-label",macro?.name || "Empty macro slot "+slot);
      el.title=macro?.name || "Create macro";
      if(macro) {
        const img=document.createElement("img");img.src=macro.img || 'icons/svg/dice-target.svg';img.alt="";el.append(img);
        el.draggable=true;
        el.ondragstart=event=>{
          if(locked(page)){event.preventDefault();return;}
          event.dataTransfer?.setData("text/plain",JSON.stringify({...macro.toDragData(),slot:String(slot)}));
        };
      }
      const key=document.createElement("span");key.className="key";key.textContent=String((index+1)%10);el.append(key);
      row.append(el);
    }
    const isLocked=locked(page);
    const lock=button(isLocked?"fa-lock":"fa-lock-open",(isLocked?"Unlock":"Lock")+" row "+page,()=>toggleLock(page));
    lock.setAttribute("aria-pressed",String(isLocked));
    const clear=button("fa-trash","Clear row "+page,()=>clearRow(page));clear.disabled=isLocked;
    row.append(lock,clear);grid.append(row);
  }
  bar.append(grid);
}
function updatePopup(bar: HTMLElement, open: boolean, pin = false) {
  expanded = open;
  pinned = open && pin;
  const arrow = bar.querySelector<HTMLButtonElement>(".pvt-macro-toggle");
  if (!arrow) return;
  arrow.setAttribute("aria-expanded", String(expanded));
  arrow.setAttribute("aria-pressed", String(pinned));
  arrow.title = pinned ? "Unpin macro rows" : "Pin macro rows open";
  const grid = bar.querySelector(".pvt-macro-grid");
  if (expanded && !grid) drawRows(bar);
  else if (!expanded) grid?.remove();
}
function handleDockDrop(bar: HTMLElement, event: DragEvent) {
  const target = (event.target as Element).closest<HTMLElement>(".slot[data-slot]");
  if (!target || !ui.hotbar) return;
  const slot = Number(target.dataset.slot);
  if (!Number.isInteger(slot) || slot < 1 || slot > 50) return;
  // The native listener reads the destination from event.target, including popup slots.
  const nativeSlot = bar.querySelector<HTMLElement>("#action-bar .slot");
  if (nativeSlot?.ondrop) {
    if (target.closest("#action-bar") && target.ondrop) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    void Promise.resolve(nativeSlot.ondrop(event)).catch(error => ui.notifications?.error(String(error)));
    return;
  }
  const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
  if (!data || typeof data !== "object" || !("type" in data) || typeof data.uuid !== "string") return;
  if (data.type !== "Macro" && data.type !== "Item") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  target.classList.remove("drop-target");
  const fromSlot = Number(data.slot);
  if (locked(Math.ceil(slot / 10)) || fromSlot === slot) return;
  const macroData = data as Parameters<typeof Macro.implementation.fromDropData>[0];
  if (Hooks.call("hotbarDrop", ui.hotbar as foundry.applications.ui.Hotbar, macroData, slot) === false) return;
  // RED creates the skill shortcut through hotbarDrop.
  if (data.type !== "Macro") return;
  const assign = async () => {
    const directoryMacro = typeof data.uuid === "string" && /^Macro\.[^.]+$/.test(data.uuid) ? game.macros?.get(data.uuid.slice(6)) : undefined;
    const source = directoryMacro ?? await Macro.implementation.fromDropData(macroData);
    if (!source) return;
    const macro = source.pack ? await Macro.implementation.create(source.toObject()) : source;
    if (macro) await game.user!.assignHotbarMacro(macro, slot, {
      fromSlot: Number.isInteger(fromSlot) && fromSlot >= 1 && fromSlot <= 50 ? fromSlot : undefined
    });
  };
  void assign().catch(error => ui.notifications?.error(String(error)));
}
export function syncDockMacros(bar:HTMLElement) {
  const controls=bar.querySelector("#hotbar-controls-right");
  if(!controls) return;
  if(boundBar!==bar) {
    controller?.abort(); controller=new AbortController();boundBar=bar;
    const guard=(event:Event)=>{
      const slot=(event.target as Element).closest<HTMLElement>(".slot[data-slot]");
      if(!slot || !locked(Math.ceil(Number(slot.dataset.slot)/10))) return;
      if(event.type==="click" && slot.classList.contains("full")) return;
      if (event instanceof DragEvent && event.dataTransfer) event.dataTransfer.dropEffect = "none";
      if (event.type === "drop") ui.notifications?.warn("Unlock this macro row before dropping a macro.");
      event.preventDefault();event.stopImmediatePropagation();
    };
    for(const name of ["dragstart","dragover","drop","click"])bar.addEventListener(name,guard,{capture:true,signal:controller.signal});
    bar.addEventListener("dragover", event => {
      if ((event.target as Element).closest(".slot[data-slot]")) event.preventDefault();
    }, {signal:controller.signal});
    bar.addEventListener("drop", event => handleDockDrop(bar,event), {capture:true,signal:controller.signal});
    bar.addEventListener("click", event => {
      if (pinned || !(event.target as Element).closest(".pvt-macro-grid [data-action=execute]")) return;
      // Foundry handles the native slot click before the temporary grid is removed.
      window.setTimeout(() => { if (boundBar === bar && !pinned) updatePopup(bar,false); }, 0);
    }, {signal:controller.signal});
    document.addEventListener("pointerdown", event => {
      if (expanded && !pinned && !(event.target as Element).closest(".pvt-macro-grid,.pvt-macro-toggle,#context-menu")) updatePopup(bar,false);
    }, {signal:controller.signal});
    document.addEventListener("keydown", event => {
      if (!expanded || event.key !== "Escape") return;
      updatePopup(bar,false);
      bar.querySelector<HTMLButtonElement>(".pvt-macro-toggle")?.focus();
    }, {signal:controller.signal});
  }
  const collapsed=game.settings!.get(VT,"dockMacrosCollapsed");
  bar.classList.toggle("pvt-macros-collapsed",collapsed);
  bar.querySelectorAll(".pvt-macro-arrows,.pvt-macro-grid").forEach(node=>node.remove());
  const arrows=document.createElement("div");arrows.className="pvt-macro-arrows";
  const up=button("fa-chevron-up","All macro rows",()=>updatePopup(bar,!pinned,!pinned));
  up.classList.add("pvt-macro-toggle");
  up.setAttribute("aria-controls","pvt-dock-macro-rows");
  up.addEventListener("pointerenter", event => {
    if (!expanded && event.pointerType !== "touch") updatePopup(bar,true);
  });
  up.addEventListener("dragenter", () => { if (!expanded) updatePopup(bar,true); });
  arrows.append(up,button(collapsed?"fa-chevron-left":"fa-chevron-right",collapsed?"Restore macro bar":"Collapse macro bar",async()=>{
    await game.settings!.set(VT,"dockMacrosCollapsed",!collapsed);
  }));
  controls.append(arrows);
  updatePopup(bar,expanded,pinned);
}
