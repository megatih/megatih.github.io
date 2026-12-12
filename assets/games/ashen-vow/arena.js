"use strict";
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d", { alpha:false });
const {abs, min, max, floor, round, sin, cos, atan2, hypot, sqrt, PI, random} = Math;
const TAU = 2*PI, Y = .74;
const clamp=(v,a=0,b=1)=>min(b,max(a,v));
const range=(a,b)=>a+random()*(b-a);
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
function seed(n){
  return ()=>{ n=(Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296 };
}
function surface(w,h){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  return c.getContext("2d");
}
function path(c,points,fill,stroke,width=1){
  c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function disk(c,x,y,r,fill,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,"transparent");
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
const rotation=-.415, rc=cos(rotation), rs=sin(rotation);
const halfW=802,halfH=685,cut=161;
const spires=[[-427,-164],[404,300],[237,-605],[-354,475]].map(([x,y],i)=>({x,y,i,kind:"spire"}));
function local(x,y){return {x:x*rc+y*rs,y:-x*rs+y*rc}}
function world(x,y){return {x:x*rc-y*rs,y:x*rs+y*rc}}
function inside(x,y,r=0){
  const p=local(x,y);
  return abs(p.x)<=halfW-r&&abs(p.y)<=halfH-r&&abs(p.x)+abs(p.y)<=halfW+halfH-cut-r*1.415;
}
function arenaPath(c,inset=0){
  const w=halfW-inset,h=halfH-inset,t=cut-inset*.58;
  c.beginPath();
  for(const [x,y] of [[-w+t,-h],[w-t,-h],[w,-h+t],[w,h-t],[w-t,h],[-w+t,h],[-w,h-t],[-w,-h+t]]){
    const p=world(x,y);c.lineTo(p.x,p.y);
  }
  c.closePath();
}
// Layered stone grain and shafts of cold light are baked once at startup.
function stone(c,w,h){
  const rng=seed(29),buf=c.createImageData(w,h),pixels=buf.data;
  const noise=new Float32Array(w*h);
  for(const [gap,power] of [[257,25],[104,17],[48,11],[21,8],[9,7],[4,6],[2,5]]){
    const n=Math.ceil(w/gap)+1,m=Math.ceil(h/gap)+1;
    const grid=Float32Array.from({length:n*m},()=>power*(rng()*2-1));
    for(let y=0,k=0;y<h;y++){
      const f=(y%gap)/gap,j=floor(y/gap)*n;
      for(let i=0;i<n-1;i++){
        const a=grid[j+i]*(1-f)+grid[j+n+i]*f,b=grid[j+i+1]*(1-f)+grid[j+n+i+1]*f;
        const count=min(gap,w-i*gap);
        for(let q=0;q<count;q++,k++)noise[k]+=a+(b-a)*q/gap;
      }
    }
  }
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
    const u=(x-w/2)/1.24,v=(y-h/2)/1.24/Y;
    const lx=u*rc+v*rs,ly=-u*rs+v*rc;
    const d=Math.max(abs(lx)/halfW,abs(ly)/halfH);
    const edge=clamp(1.40-d*1.39);
    const n=noise[k],grain=rng();
    const a=v+.5*u+n*.64;
    const rays=sin(a*.012+2)*.44+sin(a*.023+1)*.11+.5;
    const light=edge*(.76+.54*rays)+.13;
    const tone=light*(79+n+19*(grain-.5)+(grain>.976?18:0));
    const warm=clamp(1-edge);
    pixels[k*4]=tone*.79+14+warm*4;
    pixels[k*4+1]=tone*1.15+11;
    pixels[k*4+2]=tone*1.12+18;
    pixels[k*4+3]=255;
  }
  c.putImageData(buf,0,0);
}
function cracks(c,rng,x,y,angle,length,depth){
  const points=[x,y];
  for(let i=0;i<length;i++){
    const a=angle+(rng()-.5)*1.9, l=2+rng()*10;
    x+=l*cos(a);y+=l*sin(a);points.push(x,y);
    if(depth&&rng()<.14)cracks(c,rng,x,y,a+1,floor(length*.36),depth-1);
  }
  c.save(); c.translate(0,1);path(c,points,null,"#d7ebe52c",1);c.restore();
  path(c,points,null,"#0809188c",depth*.54+.56);
}
function sigil(c){
  c.save();
  for(const radius of [92,97,137,201,205,238,244,250]){
    disk(c,0,1.5,radius,null,"#e7ffff31",1.4);
    disk(c,0,0,radius,null,"#17152172",radius===244?4:1.8);
  }
  const rng=seed(32);
  for(let i=0;i<64;i++){
    c.rotate(TAU/64);
    path(c,[-5,212,-4,228,6,218,4,210],null,"#1714207c",2.3);
    if(rng()>.42)path(c,[-8,222,6,225,9,218],null,"#1c1925a1",2);
    if(rng()>.48)path(c,[-3,231,7,229,8,216],null,"#1b1b298c",2);
    path(c,[0,238,0,i%2?245:249],null,"#ffe2b863",1.3);
  }
  for(let i=0;i<8;i++){
    c.rotate(PI/4);
    path(c,[0,57,-27,129,0,186,27,129,0,57],null,"#13111f62",2.1);
    path(c,[0,95,-12,135,0,202,12,135],"#14121e32","#f4ffc627",1.3);
    path(c,[0,110,0,160],null,"#120f2059",3);
    path(c,[-112,167,0,128,112,167],null,"#12122065",2);
    path(c,[-15,247,0,278,15,247,0,235],"#25232d87","#dcc19673",2);
    path(c,[0,244,5,250,0,263,-5,250],"#a1836966");
  }
  c.restore();
}
function makeArena(){
  const w=2440,h=1760,c=surface(w,h),rng=seed(781);
  stone(c,w,h);
  c.translate(w/2,h/2);c.scale(1.24,1.24*Y);
  c.save();arenaPath(c);c.clip();
  c.save();c.rotate(rotation);
  for(let y=-halfH;y<halfH;y+=137)for(let x=-halfW;x<halfW;x+=160.4){
    c.fillStyle=rng()<.5?"#0507160e":"#f6fffb08";
    c.fillRect(x,y,160.4,137);
    const p=[x+160.4,y,x,y,x,y+137];
    c.save();c.translate(1.7,2);path(c,p,null,"#d9ffff47",1.6);c.restore();
    path(c,p,null,"#13141ec2",1.6);
    for(let i=0;i<17;i++){
      const k=rng(),l=rng(),b=rng()**4*5;
      if(l<.5)path(c,[x+k*157,y,x+k*157+b,y+b,x+k*157+2*b,y],"#12111f94");
      else path(c,[x,y+k*130,x+b,y+k*130+b,x,y+k*130+b*4],"#12111f78");
    }
    if(rng()<.58)cracks(c,rng,x,y,TAU*rng(),5+12*rng(),1);
  }
  sigil(c);
  c.restore();
  for(let i=0;i<5400;i++){
    const x=rng()*1940-970,y=rng()*1800-900,n=rng()**8*5+.35;
    path(c,[x,y,x+n,y+n*.7,x+n*2,y-n],"#0405184d");
    if(n>3)path(c,[x,y,x+n,y+n*.7,x+n*2,y-n],null,"#f1fffe3d",.8);
  }
  for(const [r,b,color] of [[14,29,"#090917aa"],[27,3,"#9997a0a6"],[32,3,"#10111e"],[40,1,"#c8b28b88"],[3,3,"#abadbc7f"]]){
    arenaPath(c,r);c.strokeStyle=color;c.lineWidth=b;c.stroke();
  }
  for(const s of spires){
    halo(c,s.x,s.y,118,"#0a0a17ea");
    disk(c,s.x,s.y,79,null,"#09091296",3);
    disk(c,s.x,s.y,75,null,"#c8af947f",2);
    for(let i=0;i<14;i++)cracks(c,rng,s.x,s.y,TAU*rng(),22*rng()+10,2);
  }
  c.restore();
  c.save();arenaPath(c);c.clip("nonzero");
  // Initial trails from the last encounter on this platform.
  for(const [x,y,size,a] of [[-287,32,1.55,2.44],[-154,-317,1.04,-2.78],[207,155,1.19,.63],
      [389,-124,1.28,-.92],[-465,309,.79,-.36],[35,-244,.56,1.72],[54,63,.45,2.68],[-118,158,.63,2.4]]){
    stain(c,x,y,a,size,rng);
  }
  c.restore();
  c.save();arenaPath(c);c.globalCompositeOperation="destination-in";c.fill();c.restore();
  return c;
}
function stain(c,x,y,a,size,rng=random){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);
  for(let j=0;j<13;j++){
    const p=[],ox=(rng()-.35)*112,oy=(rng()-.5)*57,r=5+rng()*20;
    for(let i=0;i<63;i++){
      const t=i*TAU/63,k=r*(.65+rng()**4*.75);
      p.push(ox+k*cos(t)*2.38,oy+k*sin(t));
    }
    path(c,p,j%3?"#84051c98":"#b20f2067");
  }
  for(let i=0;i<240;i++){
    const u=rng(),x=u*257-75,y=(rng()-.5)*(85+u*120);
    const r=(1.2-u*.7)*(.48+rng()**5*4),length=r*(1+rng()**2*14);
    c.save();c.translate(x,y);c.rotate(y*.005+(rng()-.5)*.7);
    path(c,[-length,0,-r,-r,0,-r*.8,r,0,0,r,-r,r*.42],i%3?"#920521bb":"#630119b5");
    disk(c,r*2,-r,r*.62,"#8e091fcc"); c.restore();
  }
  c.restore();
}
