import type {Point} from "./weapon-effect-player.js";

export type NetEffect = "zap"|"attack"|"scanner"|"pathfinder"|"backdoor"|"eye-dee"|"control"|"take-control"|"slide"|"cloak"|"virus"|"virus-progress"|"jack"|"brain"|"unsafe"|"capture"|"release"|"camera"|"discover";
export interface Spot extends Point {radius:number}
const tau=Math.PI*2,cyan="#57edff",mint="#53ffbc",red="#ff486c",violet="#cb94ff",white="#efffff";

export function paintNet(ctx:CanvasRenderingContext2D,kind:NetEffect,a:Spot,b:Spot,t:number,success:boolean) {
  const r=b.radius, fade=Math.min(1,t*12,(1-t)*4), spin=t*tau;
  const color=!success || kind==="release" || kind==="unsafe" || kind==="brain" ? red :
    kind==="virus" || kind==="virus-progress" || kind==="cloak" ? violet :
    kind==="control" || kind==="capture" || kind==="backdoor" ? mint : cyan;
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.lineCap="round";ctx.lineJoin="round";
  const stroke=(ink=color,width=2,alpha=1)=>{
    ctx.globalAlpha=fade*alpha;ctx.strokeStyle=ctx.shadowColor=ink;ctx.shadowBlur=6;ctx.lineWidth=width;ctx.stroke();
  };
  const line=(x:number,y:number,u:number,v:number,ink=color,w=2,alpha=1)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(ink,w,alpha);
  };
  const ring=(radius:number,ink=color,start=0,length=tau,alpha=1)=>{
    ctx.beginPath();ctx.arc(0,0,radius,start,start+length);stroke(ink,2,alpha);
  };
  const dot=(x:number,y:number,ink=color,size=4)=>{
    ctx.globalAlpha=fade;ctx.fillStyle=ctx.shadowColor=ink;ctx.shadowBlur=7;ctx.fillRect(x-size/2,y-size/2,size,size);
  };
  const brackets=(radius:number,ink=color)=>{
    for(const i of [-1,1])for(const j of [-1,1]){
      ctx.beginPath();ctx.moveTo(i*radius*.6,j*radius);ctx.lineTo(i*radius,j*radius);ctx.lineTo(i*radius,j*radius*.6);stroke(ink,2.5);
    }
  };
  const dx=a.x-b.x,dy=a.y-b.y;
  if(kind==="zap" || kind==="brain" || kind==="unsafe"){
    const tick=Math.floor(t*19);
    for(let k=0;k<(kind==="zap"?3:8);k++){
      const angle=k*tau/8+tick*.13, reach=r*(kind==="unsafe"?1+2*t:1.2);
      const x=kind==="zap"?dx:Math.cos(angle)*reach,y=kind==="zap"?dy:Math.sin(angle)*reach;
      ctx.beginPath();ctx.moveTo(x,y);
      for(let i=1;i<=16;i++){
        const p=i/16,jitter=Math.sin(p*Math.PI)*(kind==="zap"?17:7);
        ctx.lineTo(x*(1-p)+Math.sin(i*37+k*23+tick*11)*jitter,y*(1-p)+Math.cos(i*17+k+tick*3)*jitter);
      }
      stroke(k?color:white,k?1.4:3,k?.78:1);
    }
    ring(r*(.35+t),color,0,tau,1-t);
    if(kind==="unsafe")for(let i=0;i<13;i++){
      const y=(i-6)*r/6,x=Math.sin(tick+i)*r;
      line(x-r*.55,y,x+r*.55,y,i%3?red:white,3,.8);
    }
  } else if(kind==="scanner" || kind==="discover" || kind==="camera"){
    const reach=kind==="scanner"?Math.min(420,r*6):kind==="camera"?r*2:r*1.6;
    const radius=kind==="camera"?reach:reach*(1-(1-t)**2);
    ring(radius,color,0,tau,.75);
    if(kind==="discover")brackets(r*(1.8-t*.8));
    else{
      const angle=kind==="camera"?-2.5+t*2:-Math.PI/2+spin;
      for(let i=0;i<20;i++)line(0,0,radius*Math.cos(angle-i*.025),radius*Math.sin(angle-i*.025),cyan,3,(20-i)/40);
      dot(0,0,white,7);
    }
  } else if(kind==="pathfinder" || kind==="jack" || kind==="virus" || kind==="virus-progress"){
    const spread=kind==="pathfinder"?3.3:kind==="virus"?2.8:1.45;
    for(let i=0;i<8;i++){
      ctx.rotate(tau/8);
      const x=r*(.35+spread*(kind==="jack"?1-t:t)),y=(i%2?1:-1)*Math.min(r*.35,x*.4);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x*.42,0);ctx.lineTo(x*.42+Math.abs(y),y);ctx.lineTo(x,y);
      stroke(color,1.6,.7);dot(x,y,i%2?white:color,kind==="virus"?7:4);
      if(kind==="virus")dot(x*.8,y+Math.sin(i+spin)*10,violet,5);
    }
    ring(r*(kind==="jack"?1.5-t:t));
  } else if(kind==="eye-dee" || kind==="backdoor"){
    brackets(r*(1.4-.4*t));
    const y=(t*2-1)*r;
    if(kind==="eye-dee"){
      line(-r,y,r,y,white,2.5);
      for(let i=1;i<=8;i++)line(-r,y-i*2,r,y-i*2,color,2,.4-i*.045);
    } else {
      ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.fillStyle=color;
      for(let i=-2;i<=2;i++)ctx.fillText(t>.55&&success?"1":String((Math.floor(73*t)+i*i)%10),i*12,-r*.45);
      const gap=success?Math.max(0,t-.45)*r:0;
      for(const side of [-1,1])line(side*gap,0,side*gap,r*.7,color,4);
    }
  } else if(kind==="control" || kind==="take-control" || kind==="capture" || kind==="release"){
    if(kind==="control" || kind==="take-control"){
      line(dx,dy,0,0,color,1,.65);
      for(let i=0;i<8;i++){
        const p=(t*2+i/8)%1;
        dot(dx*(1-p),dy*(1-p),mint);
        if(kind==="take-control"&&t<.68)dot(dx*p+5,dy*p+5,red);
      }
    }
    const progress=kind==="release"?t:1-t;
    brackets(r*(.85+progress*.7));ring(r*.8,color,spin,tau*.72);
    if(kind==="release")line(-r,r,r,-r,red,3);
  } else if(kind==="slide"){
    for(let i=1;i<=3;i++){
      const x=dx+i*t*a.radius*.65;
      ctx.beginPath();ctx.arc(x,dy,a.radius*.87,0,tau);stroke(cyan,2,1-i*.2);
    }
    line(dx,dy,dx*t,dy*t,color,1.5,1-t);brackets(r*(1+t),red);
  } else if(kind==="cloak"){
    for(let i=0;i<18;i++){
      const y=(i-9)*r/9,x=Math.sin(spin+i*4)*r*.35;
      line(x-r*.75,y,x+r*.75,y,i%3?violet:cyan,2,.6*(1-t));
    }
    ring(r*(1.55-t),violet,spin,tau*.85);
  }
  if(!success && t>.42){
    const d=r*.55;
    line(-d,-d,d,d,red,4);line(-d,d,d,-d,red,4);brackets(r,red);
  }
  ctx.restore();
}

