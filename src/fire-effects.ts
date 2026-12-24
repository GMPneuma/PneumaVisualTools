import {watchEffectUser,frameRefresh,watchScreenTokenVisibility,tokenEffectsChanged} from './effect-refresh.js';
import {createFlameOverlay} from './fire-overlay.js';
import {burningStrength} from './fire-status.js';
import {actorEffectSnapshot} from './actor-effect-snapshot.js';
const MODULE='pneuma-visualtools';
export function registerFireEffects():void {
 const flames=createFlameOverlay();let ready=false;
 const update=()=>{if(!ready)return;if(document.hidden||!game.settings!.get(MODULE,'screenEffects')){flames.stop();return}
  const selected=canvas?.tokens?.controlled?.filter(token=>token.actor?.isOwner&&token.isVisible);
  const actor=selected?.length===1?selected[0]!.actor:game.user?.character;
  const strength=burningStrength(actor??undefined,actor?actorEffectSnapshot(actor).native:undefined);if(strength)flames.start(strength);else flames.stop();
 };
 const refresh=frameRefresh(update,'fire-effects'),sync=refresh.schedule;
 Hooks.on('canvasTearDown',refresh.cancel);
 window.addEventListener('pagehide',refresh.cancel);
 Hooks.on('pneumaVisualToolsScreenEffectsChanged',sync);
 watchScreenTokenVisibility(sync);
 Hooks.once('ready',()=>{ready=true;sync()});
 for(const hook of ['controlToken','deleteToken','updateActor','createItem','updateItem','deleteItem','createActiveEffect','updateActiveEffect','deleteActiveEffect','updateWorldTime','updateCombat','deleteCombat','canvasReady'] as const)Hooks.on(hook,sync);
 watchEffectUser(sync);
 Hooks.on('updateToken',(_doc:TokenDocument,changes:Record<string,unknown>)=>{if(tokenEffectsChanged(changes))sync();});
 Hooks.on('canvasTearDown',()=>flames.stop());document.addEventListener('visibilitychange',()=>{if(document.hidden){refresh.cancel();update();}else sync();});window.addEventListener('pagehide',()=>flames.stop());
}
