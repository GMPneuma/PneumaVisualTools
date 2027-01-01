import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':process.env.GITHUB_ACTIONS==='true'?'chrome':undefined,headless:true});
try {
  const page=await browser.newPage({viewport:{width:800,height:500},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://fixture/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<canvas width="800" height="500"></canvas>'});
    if(!/^\/[\w-]+\.js$/.test(path))return route.abort();
    return route.fulfill({contentType:'text/javascript',body:await readFile(new URL('../dist'+path,import.meta.url))});
  });
  await page.goto('http://fixture/');
  await page.evaluate(async()=>{
    const handlers={},settings={weaponIntensity:100,weaponVolume:50},flags=data=>({'pneuma-nettools':data});
    const emit=(name,...args)=>handlers[name]?.forEach(fn=>fn(...args));
    const collection=(...items)=>Object.assign(items,{get:id=>items.find(i=>i.id===id),has:id=>items.some(i=>i.id===id)});
    const scene=(id,data)=>({id,uuid:'Scene.'+id,flags:flags(data),tokens:collection(),tiles:collection()});
    const token=(parent,id,x)=>{
      const doc={actorId:id,parent,id,uuid:parent.uuid+'.Token.'+id,flags:{},object:{center:{x,y:250},isVisible:true,w:80}};
      parent.tokens.push(doc);
      return doc;
    };
    const meat=scene('m',{}),run={members:[],shared:{nodeControls:[]}},net=scene('n',{links:{meatspaceSceneUuid:meat.uuid},run});
    const body=token(meat,'b',150),device=token(meat,'d',350),ap=token(meat,'ap',500);
    token(net,'a',150);
    const ice=token(net,'ice',500);
    window.foundry={applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:b=>b}}};
    window.Hooks={on:(n,f)=>(handlers[n]??=[]).push(f),once:(n,f)=>Hooks.on(n,f)};
    window.game={user:{id:'p'},scenes:collection(meat,net),messages:[],settings:{register:(_,k,d)=>settings[k]=d.default,get:(_,k)=>settings[k]}};
    window.canvas={ready:true,scene:meat,stage:{worldTransform:{a:1,b:0,c:0,d:1,tx:0,ty:0}},
      app:{view:document.querySelector('canvas'),renderer:{screen:{width:800,height:500}}}};
    const {registerNetEffects}=await import('/net-effects.js');
    const {paintNet}=await import('/net-effect-art.js');
    const ctx=canvas.app.view.getContext('2d');
    const check=(ok,label)=>{if(!ok)throw Error(label)};
    for(const kind of 'zap scanner pathfinder backdoor eye-dee control take-control slide cloak virus virus-progress jack brain unsafe capture release camera discover'.split(' ')){
      ctx.clearRect(0,0,800,500);
      paintNet(ctx,kind,{x:150,y:250,radius:40},{x:500,y:250,radius:40},.45,true);
      check(ctx.getImageData(0,0,800,500).data.some(v=>v),kind);
    }
    let fail=false;
    canvas.draw=async scene=>{
      const mask=document.querySelector('.pvt-net-transition');
      const black=()=>mask?.dataset.phase==='black' && getComputedStyle(mask).backgroundColor==='rgb(0, 0, 0)' && getComputedStyle(mask).opacity==='1';
      if(scene!==canvas.scene && !matchMedia('(prefers-reduced-motion: reduce)').matches)check(black(),'black before draw');
      emit('canvasTearDown');canvas.ready=false;
      if(fail){canvas.ready=true;throw Error('failed draw');}
      canvas.scene=scene;
      await new Promise(resolve=>setTimeout(resolve,90));
      if(mask)check(black() && mask.isConnected,'opaque during loading');
      canvas.ready=true;emit('canvasReady');
      if(mask)check(black(),'still black on ready');
      return canvas;
    };
    registerNetEffects();emit('ready');
    const expect=kind=>check(document.querySelector('[data-effect="'+kind+'"]'),kind);
    const card=(id,data,visible=true)=>emit('updateChatMessage',{id,visible,flags:flags(data)});
    const tv=()=>document.querySelector('.pvt-net-transition');
    check(!tv(),'initial load');
    run.members.push({id:'runner',avatarId:'a',bodyUuid:body.uuid});
    emit('updateScene',net);expect('jack');
    run.members[0].exiting=true;
    run.shared.nodeControls.push({deviceUuid:device.uuid,owner:'runner'});
    emit('updateScene',net);expect('unsafe');expect('capture');
    run.shared.nodeControls=[];emit('updateScene',net);expect('release');
    window.dispatchEvent(new CustomEvent('pneumaNetCameraView',{detail:device.uuid}));expect('camera');
    const scan=(id,tokenId)=>card(id,{scan:{sceneId:'m',actorId:'b',tokenId}});
    body.hidden=true;scan('wrong','d');body.hidden=false;
    const copy=token(meat,'copy',650);copy.actorId='b';copy.hidden=true;
    scan('ambiguous',null);
    check(!document.querySelector('[data-effect="scanner"]'),'never scan from a device or an ambiguous runner');
    scan('1','b');expect('scanner');
    emit('canvasTearDown');emit('canvasReady');
    meat.tokens.pop();
    scan('fallback','d');
    check(document.querySelectorAll('[data-effect="scanner"]').length===1,'unique runner fallback');
    card('2',{visual:{scene:'n',kind:'attack',source:'ice',target:'a',success:true,brain:true}});expect('brain');
    ap.hidden=true;
    const discovery={revealed:true,users:['other']};
    ap.flags=flags({accessPoint:true,discovery});emit('updateToken',ap);
    check(!document.querySelector('[data-effect="discover"]'),'private AP');
    discovery.users.push('p');emit('updateToken',ap);expect('discover');
    const checkGlyphs=async()=>{
      const layer=tv().querySelector('canvas');
      check(layer,'glyph layer');
      const anim=tv().getAnimations()[0];
      anim.pause();anim.currentTime=Number(anim.effect.getTiming().duration)*.5;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      check(layer.getContext('2d').getImageData(0,0,800,500).data.some(v=>v),'visible glyphs');
      anim.play();
    };
    const switchScene=async scene=>{
      const original=canvas.scene,draw=canvas.draw(scene);
      check(tv()?.dataset.phase==='closing','closing before draw');
      await checkGlyphs();
      check(canvas.scene===original,'original scene while closing');
      check(await draw===canvas,'return value');
      check(canvas.scene===scene && tv()?.dataset.phase==='opening','reveal destination');
      await checkGlyphs();
    };
    await canvas.draw(meat);check(!tv(),'redraw');
    await switchScene(net);
    const zap={visual:{scene:'n',kind:'zap',source:'a',target:'ice',success:true}};
    ice.hidden=true;card('3',zap);ice.hidden=false;card('4',zap,false);
    settings.netAttacks=false;card('5',zap);settings.netAttacks=true;
    check(!document.querySelector('.pvt-net-effect'),'hidden, disabled and private');
    card('6',zap);card('6',zap);expect('zap');
    check(document.querySelectorAll('.pvt-net-effect').length===1,'duplicate');
    net.tiles.push({id:'tile',parent:net,width:80,object:{visible:true,center:{x:400,y:300}}});
    card('tile',{visual:{...zap.visual,kind:'backdoor',target:'tile'}});expect('backdoor');
    card('7',{visual:{...zap.visual,kind:'attack'}});
    check(document.querySelector('.pneuma-weapon-effects'),'quickhack');
    await new Promise(resolve=>setTimeout(resolve,100));
    await switchScene(meat);
    // Drive the effect clock independently of CI frame rate.
    const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
    const callbacks=new Map();
    let next=0;
    window.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next};
    window.cancelAnimationFrame=id=>callbacks.delete(id);
    const start=performance.now();
    const step=ms=>{
      const queued=[...callbacks.values()];callbacks.clear();
      for(const fn of queued)fn(start+ms);
    };
    for(const kind of ['zap','attack','cloak','scanner']){
      card('timing-'+kind,{visual:{scene:'m',source:'b',target:'d',kind,success:true}});
    }
    const ended=kind=>!document.querySelector('[data-effect="'+kind+'"]');
    step(800);expect('zap');
    step(1050);check(ended('zap'),'Zap ends after 945ms');expect('cloak');
    step(1500);check(ended('cloak'),'standard cue ends after 1365ms');expect('scanner');
    step(2400);check(ended('scanner'),'Scanner ends after 1875ms');
    check(document.querySelector('.pneuma-weapon-effects'),'extended NET Quickhack');
    step(3400);check(!document.querySelector('.pneuma-weapon-effects'),'NET Quickhack cleanup');
    window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;
    window.testFailure=async()=>{
      fail=true;
      await canvas.draw(net).then(()=>check(false,'expected rejection'),e=>check(e.message==='failed draw','original error'));
      check(!tv(),'failed draw cleanup');fail=false;
    };
    window.switchNet=async()=>{await canvas.draw(net)};
  });
  await page.waitForSelector('.pvt-net-transition',{state:'detached',timeout:3000});
  await page.evaluate(()=>window.testFailure());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.switchNet());
  assert.equal(await page.locator('.pvt-net-transition').count(),0);
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
