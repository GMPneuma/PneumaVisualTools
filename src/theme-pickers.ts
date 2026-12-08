import type {NativeSettingScope} from "./user-scope.js";
import {BASE_SKINS, BASE_SURFACES, normalizeBase} from './base-skins.js';
import {PNEUMA_PRESETS, normalizePersonalPresets} from './theme-presets.js';
import {DEFAULT_THEME, normalizeTheme, onColor, surfaceMode, type CustomTheme, type ThemeMode} from './theme-palette.js';

const MODULE='pneuma-visualtools';
const labels={paletteTheme:'Cyberpunk RED palette',windowTheme:'Windows',canvasTheme:'Canvas controls',sidebarTheme:'Sidebar'} as const;
type Area=keyof typeof labels;
const areas=Object.keys(labels) as Area[];
const colorLabels={background:'Background',field:'Fields',text:'Text',border:'Borders',accent:'Active controls'};
type Colors=Record<keyof typeof colorLabels,string>;
type CanvasEffects={opacity:number;hoverOpacity:number;glow:string|null};
type PersonalTheme={classicButtons?:boolean;effects?:CanvasEffects;id:string;area:Area;name:string;mode:ThemeMode;colors:Colors;palette?:CustomTheme};
declare global {interface SettingConfig {
  'pneuma-visualtools.paletteTheme':string;
  'pneuma-visualtools.windowTheme':string;
  'pneuma-visualtools.canvasTheme':string;
  'pneuma-visualtools.classicCanvasAccent':string;
  'pneuma-visualtools.sidebarTheme':string;
  'pneuma-visualtools.personalThemes':PersonalTheme[];
}}
const hub=BASE_SURFACES['pneuma-hub'];
const hubCanvas:PersonalTheme={
  id:'pneuma-hub',name:'Pneuma Hub',area:'canvasTheme',mode:'dark',
  colors:{background:hub.panel,field:hub.input,text:'#b5f5f7',border:hub.border,accent:hub.highlight},
  effects:{opacity:70,hoverOpacity:40,glow:hub.accent},
};
const hubSidebar:PersonalTheme={
  id:'pneuma-hub',name:'Pneuma Hub',area:'sidebarTheme',mode:'dark',
  colors:{background:hub.panel,field:hub.input,text:hub.text,border:hub.border,accent:hub.highlight},
};
const darkSidebar:PersonalTheme={
  id:'pneuma-dark',name:'Pneuma Dark',area:'sidebarTheme',mode:'dark',classicButtons:true,
  colors:{background:'#202020',field:'#191919',text:'#ffffff',border:'#000000',accent:'#f1ce72'},
};
const builtInProfiles=[hubCanvas,hubSidebar,darkSidebar];
function builtInProfile(area:Area,id:string):PersonalTheme|undefined {
  return builtInProfiles.find(profile=>profile.area===area && profile.id===id);
}
const validColor=(value:unknown):value is string=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
function library():PersonalTheme[] {
  return game.settings!.get(MODULE,'personalThemes').filter(p=>p && areas.includes(p.area) && typeof p.name==='string' &&
    typeof p.id==='string' && (p.mode==='light'||p.mode==='dark') && Object.keys(colorLabels).every(key=>validColor(p.colors?.[key as keyof Colors])));
}
function choices(area:Area, includePersonal=true):Record<string,string> {
  const result:Record<string,string>={native:'Foundry default'};
  if(area==='windowTheme') for(const skin of BASE_SKINS) result[skin.id]=skin.label;
  else if(area==='paletteTheme') {
    result.saved='Saved RED palette';
    PNEUMA_PRESETS.forEach((p,i)=>{result['builtin-'+i]=p.name;});
    if(includePersonal) normalizePersonalPresets(game.user?.getFlag(MODULE,'themePresets')).forEach((p,i)=>{if(p)result['slot-'+i]=p.name;});
  } else Object.assign(result,{light:'Cyberpunk Light',dark:'Cyberpunk Dark'});
  for(const profile of builtInProfiles)if(profile.area===area)result[profile.id]=profile.name;
  if(area==='canvasTheme')result['pneuma-classic']='Pneuma Classic (v12)';
  if(includePersonal) for(const profile of library()) if(profile.area===area)result[profile.id]=profile.name;
  return result;
}
export type QuickStyleArea = Area;
export function quickStyleAreas() {
  return areas.map(key=>({key,label:labels[key],choices:choices(key)}));
}
function defaultColors(mode:ThemeMode):Colors {
  const s=BASE_SURFACES[mode==='dark'?'default-dark':'default-light'];
  return {background:s.window,field:s.input,text:s.text,border:s.border,accent:s.accent};
}
export function resolveThemePickers(theme:CustomTheme) {
  const profiles=library();
  const get=(area:Area)=>game.settings!.get(MODULE,area);
  const personal=(area:Area)=>profiles.find(p=>p.area===area && p.id===get(area));
  const windowProfile=personal('windowTheme');
  theme.base=windowProfile?(windowProfile.mode==='dark'?'pneuma-dark':'pneuma-light'):normalizeBase(get('windowTheme'));
  const canvasChoice=get('canvasTheme');
  const canvas=builtInProfile('canvasTheme',canvasChoice)??personal('canvasTheme');
  const sidebar=builtInProfile('sidebarTheme',get('sidebarTheme'))??personal('sidebarTheme');
  theme.canvas=canvasChoice==='pneuma-classic'?'pneuma-classic':canvas?.mode??surfaceMode(canvasChoice);
  theme.sidebar=sidebar?.mode??surfaceMode(get('sidebarTheme'));
  const key=get('paletteTheme');
  const preset=personal('paletteTheme')?.palette ??
    (key.startsWith('builtin-')?PNEUMA_PRESETS[Number(key.slice(8))]?.theme:
     key.startsWith('slot-')?normalizePersonalPresets(game.user?.getFlag(MODULE,'themePresets'))[Number(key.slice(5))]?.theme:undefined);
  if(preset) {
    const {base,canvas,sidebar}=theme;
    Object.assign(theme,normalizeTheme(preset),{base,canvas,sidebar,enabled:true});
  } else theme.enabled=key==='saved' && theme.enabled;
  return {windowProfile,canvas,sidebar};
}
function canvasEffects(profile:PersonalTheme|undefined,classic:boolean,newTheme=false):CanvasEffects {
  if(classic) {
    const previous=game.settings!.get(MODULE,'classicCanvasAccent');
    return {opacity:70,hoverOpacity:40,glow:validColor(previous)?previous:'#ff6400'};
  }
  const effects=profile?.effects;
  const percent=(value:number|undefined,fallback:number)=>typeof value==='number' && Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback;
  const opacity=percent(effects?.opacity,newTheme?70:100);
  return {opacity,hoverOpacity:percent(effects?.hoverOpacity,newTheme?40:opacity),
    glow:validColor(effects?.glow)?effects.glow:null};
}
function canvasVariables(colors:Colors,effects:CanvasEffects):Record<string,string> {
  const fill=(color:string,opacity=effects.opacity)=>opacity===100?color:color+Math.round(opacity*255/100).toString(16).padStart(2,'0');
  return {bg:fill(colors.background),field:fill(colors.field),ink:colors.text,muted:colors.text,border:colors.border,
    hover:fill(colors.field,effects.hoverOpacity),active:fill(colors.accent),'active-ink':onColor(colors.accent),
    'hover-accent':effects.glow ?? colors.accent,
    glow:effects.glow?'0 0 6px 1px '+effects.glow+', inset 0 0 0 1px '+effects.glow:'none'};
}
function readCanvasEditor(root:HTMLElement) {
  const input=(name:string)=>root.querySelector<HTMLInputElement>('[name="'+name+'"]')!;
  const colors={background:input('background').value,field:input('field').value,text:input('text').value,border:input('border').value,accent:input('accent').value};
  const effects={opacity:100-input('idleTransparency').valueAsNumber,hoverOpacity:100-input('hoverTransparency').valueAsNumber,glow:input('useGlow').checked?input('glow').value:null};
  return {colors,effects};
}
function previewCanvas(root:HTMLElement):void {
  const preview=root.querySelector<HTMLElement>('.pvt-canvas-preview')!;
  const update=()=>{
    const {colors,effects}=readCanvasEditor(root);
    for(const [key,value] of Object.entries(canvasVariables(colors,effects)))preview.style.setProperty('--pvt-ui-'+key,value);
    root.querySelector<HTMLOutputElement>('[data-idle-percent]')!.value=(100-effects.opacity)+'%';
    root.querySelector<HTMLOutputElement>('[data-hover-percent]')!.value=(100-effects.hoverOpacity)+'%';
    root.querySelector<HTMLInputElement>('[name="glow"]')!.disabled=effects.glow===null;
  };
  update();
  root.addEventListener('input',update);
}
export function surfaceColors(profile:PersonalTheme|undefined):Record<string,string> {
  if(!profile)return {};
  const c=profile.colors;
  if(profile.area==='canvasTheme' && profile.effects)return canvasVariables(c,canvasEffects(profile,false));
  if(profile.classicButtons && profile.area==='sidebarTheme'){
    return {bg:c.background,field:c.field+'b3',ink:c.text,muted:c.text,border:c.border,
      hover:c.field+'66','accent-border':c.accent,active:c.accent,'active-ink':onColor(c.accent)};
  }
  const hoverAccent = profile === hubSidebar ? hub.accent : c.accent;
  const hover = profile.area === 'sidebarTheme'
    ? 'color-mix(in srgb,' + c.field + ' 78%,' + hoverAccent + ')'
    : c.field;
  return {'bg':c.background,'field':c.field,'ink':c.text,'muted':c.text,'border':c.border,'hover':hover,
    ...(profile.area==='sidebarTheme'?{'accent-border':hoverAccent}:{}),'active':c.accent,'active-ink':onColor(c.accent)};
}
type PalettePanel={value():CustomTheme;close():void};
type PaletteEditor=(root:HTMLElement,initial:CustomTheme)=>Promise<PalettePanel>;
type ThemeSetting={select:HTMLSelectElement;refresh:(id:string)=>void};
export function registerThemePickers(apply:()=>void,createPalette:PaletteEditor):void {
  game.settings!.register(MODULE,'personalThemes',{name:'Personal themes',scope:"user" as NativeSettingScope,config:false,type:Array,default:[]});
  game.settings!.register(MODULE,'classicCanvasAccent',{name:'Pneuma Classic accent',hint:'Hover and selected color for Classic canvas buttons.',scope:"user" as NativeSettingScope,type:String,config:false,default:'#ff6400',onChange:apply});
  for(const area of areas) game.settings!.register(MODULE,area,{
    name:labels[area],scope:"user" as NativeSettingScope,config:true,type:String,default:"native",choices:choices(area,false),
    onChange:apply,
  });
  Hooks.once('ready',()=>{
    for(const area of areas){
      const config=game.settings!.settings.get(`${MODULE}.${area}`);
      if(config?.choices) Object.assign(config.choices, choices(area));
    }
  });
  Hooks.on('renderSettingsConfig',(_app:unknown,root:HTMLElement)=>{
    const settings=new Map<Area,ThemeSetting>();
    for(const area of areas) {
      const select=root.querySelector<HTMLSelectElement>('select[name="'+MODULE+'.'+area+'"]');
      if(!select || select.nextElementSibling?.hasAttribute('data-pvt-manage'))continue;
      const refresh=(selected:string)=>{
        const options=choices(area);
        select.replaceChildren(...Object.entries(options).map(([id,name])=>new Option(name,id)));
        select.value=Object.hasOwn(options,selected)?selected:'native';
        const registration=game.settings!.settings.get(`${MODULE}.${area}`);
        if(registration?.choices){
          for(const key of Object.keys(registration.choices))if(!Object.hasOwn(options,key))Reflect.deleteProperty(registration.choices,key);
          Object.assign(registration.choices,options);
        }
      };
      settings.set(area,{select,refresh});
      refresh(game.settings!.get(MODULE,area));
      const button=document.createElement('button');
      button.type='button';button.dataset.pvtManage=area;button.textContent='Manage themes';
      button.setAttribute('aria-label','Manage themes for '+labels[area]);select.after(button);
      button.addEventListener('click',()=>openThemeManager(area,settings,createPalette,apply));
    }
  });
}

