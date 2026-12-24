import {bindSettingsSave} from './settings-save.js';
const EFFECT_SETTINGS_MODULE='pneuma-visualtools';

export class WeaponEffectSettings extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2)<Record<string,unknown>> {
  static override DEFAULT_OPTIONS={
    id:"pneuma-weapon-effect-settings",tag:"form",position:{width:460,height:"auto" as const},
    window:{title:"Attack Effect",contentClasses:["standard-form"]},
    form:{closeOnSubmit:false,async handler(this:WeaponEffectSettings,_event:Event,_form:HTMLFormElement,data:{object:Record<string,unknown>}){
      const settings=game.settings!;
      const intensity=Number(data.object.weaponIntensity),volume=Number(data.object.weaponVolume);
      if (!Number.isInteger(intensity) || intensity<10 || intensity>100 || intensity%5 ||
          !Number.isInteger(volume) || volume<0 || volume>100) throw Error("Invalid attack intensity or volume.");
      const sounds=data.object.weaponSounds===true;
      if (intensity!==settings.get(EFFECT_SETTINGS_MODULE,"weaponIntensity")) await settings.set(EFFECT_SETTINGS_MODULE,"weaponIntensity",intensity);
      if (volume!==settings.get(EFFECT_SETTINGS_MODULE,"weaponVolume")) await settings.set(EFFECT_SETTINGS_MODULE,"weaponVolume",volume);
      if (sounds!==settings.get(EFFECT_SETTINGS_MODULE,"weaponSounds")) await settings.set(EFFECT_SETTINGS_MODULE,"weaponSounds",sounds);
      await this.close();
    }},
  };
  static override PARTS={content:{template:"modules/pneuma-visualtools/weapon-effect-settings.hbs"}};
  protected override async _prepareContext(){
    return {
      weaponIntensity:game.settings!.get(EFFECT_SETTINGS_MODULE,"weaponIntensity"),
      weaponSounds:game.settings!.get(EFFECT_SETTINGS_MODULE,"weaponSounds"),
      weaponVolume:game.settings!.get(EFFECT_SETTINGS_MODULE,"weaponVolume"),
    };
  }
  protected override _attachPartListeners(partId:string,root:HTMLElement,options:object){
    super._attachPartListeners(partId,root,options);
    bindSettingsSave(root);
    const sound=root.querySelector<HTMLInputElement>('[name="weaponSounds"]')!;
    const volume=root.querySelector<HTMLElement>('[data-volume]')!;
    const sync=()=>{
      volume.inert=!sound.checked;
      volume.classList.toggle("pvt-setting-disabled",!sound.checked);
    };
    sound.addEventListener("change",sync);
    sync();
  }
}
