import "fvtt-types/configuration";
declare module "fvtt-types/configuration" {
 namespace Hooks {
  interface HookConfig {
   pvtRenderDockButtons:(host:HTMLElement)=>void;
   pvtBottomDockChanged:()=>void;
   getSceneControlButtons:(controls:Record<string,foundry.applications.ui.SceneControls.Control>)=>void;
   pneumaVisualToolsPreviewChanged:()=>void;
   pneumaWeaponLightingChanged:()=>void;
   pneumaVisualToolsScreenEffectsChanged:()=>void;
   pneumaCombatToolsFlashbangChanged:()=>void;
   pneumaVisualToolsExposureChanged:(uuid?:string)=>void;
   pneumaVisualToolsElectricalChanged:(uuid?:string)=>void;
   pneumaCombatToolsNeuralIntrusionChanged:(uuid?:string)=>void;
   pneumaVisualToolsPatternsChanged:(uuid?:string)=>void;
   pneumaCombatToolsExposure:(uuid:string,kind:string)=>void;
  }
 }
}
