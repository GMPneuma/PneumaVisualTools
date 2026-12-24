import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || 'playwright');
import {DEFAULT_THEME,generatePalette,contrastWarnings,normalizeTheme,paletteVariables,onColor,contrast} from '../dist/theme-palette.js';
import {BASE_SKINS, BASE_SURFACES, baseMode, baseVariables, adaptPalette} from '../dist/base-skins.js';
import {PNEUMA_PRESETS,normalizePersonalPresets} from '../dist/theme-presets.js';
for(const mode of ['light','dark']) for(const seed of ['#ffff00','#0000ff','#ff00ff','#00ffff','#ff0000','#ffffff','#000000','#888888']) {
 const p=generatePalette(seed,mode);assert.equal(p.main,seed);assert.deepEqual(contrastWarnings(p,mode).filter(w=>!w.startsWith('Main accent border')),[],`${mode} ${seed}`);assert.ok(contrast(onColor(seed),seed)>=4.5);
 for(const key of ['color-red','background-window','background-foundry-input','text-normal','text-chat-failure','text-chat-success','background-row-odd']) assert.equal(paletteVariables(p,mode)['--cpr-'+key],undefined,key+' stays native');
 assert.notEqual(paletteVariables(p,mode)['--cpr-text-chat-failure'],p.main);
}
assert.equal(normalizeTheme({}).tintRows,false);
assert.equal(normalizeTheme({}).colorizeButtons,true);assert.equal(normalizeTheme({}).colorizeGlows,true);
const noGlow=paletteVariables(DEFAULT_THEME.light,'light',false,false);
for(const key of ['--color-shadow-primary','--color-shadow-highlight','--cpr-background-foundry-hover'])assert.equal(noGlow[key],undefined);

for(const mode of ['light','dark']) {
 const old={...structuredClone(DEFAULT_THEME),method:'manual',mode,light:{...DEFAULT_THEME.light,main:'#ff8800',bright:'#ff0000'},dark:{...DEFAULT_THEME.dark,main:'#3388cc',bright:'#00ff00'}};
 const migrated=normalizeTheme(old);
 assert.equal(migrated.seed,old.seed);
 assert.equal(migrated.method,'manual');
 assert.deepEqual(migrated.light,old.light);
 assert.deepEqual(migrated.dark,old.dark);
 assert.deepEqual(normalizeTheme(migrated),migrated,'Migration is stable');
}