function slotIndex(area:Area,id:string):number {
  return area==='paletteTheme' && /^slot-[0-2]$/.test(id)?Number(id.slice(5)):-1;
}
let pendingWrite:Promise<void>=Promise.resolve();
function changeProfile(area:Area,id:string,change:(old?:PersonalTheme)=>PersonalTheme|null):Promise<void> {
  const write=pendingWrite.then(async()=>{
    const slot=slotIndex(area,id);
    if(slot>=0){
      const slots=normalizePersonalPresets(game.user!.getFlag(MODULE,'themePresets'));
      const old=slots[slot];
      if(!old)throw Error('This palette has been removed.');
      const next=change({area,id,name:old.name,palette:old.theme,mode:'dark',colors:defaultColors('dark')});
      slots[slot]=next?{name:next.name,theme:next.palette!}:null;
      await game.user!.setFlag(MODULE,'themePresets',slots);
    } else {
      const profiles=library();
      const index=profiles.findIndex(p=>p.area===area && p.id===id);
      const next=change(profiles[index]);
      if(index<0){if(next)profiles.push(next);}
      else if(next)profiles[index]=next;
      else profiles.splice(index,1);
      await game.settings!.set(MODULE,'personalThemes',profiles);
    }
  });
  pendingWrite=write.catch(()=>{});
  return write;
}

