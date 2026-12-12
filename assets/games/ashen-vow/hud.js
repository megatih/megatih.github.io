"use strict";
const ivory="#fff1d9",sand="#d3b493",ruby="#fa3752";
const buttons=[];
function text(str,x,y,size,col=ivory,align="center",tracking=0,font="Georgia, 'Times New Roman', serif",bold=false){
  const c=ctx;
  c.save();c.fillStyle=col;c.textBaseline="middle";c.textAlign=align;
  c.font=(bold?"bold ":"")+size+"px "+font;
  c.shadowColor="#07040b";c.shadowBlur=4*ui;c.shadowOffsetY=1;
  if(!tracking)c.fillText(str,x,y);
  else{
    const len=c.measureText(str).width+(str.length-1)*tracking;
    if(align==="center")x-=len/2;
    if(align==="right")x-=len;
    c.textAlign="left";
    for(const ch of str){c.fillText(ch,x,y);x+=c.measureText(ch).width+tracking}
  }
  c.restore();
}
function button(id,x,y,w,h){
  const b={id,x,y,w,h};buttons.push(b);
  return !padActive&&hover(b,pointer.x,pointer.y);
}
function hover(b,x,y){
  return abs(x/ui-b.x)<=b.w/2&&abs(y/ui-b.y)<=b.h/2;
}
function psPad(){return padActive&&controller.current?.ps}
function faceButton(shape,x,y,r=12){
  const c=ctx,p=r*.52;
  const ink={cross:"#91caff",square:"#ff9fcf",circle:"#ff927f",triangle:"#74ebbf"}[shape];
  disk(c,x,y,r,"#12121e","#bdaea4",1);
  c.save();c.translate(x,y);c.lineJoin="round";c.lineCap="round";
  if(shape==="cross"){
    path(c,[-p,-p,p,p],null,ink,2.3);
    path(c,[p,-p,-p,p],null,ink,2.3);
  }else if(shape==="circle")disk(c,0,0,p,null,ink,2);
  else if(shape==="square")path(c,[-p,-p,p,-p,p,p,-p,p,-p,-p],null,ink,2);
  else path(c,[0,-p*1.25,p*1.15,p*.91,-p*1.15,p*.91,0,-p*1.25],null,ink,2);
  c.restore();
}
function wing(x,y,size,flip=1){
  const c=ctx;
  c.save();c.translate(x,y);c.scale(flip*size,size);
  path(c,[0,0,9,-2,21,0,101,0,18,1,8,3],"#dba685");
  path(c,[3,4,17,5,43,4,22,7],"#b97560");
  path(c,[12,-2,18,-5,25,-2,78,-2,18,-4],"#ffeccc");
  path(c,[87,0,92,-3.2,97,0,92,3.2],"#ef3950");
  c.restore();
}
function crest(x,y){
  const c=ctx;
  c.save();c.translate(x,y);
  halo(c,0,0,61,"#06060efe");
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    path(c,[0,-38,35,0,0,43],"#161320","#c2aa94",1.2);
    path(c,[0,-34,30,0,0,37],null,"#674851",2);
    path(c,[4,15,12,30,18,22,16,26,32,10,19,14,0,7],"#302735","#e4ccaa",1.2);
    path(c,[17,4,35,-23,29,-7,39,-14,31,0,17,11],"#665653","#cfb398",1);
    path(c,[17,4,30,-11,22,4],"#11111a");
    c.restore();
  }
  disk(c,0,0,24,"#070911","#afa498",2);
  disk(c,0,0,21,"#280e1b","#735053",1);
  halo(c,0,1,20,"#e43349a9");
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    path(c,[9,-8,17,-12,25,-30,24,-13,18,-4,10,0],"#9d846e","#f6dcb9",1);
    path(c,[0,-14,9,-12,13,-6,12,4,9,5,10,10,6,11,4,16,0,19],"#b99d82");
    path(c,[0,-13,7,-11,10,-6,3,0,0,6],s<0?"#f8ebd2":"#e0cab0");
    path(c,[1,2,11,-4,9,4,4,6],"#0d0710");
    path(c,[3,2,10,-1,7,3],"#ff173b");
    path(c,[0,5,3,10,0,9],"#0b0811");
    path(c,[3,13,5,11,3,17],"#3a2430");
    c.restore();
  }
  gem(0,-28,7,ruby);gem(0,31,5,ruby);c.restore();
}
function meter(x,y,w,h,f,colors,ticks){
  const c=ctx;
  c.save();c.translate(x,y);
  path(c,[-3,-2,w+5,-2,w-h,h+2,-3,h+2],"#0d0a15","#b19987",1.3);
  path(c,[0,0,w,0,w-h,h,0,h],"#251b29");
  c.clip();
  const gradient=c.createLinearGradient(0,0,0,h);
  colors.forEach((col,i)=>gradient.addColorStop(i/(colors.length-1),col));
  c.fillStyle=gradient;c.fillRect(0,0,w*f,h);
  for(let j=1;j<ticks;j++)path(c,[w*j/ticks,0,w*j/ticks-3,h],null,"#0f0f218c",1.4);
  c.restore();
}
function topHUD(w,small){
  const c=ctx;
  const compact=w<703;
  c.save();c.translate(small?48:61,small?47:57);
  const life=hero.life;
  const length=compact?95:small?124:192;
  const low=life<30;
  meter(25,-10,length,14,life/100,low?["#fff3b7","#fc7050","#a4142c"]:["#dbfff4","#70ffe4","#29bcb6","#319aa4"],5);
  meter(27,12,length-26,6,hero.berserk>0?hero.berserk/4:hero.wrath/100,
    ["#e6e4ff","#d283ff","#7b46d2"],4);
  if(!small){
    text("VITALITY",42,-23,11,"#f8e2c6","left",2);
    text(life+" / 100",length+24,-23,13,ivory,"right",.6);
  }
  crest(0,0);c.restore();

  c.save();c.translate(w/2,compact?99:small?41:44);
  const size=small?.48:1;
  for(const s of [-1,1])wing(67*s,0,size,s);
  text("WAVE "+roman[wave-1],1,0,small?20:24,"#fff3e1","center",2.3);
  for(let i=0;i<5;i++){
    const x=(i-2)*16;
    if(i===wave-1)glow(x,24,17,"#ff0c4180");
    gem(x,24,i===wave-1?6:4,i<wave?"#fb2344":"#251624");
  }
  c.restore();
  const sx=w-(small?121:149);
  if(!small)text("SCORE",sx,29,11,"#ecd5b6","right",2.4);
  const value=String(score).padStart(6,"0").replace(/\B(?=(\d{3})+(?!\d))/g,",");
  text(value,sx,small?45:54,small?25:30,ivory,"right",.7,"Baskerville, 'Times New Roman', serif",true);
  if(!small)path(c,[w-129,32,w-129,69],null,"#e4c69862");
  for(const [id,x] of [["sound",w-(small?80:94)],["pause",w-(small?31:44)]]){
    const y=small?45:50,over=button(id,x,y,46,54);
    const col=over?"#ffffff":ivory;
    if(psPad()&&!small)text(id==="pause"?"OPTIONS":"CREATE",x,y+26,9,sand,"center",.3,"Arial",true);
    if(over)halo(c,x,y,35,"#d0454575");
    if(id==="pause"){
      c.fillStyle=col;c.fillRect(x-7,y-10,4.8,20);c.fillRect(x+3,y-10,4.8,20);
    }else{
      path(c,[x-12,y-4,x-7,y-4,x,y-10,x,y+10,x-7,y+4,x-12,y+4],col);
      if(muted){
        path(c,[x+4,y-4,x+12,y+4],null,col,2);path(c,[x+12,y-4,x+4,y+4],null,col,2);
      }else for(const r of [7,12]){
        c.beginPath();c.arc(x-1,y,r,-.74,.74);c.strokeStyle=col;c.lineWidth=1.9;c.stroke();
      }
    }
  }
}
function actionButton(id,label,x,y,narrow=false){
  const c=ctx,w=narrow?108:144,over=button(id,x,y,w*2+18,54);
  c.save();c.translate(x,y);
  for(const s of [-1,1])wing(s*(w+6),0,narrow?.45:.82,s);
  halo(c,0,0,112,over?"#ef345756":"#bb113138");
  const bg=c.createLinearGradient(0,-23,0,23);
  bg.addColorStop(0,over?"#bb1b38":"#8e162f");bg.addColorStop(.47,over?"#971329":"#5c091e");bg.addColorStop(1,"#280616");
  path(c,[-w-11,0,-w+10,-24,w-10,-24,w+11,0,w-10,24,-w+10,24],bg,"#e7b192",1.4);
  path(c,[-w-4,0,-w+13,-20,w-13,-20,w+4,0,w-13,20,-w+13,20],null,"#ff829466",1);
  for(const s of [-1,1])gem(s*(w-3),0,7,"#ff4054");
  if(psPad()){
    const left=-label.length*(narrow?6:7)-12;
    faceButton("cross",left,0,13);
    text(label,18,1,narrow?15:17,ivory,"center",2.5);
  }else text(label,1,1,narrow?15:17,ivory,"center",2.5);
  c.restore();
}
function controls(w,y,mode){
  const keys=mode==="touch"?[["L","Move"],["R","Aim & fire"]]:mode==="settings"?
    [[psPad()?"CREATE":"BACK",muted?"Sound off":"Sound on"],
      ...(actuator()?[[psPad()?"square":"X",controller.rumble?"Vibration on":"Vibration off"]]:[]),
      [psPad()?"circle":"B","Resume"]]:
    mode==="pad"?[["L","Move"],["R","Aim & fire"],[psPad()?"circle":"B","Auto-fire"],
      [psPad()?"L2":"LT","Dash"],[psPad()?"R2":"RT","Slash"],[psPad()?"triangle":"Y","Wrath"]]:
    [["WASD","Move"],["LMB","Aim & fire"],["SPACE","Dash"],["RMB","Slash"],["Q","Wrath"]];
  const c=ctx;
  const sizes=keys.map(([k,l])=>[k===k.toLowerCase()?24:k.length*8.4+15,l.length*7.5+7]);
  const total=sizes.reduce((a,[b,d])=>a+b+d+35,0)-27;
  c.save();c.translate(w/2,y);const f=min(1,(w-18)/total);c.scale(f,f);
  let x=-total/2;
  keys.forEach(([key,label],i)=>{
    const [a,b]=sizes[i];
    if(key===key.toLowerCase())faceButton(key,x+a/2,0);
    else{
      if(mode==="pad"&&key.length===1)disk(c,x+a/2,0,12,"#16141de6","#cdbdaa",1.5);
      else{
        c.fillStyle="#16141de6";c.fillRect(x,-11,a,22);
        c.strokeStyle="#cdbdaa8c";c.lineWidth=1;c.strokeRect(x,-11,a,22);
      }
      text(key,x+a/2,1,12,"#fff2e1","center",1,"Arial",true);
    }
    text(label,x+a+9,.6,15,"#eee1d5","left",.1,"Arial");
    x+=a+b+35;
  });
  c.restore();
}
function lowerHUD(w,h){
  const y=h-38;
  // Point to stragglers when the visible part of the arena is empty.
  const scale=zoom/ui;
  const visible=enemies.some(e=>abs(e.x-camX)*scale<w/2&&abs(e.y*Y-32-camY)*scale<h/2);
  if(!visible||enemies.length<=3)for(const e of enemies){
    const dx=(e.x-camX)*scale,dy=(e.y*Y-32-camY)*scale;
    if(abs(dx)<w/2&&abs(dy)<h/2)continue;
    const k=min((w/2-25)/abs(dx),(h/2-93)/abs(dy));
    ctx.save();ctx.translate(w/2+dx*k,h/2+dy*k);ctx.rotate(atan2(dy,dx));
    path(ctx,[10,0,-7,-7,-3,0,-7,7],"#ff2448","#ffd2a2");ctx.restore();
  }
  for(let i=0;i<3;i++){
    const x=w*.5+(i-1)*49,amount=clamp(hero.charge-i);
    path(ctx,[x-23,y-5,x+18,y-5,x+24,y,x+18,y+5,x-23,y+5,x-18,y],"#14101a","#e3ceb5",1);
    if(amount>0)path(ctx,[x-20,y-3,x-20+amount*37,y-3,x-15+amount*37,y,x-20+amount*37,y+3,x-20,y+3,x-16,y],"#f7ebda");
  }
  if(!touchMode){
    text(padActive?(psPad()?"L2  DASH":"LT  DASH"):"DASH",w/2,y+18,10,"#efe1d4","center",2);
    for(const [i,label,key,f] of [[-1,"SLASH",psPad()?"R2":padActive?"RT":"RMB",1-hero.slash/1.08],[1,"WRATH",padActive?"Y":"Q",hero.wrath/100]]){
      const x=w/2+i*140;
      text(label,x,y,13,f>=1?ivory:"#c0aab7","center",1.3);
      if(psPad()&&i===1)faceButton("triangle",x,y+20,9);
      else text(key,x,y+18,10,sand,"center",1.4);
      path(ctx,[x-27,y-14,x+27,y-14],null,"#231728",3);
      path(ctx,[x-27,y-14,x-27+54*f,y-14],null,i===1?"#dc9fff":"#82fce8",2);
      if(f>=1)glow(x,y,34,i===1?"#ba61ff85":"#67ffea3f");
    }
  }
  if(combo>1){
    const x=w-(w<700?75:95),cy=145;
    halo(ctx,x,cy,78,"#0d0515dc");glow(x,cy,54,"#f00c3d63");
    ctx.beginPath();ctx.arc(x,cy,46,-PI*.95,-PI*.95+PI*1.9*streak/3.4);
    ctx.strokeStyle=ruby;ctx.lineWidth=2.5;ctx.stroke();
    text(String(combo),x,cy-5,41,"#fff5e4");
    text("×"+multiplier().toFixed(1),x,cy+22,16,ivory,"center",1);
    text("COMBO",x,cy+62,12,ivory,"center",2);
  }
  if(banner>0){
    ctx.save();ctx.globalAlpha=clamp(banner*2);
    text(message,w/2,w<703?157:116,21,ivory,"center",3);ctx.restore();
  }else if(hero.wrath>=100){
    text("WRATH READY",w/2,h-80,14,"#f3c9ff","center",2);
  }
}
function drawMenu(w,h){
  const pause=state==="paused",victory=state==="won",x=w/2,y=h/2;
  ctx.fillStyle="#060411bf";ctx.fillRect(0,0,w,h);
  const f=clamp(h/650,.6,1);
  text("A S H E N   V O W",x,y-167*f,16,sand,"center",2.7);
  for(const s of [-1,1])wing(x+103*s,y-167*f,.88,s);
  text(pause?"PAUSED":victory?"VOW FULFILLED":"FALLEN",x,y-107*f,44*f,ivory,"center",4);
  if(pause){
    text("Wave "+roman[wave-1]+"     ·     "+kills+" kills     ·     "+score.toLocaleString()+" points",x,y-45*f,19);
    controls(w,y+8*f,touchMode?"touch":padActive?"pad":"mouse");
    if(controller.lost)text("Controller disconnected · Reconnect to resume",x,y+53*f,16,"#ffb692");
    else if(padActive)controls(w,y+52*f,"settings");
  }else{
    const rank=victory?(score>64000?"S":score>49000?"A":"B"):wave>=4?"C":"D";
    text("Rank "+rank+"     ·     Wave "+roman[wave-1]+"     ·     "+kills+" kills     ·     "+floor(elapsed/60)+":"+String(floor(elapsed)%60).padStart(2,"0"),x,y-50*f,18);
    text(score.toLocaleString()+"  POINTS",x,y-3*f,26,ivory,"center",2);
    text((bonus?"Bonus "+bonus.toLocaleString()+"    ·    ":"")+"Best combo "+bestCombo+"    ·    High score "+best.toLocaleString(),x,y+36*f,16,sand);
  }
  if(pause&&padActive){
    for(const [id,label,dy] of [["resume","RESUME",112],["restart","RESTART RUN",185]]){
      const center=y+dy*f;
      if(controller.choice===id)actionButton(id,label,x,center);
      else{
        button(id,x,center,270,40);
        text(label,x,center,15,sand,"center",2);
      }
    }
    text("D-pad or left stick to select",x,y+242*f,14,sand);
  }else if(pause){
    actionButton("resume","RESUME",x,y+110*f);
    const over=button("restart",x,y+176*f,182,38);
    text("RESTART RUN",x,y+176*f,14,over?ivory:sand,"center",2);
  }else actionButton("restart","PLAY AGAIN",x,y+110*f);
}
function drawHUD(){
  const c=ctx,w=width/ui,h=height/ui;
  c.save();c.scale(ui,ui);
  buttons.length=0;
  if(state==="ready"||state==="playing"){
    topHUD(w,w<855);
    if(state==="ready"){
      if(padActive)text(psPad()?"PLAYSTATION CONTROLLER":"GAMEPAD CONNECTED",w/2,h-149,12,ivory,"center",2);
      else if(!touchMode&&navigator.getGamepads){
        text("DualSense",w/2-22,h-149,14,ivory,"right",.5,"Arial");
        faceButton("cross",w/2,h-150,10);
        text("to start",w/2+22,h-149,14,ivory,"left",.5,"Arial");
      }
      actionButton("start",touchMode?"TAP TO BEGIN":psPad()?"BEGIN":padActive?"PRESS A TO BEGIN":"CLICK TO BEGIN",w/2,h-104,w<600);
      controls(w,h-41,touchMode?"touch":padActive?"pad":"mouse");
    }else{
      lowerHUD(w,h);
      if(touchMode)drawTouch(w,h);
      if(!touchMode&&!padActive&&pointer.known){
        const x=pointer.x/ui,y=pointer.y/ui;
        for(let i=0;i<4;i++){
          const a=i*PI/2;
          const p=[x+cos(a)*6,y+sin(a)*6,x+cos(a)*15,y+sin(a)*15];
          path(c,p,null,"#1a0311dd",3.6);path(c,p,null,"#fff0d4",1.5);
        }
        disk(c,x,y,2,ruby);
      }
    }
  }else drawMenu(w,h);
  canvas.style.cursor=padActive?"none":buttons.some(b=>hover(b,pointer.x,pointer.y))?"pointer":state==="playing"?"none":"default";
  c.restore();
}