assert.equal(normalizeTheme({light:{main:'red; background:url(bad)'}}).light.main,DEFAULT_THEME.light.main);
assert.equal(PNEUMA_PRESETS.length,3);assert.equal(normalizePersonalPresets([]).length,3);
for(const {id} of BASE_SKINS) for(const seed of ['#ffffff','#000000','#ff00ff','#00ffff','#888888']) {
 const raw=generatePalette(seed,baseMode(id)),original=structuredClone(raw),p=adaptPalette(raw,id);
 assert.deepEqual(raw,original,'Adaptation preserves saved colors');
 assert.equal(p.main,seed,'Base adaptation preserves exact primary');
 const {contrast}=await import('../dist/theme-palette.js');
 assert.ok(contrast(p.deep,BASE_SURFACES[id].window)>=4.5);
 assert.ok(contrast(p.pale,p.main)>=4.5);
 assert.equal(paletteVariables(p,baseMode(id))['--cpr-background-window'],undefined);
}
for(const {id} of BASE_SKINS) {
 const source={...DEFAULT_THEME[baseMode(id)],main:'#8040c0'};
 const purple=adaptPalette(source,id), green=adaptPalette({...source,main:'#40c080'},id);
 assert.notEqual(purple.odd,green.odd,'Primary changes odd rows');assert.equal(purple.even,green.even,'Even rows retain stock base color');
 const legacy=adaptPalette({...source,odd:'#ff0000',even:'#00ffff'},id);
 assert.equal(legacy.odd,purple.odd);assert.equal(legacy.even,purple.even);
 const stock=id==='default-light'?BASE_SURFACES[id].panel:baseVariables(id)['--cpr-background-row-odd']??BASE_SURFACES[id].row;
 for(const main of ['#00ff00','#ff0000','#0000ff','#ffffff','#000000']) {
  const row=adaptPalette({...source,main},id).odd;
  for(const channel of [1,3,5]) assert.ok(Math.abs(parseInt(row.slice(channel,channel+2),16)-parseInt(stock.slice(channel,channel+2),16))<=77,'Row tint remains base-weighted even for saturated primaries');
 }
 assert.notEqual(purple.odd,purple.even,'Alternating shades remain distinct');
}
assert.deepEqual(baseVariables('default-light'),{});assert.deepEqual(baseVariables('default-dark'),{});
const browser=await chromium.launch({channel:process.env.PNEUMA_BROWSER_CHANNEL ?? 'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:1300,height:950}});
 await page.setContent('<div id="native" class="sheet window-app cpr"><header class="window-header"><h4 class="window-title">Character</h4><a class="header-button"><i>×</i>Close</a><button type="button">Menu</button></header><div class="window-content"><h2>Existing sheet</h2><nav class="navtabs-right"><a class="tab-label active"><span class="tab-highlight">Skills</span></a><a class="tab-label">Gear</a></nav><div class="skills-tab"><ol class="items-list"><li class="items-header">Combat skills</li><li class="item"><span class="text-pill">REF</span><input class="skill-input" value="6"></li><li class="item"><div class="item-name"><a data-roll-type="skill">Second skill</a></div><span class="skill-base">12</span></li><li class="item">Third skill</li></ol></div></div></div><div id="native-dialog" class="window-app cpr"><div class="window-content"><form class="dialog-sheet"><h2>Existing roll dialog</h2><div class="dialog-item flexrow">REF <input type="number" value="8"></div><div class="dialog-item flexrow">Handgun <input type="number" value="6"></div><div class="dialog-footer"><button class="cpr-dialog-button" type="button">Confirm</button></div></form></div></div>');
 const systemCss=await readFile(new URL('./fixtures/cpr-theme-v0.92.4.css',import.meta.url),'utf8');
 await page.route('https://fixture.test/systems/cyberpunk-red-core/main.css',route=>route.fulfill({body:systemCss,contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.evaluate(()=>new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.crossOrigin='anonymous';link.href='https://fixture.test/systems/cyberpunk-red-core/main.css';link.onload=resolve;link.onerror=reject;document.head.append(link);}));
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<aside id="sidebar" class="application"></aside><nav id="scene-controls" class="application"></nav><nav id="pneuma-combat-bar" class="app themed"><button class="ui-control">Next</button></nav>'));
 await page.addStyleTag({content:'body{font:14px Arial;background:#333;color:#eee;margin:20px}.window-app .window-content{background:var(--cpr-background-window);color:var(--cpr-text-normal);padding:16px}#native,#native-dialog{position:absolute;left:680px;width:560px}#native{top:20px}#native-dialog{top:300px}.navtabs-right{display:flex}.items-list{padding:10px}h2{border-bottom:1px solid var(--cpr-text-header-line);color:var(--cpr-text-normal)}input,select{background:var(--cpr-background-foundry-input);color:var(--cpr-text-input);border:1px solid #888;font:inherit}input{width:65px}.dialog-item{padding:8px}.form-group{display:flex;justify-content:space-between;align-items:center;margin:8px 0}.form-fields{display:flex;align-items:center;gap:8px}.notes{font-size:12px;line-height:1.4}button{font:inherit;padding:6px;border:1px solid #888;cursor:pointer}.sheet-footer{display:flex;gap:8px}.sheet-footer button{flex:1}#pvt-theme-customizer{width:620px}'});
 await page.addStyleTag({content:await readFile(new URL('../dist/theme-customizer.css',import.meta.url),'utf8')});
 await page.evaluate(()=>{const settings=document.createElement('div');settings.id='client-settings';settings.className='window-app cpr';settings.innerHTML='<div class="window-content"><h2>Settings</h2><input value="Native input"><button>Save Changes</button><nav><a class="tab-label active">Settings tab</a></nav><p style="color:var(--cpr-text-chat-failure)">Failure</p></div>';document.body.append(settings);});
 await page.locator('#native .window-content').evaluate(e=>e.insertAdjacentHTML('beforeend','<div class="weapon-mode"><ul><li><span>Aim</span><a data-fire-mode="aimed">O</a></li><li><span>Suppress</span><a data-fire-mode="suppressive">O</a></li></ul></div><div class="armor-1-location">Body</div><div class="armor-1-stats">11/11</div><div class="weapon-attack"><a>Attack</a></div><div class="weapon-name">Rifle</div>'));
 const settingsSnapshot=()=>page.locator('#client-settings').evaluate(e=>[e,...e.querySelectorAll('*')].map(node=>{const s=getComputedStyle(node);return [s.backgroundColor,s.color,s.borderColor,s.colorScheme];}));
 const lightSettings=await settingsSnapshot();
 await page.evaluate(()=>document.documentElement.dataset.cprTheme='darkmode');
 const darkSettings=await settingsSnapshot();
 await page.evaluate(()=>delete document.documentElement.dataset.cprTheme);
 await page.addStyleTag({content:'#client-settings button:hover{box-shadow:0 0 5px var(--color-shadow-primary)}'});
 const nativeSnapshot=()=>page.locator('#native-dialog').evaluate(e=>[e,...e.querySelectorAll('*')].map(node=>{const s=getComputedStyle(node);return [s.backgroundColor,s.color,s.borderColor,s.colorScheme];}));
 const settingsBaseline=await nativeSnapshot();
 await page.addStyleTag({content:'.skills-tab .items-list > .item:nth-child(even){background:var(--cpr-background-row-even)}.skills-tab .items-list > .item:nth-child(odd){background:var(--cpr-background-row-odd)}'});
 const before=await page.locator('#native').boundingBox();
 const baseline=await page.locator('#native .tab-label.active').evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.equal(baseline,'rgb(185, 2, 2)');
 // Small fixture renderer for the actual editor template, not a Foundry runtime.
 await page.evaluate(()=>{
  window.renderTemplateFixture=(template,data)=>{
   const tokens=template.split(/({{[^}]+}})/).filter(Boolean);
   const render=(start,end,context)=>{let output='';for(let i=start;i<end;i++) {
    const token=tokens[i];if(!token.startsWith('{{')){output+=token;continue;}
    const expr=token.slice(2,-2).trim();if(expr.startsWith('#')) {
     const [kind,key]=expr.slice(1).split(' ');let depth=1,j=i+1,otherwise=-1;
     for(;j<end;j++){if(tokens[j].startsWith('{{#'))depth++;if(tokens[j].startsWith('{{/'))depth--;if(depth===1&&tokens[j]==='{{else}}')otherwise=j;if(depth===0)break;}
     if(kind==='each'){for(const v of context[key]||[])output+=render(i+1,j,v);}else if(kind==='unless'?!context[key]:context[key])output+=render(i+1,otherwise<0?j:otherwise,context);else if(otherwise>=0)output+=render(otherwise+1,j,context);i=j;
    }else output+=String(context[expr]??'');
   }return output;};return render(0,tokens.length,data);
  };
  window.hooks={};window.Hooks={once:(n,f)=>hooks[n]=f,on:(n,f)=>hooks[n]=f};window.settings={};window.menus={};window.flags={alice:{},bob:{}};
  window.game={modules:new Map(),user:{id:'alice',getFlag:(m,k)=>flags[game.user.id][k],setFlag:async(m,k,v)=>{flags[game.user.id][k]=structuredClone(v);}},settings:{register:(m,k,v)=>{game.settings.settings.set(m+'.'+k,v);settings[k]=structuredClone(v.default);window.settingOptions=v;window.settingChanges??={};settingChanges[k]=v.onChange;},registerMenu:(m,k,v)=>menus[k]=v,get:(m,k)=>settings[k],set:async(m,k,v)=>{settings[k]=structuredClone(v);await settingChanges[k]?.(v);}}};
  window.foundry={utils:{randomID:()=>crypto.randomUUID?.()??String(Math.random()),mergeObject:(a,b)=>({...a,...b}),getRoute:path=>'/foundry/'+path}};
  settings.chatSkin='cyberpunk';settings.chatCards=true;
  game.settings.settings=new Map([['pneuma-visualtools.chatSkin',{choices:{cyberpunk:'Hub',off:'Native'}}]]);
  game.i18n={localize:x=>x};
  foundry.applications={api:{HandlebarsApplicationMixin:base=>base,ApplicationV2:class {
   static get defaultOptions(){return {};}
   _attachPartListeners(){} _onClose(){}
   async render(){let host=document.getElementById('pvt-theme-customizer');if(!host){host=document.createElement('div');host.id='pvt-theme-customizer';host.style.cssText='position:fixed;z-index:10;top:12px;left:12px;display:flex;flex-direction:column';host.className='window-app';document.body.prepend(host);}host.innerHTML='<div class="window-content">'+renderTemplateFixture(window.template,await this._prepareContext())+'</div>';this._attachPartListeners('content',host.querySelector('form'),{});return this;}
   async close(){this._onClose({});document.getElementById('pvt-theme-customizer')?.remove();}
  }}};
 });
 await page.evaluate(t=>window.template=t,await readFile(new URL('../dist/theme-customizer.hbs',import.meta.url),'utf8'));
 const sources=await Promise.all(['theme-palette','base-skins','theme-presets','theme-pickers','theme-customizer'].map(name=>readFile(new URL(`../dist/${name}.js`,import.meta.url),'utf8')));
 for(const [i,source] of sources.entries()){
   let script=source.replace(/^import .*\n/gm,'').replace(/^export /gm,'');
   if(i===3) script=script.replaceAll(/\bMODULE\b/g,'PICKER_MODULE');
   await page.addScriptTag({content:script});
 }
 await page.evaluate(()=>{
   foundry.applications.handlebars={renderTemplate:async(_path,context)=>renderTemplateFixture(window.template,context)};
   foundry.applications.api.DialogV2=class extends EventTarget {
     constructor(options){super();this.options=options;}
     render(){document.querySelector('#manager-dialog')?.remove();this.element=document.createElement('section');this.element.id='manager-dialog';this.element.style.cssText='width:650px;position:relative;z-index:2';this.element.className='pvt-theme-manager pvt-theme-dialog';this.element.innerHTML=this.options.content;for(const option of this.options.buttons){const button=document.createElement('button');button.textContent=option.label;button.onclick=()=>option.callback();this.element.append(button);}document.body.append(this.element);this.dispatchEvent(new Event('render'));}
     async close(){this.dispatchEvent(new Event('close'));this.element.remove();}
     static async confirm(){return window.confirmDelete;}
     static async prompt(options){
     const host=document.createElement('form');host.id='profile-dialog';host.innerHTML=options.content+'<button>Save theme</button>';
     document.body.append(host);options.render?.(null,{element:host});
     host.addEventListener('submit',async event=>{event.preventDefault();await options.ok.callback(event,null,{element:host});host.remove();});
   }};
   registerThemeCustomizer();hooks.ready();
   const form=document.createElement('form');form.id='pvt-settings';form.style.cssText='display:grid;grid-template-columns:1fr auto;width:480px';
   for(const [key,setting] of game.settings.settings) {
     if(!key.endsWith('Theme') || !setting.config || !setting.choices) continue;
     const select=document.createElement('select');select.name=key;form.append(select);
   }
   document.body.append(form);
   window.mount=()=>hooks.renderSettingsConfig({},form);
   mount();mount();
   window.applyPicks=async()=>{for(const select of form.querySelectorAll('select'))await game.settings.set('pneuma-visualtools',select.name.split('.')[1],select.value);};
 });
 const pick=k=>page.locator('select[name="pneuma-visualtools.'+k+'Theme"]');
 const manage=k=>page.locator('[data-pvt-manage="'+k+'Theme"]').click();
 const manager=page.locator('#manager-dialog');
 const make=async k=>{await manage(k);await manager.getByRole('button',{name:'+ Add theme',exact:true}).click();};
 const action=name=>manager.getByRole('button',{name,exact:true}).click();
 const apply=()=>page.evaluate(()=>applyPicks());
 const token=(selector,name)=>page.locator(selector).evaluate((node,key)=>getComputedStyle(node).getPropertyValue(key).trim(),name);
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend',
   '<section id="pvt-soundboard" class="application"><header class="window-header"><h1>Soundboard</h1></header><div class="window-content"><button class="ui-control">Play</button></div></section>'));
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend',
   '<section id="black-ice" class="sheet actor window-app"><header class="window-header"><button type="button">Close</button></header><div class="window-content"><form><div class="blackice-sheet" style="background-color:var(--cpr-background-border)"><input name="name" value="Raven"></div></form></div></section>'));
 const checkSoundboardCanvas=async()=>{
   for(const name of ['--pvt-ui-bg','--pvt-ui-field','--control-bg-color','--control-hover-bg-color','--control-active-icon-color']){
     assert.equal(await token('#pvt-soundboard',name),await token('#scene-controls',name),'Soundboard follows canvas '+name);
   }
   assert.equal(await token('#pvt-soundboard','--pvt-base-window'),'','Window overrides exclude the Soundboard');
 };
 assert.equal(await page.locator('#pvt-settings select').count(),4);
 assert.equal(await page.locator('[data-pvt-manage]').count(),4);
 await page.evaluate(()=>game.settings.set('pneuma-visualtools','visualSkinningEnabled',true));
 for(const area of ['window','canvas','sidebar'])for(const mode of ['dark','light']) {
   const id=area==='window'?'default-'+mode:mode;
   assert.equal(await pick(area).locator('option[value="'+id+'"]').textContent(),'Cyberpunk '+(mode==='dark'?'Dark':'Light'));
 }
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend',`
   <section id="catalog-fixture" class="application" style="position:fixed;bottom:0;left:0;z-index:1">
     <header class="window-header">NET Catalog</header>
     <div class="window-content">
       <nav class="pnt-catalog-tabs">
         <button aria-pressed="false">Programs</button><button aria-pressed="true">NET Objects</button>
       </nav>
       <div class="net-catalog-folders">
         <button aria-current="false">File</button><button aria-current="true">Password</button>
       </div>
     </div>
   </section>`));
 await page.addStyleTag({content:`
   .pnt-catalog-tabs button[aria-pressed="true"] { background:#b64e3129; border-color:#b64e31; font-weight:700; }
   .net-catalog-folders button { background:transparent; border:0; }
   .net-catalog-folders button[aria-current="true"] { background:#ffffff24; box-shadow:inset 2px 0 #b64e31; }
 `});
 const catalog=page.locator('#catalog-fixture');
 const catalogSelection={
   'pneuma-dark':{fill:'rgb(154, 138, 126)',mark:'rgb(111, 39, 0)'},
   'pneuma-light':{fill:'rgb(89, 77, 66)',mark:'rgb(255, 181, 115)'},
   'pneuma-hub':{fill:'rgb(27, 41, 50)',mark:'rgb(241, 206, 114)'},
 };
 const selectionStyle=button=>button.evaluate(element=>{
   const {backgroundColor,color,boxShadow,fontWeight}=getComputedStyle(element);
   return {backgroundColor,color,boxShadow,fontWeight};
 });
 for(const {id} of BASE_SKINS){
   await pick('window').selectOption(id);await apply();
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.cprTheme),undefined);
   if(id==='default-light') assert.deepEqual(await settingsSnapshot(),lightSettings);
   if(id==='default-dark') assert.deepEqual(await settingsSnapshot(),darkSettings);
   if(id.startsWith('default-')) {
     assert.equal((await selectionStyle(catalog.getByRole('button',{name:'NET Objects'}))).backgroundColor,'rgba(182, 78, 49, 0.16)','Cyberpunk retains the catalog accent');
   } else {
     const {fill,mark}=catalogSelection[id];
     const vars=baseVariables(id);
     assert.ok(contrast(vars['--pvt-window-selection-fill'],vars['--pvt-base-on-accent'])>=4.5,`${id} selection label contrast`);
     assert.ok(contrast(vars['--pvt-window-selection-fill'],vars['--pvt-window-selection-mark'])>=3,`${id} selection underline contrast`);
     await page.mouse.move(0,0);
     for(const [current,previous] of [['NET Objects','Programs'],['Password','File']]) {
       const selected=catalog.getByRole('button',{name:current});
       const unselected=catalog.getByRole('button',{name:previous});
       const restingStyle=await selectionStyle(selected);
       assert.equal(restingStyle.backgroundColor,fill,`${id} uses its selection fill for ${current}`);
       assert.notEqual(restingStyle.backgroundColor,(await selectionStyle(unselected)).backgroundColor,`${id} highlights ${current}`);
       assert.equal(restingStyle.fontWeight,'700');
       assert.equal(restingStyle.boxShadow,`${mark} 0px -2px 0px 0px inset`);
       await selected.hover();
       assert.deepEqual(await selectionStyle(selected),restingStyle,`${id} preserves selection on hover`);
       await page.mouse.move(0,0);
       await unselected.focus();
       await page.keyboard.press('Tab');
       assert.equal(await selected.evaluate(element=>element.matches(':focus-visible')),true);
       assert.equal(await selected.evaluate(element=>getComputedStyle(element).outlineWidth),'2px');
       assert.deepEqual(await selectionStyle(selected),restingStyle,`${id} preserves selection on keyboard focus`);
     }
   }
   if(id!=='pneuma-hub')continue;
   assert.deepEqual(await page.locator('#native-dialog button').evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.color,s.borderTopColor,s.borderRadius];}),['rgb(22, 49, 61)','rgb(181, 245, 247)','rgb(84, 135, 146)','3px'],'Hub standard buttons match blue chat controls');
   await page.locator('#native-dialog .window-content').evaluate(e=>e.insertAdjacentHTML('afterbegin','<nav class="tabs"><a class="item active" data-tab="identity">Identity</a><a class="item" data-tab="resources">Resources</a></nav>'));
   const selectedTab=page.locator('#native-dialog .tabs .active');
   assert.equal(await selectedTab.evaluate(e=>getComputedStyle(e).color),'rgb(241, 206, 114)','Hub configuration selection is gold');
   assert.equal(await selectedTab.evaluate(e=>getComputedStyle(e).boxShadow),'rgb(241, 206, 114) 0px -2px 0px 0px inset','Selected tab underline does not change layout');
   await page.locator('#native-dialog [data-tab="resources"]').hover();
   assert.equal(await page.locator('#native-dialog [data-tab="resources"]').evaluate(e=>getComputedStyle(e).textShadow),'rgb(85, 220, 231) 0px 0px 8px','Hub tab hover is cyan');
   await page.locator('#native-dialog button').hover();
   assert.equal(await page.locator('#native-dialog button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(35, 70, 83)','Hub button hover uses blue chat fill');
   assert.equal(await page.locator('#native-dialog button').evaluate(e=>getComputedStyle(e).boxShadow),'rgb(85, 220, 231) 0px 0px 6px 0px','Hub button hover is cyan');
   assert.equal(await page.locator('#pvt-custom-palette').count(),0);
   assert.deepEqual(await page.locator('#native .text-pill').evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.color,s.borderTopColor];}),['rgb(37, 37, 28)','rgb(241, 206, 114)','rgb(155, 135, 79)']);
   await page.locator('#native .items-header').evaluate(e=>{e.innerHTML='<span class="item-name">Combat skills</span><span class="item-detail skill-mod-value">MOD</span><span class="item-detail skill-level">LVL</span><span class="item-detail">Base</span><span class="item-detail skill-favorite"><i class="fa-eye">Eye</i></span>';});
   assert.equal(await page.locator('#native .items-header .item-name').evaluate(e=>getComputedStyle(e).color),'rgb(181, 245, 247)');
   await page.locator('#native .window-content').evaluate(e=>e.insertAdjacentHTML('beforeend','<div class="section-name">Armor</div><div class="items-header lower-heading">Ranged</div>'));
   for(const selector of ['.section-name','.lower-heading'])assert.equal(await page.locator('#native '+selector).evaluate(e=>getComputedStyle(e).color),'rgb(181, 245, 247)','Hub lower section headings match button text');
   for(const selector of ['.skills-tab .items-header','.section-name','.lower-heading'])assert.equal(await page.locator('#native '+selector).evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(10, 18, 23)','Hub section headers retain dark backgrounds under native important rules');
   assert.equal(await page.locator('#native').evaluate(e=>getComputedStyle(e).getPropertyValue('--cpr-background-tab-underlay').trim()),'#548792','Hub diagonals use muted blue');
   for(const selector of ['.item-detail','.fa-eye']) {
    assert.equal(await page.locator('#native .items-header '+selector).first().evaluate(e=>getComputedStyle(e).color),'rgb(161, 182, 192)');
   }
   assert.equal(await page.locator('#native .tab-label.active').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 28, 35)','Hub selected sheet tab retains its dark fill');
   assert.equal(await page.locator('#native .tab-label.active').evaluate(e=>getComputedStyle(e).boxShadow),'rgb(241, 206, 114) 0px -2px 0px 0px inset','Hub selected sheet tab matches configuration underline');
   assert.equal(await page.locator('#native .tab-label:not(.active)').evaluate(e=>getComputedStyle(e).color),'rgb(84, 135, 146)','Hub inactive sheet tabs use muted blue text');
   assert.equal(await page.locator('#native .tab-label.active .tab-highlight').evaluate(e=>getComputedStyle(e).color),'rgb(241, 206, 114)','Selected sheet tab text is gold');
   assert.equal(await page.locator('#native h2').evaluate(e=>getComputedStyle(e).borderBottomColor),'rgb(85, 220, 231)','Hub fine dividers keep cyan');
   assert.equal(await page.locator('#native').evaluate(e=>getComputedStyle(e).getPropertyValue('--cpr-background-border').trim()),'#303b40','Hub structural frames are muted');
   for(const selector of ['.item-name > a[data-roll-type="skill"]','.weapon-mode li > span','.armor-1-location']) {
    assert.equal(await page.locator('#native '+selector).first().evaluate(e=>getComputedStyle(e).color),'rgb(161, 182, 192)','Hub secondary labels use chat grey');
   }
   for(const selector of ['.skill-base','.armor-1-stats','.weapon-attack a','.weapon-name']) {
    assert.equal(await page.locator('#native '+selector).evaluate(e=>getComputedStyle(e).color),'rgb(229, 239, 241)','Hub values and primary controls stay bright');
   }

 }
 await catalog.evaluate(element=>element.remove());
 await pick('window').selectOption('default-light');await pick('canvas').selectOption('dark');await pick('sidebar').selectOption('light');await apply();
 await checkSoundboardCanvas();
 assert.equal(await token('#scene-controls','--pvt-ui-bg'),'#232b2b');assert.equal(await token('#sidebar','--pvt-ui-bg'),'#eaeaea');
 assert.equal(await page.evaluate(()=>game.settings.settings.get('pneuma-visualtools.classicCanvasAccent').config),false);
 const barButton=page.locator('#pneuma-combat-bar .ui-control');
 assert.equal(await token('#pneuma-combat-bar .ui-control','--control-bg-color'),'#232b2b');
 await pick('canvas').selectOption({label:'Pneuma Hub'});await apply();
 await checkSoundboardCanvas();
 assert.equal(await token('#scene-controls','--pvt-ui-bg'),'#101e26b3');
 assert.equal(await token('#pneuma-combat-bar','--pvt-ui-border'),'#548792');
 assert.equal(await token('#scene-controls','--pvt-ui-active'),'#f1ce72b3');
 assert.match(await token('html','--pvt-canvas-glow'),/#55dce7/);
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#eaeaea');
 const dockStyles = await page.addStyleTag({content:await readFile(new URL('../dist/pneuma-visualtools.css',import.meta.url),'utf8')});
 await page.locator('#pneuma-combat-bar').evaluate(bar=>{
   const dock=document.createElement('div');
   dock.id='pvt-bottom-dock';
   bar.before(dock);
   dock.append(bar);
   bar.insertAdjacentHTML('beforeend',`<footer>
     <button class="ui-control icon fa-hand active" data-action="mode" aria-pressed="true">Select</button>
     <button class="ui-control icon fa-person-walking" data-action="mode" aria-pressed="false">Move</button>
   </footer>`);
 });
 const activeMode=page.locator('#pneuma-combat-bar [data-action="mode"][aria-pressed="true"]');
 const inactiveMode=page.locator('#pneuma-combat-bar [data-action="mode"][aria-pressed="false"]');
 const amber='color(srgb 0.945098 0.807843 0.447059)';
 const assertMovementInk=async()=>{
   assert.equal(await activeMode.evaluate(button=>getComputedStyle(button,'::before').color),amber);
   assert.equal(await inactiveMode.evaluate(button=>getComputedStyle(button).color),'rgb(181, 245, 247)');
 };
 for (const dockId of ['pvt-bottom-dock','pneuma-bottom-dock','floating']) {
   await page.locator('#pneuma-combat-bar').evaluate((bar,id)=>{
     bar.parentElement.id=id;
     if (id === 'floating') bar.parentElement.replaceWith(bar);
     for (const button of bar.querySelectorAll('[data-action="mode"]')) {
       const selected=button.classList.contains(id==='pvt-bottom-dock'?'fa-hand':'fa-person-walking');
       button.classList.toggle('active',selected);
       button.setAttribute('aria-pressed',String(selected));
     }
   },dockId);
   await assertMovementInk();
   if (dockId==='pvt-bottom-dock') assert.equal(await activeMode.evaluate(button=>getComputedStyle(button).backgroundColor),'rgba(0, 0, 0, 0)');
   await activeMode.hover();
   assert.equal(await activeMode.evaluate(button=>getComputedStyle(button,'::before').color),amber);
   await page.mouse.move(0,0);
 }
 await page.locator('#pneuma-combat-bar footer').evaluate(footer=>footer.remove());
 await dockStyles.evaluate(style=>style.remove());
 await pick('canvas').selectOption('pneuma-classic');await apply();
 await checkSoundboardCanvas();
 await page.evaluate(async()=>{
   await game.settings.set('pneuma-visualtools','classicCanvasAccent','#00abcd');
   const control=document.createElement('button');control.className='ui-control';control.textContent='Tool';document.querySelector('#scene-controls').append(control);
 });
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<aside id="token-hud" class="placeable-hud"><section class="pneuma-combat-menu"><strong class="combat-heading">Ranged</strong><button type="button" class="combat-weapon-name ui-control">Rifle</button><button type="button" class="combat-weapon-mode ui-control" disabled>Aim</button></section></aside>'));
 const weapon=page.locator('#token-hud .combat-weapon-name');
 const weaponStyle=key=>weapon.evaluate((el,k)=>getComputedStyle(el)[k],key);
 assert.equal(await weaponStyle('backgroundColor'),'rgba(0, 0, 0, 0)');
 assert.equal(await page.locator('.combat-heading').evaluate(el=>getComputedStyle(el).borderTop),'1px solid rgb(0, 171, 205)');
 if(process.env.PNEUMA_CT_MENU_CSS) {
   await page.addStyleTag({content:await readFile(process.env.PNEUMA_CT_MENU_CSS,'utf8')});
   assert.equal(await page.locator('.pneuma-combat-menu').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0.7)');
 }
 await weapon.hover();assert.match(await weaponStyle('boxShadow'),/0, 171, 205/);
 assert.equal(await page.locator('.combat-weapon-mode').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 const control=page.locator('#scene-controls .ui-control');
 const style=prop=>control.evaluate((el,p)=>getComputedStyle(el)[p],prop);
 assert.equal(await style('backgroundColor'),'rgba(0, 0, 0, 0.7)');
 assert.equal(await style('borderTop'),'1px solid rgb(0, 0, 0)');
 await control.hover();assert.match(await style('boxShadow'),/rgb\(0, 171, 205\)/);
 await page.mouse.move(0,0);await control.evaluate(el=>el.setAttribute('aria-pressed','true'));
 assert.match(await style('boxShadow'),/inset/);
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#eaeaea');
 await pick('canvas').selectOption('dark');await apply();
 assert.equal(await token('html','--pvt-classic-accent'),'');
 const personal={};
 for(const area of ['window','canvas','sidebar']){
   await make(area);const dialog=manager.locator('.pvt-inspector');
   await dialog.locator('[name=themeName]').fill('My '+area);
   await dialog.locator('[name=background]').fill('#334455');
   if(area==='canvas'){
     const preview=dialog.locator('.pvt-canvas-preview button');
     const opacity=dialog.locator('[name=idleTransparency]');
     assert.equal(await opacity.inputValue(),'30');
     const hover=dialog.locator('[name=hoverTransparency]');assert.equal(await hover.inputValue(),'60');
     await opacity.fill('100');assert.equal(await dialog.locator('[data-idle-percent]').innerText(),'100%');
     assert.equal(await preview.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(51, 68, 85, 0)');
     assert.equal(await preview.evaluate(el=>getComputedStyle(el).opacity),'1');
     await opacity.fill('50');
     await hover.fill('80');await dialog.locator('[name=field]').fill('#335577');
     await dialog.locator('[name=useGlow]').check();await dialog.locator('[name=glow]').fill('#bb22dd');
     await preview.hover();assert.equal(await preview.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(51, 85, 119, 0.2)');assert.match(await preview.evaluate(el=>getComputedStyle(el).boxShadow),/187, 34, 221/);
   }
   await action('Save theme');
   personal[area]=await pick(area).inputValue();assert.match(personal[area],/^personal-/);
 }
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#eaeaea','Creating a theme stages the selection until Settings is saved');
 await apply();
 assert.equal(await token('#native','--pvt-base-window'),'#334455');
 await checkSoundboardCanvas();
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#334455');assert.equal(await token('#scene-controls','--pvt-ui-bg'),'#33445580');
 await weapon.hover();assert.equal(await weaponStyle('backgroundColor'),'rgba(51, 85, 119, 0.2)');assert.match(await weaponStyle('boxShadow'),/187, 34, 221/);
 await barButton.hover();assert.match(await barButton.evaluate(el=>getComputedStyle(el).boxShadow),/187, 34, 221/);
 await control.hover();assert.equal(await style('backgroundColor'),'rgba(51, 85, 119, 0.2)');assert.match(await style('boxShadow'),/187, 34, 221/);
 await make('palette');
 await page.locator('[name=themeName]').fill('My RED palette');
 await page.locator('[name=method]').selectOption('manual');
 await page.locator('[name=mode]').selectOption('dark');
 await page.locator('[name=custom-dark-main]').fill('#9817af');
 await action('Save theme');
 await apply();
 assert.equal(await token('#native','--pvt-custom-main'),'#9817af');
 await pick('canvas').selectOption('native');await apply();
 await checkSoundboardCanvas();
 assert.equal(await token('#pneuma-combat-bar .ui-control','--pvt-ui-bg'),'');
 assert.equal(await token('#scene-controls','--pvt-ui-bg'),'');assert.equal(await token('#sidebar','--pvt-ui-bg'),'#334455');
 await page.evaluate(()=>{document.querySelectorAll('[data-pvt-manage]').forEach(b=>b.remove());mount();});
 assert.equal(await pick('sidebar').inputValue(),personal.sidebar);
 await pick('palette').selectOption('builtin-1');await apply();assert.equal(await token('#native','--pvt-custom-main'),'#64a9b6');
 const iceSheet=page.locator('#black-ice .blackice-sheet');
 assert.equal(await iceSheet.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(100, 169, 182)');
 assert.equal(await token('#black-ice button','border-top-color'),'rgb(100, 169, 182)');
 assert.equal(await token('#black-ice','--cpr-background-foundry-hover'),'#64a9b6');
 await page.evaluate(()=>game.settings.set('pneuma-visualtools','visualSkinningEnabled',false));
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'');
 assert.notEqual(await iceSheet.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(100, 169, 182)');
 await page.evaluate(()=>game.settings.set('pneuma-visualtools','visualSkinningEnabled',true));
 for(const area of ['palette','window','canvas','sidebar']){
   const oldName=area==='palette'?'My RED palette':'My '+area;
   await manage(area);
   assert.ok(await manager.getByRole('button',{name:'Foundry default',exact:true}).isVisible());
   const id=await pick(area).locator('option').evaluateAll((options,name)=>options.find(o=>o.textContent===name).value,oldName);
   await pick(area).selectOption(id);await apply();
   await action(oldName);
   const editor=manager.locator('.pvt-properties');
   assert.equal(await editor.locator('[name=themeName]').inputValue(),oldName);
   const name='Updated '+area;
   await editor.locator('[name=themeName]').fill(name);
   if(area==='palette'){
     assert.equal(await editor.locator('[name=custom-dark-main]').inputValue(),'#9817af');
     await editor.locator('[name=custom-dark-main]').fill('#11bb88');
   }else{
     assert.equal(await editor.locator('[name=background]').inputValue(),'#334455');
     await editor.locator('[name=background]').fill('#112233');
   }
   await action('Save theme');
   assert.equal(await pick(area).inputValue(),id);
   const entry=await page.evaluate(id=>settings.personalThemes.find(p=>p.id===id),id);
   assert.equal(area==='palette'?entry.palette.dark.main:entry.colors.background,area==='palette'?'#11bb88':'#112233');
   await page.evaluate(()=>window.confirmDelete=false);await action('Delete');
   assert.equal(await pick(area).inputValue(),id);
   await page.evaluate(()=>window.confirmDelete=true);await action('Delete');
   assert.equal(await pick(area).inputValue(),'native');
   assert.equal(await pick(area).locator('option').evaluateAll((options,id)=>options.some(o=>o.value===id),id),false);
 }
 await manager.getByLabel('Theme area').selectOption('canvasTheme');
 await action('Pneuma Classic (v12)');
 assert.equal(await manager.locator('[name=idleTransparency]').isDisabled(),true);
 await action('Customize a copy');
 assert.equal(await manager.locator('[name=themeName]').inputValue(),'My Pneuma Classic (v12)');
 assert.equal(await manager.locator('[name=idleTransparency]').inputValue(),'30');
 await manager.locator('[name=idleTransparency]').fill('45');
 await action('Save theme');
 assert.match(await pick('canvas').inputValue(),/^personal-/);
 await action('Pneuma Classic (v12)');
 assert.equal(await manager.locator('[name=idleTransparency]').inputValue(),'30');
 await action('Pneuma Hub');
 assert.equal(await manager.locator('[name=background]').isDisabled(),true);
 await action('Customize a copy');
 assert.equal(await manager.locator('[name=themeName]').inputValue(),'My Pneuma Hub');
 assert.equal(await manager.locator('[name=glow]').inputValue(),'#55dce7');
 assert.equal(await manager.locator('[name=idleTransparency]').inputValue(),'30');
 assert.equal(await manager.locator('[name=hoverTransparency]').inputValue(),'60');
 await action('Save theme');await apply();
 assert.equal(await token('#scene-controls','--pvt-ui-bg'),'#101e26b3');
 await pick('sidebar').selectOption('native');await apply();
 await page.addStyleTag({content:'#sidebar {--sidebar-folder-color:#543c2a} .folder-header {background-color:var(--sidebar-folder-color)}'});
 await page.locator('#sidebar').evaluate(el=>{el.innerHTML='<div class="sidebar-tab"><header class="folder-header">Default</header><header class="folder-header" style="background-color:#126734">Colored</header><button class="create-entry">Create</button><a class="button" role="button">Action</a><button class="ui-control active">Tab</button><article class="chat-message"><button>Card</button></article></div>';});
 const sidebarColor=selector=>page.locator('#sidebar '+selector).evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.locator('#sidebar .sidebar-tab').evaluate(el=>el.insertAdjacentHTML('beforeend',`
   <div class="playlists-sidebar"><div class="directory-list">
     <button type="button" class="inline-control inactive" data-action="soundRepeat" aria-label="Repeat"></button>
   </div></div>`));
 const repeat = page.locator('#sidebar [data-action="soundRepeat"]');
 const repeatStyle = () => repeat.evaluate(el=>{
   const style = getComputedStyle(el);
   return [style.backgroundColor, style.color];
 });
 const folderColors=()=>page.locator('#sidebar .folder-header').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundColor));
 const originals=await folderColors(),nativeCard=await sidebarColor('.chat-message button');
 for(const mode of ['light','dark','pneuma-hub']){
   await pick('sidebar').selectOption(mode);await apply();
   assert.deepEqual(await folderColors(),originals);
   assert.equal(await sidebarColor('.chat-message button'),nativeCard);
   const off = await repeatStyle();
   await repeat.evaluate(el=>el.classList.remove('inactive'));
   const on = await repeatStyle();
   assert.notEqual(on[0],off[0],`${mode}: repeat on has a distinct fill`);
   assert.notEqual(on[1],off[1],`${mode}: repeat on has a distinct icon color`);
   await repeat.hover();
   await page.waitForFunction(() => !document.querySelector('[data-action="soundRepeat"]').getAnimations().length);
   assert.deepEqual(await repeatStyle(),on,`${mode}: hover preserves repeat on styling`);
   await page.mouse.move(0,0);
   await repeat.evaluate(el=>el.classList.add('inactive'));
 }
 assert.equal(await sidebarColor('.create-entry'),'rgb(22, 49, 61)');
 assert.equal(await sidebarColor('a.button'),'rgb(22, 49, 61)');
 assert.equal(await sidebarColor('.ui-control.active'),'rgb(241, 206, 114)');
 await page.locator('#sidebar .ui-control.active').hover();
 assert.equal(await sidebarColor('.ui-control.active'),'rgb(241, 206, 114)');
 const idleFill = await sidebarColor('.create-entry');
 await page.locator('#sidebar .create-entry').hover();
 await page.waitForFunction(() => !document.querySelector('#sidebar .create-entry').getAnimations().length);
 assert.notEqual(await sidebarColor('.create-entry'),idleFill,'Sidebar hover stays distinct after transitions finish');
 const sidebarButton = page.locator('#sidebar .create-entry');
 const edge = () => sidebarButton.evaluate(el => {
   const style = getComputedStyle(el);
   return [style.borderTopColor,style.outlineColor,style.outlineStyle,style.boxShadow];
 });
 assert.deepEqual(await edge(),['rgb(85, 220, 231)','rgb(85, 220, 231)','solid','rgb(85, 220, 231) 0px 0px 4px 0px']);
 await page.locator('#sidebar a.button').hover();
 assert.equal((await edge())[0],'rgb(84, 135, 146)');
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#101e26');
 assert.equal(await token('#sidebar','--pvt-ui-active'),'#f1ce72');
 assert.equal(await token('#scene-controls','--pvt-ui-bg'),'#101e26b3');
 await manager.getByLabel('Theme area').selectOption('sidebarTheme');
 await action('Customize a copy');
 assert.equal(await manager.locator('[name=themeName]').inputValue(),'My Pneuma Hub');
 assert.equal(await manager.locator('[name=field]').inputValue(),'#16313d');
 await action('Save theme');await apply();
 assert.match(await pick('sidebar').inputValue(),/^personal-/);
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#101e26');
 for (const area of ['palette','window','canvas','sidebar']) {
   await manage(area);
   const savedChoice=()=>page.evaluate(key=>settings[key],area+'Theme');
   const original=await savedChoice();
   const choice=await pick(area).locator('option').evaluateAll((options,id)=>{
     const option=options.find(o=>o.value!==id && o.value!=='native');
     return {name:option.textContent,id:option.value};
   },original);
   await action(choice.name);
   await action('Select theme');
   assert.equal(await savedChoice(),choice.id);
   await action('Foundry default');
   await action('Done');
   await manager.waitFor({state:'detached'});
   assert.equal(await savedChoice(),'native');
   assert.equal(await pick(area).inputValue(),'native');
 }
 await manage('sidebar');
 await action('Pneuma Dark');
 await action('Select theme');
 assert.equal(await token('#sidebar','--pvt-ui-bg'),'#202020');
 assert.equal(await sidebarColor('.create-entry'),'rgba(25, 25, 25, 0.7)');
 await sidebarButton.hover();
 assert.equal(await sidebarColor('.create-entry'),'rgba(25, 25, 25, 0.4)');
 assert.equal((await edge())[0],'rgb(241, 206, 114)');
 assert.equal(await sidebarColor('.ui-control.active'),'rgb(241, 206, 114)');
 assert.deepEqual(await folderColors(),originals);
 assert.equal(await sidebarColor('.chat-message button'),nativeCard);
 console.log('Theme management (edit, rename, delete and cancel) passed for all four areas.');
 console.log('Four Foundry settings rows, scoped native bases, personal theme creation, staged selection, saved colors, master switch and independent surfaces passed.');
}finally{await browser.close();}
