import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {test} from 'node:test';
import ts from 'typescript';
const config={"file":"src/settings-layout.ts","fn":"groupVisualSettings","keys":["chatCards","chatSkin","chatDiceMenu","weaponAnimations","weaponEffectMenu"],"extra":null};
const root=new URL('../',import.meta.url);
const nativePath=process.env.PNEUMA_FOUNDRY_V13_CATEGORY_BROWSER_SOURCE;
test('grouped settings retain native v13 search categories, hints and reset',{skip:!nativePath},async()=>{
 const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const source=await readFile(nativePath,'utf8');
  const start=source.indexOf('  _onSearchFilter(',source.indexOf('class CategoryBrowser extends'));
  assert.ok(start>0);const method=source.slice(start,source.indexOf('\n  }',start)+4);
  const moduleId=JSON.parse(await readFile(new URL('package.json',root),'utf8')).name;
  const load=async file=>ts.transpileModule(process.env.PNEUMA_SEARCH_BASELINE?execFileSync('git',['show','HEAD:'+file],{cwd:root,encoding:'utf8'}):await readFile(new URL(file,root),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replace(/^import .*;\s*/gm,'').replace(/export /g,'');
  const layout=await load(config.file),extra=config.extra?await load(config.extra):'';
  for(const reverse of config.extra?[false,true]:[false]){
   const page=await browser.newPage();
   await page.setContent('<button data-tab="'+moduleId+'"><span data-count></span></button><button data-tab="other"><span data-count></span></button><div class="category" data-category="'+moduleId+'">'+config.keys.map((key,i)=>'<div class="form-group"><label>SearchLabel'+i+'</label><div class="form-fields">'+(key.endsWith('Menu')||key==='configureEvasion'?'<button data-key="'+moduleId+'.'+key+'">Configure</button>':key==='combatBarDock'||key==='combatBarOrientation'?'<select name="'+moduleId+'.'+key+'"><option value="bottom-docked">Dock</option><option value="horizontal">Horizontal</option></select>':'<input type="checkbox" name="'+moduleId+'.'+key+'" checked>')+'</div><p class="hint">SearchHint'+i+'</p></div>').join('')+'</div><div class="category" data-category="other"><div class="form-group"><label>Unrelated</label></div></div>');
   await page.addStyleTag({content:'.hidden {display:none !important;}'});
   await page.addStyleTag({content:await readFile(new URL('src/pneuma-visualtools.css',root),'utf8')});
   await page.addScriptTag({content:'const MODULE_ID='+JSON.stringify(moduleId)+';window.game={user:{isGM:true}};window.SearchFilter={cleanQuery:s=>s.toLowerCase()};'+layout+'\n'+extra+'\nwindow.group=()=>{'+(config.extra&&reverse?'groupRevealSettings(document.body);':'')+config.fn+'(document.body);'+(config.extra&&!reverse?'groupRevealSettings(document.body);':'')+'};window.nativeFilter=(new (class {'+method+'})())._onSearchFilter.bind({element:document.body});'});
   await page.evaluate(()=>{window.original=document.querySelector('input');window.draft=original?.checked;group();group();});
   for(let i=0;i<config.keys.length;i++)for(const text of ['searchlabel'+i,'searchhint'+i]){
    const visible=await page.evaluate(({text,moduleId})=>{nativeFilter(null,text,new RegExp(text,'i'),document.body);return !document.querySelector('button[data-tab="'+moduleId+'"]').classList.contains('no-matches');},{text,moduleId});
    assert.equal(visible,true,text);
    if(!process.env.PNEUMA_SEARCH_BASELINE){
     const groups=await page.locator('fieldset[data-pvt-settings-master]').evaluateAll(elements=>elements.map(el=>{
       let matched=false;
       for(let row=el.nextElementSibling;row?.matches('.form-group');row=row.nextElementSibling)if(!row.hidden)matched=true;
       return {display:getComputedStyle(el).display,matched};
     }));
     assert.equal(groups.length,2);
     for(const group of groups)assert.equal(group.display!=='none',group.matched,'Only groups containing a match stay visible: '+text);
    }
   }
   await page.evaluate(()=>nativeFilter(null,'no-such-setting',/no-such-setting/,document.body));
   assert.equal(await page.locator('button[data-tab]:not(.no-matches)').count(),0);
   await page.evaluate(()=>nativeFilter(null,'',/(?:)/,document.body));
   assert.equal(await page.locator('button.no-matches,.form-group[hidden]').count(),0);
   assert.equal(await page.locator('fieldset[data-pvt-settings-master]').evaluateAll(elements=>elements.every(el=>getComputedStyle(el).display!=='none')),true,'Clearing search restores group headings');
   assert.equal(await page.evaluate(()=>original.isConnected&&original.checked===draft),true);
   await page.close();
  }
 } finally {await browser.close();}
});
