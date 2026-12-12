"use strict";
const art={},shadows={};
const sheets={
  knight:[160,150,108,32,1.35],hound:[144,154,98,16,1.35],
  seer:[144,160,104,16,1.35],tyrant:[174,198,132,16,1.6],spire:[320,392,284,1,1.7]
};
let arena,abyss,shadeLayer,shadeMode,clock=0,width,height,zoom,ui,ratio,camX=0,camY=0;
const roman=["I","II","III","IV","V"];
const motes=Array.from({length:109},()=>[random(),random(),random(),random()]);
function resize(){
  ratio=min(2,window.devicePixelRatio||1,2400/innerWidth,1800/innerHeight);
  width=innerWidth;height=innerHeight;
  canvas.width=round(width*ratio);canvas.height=round(height*ratio);
  shadeLayer=null;
  zoom=max(width/1800,height/1290,min(width/1100,height/720));
  ui=clamp(min(width/1140,height/680),.65,1.65);
}
async function loadArt(){
  await Promise.all(Object.keys(sheets).map(name=>new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      // Preserve full detail when WebKit selects a sampling size for the shadow.
      if(name==="knight"){
        const full=surface(img.width,img.height);
        full.drawImage(img,0,0);art[name]=full.canvas;
      }else art[name]=img;
      const shadow=surface(img.width/2,img.height/2);
      shadow.drawImage(art[name],0,0,img.width/2,img.height/2);shadow.globalCompositeOperation="source-in";
      shadow.fillStyle="#090718";shadow.fillRect(0,0,img.width/2,img.height/2);shadows[name]=shadow.canvas;
      resolve();
    };
    img.onerror=reject;
    img.src="art/"+name+".png";
  })));
  const floorMap=makeArena().canvas;
  const base=surface(floorMap.width,floorMap.height+145);
  base.save();base.translate(1220,880);base.scale(1.24,1.24*Y);
  for(let i=10;i>=1;i--){
    base.translate(0,i===10?220:-22);arenaPath(base);
    base.fillStyle=i===2||i===9?"#30303e":"#141222";base.fill();
  }
  base.restore();base.drawImage(floorMap,0,0);
  arena=base.canvas;
  abyss=makeAbyss();
}
function freshPlatform(){
  const layer=stains||surface(arena.width,arena.height);
  if(stains)layer.restore();
  layer.save();
  layer.globalCompositeOperation="copy";layer.drawImage(arena,0,0);
  layer.globalCompositeOperation="source-over";
  layer.translate(1220,880);layer.scale(1.24,1.24*Y);arenaPath(layer);layer.clip();
  return layer;
}
function shadeScreen(){
  const ready=state==="ready";
  if(!shadeLayer||ready!==shadeMode){
    const c=surface(canvas.width,canvas.height);
    c.scale(canvas.width/2,canvas.height/2);
    const g=c.createRadialGradient(1,1,.44,1,1,1.42);
    g.addColorStop(0,"transparent");g.addColorStop(.56,"#07071438");g.addColorStop(1,"#04030eea");
    c.fillStyle=g;c.fillRect(0,0,2,2);
    const shade=c.createLinearGradient(0,0,0,2);
    shade.addColorStop(0,"#030512cb");shade.addColorStop(.2,"transparent");
    shade.addColorStop(.74,"transparent");shade.addColorStop(1,ready?"#03020afc":"#03020aaa");
    c.fillStyle=shade;c.fillRect(0,0,2,2);
    shadeLayer=c.canvas;shadeMode=ready;
  }
  ctx.drawImage(shadeLayer,0,0,width,height);
}
function makeAbyss(){
  const c=surface(2450,1850),rng=seed(1790);
  c.fillStyle="#1b202d";c.fillRect(0,0,2450,1850);
  halo(c,680,540,1190,"#7dcec1");halo(c,1830,970,1160,"#488c91");
  for(let i=0;i<70;i++){
    const x=rng()*2500,y=rng()*1950,w=15+rng()*95;
    c.fillStyle="#110f2369";c.fillRect(x,y,w,1800);
    path(c,[x,y,x+w*.48,y-4*w,x+w,y],"#110f2369");
    path(c,[x,y+w,x-1.65*w,y-w*.6,x,y+w*1.8],"#110f2369");
  }
  for(let i=0;i<20;i++){
    c.save();c.translate(rng()*2450,rng()*1850);c.rotate(rng()-.5);
    for(let j=0;j<24;j++){
      c.beginPath();c.ellipse(0,j*24,j%2?3:9,17,0,0,TAU);
      c.lineWidth=5;c.strokeStyle="#0d0c1ac4";c.stroke();
    }
    c.restore();
  }
  return c.canvas;
}
function coversPlayer(e){
  return abs(e.x-hero.x)<70&&e.y>hero.y&&e.y-hero.y<210;
}
function sprite(e,shadow=false){
  const spire=e.kind==="spire",[w,h,base,n,scale]=sheets[e.kind];
  const scaleFactor=(e.boss?2:e.kind==="tyrant"?1.43:spire?1:e===hero?1.21:1.19)/scale;
  const col=spire?0:(round(e.angle/TAU*n)+n)%n;
  const row=spire?0:floor(e.phase)%8;
  const image=shadow?shadows[e.kind]:art[e.kind];
  const c=ctx;
  c.save();c.translate(e.x,e.y*Y);
  if(shadow){
    c.globalAlpha=spire?.48:.46;
    c.transform(1,0,spire?-.54:-.48,-.47,0,0);
  }else{
    if(e.spawn>0)c.globalAlpha=clamp(1-e.spawn*2.8);
    if(e.wind>0)c.scale(1.05,.93);
    if(spire&&coversPlayer(e))c.globalAlpha=.36;
    if(!spire&&state==="ready")c.scale(1,1+.012*sin(clock*2.6+e.phase));
  }
  const sw=shadow?w/2:w,sh=shadow?h/2:h;
  const args=[sw*(col%16),sh*(row+8*floor(col/16)),sw,sh,
    -w*scaleFactor/2,-base*scaleFactor,w*scaleFactor,h*scaleFactor];
  c.drawImage(image,...args);
  if(!shadow&&e.hit>0){
    c.globalCompositeOperation="lighter";c.globalAlpha=e.hit*9;
    c.drawImage(image,...args);
  }
  c.restore();
}
function glow(x,y,r,color){
  ctx.save();ctx.globalCompositeOperation="lighter";halo(ctx,x,y,r,color);ctx.restore();
}
function gem(x,y,s,color){
  path(ctx,[x-s*.64,y,x,y-s,x+s*.64,y,x,y+s],color,"#ffefd9b3",.8);
  path(ctx,[x-s*.64,y,x,y-s,x+.2*s,y],"#fffae8a8");
  path(ctx,[x+.2*s,y,x+s*.64,y,x,y+s],"#0a031869");
}
function bolt(x,y,a,len,color,scale=1){
  const c=ctx;
  c.save();c.translate(x,y);c.rotate(atan2(Y*sin(a),cos(a)));
  c.scale(1,scale);c.globalCompositeOperation="lighter";
  const g=c.createLinearGradient(-len,0,0,0);
  g.addColorStop(0,"transparent");g.addColorStop(1,color);
  path(c,[-len,0,-8,-5,4,0,-8,5],g);
  path(c,[-len*.78,0,-5,-1.9,4,0,-5,1.9],"#ffede2");
  halo(c,0,0,17,color);c.restore();
}
function muzzle(x,y,a,s){
  const c=ctx;
  glow(x,y,112*s,"#ff6a325c");glow(x,y,47*s,"#ff5026d8");
  c.save();c.translate(x,y);c.rotate(atan2(sin(a)*Y,cos(a)));
  c.scale(s,s);c.globalCompositeOperation="lighter";
  path(c,[-11,0,5,-5,0,-20,11,-7,31,-15,22,-4,54,0,15,5,26,14,8,8,1,19,2,4],"#ff692d");
  path(c,[-8,0,5,-5,12,-13,10,-4,39,0,10,4,10,10,5,5],"#fff8c8");c.restore();
}
function drawLasers(){
  const c=ctx;
  for(const {s,a,length,active} of lasers){
    const ux=cos(a),uy=sin(a)*Y, p=[s.x,s.y*Y-18,s.x+length*ux,s.y*Y+length*uy-18];
    if(!active){path(c,p,null,"#ff4d629f",2);continue}
    c.save();c.globalCompositeOperation="lighter";
    for(const [w,col] of [[41,"#ff06131f"],[22,"#ff061537"],[11,"#ff191fd1"],[3,"#ffda8b"]])path(c,p,null,col,w);
    c.restore();glow(p[2],p[3],25,"#ff1d32cf");
  }
}
function groundMark(e){
  const {x,y,kind}=e,Ypos=y*Y;
  const c=ctx;
  c.save();c.translate(x,Ypos);c.scale(1,Y);
  if(e.spawn>0||e.wind>0){
    const radius=e.spawn>0?e.r+e.spawn*54:e.r+9;
    disk(c,0,0,radius,"#a40c2859","#ff6748",1.8);
    if(e.wind>0&&kind==="tyrant"){
      c.rotate(e.angle);path(c,[0,-31,297,-31,297,31,0,31],"#d817383d","#ff5424bf",2);
    }
  }
  if(e.spawn>0){c.restore();return}
  const r=kind==="spire"?66:e.r;
  c.scale(1.3,.83);halo(c,0,0,r*1.58,"#070615ff");halo(c,0,0,r,"#060616ee");c.restore();
  sprite(e,true);
}
function drawEntity(e){
  const x=e.x,y=e.y*Y;
  if(e.kind==="spire"){
    sprite(e);
    glow(x,y-126,58+10*sin(clock*2.7),coversPlayer(e)?"#fb063916":"#fb063947");
    glow(x,y-126,27,"#ff193759");
    glow(x,y-44,20,"#ff083443");
  }else if(e===hero){
    if(hero.berserk>0){glow(x,y-33,84,"#8849f48d");glow(x,y-41,50,"#f727444f")}
    ctx.save();
    if(e.inv>0&&sin(clock*45)>0)ctx.globalAlpha=.56;
    sprite(e);ctx.restore();
  }else{
    sprite(e);
    if(e.wind>0)glow(x,y-31,45,"#ff2600a6");
    if(e.kind==="seer")glow(x-15*cos(e.angle),y-44,26,"#ff461991");
    if(e.kind==="tyrant"){
      const w=e.boss?96:66;
      ctx.fillStyle="#16091d";ctx.fillRect(x-w/2-1,y-85,w+2,6);
      ctx.fillStyle="#e451a4";ctx.fillRect(x-w/2,y-84,w*e.hp/e.maxHP,4);
    }
  }
}
function drawEffects(){
  const c=ctx;
  for(const b of shots){
    if(b.friendly)bolt(b.x,b.y*Y-40,b.a,54,"#ff4b4aba");
    else{
      const y=b.y*Y-27;
      glow(b.x,y,26,"#ff1033da");disk(c,b.x,y,7,"#cf123e","#ff936b",2.7);
      disk(c,b.x,y,3,"#fff6c9");
    }
  }
  for(const f of effects){
    const t=f.life/f.total,x=f.x,y=f.y*Y;
    if(f.type==="flash")muzzle(x,y-42,f.a,t*.7+.42);
    if(f.type==="burst"){
      c.save();c.globalAlpha=t;
      glow(x,y-16,f.r,"#ff172fa1");
      c.translate(x,y);c.scale(1,Y);disk(c,0,0,(1-t)*f.r,null,"#ff8e72",t*5);c.restore();
    }
    if(f.type==="slash"){
      c.save();c.translate(x,y-24);c.scale(1,Y);c.rotate(f.a+TAU*(1-t));
      c.globalCompositeOperation="lighter";c.globalAlpha=t;
      for(let i=0;i<30;i++){
        c.rotate(.2);c.beginPath();c.arc(0,0,151-i*1.4,0,.21);
        c.lineWidth=i*.78;c.strokeStyle=i>23?"#dcfcff":"#71caff99";c.stroke();
      }
      c.restore();
    }
  }
  for(const p of sparks){
    const y=p.y*Y-p.z*.68;
    path(c,[p.x,y,p.x-p.vx*.024,y-(p.vy*Y-p.vz*.68)*.024],null,p.color,p.r);
  }
}
function drawWorld(){
  const c=ctx;
  c.save();
  const w=width/(2*zoom)+shake,h=height/(2*zoom)+shake;
  if(!inside(camX-w,(camY-h)/Y)||!inside(camX+w,(camY-h)/Y)||
    !inside(camX-w,(camY+h)/Y)||!inside(camX+w,(camY+h)/Y)){
    c.drawImage(abyss,-1225+camX*.68,-925+camY*.68);
  }
  c.drawImage(stains.canvas,-1220/1.24,-880/1.24,arena.width/1.24,arena.height/1.24);
  const entities=[...spires,...enemies,hero].sort((a,b)=>a.y-b.y);
  for(const e of entities)groundMark(e);
  for(const p of drops){
    const y=p.y*Y-16+sin(clock*4+p.x)*4;
    glow(p.x,y,31,"#06ffbaa1");gem(p.x,y,11,"#02cd94");
  }
  for(const f of effects){
    if(f.type==="ghost"){
      c.save();c.globalAlpha=f.life*1.65;c.globalCompositeOperation="lighter";
      sprite({...f,kind:"knight"});c.restore();glow(f.x,f.y*Y-30,40,"#477cfe6d");
    }
  }
  drawLasers();
  for(const e of entities)drawEntity(e);
  drawEffects();
  if(state==="ready"){
    const a=hero.angle,x=hero.x+50*cos(a)+8,y=hero.y*Y-47+50*sin(a)*Y;
    muzzle(x,y,a,.85+.12*sin(clock*14));
    for(let i=0;i<3;i++){
      const t=85+i*78+(clock*165)%78;
      bolt(t*cos(a)+8,hero.y*Y-47+t*sin(a)*Y,a,51,"#ff534ecf",.9);
    }
  }
  c.restore();
}
function render(){
  const c=ctx;
  c.setTransform(ratio,0,0,ratio,0,0);
  c.save();c.translate(width/2,height/2);
  c.scale(zoom,zoom);
  const shakeSize=state==="playing"?shake:0;
  c.translate(-camX+range(-shakeSize,shakeSize),-camY+range(-shakeSize,shakeSize));
  drawWorld();c.restore();
  for(const [x,y,z,s] of motes){
    const px=(x*width+cos(s*15+clock*.36)*12-camX*z*.36+width)%width;
    const py=(y*height-clock*(z*15+2)-camY*z*.24+height*1000)%height;
    const size=(s+.32)*ui;
    if(s>.81)glow(px,py,size*6,"#fe311a73");
    c.fillStyle=s>.81?"#ff9471bd":"#efe8e070";c.fillRect(px,py,size,1.4*size);
  }
  shadeScreen();
  c.save();c.scale(width/2,height/2);
  if(damageFlash>0||hero.life<=25){
    const v=c.createRadialGradient(1,1,.18,1,1,1.31);
    v.addColorStop(0,"transparent");v.addColorStop(1,"#dd0b26");
    c.globalAlpha=damageFlash+(hero.life<=25?.33+.1*sin(5*clock):0);
    c.fillStyle=v;c.fillRect(0,0,2,2);
  }
  c.restore();
  drawHUD();
}
