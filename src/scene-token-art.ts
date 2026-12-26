type ArtDocument = TokenDocument | Actor["prototypeToken"];
type SceneTools = {active?:boolean; api?:{tokenArt?:{
  showDynamic(img:HTMLImageElement, doc:ArtDocument, fullSize?:boolean):boolean;
}}};

export function showDynamic(img:HTMLImageElement, doc?:ArtDocument|null, fullSize=false):boolean {
  if (!doc) return false;
  const scene = game.modules?.get('pneuma-scenetools') as SceneTools | undefined;
  return !!(scene?.active && scene.api?.tokenArt?.showDynamic(img,doc,fullSize));
}
