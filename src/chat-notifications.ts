import type {NativeSettingScope} from "./user-scope.js";

const MODULE = "pneuma-visualtools";
declare global {interface SettingConfig {
  "pneuma-visualtools.hideNotificationInput": boolean;
  "pneuma-visualtools.notificationLimit": number;
  "pneuma-visualtools.notificationDuration": number;
}}

// Foundry appends a hidden placeholder, then a hidden card and an animated spacer.
// Removing a pending card would break Foundry's lookup when the spacer finishes.
function trimNotifications(log:HTMLElement, limit:number):void {
  if (log.childElementCount<=limit) return;
  let count=0;
  for (let card=log.lastElementChild; card;) {
    const previous=card.previousElementSibling;
    if (card.matches(".message[data-message-id]:not([hidden],.deleting)") && ++count>limit) card.remove();
    card=previous;
  }
}

export function registerChatNotifications():void {
  const settings=game.settings!;
  const scope="user" as NativeSettingScope;
  let observed:HTMLElement|null=null;
  let observer:MutationObserver|undefined;
  let limit=0;
  const bindLog=()=>{
    const log=limit ? document.querySelector<HTMLElement>("#chat-notifications .chat-log") : null;
    if (observed===log) return;
    observer?.disconnect();
    observed=log;
    if (!log) return;
    observer=new MutationObserver(()=>trimNotifications(log,limit));
    observer.observe(log,{childList:true});
    trimNotifications(log,limit);
  };
  const setLimit=(value:number)=>{
    limit=Math.max(0,Math.trunc(value));
    if (observed && limit) trimNotifications(observed,limit);
    bindLog();
  };
  const setDuration=(seconds:number)=>{
    // The v13 notification ticker reads this value on each tick, retaining hover
    // pause, manual dismissal and each card's age across chat message updates.
    const chat=ui.chat?.constructor as {NOTIFY_DURATION?:number}|undefined;
    // Foundry creates its separate UI fade timer before user preferences load.
    document.body.classList.toggle("pvt-long-notifications",seconds===0 || seconds>5);
    if (chat && typeof chat.NOTIFY_DURATION==="number")
      chat.NOTIFY_DURATION=seconds===0 ? Infinity : Math.min(120,Math.max(1,seconds))*1000;
  };
  const hideInput=(hide:boolean)=>document.body.classList.toggle("pvt-hide-notification-input",hide);
  settings.register(MODULE,"hideNotificationInput",{
    name:"Hide chat entry in notification mode",hint:"Hide the message field beside the sidebar. Chat controls, the Chat tab and popouts remain available.",
    scope,config:true,type:Boolean,default:false,onChange:hideInput,
  });
  settings.register(MODULE,"notificationLimit",{
    name:"Maximum chat notification cards",hint:"Keep the newest cards beside the sidebar. Set to 0 for no limit. Chat history is unchanged.",
    scope,config:true,type:Number,default:0,onChange:setLimit,
  });
  settings.register(MODULE,"notificationDuration",{
    name:"Chat notification duration (seconds)",hint:"Set to 0 to keep cards until dismissed or replaced by newer cards at the limit.",
    scope,config:true,type:Number,default:5,range:{min:0,max:120,step:1},onChange:setDuration,
  });
  Hooks.once("ready",()=>{
    hideInput(settings.get(MODULE,"hideNotificationInput"));
    setDuration(settings.get(MODULE,"notificationDuration"));
    setLimit(settings.get(MODULE,"notificationLimit"));
  });
  Hooks.on("renderChatInput",bindLog);
}
