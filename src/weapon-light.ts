import type {Point} from './weapon-effect-player.js';
import {weaponLightProfile,weaponLightConfig} from './weapon-light-config.js';

const flashFlag='attackFlash';
export const weaponLightAuthority=()=>!!game.user?.isGM&&!!game.users?.activeGM&&game.users.activeGM.id===game.user.id;
const marker=(light:AmbientLightDocument)=>foundry.utils.getProperty(light.flags,'pneuma-visualtools.'+flashFlag) as {pool?:boolean;key?:string;expires?:number}|undefined;
// Index only module lights. Use the same index for late clients and expiry.
const indexed=new WeakMap<Scene,Set<AmbientLightDocument>>();
function attackLights(scene:Scene){
 let docs=indexed.get(scene);
 if(!docs){
  docs=new Set(scene.lights.filter(doc=>!!marker(doc)));
  indexed.set(scene,docs);
 }
 return [...docs];
}
function indexLight(doc:AmbientLightDocument,deleted=false){
 const scene=doc.parent ?? canvas?.scene;
 const docs=scene && indexed.get(scene);
 if(!docs)return;
 if(deleted||!marker(doc))docs.delete(doc);
 else docs.add(doc);
}
const preparingLights=new Map<string,Promise<AmbientLightDocument|undefined>>();
const activeLights=new Set<()=>void>();
const waitingLights=new Map<string,Set<(doc:AmbientLightDocument)=>void>>();
function notifyLightAvailable(doc:AmbientLightDocument):void {
 if(!waitingLights.size||!doc.object?.field)return;
 const key=marker(doc)?.key;
 if(key)for(const attach of waitingLights.get(key)??[])attach(doc);
}
function gmOnScene(scene:Scene):boolean {
 const gm=game.users?.activeGM;
 return !!gm && !!canvas?.ready && canvas.scene===scene && (weaponLightAuthority()||gm.viewedScene===scene.id);
}
const skippedLight={ready:undefined,pulse(){},move(){},stop(){}};
let preparationQueue:Promise<unknown>=Promise.resolve();
function queueLightWork<T>(work:()=>Promise<T>):Promise<T>{
 const result=preparationQueue.then(work);preparationQueue=result.catch(()=>{});return result;
}
function releaseWeaponLight(scene:Scene,doc:AmbientLightDocument,key:string):Promise<void>{
 return queueLightWork(async()=>{
  if(!weaponLightAuthority()||!scene.lights.has(doc.id!)||marker(doc)?.key!==key)return;
  await doc.update({hidden:true,flags:{'pneuma-visualtools':{[flashFlag]:{pool:true,key:'',expires:0}}} as never});
 });
}

