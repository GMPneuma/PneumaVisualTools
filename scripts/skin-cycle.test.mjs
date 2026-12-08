import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
  const page=await browser.newPage();
  await page.setContent('<section id="chat"><div class="chat-scroll" style="height:60px;overflow:auto"><main class="chat-log" id="log"></main></div><textarea id="chat-message">Draft kept</textarea></section><section id="chat-popout"><div class="chat-scroll" style="height:60px;overflow:auto"><main class="chat-log" id="popout-log"></main></div><textarea>Popout draft</textarea></section>');
  await page.evaluate(()=>{
    window.CONST={KEYBINDING_PRECEDENCE:{PRIORITY:0,NORMAL:1},CHAT_MESSAGE_STYLES:{OTHER:0,OOC:1,IC:2,EMOTE:3}};
    window.foundry={helpers:{interaction:{KeyboardManager:{MODIFIER_KEYS:{ALT:'Alt',SHIFT:'Shift'}}}}};
    window.CONFIG={debug:{keybindings:false}};
    window.values={chatSkin:'off',chatCards:true,chatDiceSet:'pneuma',chatDiceSets:[]};
    window.registered={};window.bindings={};window.callbacks={};window.renders=0;window.cardReads=[];window.actions=0;
    window.Hooks={once:(name,fn)=>(callbacks[name]??=[]).push(fn),on:(name,fn)=>(callbacks[name]??=[]).push(fn)};
    window.game={messages:new Map(),settings:{get:(_m,k)=>values[k]??registered[k]?.default,register:(_m,k,v)=>registered[k]=v,set:async(_m,k,v)=>{values[k]=v;registered[k].onChange?.(v);}},keybindings:{register:(_m,k,v)=>{bindings[k]=v;}},i18n:{localize:k=>k},user:{isGM:true},actors:new Map(),scenes:new Map()};
    window.ChatLog=class {rendered=true;render(){if(this.rendered)return;renders++;}};
    window.ui={notifications:{error:message=>{throw Error(message);}},windows:{popout:new ChatLog()},chat:new ChatLog()};
    window.decorateExchangeHeader=()=>{};window.decorateRailDefender=()=>{};
    window.arrangeChatCard=root=>root.classList.add('pneuma-layout-participants');
    window.installRollPopovers=()=>{};window.arrangeDamageSections=()=>{};
    for(const id of ['a','b','c','unmounted']){
      const message={id,visible:true,isContentVisible:true,blind:false,speaker:{},whisper:[],author:{id:'test'},renderHTML:async()=>{
        await new Promise(resolve=>setTimeout(resolve,2));
        cardReads.push(id);
        const root=document.createElement('article');root.className='chat-message';root.dataset.messageId=id;root.style.minHeight='100px';
        root.innerHTML='<header class="message-header"><h4 class="message-sender">Tester</h4></header><div class="message-content"><img src="systems/cyberpunk-red-core/icons/dice/black/d6_3.svg"><button data-action="expandRoll">Native action</button></div>';
        root.querySelector('button').addEventListener('click',()=>actions++);
        for(const callback of callbacks.renderChatMessageHTML??[])callback(message,root);
        return root;
      }};
      game.messages.set(id,message);
    }
  });
  // Exercise the registered module shortcut without coupling this fixture to Foundry keyboard internals.
  const source=await readFile(new URL('../dist/chat-cards.js',import.meta.url),'utf8');
  await page.addScriptTag({content:source.replace(/^import .*;\r?\n/gm,'').replace(/export /g,'')});
  await page.addScriptTag({content:(await readFile(new URL('../dist/chat-dice.js',import.meta.url),'utf8')).replace(/export /g,'')});
  await page.evaluate(async()=>{
    registerChatCards();registerChatDice();for(const fn of callbacks.setup??[])fn();
    for(const [surface,ids] of [['log',['a','b']],['popout-log',['a','c']]]){
      for(const id of ids)document.getElementById(surface).append(await game.messages.get(id).renderHTML());
    }
    window.composer=document.getElementById('chat-message');
    window.cardReads=[];
    document.querySelectorAll('.chat-scroll').forEach((scroll,i)=>{scroll.scrollTop=17+i*14;scroll.querySelector('button').classList.add('expanded');});
  });
  const nativeContent=await page.locator('.chat-message').evaluateAll(nodes=>nodes.map(node=>node.innerHTML));
  const cycle=async expected=>{
    await page.evaluate(()=>bindings.cycleChatSkin.onDown());
    await page.waitForFunction(expected=>values.chatSkin===expected,expected);
    await page.evaluate(()=>skinChanges);
    assert.equal(await page.evaluate(()=>bindings.cycleChatSkin.onUp()),true);
    assert.equal(await page.evaluate(()=>composer===document.getElementById('chat-message')&&composer.value==='Draft kept'),true);
    assert.equal(await page.locator('#chat-popout textarea').inputValue(),'Popout draft');
    assert.deepEqual(await page.locator('.chat-scroll').evaluateAll(logs=>logs.map(log=>log.scrollTop)),[17,31]);
    assert.equal(await page.locator('button.expanded').count(),2);
  };
  await cycle('cyberpunk');
  assert.equal(await page.locator('.pneuma-theme-cyberpunk.chat-message').count(),4);
  await page.locator('#log .chat-message').first().evaluate(el=>el.dataset.sameNode='yes');
  await cycle('compact-hub');
  assert.equal(await page.locator('.pneuma-skin-compact.pneuma-theme-cyberpunk.chat-message').count(),4);
  await cycle('technical');
  assert.equal(await page.locator('#log .chat-message').first().getAttribute('data-same-node'),'yes');
  assert.deepEqual(await page.evaluate(()=>cardReads),['a','b','a','c'],'enabled palette switch does not rebuild');
  for(const mode of ['light','dark']){
    await cycle('minimal-'+mode);
    assert.equal(await page.locator('.pneuma-theme-technical[data-pvt-minimal-mode="'+mode+'"]').count(),4);
  }
  await cycle('compact');
  assert.equal(await page.locator('[data-pvt-minimal-mode]').count(),0);
  assert.equal(await page.locator('.pneuma-skin-compact.chat-message').count(),4);
  assert.equal(await page.locator('#log .chat-message').first().getAttribute('data-same-node'),'yes');
  await cycle('off');
  assert.deepEqual(await page.locator('.chat-message').evaluateAll(nodes=>nodes.map(node=>node.innerHTML)),nativeContent,'Off restores the original roll content in both chat logs');
  assert.equal(await page.locator('.pneuma-chat-card, .pneuma-chat-composer, .pneuma-chat-portrait, .pneuma-chat-identity').count(),0);
  assert.deepEqual(await page.locator('.chat-message img').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src'))),Array(4).fill('systems/cyberpunk-red-core/icons/dice/black/d6_3.svg'));
  await cycle('cyberpunk');
  assert.equal(await page.locator('.pneuma-chat-card').count(),4,'OFF can be re-enabled through the shortcut');
  for(let i=0;i<14;i++)await page.evaluate(()=>bindings.cycleChatSkin.onDown());
  await page.evaluate(()=>skinChanges);
  assert.equal(await page.evaluate(()=>values.chatSkin),'cyberpunk');
  assert.equal(await page.locator('.chat-message').count(),4,'rapid transitions do not duplicate mounted cards');
  assert.equal(await page.evaluate(()=>cardReads.includes('unmounted')),false);
  assert.equal(await page.evaluate(()=>renders),0,'does not rely on ChatLog.render');
  await page.locator('#log button').first().click();
  assert.equal(await page.evaluate(()=>actions),1,'fresh native controls retain their listeners');
  await page.evaluate(()=>{document.activeElement.blur();values.chatCards=false;});
  await page.evaluate(()=>bindings.cycleChatSkin.onDown());
  assert.equal(await page.evaluate(()=>values.chatSkin),'cyberpunk');
  assert.equal(await page.evaluate(()=>bindings.cycleChatSkin.onDown() || bindings.cycleChatSkin.onUp()),false);
  console.log('v13 render hooks, complete OFF cycle, mounted-only card rebuild, composer/popout preservation, rapid presses and native handlers passed.');
} finally {await browser.close();}
