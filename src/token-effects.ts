import type {NativeSettingScope} from "./user-scope.js";
import {actorEffectSnapshot} from './actor-effect-snapshot.js';
import {watchEffectUser,frameRefresh,tokenEffectsChanged,combatVisualsChanged} from './effect-refresh.js';
import {createConditionToken} from './condition-renderers.js';
import {hasBlueGlass,hasPoisonExposure,hasSmash} from './substance-effects.js';
import {createTokenSmashOverlay} from './smash-overlay.js';
import {burningStrength} from './fire-status.js';
import {createTokenPoisonFog} from './token-poison-fog.js';
import {createTokenEffectMask} from './token-effect-mask.js';
import {hasElectricalShock,hasEMP} from './electrical-effects.js';
import {flashbangState} from './flashbang-effects.js';
import {createTokenDazzle} from './token-dazzle.js';
import {actorPatternKinds,patternKinds,type PatternKind} from './remaining-effects.js';
import {createPatternToken} from './remaining-renderers.js';
import {tokenPreview,anyTokenPreview} from './effect-preview-state.js';
import {createTokenFireParticles} from './token-fire-particles.js';
import {createTokenBlueGlassCloud} from './blue-glass-cloud.js';
const MODULE='pneuma-visualtools';
/** Use the artwork bounds because effects are masked to that artwork, including texture scaling. */
export function tokenEffectOnScreen(token:Token):boolean {
 const screen=canvas?.app?.renderer?.screen;
 const bounds=token.mesh?.getBounds();
 if(!screen||!bounds)return true;
 return bounds.x+bounds.width>=screen.x&&bounds.y+bounds.height>=screen.y
  &&bounds.x<=screen.x+screen.width&&bounds.y<=screen.y+screen.height;
}
declare global {interface SettingConfig {'pneuma-visualtools.tokenEffects':boolean}}
export function tokenEffectKinds(actor:Actor|undefined,snapshot?:ReturnType<typeof actorEffectSnapshot>):string[] {
 if(!actor)return [];
 snapshot??=actorEffectSnapshot(actor);
 const kinds:string[]=[];
 kinds.push(...actorPatternKinds(actor,snapshot));
 if(hasPoisonExposure(actor.uuid))kinds.push('poison');
 if(hasBlueGlass(actor,snapshot.all))kinds.push('blueGlass');
 if(hasSmash(actor,snapshot.all))kinds.push('smash');
 if(hasElectricalShock(actor))kinds.push('electrical');
 if(hasEMP(actor,snapshot.native))kinds.push('emp');
 const dazzle=flashbangState(actor);if(dazzle)kinds.push(`dazzle:${dazzle.id}`);
 const combat=game.modules?.get('pneuma-combattools') as unknown as {active?:boolean,api?:{hasNeuralIntrusion?:(actor:Actor)=>boolean}}|undefined;
 if(combat?.active&&combat.api?.hasNeuralIntrusion?.(actor))kinds.push('intrusion');
 const fire=burningStrength(actor,snapshot.native);if(fire)kinds.push(`fire${fire}`);
 return kinds;
}
export function registerTokenEffects():void {
 type Entry={graphic:PIXI.Graphics,key:string,kinds:string[],patternKinds:Set<PatternKind>,dazzleCreated?:number,width?:number,height?:number,phase:number,mask:ReturnType<typeof createTokenEffectMask>,emp?:ReturnType<typeof createConditionToken>,fog?:ReturnType<typeof createTokenPoisonFog>,smash?:ReturnType<typeof createTokenSmashOverlay>,dazzle?:ReturnType<typeof createTokenDazzle>,patterns?:Map<PatternKind,ReturnType<typeof createPatternToken>>,fire?:ReturnType<typeof createTokenFireParticles>,blueGlass?:ReturnType<typeof createTokenBlueGlassCloud>};
 const layers=new Map<Token,Entry>();
 // Cull once per viewport or token change. Offscreen layers retain phase and state.
 const visible=new Set<Token>();
 function updateVisibility(token:Token,entry:Entry){
  entry.graphic.visible=token.isVisible&&token.renderable&&tokenEffectOnScreen(token);
  if(entry.graphic.visible)visible.add(token);else visible.delete(token);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let ready=false,ticking=false,elapsed=0;
 function remove(token:Token) {visible.delete(token);const entry=layers.get(token);if(entry){entry.emp?.destroy();entry.blueGlass?.destroy();entry.fire?.destroy();entry.fog?.destroy();entry.smash?.destroy();entry.dazzle?.destroy();entry.patterns?.forEach(pattern=>pattern.destroy());entry.mask.destroy();token.removeChild(entry.graphic);entry.graphic.destroy();layers.delete(token);}}
 function stop() {for(const token of layers.keys())remove(token);if(ticking){canvas?.app?.ticker.remove(tick);ticking=false;}}
 function paint(token:Token,entry:Entry) {
  if(!entry.graphic.visible)return;
  const g=entry.graphic,w=token.w,h=token.h,r=Math.min(w,h),time=reduced.matches?0:elapsed;
  entry.width=w;entry.height=h;
  g.clear();
  if(entry.kinds.includes('emp')){if(!entry.emp){entry.emp=createConditionToken('emp');g.addChild(entry.emp.container);}entry.emp.update(w,h,time,entry.phase,reduced.matches);}else if(entry.emp){entry.emp.destroy();entry.emp=undefined;}
  if(entry.kinds.includes('blueGlass')){if(!entry.blueGlass){entry.blueGlass=createTokenBlueGlassCloud();g.addChild(entry.blueGlass.container);}entry.blueGlass.update(w,h,time,reduced.matches);}
  else if(entry.blueGlass){entry.blueGlass.destroy();entry.blueGlass=undefined;}
  const fireKind=entry.kinds.find(kind=>/^fire[123]$/.test(kind));
  if(fireKind){if(!entry.fire){entry.fire=createTokenFireParticles();g.addChild(entry.fire.container);}entry.fire.update(w,h,time,Number(fireKind.slice(4)),reduced.matches);}
  else if(entry.fire){entry.fire.destroy();entry.fire=undefined;}
  const patterns=entry.patternKinds;entry.patterns??=new Map();
  for(const [kind,pattern] of entry.patterns)if(!patterns.has(kind)){pattern.destroy();entry.patterns.delete(kind);}
  for(const kind of patterns){let pattern=entry.patterns.get(kind);if(!pattern){pattern=createPatternToken(kind);entry.patterns.set(kind,pattern);g.addChild(pattern.container);}pattern.update(w,h,time,entry.phase,reduced.matches);}
  if(entry.kinds.includes('poison')) {
   if(!entry.fog){entry.fog=createTokenPoisonFog();g.addChild(entry.fog.container);}
   entry.fog.update(w,h,time,entry.phase,reduced.matches);
  }else if(entry.fog){entry.fog.destroy();entry.fog=undefined;}
  if(entry.kinds.includes('smash')) {
   if(!entry.smash){entry.smash=createTokenSmashOverlay();g.addChild(entry.smash.container);}
   entry.smash.update(w,h,time,entry.phase,reduced.matches);
  }else if(entry.smash){entry.smash.destroy();entry.smash=undefined;}
  const dazzle=entry.dazzleCreated===undefined?undefined:{created:entry.dazzleCreated};
  if(dazzle){if(!entry.dazzle){entry.dazzle=createTokenDazzle();g.addChild(entry.dazzle.container);}entry.dazzle.update(w,h,reduced.matches?0:Math.max(0,1-(Date.now()-dazzle.created)/1100));}
  else if(entry.dazzle){entry.dazzle.destroy();entry.dazzle=undefined;}
  for(const kind of entry.kinds) {
   if(patterns.has(kind as PatternKind))continue;
   if(kind==='poison'||kind==='smash'||kind==='blueGlass'||kind.startsWith('fire'))continue;
   if(kind.startsWith('dazzle:')) {
    continue;
   }
   if(kind==='electrical') {
    if(reduced.matches)continue;
    const cycle=(time+entry.phase)%2;if(cycle>.55)continue;
    g.lineStyle(Math.max(1,r*.014),0xb5f3ff,Math.sin(cycle/.55*Math.PI)*.9);
    const seed=Math.floor(time/2)+entry.phase;
    g.moveTo(w*.15,h*.3);for(let i=1;i<8;i++)g.lineTo(w*(.15+i*.1),h*(.5+Math.sin(i*7.3+seed)*.25));
    continue;
   }
   if(kind==='emp')continue;
   if(kind==='intrusion') {
    if(reduced.matches)continue;
    const cycle=(time+entry.phase)%7;if(cycle>.65)continue;
    for(let i=0;i<5;i++){const y=h*((i*.173+cycle*.13+entry.phase/8)%1),x=w*(.08+Math.sin(i*3+Math.floor(time*8))*.06);g.lineStyle(0);g.beginFill(i%2?0x56e1ef:0xdc69fa,.22);g.drawRect(x,y,w*.75,Math.max(1,h*.025));g.endFill();}
    continue;
   }
  }
 }
 // Condition state is independent of movement and retained while a token is hidden.
 const states=new Map<Token,{key:string;dazzleCreated?:number;timed:boolean}>();
 const pending=new Set<Token>();let all=true;
 const batch=frameRefresh(flush,'token-effects');
 function queue(token?:Token) {if(token)pending.add(token);else all=true;batch.schedule();}
 function sync(){queue();}
 function tick(delta:number) {
  elapsed+=Math.min(delta,3)/60;
  for(const token of visible){const entry=layers.get(token);if(entry && token.renderable && token.isVisible)paint(token,entry);}
 }
 function reconcile(token:Token) {
  if(token.destroyed)return;
  const preview=tokenPreview(token),state=states.get(token);
  const key=preview?.kind??state?.key??'';
  if(!key){remove(token);return;}
  let entry=layers.get(token);
  if(!entry){
   if(!token.isVisible)return;
   const graphic=new PIXI.Graphics();graphic.eventMode='none';token.addChild(graphic);
   entry={graphic,key,kinds:[],patternKinds:new Set(),phase:Math.random()*Math.PI*2,mask:createTokenEffectMask(token,graphic)};layers.set(token,entry);
  }
  entry.key=key;entry.kinds=key.split(',');
  entry.patternKinds=new Set(entry.kinds.filter(kind=>patternKinds.includes(kind as PatternKind)) as PatternKind[]);
  entry.dazzleCreated=preview?(preview.kind.startsWith('dazzle:')?preview.created:undefined):state?.dazzleCreated;
  updateVisibility(token,entry);
  if(token.isVisible)paint(token,entry);
 }
 function tickerState(){
  const animate=visible.size>0&&!reduced.matches;
  if(animate&&!ticking){canvas?.app?.ticker.add(tick);ticking=true;}
  if(!animate&&ticking){canvas?.app?.ticker.remove(tick);ticking=false;}
 }
 function flush(){
  if(!ready)return;
  if(document.hidden||(!game.settings!.get(MODULE,'tokenEffects')&&!anyTokenPreview())||!canvas?.ready){stop();states.clear();pending.clear();all=true;return;}
  const tokens=all?canvas?.tokens?.placeables??[]:[...pending];
  if(all){const live=new Set(tokens);for(const token of states.keys())if(!live.has(token)){states.delete(token);remove(token);}}
  pending.clear();all=false;
  const actors=new Map<Actor,{key:string;dazzleCreated?:number;timed:boolean}>();
  for(const token of tokens){
   if(token.destroyed||token.isPreview)continue;
   const actor=token.actor;let state=actor?actors.get(actor):undefined;
   if(!state){const snapshot=actor?actorEffectSnapshot(actor):undefined;state={key:game.settings!.get(MODULE,'tokenEffects')?tokenEffectKinds(actor??undefined,snapshot).join(','):'',dazzleCreated:flashbangState(actor??undefined)?.created,timed:!!snapshot?.timed};if(actor)actors.set(actor,state);}
   states.set(token,state);reconcile(token);
  }
  tickerState();
 }
 function actorChanged(doc:{documentName?:string;uuid?:string;parent?:unknown}){
  let parent=doc;
  while(parent&&parent.documentName!=='Actor')parent=parent.parent as typeof parent;
  if(!parent)return;
  for(const token of canvas?.tokens?.placeables??[])if(token.actor?.uuid===parent.uuid)queue(token);
 }
 game.settings!.register(MODULE,'tokenEffects',{name:'Enable Token Effects',hint:'Show status effects on affected tokens.',scope:"user" as NativeSettingScope,config:true,type:Boolean,default:true,onChange:sync});
 Hooks.once('ready',()=>{ready=true;sync();});
 Hooks.on('pneumaVisualToolsPreviewChanged',sync);
 for(const hook of ['canvasReady','deleteCombat','pneumaCombatToolsFlashbangChanged'] as const)Hooks.on(hook,sync);
 watchEffectUser(sync);
 const refreshTimed=()=>{for(const [token,state] of states)if(state.timed||state.key)queue(token);};
 Hooks.on('updateWorldTime',refreshTimed);
 Hooks.on('updateCombat',(_combat:Combat,changes:Record<string,unknown>={})=>{
  if(combatVisualsChanged(changes))sync();
  else if('round' in changes||'turn' in changes)refreshTimed();
 });
 for(const hook of ['pneumaVisualToolsExposureChanged','pneumaVisualToolsElectricalChanged','pneumaCombatToolsNeuralIntrusionChanged','pneumaVisualToolsPatternsChanged'] as const)Hooks.on(hook,(uuid?:string)=>{if(uuid){for(const token of canvas?.tokens?.placeables??[])if(token.actor?.uuid===uuid)queue(token);}else sync();});
 for(const hook of ['updateActor','createItem','updateItem','deleteItem','createActiveEffect','updateActiveEffect','deleteActiveEffect'] as const)Hooks.on(hook,actorChanged);
 Hooks.on('drawToken',(token:Token)=>queue(token));
 Hooks.on('updateToken',(doc:TokenDocument,changes:Record<string,unknown>)=>{if(doc.object&&tokenEffectsChanged(changes))queue(doc.object);});
  const viewportChanged=()=>{
  for(const [token,entry] of layers){
   updateVisibility(token,entry);
   if(reduced.matches)paint(token,entry);
  }
  tickerState();
 };
 Hooks.on('canvasPan',viewportChanged);
 window.addEventListener('resize',viewportChanged);
  Hooks.on('refreshToken',(token:Token)=>{
  // Attached graphics and their render-time mask already follow position/rotation.
  const entry=layers.get(token);
   if(entry){updateVisibility(token,entry);tickerState();if(token.isVisible&&(reduced.matches||entry.width!==token.w||entry.height!==token.h))paint(token,entry);}
  else if(token.isVisible&&states.get(token)?.key){reconcile(token);tickerState();}
 });
 Hooks.on('destroyToken',(token:Token)=>{pending.delete(token);states.delete(token);remove(token);tickerState();});
 Hooks.on('deleteToken',(doc:TokenDocument)=>{if(doc.object){pending.delete(doc.object);states.delete(doc.object);remove(doc.object);tickerState();}});
 Hooks.on('canvasTearDown',()=>{batch.cancel();pending.clear();states.clear();all=true;stop();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){batch.cancel();stop();}else sync();});window.addEventListener('pagehide',()=>{batch.cancel();stop();});reduced.addEventListener('change',sync);
}
