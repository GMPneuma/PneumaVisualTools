import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
try {
 for(const combat of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[]; page.on("pageerror",e=>errors.push(e.message));
  await page.setContent('<div id="interface"><div id="ui-left"><div id="players"><ol id="players-inactive" class="players-list"><li>Offline</li></ol><div id="players-active"><ol class="players-list"><li>Player</li></ol><div id="performance-stats"><div id="latency"><label>Latency</label><span class="average">24ms</span></div><div id="fps"><label>FPS</label><span class="average">60</span></div><button id="players-expand"></button></div></div></div></div><div id="ui-right" style="position:fixed;right:0;width:640px;display:flex;justify-content:flex-end"><div id="ui-right-column-1"></div><aside id="sidebar"><nav id="sidebar-tabs"></nav><div id="sidebar-content" class="expanded" style="width:252px"><div class="tab active" style="width:240px;margin-left:auto"></div></div></aside></div><div id="ui-middle"><aside id="hotbar" class="faded-ui min"><div id="hotbar-controls-left"><button data-action="mute"></button><button data-action="menu"></button></div><menu id="action-bar"><li class="slot"><span class="key">1</span></li></menu><div id="hotbar-controls-right"><nav id="hotbar-page-controls" class="flexcol"><button class="plain hotbar-page-control page-next icon"></button><span class="hotbar-page-number">1</span><button class="plain hotbar-page-control page-prev icon"></button></nav><div class="flexcol"><button data-action="lock"></button><button data-action="clear"></button></div></div></aside></div></div>');
  if (process.env.PNEUMA_NATIVE_CSS) await page.addStyleTag({path:process.env.PNEUMA_NATIVE_CSS});
  await page.addStyleTag({content:"#action-bar.flexrow {display:flex;list-style:none} #hotbar .slot {width:var(--hotbar-size);height:var(--hotbar-size)}"});
  await page.addStyleTag({content:await readFile("dist/pneuma-visualtools.css","utf8")});
  await page.evaluate(combat=>{
   const registry=new Map(),values=new Map(),hooks=new Map();
   const on=(hook,fn)=>hooks.set(hook,[...(hooks.get(hook)??[]),fn]);
   window.Hooks={on,once:on,callAll:(h,...args)=>Promise.all((hooks.get(h)??[]).map(fn=>fn(...args)))};
   window.foundry={applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:c=>c}}};
   window.game={settings:{settings:registry,register(m,k,c){registry.set(m+"."+k,c);values.set(m+"."+k,c.default)},get:(m,k)=>values.get(m+"."+k),async set(m,k,v){values.set(m+"."+k,v);registry.get(m+"."+k)?.onChange?.()},registerMenu(m,k,c){window.menu=c}}};
   if(combat) for(const [key,value] of Object.entries({playersMode:"minimized",combatBarDock:"bottom-docked",combatBarSize:"64",combatBarResizeMacros:true,combatBarFullWidth:true})) game.settings.register("pneuma-combattools",key,{default:value});
   window.nativeClick=0; document.querySelector(".slot").onclick=()=>nativeClick++;
  },combat);
  await page.evaluate(()=>{
    window.ui={players:{toggleExpanded(open){document.querySelector("#players").classList.toggle("expanded",open)}},hotbar:{locked:false}};
    window.confirmRow=false;
    foundry.applications.api.DialogV2={confirm:async()=>confirmRow};
    game.user={hotbar:{1:"one",11:"two",12:"three",21:"four"},getHotbarMacros(page){return Array.from({length:10},(_,i)=>{const slot=(page-1)*10+i+1;return {slot,macro:this.hotbar[slot]?{name:this.hotbar[slot],img:"test.svg"}:null}})},async update(changes){for(const key of Object.keys(changes))delete this.hotbar[key.split("-=")[1]];await Hooks.callAll("renderHotbar")}};
  });
  await page.addScriptTag({content:"(()=>{"+(await readFile("dist/dock-macros.js","utf8")).replaceAll("export function","function")+";Object.assign(window,{registerDockMacros,syncDockMacros,removeDockMacros})})()"});
  await page.addScriptTag({content:(await readFile("dist/bottom-dock.js","utf8")).replace(/^import .*;$/gm,"").replace("export function registerBottomDock","function registerBottomDock")+"\nregisterBottomDock();"});
  await page.evaluate(()=>Hooks.callAll("ready"));
  const dock=page.locator("#pvt-bottom-dock");
  assert.equal(await dock.count(),Number(combat));
  if(!combat) await page.evaluate(()=>game.settings.set("pneuma-visualtools","bottomDock",true));
  assert.equal(await page.locator("#fps").isVisible(),false);
  assert.equal(await page.locator("#latency").isVisible(),false);
  assert.equal(await page.locator("#players-active li").isVisible(),false);
  assert.match(await dock.locator(".pvt-player-button").textContent(),/Lat 24msFPS 60/);
  const metrics = await page.evaluate(async () => {
    const button = document.querySelector(".pvt-player-button");
    const fps = document.querySelector("#fps .average");
    const displayed = button.lastElementChild.lastElementChild.firstChild;
    const frames = async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    };
    let mutations = 0;
    const observer = new MutationObserver(records => mutations += records.length);
    observer.observe(button,{subtree:true, childList:true, attributes:true, characterData:true});
    for (let i = 0; i < 5; i++) fps.textContent = "60";
    await frames();
    const unchanged = mutations;
    fps.textContent = "54";
    fps.textContent = "55";
    await frames();
    observer.disconnect();
    return {unchanged, mutations, text:displayed.data, sameNode:displayed === button.lastElementChild.lastElementChild.firstChild};
  });
  assert.deepEqual(metrics,{unchanged:0, mutations:1, text:"55", sameNode:true});
  await page.evaluate(()=>{
    const actions=document.querySelector("#action-bar");
    actions.classList.add("flexrow");
    for(let n=2;n<=10;n++) actions.append(actions.firstElementChild.cloneNode(true));
  });
  const checkRight=async()=>{
    await page.waitForFunction(()=>{
      const dock=document.querySelector("#pvt-bottom-dock").getBoundingClientRect();
      const sidebar=document.querySelector("#sidebar-content.expanded .tab.active")?.getBoundingClientRect();
      const full=document.body.classList.contains("pvt-full-dock");
      return dock.right === (full || !sidebar ? innerWidth : sidebar.left);
    });
    const edges=await dock.evaluate(d=>{
      const rect=d.getBoundingClientRect(), full=document.body.classList.contains("pvt-full-dock");
      return [rect.left,innerHeight-rect.bottom,(full?innerWidth:document.querySelector("#sidebar-content.expanded .tab.active")?.getBoundingClientRect().left??innerWidth)-rect.right];
    });
    assert.deepEqual(edges,[0,0,0]);
    const gap=await dock.evaluate(d=>d.getBoundingClientRect().right-d.querySelector("#hotbar").getBoundingClientRect().right);
    assert.ok(Math.abs(gap-5)<=1,"Macro bar aligns to dock padding: "+gap);
  };
  await checkRight();
  const sidebarWork = await page.evaluate(async () => {
    const dock = document.querySelector("#pvt-bottom-dock");
    const tab = document.querySelector("#sidebar-content .tab.active");
    const frames = async () => {
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    };
    const setting = game.settings.get("pneuma-visualtools", "dockFullWidth");
    await frames();
    const measure = dock.getBoundingClientRect.bind(dock);
    let reads = 0;
    dock.getBoundingClientRect = () => { reads++; return measure(); };
    await game.settings.set("pneuma-visualtools", "dockFullWidth", false);
    await frames();
    reads = 0;
    tab.style.height = "120px";
    await frames();
    const heightOnly = reads;
    tab.style.width = "223px";
    await frames();
    const tracksWidth = reads > heightOnly && measure().right === tab.getBoundingClientRect().left;
    await game.settings.set("pneuma-visualtools", "dockFullWidth", true);
    await frames();
    reads = 0;
    tab.style.removeProperty("height");
    tab.style.width = "240px";
    await frames();
    const fullWidth = reads;
    delete dock.getBoundingClientRect;
    await game.settings.set("pneuma-visualtools", "dockFullWidth", setting);
    return {heightOnly, tracksWidth, fullWidth};
  });
  assert.deepEqual(sidebarWork,{heightOnly:0, tracksWidth:true, fullWidth:0});
  if(combat) await page.evaluate(()=>{
    const bar=document.createElement("nav");bar.id="pneuma-combat-bar";bar.style.display="flex";
    bar.innerHTML='<ol style="display:flex;min-width:0;overflow:auto;margin:0;padding:0"><li style="flex:0 0 2400px">Roster</li></ol><header style="width:24px">R1</header>';
    document.querySelector("#pvt-dock-combat").append(bar);
  });
  await page.setViewportSize({width:800,height:720});await checkRight();
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","dockFullWidth",true));await checkRight();
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","dockFullWidth",false));await checkRight();
  await dock.evaluate(d=>d.style.setProperty("--pvt-ui-hover","rgb(45, 61, 73)"));
  const slot=dock.locator(".slot").first();await page.mouse.move(0,0);
  assert.equal(await slot.evaluate(e=>getComputedStyle(e).backgroundColor),"rgba(0, 0, 0, 0)");
  await slot.hover();assert.equal(await slot.evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(45, 61, 73)");
  await page.setViewportSize({width:2140,height:720});await checkRight();
  await page.evaluate(async()=>{document.querySelector("#sidebar-content").classList.remove("expanded");await Hooks.callAll("collapseSidebar")});await checkRight();
  await page.evaluate(async()=>{document.querySelector("#sidebar-content").classList.add("expanded");await Hooks.callAll("collapseSidebar")});await checkRight();
  const players=dock.getByRole("button",{name:"Players",exact:true});
  await dock.evaluate(el=>{
    el.style.setProperty("--pvt-ui-bg","rgb(12, 24, 36)");
    el.style.setProperty("--pvt-ui-accent-border","rgb(32, 160, 200)");
  });
  await page.mouse.move(0,0);
  assert.equal(await players.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(12, 24, 36)");
  const square=await players.boundingBox();assert.equal(square.width,square.height);
  await players.hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector(".pvt-player-button")).borderTopColor==="rgb(32, 160, 200)",undefined,{timeout:2000});
  for(let attempt=0;attempt<2;attempt++){
    await players.click();
    assert.equal(await page.locator("#players.expanded #players-inactive li").isVisible(),true);
    assert.equal(await page.locator("#players-active li").isVisible(),true);
    if(combat)assert.equal(await page.evaluate(()=>game.settings.get("pneuma-combattools","playersMode")),"all");
    if(!attempt){
      await page.evaluate(()=>ui.players.toggleExpanded(false));
      await players.click();
    }
  }
  assert.equal(await page.locator("#players #latency label").innerText(),"Latency");
  assert.equal(await page.locator("#players #fps").isVisible(),true);
  for (const height of [86, 132]) {
    await dock.evaluate((el,h)=>el.style.height=h+"px",height);
    await page.waitForFunction(()=>{
      const dock=document.querySelector("#pvt-bottom-dock").getBoundingClientRect();
      const roster=document.querySelector("#players").getBoundingClientRect();
      return Math.abs(dock.top-roster.bottom-5)<1;
    },undefined,{timeout:2000});
  }
  await dock.evaluate(el=>el.style.removeProperty("height"));
  await page.keyboard.press("Escape");assert.equal(await players.getAttribute("aria-expanded"),"false");
  await dock.locator(".slot").first().click();assert.equal(await page.evaluate(()=>nativeClick),1);
  assert.equal((await dock.locator(".slot").first().boundingBox()).width,combat?64:40);
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","dockMacroSize","32"));
  assert.equal((await dock.locator(".slot").first().boundingBox()).width,32);
  for (const size of ["32","96","32"]) {
    await page.evaluate(size=>game.settings.set("pneuma-visualtools","dockMacroSize",size),size);
    const [up,number,down]=await dock.locator("#hotbar-page-controls > *").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert.deepEqual([up.width,up.height,down.width,down.height],[24,20,24,20]);
    assert.ok(up.bottom<=number.top+0.5 && number.bottom<=down.top+0.5);
  }
  const control=name=>dock.getByRole("button",{name,exact:true});
  assert.equal(await dock.locator('[data-action="mute"]').isVisible(),false);
  assert.equal(await dock.locator('[data-action="lock"]').isVisible(),false);
  const roster=dock.locator("#pneuma-combat-bar > ol");
  const before=combat?(await roster.boundingBox()).width:0;
  await control("Collapse macro bar").click();
  if(combat){
    assert.ok((await roster.boundingBox()).width>before+250,"Roster takes the space released by all ten macro slots");
    const bar=await dock.locator("#pneuma-combat-bar").boundingBox(),hotbar=await dock.locator("#hotbar").boundingBox();
    assert.ok(Math.abs(hotbar.x-bar.x-bar.width-6)<1,"Combat bar reaches the collapsed macro controls");
  }
  assert.equal(await dock.locator("#action-bar").isVisible(),false);
  const toggle=control("All macro rows");
  const arrowSizes=()=>dock.locator(".pvt-macro-arrows > button").evaluateAll(buttons=>buttons.map(button=>{
    const {width,height}=button.getBoundingClientRect();return [width,height];
  }));
  assert.deepEqual(await arrowSizes(),[[24,24],[24,24]]);
  await toggle.hover();assert.equal(await toggle.getAttribute("aria-pressed"),"false");
  await dock.locator(".pvt-macro-grid .slot.full").first().click();
  await dock.locator(".pvt-macro-grid").waitFor({state:"detached"});
  await toggle.click();assert.equal(await toggle.getAttribute("aria-pressed"),"true");
  await dock.locator(".pvt-macro-grid .slot.full").first().click();assert.equal(await dock.locator(".pvt-macro-grid .slot").count(),50);
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","dockMacroSize","96"));
  assert.deepEqual(await arrowSizes(),[[24,24],[24,24]]);
  await page.setViewportSize({width:800,height:720});
  const fits=await dock.locator(".pvt-macro-grid").evaluate(grid=>grid.scrollWidth<=grid.clientWidth && [...grid.querySelectorAll(".pvt-macro-row > :last-child")].every(button=>button.getBoundingClientRect().right<=grid.getBoundingClientRect().right));
  assert.ok(fits,"All ten slots and both row controls fit with the sidebar open");
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","dockMacroSize","32"));
  assert.notEqual(await dock.locator(".pvt-macro-grid .slot.full .key").first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  const box=await dock.locator(".pvt-macro-grid").boundingBox();assert.ok(box.y+box.height<=(await dock.boundingBox()).y);
  const filter=control("Toggle Empty rows");
  assert.equal(await filter.getAttribute("title"),"Toggle Empty rows");
  assert.equal(await filter.textContent(),"Empty Rows");
  assert.ok(await filter.evaluate(b=>b.matches(".ui-control") && !!b.querySelector(".fa-eye")));
  assert.equal(await filter.getAttribute("aria-pressed"),"true");
  await filter.click();
  assert.deepEqual(await dock.locator(".pvt-macro-row > strong").allTextContents(),["1","2","3"]);
  await toggle.click();await toggle.click();
  assert.equal(await filter.getAttribute("aria-pressed"),"false");
  await filter.click();
  assert.deepEqual(await dock.locator(".pvt-macro-row > strong").allTextContents(),["1","2","3","4","5"]);
  await control("Lock row 2").click();assert.equal(await control("Clear row 2").isDisabled(),true);
  const menus=await page.evaluate(async()=>{
    const entries=[{name:"MACRO.Edit"},{name:"MACRO.Remove"},{name:"MACRO.Delete",condition:()=>true}];
    await Hooks.callAll("getMacroContextOptions",ui.hotbar,entries);
    const bar=document.querySelector("#hotbar");
    const seen=[];
    const open=event=>{
      const slot=event.target.closest(".slot.full");
      if(slot)seen.push([slot.dataset.slot,entries.filter(entry=>!entry.condition||entry.condition(slot)).map(entry=>entry.name)]);
    };
    bar.addEventListener("contextmenu",open);
    const native=bar.querySelector("#action-bar .slot");
    native.classList.add("full");native.dataset.slot="1";
    for(const slot of [native,bar.querySelector('.pvt-macro-grid [data-slot="11"]')]){
      slot.querySelector(".key").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true}));
    }
    bar.removeEventListener("contextmenu",open);
    return seen;
  });
  assert.deepEqual(menus,[["1",["MACRO.Edit","MACRO.Remove","MACRO.Delete"]],["11",["MACRO.Edit","MACRO.Remove","MACRO.Delete"]]]);
  await control("Unlock row 2").click();await control("Clear row 2").click();assert.equal(await page.evaluate(()=>game.user.hotbar[11]),"two");
  await page.evaluate(()=>window.confirmRow=true);await control("Clear row 2").click();assert.deepEqual(await page.evaluate(()=>game.user.hotbar),{1:"one",21:"four"});
  await toggle.click();assert.equal(await dock.locator(".pvt-macro-grid").count(),0);await control("Restore macro bar").click();assert.equal(await dock.locator("#action-bar").isVisible(),true);
  assert.notEqual(await dock.locator("#action-bar .key").first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  await page.evaluate(async()=>{
    const main=document.querySelector("#action-bar .slot");main.dataset.slot="7";
    window.assignments=[];window.dropHooks=[];
    foundry.applications.ux={TextEditor:{implementation:{getDragEventData:e=>JSON.parse(e.dataTransfer.getData("text/plain"))}}};
    window.Macro={implementation:{fromDropData:async data=>({id:data.uuid})}};
    Hooks.call=(name,bar,data,slot)=>{dropHooks.push(slot);return true};
    game.user.assignHotbarMacro=async(macro,slot,opts)=>assignments.push([macro.id,slot,opts.fromSlot??null]);
    window.dropMacro=async(target,from)=>{
      const transfer=new DataTransfer();
      transfer.setData("text/plain",JSON.stringify({type:"Macro",uuid:"Macro.test",slot:from}));
      target.dispatchEvent(new DragEvent("dragover",{bubbles:true,cancelable:true,dataTransfer:transfer}));
      target.dispatchEvent(new DragEvent("drop",{bubbles:true,cancelable:true,dataTransfer:transfer}));
      await Promise.resolve();
    };
    await dropMacro(main);
    document.querySelector(".pvt-macro-toggle").dispatchEvent(new DragEvent("dragenter",{bubbles:true}));
    await dropMacro(document.querySelector('.pvt-macro-grid [data-slot="43"]'),7);
  });
  assert.deepEqual(await page.evaluate(()=>assignments),[["Macro.test",7,null],["Macro.test",43,7]]);
  await control("Lock row 5").click();
  await page.evaluate(()=>dropMacro(document.querySelector('.pvt-macro-grid [data-slot="43"]')));
  assert.deepEqual(await page.evaluate(()=>dropHooks),[7,43]);
  const ctx=await page.evaluate(()=>new menu.type()._prepareContext());
  assert.equal(ctx.combat,combat);if(combat) assert.equal(ctx.portrait,"64");
  await page.evaluate(()=>{const old=document.querySelector("#players");old.replaceWith(old.cloneNode(true));return Hooks.callAll("renderPlayers")});
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","bottomDock",false));
  assert.equal(await dock.count(),0);assert.equal(await page.locator("#ui-left > #players").count(),1);assert.equal(await page.locator("#ui-middle > #hotbar").count(),1);
  await page.evaluate(async()=>{
    Hooks.on("pvtRenderDockButtons",host=>{
      const button=document.createElement("button");
      button.className="ui-control";
      button.title="Soundboard";
      host.append(button);
    });
    await game.settings.set("pneuma-visualtools","bottomDock",true);
    await Hooks.callAll("renderPlayers");
  });
  const sound=await dock.locator('[title="Soundboard"]').boundingBox();
  const playerBox=await dock.locator('.pvt-player-button').boundingBox();
  assert.equal(sound.x,playerBox.x+playerBox.width+6);
  assert.equal(sound.height,playerBox.height);
  await page.evaluate(()=>game.settings.set("pneuma-visualtools","bottomDock",false));
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log("Bottom dock browser checks passed with and without Combat Tools.");
} finally { await browser.close(); }

