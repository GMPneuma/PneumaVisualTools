import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {diceFiles, systemDie} from '../dist/chat-dice.js';
const {chromium} = await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || 'playwright');
assert.equal(diceFiles.length,31);
for(const [source,file] of [
  ['black/d10_1.svg','d10_1'], ['red/d10_10.svg','critical_d10_10'],
  ['black/d10_10_preem.svg','d10_preem'], ['red/d10_1_fail.svg','critical_d10_fail'],
  ['black/d6_6.svg','d6_6'], ['red/d6_6_preem.svg','d6_6_preem']
]) assert.equal(systemDie('systems/cyberpunk-red-core/icons/dice/'+source).file,file);
for(const source of ['black/d10_11.svg','black/d6_0.svg','black/d20_1.svg'])
  assert.equal(systemDie('systems/cyberpunk-red-core/icons/dice/'+source),undefined);
for(const file of diceFiles) assert.ok((await readFile(new URL('../dist/dice-pneuma-'+file+'.webp',import.meta.url))).length>100);
const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>console.error('Browser error:',error.message));
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="purple"/></svg>';
  await page.route('http://dice.test/**',route=>route.request().url()==='http://dice.test/'
    ? route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'})
    : route.request().url().includes('/missing/') ? route.fulfill({status:404,body:''}) : route.fulfill({contentType:'image/svg+xml',body:svg}));
  await page.goto('http://dice.test/');
  await page.setContent('<base href="http://dice.test/"><section class="chat-message pneuma-chat-card" id="card"></section>');
  await page.addStyleTag({content:await readFile(new URL('../dist/chat-dice.css',import.meta.url),'utf8')});
  await page.evaluate(()=>{
    window.values={chatCards:true,chatSkin:"technical"};window.registered={};window.hooks={};window.menus={};
    window.game={user:{isGM:true},modules:new Map([['pneuma-visualtools',{}]]),settings:{
      register:(_m,key,config)=>{registered[key]=config;values[key]=config.default;},
      registerMenu:(_m,key,config)=>menus[key]=config,
      get:(_m,key)=>values[key],set:async(_m,key,value)=>{values[key]=value;registered[key]?.onChange?.(value);hooks.updateSetting?.({key:"pneuma-visualtools."+key});}
    }};
    window.Hooks={on:(key,handler)=>hooks[key]=handler};
    let nextId=0;
    window.foundry={utils:{randomID:()=>`set-${++nextId}`,mergeObject:(a,b)=>({...a,...b})}};
    foundry.applications={api:{ApplicationV2:class {render(){} _attachPartListeners(){}},HandlebarsApplicationMixin:base=>base},apps:{}};
    foundry.applications.apps.FilePicker=class {static implementation=class {constructor(options){this.options=options;}render(){this.options.callback('custom');}}};
  });
  await page.addScriptTag({type:'module',content:(await readFile(new URL('../dist/chat-dice.js',import.meta.url),'utf8'))+'\nwindow.diceAPI={registerChatDice,replaceChatDice,refreshChatDice,customDicePath,diceFiles,diceSets,renderTooltipDice};registerChatDice();'});
  await page.waitForFunction(()=>!!window.diceAPI);
  await page.evaluate(()=>{
    if ('chatDiceEnabled' in registered) throw Error('Obsolete switch registered');
    const card=document.createElement('article');card.className='chat-message';
    card.innerHTML='<img src="systems/cyberpunk-red-core/icons/dice/black/d6_3.svg">';
    hooks.renderChatMessageHTML({},card);
    if(card.classList.contains('pvt-chat-dice')||card.querySelector('img').dataset.pvtDieOriginal)throw Error('Unskinned card received dice');
  });
  const settingsSource=(await readFile(new URL('../dist/settings-save.js',import.meta.url),'utf8'))+
    '\nconst {customDicePath,diceFiles,diceSets,refreshChatDice}=window.diceAPI;\n'+
    (await readFile(new URL('../dist/chat-dice-settings.js',import.meta.url),'utf8')).replace(/^import .*;\s*/gm,'');
  await page.addScriptTag({type:'module',content:settingsSource+'\nwindow.ChatDiceSettings=ChatDiceSettings;registerChatDiceMenu();'});
  await page.waitForFunction(()=>!!window.ChatDiceSettings);
  await page.evaluate(()=>{
    const stock=file=>'systems/cyberpunk-red-core/icons/dice/'+file+'.svg';
    document.querySelector('#card').innerHTML='<div class="d10-dice-div"><img id="normal" src="'+stock('black/d10_8')+'"><img id="critical" src="'+stock('red/d10_1_fail')+'"></div><div class="d6-dice-div"><img id="six1" class="d6-60" src="'+stock('black/d6_6')+'"><img id="six2" src="'+stock('black/d6_6')+'"></div><img id="portrait" src="portrait.svg">';
    hooks.renderChatMessageHTML({},document.querySelector('#card'));
  });
  assert.match(await page.locator('#normal').getAttribute('src'),/dice-pneuma-d10_8.webp$/);
  assert.match(await page.locator('#critical').getAttribute('src'),/dice-pneuma-critical_d10_fail.webp$/);
  for(const id of ['six1','six2'])assert.match(await page.locator('#'+id).getAttribute('src'),/d6_6_preem.webp$/);
  assert.equal(await page.locator('#portrait').getAttribute('src'),'portrait.svg');
  await page.evaluate(()=>{
    const card=document.querySelector('#card'),query=card.querySelectorAll.bind(card);
    window.diceScans=0;card.querySelectorAll=function(selector){if(selector==='img[src]')diceScans++;return query(selector);};
    for(let i=0;i<100;i++){const result=document.createElement('span');result.textContent='Effect applied';card.append(result);}
  });
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await page.evaluate(()=>diceScans),0,'unrelated card changes never scan dice');
  await page.evaluate(()=>document.querySelector('#six2').remove());
  await page.waitForFunction(()=>document.querySelector('#six1').getAttribute('src').endsWith('d6_6.webp'));
  assert.equal(await page.evaluate(()=>diceScans),1,'removing a six updates the remaining die once');
  await page.evaluate(()=>{
    const group=document.querySelector('#six1').parentElement;
    for(let i=0;i<100;i++){const image=document.createElement('img');image.src='systems/cyberpunk-red-core/icons/dice/black/d6_6.svg';group.append(image);}
  });
  await page.waitForFunction(()=>document.querySelector('#six1').getAttribute('src').endsWith('d6_6_preem.webp'));
  assert.equal(await page.evaluate(()=>diceScans),2,'a burst of dice additions shares one scan');
  assert.equal(await page.locator('#six1').evaluate(el=>el.getBoundingClientRect().width),60,'native-only card constrains D6 replacement');
  await page.evaluate(()=>game.settings.set('pneuma-visualtools','chatCards',false));
  assert.match(await page.locator('#normal').getAttribute('src'),/black\/d10_8.svg$/);
  await page.evaluate(()=>{
    window.diceScans=0;
    document.querySelector('#card').insertAdjacentHTML('beforeend','<img id="disabled-late" src="systems/cyberpunk-red-core/icons/dice/black/d10_2.svg">');
  });
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.evaluate(()=>diceScans),0,'disabled dice perform no scans for late images');
  assert.match(await page.locator('#disabled-late').getAttribute('src'),/black\/d10_2.svg$/);
  await page.evaluate(()=>{
    const card=document.createElement('article');card.className='chat-message pneuma-chat-card';
    card.innerHTML='<img src="systems/cyberpunk-red-core/icons/dice/black/d10_2.svg">';document.body.append(card);
    card.querySelectorAll=()=>{throw Error('disabled new card must not be scanned');};
    hooks.renderChatMessageHTML({},card);card.remove();
  });
  await page.evaluate(async()=>{
    await game.settings.set('pneuma-visualtools','chatDiceSets',[{id:'custom',name:'Custom',folder:'custom',extension:'png'}]);
    await game.settings.set('pneuma-visualtools','chatDiceSet','custom');
    await game.settings.set('pneuma-visualtools','chatCards',true);
  });
  assert.equal(await page.locator('#normal').getAttribute('src'),'custom/d10_8.png');
  assert.equal(await page.locator('#critical').getAttribute('src'),'custom/critical_d10_fail.png');
  await page.evaluate(()=>{
    const host=document.createElement('article');host.className='chat-message pneuma-chat-card';host.id='native-rolls';
    const native=(dice,formula,total)=>'<div class="dice-roll" data-action="expandRoll"><div class="dice-result"><div class="dice-formula">'+formula+'</div><div class="dice-tooltip"><section class="tooltip-part"><span class="part-formula">'+formula+'</span><ol class="dice-rolls">'+dice+'</ol></section></div><h4 class="dice-total">'+total+'</h4></div></div>';
    host.innerHTML='<div class="d10-rollcard-data"><div class="d10-dice-div">'+native('<li class="roll die d10">1</li><li class="roll die d10"><span class="cpr-crit-failure">-4</span></li>','1d10red + 8',5)+'</div><div class="d10-number-div">5</div></div>'
      +native('<li class="roll die d6 discarded">2</li><li class="roll die d6">6</li>','2d6kh',6);
    document.body.append(host);
    const roll=host.querySelector('.dice-roll');roll.addEventListener('click',()=>roll.classList.toggle('expanded'));
    window.nativeRoll=roll;hooks.renderChatMessageHTML({},host);hooks.renderChatMessageHTML({},host);
    window.sharedFace=game.modules.get('pneuma-visualtools').api.renderDiceView([{sides:10,value:8}]);
  });
  const first=page.locator('#native-rolls .dice-roll').first();
  assert.equal(await first.locator('.pvt-dice-view').count(),1);
  assert.deepEqual(await first.locator('.pvt-dice-view img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),['custom/critical_d10_fail.png','custom/critical_d10_4.png']);
  assert.equal(await first.locator('.dice-total').isVisible(),false);
  assert.equal(await page.locator('#native-rolls .d10-number-div').innerText(),'5');
  assert.equal(await page.locator('#native-rolls .dice-roll').last().locator('.dice-total').isVisible(),true);
  assert.equal(await page.locator('#native-rolls .pvt-die-discarded').count(),1);
  assert.equal(await page.evaluate(()=>sharedFace.querySelector('img').getAttribute('src')),'custom/d10_8.png');
  await page.evaluate(()=>{
    const roll=document.querySelector('#native-rolls .dice-roll').cloneNode(true);
    roll.querySelector('.dice-rolls').innerHTML='<li class="roll die d6">6</li><li class="roll die d6">6</li><li class="roll die d6 discarded">2</li>';
    const host=document.createElement('div');host.className='d6-dice-div';host.id='damage-view';host.append(roll);
    document.querySelector('#native-rolls').append(host);
    const copy=roll.querySelector('.dice-tooltip').cloneNode(true);diceAPI.renderTooltipDice(copy);
    window.tooltipImages=Array.from(copy.querySelectorAll('.pvt-tooltip-faces img'),i=>i.alt);
  });
  await page.waitForFunction(()=>document.querySelector('#damage-view .pvt-dice-view img')?.getAttribute('src')==='custom/d6_6_preem.png');
  assert.deepEqual(await page.evaluate(()=>tooltipImages),['6','6','2']);
  assert.equal(await page.locator('#damage-view .pvt-dice-view').count(),1);
  // ChatLog can restore expansion after the render hook and after a new damage pool is appended.
  await page.locator('#native-rolls .dice-roll').evaluateAll(rolls=>rolls.forEach(roll=>roll.classList.add('expanded')));
  const damageRoll=page.locator('#damage-view .dice-roll');
  for (const roll of [first,damageRoll]) {
    assert.equal(await roll.locator('.pvt-dice-view').isVisible(),true);
    assert.equal(await roll.locator('.dice-formula').isVisible(),false);
    assert.equal(await roll.locator('.dice-tooltip').isVisible(),false);
  }
  await page.addStyleTag({content:await readFile(new URL('../dist/chat-cards.css',import.meta.url),'utf8')});
  const presentation=(await readFile(new URL('../dist/chat-presentation.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
  await page.addScriptTag({type:'module',content:'const {renderTooltipDice}=window.diceAPI;\n'+presentation+'\nwindow.installRollPopovers=installRollPopovers;'});
  await page.evaluate(()=>installRollPopovers(document.querySelector('#native-rolls')));
  for(const roll of [first,damageRoll]){
    await roll.scrollIntoViewIfNeeded();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const faces=roll.locator('.pvt-dice-view');
    await faces.hover();
    assert.equal(await page.locator('#pneuma-roll-popover').count(),0);
    assert.equal(await faces.locator('[title], [tabindex], [role="button"]').count(),0);
    assert.equal(await faces.evaluate(el=>el.tabIndex),-1);
    await faces.locator('img').first().click();
    assert.equal(await page.locator('#pneuma-roll-popover').count(),0);
    assert.equal(await roll.evaluate(el=>el.classList.contains('expanded')),true,'face click leaves native disclosure state alone');
    assert.equal(await roll.locator('.dice-tooltip').isVisible(),false);
    assert.equal(await roll.locator('.dice-formula').isVisible(),false);
  }
  const total=page.locator('#native-rolls .d10-number-div').first();
  await total.click();
  assert.equal(await page.locator('#pneuma-roll-popover').isVisible(),true);
  await total.press('Escape');
  assert.equal(await first.locator('.dice-tooltip').isVisible(),false);
  assert.equal(await damageRoll.locator('.dice-tooltip').isVisible(),false);
  assert.equal(await first.locator('.dice-formula').isVisible(),false);
  await page.evaluate(()=>game.settings.set('pneuma-visualtools','chatCards',false));
  assert.equal(await page.locator('#native-rolls .pvt-dice-view').count(),0);
  assert.equal(await page.evaluate(()=>nativeRoll===document.querySelector('#native-rolls .dice-roll') && nativeRoll.classList.contains('expanded')),true);
  await page.evaluate(()=>game.settings.set('pneuma-visualtools','chatCards',true));

  await page.evaluate(async()=>{
    await game.settings.set('pneuma-visualtools','chatDiceSets',[{id:'missing',name:'Missing',folder:'missing',extension:'webp'}]);
    await game.settings.set('pneuma-visualtools','chatDiceSet','missing');
  });
  await page.waitForFunction(()=>document.querySelector('#normal').getAttribute('src').endsWith('dice-pneuma-d10_8.webp'));
  await page.evaluate(()=>{
    const clone=document.querySelector('#normal').cloneNode();clone.id='copy';document.querySelector('#card').append(clone);
  });
  await page.evaluate(()=>game.settings.set('pneuma-visualtools','chatCards',false));
  assert.match(await page.locator('#copy').getAttribute('src'),/black\/d10_8.svg$/,'popup copies retain native source');
  await page.evaluate(async()=>{
    await game.settings.set('pneuma-visualtools','chatDiceSets',[]);
    await game.settings.set('pneuma-visualtools','chatCards',true);
    document.querySelector('#card').insertAdjacentHTML('beforeend','<img id="late" src="systems/cyberpunk-red-core/icons/dice/black/d10_9.svg">');
  });
  await page.waitForFunction(()=>document.querySelector('#late').getAttribute('src').endsWith('dice-pneuma-d10_9.webp'));
  await page.evaluate(()=>{values.chatSkin='off';hooks.updateSetting({key:'pneuma-visualtools.chatSkin'});window.diceScans=0;document.querySelector('#card').insertAdjacentHTML('beforeend','<img id="skin-late" src="systems/cyberpunk-red-core/icons/dice/black/d10_3.svg">');});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.evaluate(()=>diceScans),0,'skin off disconnects dice processing');
  assert.match(await page.locator('#late').getAttribute('src'),/black\/d10_9.svg$/);
  await page.evaluate(()=>{values.chatSkin='technical';hooks.updateSetting({key:'pneuma-visualtools.chatSkin'});});
  assert.match(await page.locator('#skin-late').getAttribute('src'),/dice-pneuma-d10_3.webp$/,'skin enable restores dice handling');
  // Exercise the menu's native controls and settings handlers independently of
  // Foundry's application chrome/template renderer.
  await page.evaluate(()=>{
    window.menu=new ChatDiceSettings();
    const form=document.createElement('form');form.id='menu';
    form.innerHTML='<input name="setName" value="My set"><input name="folder" value="custom"><select name="extension"><option>png</option></select><button type="button" data-browse>Browse</button><button type="button" data-validate>Validate</button><button type="button" data-add>Add</button><p data-status></p><button type="button" data-remove="missing">Remove</button>';
    document.body.append(form);menu._attachPartListeners('content',form,{});
  });
  await page.locator('[data-browse]').click();
  await page.locator('[data-validate]').click();
  await page.waitForFunction(()=>document.querySelector('[data-status]').textContent==='All 31 images are available.');
  await page.locator('[data-add]').click();
  await page.waitForFunction(()=>values.chatDiceSets.length===1 && values.chatDiceSet===values.chatDiceSets[0].id);
  assert.equal(await page.locator('#normal').getAttribute('src'),'custom/d10_8.png');
  await page.evaluate(()=>{document.querySelector('[data-remove]').dataset.remove=values.chatDiceSets[0].id;});
  await page.locator('[data-remove]').click();
  await page.waitForFunction(()=>values.chatDiceSets.length===0);
  assert.match(await page.locator('#normal').getAttribute('src'),/dice-pneuma-d10_8.webp$/);
  await page.evaluate(()=>{game.user.isGM=false;});
  await page.locator('[data-add]').click();
  assert.equal(await page.evaluate(()=>values.chatDiceSets.length),0,'players cannot modify shared sets');
  assert.equal(await page.evaluate(async ()=>(await menu._prepareContext()).isGM),false);
  await page.evaluate(()=>ChatDiceSettings.DEFAULT_OPTIONS.form.handler(new Event('submit'),document.querySelector('#menu'),{object:{selectedSet:'pneuma'}}));
  assert.equal(await page.evaluate(()=>values.chatDiceSet),'pneuma');
  assert.equal(await page.evaluate(()=>menus.chatDiceMenu.restricted),false,'players can select registered sets');
  for(const [base,second,critical,sign] of [[10,7,'bonus','+'],[1,4,'penalty','−']]){
    await page.evaluate(({base,second,critical})=>{
      const card=document.createElement('article');card.id='pair-check';
      card.innerHTML='<div class="d10-rollcard-data"><div class="d10-dice-div"></div><div class="d10-number-div">21</div><div class="d10-data-details hide">REF + 6</div></div>';
      const view=game.modules.get('pneuma-visualtools').api.renderDiceView([{sides:10,value:base},{sides:10,value:second,critical}]);
      card.querySelector('.d10-dice-div').append(view);document.body.append(card);installRollPopovers(card);
    },{base,second,critical});
    const trigger=page.locator('#pair-check .d10-number-div');
    await trigger.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await trigger.hover();
    const expression=page.locator('#pneuma-roll-popover .pvt-roll-expression');
    assert.equal(await expression.innerText(),base+' '+sign+' '+second);
    assert.equal(await expression.evaluate(el=>getComputedStyle(el).whiteSpace),'nowrap');
    await page.mouse.move(0,0);await page.locator('#pair-check').evaluate(el=>el.remove());
  }
  console.log('Critical and fumble hover expressions passed.');
  console.log('Chat dice: bundled assets, face/critical mapping, skin gating, custom sets, fallback, copies, late dice, native sizing and GM menu permissions passed.');
} finally {await browser.close();}
