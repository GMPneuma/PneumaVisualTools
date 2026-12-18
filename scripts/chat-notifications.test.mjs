import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
try {
  const page=await browser.newPage();
  await page.setContent(`
    <div id="ui-right-column-1">
      <div id="chat-notifications" class="faded-ui" style="height:600px;--ui-fade-opacity:.2;transition:none">
        <div class="overflow"><ol class="chat-log"></ol></div>
        <textarea class="chat-input" id="chat-message">Draft</textarea>
        <div id="chat-controls"><button>Roll</button></div>
      </div>
    </div>
    <section id="chat"><ol class="chat-log"></ol><div class="chat-form"></div></section>
  `);
  if(process.env.PNEUMA_NATIVE_CSS) await page.addStyleTag({path:process.env.PNEUMA_NATIVE_CSS});
  await page.addStyleTag({path:"dist/pneuma-visualtools.css"});
  await page.evaluate(()=>{
    const hooks={}, definitions={}, values={};
    window.Hooks={on:(key,fn)=>hooks[key]=fn,once:(key,fn)=>hooks[key]=fn};
    window.ui={chat:new class ChatLog {static NOTIFY_DURATION=5000}};
    window.game={settings:{
      register:(_,key,def)=>{definitions[key]=def;values[key]=def.default;},
      get:(_,key)=>values[key]
    }};
    window.fixture={hooks,definitions,values,change(key,value){values[key]=value;definitions[key].onChange(value);}};
  });
  const code=await readFile("dist/chat-notifications.js","utf8");
  await page.addScriptTag({content:code.replace("export function","function")+"\nregisterChatNotifications();"});
  const defaults=await page.evaluate(()=>{
    fixture.hooks.ready();
    return [fixture.values,ui.chat.constructor.NOTIFY_DURATION,fixture.definitions.notificationDuration.range];
  });
  assert.deepEqual(defaults,[{hideNotificationInput:false,notificationLimit:0,notificationDuration:5},5000,{min:0,max:120,step:1}]);
  const input=page.locator("#chat-message");
  assert.equal(await input.isVisible(),true);
  await page.evaluate(()=>fixture.change("hideNotificationInput",true));
  assert.equal(await input.isVisible(),false);
  assert.equal(await page.locator("#chat-controls button").isVisible(),true);
  await page.evaluate(()=>{
    document.querySelector(".chat-form").append(document.querySelector("#chat-message"),document.querySelector("#chat-controls"));
    fixture.hooks.renderChatInput();
  });
  assert.equal(await input.isVisible(),true);
  assert.equal(await input.inputValue(),"Draft");
  await page.evaluate(()=>{
    document.querySelector("#chat-notifications").append(document.querySelector("#chat-message"),document.querySelector("#chat-controls"));
    fixture.hooks.renderChatInput();
  });
  assert.equal(await input.isVisible(),false);
  await page.evaluate(()=>fixture.change("hideNotificationInput",false));
  assert.equal(await input.isVisible(),true);
  const result=await page.evaluate(async()=>{
    let log=document.querySelector("#chat-notifications .chat-log");
    const card=id=>{
      const el=document.createElement("li");
      el.className="chat-message message";
      el.dataset.messageId=id;
      return el;
    };
    const visible=()=>Array.from(log.querySelectorAll(".message:not([hidden],.deleting)"),e=>e.dataset.messageId);
    const history=document.querySelector("#chat .chat-log");
    for(let i=1;i<=5;i++){log.append(card(i));history.append(card(i));}
    fixture.change("notificationLimit",2);
    const limited=visible();
    const pending=card(6),spacer=document.createElement("li");
    pending.hidden=true;
    spacer.className="spacer";
    log.append(pending,spacer,card(7),card(8));
    await Promise.resolve();
    const during=[pending.isConnected,spacer.isConnected,visible()];
    spacer.remove();
    pending.hidden=false;
    await Promise.resolve();
    const after=visible();
    fixture.change("notificationLimit",0);
    log.append(card(9),card(10));
    await Promise.resolve();
    const unlimited=visible();
    fixture.change("notificationLimit",1);
    const updated=visible();
    const next=log.cloneNode(false);
    log.replaceWith(next);
    log=next;
    fixture.hooks.renderChatInput();
    log.append(card(11),card(12));
    await Promise.resolve();
    const duration=[0,120,8,5].map(seconds=>{
      fixture.change("notificationDuration",seconds);
      const timeout=ui.chat.constructor.NOTIFY_DURATION;
      return [timeout===Infinity?"never":timeout,getComputedStyle(log.closest("#chat-notifications")).opacity];
    });
    return {limited,during,after,unlimited,updated,rebound:visible(),history:history.children.length,duration};
  });
  const {duration,...cards}=result;
  assert.deepEqual(cards,{limited:["4","5"],during:[true,true,["7","8"]],after:["7","8"],
    unlimited:["7","8","9","10"],updated:["10"],rebound:["12"],history:5});
  assert.deepEqual(duration.slice(0,3),[["never","1"],[120000,"1"],[8000,"1"]]);
  assert.equal(duration[3][0],5000);
  console.log("Notification-only input hiding, safe card limiting, duration and chat history passed.");
} finally {await browser.close();}