function openThemeManager(initialArea:Area,settings:Map<Area,ThemeSetting>,createPalette:PaletteEditor,apply:()=>void):void {
  let area=initialArea;
  let sourceId=settings.get(area)!.select.value;
  let creating=false,dirty=false,busy=false;
  let panel:PalettePanel|undefined;
  let saveDraft:(()=>Promise<boolean>)|undefined;
  const manager=new foundry.applications.api.DialogV2({
    window:{title:'Theme manager',resizable:true},position:{width:760},classes:['pvt-theme-manager','pvt-theme-dialog'],
    content:'<div class="pvt-workbench"></div>',form:{closeOnSubmit:false},
    buttons:[{action:'done',label:'Done',callback:async()=>{
      if(busy)return;
      busy=true;
      try {
        if((creating||dirty) && (!saveDraft || !await saveDraft()))return;
        await selectCurrent();
        await manager.close();
      } finally {busy=false;}
    }}],
  });
  function stage(id:string){
    const {select,refresh}=settings.get(area)!;
    if(select.isConnected){refresh(id);select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  async function selectCurrent(){
    await game.settings!.set(MODULE,area,sourceId);
    stage(sourceId);
  }
  async function discard(){
    return !dirty || await foundry.applications.api.DialogV2.confirm({window:{title:'Discard changes?'},content:'<p>Discard the unsaved changes to this theme?</p>',rejectClose:false});
  }
  async function navigate(nextArea:Area,id:string,copy=false){
    if(!await discard())return;
    area=nextArea;sourceId=id;creating=copy;dirty=false;await draw();
  }
  async function draw(){
    saveDraft=undefined;panel?.close();panel=undefined;
    const host=manager.element.querySelector<HTMLElement>('.pvt-workbench')!;
    host.innerHTML='<aside class="pvt-library"><label>Theme area<select aria-label="Theme area"></select></label><nav aria-label="Themes"></nav></aside><section class="pvt-inspector"><div class="pvt-inspector-body"><h3></h3><fieldset class="pvt-properties"></fieldset></div><footer class="pvt-actions"></footer></section>';
    const nav=host.querySelector('nav')!,properties=host.querySelector<HTMLFieldSetElement>('.pvt-properties')!,footer=host.querySelector('footer')!;
    const areaSelect=host.querySelector('select')!;
    for(const key of settings.keys())areaSelect.add(new Option(labels[key],key,false,key===area));
    areaSelect.onchange=async()=>{const next=areaSelect.value as Area;areaSelect.value=area;if(!busy)await navigate(next,settings.get(next)!.select.value);};
    const action=(parent:HTMLElement,label:string,fn:()=>Promise<unknown>|void)=>{
      const button=document.createElement('button');button.type='button';button.textContent=label;parent.append(button);
      button.onclick=async()=>{if(busy)return;busy=true;try{await fn();}catch(error){ui.notifications?.error(String(error));}finally{busy=false;}};
      return button;
    };
    const options=choices(area),profiles=library();
    const owned=(id:string)=>profiles.some(p=>p.area===area&&p.id===id)||slotIndex(area,id)>=0;
    action(nav,'+ Add theme',()=>navigate(area,'native',true));
    for(const personal of [true,false]){
      const heading=document.createElement('h4');heading.textContent=personal?'Personal themes':'Built-in themes';nav.append(heading);
      if(personal && creating){
        const pending=document.createElement('span');pending.className='pvt-draft-row';pending.textContent='New theme';nav.append(pending);
      }
      for(const [id,label] of Object.entries(options)){
        if(owned(id)!==personal)continue;
        const item=action(nav,label,()=>navigate(area,id));
        item.setAttribute('aria-pressed',String(!creating&&id===sourceId));
        const profile=builtInProfile(area,id)??profiles.find(p=>p.id===id && p.area===area);
        const base=normalizeBase(id);
        const builtInPalette=id.startsWith('builtin-')?PNEUMA_PRESETS[Number(id.slice(8))]?.theme:undefined;
        const swatch=profile?.palette?.seed??profile?.colors.accent??builtInPalette?.seed??(base?BASE_SURFACES[base].window:undefined);
        if(swatch && validColor(swatch)){const dot=document.createElement('i');dot.className='pvt-swatch';dot.style.backgroundColor=swatch;dot.setAttribute('aria-hidden','true');item.prepend(dot);}
      }
    }
    const sourceName=options[sourceId]??'Foundry default';
    const editable=creating||owned(sourceId);
    const profile=builtInProfile(area,sourceId)??profiles.find(p=>p.id===sourceId&&p.area===area);
    host.querySelector('h3')!.textContent=creating?(sourceId==='native'?'New theme':'Copy of '+sourceName):sourceName;
    properties.disabled=!editable;
    properties.innerHTML='<label class="form-group">Name<input name="themeName" required></label><div class="pvt-values"></div>';
    const input=properties.querySelector('input')!,values=properties.querySelector<HTMLElement>('.pvt-values')!;
    input.maxLength=!creating&&slotIndex(area,sourceId)>=0?32:48;
    let copyName=sourceId==='native'?'My '+labels[area].toLowerCase():'My '+sourceName;
    const stem=copyName;
    for(let n=2;Object.values(options).includes(copyName);n++)copyName=stem+' '+n;
    input.value=creating?copyName:sourceName;
    properties.oninput=()=>{dirty=true;};
    properties.onchange=()=>{dirty=true;};
    const baseKey=area==='windowTheme'?normalizeBase(sourceId):null;
    const base=baseKey?BASE_SURFACES[baseKey]:undefined;
    const mode=profile?.mode??(sourceId.includes('light')?'light':'dark');
    const isCanvas=area==='canvasTheme';
    const classic=isCanvas && sourceId==='pneuma-classic';
    const effects=canvasEffects(profile,classic,creating && sourceId==='native');
    const colors=classic?{background:'#000000',field:'#191919',text:'#ffffff',border:'#000000',accent:effects.glow!}:profile?.colors??(base?{background:base.window,field:base.input,text:base.text,border:base.border,accent:base.accent}:defaultColors(mode));
    const fieldLabels=area==='canvasTheme'?{...colorLabels,text:'Icons and text',field:'Fields and hover fill'}:colorLabels;
    const fields=Object.entries(fieldLabels).map(([key,label])=>'<label class="form-group">'+label+'<input type="color" name="'+key+'" value="'+colors[key as keyof Colors]+'"></label>').join('');
    const appearance=isCanvas?`<label class="pvt-opacity">Idle background transparency <output data-idle-percent>${100-effects.opacity}%</output><input type="range" name="idleTransparency" min="0" max="100" value="${100-effects.opacity}"></label>
      <label class="pvt-opacity">Hover background transparency <output data-hover-percent>${100-effects.hoverOpacity}%</output><input type="range" name="hoverTransparency" min="0" max="100" value="${100-effects.hoverOpacity}"></label>
      <div class="pvt-glow"><label><input type="checkbox" name="useGlow" ${effects.glow?'checked':''}> Hover glow</label><input type="color" name="glow" aria-label="Hover glow color" value="${effects.glow??colors.accent}"></div>
      <div class="pvt-canvas-preview" aria-label="Canvas button preview"><button type="button" class="ui-control"><i class="fas fa-crosshairs" aria-hidden="true"></i> Preview</button></div>`:'';

    if(area==='paletteTheme'){
      const slots=normalizePersonalPresets(game.user?.getFlag(MODULE,'themePresets'));
      const palette=profile?.palette??slots[slotIndex(area,sourceId)]?.theme??
        (sourceId.startsWith('builtin-')?PNEUMA_PRESETS[Number(sourceId.slice(8))]?.theme:
         sourceId==='saved'?game.settings!.get(MODULE,'customTheme'):DEFAULT_THEME);
      const editor=await createPalette(values,palette??DEFAULT_THEME);
      if(!values.isConnected){editor.close();return;}
      panel=editor;
    }else{
      values.innerHTML='<label class="form-group">Base style<select name="brightness"><option value="dark">Dark</option><option value="light">Light</option></select></label><div class="pvt-color-grid">'+fields+'</div>'+appearance;
      values.querySelector('select')!.value=mode;
      if(isCanvas)previewCanvas(values);
    }
    if(!creating){
      const selected=game.settings!.get(MODULE,area)===sourceId;
      const use=action(footer,selected?'Selected':'Select theme',async()=>{await selectCurrent();use.textContent='Selected';use.disabled=true;});use.disabled=selected;
    }
    if(!editable){action(footer,'Customize a copy',()=>navigate(area,sourceId,true));return;}
    if(!creating)action(footer,'Delete',async()=>{
      const text=document.createElement('p');text.textContent='Delete "'+sourceName+'"?';
      if(!await foundry.applications.api.DialogV2.confirm({window:{title:'Delete theme'},content:text.outerHTML,rejectClose:false}))return;
      if(game.settings!.get(MODULE,area)===sourceId)await game.settings!.set(MODULE,area,'native');
      await changeProfile(area,sourceId,()=>null);
      const selected=settings.get(area)!.select.value;stage(selected===sourceId?'native':selected);
      sourceId=settings.get(area)!.select.value;dirty=false;apply();await draw();
    });
    action(footer,'Cancel',async()=>{creating=false;dirty=false;await draw();});
    saveDraft=async()=>{
      if(!input.value.trim()){input.setCustomValidity('Enter a theme name.');input.reportValidity();input.setCustomValidity('');return false;}
      for(const field of Array.from(properties.querySelectorAll('input')))if(!field.reportValidity())return false;
      const id=creating?'personal-'+foundry.utils.randomID():sourceId;
      const palette=panel?.value();
      const updated={...colors};
      if(!palette)for(const key of Object.keys(updated) as (keyof Colors)[])updated[key]=values.querySelector<HTMLInputElement>('[name="'+key+'"]')!.value;
      const brightness=values.querySelector<HTMLSelectElement>('[name="brightness"]')?.value==='light'?'light':'dark';
      await changeProfile(area,id,old=>{
        if(!creating&&!old)throw Error('This theme has been removed.');
        return {id,area,name:input.value.trim(),mode:brightness,colors:updated,palette,classicButtons:profile?.classicButtons,effects:isCanvas?readCanvasEditor(values).effects:undefined};
      });
      stage(creating?id:settings.get(area)!.select.value);sourceId=id;creating=false;dirty=false;apply();await draw();return true;
    };
    const save=action(footer,'Save theme',saveDraft);
    input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();save.click();}};
    if(creating){input.focus();input.select();}
  }
  manager.addEventListener('render',()=>{void draw();});
  manager.addEventListener('close',()=>{panel?.close();});
  void manager.render({force:true});
}