// Couple the glyph fronts to the CRT clock so reversing it pulls the trails back in.
function glyphStreams(screen:HTMLElement,film:Animation,duration:number,entering:boolean) {
  const layer=document.createElement("canvas");
  layer.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const width=layer.width=Math.min(innerWidth,2200);
  const height=layer.height=Math.round(innerHeight*width/innerWidth);
  const ctx=layer.getContext("2d");
  if(!ctx)return ()=>{};
  screen.insertBefore(layer,screen.lastChild);
  const glyphs="01ABCDEF789<>+/#%[]=|:アイウエカキクケコサシスセナネハホミリツ";
  const cell=Math.max(14,Math.round(width/100));
  ctx.font="bold "+(cell-2)+"px monospace";
  ctx.textBaseline="middle";
  const columns=Array.from({length:Math.ceil(width/(cell*1.25))},(_,i)=>({
    x:i*cell*1.25, speed:.8+Math.random()*.68, delay:Math.random()*.16,
    length:5+Math.floor(Math.random()*12), seed:Math.floor(Math.random()*1000),
    ink:Math.random()<.21?"#ff367c":"#00e7ff"
  }));
  let frame=0;
  function draw(){
    if(!ctx || !screen.isConnected)return;
    const t=Number(film.currentTime)/duration;
    const p=entering?t:1-t;
    ctx.clearRect(0,0,width,height);
    const tick=Math.floor(p*22);
    const fade=Math.max(0,Math.min(1,(p-.12)*8,(1-p)*6));
    if(fade>0)for(const col of columns){
      const {x,speed,delay,length,seed,ink}=col;
      for(const side of [-1,1]){
        const distance=(p-.12-delay*(side===1?1:.55))*speed*height*.85;
        const head=Math.floor(distance/cell);
        for(let j=0;j<length && j<=head;j++){
          const y=height/2+side*(head-j+.5)*cell;
          if(y<0 || y>height)continue;
          const glitch=(tick+seed+j*7)%29===0;
          ctx.globalAlpha=fade*(1-j/length)**2;
          ctx.fillStyle=j===0?"#eeffff":ink;
          const index=(seed+head*13+j*19+tick+side*5)%glyphs.length;
          ctx.fillText(glyphs[index]!,x+(glitch?cell*.6:0),y);
          if(glitch)ctx.fillRect(x-cell,y+cell*.45,cell*3,1);
        }
      }
    }
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
  return ()=>cancelAnimationFrame(frame);
}

// A CRT opens from a luminous horizontal line and collapses back into it.
function animateTV(screen:HTMLElement,entering:boolean,finish:()=>void) {
  screen.dataset.phase=entering?"opening":"closing";
  const duration=entering?680:540;
  const timing={duration,easing:"ease-in-out",direction:entering?"normal" as const:"reverse" as const,fill:"both" as const};
  // Mask both halves of the live scene, leaving a narrow illuminated slit.
  for(const side of [-1,1]){
    const panel=document.createElement("div");
    panel.style.cssText="position:absolute;inset:0;background:#010309;height:50.1%;top:"+(side<0?"0":"49.9%");
    screen.append(panel);
    panel.animate([{transform:"translateY(0)"},{transform:"translateY(0)",offset:.3},
      {transform:"translateY("+side*101+"%)",offset:.9},{transform:"translateY("+side*101+"%)"}],timing);
  }
  const beam=document.createElement("div");
  beam.style.cssText="position:absolute;top:50%;height:3px;width:100%;background:#dfffff;box-shadow:0 0 10px 3px #6ff,0 0 40px 8px #0cf";
  screen.append(beam);
  beam.animate([{transform:"scaleX(.005)",opacity:0},{transform:"scaleX(.02)",opacity:1,offset:.08},{transform:"scaleX(1)",opacity:1,offset:.3},{transform:"scale(1,5)",opacity:0,offset:.56},{opacity:0}],timing);
  const film=screen.animate(entering?[{opacity:1},{opacity:1,offset:.75},{opacity:0}]:[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.87},{opacity:1}],{duration,fill:"both"});
  const stopGlyphs=glyphStreams(screen,film,duration,entering);
  film.onfinish=finish;
  return ()=>{stopGlyphs();film.cancel();screen.replaceChildren();};
}

// Keep the same opaque surface across canvas teardown and asynchronous loading.
export function tvTransition(){
  const screen=document.createElement("div");
  screen.setAttribute("aria-hidden","true");
  screen.className="pvt-net-transition";
  const lines="repeating-linear-gradient(0deg,#02060d66 0 2px,transparent 2px 4px)";
  screen.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:2147483646;overflow:hidden";
  screen.style.background=lines;
  document.body.append(screen);
  let cancel:()=>void;
  let resolve:()=>void;
  const closed=new Promise<void>(done=>{resolve=done;});
  function stop(){
    clearTimeout(timer);
    cancel?.();
    screen.remove();
    resolve();
  }
  function black(){
    clearTimeout(timer);
    cancel();
    screen.style.background="black";
    screen.dataset.phase="black";
    resolve();
    timer=window.setTimeout(stop,60000);
  }
  // Background tabs may suspend the animation clock.
  let timer=window.setTimeout(black,1100);
  cancel=animateTV(screen,false,black);
  function reveal(){
    if(!screen.isConnected)return;
    clearTimeout(timer);
    screen.style.background=lines;
    cancel=animateTV(screen,true,stop);
    timer=window.setTimeout(stop,1500);
  }
  return {closed,reveal,stop};
}
