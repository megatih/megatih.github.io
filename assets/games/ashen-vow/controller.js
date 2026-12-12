"use strict";

// Keep edge detection per device. Browsers can leave empty slots or replace
// a Gamepad object between polls, including when switching from USB to Bluetooth.
const controller={
  current:null, samples:new Map(), focused:true, lost:false,
  choice:"resume", rumble:true, vibratingUntil:0, priority:0
};
try{controller.rumble=localStorage.getItem("ashen.rumble")!=="0"}catch{}
let padActive=false;
const sonyPad=/dualsense|dualshock|playstation|\bps5\b|54c.*(ce6|df2|5c4|9cc)|^wireless controller\b/i;
function stick(x,y,deadZone){
  const r=hypot(x,y);
  if(!Number.isFinite(r)||r<=deadZone)return [0,0];
  // A circular dead zone preserves shallow angles and low-speed movement.
  const scale=clamp((r-deadZone)/(.97-deadZone))/r;
  return [x*scale,y*scale];
}
function samplePad(device,previous){
  const ps=sonyPad.test(device.id);
  const a=device.axes,b=device.buttons;
  // A raw Sony HID layout can have triggers between the right stick axes.
  // Browsers that already supply the standard mapping must never be remapped.
  const raw=ps&&device.mapping!=="standard"&&a.length>=6;
  const was=previous?.down||[];
  const down=[];
  for(let i=0;i<16;i++){
    const source=raw&&i<3?[1,2,0][i]:i;
    const button=b[source];
    let value=typeof button==="number"?button:button?.value;
    if(raw&&(i===6||i===7))value=(a[i-3]+1)/2;
    const trigger=i===6||i===7;
    down[i]=!!button?.pressed||value>=(trigger?(was[i] ? .24 : .55):.5);
  }
  if(raw){
    // The raw hat axis steps clockwise from -1 (up) to +1 (up-left).
    const hat=round((a[9]+1)*3.5);
    down[12]=hat===7||hat===0||hat===1;
    down[13]=hat>=3&&hat<=5;
    down[14]=hat>=5&&hat<=7;
    down[15]=hat>=1&&hat<=3;
  }
  const pressed=down.map((held,i)=>held&&!was[i]);
  let [mx,my]=stick(a[0],a[1],.17);
  if(down.slice(12).some(Boolean)){
    mx=Number(down[15])-Number(down[14]);
    my=Number(down[13])-Number(down[12]);
  }
  const [ax,ay]=stick(a[2],a[raw?5:3],previous?.aiming ? .15 : .23);
  const aiming=!!(ax||ay);
  const moving=!!(mx||my);
  const direction=my>.55?1:my<-.55?-1:0;
  const navigate=direction!==previous?.direction?direction:0;
  const engaged=pressed.some(Boolean)||(moving&&!previous?.moving)||(aiming&&!previous?.aiming)||!!navigate;
  return {device,ps,down,pressed,moving,aiming,direction,navigate,engaged,axes:[mx,my,ax,ay]};
}
function disconnectController(){
  if(!controller.current)return;
  stopRumble();
  if(padActive){
    if(state==="playing"||state==="paused"){
      controller.lost=true;
      autoPause();
    }
    padActive=false;
  }
  controller.current=null;
}
function padInput(){
  if(!controller.focused||document.hidden)return null;
  let devices;
  try{devices=navigator.getGamepads?.()||[]}catch{devices=[]}
  const samples=new Map();
  let first,active,engaged;
  for(const device of devices){
    if(!device||device.connected===false||device.axes.length<4)continue;
    const old=controller.samples.get(device.index);
    const sample=samplePad(device,old?.device.id===device.id?old:null);
    samples.set(device.index,sample);
    if(!first||sample.ps&&!first.ps)first=sample;
    if(sample.engaged&&(!engaged||sample.ps))engaged=sample;
    if(device.index===controller.current?.device.index&&device.id===controller.current.device.id)active=sample;
  }
  controller.samples=samples;
  if(controller.current&&!active)disconnectController();
  const sample=engaged||active||first;
  if(!sample)return null;
  if(active&&sample!==active)stopRumble();
  const connected=!controller.current;
  controller.current=sample;
  if(sample.engaged||connected&&(state==="ready"||controller.lost)){
    if(!padActive)clearInput();
    padActive=true;touchMode=false;controller.lost=false;
  }
  if(!padActive)return null;
  const {pressed,navigate,axes}=sample;
  if(pressed[8])activate("sound");
  if(pressed[9]){
    if(state==="playing"||state==="paused")activate("pause");
    else primary();
  }else if(state==="paused"){
    if(navigate)controller.choice=navigate>0?"restart":"resume";
    if(pressed[2]&&actuator())toggleRumble();
    if(pressed[1])activate("resume");
    else if(pressed[0])activate(controller.choice);
  }else if(state==="playing"){
    if(pressed[0]||pressed[4]||pressed[6])tap.dash=true;
    if(pressed[2]||pressed[5]||pressed[7])tap.slash=true;
    if(pressed[3])tap.wrath=true;
  }else if(pressed[0])primary();
  return axes;
}
window.addEventListener("gamepaddisconnected",e=>{
  controller.samples.delete(e.gamepad.index);
  if(e.gamepad.index===controller.current?.device.index)disconnectController();
});
window.addEventListener("blur",()=>{controller.focused=false;stopRumble()});
window.addEventListener("focus",()=>{controller.focused=true});

// Browsers expose different haptic capabilities, even for the same controller.
function actuator(){
  const device=controller.current?.device;
  const motor=device?.vibrationActuator||device?.hapticActuators?.[0];
  return motor?.playEffect||motor?.pulse?motor:null;
}
function stopRumble(){
  controller.vibratingUntil=0;
  try{actuator()?.reset?.()?.catch?.(()=>{})}catch{}
}
function toggleRumble(){
  controller.rumble=!controller.rumble;
  try{localStorage.setItem("ashen.rumble",controller.rumble?"1":"0")}catch{}
  if(controller.rumble)rumble("dash");
  else stopRumble();
}
const pulses={
  dash:[75,.16,.42,1],slash:[95,.36,.54,1],hurt:[175,.74,.58,2],
  boom:[225,.83,.68,2],lost:[340,.85,.36,3],win:[290,.51,.79,3]
};
function rumble(event){
  if(!padActive||!controller.rumble||!pulses[event])return;
  const motor=actuator();
  if(!motor)return;
  const [duration,strongMagnitude,weakMagnitude,priority]=pulses[event];
  const now=performance.now();
  if(now<controller.vibratingUntil&&priority<controller.priority)return;
  controller.priority=priority;controller.vibratingUntil=now+duration;
  try{
    const effect=motor.playEffect?
      motor.playEffect("dual-rumble",{startDelay:0,duration,strongMagnitude,weakMagnitude}):
      motor.pulse?.(max(strongMagnitude,weakMagnitude),duration);
    effect?.catch?.(()=>{});
  }catch{} // A rejected effect should never interrupt input or combat.
}
