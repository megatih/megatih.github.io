"use strict";
let audio,master,noiseBuffer;
let lastBeat=-1;
function unlockSound(){
  if(muted)return;
  try{
    if(audio){if(audio.state==="suspended")audio.resume();return}
    audio=new (window.AudioContext||window.webkitAudioContext)();
    const compressor=audio.createDynamicsCompressor();
    master=audio.createGain();master.gain.value=.46;
    master.connect(compressor);compressor.connect(audio.destination);
    noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const channel=noiseBuffer.getChannelData(0);
    for(let i=0;i<channel.length;i++)channel[i]=random()*2-1;
  }catch{audio=master=null}
}
function sound(id){
  rumble(id);
  if(!master||muted)return;
  const t=audio.currentTime;
  function note(freq,end,duration,vol,type="sine",delay=0){
    const start=t+delay, g=audio.createGain(),noise=type==="noise";
    const src=noise?audio.createBufferSource():audio.createOscillator();
    if(noise){
      src.buffer=noiseBuffer;
      const filter=audio.createBiquadFilter();filter.type="lowpass";
      filter.frequency.setValueAtTime(freq,start);filter.frequency.exponentialRampToValueAtTime(end,start+duration);
      src.connect(filter);filter.connect(g);
    }else{
      src.type=type;src.frequency.setValueAtTime(freq,start);src.frequency.exponentialRampToValueAtTime(end,start+duration);
      src.connect(g);
    }
    g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+.005);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    g.connect(master);src.start(start);src.stop(start+duration);
  }
  switch(id){
    case "beat":{
      const step=lastBeat%16;
      const root=[55,49,41.2,46.25][floor(lastBeat/16)%4];
      if(step%4===0||step===10){
        note(130,35,.35,.28);
        note(root*2,root,.58,.11,"triangle");
      }
      if(step===4||step===12)note(2040,155,.3,.11,"noise");
      if(step===14||step===7)note(7100,4300,.094,.054,"noise");
      if(step===0)note(root*3,root*3.011,2,.081,"sine");
      break;
    }
    case "fire":note(171,46,.13,.38,"triangle");note(6700,210,.105,.35,"noise");break;
    case "kill":note(890,240,.28,.38,"noise");note(105,46,.24,.27);break;
    case "bolt":note(420,80,.4,.19,"sawtooth");break;
    case "dash":note(1400,390,.35,.6,"noise");note(87,236,.22,.16);break;
    case "slash":note(9500,420,.34,.52,"noise");note(170,60,.45,.26);note(1280,1130,.38,.09);break;
    case "boom":case "hurt":note(2700,75,.7,.87,"noise");note(132,29,.65,.7,"triangle");break;
    case "lost":note(170,44,1.38,.5,"triangle");note(112,37,1.8,.5);break;
    default: [220,330,440,id==="win"?660:554].forEach((f,i)=>note(f,f*.998,.7,.16,"sine",i*.085));
  }
}
const pointer={x:-100,y:-100,known:false,down:false},keys=new Set();
let touchMode=matchMedia("(pointer: coarse)").matches;
const sticks=[null,null],tap={};
let last=0, accumulator=0;
function clearInput(){
  keys.clear();pointer.down=false;sticks.fill(null);
  tap.dash=tap.slash=tap.wrath=tap.fire=false;
}
function activate(id){
  if(state==="loading")return;
  if(id==="sound"){
    muted=!muted;
    try{localStorage.setItem("ashen.muted",muted?"1":"0")}catch{}
    if(master)master.gain.value=muted?0:.46;
    if(!muted){unlockSound();sound("heal")}
  }else if(id==="pause"){
    if(state==="playing"||state==="ready"){
      state="paused";controller.choice="resume";clearInput();stopRumble();
    }else if(state==="paused")activate("resume");
  }else if(["start","resume","restart"].includes(id)){
    if(id==="restart"){reset();camX=camY=0;clearInput()}
    if(state==="ready")lastBeat=-1;
    if(state==="ready"||state==="paused"){
      controller.lost=false;
      unlockSound();state="playing";last=performance.now();accumulator=0;
      if(id!=="resume")sound("begin");
    }
  }else if(state==="playing")tap[id]=true;
}
function primary(){
  if(state==="ready")activate("start");
  else if(state==="paused")activate("resume");
  else if(state==="won"||state==="lost")activate("restart");
}
function drawTouch(w,h){
  const c=ctx;
  for(const i of [0,1]){
    const s=sticks[i],x=s?s.x/ui:i?w-108:108,y=s?s.y/ui:h-123;
    disk(c,x,y,68,"#0f0b2252","#ede4ceb3",1.8);
    disk(c,x+(s?s.dx:0)*43,y+(s?s.dy:0)*43,26,"#ebd7c45a","#fff2d7ba",1.4);
    if(!s)text(i?"FIRE":"MOVE",x,y,13,ivory,"center",.8);
  }
  for(const [id,x,y,f] of [["dash",w-241,h-113,hero.charge],["slash",w-201,h-221,1-hero.slash],["wrath",w-87,h-268,hero.wrath/100]]){
    button(id,x,y,82,80);
    disk(c,x,y,40,"#221122b0",f>=1?ivory:"#756d86",1.5);
    c.beginPath();c.arc(x,y,36,-PI/2,TAU*clamp(f)-PI/2);
    c.strokeStyle=id==="wrath"?"#d995ff":"#9bfff2";c.lineWidth=3;c.stroke();
    text(id.toUpperCase(),x,y,13,f>=1?ivory:"#aa95b6","center",.7);
  }
}
function movePointer(e){
  if(e.pointerType!=="touch"){
    if(padActive&&e.type==="pointermove"&&(!pointer.known||hypot(e.clientX-pointer.x,e.clientY-pointer.y)<5)){
      if(!pointer.known){pointer.x=e.clientX;pointer.y=e.clientY;pointer.known=true}
      return;
    }
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.known=true;
    touchMode=padActive=false;
  }
  const s=sticks.find(p=>p&&p.id===e.pointerId);
  if(!s)return;
  const x=e.clientX-s.x,y=e.clientY-s.y,r=max(42*ui,hypot(x,y));
  s.dx=x/r;s.dy=y/r;
}
canvas.addEventListener("pointerdown",e=>{
  e.preventDefault();
  if(state==="loading")return;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);
  touchMode=e.pointerType==="touch";padActive=false;
  movePointer(e);unlockSound();
  const b=buttons.find(b=>hover(b,e.clientX,e.clientY));
  if(b){activate(b.id);return}
  if(state==="ready")activate("start");
  if(state!=="playing")return;
  if(touchMode){
    const side=e.clientX<width/2?0:1;
    if(!sticks[side])sticks[side]={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  }else if(e.button===0)pointer.down=tap.fire=true;
  else if(e.button===2)tap.slash=true;
});
canvas.addEventListener("pointermove",movePointer);
function release(e){
  if(e.pointerType!=="touch"&&!(e.buttons&1))pointer.down=false;
  const i=sticks.findIndex(s=>s&&s.id===e.pointerId);if(i>=0)sticks[i]=null;
}
for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,release);
canvas.addEventListener("contextmenu",e=>e.preventDefault());
const playKeys=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","KeyE","KeyQ","KeyF","ShiftLeft","ShiftRight"];
window.addEventListener("keydown",e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  const k=e.code;
  if(playKeys.includes(k)||k==="Enter")e.preventDefault();
  if(e.repeat)return;
  padActive=touchMode=false;
  if(k==="Escape"||k==="KeyP")activate("pause");
  if(k==="KeyM")activate("sound");
  if(k==="Enter")primary();
  if(k==="KeyR"&&["lost","won","paused"].includes(state))activate("restart");
  if(!playKeys.includes(k))return;
  if(state==="ready")activate("start");
  if(state!=="playing")return;
  keys.add(k);
  if(k==="Space"||k.startsWith("Shift"))tap.dash=true;
  if(k==="KeyQ")tap.wrath=true;
  if(k==="KeyE")tap.slash=true;
});
window.addEventListener("keyup",e=>keys.delete(e.code));
function autoPause(){
  clearInput();
  if(state==="playing")activate("pause");
}
window.addEventListener("blur",autoPause);
document.addEventListener("visibilitychange",()=>{if(document.hidden)autoPause()});
window.addEventListener("resize",resize);
function readInput(pad){
  const move=sticks[0],aim=sticks[1];
  let dx=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));
  let dy=Number(keys.has("KeyS"))-Number(keys.has("KeyW"));
  if(move){dx=move.dx;dy=move.dy}
  if(pad){dx=pad[0]||0;dy=pad[1]||0}
  const speed=max(1,hypot(dx,dy));
  let ax=Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
  let ay=Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));
  if(aim){ax=aim.dx;ay=aim.dy}
  if(pad){ax=pad[2]||0;ay=pad[3]||0}
  let angle=null,fire=false;
  const manualAim=hypot(ax,ay)>(pad?0:.14);
  if(manualAim){
    angle=atan2(ay/Y,ax);fire=true;
    // Narrow assistance cone keeps analog and eight-way input useful at distance.
    const intended=angle; let bestDelta=(pad||aim) ? .19 : .4;
    for(const e of enemies){
      const a=atan2(e.y-hero.y,e.x-hero.x),delta=abs(atan2(sin(a-intended),cos(a-intended)));
      if(delta<bestDelta){angle=a;bestDelta=delta}
    }
  }else if(!touchMode&&!pad&&pointer.known){
    const x=(pointer.x-width/2)/zoom+camX-hero.x;
    const y=((pointer.y-height/2)/zoom+camY+39)/Y-hero.y;
    if(hypot(x,y)>8)angle=atan2(y,x);
    fire=pointer.down||tap.fire;
  }
  if(keys.has("KeyF")||(pad&&!manualAim&&controller.current?.down[1])){
    let near=Infinity;
    for(const e of enemies)if(e.spawn<=0&&dist(e,hero)<near){
      angle=atan2(e.y-hero.y,e.x-hero.x);near=dist(e,hero);
    }
    fire=true;
  }
  return {...tap,dx:dx/speed,dy:dy/speed,angle,fire};
}
function frame(now){
  const dt=clamp((now-last)*.001,0,.06);last=now;
  const pad=padInput();
  if(state==="ready"||state==="playing")clock+=dt;
  if(state==="playing"){
    accumulator+=dt;
    const step=1/120;
    const input=readInput(pad);
    while(accumulator>=step&&state==="playing"){
      const frozen=freeze>0;
      update(step,input);accumulator-=step;
      if(!frozen){
        tap.dash=tap.slash=tap.wrath=tap.fire=false;
        input.dash=input.slash=input.wrath=false;
      }
    }
    const beat=floor(elapsed*8);
    if(beat!==lastBeat){lastBeat=beat;sound("beat")}
    const f=1-Math.exp(-dt*10);
    const reach=min(80,width/zoom*.09);
    let lookX=cos(hero.angle)*reach,lookY=sin(hero.angle)*reach*.66;
    if(pointer.known&&!touchMode&&!padActive&&!keys.has("KeyF")){
      lookX=clamp((pointer.x-width/2)*.23/zoom,-reach,reach);
      lookY=clamp((pointer.y-height/2)*.18/zoom,-reach*.66,reach*.66);
    }
    camX+=(hero.x+lookX-camX)*f;
    camY+=(hero.y*Y-25+lookY-camY)*f;
  }
  render();requestAnimationFrame(frame);
}
async function main(){
  resize();
  await loadArt();
  reset();document.getElementById("loading").hidden=true;
  last=performance.now();render();requestAnimationFrame(frame);
}
main().catch(error=>{
  document.getElementById("loading").textContent="Unable to load the arena. Check the art folder.";
  console.error(error);
});
