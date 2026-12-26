import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const {chromium} = await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
  const page = await browser.newPage({viewport:{width:900,height:700}});
  await page.setContent('<canvas id="board"></canvas><aside id="pvt-bottom-dock" style="position:fixed;bottom:0;height:55px;width:100%"></aside>');
  await page.addStyleTag({content: await readFile('dist/pneuma-visualtools.css','utf8')});
  await page.evaluate(() => {
    window.values = new Map();
    window.settings = new Map();
    window.hooks = new Map();
    window.Hooks = {on:(name,fn)=>hooks.set(name,fn)};
    window.CONST = {DEFAULT_TOKEN:'icons/svg/mystery-man.svg'};
    window.foundry = {applications:{api:{ApplicationV2:class {_attachPartListeners() {}},HandlebarsApplicationMixin: base=>base}}};
    window.game = {
      user:{isGM:false},
      keybindings:{register:(_id,_name,config)=>window.keybind=config},
      settings:{
        register:(_id,key,config)=>{settings.set(key,config);values.set(key,config.default);},
        registerMenu:(_id,_key,config)=>{window.menu=config;},
        get:(_id,key)=>values.get(key),
        async set(_id,key,value){values.set(key,value);settings.get(key).onChange?.(value);},
      },
    };
    const art = (color,width,height) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`;
    window.actorArt = art('#f04',50,100);
    window.tokenArt = art('#048',200,100);
    window.token = {isVisible:true,actor:{img:actorArt},document:{hidden:false,texture:{src:tokenArt}}};
    window.canvas = {ready:true,tokens:{active:true,hover:null},app:{view:document.querySelector('#board')}};
    window.enter = () => {canvas.tokens.hover=token;hooks.get('hoverToken')(token,true);};
    window.leave = () => {canvas.tokens.hover=null;hooks.get('hoverToken')(token,false);};
    window.mode = value => game.settings.set('pneuma-visualtools','tokenArtHoverMode',value);
    window.tap = () => {keybind.onDown();keybind.onUp();};
  });
  const source = (await readFile('dist/scene-token-art.js','utf8')).replace('export function','function') + '\n' + (await readFile('dist/settings-save.js','utf8')).replace('export function','function')
    + '\n' + (await readFile('dist/token-art-hover.js','utf8')).replace(/^import .*;\s*/gm,'').replace('export function','function');
  await page.addScriptTag({content:source+'\nregisterTokenArtHover();'});
  assert.deepEqual(await page.evaluate(()=>keybind.editable),[{key:'KeyV'}]);
  assert.deepEqual(await page.evaluate(()=>Object.keys(settings.get('tokenArtHoverMode').choices)),['hover','hold','toggle']);
  assert.equal(await page.evaluate(()=>menu.label),'Settings');

  const panel = page.locator('#pvt-token-art-hover');
  const art = panel.locator('img');
  const showing = async expected => {
    await panel.waitFor({state:'visible'});
    assert.equal(await art.getAttribute('src'),await page.evaluate(key=>window[key],expected));
    assert.equal(await art.evaluate(img=>getComputedStyle(img).objectFit),'contain');
  };
  assert.equal(await page.evaluate(()=>values.get('tokenArtHoverMode')),'hover');
  await page.evaluate(()=>enter());
  await showing('actorArt');
  await page.evaluate(()=>{
    leave();
    window.dynamicArt=actorArt.replace('f04','0f4');
    game.modules=new Map([['pneuma-scenetools',{active:true,api:{tokenArt:{
      showDynamic(img,doc,full) {
        if (!full || doc!==token.document) throw Error('Wrong hover document');
        img.src=dynamicArt;
        return true;
      }
    }}}]]);
    enter();
  });
  await showing('dynamicArt');
  await page.evaluate(()=>{leave();game.modules.clear();enter();});
  await showing('actorArt');
  await page.evaluate(()=>mode('hold'));
  await panel.waitFor({state:'hidden'});
  await page.evaluate(()=>keybind.onDown());
  await showing('actorArt');
  assert.deepEqual(await panel.boundingBox(),{x:12,y:313,width:165,height:320});
  await page.evaluate(()=>keybind.onUp());
  await panel.waitFor({state:'hidden'});

  await page.evaluate(async()=>{await mode('hover');token.actor.img='data:image/png,broken';});
  await showing('tokenArt');
  assert.deepEqual(await panel.boundingBox(),{x:12,y:508,width:240,height:125});
  await page.evaluate(()=>leave());
  await panel.waitFor({state:'hidden'});
  await page.evaluate(async()=>{await mode('toggle');token.actor.img=CONST.DEFAULT_TOKEN;enter();});
  assert.equal(await panel.isVisible(),false);
  await page.evaluate(()=>tap());
  await showing('tokenArt');
  await page.evaluate(()=>leave());
  await panel.waitFor({state:'hidden'});
  await page.evaluate(()=>enter());
  await showing('tokenArt');
  await page.evaluate(()=>{token.document.hidden=true;hooks.get('refreshToken')(token);});
  await panel.waitFor({state:'hidden'});
  await page.evaluate(()=>{token.document.hidden=false;enter();});
  await showing('tokenArt');
  await page.evaluate(()=>tap());
  await panel.waitFor({state:'hidden'});
  await page.evaluate(()=>leave());

  const configure = page.getByRole('button',{name:'Configure',exact:true});
  const sizes = panel.getByRole('group',{name:'Frame size'});
  const chooseSize = async (name,width,height) => {
    await sizes.getByRole('button',{name,exact:true}).click();
    assert.deepEqual(await sizes.getByRole('button',{pressed:true}).allTextContents(),[name]);
    const bounds = await panel.boundingBox();
    assert.deepEqual([bounds.width,bounds.height],[width,height]);
    assert.equal(await sizes.evaluate(group=>[...group.children].every(button=>button.scrollWidth<=button.clientWidth)),true);
  };
  const grip = panel.getByRole('button',{name:/Move frame with/});
  for (const mode of ['hover','hold','toggle']) {
    await page.evaluate(async value=>{await window.mode(value);tap();tap();},mode);
    await grip.waitFor();
    await grip.press('Escape');
    await panel.waitFor({state:'hidden'});
  }
  // A toggle-mode double-tap opens placement without enabling hover previews.
  await page.evaluate(()=>enter());
  await page.waitForTimeout(550);
  assert.equal(await panel.isVisible(),false);
  await page.evaluate(async()=>{
    await game.settings.set('pneuma-visualtools','tokenArtHoverEnabled',false);
    tap();tap();
  });
  assert.equal(await panel.isVisible(),false);
  await page.evaluate(()=>game.settings.set('pneuma-visualtools','tokenArtHoverEnabled',true));
  await page.evaluate(()=>{leave();tap();tap();});
  assert.deepEqual(await sizes.getByRole('button',{pressed:true}).allTextContents(),['Medium']);
  await chooseSize('Large',360,480);
  await chooseSize('Small',180,240);
  await chooseSize('Medium',240,320);
  const box = await grip.boundingBox();
  await page.mouse.move(box.x + 18,box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 180,box.y - 100);
  await page.mouse.up();
  await panel.getByRole('button',{name:'Save',exact:true}).click();
  await panel.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>values.get('tokenArtHoverPosition')),{x:174,y:203,size:'Medium'});
  await page.evaluate(async()=>{await mode('hover');enter();});
  await showing('tokenArt');
  assert.deepEqual(await panel.boundingBox(),{x:174,y:203,width:240,height:125});
  await page.setViewportSize({width:220,height:340});
  await page.waitForFunction(()=>document.querySelector('#pvt-token-art-hover').getBoundingClientRect().x===12);
  assert.deepEqual(await panel.boundingBox(),{x:12,y:203,width:196,height:103});
  await page.setViewportSize({width:900,height:700});
  await page.evaluate(async template=>{
    const app = new menu.type();
    const context = await app._prepareContext();
    const options = Object.entries(context.choices).map(([value,label])=>`<option value="${value}" ${value===context.mode?'selected':''}>${label}</option>`).join('');
    const form = document.createElement('form');
    form.innerHTML = template.replace('{{selectOptions choices selected=mode}}',options);
    document.body.append(form);
    app._attachPartListeners('content',form,{});
    form.querySelector('[type="submit"]').addEventListener('click',event=>event.preventDefault());
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      await menu.type.DEFAULT_OPTIONS.form.handler(event,form,{object:Object.fromEntries(new FormData(form))});
    });
  },await readFile('dist/token-art-hover-settings.hbs','utf8'));
  assert.equal(await page.getByLabel('Hover Mode').inputValue(),'hover');
  await page.evaluate(()=>values.set('tokenArtHoverPosition',{x:174,y:203}));
  await configure.click();
  assert.deepEqual(await sizes.getByRole('button',{pressed:true}).allTextContents(),['Medium']);
  await chooseSize('Large',360,480);
  await grip.press('ArrowRight');
  assert.equal((await panel.boundingBox()).x,184);
  await grip.press('Escape');
  assert.deepEqual(await page.evaluate(()=>values.get('tokenArtHoverPosition')),{x:174,y:203});
  await panel.waitFor({state:'hidden'});
  await configure.click();
  await chooseSize('Small',180,240);
  await grip.press('ArrowRight');
  await panel.getByRole('button',{name:'Save',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>values.get('tokenArtHoverPosition')),{x:184,y:203,size:'Small'});
  await page.evaluate(()=>{leave();enter();});
  await showing('tokenArt');
  assert.deepEqual(await panel.boundingBox(),{x:184,y:203,width:180,height:95});
  await page.evaluate(()=>{leave();tap();tap();});
  assert.deepEqual(await sizes.getByRole('button',{pressed:true}).allTextContents(),['Small']);
  await chooseSize('Large',360,480);
  await panel.getByRole('button',{name:'Cancel'}).click();
  assert.deepEqual(await page.evaluate(()=>values.get('tokenArtHoverPosition')),{x:184,y:203,size:'Small'});
  await configure.click();
  await chooseSize('Large',360,480);
  await panel.getByRole('button',{name:'Save',exact:true}).click();
  await page.evaluate(()=>{token.actor.img=actorArt;enter();});
  await showing('actorArt');
  assert.deepEqual(await panel.boundingBox(),{x:184,y:203,width:245,height:480});
  await page.setViewportSize({width:220,height:340});
  await page.waitForFunction(()=>document.querySelector('#pvt-token-art-hover').getBoundingClientRect().y===12);
  assert.deepEqual(await panel.boundingBox(),{x:45,y:12,width:163,height:316});
  await page.setViewportSize({width:900,height:700});
  await page.getByLabel('Hover Mode').selectOption('hold');
  await page.locator('form').getByRole('button',{name:'Save',exact:true}).click();
  assert.equal(await page.evaluate(()=>values.get('tokenArtHoverMode')),'hold');
  await page.evaluate(()=>hooks.get('canvasTearDown')());
  console.log('Verified token art fallback, three hover modes, visibility, frame sizing, placement, save and cancel.');
} finally { await browser.close(); }
