import type {NativeSettingScope} from "./user-scope.js";
import {paintNet,tvTransition,type Spot,type NetEffect} from "./net-effect-art.js";
import {playWeaponEffect} from "./weapon-effect-player.js";
import {screenProjection} from "./weapon-effects.js";

const MODULE="pneuma-visualtools",NET="pneuma-nettools";
const netDurationScale=1.5;
const options={
  netEffects:"Enable NET effects",
  netAttacks:"Zap and NET attacks",
  netInterface:"Interface abilities and Scanner",
  netMeatspace:"Meatspace feedback and device effects",
  netTransition:"TV transition between NetSpace and Meatspace",
};
type Option=keyof typeof options;
declare global {interface SettingConfig {
  "pneuma-visualtools.netEffects":boolean;
  "pneuma-visualtools.netAttacks":boolean;
  "pneuma-visualtools.netInterface":boolean;
  "pneuma-visualtools.netMeatspace":boolean;
  "pneuma-visualtools.netTransition":boolean;
}}
interface Cue {kind:NetEffect;scene:string;source:string;target?:string;success:boolean;brain?:boolean}
interface Member {id:string;avatarId:string;bodyUuid:string;resident?:boolean;exiting?:boolean}
interface Claim {id:string;owner:string;deviceUuid?:string}
interface NetData {
  links?:{meatspaceSceneUuid:string}; sourceArchitecture?:string;
  run?:{members?:Member[];shared?:{nodeControls?:Claim[]}};
  demonShared?:{nodeControls?:Claim[]};
  visual?:Cue; scan?:{sceneId:string;tokenId?:string;actorId?:string};
  accessPoint?:boolean; discovery?:{revealed?:boolean;public?:boolean;users?:string[]};
  stealthUserId?:string;
}
function net(doc?:{flags:object}|null):NetData {
  return (doc?.flags as Record<string,NetData>|undefined)?.[NET] ?? {};
}
const on=(key:Option)=>game.settings!.get(MODULE,key);
const allowed=(key:Option)=>on("netEffects") && on(key) && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const running=new Set<()=>void>();
let stopTV:(()=>void)|undefined;
function clearEffects(){
  for(const stop of running)stop();
  running.clear();
}
function isNetwork(scene:Scene){
  const data=net(scene);
  return !!(data.links?.meatspaceSceneUuid || data.sourceArchitecture);
}

// canvasReady is too late to darken the departing scene. Await the shutter
// before delegating to Foundry, then reveal only once drawing has completed.
function installTransition(){
  const board=canvas;
  if(!board?.draw)return;
  const draw=board.draw.bind(board);
  let pending:Promise<typeof board>|undefined;
  board.draw=async function(...args){
    while(pending)await pending.catch(()=>{});
    const from=board.scene,to=args[0];
    stopTV?.();stopTV=undefined;
    if(!board.ready || !from || !to || from.id===to.id || isNetwork(from)===isNetwork(to) || !allowed("netTransition"))
      return draw(...args);
    const tv=tvTransition();
    stopTV=tv.stop;
    pending=tv.closed.then(()=>draw(...args));
    try{
      const result=await pending;
      if(board.ready && board.scene?.id===to.id && allowed("netTransition"))tv.reveal();
      else tv.stop();
      return result;
    }catch(error){
      tv.stop();
      throw error;
    }finally{
      pending=undefined;
    }
  };
}
function discovered(doc:TokenDocument) {
  const data=net(doc),d=data.discovery;
  return !!(data.accessPoint && d?.revealed && (game.user?.isGM || d.public || d.users?.includes(game.user!.id!)));
}
type Anchor=TokenDocument|TileDocument;
function visible(doc:Anchor,ap=false) {
  if(!canvas?.ready || doc.parent!==canvas.scene || !doc.object || doc.object.destroyed)return false;
  if(!("actorId" in doc))return !ap && (game.user?.isGM || (!doc.hidden && doc.object.visible));
  if(ap)return discovered(doc);
  const stealth=net(doc).stealthUserId;
  return !!game.user?.isGM || (!doc.hidden && !doc.isSecret && doc.object.isVisible && (!stealth || stealth===game.user?.id));
}
function play(kind:NetEffect,source?:TokenDocument,target:Anchor|undefined=source,success=true) {
  if(!source || !target || running.size>=8)return;
  const category=kind==="attack"||kind==="zap"?"netAttacks":
    ["jack","unsafe","brain","capture","release","camera","discover"].includes(kind)?"netMeatspace":"netInterface";
  if(!allowed(category))return;
  const positions=()=>{
    if(document.hidden || !visible(source,kind==="discover") || !visible(target,kind==="discover"))return;
    const project=screenProjection();
    if(!project)return;
    const spot=(doc:Anchor):Spot=>{
      const token=doc.object!,center=token.center,point=project(center),edge=project({x:center.x+("actorId" in doc ? doc.object!.w : doc.width)/2,y:center.y});
      return {...point,radius:Math.max(18,Math.min(110,Math.hypot(edge.x-point.x,edge.y-point.y)))};
    };
    return {source:spot(source),target:spot(target)};
  };
  const initial=positions();
  if(!initial)return;
  const intensity=game.settings!.get(MODULE,"weaponIntensity")/100;
  if(kind==="attack"){
    const stop=playWeaponEffect({weapon:"quickhack",durationScale:netDurationScale,hit:success,visuals:true,sound:false,intensity,
      volume:game.settings!.get(MODULE,"weaponVolume")/100,positions,sourceRadius:initial.source.radius,
      targetRadius:initial.target.radius,onDone:()=>running.delete(stop)});
    running.add(stop);
    return;
  }
  const layer=document.createElement("canvas");
  layer.className="pvt-net-effect";
  layer.dataset.effect=kind;
  layer.setAttribute("aria-hidden","true");
  layer.style.cssText="position:fixed;pointer-events:none;inset:0;z-index:60;opacity:"+intensity;
  layer.width=innerWidth;layer.height=innerHeight;
  const ctx=layer.getContext("2d");
  if(!ctx)return;
  document.body.append(layer);
  const start=performance.now(),duration=netDurationScale*(kind==="zap"?630:kind==="scanner"||kind==="virus"?1250:910);
  let frame=0;
  const stop=()=>{cancelAnimationFrame(frame);layer.remove();running.delete(stop);};
  const draw=(now:number)=>{
    const t=Math.max(0,(now-start)/duration),points=positions();
    if(t>=1||!points)return stop();
    ctx.clearRect(0,0,layer.width,layer.height);
    paintNet(ctx,kind,points.source,points.target,t,success);
    frame=requestAnimationFrame(draw);
  };
  running.add(stop);frame=requestAnimationFrame(draw);
}
function physical(uuid?:string){
  return uuid && canvas?.scene ? canvas.scene.tokens.find(t=>t.uuid===uuid) : undefined;
}
function action(cue:Cue) {
  const scene=canvas?.scene;
  if(!scene)return;
  if(cue.brain && cue.success && cue.target){
    const network=game.scenes?.get(cue.scene);
    const member=net(network).run?.members?.find(row=>row.avatarId===cue.target);
    if(network && net(network).links?.meatspaceSceneUuid===scene.uuid)play("brain",physical(member?.bodyUuid));
  }
  if(scene.id!==cue.scene)return;
  const source=scene.tokens.get(cue.source);
  const target=cue.target ? scene.tokens.get(cue.target) ?? scene.tiles.get(cue.target) : source;
  if(target)play(cue.kind,source,target,cue.success);
}
function snapshot(scene:Scene) {
  const data=net(scene);
  const members=(data.run?.members??[]).filter(m=>!m.resident);
  const claims=data.run?.shared?.nodeControls??data.demonShared?.nodeControls??[];
  return {
    members:new Map(members.map(m=>[m.id,{...m}])),
    devices:new Map(claims.filter(c=>c.deviceUuid).map(c=>[c.deviceUuid!,c.owner])),
  };
}

