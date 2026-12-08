import {quickStyleAreas, type QuickStyleArea} from "./theme-pickers.js";

const VT = "pneuma-visualtools";
const RED = "cyberpunk-red-core";
declare global { interface SettingConfig { "cyberpunk-red-core.theme": string; } }
type StyleKey = QuickStyleArea | "chatSkin" | "theme";

export function registerQuickStyles() {
  if (game.system?.id !== RED) return;
  const settings = game.settings!;
  const row = (key: StyleKey, label: string, current: string, choices: Record<string,string>, disabled = false) => ({
    key, label, current, choices, disabled
  });
  class QuickStyles extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.api.ApplicationV2)<Record<string,unknown>> {
    static override DEFAULT_OPTIONS = {id:"pvt-quick-styles",window:{title:"Quick Styles"},position:{width:340}};
    static override PARTS = {content:{template:"modules/pneuma-visualtools/quick-styles.hbs"}};
    protected override async _prepareContext() {
      const enabled = settings.get(VT,"visualSkinningEnabled");
      const rows = quickStyleAreas().map(({key,label,choices})=>row(key,label,settings.get(VT,key),choices,!enabled));
      const chat = settings.settings.get("pneuma-visualtools.chatSkin");
      const chatOff = chat && !settings.get(VT,"chatCards");
      if (chat) rows.push(row("chatSkin","Chat cards",settings.get(VT,"chatSkin"),
        Object.fromEntries(Object.entries(chat.choices ?? {}).map(([id,label])=>[id,game.i18n!.localize(String(label))])),!!chatOff));
      const current = settings.get(RED,"theme");
      const modes: Record<string,string> = {auto:"Automatic",light:"Light",dark:"Dark"};
      if (!Object.hasOwn(modes,current)) modes[current]=current;
      rows.push(row("theme","Cyberpunk RED mode",current,modes));
      return {enabled,rows,chatOff};
    }
    protected override _attachPartListeners(part:string,root:HTMLElement,options:object) {
      super._attachPartListeners(part,root,options);
      root.addEventListener("change",async event=>{
        const field=event.target;
        if (!(field instanceof HTMLSelectElement || field instanceof HTMLInputElement)) return;
        field.disabled=true;
        try {
          if (field instanceof HTMLInputElement) await settings.set(VT,"visualSkinningEnabled",field.checked);
          else if (field.name==="theme") await settings.set(RED,"theme",field.value);
          else await settings.set(VT,field.name as Exclude<StyleKey,"theme">,field.value);
        } catch(error) { ui.notifications?.error(String(error)); }
        finally { if (this.rendered) await this.render(); }
      });
      root.querySelector("button")!.addEventListener("click",()=>void this.close());
    }
  }
  settings.registerMenu(VT,"quickStyles",{name:"Quick Styles",label:"Styles",hint:"Change interface and chat styles.",icon:"fa-solid fa-palette",type:QuickStyles,restricted:false});
}
