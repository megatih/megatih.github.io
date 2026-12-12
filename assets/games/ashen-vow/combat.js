"use strict";
const waves=[16,27,36,46,54];
const stats={
  hound:{hp:5,r:22,speed:96,points:120},
  seer:{hp:6,r:23,speed:71,points:225},
  tyrant:{hp:37,r:39,speed:67,points:1300}
};
const opening=[
  [-311,-126],[-228,-195],[-354,114],[-470,212,"seer"],
  [293,-207],[377,-302],[401,-159],[498,29,"seer"],[224,264],[-181,263]
];
let hero, enemies, shots, drops, sparks, effects, lasers, stains;
let state="loading", wave, pending, spawnIn, interlude, score, combo, bestCombo, streak, kills, elapsed;
let shake, damageFlash, freeze, banner, message, bonus, best=0, muted=false;
try{best=Number(localStorage.getItem("ashen.best"))||0;muted=localStorage.getItem("ashen.muted")==="1"}catch{}
function reset(){
  hero={kind:"knight",x:0,y:26,r:18,angle:-.66,phase:1,life:100,inv:0,
    dash:0,charge:3,slash:0,wrath:0,berserk:0,fire:0,side:1,vx:0,vy:0};
  enemies=[];shots=[];drops=[];sparks=[];effects=[];lasers=[];
  stains=freshPlatform();
  wave=1;pending=waves[0]-opening.length;spawnIn=2.3;interlude=0;
  score=combo=streak=bestCombo=kills=elapsed=0;
  shake=damageFlash=freeze=banner=bonus=0;message="";
  for(const [x,y,k] of opening)addEnemy(x,y,k,true);
  state="ready";
}
function addEnemy(x,y,kind="hound",initial=false){
  const s=stats[kind],boss=kind==="tyrant"&&wave===waves.length;
  const hp=boss?97:s.hp+floor((wave-1)/3);
  enemies.push({x,y,kind,hp,maxHP:hp,boss,r:boss?52:s.r,speed:(s.speed+wave*6)*range(.91,1.11),
    phase:range(0,8),angle:atan2(hero.y-y,hero.x-x),vx:0,vy:0,hit:0,attack:0,
    wait:range(.65,1.8),wind:0,spawn:initial?0:.52});
}
function spawn(){
  let p;
  for(let tries=0;tries<35;tries++){
    const a=range(0,TAU),radius=range(500,840);
    p={x:hero.x+cos(a)*radius,y:hero.y+sin(a)*radius};
    if(inside(p.x,p.y,40)&&spires.every(s=>dist(p,s)>90))break;
    p=null;
  }
  if(!p)p=world(hero.x<0?560:-560,0);
  let kind=pending%5===2?"seer":"hound";
  if(wave>=3&&(pending===waves[wave-1]-6||wave===4&&pending===12))kind="tyrant";
  addEnemy(p.x,p.y,kind);pending--;
  spawnIn=range(.19,.62)*(1.3-wave*.1);
}
function contain(p){
  const pos=local(p.x,p.y);
  const x=clamp(pos.x,p.r-halfW,halfW-p.r),y=clamp(pos.y,p.r-halfH,halfH-p.r);
  const d=max(0,(abs(x)+abs(y)-halfW-halfH+cut+p.r*1.415)*.5);
  const q=world(x-Math.sign(x)*d,y-Math.sign(y)*d);
  p.x=q.x;p.y=q.y;
  for(const s of spires){
    const r=51+p.r, len=dist(s,p);
    if(len<r){
      const a=atan2(p.y-s.y,p.x-s.x);
      p.x=s.x+r*cos(a);p.y=s.y+r*sin(a);
    }
  }
}
function effect(type,x,y,life,data={}){
  effects.push({type,x,y,life,total:life,...data});
}
function burst(x,y,z,count,color,force=1,angle=null){
  for(let i=0;i<count;i++){
    const a=angle==null?range(0,TAU):angle+range(-.98,.98),v=range(45,310)*force;
    sparks.push({x,y,z,vx:cos(a)*v,vy:sin(a)*v,vz:range(16,240)*force,
      life:range(.15,.55),r:range(1,3.2),color});
  }
}
function wound(amount){
  if(hero.inv>0||hero.dash>0||hero.berserk>0||state!=="playing")return;
  hero.life=max(0,hero.life-amount);hero.inv=.9;
  damageFlash=.6;shake=11;combo=streak=0;
  burst(hero.x,hero.y,38,14,"#fb153a");sound("hurt");
  if(!hero.life)finish(false);
}
function hit(e,amount,a,kick){
  if(e.hp<=0||e.spawn>0)return;
  e.hit=.083;e.hp-=amount;
  e.vx+=cos(a)*kick*25/e.r;e.vy+=sin(a)*kick*25/e.r;
  burst(e.x,e.y,30,4,"#f03b38",.76,a);
  if(e.hp>0)return;
  kills++;combo++;bestCombo=max(combo,bestCombo);streak=3.4;
  score+=round(stats[e.kind].points*multiplier());
  if(hero.berserk<=0)hero.wrath=min(100,hero.wrath+(e.kind==="tyrant"?42:6));
  stains.globalAlpha=range(.70,.94);
  stain(stains,e.x,e.y,a,e.r/28*range(.65,1.18));
  burst(e.x,e.y,36,17,"#920526",1.3,a);
  burst(e.x,e.y,24,7,"#ff9862");
  effect("burst",e.x,e.y,.22,{r:e.r*2.5});
  const big=e.kind==="tyrant";
  if(big){shake=13;freeze=.085;sound("boom")}
  else sound("kill");
  if(big||kills%7===0||hero.life<31&&random()<.25){
    drops.push({x:e.x,y:e.y,life:12,type:"health"});
  }
  if(combo%10===0){message=combo+" KILL STREAK";banner=1.32}
}
function multiplier(){return 1+min(4,floor(combo/5))*.5}
function fire(a){
  const side=hero.side*12,b=hero.berserk>0;
  const x=hero.x+cos(a)*38-sin(a)*side,y=hero.y+sin(a)*38+cos(a)*side;
  hero.fire=b?.052:.084;hero.side*=-1;
  effect("flash",x,y,.075,{a});
  for(const t of b?[a-.115,a,a+.115]:[a]){
    shots.push({x,y,a:t,v:1120,life:1.35,friendly:true,damage:b?4:2});
  }
  sound("fire");
}
function dash(a){
  if(hero.charge<1||hero.dash>0)return;
  hero.charge--;hero.dash=.155;hero.inv=max(.29,hero.inv);
  hero.vx=cos(a)*1260;hero.vy=sin(a)*1260;
  sound("dash");shake=4;
}
function slash(){
  if(hero.slash>0)return;
  hero.slash=1.08;
  effect("slash",hero.x,hero.y,.29,{a:hero.angle});
  for(const e of enemies){
    if(dist(hero,e)<150+e.r)hit(e,10,atan2(e.y-hero.y,e.x-hero.x),480);
  }
  for(const b of shots)if(!b.friendly&&dist(hero,b)<172)b.life=0;
  hero.inv=max(hero.inv,.23);shake=6;freeze=.035;sound("slash");
}
function wrath(){
  if(hero.wrath<100)return;
  hero.berserk=4;hero.wrath=0;
  effect("burst",hero.x,hero.y,.56,{r:405});
  sound("boom");message="WRATH";banner=1.14;shake=10;
  for(const e of enemies)if(dist(hero,e)<360)hit(e,14,atan2(e.y-hero.y,e.x-hero.x),340);
}
function updateHero(dt,input){
  const p=hero;
  for(const key of ["inv","fire","slash","berserk"])p[key]=max(0,p[key]-dt);
  p.charge=min(3,p.charge+dt/1.24);
  if(input.angle!=null)p.angle=input.angle;
  if(input.dash)dash(input.dx||input.dy?atan2(input.dy,input.dx):p.angle);
  if(input.slash)slash();
  if(input.wrath)wrath();
  const speed=p.berserk>0?342:288;
  if(p.dash>0){
    effect("ghost",p.x,p.y,.21,{angle:p.angle,phase:p.phase});
    p.dash=max(0,p.dash-dt);
    if(!p.dash)p.vx=p.vy=0;
  }else{
    p.vx=input.dx*speed;p.vy=input.dy*speed;
    if(input.fire&&p.fire<=0)fire(p.angle);
  }
  p.x+=p.vx*dt;p.y+=p.vy*dt;contain(p);
  p.phase+=hypot(p.vx,p.vy)*dt*.046;
}
// Steer around the projected radius of a column before colliding with its base.
function approach(e,angle,distance){
  const dx=cos(angle),dy=sin(angle);
  for(const s of spires){
    const x=s.x-e.x,y=s.y-e.y,along=dx*x+dy*y;
    if(along<=0||along>min(165,distance))continue;
    const side=dx*y-dy*x,r=56+e.r;
    if(abs(side)<r){
      const tangent=Math.asin(min(1,r/hypot(x,y)));
      return atan2(y,x)+(side>=0?-1:1)*tangent;
    }
  }
  return angle;
}
function updateEnemies(dt){
  for(let i=0;i<enemies.length;i++){
    const e=enemies[i],big=e.kind==="tyrant",ranged=e.kind==="seer";
    if(e.spawn>0){e.spawn-=dt;continue}
    if(e.hp<=0)continue;
    const d=dist(hero,e),a=atan2(hero.y-e.y,hero.x-e.x);
    e.hit=max(0,e.hit-dt);e.wait-=dt;
    let speed=e.speed*(e.hit>0?.47:1),dir=a;
    if(e.attack>0){
      speed=big?550:340;dir=e.angle;e.attack-=dt;
      if(d<hero.r+e.r+7)wound(big?23:12);
    }else if(e.wind>0){
      e.wind-=dt;speed=0;
      if(e.wind<=0){
        if(ranged){
          for(const delta of [-.19,0,.19]){
            shots.push({x:e.x,y:e.y,a:e.angle+delta,v:232+wave*9,life:4.9,friendly:false});
          }
          sound("bolt");
        }else e.attack=big?.49:.16;
        e.wait=ranged?2.6:big?1.36:.85;
      }
    }else{
      dir=approach(e,a,d);
      e.angle=dir;
      const clear=dir===a;
      if(ranged&&clear&&d<370)speed=d<245?-speed:0;
      if(d<e.r+hero.r+4)speed=0;
      if(e.wait<=0&&clear&&d<(ranged?610:big?320:85)){
        e.wind=ranged?.52:big?.62:.24;
      }
    }
    e.x+=(speed*cos(dir)+e.vx)*dt;e.y+=(speed*sin(dir)+e.vy)*dt;
    e.vx*=1-dt*9;e.vy*=1-dt*9;e.phase+=abs(speed)*dt*.086;
    for(let j=0;j<i;j++){
      const o=enemies[j];if(o.hp<=0||o.spawn>0)continue;
      const gap=dist(o,e)||.01,overlap=e.r+o.r+3-gap;
      if(overlap>0){
        const x=(e.x-o.x)/gap*overlap*.5,y=(e.y-o.y)/gap*overlap*.5;
        e.x+=x;e.y+=y;o.x-=x;o.y-=y;
      }
    }
    if(d<e.r+hero.r&&hero.dash<=0){
      e.x=hero.x-cos(a)*(e.r+hero.r);e.y=hero.y-sin(a)*(e.r+hero.r);
    }
    contain(e);
  }
  enemies=enemies.filter(e=>e.hp>0);
}
function updateShots(dt){
  for(const b of shots){
    b.life-=dt;
    if(b.life<=0)continue;
    b.x+=dt*b.v*cos(b.a);b.y+=dt*b.v*sin(b.a);
    if(!inside(b.x,b.y)||spires.some(s=>dist(s,b)<42)){
      b.life=0;burst(b.x,b.y,30,5,"#ffd292",.54);continue;
    }
    if(b.friendly){
      for(const e of enemies){
        if(e.hp>0&&e.spawn<=0&&dist(e,b)<e.r+7){
          b.life=0;hit(e,b.damage,b.a,57);break;
        }
      }
    }else if(dist(hero,b)<hero.r+7){
      b.life=0;wound(11);
    }
  }
  shots=shots.filter(b=>b.life>0);
}
function updateLasers(dt){
  lasers=[];
  if(wave<2||interlude)return;
  for(let i=0;i<min(wave-1,4);i++){
    const s=spires[i],time=(elapsed+i*2)%8.5;
    if(time>5.4)continue;
    const a=elapsed*(i%2?-.46:.41)+i*1.2,dx=cos(a),dy=sin(a);
    let length=50;
    while(length<1600&&inside(s.x+dx*length,s.y+dy*length)&&
      !spires.some(o=>o!==s&&hypot(s.x+dx*length-o.x,s.y+dy*length-o.y)<45))length+=8;
    const x=hero.x-s.x,y=hero.y-s.y,along=x*dx+y*dy;
    if(time>1.32&&along>0&&along<length&&abs(x*dy-y*dx)<14)wound(14);
    lasers.push({s,a,length,active:time>1.32});
  }
}
function update(dt,input){
  if(freeze>0){freeze-=dt;return}
  elapsed+=dt;shake=max(0,shake-42*dt);damageFlash=max(0,damageFlash-dt);
  streak=max(0,streak-dt);banner=max(0,banner-dt);
  if(!streak)combo=0;
  updateHero(dt,input);
  updateEnemies(dt);updateShots(dt);updateLasers(dt);
  if(state!=="playing")return;
  for(const p of drops){
    p.life-=dt;
    const d=dist(hero,p);
    if(d<175&&hero.life<100){
      const f=min(1,550*dt/max(1,d));p.x+=(hero.x-p.x)*f;p.y+=(hero.y-p.y)*f;
      if(d<30){p.life=0;hero.life=min(100,hero.life+17);sound("heal")}
    }
  }
  drops=drops.filter(p=>p.life>0);
  for(const p of sparks){
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=840*dt;
  }
  sparks=sparks.filter(p=>p.life>0&&p.z>=0).slice(-460);
  for(const fx of effects)fx.life-=dt;
  effects=effects.filter(f=>f.life>0);
  if(pending>0){
    spawnIn-=dt;
    if(spawnIn<=0&&enemies.length<13+wave*3)spawn();
  }else if(!enemies.length){
    if(wave===waves.length){finish(true);return}
    if(!interlude){
      interlude=2.3;message="WAVE CLEARED";banner=1.85;
      hero.life=min(100,hero.life+20);hero.charge=3;shots=[];sound("heal");
    }
    interlude-=dt;
    if(interlude<=0){
      interlude=0;wave++;pending=waves[wave-1];spawnIn=0;
      message="WAVE "+roman[wave-1];banner=1.45;
    }
  }
}
function finish(victory){
  state=victory?"won":"lost";
  bonus=victory?max(0,round((260-elapsed)*45))+bestCombo*55:0;
  score+=bonus;best=max(score,best);
  try{localStorage.setItem("ashen.best",best)}catch{}
  sound(victory?"win":"lost");
  clearInput();
}
