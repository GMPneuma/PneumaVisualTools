import {currentFlashSettings,flashProfiles,normalizeFlashSettings} from './weapon-light-config.js';
import {bindSettingsSave} from './settings-save.js';

export class WeaponLightSettings extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2)<Record<string,unknown>> {
 static override DEFAULT_OPTIONS = {
  id:"pneuma-weapon-light-settings",tag:"form",window:{title:"Attack Lighting",resizable:true,contentClasses:["standard-form"]},position:{width:700,height:550},
  form:{closeOnSubmit:false,async handler(this:WeaponLightSettings,_event:Event,_form:HTMLFormElement,data:{object:Record<string,unknown>}){await this.save(data.object);}}
 };
 static override PARTS = {content:{template:"modules/pneuma-visualtools/weapon-light-settings.hbs",scrollable:[".pvt-light-profiles"]}};
 protected override async _prepareContext(){
  const settings=currentFlashSettings();
  return {weaponLightVision:game.settings!.get('pneuma-visualtools','weaponLightVision'),matchAmmo:settings.matchAmmo,profiles:flashProfiles.map(([id,name])=>({id,name,hasBlastArea:['grenade','rocket'].includes(id),...settings.profiles[id]})),
   units:canvas?.scene?.grid?.units||'scene units'};
 }
 protected override _attachPartListeners(partId:string,root:HTMLElement,options:object){
  super._attachPartListeners(partId,root,options);
  bindSettingsSave(root);
  const match=root.querySelector<HTMLInputElement>('[name="matchAmmo"]');
  const sync=()=>root.querySelectorAll<HTMLElement>('[data-flash-color]').forEach(group=>{group.inert=!!match?.checked;group.style.opacity=match?.checked?'.5':'';});
  match?.addEventListener('change',sync);sync();
  root.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach(input=>{
   input.addEventListener('input',()=>{if(input.nextElementSibling)input.nextElementSibling.textContent=input.value;});
  });
  for(const id of ['grenade','rocket']){
   const automatic=root.querySelector<HTMLInputElement>(`[name="profiles.${id}.autoRadius"]`);
   const syncRadius=()=>root.querySelectorAll<HTMLInputElement>(`[name="profiles.${id}.bright"],[name="profiles.${id}.dim"]`).forEach(input=>{input.readOnly=!!automatic?.checked;});
   automatic?.addEventListener('change',syncRadius);syncRadius();
  }
 }
 private async save(formData:Record<string,unknown>):Promise<void>{
  if(!game.user?.isGM)return;
  const data=normalizeFlashSettings(foundry.utils.expandObject(formData),canvas?.scene?.grid?.distance||2);
  await game.settings!.set('pneuma-visualtools','weaponLightSettings',data);
  if(typeof formData.weaponLightVision==='boolean' && formData.weaponLightVision!==game.settings!.get('pneuma-visualtools','weaponLightVision'))
   await game.settings!.set('pneuma-visualtools','weaponLightVision',formData.weaponLightVision);
  await this.close();
 }
}
export function registerWeaponLightSettings():void {
 game.settings!.register('pneuma-visualtools','weaponLightSettings',{scope:'world',config:false,type:Object,
  default:{matchAmmo:true,profiles:{}}});
 game.settings!.register('pneuma-visualtools','weaponLighting',{name:'Attack Lighting',hint:'Enable muzzle flashes, explosion flashes and moving rocket lights for this world.',scope:'world',config:true,type:Boolean,default:true,onChange:()=>Hooks.callAll('pneumaWeaponLightingChanged')});
 game.settings!.register('pneuma-visualtools','weaponLightVision',{name:'Provides Vision',scope:'world',config:false,type:Boolean,default:false});
 game.settings!.registerMenu('pneuma-visualtools','weaponLightMenu',{name:'Attack lighting settings',label:'Configure lighting',
  hint:'Adjust vision, flash colors, intensity and light radii.',
  icon:'fas fa-lightbulb',type:WeaponLightSettings,restricted:true});
}