/** GM prepares a real OFF light; each client renders its pulses without server updates. */
export function createWeaponLight(weapon:string,origin?:Point,enabled=true,attackKey?:string,ammoColor?:string,areaRadius?:number){
 const scene=canvas?.scene,profile=weaponLightProfile(weapon);
 if(!enabled||!scene||!profile||!gmOnScene(scene)||game.settings!.get('pneuma-visualtools','weaponLighting')===false)return skippedLight;
 const config=weaponLightConfig(weapon,ammoColor,areaRadius),key=attackKey??foundry.utils.randomID();
 const fullConfig={bright:config.bright,dim:config.dim,luminosity:profile.luminosity};
 let light:AmbientLightDocument|undefined,preparedDocument:AmbientLightDocument|undefined,snapshot:{x:number;y:number;hidden:boolean}|undefined;
 let timer:ReturnType<typeof setTimeout>|undefined,waitTimer:ReturnType<typeof setTimeout>|undefined;
 let closed=false,finishWait:(()=>void)|undefined;
 let pendingPulse:{point:Point;until:number}|undefined;
 const release=(doc:AmbientLightDocument)=>releaseWeaponLight(scene!,doc,key);
 const refresh=(data:{x?:number;y?:number;hidden:boolean;config?:typeof fullConfig})=>{
  if(!light||!scene!.lights.has(light.id!)||marker(light)?.key!==key)return;
  light.updateSource(data);
  if(canvas?.scene!==scene||!canvas?.ready)return;
  const object=light.object;if(!object)return;
  object.initializeLightSource();object.renderFlags.set({refreshPosition:true,refreshState:true});
  canvas.perception.update({refreshLighting:true,...(light.vision?{refreshVision:true}:{})});
 };
 const canRender=()=>{
  if(closed||!gmOnScene(scene)||document.hidden)return false;
  if(game.settings!.get('pneuma-visualtools','weaponLighting')===false){stop();return false;}
  return !!game.settings!.get('pneuma-visualtools','weaponAnimations')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 };
 const showPulse=(point:Point,duration:number)=>{
  try{
   refresh({x:point.x,y:point.y,hidden:false,config:fullConfig});
   if(timer!==undefined)clearTimeout(timer);
   timer=setTimeout(()=>{timer=undefined;refresh({hidden:true});},duration);
  }catch(error){stop();console.warn('Pneuma Visual Tools: local attack light rendering failed',error);}
 };
 const attach=(doc:AmbientLightDocument)=>{
  if(!finishWait||doc.parent!==scene||!gmOnScene(scene)||!doc.object?.field||!scene.lights.has(doc.id!)||marker(doc)?.key!==key)return;
  light=doc;snapshot={x:doc.x,y:doc.y,hidden:true};
  const pulse=pendingPulse;
  finishWait();
  if(pulse){
   const remaining=pulse.until-Date.now();
   if(remaining>0&&canRender())showPulse(pulse.point,remaining);
  }
 };
 // A reused light arrives via updateAmbientLight; a new one may still need to draw.
 const ready=new Promise<void>(resolve=>{
  let listeners=waitingLights.get(key);
  if(!listeners)waitingLights.set(key,listeners=new Set());
  listeners.add(attach);
  finishWait=()=>{
   listeners.delete(attach);
   if(!listeners.size)waitingLights.delete(key);
   if(waitTimer!==undefined)clearTimeout(waitTimer);
   finishWait=undefined;pendingPulse=undefined;resolve();
  };
  waitTimer=setTimeout(finishWait,3000);
 });
 if(weaponLightAuthority()){
  const id=scene!.id+':'+key;
  if(!preparingLights.has(id)){
   const created=queueLightWork(async()=>{
    if(closed||!finishWait||!weaponLightAuthority()||!gmOnScene(scene))return undefined;
    const lights=attackLights(scene!);
    const existing=lights.find(doc=>marker(doc)?.key===key);if(existing)return existing;
    const pool=lights.filter(doc=>marker(doc)?.pool===true);
    const reusable=pool.find(doc=>!marker(doc)?.key||(marker(doc)?.expires??0)<=Date.now());
    const data={x:origin?.x??0,y:origin?.y??0,hidden:true,walls:true,vision:config.vision,
     config:{bright:config.bright,dim:config.dim,color:config.color,alpha:config.alpha,
      luminosity:profile!.luminosity,attenuation:.5,angle:360},
     flags:{'pneuma-visualtools':{[flashFlag]:{pool:true,key,expires:Date.now()+20000}}} as never};
    if(reusable){await reusable.update(data);return reusable;}
    if(pool.length>=8)return undefined;
    return (await scene!.createEmbeddedDocuments('AmbientLight',[data]))?.[0];
   });
   preparingLights.set(id,created);
   void created.then(doc=>{
    if(!doc){finishWait?.();return;}
    preparedDocument=doc;notifyLightAvailable(doc);
    // A lease timeout returns an interrupted attack light to the pool.
    setTimeout(()=>{void release(doc).catch(error=>console.warn('Pneuma Visual Tools: expired attack light release failed',error));},20000);
    if(closed)void release(doc).catch(error=>console.warn('Pneuma Visual Tools: cancelled attack light release failed',error));
   }).catch(error=>{finishWait?.();console.warn('Pneuma Visual Tools: attack light preparation failed',error);}).finally(()=>preparingLights.delete(id));
  }
 } else {
  // The GM may already have prepared the light before this client received the attack.
  const existing=attackLights(scene).find(doc=>marker(doc)?.key===key);
  if(existing)attach(existing);
 }
 const stop=()=>{
  if(closed)return;closed=true;activeLights.delete(stop);finishWait?.();if(timer!==undefined)clearTimeout(timer);timer=undefined;
  if(snapshot)refresh({...snapshot,config:fullConfig});
  if(preparedDocument&&!light&&weaponLightAuthority())void release(preparedDocument).catch(error=>console.warn('Pneuma Visual Tools: cancelled attack light release failed',error));
  if(light&&weaponLightAuthority()){
   const doc=light;
   // Return to the pool only after slower clients have had time to finish.
   setTimeout(()=>{void release(doc).catch(error=>console.warn('Pneuma Visual Tools: attack light cleanup failed',error));},5000);
  }
 };
 const pulse=(phase:'source'|'impact',point:Point,_elevation=0)=>{
  if(profile.phase!==phase||!canRender())return;
  if(light)showPulse(point,profile.duration);
  else if(finishWait)pendingPulse={point,until:Date.now()+profile.duration};
 };
 let lastMove=-Infinity;
 const move=(point:Point)=>{
  if(weapon!=='rocket'||!light||Date.now()-lastMove<33||!canRender())return;
  lastMove=Date.now();const distance=scene?.grid?.distance||2;
  try{refresh({x:point.x,y:point.y,hidden:false,config:{bright:Math.min(config.bright,distance*.5),dim:Math.min(config.dim,distance),luminosity:.65}});}
  catch(error){stop();console.warn('Pneuma Visual Tools: rocket light movement failed',error);}
 };
 activeLights.add(stop);
 return {ready,pulse,move,stop};
}

/** Recover only expired module-owned lights after an interrupted client. */
export function registerWeaponLightCleanup():void {
 const stopAll=()=>{for(const stop of [...activeLights])stop();};
 Hooks.on('drawAmbientLight',object=>notifyLightAvailable(object.document));
 Hooks.on('createAmbientLight',doc=>indexLight(doc));
 Hooks.on('updateAmbientLight',doc=>{indexLight(doc);notifyLightAvailable(doc);});
 Hooks.on('deleteAmbientLight',doc=>indexLight(doc,true));
 Hooks.on('updateScene',(scene,changes)=>{if("lights" in changes)indexed.delete(scene);});
 Hooks.on('canvasTearDown',stopAll);
 Hooks.on('pneumaWeaponLightingChanged',()=>{if(game.settings!.get('pneuma-visualtools','weaponLighting')===false)stopAll();});
 const cleanup=async()=>{
  if(!weaponLightAuthority()||!canvas?.scene)return;
  const scene=canvas?.scene;
  const expired=attackLights(scene).filter(light=>{const data=marker(light);return typeof data?.expires==='number'&&data.expires>0&&data.expires<Date.now();});
  for(const doc of expired){const data=marker(doc)!;
   if(data.pool)await releaseWeaponLight(scene,doc,data.key??'');else await doc.delete();
  }
 };
 const run=()=>{void cleanup().catch(error=>console.warn('Pneuma Visual Tools: stale attack light cleanup failed',error));};
 Hooks.once('ready',run);Hooks.on('canvasReady',run);
 const timer=setInterval(run,15000);window.addEventListener('pagehide',()=>{clearInterval(timer);stopAll();});
}