export function registerNetEffects(){
  for(const key of Object.keys(options) as Option[])game.settings!.register<boolean,typeof MODULE,Option>(MODULE,key,{
    name:options[key],scope:"user" as NativeSettingScope,config:true,type:Boolean,default:true,
    onChange:enabled=>{if(!enabled){clearEffects();if(key==="netEffects" || key==="netTransition")stopTV?.();}}
  });
  const known=new Map<string,ReturnType<typeof snapshot>>();
  const discoveries=new Set<string>();
  const seen=new Set<string>();
  function viewed(){
    const scene=canvas?.scene;
    if(!scene)return;
    discoveries.clear();
    for(const token of scene.tokens)if(discovered(token))discoveries.add(token.uuid);
    known.clear();
    for(const network of game.scenes??[])if(net(network).links?.meatspaceSceneUuid===scene.uuid)known.set(network.id!,snapshot(network));
  }
  Hooks.on("canvasReady",viewed);
  Hooks.on("canvasTearDown",clearEffects);
  Hooks.on("updateScene",(scene:Scene)=>{
    if(!canvas?.ready || !canvas.scene || net(scene).links?.meatspaceSceneUuid!==canvas.scene.uuid)return;
    const before=known.get(scene.id!),after=snapshot(scene);
    known.set(scene.id!,after);
    if(!before)return;
    for(const [id,member] of after.members){
      const old=before.members.get(id);
      if(!old)play("jack",physical(member.bodyUuid));
      else if(member.exiting&&!old.exiting)play("unsafe",physical(member.bodyUuid));
    }
    for(const [uuid,owner] of after.devices)if(before.devices.get(uuid)!==owner)play("capture",physical(uuid));
    for(const uuid of before.devices.keys())if(!after.devices.has(uuid))play("release",physical(uuid));
  });
  Hooks.on("updateToken",(doc:TokenDocument)=>{
    if(!canvas?.ready||doc.parent!==canvas.scene||!net(doc).accessPoint)return;
    if(!discovered(doc)){discoveries.delete(doc.uuid);return;}
    if(!discoveries.has(doc.uuid)){discoveries.add(doc.uuid);play("discover",doc);}
  });
  const message=(msg:ChatMessage)=>{
    const {visual,scan}=net(msg);
    if(!msg.id||(!visual&&!scan)||seen.has(msg.id))return;
    seen.add(msg.id);
    if(!msg.visible||msg.isContentVisible===false||(msg.blind&&!game.user?.isGM)||!canvas?.ready)return;
    if(visual)action(visual);
    if(scan?.actorId && scan.sceneId===canvas.scene?.id){
      // Match NETTools' runner resolution before applying local visibility checks.
      const explicit=scan.tokenId?canvas.scene.tokens.get(scan.tokenId):undefined;
      if(explicit?.actorId===scan.actorId)play("scanner",explicit);
      else {
        const matches=canvas.scene.tokens.filter(t=>t.actorId===scan.actorId);
        if(matches.length===1)play("scanner",matches[0]);
      }
    }
  };
  Hooks.once("ready",()=>{
    for(const msg of game.messages??[])if(msg.id)seen.add(msg.id);
    installTransition();
    if(canvas?.ready)viewed();
    Hooks.on("createChatMessage",message);
    Hooks.on("updateChatMessage",message);
  });
  window.addEventListener("pneumaNetCameraView",event=>play("camera",physical((event as CustomEvent<string>).detail)));
  window.addEventListener("pneumaNetBackdoor",event=>action((event as CustomEvent<Cue>).detail));
}
