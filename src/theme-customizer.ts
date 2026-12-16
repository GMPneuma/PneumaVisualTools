import type {NativeSettingScope} from "./user-scope.js";
import {registerThemePickers,resolveThemePickers,surfaceColors} from './theme-pickers.js';
import {baseMode, baseVariables, adaptPalette, baseContrastWarnings} from './base-skins.js';
import {COLOR_ROLES, DEFAULT_THEME, normalizeTheme, generatePalette, paletteVariables, type CustomTheme, type ThemeMode} from './theme-palette.js';
import {type ThemePreset} from './theme-presets.js';
declare global {interface SettingConfig {'pneuma-visualtools.customTheme': CustomTheme; 'pneuma-visualtools.visualSkinningEnabled': boolean}}
declare global {interface FlagConfig {User:{'pneuma-visualtools':{themePresets:(ThemePreset|null)[]}}}}
const MODULE = 'pneuma-visualtools';
// CPR defines its native palettes on the document. Read their variables once
// so each framed window can use a palette independently of that document.
function readSystemPalettes() {
  const palettes: Record<ThemeMode,Record<string,string>> = {light:{},dark:{}};
  const visited=new Set<CSSStyleSheet>();
  function visit(sheet:CSSStyleSheet):void {
    if(visited.has(sheet))return;
    visited.add(sheet);
    try {collect(sheet.cssRules,!!sheet.href?.includes('/systems/cyberpunk-red-core/'));}
    catch(error) {if(!(error instanceof DOMException && error.name==='SecurityError'))throw error;}
  }
  function collect(rules:CSSRuleList,system:boolean):void {
    for(const rule of Array.from(rules)) {
      if(rule instanceof CSSImportRule){if(rule.styleSheet)visit(rule.styleSheet);continue;}
      if(rule instanceof CSSGroupingRule){collect(rule.cssRules,system);continue;}
      if(!system || !(rule instanceof CSSStyleRule))continue;
      const mode=rule.selectorText===':root'?'light'
        : ['html[data-cpr-theme="dark"]','html[data-cpr-theme="darkmode"]'].includes(rule.selectorText)?'dark':null;
      if(mode)for(const name of Array.from(rule.style))
        if(name.startsWith('--cpr-'))palettes[mode][name]=rule.style.getPropertyValue(name);
    }
  }
  for(const sheet of Array.from(document.styleSheets))visit(sheet);
  return palettes;
}
let systemPalettes:ReturnType<typeof readSystemPalettes>|undefined;
function nativePalette(mode:ThemeMode):Record<string,string> {
  systemPalettes ??= readSystemPalettes();
  return mode==='light'?systemPalettes.light:{...systemPalettes.light,...systemPalettes.dark};
}
// Resolve RED's CSS aliases in the requested brightness without writing any
// RED variables on the document or its chat cards.
const nativeSurfaces=new Map<ThemeMode,Record<string,string>>();
function nativeSurfaceColors(mode:ThemeMode):Record<string,string> {
  const cached=nativeSurfaces.get(mode);
  if(cached)return cached;
  const sample=document.createElement('span');
  sample.hidden=true;
  for(const [key,value] of Object.entries(nativePalette(mode)))sample.style.setProperty(key,value);
  document.documentElement.append(sample);
  try {
    const style=getComputedStyle(sample);
    const roles={bg:'background-window',field:'background-foundry-input',ink:'text-normal',muted:'text-hint',
      border:'background-chat-border',hover:'background-foundry-hover',active:'background-header','active-ink':'text-header',
      'hover-ink':'text-header','accent-border':'background-border','entry-hover':'background-row-odd',
      'key-empty':'background-box','key-full':'background-row-even','toggle':'background-toggle-unchecked','toggle-active':'background-toggle-checked'};
    const colors:Record<string,string>={};
    for(const [role,variable] of Object.entries(roles)){
      const value=style.getPropertyValue('--cpr-'+variable).trim();
      if(value)colors[role]=value;
    }
    nativeSurfaces.set(mode,colors);
    return colors;
  } finally {sample.remove();}
}
let activeMode: ThemeMode | undefined;
let liveDraft:{owner:ThemeCustomizer;theme:CustomTheme;mode:ThemeMode}|undefined;
export function effectiveThemeMode(theme: CustomTheme): ThemeMode {
  if (theme.mode !== 'automatic') return theme.mode;
  if (theme.base) return baseMode(theme.base);
  const nativeMode=document.documentElement.dataset.cprTheme;
  if(nativeMode) return nativeMode.startsWith('dark')?'dark':'light';
  return document.body.classList.contains('theme-dark') ? 'dark' : 'light';
}
export function applyCustomTheme(): void {
  const theme=normalizeTheme(game.settings!.get(MODULE,'customTheme'));
  const profiles=resolveThemePickers(theme);
  if(liveDraft) Object.assign(theme,liveDraft.theme);
  if(!liveDraft && !game.settings!.get(MODULE,'visualSkinningEnabled')) {theme.base=null;theme.enabled=false;theme.canvas='native';theme.sidebar='native';}
  const root=document.documentElement;
  for(const [attribute,mode] of [['data-pvt-canvas',theme.canvas],['data-pvt-sidebar',theme.sidebar]] as const) {
    if(mode==='native') root.removeAttribute(attribute);
    else root.setAttribute(attribute,mode);
  }
  root.toggleAttribute('data-pvt-canvas-effects',theme.canvas!=='native' && !!profiles.canvas?.effects);
  if(theme.canvas==='pneuma-classic'){
    const accent=game.settings!.get(MODULE,'classicCanvasAccent');
    root.style.setProperty('--pvt-classic-accent',/^#[0-9a-f]{6}$/i.test(accent)?accent:'#ff6400');
  } else root.style.removeProperty('--pvt-classic-accent');
  if(theme.base) root.dataset.pvtBase=theme.base;
  else delete root.dataset.pvtBase;
  root.classList.toggle('pvt-custom-theme',theme.enabled);
  root.classList.toggle('pvt-full-custom',theme.enabled && theme.method==='manual');
  root.classList.toggle('pvt-tinted-rows',theme.enabled && theme.tintRows);
  root.classList.toggle('pvt-colored-buttons',theme.enabled && theme.colorizeButtons);
  const writeStyle=(id:string,css:string):void=>{
    let style=document.getElementById(id);
    if(!css){style?.remove();return;}
    if(!style){style=document.createElement('style');style.id=id;document.head.append(style);}
    style.textContent=css;
    // Reinsert in base-then-color order even when a base style was recreated.
    document.head.append(style);
  };
  const declarations=(vars:Record<string,string>)=>Object.entries(vars).map(([key,value])=>key+':'+value+';').join('');
  if(!document.getElementById('pvt-minimal-palettes')) {
    const rules=(['light','dark'] as const).map(mode=>
      '.pneuma-theme-technical[data-pvt-minimal-mode="'+mode+'"]{'+declarations(nativePalette(mode))
        +'--pvt-color-scheme:'+mode+';}');
    writeStyle('pvt-minimal-palettes',rules.join('\n'));
  }
  const windows=':is(.window-app,.application:where(:has(> .window-header))):where(:not(#pvt-soundboard))';
  const scope=windows+':is(.cpr,:has(> .window-content .blackice-sheet))';
  const base=theme.base;
  let baseCSS='';
  if(base) {
    const native=nativePalette(baseMode(base));
    baseCSS=declarations({...native,...baseVariables(base,profiles.windowProfile?.colors)});
  }
  writeStyle('pvt-base-palette',baseCSS?'html[data-pvt-base] '+windows+' {'+baseCSS+'}':'');
  for(const area of ['canvas','sidebar'] as const) {
    const property=(key:string)=>'--pvt-'+area+'-'+key;
    const mode=theme[area];
    const colors=(mode==='light'||mode==='dark') ? (profiles[area]?surfaceColors(profiles[area]):nativeSurfaceColors(mode)) : {};
    for(const key of ['bg','field','ink','muted','border','hover','active','active-ink','glow','hover-ink','accent-border','entry-hover','key-empty','key-full','toggle','toggle-active']) {
      if(colors[key])root.style.setProperty(property(key),colors[key]);
      else root.style.removeProperty(property(key));
    }
  }
  activeMode=effectiveThemeMode(theme);
  const effectiveBase=base??(activeMode==='dark'?'default-dark':'default-light');
  const palette=theme.method==='manual'?theme[activeMode]:adaptPalette(generatePalette(theme.seed,activeMode),effectiveBase);
  writeStyle('pvt-custom-palette',theme.enabled?'html.pvt-custom-theme '+scope+' {'+declarations(paletteVariables(palette,activeMode,theme.tintRows,theme.colorizeGlows,theme.method==='manual'))+'}':'');

}
class ThemeCustomizer {
  private draft:CustomTheme;
  private editing:ThemeMode;
  private version=0;
  constructor(private readonly root:HTMLElement,initial:CustomTheme) {
    this.draft=normalizeTheme(game.settings!.get(MODULE,'customTheme'));
    resolveThemePickers(this.draft);
    if(initial){const {base,canvas,sidebar}=this.draft;this.draft={...normalizeTheme(initial),base,canvas,sidebar};}
    this.draft.enabled=true;
    this.editing=effectiveThemeMode(this.draft);
  }
  private context() {
    return {tintRows:this.draft.tintRows,colorizeButtons:this.draft.colorizeButtons,colorizeGlows:this.draft.colorizeGlows,
      modes:[{id:'automatic',label:'Match window'},{id:'light',label:'Light'},{id:'dark',label:'Dark'}].map(m=>({...m,selected:m.id===this.draft.mode})),
      mainAccent:this.draft.seed,manual:this.draft.method==='manual',
      customPalettes:(['light','dark'] as const).map(mode=>({label:mode==='light'?'Light bases':'Dark bases',colors:COLOR_ROLES.map(role=>({...role,name:`custom-${mode}-${role.key}`,value:this.draft[mode][role.key]}))})),
      legacyActive:game.modules?.get('pneuma-green-theme')?.active,
    };
  }
  private readDraft(root: HTMLElement): void {
    this.readCustom(root);
    const mode=root.querySelector<HTMLSelectElement>('[name="mode"]')?.value;
    this.draft.mode=mode==='dark'||mode==='light'?mode:'automatic';
    this.draft.colorizeButtons=root.querySelector<HTMLInputElement>('[name="colorizeButtons"]')?.checked===true;
    this.draft.colorizeGlows=root.querySelector<HTMLInputElement>('[name="colorizeGlows"]')?.checked===true;
    this.draft.tintRows=root.querySelector<HTMLInputElement>('[name="tintRows"]')?.checked === true;
    const primary=root.querySelector<HTMLInputElement>('[name="main"]')?.value;
    if(primary && /^#[0-9a-f]{6}$/i.test(primary)) {
      this.draft.seed=primary.toLowerCase();
    }
  }
  private readCustom(root:HTMLElement):void {
    for(const mode of ['light','dark'] as const) for(const {key} of COLOR_ROLES) {
      const value=root.querySelector<HTMLInputElement>(`[name="custom-${mode}-${key}"]`)?.value;
      if(value && /^#[0-9a-f]{6}$/i.test(value))this.draft[mode][key]=value.toLowerCase();
    }
  }
  private preview(root: HTMLElement): void {
    liveDraft={owner:this,theme:structuredClone(this.draft),mode:this.editing};applyCustomTheme();
    const base=this.draft.base??(this.editing==='dark'?'default-dark':'default-light');
    if(!this.draft.enabled){root.querySelector<HTMLElement>('[data-status]')!.textContent='';return;}
    const palette=this.draft.method==='manual'?this.draft[this.editing]:adaptPalette(generatePalette(this.draft.seed,this.editing),base);
    const warnings=baseContrastWarnings(palette,base,this.draft.tintRows);
    const status=root.querySelector<HTMLElement>('[data-status]')!;
    status.textContent=warnings.length ? `Low contrast: ${warnings.join('; ')}. Adjust these colors if text or controls are hard to read.` : '';
  }
  async render() {
    const version=++this.version;
    const html=await foundry.applications.handlebars.renderTemplate('modules/'+MODULE+'/theme-customizer.hbs',this.context());
    if(version!==this.version || !this.root.isConnected)return;
    const root=this.root;
    root.innerHTML=html;
    root.querySelectorAll('[name="mode"]').forEach(input=>input.addEventListener('change',()=>{
      this.readDraft(root);this.editing=effectiveThemeMode(this.draft);this.preview(root);
    }));
    root.querySelector<HTMLSelectElement>('[name="method"]')?.addEventListener('change',()=>{
      this.readDraft(root);
      this.draft.method=root.querySelector<HTMLSelectElement>('[name="method"]')!.value==='manual'?'manual':'simple';
      this.render();
    });
    root.querySelectorAll('[name="tintRows"],[name="colorizeButtons"],[name="colorizeGlows"]').forEach(input=>input.addEventListener('change',()=>{this.readDraft(root);this.preview(root);}));
    root.querySelectorAll<HTMLInputElement>('[data-picker]').forEach(picker=>picker.addEventListener('input',()=>{
      root.querySelector<HTMLInputElement>(`[name="${picker.dataset.picker}"]`)!.value=picker.value;
      this.readDraft(root);
      this.preview(root);
    }));
    root.querySelectorAll<HTMLInputElement>('[data-hex]').forEach(input=>input.addEventListener('input',()=>{
      if (/^#[0-9a-f]{6}$/i.test(input.value)) {
        root.querySelector<HTMLInputElement>(`[data-picker="${input.name}"]`)!.value=input.value;
        this.readDraft(root);
        this.preview(root);
      }
    }));
  }
  value():CustomTheme {this.readDraft(this.root);return structuredClone(this.draft);}
  close() {
    ++this.version;
    if(liveDraft?.owner===this){liveDraft=undefined;applyCustomTheme();}
  }
}
export function registerThemeCustomizer(): void {
  const link=document.createElement('link');link.rel='stylesheet';link.href=foundry.utils.getRoute(`modules/${MODULE}/theme-customizer.css`);document.head.append(link);
  game.settings!.register(MODULE,'customTheme',{name:'Custom color theme',scope:"user" as NativeSettingScope,config:false,type:Object,default:structuredClone(DEFAULT_THEME),onChange:async(theme:CustomTheme)=>{
    const saved=normalizeTheme(theme);
    await game.settings!.set(MODULE,'visualSkinningEnabled',Boolean(saved.base||saved.enabled||saved.canvas!=='native'||saved.sidebar!=='native'));
    applyCustomTheme();
  }});
  game.settings!.register(MODULE,'visualSkinningEnabled',{name:'Enable visual skinning',hint:'Apply the four themes selected below. Turning this off preserves your choices.',scope:"user" as NativeSettingScope,config:true,type:Boolean,default:false,onChange:()=>{liveDraft=undefined;applyCustomTheme();}});
  registerThemePickers(applyCustomTheme,async(root,initial)=>{
    const editor=new ThemeCustomizer(root,initial);
    await editor.render();
    return editor;
  });
  Hooks.once('ready',()=>{
    applyCustomTheme();
    const observer=new MutationObserver(()=>{
      if(liveDraft || !game.settings!.get(MODULE,'visualSkinningEnabled')) return;
      const theme=normalizeTheme(game.settings!.get(MODULE,'customTheme'));
      resolveThemePickers(theme);
      if ((theme.enabled || theme.base) && effectiveThemeMode(theme)!==activeMode) applyCustomTheme();
    });
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-cpr-theme']});
    observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  });
}

