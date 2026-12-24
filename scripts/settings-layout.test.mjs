
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');const browser=await chromium.launch({channel:'msedge',headless:true});
try{const page=await browser.newPage();await page.setContent('<form><div class="form-group"><input name="pneuma-visualtools.chatSkin" value="compact"></div><div class="form-group"><input type="checkbox" name="pneuma-visualtools.chatCards" checked></div><div class="form-group"><input name="pneuma-visualtools.chatFallbackImage" value="old.webp"></div><div class="form-group"><input type="checkbox" name="pneuma-visualtools.weaponAnimations" checked></div><div class="form-group"><input name="pneuma-visualtools.weaponLighting" type="checkbox" checked="checked"></div></form>');
await page.evaluate(()=>{window.Hooks={on:(_name,handler)=>window.renderSettings=handler,once:(name,handler)=>{if(name==='ready')window.onReady=handler;}};window.expandCalls=0;window.ui={sidebar:{expanded:false,expand(){this.expanded=true;expandCalls++;}}};window.game={settings:{register:(_m,k,v)=>{if(k==='expandSidebarOnLoad')window.sidebarSetting=v;},get:()=>window.sidebarEnabled??false}};});
await page.addScriptTag({content:(await readFile(new URL('../dist/settings-layout.js',import.meta.url),'utf8')).replace(/export /g,'')});
await page.evaluate(()=>{
 const form=document.querySelector('form');
 for(const key of ['actorHeaderButtons','hideNotificationInput','notificationLimit','notificationDuration','simplifiedTokenProperties','weaponEffectMenu','weaponLightMenu','tokenEffects','fixEscapeKey','effectsPreview','screenEffects','expandSidebarOnLoad','tokenArtHoverSettings','tokenArtHoverEnabled']){
   const row=document.createElement('div');row.className='form-group';
   row.innerHTML=key.endsWith('Menu')||key==='tokenArtHoverSettings'?'<button data-key="pneuma-visualtools.'+key+'">Configure</button>':key==='effectsPreview'?'<button data-key="pneuma-visualtools.effectsPreview">Preview effects</button>':'<input type="checkbox" name="pneuma-visualtools.'+key+'" '+(key==='tokenArtHoverEnabled'?'checked':'')+'>';
   form.append(row);
 }
});
await page.evaluate(()=>{registerVisualSettings();renderSettings({},document.querySelector('form'));renderSettings({},document.querySelector('form'));});
assert.equal(await page.locator('form > fieldset[data-pvt-settings-master]').count(),5);
assert.equal(await page.locator('form fieldset .form-group').count(),0);
assert.equal(await page.locator('form > .form-group').count(),19);
assert.equal(await page.locator('[data-pvt-settings-master="chatCards"] + .form-group').first().locator('input').getAttribute('name'),'pneuma-visualtools.chatCards');
await page.locator('[name="pneuma-visualtools.chatFallbackImage"]').fill('picked.webp');
await page.locator('[name="pneuma-visualtools.chatCards"]').uncheck();assert.equal(await page.locator('[name="pneuma-visualtools.chatFallbackImage"]').evaluate(input=>input.closest('.form-group').inert),true);
assert.equal(await page.evaluate(()=>new FormData(document.querySelector('form')).get('pneuma-visualtools.chatFallbackImage')),'picked.webp');
await page.locator('[name="pneuma-visualtools.chatCards"]').check();assert.equal(await page.locator('[name="pneuma-visualtools.chatFallbackImage"]').evaluate(input=>input.closest('.form-group').inert),false);
for(const [heading,keys] of [['Attack Visuals',['weaponAnimations','weaponEffectMenu','weaponLighting','weaponLightMenu']],['UI Tweaks',['expandSidebarOnLoad','fixEscapeKey','simplifiedTokenProperties','actorHeaderButtons','hideNotificationInput','notificationLimit','notificationDuration']],['Token Art Hover',['tokenArtHoverEnabled','tokenArtHoverSettings']],['Effects',['screenEffects','tokenEffects','effectsPreview']]]){
 const members=await page.getByText(heading,{exact:true}).evaluate(legend=>{
   const rows=[];let row=legend.parentElement.nextElementSibling;
   while(row?.matches('.form-group')){const el=row.firstElementChild;rows.push([el.name || el.dataset.key,row.inert]);row=row.nextElementSibling;}
   return rows;
 });
 assert.deepEqual(members,keys.map(key=>['pneuma-visualtools.'+key,false]));
}
await page.locator('[name="pneuma-visualtools.tokenArtHoverEnabled"]').uncheck();
assert.equal(await page.locator('[data-key="pneuma-visualtools.tokenArtHoverSettings"]').evaluate(e=>e.parentElement.inert),true);
await page.locator('[name="pneuma-visualtools.weaponAnimations"]').uncheck();
assert.equal(await page.locator('[data-key="pneuma-visualtools.weaponEffectMenu"]').evaluate(e=>e.parentElement.inert),true);
assert.equal(await page.locator('[data-key="pneuma-visualtools.weaponLightMenu"]').evaluate(e=>e.parentElement.inert),false);
await page.locator('[name="pneuma-visualtools.weaponLighting"]').uncheck();
assert.equal(await page.locator('[data-key="pneuma-visualtools.weaponLightMenu"]').evaluate(e=>e.parentElement.inert),true);
assert.equal(await page.evaluate(()=>sidebarSetting.scope),'user');
assert.equal(await page.evaluate(()=>sidebarSetting.default),false);
await page.evaluate(()=>{onReady();});assert.equal(await page.evaluate(()=>expandCalls),0);
await page.evaluate(()=>{window.sidebarEnabled=true;onReady();onReady();});assert.equal(await page.evaluate(()=>expandCalls),1);
await page.setContent('<section class="pneuma-chat-composer"><div id="chat-controls"><button class="ui-control icon fa-solid"></button></div></section>');
await page.addStyleTag({content:'.fa-solid {font-family: "Font Awesome 6 Free";font-weight:900} .fa-solid::before {content:"x"}'});
await page.addStyleTag({content:await readFile(new URL('../dist/chat-cards.css',import.meta.url),'utf8')});
assert.match(await page.locator('.icon').evaluate(el=>getComputedStyle(el,'::before').fontFamily),/Font Awesome/);
console.log('Sidebar startup preference and skinned chat icon font passed.');
console.log('Master-first groups, inert dependents with preserved native submission, idempotence and v13 render hook passed.');}finally{await browser.close();}
