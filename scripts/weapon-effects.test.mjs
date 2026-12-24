import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {actionEffects,weaponKey,ammoKey} from '../dist/weapon-effect-events.js';
const flags=value=>({'pneuma-combattools':{...value,rollsRevealed:true}});
for(const name of ['Monowire','Mono-Guard','MONO GUARD','Heavy Monowire'])assert.equal(weaponKey('heavyMelee',name),'whip');
for(const [name,expected] of [['Improvised','thrownAxe'],['Tomahawk','thrownAxe'],['Boomerang','boomerang'],['Boomarang','boomerang'],['Mono-Star','throwingStar'],['Mono Star','throwingStar'],['Grenade','grenade'],['Molotov Cocktail','grenade']])assert.equal(weaponKey('thrownWeapon',name),expected);
for(const [type,title,expected] of [['heavyMelee','Crowbar','melee'],['heavyMelee','Sword','sword'],['lightMelee','Knife','knife'],['heavyMelee','Katana','blade'],['unarmed','Brawling','punch'],['martialArts','Karate','martial']])assert.equal(weaponKey(type,title),expected);
const exchange={attacker:'Scene.s.Token.a',defender:'Scene.s.Token.b',state:'waiting',weaponType:'assaultRifle',attackMode:'autofire',hit:true};
assert.deepEqual(actionEffects('a',flags({exchange})),[]);
assert.deepEqual(actionEffects('a',{'pneuma-combattools':{exchange:{...exchange,state:'resolved'}}}),[],'resolved state alone does not mean dice finished');
assert.equal(actionEffects('a',flags({exchange:{...exchange,state:'resolved'}}))[0].mode,'auto');
assert.equal(weaponKey('heavySmg'),'smg');assert.equal(weaponKey('heavyMelee','Katana'),'blade');assert.equal(weaponKey('assaultRifle','Sniper Rifle'),'sniper');assert.equal(ammoKey('Armor Piercing'),'armorPiercing');
const area={phase:'responses',attackDiceRevealed:false,scene:'s',kind:'explosive',exchange,area:{origin:{x:600,y:350}},rows:[{state:'hit'},{state:'hit'}]};
assert.deepEqual(actionEffects('b',flags({aoe:area})),[]);
assert.equal(actionEffects('b',flags({aoe:{...area,attackDiceRevealed:true}})).length,1);
assert.deepEqual(actionEffects('b',flags({aoe:{...area,phase:'scatter',attackDiceRevealed:true}})),[]);
assert.equal(actionEffects('c',flags({quickhack:{type:'jackIn',success:true,sourceTokenUuid:exchange.attacker,targetTokenUuid:exchange.defender,revealAttacker:false}}))[0].privateSource,true);
assert.equal(actionEffects('d',flags({grapple:{state:'choice',source:{token:exchange.attacker},target:{token:exchange.defender},attack:{total:12},defense:{total:14}}}))[0].hit,false);
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1000,height:650}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<button id="unlock">Unlock audio</button><canvas id="table" width="1000" height="650"></canvas><style>body{margin:0;background:#101e26}#table{position:absolute;inset:0;pointer-events:none}button{position:relative;z-index:100}</style>');
 await page.evaluate(()=>{
  window.hooks={};window.Hooks={on:(name,fn)=>{(hooks[name]??=[]).push(fn)},once:(name,fn)=>{(hooks[name]??=[]).push(fn)}};
  window.foundry={applications:{api:{ApplicationV2:class {_attachPartListeners(){} async close(){this.closed=true;}},HandlebarsApplicationMixin:base=>base}}};window.settings={};window.menus={};window.values={};window.game={settings:{registerMenu:(_m,key,data)=>menus[key]=data,register:(_m,key,config)=>{settings[key]=config;values[key]=config.default},get:(_m,key)=>values[key]},user:{isGM:true},messages:[],modules:new Map([['pneuma-combattools',{active:true}]])};
  window.changePreference=(key,value)=>{values[key]=value;settings[key].onChange(value)};
  const actor={isOwner:false,testUserPermission:()=>true,items:new Map()};
  window.source={document:{uuid:'Scene.s.Token.a',parent:{id:'s'}},center:{x:160,y:350},w:60,h:60,isVisible:true,actor};
  window.target={document:{uuid:'Scene.s.Token.b',parent:{id:'s'}},center:{x:750,y:250},w:60,h:60,isVisible:true,actor};
  window.canvas={ready:true,scene:{id:'s'},tokens:{placeables:[source,target]},stage:{worldTransform:{a:1,b:0,c:0,d:1,tx:0,ty:0}},app:{view:document.querySelector('#table'),renderer:{screen:{width:1000,height:650}}}};
  window.msg={id:'historical',visible:true,isContentVisible:true,flags:{'pneuma-combattools':{rollsRevealed:true,exchange:{attacker:source.document.uuid,defender:target.document.uuid,state:'resolved',hit:true,weaponType:'heavyPistol'}}}};game.messages.push(msg);
  for(const id of ['retry-awaiting-reveal','older-retry-complete']){
   const historical=structuredClone(msg);historical.id=id;
   const state=historical.flags['pneuma-combattools'];
   state.exchange.smart={rule:'standard',used:true,firstTotal:12};
   if(id==='retry-awaiting-reveal')state.smartRetryRevealed=false;
   game.messages.push(historical);
  }
 });
 const parts=await Promise.all(['settings-save','weapon-effect-player','weapon-effect-events','weapon-light-config','weapon-light-settings','weapon-effect-settings','weapon-light','weapon-effects'].map(async file=>(await readFile(new URL('../dist/'+file+'.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')));
 await page.addScriptTag({content:parts.join('\n')+'\nwindow.playEffect=playWeaponEffect;window.allWeapons=weaponProfiles;window.stopAudio=stopWeaponAudio;window.activeSounds=()=>nodes.size;registerWeaponEffects();'});
 const effectTemplate=await readFile(new URL('../dist/weapon-effect-settings.hbs',import.meta.url),'utf8');
 const preferences=await page.evaluate(async template=>{
  const Form=menus.weaponEffectMenu.type;
  const app=new Form(),root=document.createElement('div');
  const defaults=await app._prepareContext();
  root.innerHTML=template.replace('{{checked weaponSounds}}','checked');
  app._attachPartListeners('content',root,{});
  const sound=root.querySelector('[name="weaponSounds"]');
  sound.click();
  sound.dispatchEvent(new Event('change'));
  const volumeInert=root.querySelector('[data-volume]').inert;
  const writes=[];
  game.settings.set=async(_m,key,value)=>{writes.push(key);values[key]=value;};
  const submit=object=>Form.DEFAULT_OPTIONS.form.handler.call(app,null,root,{object});
  await submit({weaponIntensity:'65',weaponSounds:sound.checked,weaponVolume:'34'});
  const reopened=await new Form()._prepareContext();
  await submit(reopened);
  delete game.settings.set;
  Object.assign(values,defaults);
  return {reopened,volumeInert,closed:app.closed,writes:writes.sort(),restricted:menus.weaponEffectMenu.restricted,
   visible:Object.keys(settings).filter(key=>settings[key].config).sort(),
   fields:Array.from(root.querySelectorAll('[name]'),el=>el.getAttribute('name'))};
 },effectTemplate);
 assert.deepEqual(preferences,{reopened:{weaponIntensity:65,weaponSounds:false,weaponVolume:34},volumeInert:true,
  closed:true,writes:['weaponIntensity','weaponSounds','weaponVolume'],restricted:false,visible:['weaponAnimations','weaponLighting'],
  fields:['weaponIntensity','weaponSounds','weaponVolume']});
 const startupPlayback=await page.evaluate(()=>{
  foundry.utils={getProperty:(object,path)=>path.split('.').reduce((value,key)=>value?.[key],object)};
  const area={id:'startup-area',visible:true,isContentVisible:true,flags:{'pneuma-combattools':{rollsRevealed:true,aoe:{
   phase:'responses',attackDiceRevealed:true,kind:'explosive',scene:'s',exchange:{attacker:source.document.uuid,thrownSource:true},area:{origin:target.center}
  }}}};
  const template={document:{hidden:false,flags:{'pneuma-combattools':{areaMessage:area.id}}},renderable:true};
  canvas.templates={placeables:[template]};
  game.modules.get('pneuma-combattools').api={getAreaEffectCells:()=>[[700,200,800,200,800,300,700,300]]};
  game.messages.push(area);
  const played=[],player=window.playWeaponEffect;
  window.playWeaponEffect=options=>{played.push([options.weapon,options.resumeArea]);return player(options);};
  try {
   hooks.ready.forEach(fn=>fn());
   hooks.updateChatMessage.forEach(fn=>fn(msg));
   const fresh={...msg,id:'first-attack-after-ready'};
   hooks.createChatMessage.forEach(fn=>fn(fresh));
   hooks.deleteChatMessage.forEach(fn=>{fn(fresh);fn(area);});
   return played;
  } finally {
   window.playWeaponEffect=player;
   game.messages.pop();
   canvas.templates.placeables=[];
  }
 });
 assert.deepEqual(startupPlayback,[['grenade',true],['pistol',false]],'Ready resumes only the active area, skips resolved history and plays the next new attack.');
 await page.click('#unlock');
 await page.evaluate(()=>hooks.updateChatMessage.forEach(fn=>fn(msg)));
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'history never animates');
 await page.evaluate(()=>{for(const enabled of [false,true]){changePreference('weaponAnimations',enabled);changePreference('weaponSounds',enabled)}});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'idle settings changes start no visual effects');
 const smartPlayback=await page.evaluate(()=>{
  const played=[];
  const realPlayer=window.playWeaponEffect;
  window.playWeaponEffect=options=>{played.push(options.hit);return realPlayer(options);};
  const emit=(hook,message)=>hooks[hook].forEach(fn=>fn(message));
  try {
   const scenarios={};
   for(const rule of ['standard','homebrew']){
    played.length=0;
    const message=structuredClone(msg);message.id='smart-'+rule;
    const flags=message.flags['pneuma-combattools'], shot=flags.exchange;
    Object.assign(shot,{hit:false,total:12,dv:15,smart:{rule,modifier:14}});
    flags.rollsRevealed=false;
    emit('createChatMessage',message);
    const counts=[played.length];
    const update=()=>{emit('updateChatMessage',message);counts.push(played.length);};
    flags.rollsRevealed=true;update(); // First miss offers a second chance.
    update(); // Eligibility and ordinary card updates preserve the first attempt.
    shot.smart.used=true;shot.smart.firstTotal=shot.total;
    shot.hit=rule==='standard';shot.total=shot.hit?17:12;
    flags.smartRetryRevealed=false;
    if(rule==='standard'){shot.state='waiting';update();}
    shot.state='resolved';update(); // The old global reveal remains true.
    flags.smartRetryRevealed=true;update();
    shot.damage={status:'rolled',nonce:'receipt'};update();
    shot.damage.status='applied';update();
    const beforeDelete=document.querySelectorAll('.pneuma-weapon-effects').length;
    emit('deleteChatMessage',message);
    scenarios[rule]={counts,played:[...played],beforeDelete,afterDelete:document.querySelectorAll('.pneuma-weapon-effects').length};
    hooks.canvasTearDown.forEach(fn=>fn());
   }
   played.length=0;
   const pending=game.messages.find(message=>message.id==='retry-awaiting-reveal');
   const finished=game.messages.find(message=>message.id==='older-retry-complete');
   emit('updateChatMessage',finished);emit('updateChatMessage',pending);
   const beforeReveal=played.length;
   pending.flags['pneuma-combattools'].smartRetryRevealed=true;
   emit('updateChatMessage',pending);emit('updateChatMessage',pending);
   scenarios.history={beforeReveal,played:[...played]};
   hooks.canvasTearDown.forEach(fn=>fn());
   played.length=0;
   const legacy=structuredClone(finished);legacy.id='live-legacy-retry';
   emit('createChatMessage',legacy);emit('updateChatMessage',legacy);
   const invisible=structuredClone(legacy);invisible.id='private-retry';invisible.isContentVisible=false;
   emit('createChatMessage',invisible);
   invisible.isContentVisible=true;emit('updateChatMessage',invisible);
   scenarios.legacyAndVisibility=[...played];
   return scenarios;
  }finally{window.playWeaponEffect=realPlayer;hooks.canvasTearDown.forEach(fn=>fn());}
 });
 assert.deepEqual(smartPlayback,{
  standard:{counts:[0,1,1,1,1,2,2,2],played:[false,true],beforeDelete:2,afterDelete:0},
  homebrew:{counts:[0,1,1,1,2,2,2],played:[false,false],beforeDelete:2,afterDelete:0},
  history:{beforeReveal:0,played:[true]},
  legacyAndVisibility:[true]
 },'Play each revealed Smart Ammo attempt once, keep history and private edits quiet, and cancel both effects on deletion.');
 await page.evaluate(()=>{msg.id='fresh';hooks.createChatMessage.forEach(fn=>fn(msg));hooks.updateChatMessage.forEach(fn=>fn(msg));});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'repeated writes play once');
 await page.evaluate(()=>hooks.canvasTearDown.forEach(fn=>fn()));assert.equal(await page.locator('.pneuma-weapon-effects').count(),0);
 await page.evaluate(()=>{msg.id='delayed';msg.flags['pneuma-combattools'].rollsRevealed=false;hooks.createChatMessage.forEach(fn=>fn(msg));});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'hold animation while dice reveal is pending');
 await page.evaluate(()=>{msg.flags['pneuma-combattools'].rollsRevealed=true;hooks.updateChatMessage.forEach(fn=>fn(msg));});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'completion flag releases playback');
 await page.evaluate(()=>hooks.canvasTearDown.forEach(fn=>fn()));
 for(const privacy of ['invisible','blind','hiddenToken','privateNetrunner','otherScene']){
  await page.evaluate(privacy=>{game.user.isGM=false;values.hideAttackWeapon=false;target.document.hidden=false;const m={...msg,id:privacy,visible:true,isContentVisible:true,blind:false,flags:structuredClone(msg.flags)};
   if(privacy==='invisible')m.visible=false;if(privacy==='blind')m.blind=true;if(privacy==='hiddenToken')target.document.hidden=true;
   if(privacy==='privateNetrunner')m.flags={'pneuma-combattools':{rollsRevealed:true,quickhack:{type:'quickhack',success:true,sourceTokenUuid:source.document.uuid,targetTokenUuid:target.document.uuid,revealAttacker:false}}};
   if(privacy==='otherScene')m.flags['pneuma-combattools'].exchange.sceneId='elsewhere';hooks.createChatMessage.forEach(fn=>fn(m));},privacy);
  assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,privacy+' blocked');
 }
 await page.evaluate(()=>{
  game.user.isGM=true;target.document.hidden=false;
  window.foundry={utils:{getProperty:(object,path)=>path.split('.').reduce((value,key)=>value?.[key],object)}};
  game.modules.get('pneuma-combattools').api={getAreaEffectCells:()=>[[700,200,800,200,800,300,700,300]]};
  window.areaHighlight={renderable:true};canvas.interface={grid:{getHighlightLayer:()=>areaHighlight}};
  canvas.grid={type:1,getVertices:p=>[{x:p.x,y:p.y},{x:p.x+100,y:p.y},{x:p.x+100,y:p.y+100},{x:p.x,y:p.y+100}]};
  window.areaTemplate={document:{hidden:false,flags:{'pneuma-combattools':{areaMessage:'fallback-area'}}},renderable:true,highlightId:'area',_getGridHighlightPositions:()=>{throw Error('private template method called');}};
  canvas.templates={placeables:[areaTemplate]};window.templateScans=0;
  canvas.templates.placeables.filter=function(predicate){templateScans++;return Array.prototype.filter.call(this,predicate);};
  window.areaMsg={id:'fallback-area',visible:true,isContentVisible:true,flags:{'pneuma-combattools':{rollsRevealed:true,aoe:{phase:'responses',attackDiceRevealed:true,kind:'explosive',scene:'s',ammoType:'incendiary',area:{origin:{x:750,y:250}},exchange:{attacker:source.document.uuid,thrownSource:true}}}}};game.messages.push(areaMsg);hooks.createChatMessage.forEach(fn=>fn(areaMsg));
 });
 assert.equal(await page.evaluate(()=>areaTemplate.renderable||areaHighlight.renderable),false,'measurement box hides at animation start');
 await page.waitForTimeout(1500);
 assert.ok(await page.evaluate(()=>{const c=document.querySelector('.pneuma-weapon-effects');return c?.getContext('2d').getImageData(750,250,1,1).data[3]>0;}),'landing burst is visible inside the Combat Tools footprint');
 assert.equal(await page.evaluate(()=>areaTemplate.renderable||areaHighlight.renderable),false,'box replaced at impact');
 const scansAtImpact=await page.evaluate(()=>templateScans);
 await page.waitForTimeout(2100);assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'area stays until resolution, past normal animation duration');
 assert.equal(await page.evaluate(()=>templateScans),scansAtImpact,'persistent area frames do not rescan templates');
 const keptOverlay=await page.evaluate(()=>{
  const layer=document.querySelector('.pneuma-weapon-effects');
  for(const enabled of [false,true,false,true])changePreference('weaponSounds',enabled);
  changePreference('weaponIntensity',45);
  return layer===document.querySelector('.pneuma-weapon-effects')&&layer.style.opacity==='0.45';
 });
 assert.ok(keptOverlay,'sound and intensity changes preserve the running area animation');
 assert.equal(await page.evaluate(()=>templateScans),scansAtImpact,'audio and intensity do not revisit area templates');
 await page.evaluate(()=>{changePreference('weaponIntensity',80);changePreference('weaponAnimations',false);changePreference('weaponSounds',false);changePreference('weaponSounds',true)});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'audio changes leave disabled visuals off');
 assert.ok(await page.evaluate(()=>areaTemplate.renderable&&areaHighlight.renderable),'disabling visuals restores the native marker');
 await page.evaluate(()=>changePreference('weaponAnimations',true));
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'enabling visuals restores one pending area');
 await page.evaluate(()=>{areaTemplate.renderable=true;areaHighlight.renderable=true;hooks.refreshMeasuredTemplate.forEach(fn=>fn(areaTemplate));});
 assert.equal(await page.evaluate(()=>areaTemplate.renderable||areaHighlight.renderable),false,'native refresh cannot reveal replaced marker');
 await page.evaluate(()=>hooks.canvasTearDown.forEach(fn=>fn()));
 assert.ok(await page.evaluate(()=>areaTemplate.renderable&&areaHighlight.renderable),'unresolved measurement box restored when visuals stop');
 await page.evaluate(()=>{
  const iterator=game.messages[Symbol.iterator];game.messages[Symbol.iterator]=()=>{throw Error('Resume traversed chat history');};
  hooks.canvasReady.forEach(fn=>fn());game.messages[Symbol.iterator]=iterator;
 });
 await page.waitForFunction(()=>!areaTemplate.renderable);
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'unresolved area recovers on scene reload without replaying flight');
 await page.evaluate(()=>{areaMsg.flags['pneuma-combattools'].aoe.resolutionComplete=true;areaMsg.flags['pneuma-combattools'].aoe.areaHidden=true;areaTemplate.document.hidden=true;hooks.updateChatMessage.forEach(fn=>fn(areaMsg));});
 await page.waitForSelector('.pneuma-weapon-effects',{state:'detached'});
 assert.equal(await page.evaluate(()=>areaTemplate.renderable||areaHighlight.renderable),false,'Combat Tools hidden state remains authoritative after fade');
 await page.evaluate(()=>hooks.canvasReady.forEach(fn=>fn()));assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'completed areas never recover');
 await page.evaluate(()=>{
  const state=areaMsg.flags['pneuma-combattools'].aoe;state.resolutionComplete=false;state.areaHidden=false;state.exchange.combatId=null;areaTemplate.document.hidden=false;
  hooks.updateChatMessage.forEach(fn=>fn(areaMsg));
 });
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'noncombat pending areas still recover');
 await page.evaluate(()=>{canvas.templates.placeables=[];hooks.deleteMeasuredTemplate.forEach(fn=>fn(areaTemplate.document));});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'deleting main template stops cached area immediately');
 await page.evaluate(()=>{
  game.modules.get('pneuma-combattools').api={getAreaEffectCells:()=>[[700,200,800,200,800,300,700,300]]};
  hooks.canvasReady.forEach(fn=>fn());
 });
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'historical pending card cannot resurrect a deleted template through footprint API');
 await page.evaluate(()=>{
  canvas.templates.placeables=[areaTemplate];window.areaCombat={started:true,flags:{'pneuma-combattools':{evasionEpoch:'first'}}};game.combats=new Map([['combat',areaCombat]]);
  Object.assign(areaMsg.flags['pneuma-combattools'].aoe.exchange,{combatId:'combat',combatEpoch:'first'});hooks.canvasReady.forEach(fn=>fn());
 });
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'current encounter area recovers');
 await page.evaluate(()=>{areaCombat.started=false;});
 await page.waitForSelector('.pneuma-weapon-effects',{state:'detached'});
 await page.evaluate(()=>hooks.canvasReady.forEach(fn=>fn()));
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'ended encounter cannot recover unresolved historical area');
 await page.evaluate(()=>{areaCombat.started=true;areaCombat.flags['pneuma-combattools'].evasionEpoch='second';hooks.canvasReady.forEach(fn=>fn());});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'reset encounter cannot recover old area');
 await page.evaluate(()=>{game.combats.clear();hooks.canvasReady.forEach(fn=>fn());});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'deleted encounter cannot recover old area');
 await page.evaluate(()=>{game.user.isGM=true;target.document.hidden=false;for(const weapon of Object.keys(window.allWeapons))playEffect({weapon,hit:true,visuals:true,sound:true,volume:.2,intensity:.7,positions:()=>({source:{x:160,y:350},target:{x:750,y:250}})});});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),21);
 await page.waitForFunction(()=>document.querySelectorAll('.pneuma-weapon-effects').length===0);
 await page.evaluate(()=>{changePreference('weaponAnimations',false);values.weaponSounds=true;msg.id='master-off';hooks.createChatMessage.forEach(fn=>fn(msg));});
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'master switch suppresses playback');
 assert.equal(await page.evaluate(()=>activeSounds()),0,'master switch also mutes sounds when the stored sound preference is enabled');
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>playEffect({weapon:'quickhack',hit:false,visuals:true,sound:false,volume:.2,intensity:.7,positions:()=>({source:{x:750,y:250},target:{x:160,y:350}})}));
 await page.waitForFunction(()=>document.querySelectorAll('.pneuma-weapon-effects').length===0);

 await page.emulateMedia({reducedMotion:'no-preference'});
 const fallback=await page.evaluate(async()=>{
  const previous={scene:canvas.scene,user:game.user,users:game.users},results={};
  values.weaponAnimations=true;values.weaponSounds=true;values.weaponLighting=true;values.weaponLightVision=true;
  try {
   for(const scenario of ['different','unknown','create-failed','hidden-target','blind','unreadable','unseen','recipient-whisper']){
    stopAudio();
    const localGM=scenario==='create-failed',gm={id:'gm',isGM:true,viewedScene:localGM?'s':'elsewhere'};
    if(scenario==='unknown')delete gm.viewedScene;
    game.user=localGM?gm:{id:'player',isGM:false};game.users={activeGM:gm};
    let scans=0,creates=0;
    canvas.scene={id:'s',grid:{distance:2},lights:{find(){scans++;},filter(){return []},has(){return false}},
     async createEmbeddedDocuments(){creates++;throw Error('Fixture: scene light creation vetoed');}};
    target.document.hidden=scenario==='hidden-target';target.isVisible=scenario!=='unseen';
    const card={...msg,id:'fallback-'+scenario,visible:true,isContentVisible:scenario!=='unreadable',
     blind:scenario==='blind',whisper:scenario==='recipient-whisper'?['player']:[]};
    hooks.createChatMessage.forEach(callback=>callback(card));
    hooks.updateChatMessage.forEach(callback=>callback(card));
    // One browser frame allows a rejected native write to settle, without waiting for the light timeout.
    await new Promise(resolve=>requestAnimationFrame(resolve));
    results[scenario]={canvases:document.querySelectorAll('.pneuma-weapon-effects').length,sound:activeSounds()>0,scans,creates};
    hooks.deleteChatMessage.forEach(callback=>callback(card));
   }
  } finally {
   hooks.canvasTearDown.forEach(callback=>callback());stopAudio();
   target.document.hidden=false;target.isVisible=true;canvas.scene=previous.scene;game.user=previous.user;game.users=previous.users;
  }
  return results;
 });
 for(const scenario of ['different','unknown','recipient-whisper']){
  assert.deepEqual(fallback[scenario],{canvases:1,sound:true,scans:0,creates:0},scenario+' starts ordinary playback without polling for a GM light');
 }
 assert.equal(fallback['create-failed'].creates,1,'same-scene GM attempted native light creation');
 assert.equal(fallback['create-failed'].canvases,1,'a rejected optional light still allows normal projectile playback');
 assert.equal(fallback['create-failed'].sound,true,'a rejected optional light still allows attack audio');
 for(const scenario of ['hidden-target','blind','unreadable','unseen']){
  assert.deepEqual(fallback[scenario],{canvases:0,sound:false,scans:0,creates:0},scenario+' stays silent without a visible shot or native light');
 }
 await page.evaluate(()=>{
  values.weaponAnimations=true;values.weaponSounds=true;game.user={id:'gm',isGM:true};game.users={activeGM:{id:'gm',viewedScene:'s'}};
  window.lightDocs=new Map();window.lightPulses=[];canvas.perception={update(){}};
  window.assignLightKey=key=>{
   latestLight.flags['pneuma-visualtools'].attackFlash.key=key;
   hooks.updateAmbientLight.forEach(fn=>fn(latestLight,{'flags.pneuma-visualtools.attackFlash.key':key}));
  };
  canvas.scene={id:'s',grid:{distance:2},lights:{has:id=>lightDocs.has(id),find:fn=>[...lightDocs.values()].find(fn),filter:fn=>[...lightDocs.values()].filter(fn)},createEmbeddedDocuments:(_type,rows)=>new Promise(resolve=>{window.releaseLight=()=>{const doc={...rows[0],id:String(lightDocs.size+1),parent:canvas.scene,updateSource(changes){Object.assign(this,changes);},async update(changes){if(changes.hidden!==true)throw Error('network update per pulse forbidden');Object.assign(this,changes);},async delete(){lightDocs.delete(this.id);}};doc.object={document:doc,field:undefined,initializeLightSource(){if(!doc.hidden)lightPulses.push(performance.now());},renderFlags:{set(){}}};lightDocs.set(doc.id,doc);window.latestLight=doc;resolve([doc]);};})};
  window.preparedMessage={...msg,id:'prepared-burst',flags:{'pneuma-combattools':{rollsRevealed:true,exchange:{attacker:source.document.uuid,defender:target.document.uuid,state:'resolved',hit:true,weaponType:'heavySmg',attackMode:'autofire'}}}};
  let due=0;
  window.drawLateLight=()=>{
   if(due<2||!window.latestLight||latestLight.object.field)return;
   if(!latestLight.hidden||lightPulses.length)throw Error('An undrawn native light emitted a pulse');
   changePreference('weaponSounds',false);
   latestLight.object.field={};
   hooks.drawAmbientLight.forEach(fn=>fn(latestLight.object));
  };
  const player=window.playWeaponEffect;
  window.playWeaponEffect=options=>player({...options,onLightPulse(...args){options.onLightPulse(...args);due++;drawLateLight();}});
  try {hooks.createChatMessage.forEach(fn=>fn(preparedMessage));} finally {window.playWeaponEffect=player;}
 });
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'the GM sees the burst before the native light exists');
 await page.evaluate(()=>{releaseLight();drawLateLight();});
 await page.waitForFunction(()=>!!latestLight.object.field);
 assert.equal(await page.evaluate(()=>activeSounds()),0,'muting the running burst clears its sound');
 await page.waitForSelector('.pneuma-weapon-effects',{state:'detached'});
 const remainingPulses=await page.evaluate(()=>lightPulses.length);
 assert.ok(remainingPulses>0&&remainingPulses<5,'late native drawing catches remaining pulses without replaying the burst');
 assert.equal(await page.evaluate(()=>latestLight.hidden),true,'restore local OFF state after playback');
 await page.evaluate(()=>{
  game.user={id:'player',isGM:false};values.hideAttackWeapon=true;lightPulses.length=0;
  preparedMessage={...preparedMessage,id:'player-hidden-weapon-name'};
  assignLightKey(preparedMessage.id+':attack');
  hooks.createChatMessage.forEach(fn=>fn(preparedMessage));
 });
 await page.waitForSelector('.pneuma-weapon-effects');
 await page.waitForFunction(()=>lightPulses.length===5);
 await page.waitForSelector('.pneuma-weapon-effects',{state:'detached'});
 assert.equal(await page.evaluate(()=>latestLight.hidden),true,'player renders five native pulses with weapon names hidden, then restores OFF');
 await page.evaluate(()=>{
  lightPulses.length=0;preparedMessage={...preparedMessage,id:'master-off-mid-burst'};
  assignLightKey(preparedMessage.id+':attack');hooks.createChatMessage.forEach(fn=>fn(preparedMessage));
 });
 await page.waitForFunction(()=>lightPulses.length>0);
 await page.evaluate(()=>{values.weaponLighting=false;hooks.pneumaWeaponLightingChanged.forEach(fn=>fn());window.pulsesAtDisable=lightPulses.length;});
 assert.equal(await page.evaluate(()=>latestLight.hidden),true,'master off immediately restores active light OFF');
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),1,'lighting master does not stop projectile animation');
 await page.waitForSelector('.pneuma-weapon-effects',{state:'detached'});
 assert.equal(await page.evaluate(()=>lightPulses.length),await page.evaluate(()=>pulsesAtDisable),'no later burst flashes after master off');
 await page.evaluate(()=>values.weaponLighting=true);
 // Reproduce the reported case: ordinary tokens outside current vision must not prevent a public vision flash.
 for(const unseen of ['source','target']){
  await page.evaluate(unseen=>{
   stopAudio();values.weaponSounds=true;values.weaponLightVision=true;
   source.isVisible=unseen!=='source';target.isVisible=unseen!=='target';lightPulses.length=0;window.perceptionFlags=[];
   canvas.perception.update=flags=>perceptionFlags.push(flags);
   preparedMessage={...preparedMessage,id:'vision-flash-'+unseen};
   latestLight.vision=true;assignLightKey(preparedMessage.id+':attack');
   hooks.createChatMessage.forEach(fn=>fn(preparedMessage));
  },unseen);
  await page.waitForFunction(()=>lightPulses.length===5);
  assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'unseen '+unseen+' runs native light pulses without projectile artwork');
  assert.equal(await page.evaluate(()=>activeSounds()),0,'unseen attack schedules no audio');
  assert.ok(await page.evaluate(()=>perceptionFlags.some(flags=>flags.refreshVision)),'native vision refresh requested');
  await page.waitForFunction(()=>latestLight.hidden);
  await page.evaluate(()=>hooks.canvasTearDown.forEach(fn=>fn()));
 }
 for(const blocked of ['vision-off','lighting-off','hidden-source','hidden-target','blind','whisper','invisible-message','hidden-content','visuals-off','no-gm']){
  await page.evaluate(blocked=>{
   source.isVisible=false;target.isVisible=true;source.document.hidden=false;target.document.hidden=false;
   values.weaponAnimations=true;values.weaponLightVision=blocked!=='vision-off';values.weaponLighting=blocked!=='lighting-off';
   game.users.activeGM=blocked==='no-gm'?null:{id:'gm',viewedScene:'s'};lightPulses.length=0;
   const m={...preparedMessage,id:'blocked-vision-'+blocked,blind:false,whisper:[],visible:true,isContentVisible:true};
   if(blocked==='hidden-source')source.document.hidden=true;if(blocked==='hidden-target')target.document.hidden=true;
   if(blocked==='blind')m.blind=true;if(blocked==='whisper')m.whisper=['player'];if(blocked==='invisible-message')m.visible=false;
   if(blocked==='hidden-content')m.isContentVisible=false;if(blocked==='visuals-off')values.weaponAnimations=false;
   latestLight.vision=true;assignLightKey(m.id+':attack');
   hooks.createChatMessage.forEach(fn=>fn(m));
  },blocked);
  await page.waitForTimeout(60);
  assert.equal(await page.evaluate(()=>lightPulses.length),0,blocked+' cannot reveal unseen tokens');
  assert.equal(await page.evaluate(()=>activeSounds()),0,blocked+' remains silent');
  assert.equal(await page.locator('.pneuma-weapon-effects').count(),0);
 }
 await page.evaluate(()=>{
  source.isVisible=false;target.isVisible=true;source.document.hidden=false;target.document.hidden=false;
  values.weaponAnimations=true;values.weaponLightVision=true;game.users.activeGM={id:'gm',viewedScene:'s'};lightPulses.length=0;
  preparedMessage={...preparedMessage,id:'cancel-unseen-before-ready'};latestLight.object.field=undefined;
  assignLightKey(preparedMessage.id+':attack');
  hooks.createChatMessage.forEach(fn=>fn(preparedMessage));hooks.deleteChatMessage.forEach(fn=>fn(preparedMessage));latestLight.object.field={};
  hooks.drawAmbientLight.forEach(fn=>fn(latestLight.object));
 });
 await page.waitForTimeout(80);
 assert.equal(await page.evaluate(()=>lightPulses.length),0,'cancelling unseen preparation cannot produce a late reveal');
 assert.equal(await page.evaluate(()=>latestLight.hidden),true);
 await page.evaluate(()=>{source.isVisible=true;target.isVisible=true;values.weaponLightSettings={};values.weaponLighting=true;});
 await page.evaluate(()=>{game.user={id:'gm',isGM:true};});
 await page.evaluate(()=>{preparedMessage={...preparedMessage,id:'cancel-before-ready'};hooks.createChatMessage.forEach(fn=>fn(preparedMessage));});
 await page.evaluate(()=>{hooks.deleteChatMessage.forEach(fn=>fn(preparedMessage));releaseLight();});
 await page.waitForTimeout(60);
 assert.equal(await page.locator('.pneuma-weapon-effects').count(),0,'deleting message cancels preparation before animation');
 await page.evaluate(()=>stopAudio());assert.deepEqual(errors,[]);
 console.log('Runtime effects: unseen attacker/target vision flashes without artwork/audio, vision-off/private/hidden guards, unseen cancellation, visible player bursts, history/dedup, AoE, current scene, all 15 renderers and cleanup passed.');
}finally{await browser.close()}
