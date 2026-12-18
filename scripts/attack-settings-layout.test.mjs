import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const css=process.env.PNEUMA_NATIVE_CSS;
test('attack forms use single-line labels, full-width hints and responsive flash profiles',{skip:!css},async()=>{
  const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');
  const {default:hbs}=await import(process.env.PNEUMA_HANDLEBARS_MODULE||'handlebars');
  hbs.registerHelper('checked',value=>value?'checked':'');
  globalThis.foundry={applications:{api:{ApplicationV2:class {},HandlebarsApplicationMixin:base=>base}}};
  const values={weaponIntensity:80,weaponSounds:true,weaponVolume:34,weaponLightVision:false,weaponLightSettings:{matchAmmo:false,profiles:{}}};
  globalThis.game={settings:{get:(_,key)=>values[key]}};
  globalThis.canvas={scene:{grid:{distance:2,units:'m'}}};
  const {WeaponEffectSettings}=await import('../dist/weapon-effect-settings.js');
  const {WeaponLightSettings}=await import('../dist/weapon-light-settings.js');
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const Form of [WeaponEffectSettings,WeaponLightSettings]){
      const {id,position,window}=Form.DEFAULT_OPTIONS;
      const template=await readFile('dist/'+Form.PARTS.content.template.split('/').pop(),'utf8');
      const content=hbs.compile(template)(await new Form()._prepareContext());
      const page=await browser.newPage();
      await page.setContent(`<body class="game theme-light"><form id="${id}" class="application"
        style="width:${position.width}px;height:${position.height==='auto'?'auto':position.height+'px'}">
        <header class="window-header">${window.title}</header>
        <section class="window-content standard-form">${content}</section></form></body>`);
      await page.addStyleTag({path:css});
      await page.addStyleTag({path:'dist/pneuma-visualtools.css'});
      await page.addStyleTag({content:'.application {font-family:Arial,sans-serif;opacity:1;visibility:visible}'});
      await page.evaluate(()=>{
        for(const picker of document.querySelectorAll('range-picker')){
          picker.innerHTML='<input type="range"><input type="number" value="'+picker.getAttribute('value')+'">';
        }
      });
      for(const width of Form===WeaponLightSettings?[position.width,460]:[position.width]){
        await page.locator('form').evaluate((el,width)=>el.style.width=width+'px',width);
        const layout=await page.evaluate(()=>{
          const grid=document.querySelector('.pvt-light-profiles');
          const wrapped=[];
          for(const el of document.querySelectorAll('label,legend,.hint')){
            const range=document.createRange();
            range.selectNodeContents(el);
            const lines=[...range.getClientRects()].filter(r=>r.width>0);
            if(lines.length>1 && lines.at(-1).top>=lines[0].bottom) wrapped.push(el.textContent.trim());
          }
          const misplaced=[...document.querySelectorAll('input[type=range]')].filter(input=>{
            const label=input.closest('.form-group,.pvt-flash-control').querySelector('label');
            return input.getBoundingClientRect().top<label.getBoundingClientRect().bottom-1 || input.offsetWidth<100;
          });
          return {wrapped,misplaced:misplaced.length,
            overflow:[...document.querySelectorAll('.window-content,.pvt-light-profiles,fieldset,.form-group')]
              .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className),
            columns:grid?new Set([...grid.children].map(el=>el.offsetLeft)).size:0,
            scroll:grid?grid.scrollHeight-grid.clientHeight:0};
        });
        assert.deepEqual(layout.wrapped,[],id+' labels and hints');
        assert.equal(layout.misplaced,0,id+' slider layout');
        assert.deepEqual(layout.overflow,[],id+' horizontal overflow');
        if(Form===WeaponLightSettings){
          assert.equal(layout.columns,width===position.width?2:1);
          if(width===position.width)assert.equal(layout.scroll,0,'All four profiles fit at the default size');
        }
      }
      await page.close();
    }
  }finally{await browser.close();}
});
