
/* View and effects are read-only consumers of the match. The same renderer drives local play and replays. */
(function(B) {
'use strict';
const {CAST:C, STAGES, ATLAS,INPUT:K,clamp,sign}=B;
const TAU=Math.PI*2, ui='"Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
const ease=x=>1-(1-x)**3;
const poly=(c,points,fill,line,w=1)=>{
  c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke();}
};
const oval=(c,x,y,rx,ry,fill,line,w=1)=>{
  c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke();}
};
const arc=(c,x,y,r,a,b,color,w)=>{c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();};
const stripe=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
const box=(c,x,y,w,h,r,fill,line,sw=2)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(line){c.lineWidth=sw;c.strokeStyle=line;c.stroke();}
};
const txt=(c,s,x,y,font,color='#fff',align='center',line='',w=4)=>{
  c.font=font;c.textAlign=align;c.textBaseline='middle';
  if(line){c.strokeStyle=line;c.lineWidth=w;c.strokeText(s,x,y);}
  c.fillStyle=color;c.fillText(s,x,y);
};
function star(c,x,y,r,col,n=4,ratio=.33,turn=0) {
  const pts=[];for(let i=0;i<n*2;i++){const a=Math.PI*i/n+turn,b=r*(i%2?ratio:1);pts.push(x+b*Math.cos(a),y+b*Math.sin(a));}poly(c,pts,col);
}
function grad(c,x,y,x1,y1,...colors){const g=c.createLinearGradient(x,y,x1,y1);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;}
function glow(c,x,y,r,col,strength=1) {
  c.save();c.globalAlpha*=strength;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');stripe(c,x-r,y-r,r*2,r*2,g);c.restore();
}
const characterTag=(a,f)=>f.human?('P'+(f.controller+1)):(a.fighters.length>2||a.mode==='watch'?('AI '+(f.i+1)):'CPU');
function extraStageWorld(v,a){
 const c=v.c,s=a.stage,base=a.pads[0];
 if(s.key==='lifts'){
    for(let i=1;i<=2;i++){
      const p=a.pads[i],x=(p.x1+p.x2)/2;c.save();
      stripe(c,x-20,265,40,base.y-265,'#17283f80');
      stripe(c,x-16,272,3,base.y-272,'#97c9ec');stripe(c,x+13,272,3,base.y-272,'#97c9ec');
      for(let y=284;y<base.y;y+=22)stripe(c,x-15,y,29,2,'#91adea70');
      oval(c,x,280,8,8,p.dy>0?'#ffcf82':'#9cf6ff','#132245',2);
      oval(c,x,base.y-16,8,8,p.dy<0?'#ffcf82':'#9cf6ff','#132245',2);
      c.restore();
    }
 }
 for(const [l,r,t,b] of s.walls||[]){
   const w=r-l,h=b-t;
   box(c,l,t,w,h+17,6,grad(c,l,t,r,b,'#6c9f97','#395365','#22374a'),'#122336',4);
   stripe(c,l+7,t+9,5,h-12,'#94e8d0');
   for(let y=t+27;y<b-8;y+=32){
     stripe(c,l+17,y,w-25,2,'#aadeca98');stripe(c,l+44,y-18,2,19,'#91beb579');
   }
   poly(c,[l+12,b-28,r-12,b-28,r-12,b-14,l+12,b-14],'#293641','#14283b',1);
   for(let x=l+15;x+11<r-11;x+=15)poly(c,[x,b-25,x+6,b-25,x+11,b-18,x+5,b-18],'#f4d582');
 }
 if(!s.fire)return;
 const z=a.stageHazard,y=base.y,fire=s.fire;
 for(const [l,r] of fire.lanes){
    const live=z?.lane?.[0]===l&&z.phase==='active',warn=z?.lane?.[0]===l&&z.phase==='warning';
    box(c,l,y-24,r-l,23,6,live?'#b24b30':warn?'#81552d':'#322c45',live?'#ffbb69':warn?'#ffcf77':'#775667',2.6);
    for(let x=l+13;x<r-12;x+=21)box(c,x,y-17,12,7,2,live?'#fff0a2':warn?'#ffca55':'#875d76');
    if(warn){
      stripe(c,l,y-fire.height,r-l,fire.height,'#ed734821');
      c.save();c.setLineDash([11,7]);c.strokeStyle='#ffd080';c.lineWidth=2;c.strokeRect(l,y-fire.height,r-l,fire.height-1);c.restore();
      const x=(l+r)/2;
      box(c,x-93,y-fire.height-38,186,27,8,'#332444ed','#ffc879',2);
      txt(c,'喷火预警 '+(z.left/60).toFixed(1)+'s',x,y-fire.height-24,'800 16px '+ui,'#ffde96');
    }
    if(live){
      const top=y-fire.height;
      stripe(c,l,top,r-l,fire.height,grad(c,0,top,0,y,'#ff5a4466','#ffad4966','#ffd270dc'));
      c.save();c.beginPath();c.rect(l,top,r-l,fire.height);c.clip();
      for(let x=l+9,i=0;x<r+17;x+=23,i++){
        const jitter=v.reduced?0:Math.sin(a.time*.24+i*1.7)*8;
        poly(c,[x-17,y,x-11,y-54,x-9+jitter,y-90-i%3*9,x+1,y-68,x+9+jitter,y-110,x+20,y-57,x+17,y],i%2?'#ff814ca8':'#ffb45dc4');
        poly(c,[x-6,y,x-1,y-52,x+6+jitter,y-76,x+14,y-45,x+12,y],'#fff09ea5');
      }
      c.restore();
      const x=(l+r)/2;
      box(c,x-57,top-37,114,26,8,'#61334b','#ffd28f',2);
      txt(c,'正在喷发',x,top-23,'800 16px '+ui,'#fff0c6');
    }
 }
 const [p,q]=fire.lanes;
 stripe(c,p[1]+10,y-8,q[0]-p[1]-20,5,'#8fedc0');
 txt(c,a.motion?'安全带':'机关关闭',(p[1]+q[0])/2,y-22,'800 15px '+ui,'#abf7d4');
}

class View {
  constructor(canvas,imgs) {
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.imgs=imgs;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effects=[];this.cam={x:640,y:360,z:1};this.hud=[];this.shake=0;this.dash=[];
    this.drawn=[];this.stageLayer=null;this.lastStage=null;this.message=null;this.debug=false;this.touch=false;this.flash=0;this.tick=0;
  }
  reset(a) {
    this.cam={x:640,y:360,z:1};this.effects=[];this.hud=a.fighters.map(f=>({pct:f.pct,kick:0,lives:f.lives}));
    this.message=null;this.dash=[];this.shake=0;this.flash=0;this.tick=0;this.cut=null;
  }
  event(e){
    const fx=(life,extra={})=>this.effects.push({...e,life,max:life,...extra});
    switch(e.type){
      case 'hit': {
        const big=e.n>18||e.superHit, count=big?18:8;
        this.shake=Math.max(this.shake,Math.min(15,e.n*.48));this.hud[e.target].kick=11;
        if(big)this.flash=3;
        fx(big?17:13);
        for(let i=0;i<count;i++) {
          const a=i*2.399+e.x,v=(2+Math.random()*10)*(big?1.4:1);
          fx(12+Math.floor(Math.random()*14),{type:'spark',vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:3+Math.random()*6});
        }
        if(e.multi>=2)this.message={s:e.multi+' 连击',life:33,id:e.id};
        break;
      }
      case 'ko':
        this.shake=15;this.flash=3;
        fx(37);this.message={s:C[e.id].name+' 出界！',life:52,id:e.id};break;
      case 'burst':this.cut={id:e.id,life:40,face:e.face};break;
      case 'nova':fx(26);this.shake=10;break;
      case 'swing':if(e.move!=='grab')fx(10);break;
      case 'jump':case 'bounce':case 'land':case 'dust':case 'slam':case 'ledge':case 'evade':case 'charge':case 'rise':fx(e.type==='slam'?25:14);break;
      case 'palm':case 'boost':case 'warp':fx(14);break;
      case 'counter':case 'parry':case 'break':case 'grab':case 'guard':
        fx(17);if(['counter','parry','break'].includes(e.type))this.message={s:{counter:'反制！',parry:'精准防御',break:'破盾！'}[e.type],life:35,id:e.id};break;
      case 'flameHit':this.hud[e.actor].kick=10;this.shake=Math.max(this.shake,4);break;
      case 'spawn':fx(30);break;
    }
  }
  advance(a){
    this.tick++;
    if(this.message&&!--this.message.life)this.message=null;
    if(this.cut&&!--this.cut.life)this.cut=null;
    if(this.flash>0)this.flash--;
    this.shake*=.78;
    this.effects=this.effects.filter(e=>--e.life>0);
    this.dash=this.dash.filter(s=>--s.life>0);
    const live=a.fighters.filter(B.active);
    if(!live.length)return;
    for(const f of live) {
      const h=this.hud[f.i];h.pct=f.pct;h.kick=Math.max(0,h.kick-1);h.lives=f.lives;
      if(!this.reduced&&((Math.abs(f.vx)>9||Math.abs(f.vy)>14)&&!f.freeze||f.stun&&f.stun>22)&&this.tick%2===0){
        const pose=this.pose(f);
        this.dash.push({...pose,id:f.id,face:f.face,x:f.x,y:f.y,life:8,speed:Math.hypot(f.vx,f.vy)});
      }
    }
    const l=Math.min(...live.map(f=>f.x)),r=Math.max(...live.map(f=>f.x));
    const t=Math.min(...live.map(f=>f.y-138)),b=Math.max(a.pads[0].y+72,...live.map(f=>f.y+42));
    const size=clamp(Math.min(1280/(r-l+370),720/(b-t+124)),.76,1.20);
    const targetZoom=a.count>0||this.reduced?1:size*(1+.26*a.loot.zoom),cam=this.cam;
    cam.z+=(targetZoom-cam.z)*.065;
    const tx=clamp((l+r)/2,480,800),ty=clamp((t+b)/2+12,265,420);
    cam.x+=((a.count||this.reduced?640:tx+a.loot.pan*.64)-cam.x)*.083;
    cam.y+=((a.count||this.reduced?360:ty)-cam.y)*.084;
  }
  pose(f) {
    const t=f.age;
    let frame=0,dx=0,dy=0,rot=0,sx=1,sy=1;
    const a=f.move,m=a?.def;
    if(f.stun||f.held>=0||f.dizzy){
      frame=8;rot=f.held>=0?-.13:clamp(f.vx*f.face*.024,-.50,.45);
      if(f.dizzy){frame=4;rot=.07*Math.sin(t*.2);}
      if(f.freeze){sx=.93;sy=1.04;}
    }else if(f.hang){frame=7;dy=-5;dx=-10;rot=-.16;}
    else if(f.roll){frame=f.floor>=0?4:3;rot=f.rollFace?TAU*(19-f.roll)/19*f.face*f.rollFace:.04;sy=.83;}
    else if(f.charging||f.shield||f.holding>=0){
      frame=f.holding>=0?5:4;sx=1.02;sy=.98;dx=f.charging?-6+Math.sin(t*2.6)*1.4:0;
    }else if(f.hand?.hammer){
      return B.hammerArc(f).pose;
    }else if(a) {
      const r=a.t-m.start, p=clamp(r/m.active,0,1);
      if(r<0){frame=4;dx=-7*(a.t/m.start);sy=.96;}
      else if(r<=m.active+3){
        frame=m.rise||m.id==='upHeavy'||m.id==='uplight'||m.id==='upAir'?7:
          ['jab3','lowlight','lowHeavy','backAir','downAir','frontAir','neutralAir','airHeavy'].includes(m.id)?6:
          m.drop||m.counter?4:m.super?7:5;
        sx=1.04+.12*Math.sin(Math.PI*p);dx=4+Math.sin(p*Math.PI)*5;
        if(m.id==='downAir')rot=1.15;
        if(m.id==='backAir'){sx=-sx;dx=-7;}
        if(m.id==='lowlight'||m.id==='lowHeavy'){sy=.77;rot=.18;}
        if(m.id==='neutralAir')rot=TAU*p;
        if(m.drive)rot=.15;
      }else{
        frame=f.floor>=0?(r<m.active+9?4:0):3;
        sy=.96+.04*clamp((r-m.active)/m.lag,0,1);
      }
    }else if(f.floor<0){frame=f.vy<-8?7:3;rot=clamp(f.vx*f.face*.022,-.19,.15);if(f.fastFall)sy=1.10;}
    else if(f.justLanded){frame=4;sy=.89+.1*(1-f.justLanded/6);sx=1.10;}
    else if(f.input&K.down){frame=4;sy=.93;}
    else if(Math.abs(f.vx)>1.2){frame=1+Math.floor(t/6)%2;dy=-Math.abs(Math.sin(t/6*Math.PI))*5;rot=.035;}
    else {sy=1+Math.sin(t*.097+f.id)*.017;sx=1-.012*Math.sin(t*.097+f.id);rot=.014*Math.sin(t*.08);}
    if(C[f.id].kit===1&&frame===6)frame=5;
    if(C[f.id].kit===1&&m?.id==='hook'&&a.t>=m.start)frame=7;
    if(C[f.id].variant!=='demo'&&(!C[f.id].trial||C[f.id].poseCount>1)){
      if(!a&&frame===7&&!f.hang)frame=3;
      if(m&&a.t>=m.start&&a.t<=m.start+m.active+3&&!f.stun&&!f.dizzy&&f.held<0){
        if(m.shot||m.marker||m.drive||m.drop||m.rise||m.counter||m.super||['meteor','hook','riposte'].includes(m.id))frame=7;
        else if(frame===7)frame=5;
      }
    }
    return {frame,dx,dy,rot,sx,sy};
  }
  // Color the actual animated atlas cell. The opaque level and the other fighters
  // never enter the mask; all operations are clipped to this pose's real alpha.
  prismSkin(c,id,u,v,w,h,dx,dy,dw,dh,remaining){
    if(!this.prism){
      const make=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=298;return canvas.getContext('2d')};
      this.prism={rim:make(),coat:make()};
    }
    const {rim,coat}=this.prism,im=this.imgs['motion'+id],light=this.reduced;
    const t=light?62:300-remaining;
    // Two gentle pulses in the last second; no hard cuts, no flashing in reduced motion.
    const fade=remaining<56?clamp(.24+remaining*.014+(light?0:.18*Math.sin((56-remaining)*.224)),.16,1):1;
    const hue=light?45:(t*4.25+18)%360;
    const spectrum=light?['#fff6b2','#ffd250','#fff8bc']:Array.from({length:6},(_,i)=>'hsl('+((hue+i*57)%360)+' 100% 66%)');
    const bands=(dst,reverse)=>{
      const g=dst.createLinearGradient(0,0,reverse?w:-w*.15,h);
      spectrum.forEach((col,i)=>g.addColorStop(i/(spectrum.length-1),col));return g
    };
    for(const ctx of [rim,coat]){
      if(w>ctx.canvas.width)ctx.canvas.width=w;
      if(h>ctx.canvas.height)ctx.canvas.height=h;
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(im,u,v,w,h,0,0,w,h);
    }
    rim.globalCompositeOperation='source-in';rim.fillStyle=bands(rim,true);rim.fillRect(0,0,w,h);
    coat.globalCompositeOperation='source-atop';
    // Keep the original linework under the iridescent tint.
    coat.fillStyle=bands(coat,false);coat.globalAlpha=.56*fade;coat.fillRect(0,0,w,h);
    const q=light?.64:(t%69/69)*1.8-.35;
    const glint=coat.createLinearGradient(.28*w,h*(q-.19),.43*w,h*(q+.17));
    glint.addColorStop(0,'#ffffff00');glint.addColorStop(.47,'#fffff4f2');glint.addColorStop(.62,'#ffffffa1');glint.addColorStop(1,'#ffffff00');
    coat.globalAlpha=.84*fade;coat.fillStyle=glint;coat.fillRect(0,0,w,h);
    c.save();c.globalAlpha*=fade;
    const dist=light?3.15:3.9+.58*Math.sin(t*.10);
    for(let k=0;k<12;k++){
     const a=k*TAU/12;c.drawImage(rim.canvas,0,0,w,h,dx+dist*Math.cos(a),dy+dist*Math.sin(a),dw,dh);
    }
    rim.globalCompositeOperation='source-in';rim.fillStyle='#ffffdd';rim.fillRect(0,0,w,h);
    for(let k=0;k<7;k++){
      const a=k*TAU/7;c.drawImage(rim.canvas,0,0,w,h,dx+1.55*Math.cos(a),dy+1.55*Math.sin(a),dw,dh);
    }
    c.restore();c.drawImage(coat.canvas,0,0,w,h,dx,dy,dw,dh);
  }
  sprite(c,id,frame,face,x,y,dx=0,dy=0,rot=0,sx=1,sy=1,alpha=1,prism=0){
    const [u,v,w,h,pivot,H]=ATLAS[id][frame],width=w/h*H;
    c.save();c.globalAlpha*=alpha;c.translate(x+face*dx,y+dy-H*.50*sy);c.scale(face,1);c.rotate(rot);c.scale(sx,sy);
    if(prism)this.prismSkin(c,id,u,v,w,h,-width*pivot,-H*.5,width,H,prism);
    else c.drawImage(this.imgs['motion'+id],u,v,w,h,-width*pivot,-H*.5,width,H);
    c.restore();
  }
  background(stage) {
    const c=this.c,t=this.tick,night=stage.key==='night';
    const w=1408+48*(this.cam.z-1),h=w*9/16;
    c.drawImage(this.imgs[stage.key],640-w/2-(this.cam.x-640)*.16,360-h/2-(this.cam.y-360)*.12,w,h);
    if(!this.reduced){
      for(let i=0;i<27;i++){
        const x=(i*271.25+158+28*Math.sin(i+t*.014)+(night?0:t*(.10+i%3*.12)))%1320-20;
        const y=750-((i*82.12+t*(.22+i%6*.17))%788);
        c.globalAlpha=.22+.18*Math.sin(t*.038+i);
        if(night)oval(c,x,y,2+i%6,2+i%6,null,'#d9ffff',1.4);
        else star(c,x,y,1.8+i%5,'#ffffff');
      }
      c.globalAlpha=1;
    }
    stripe(c,0,0,1280,720,grad(c,0,505,0,725,'#10244800','#10244809','#0b143b75'));
  }
  pad(p,stage,main) {
    const c=this.c,w=p.x2-p.x1,t=this.tick,accent=stage.accent,edge=stage.edge,shade=stage.shade;
    c.save();c.translate(p.x1,p.y);c.lineJoin='round';
    if(main) {
      for(const x of [105,w-105]){
        const dy=5*Math.sin(t*.11+x);
        glow(c,x,105,76,accent,.8);
        poly(c,[x-30,84,x+30,84,x+18,117+dy,x,145+dy,x-19,117+dy],grad(c,0,84,0,145,'#ffffff',accent+'d0',accent+'00'));
        poly(c,[x-54,36,x+54,36,x+44,81,x+33,93,x-33,93,x-44,81],grad(c,x-54,0,x+54,0,shade,'#d1e5ff','#4e649d',shade),'#122853',4);
        for(let j=0;j<3;j++)stripe(c,x-36,63+9*j,72,4,'#162751');
        stripe(c,x-32,86,64,6,accent);
      }
      poly(c,[6,12,w-6,12,w-14,43,w-153,68,w-241,69,w-296,91,w/2+70,91,w/2+40,107,w/2-40,107,w/2-70,91,296,91,241,69,153,68,14,43],grad(c,0,12,0,100,'#304b79','#112346','#273457'),'#102245',4);
      for(const side of [1,-1]){
        c.save();c.translate(side>0?0:w,0);c.scale(side,1);
        poly(c,[10,25,183,30,215,62,126,62,18,42],grad(c,0,25,0,67,'#e3f4ff','#8badde','#6578a4'),'#203258',3);
        poly(c,[23,30,130,35,148,51,55,44],shade);
        for(let j=0;j<5;j++)poly(c,[157+j*21,34,171+j*21,34,192+j*21,56,178+j*21,56],j%2===0?edge:'#243565');
        poly(c,[245,36,w/2-80,36,w/2-43,77,305,77],shade);
        poly(c,[273,46,w/2-93,46,w/2-77,62,301,62],accent);
        for(let j=0;j<7;j++)stripe(c,289+j*15,50,8,7,(j+(t/6|0))%7===1?'#ffffff':'#10244563');
        c.restore();
      }
      poly(c,[w/2-58,31,w/2,20,w/2+58,31,w/2+37,75,w/2,92,w/2-37,75],'#112348','#d1f1ff',3);
      star(c,w/2,55,27,accent,4,.5);star(c,w/2,55,16,'#ffffff',4,.53);
    } else {
      poly(c,[4,0,w-4,0,w-23,27,w-58,31,w/2+22,31,w/2+11,40,w/2-11,40,w/2-22,31,58,31,23,27],grad(c,0,0,0,39,shade,'#0e1d49'),'#182851',3);
      for(const x of [42,w-42]){
        glow(c,x,29,31,accent,.65);stripe(c,x-17,22,34,5,accent);
      }
      star(c,w/2,25,8,edge,4,.43);
    }
    poly(c,[0,0,17,-8,w-17,-8,w,0,w,15,w-14,24,14,24,0,15],grad(c,0,-8,0,24,'#fff8de','#ecf9ff','#7397c8'), '#162954',3.5);
    poly(c,[3,1,w-3,1,w-13,9,13,9],accent);
    stripe(c,16,-4,w-32,5,'#ffffff');
    for(let x=29;x<w-22;x+=main?49:27)poly(c,[x,13,x+13,13,x+7,18,x-6,18],'#2942659a');
    for(let side of [0,1]){
      c.save();if(side){c.translate(w,0);c.scale(-1,1);}
      poly(c,[1,0,15,-8,46,-8,30,9,29,20,13,22,1,13],edge,'#19305b',2);
      poly(c,[8,2,15,-4,31,-4,26,2],'#fff');c.restore();
    }
    c.restore();
  }
  fighter(a,f){
    const c=this.c,h=C[f.id],won=a.done&&a.winner===f.i&&h.variant!=='demo',
          {frame,dx,dy,rot,sx,sy}=won?{frame:9,dx:0,dy:0,rot:0,sx:1,sy:1}:this.pose(f);
    let blink=f.inv>0&&!f.roll&&!f.hang&&!f.move?.def.super&&f.age%7<3;
    if(f.power===100)glow(c,f.x,f.y-61,83,h.color,.35+.18*Math.sin(this.tick*.17));
    if(f.resonance){for(let i=0;i<3;i++){let o=f.age*.061+i*2.094;star(c,f.x+Math.cos(o)*48,f.y-57+Math.sin(o)*21,7,h.light,4,.4,o);}}
    if(f.charging) {
      c.save();c.translate(f.x,f.y-48);
      for(let i=0;i<3;i++)arc(c,0,0,51+f.charge*.4,i*2.1+f.age*.20,i*2.1+f.age*.20+1.4,h.light,3);
      c.restore();
    }
    this.sprite(c,f.id,frame,f.face,f.x,f.y,dx,dy,rot,sx*f.scale,sy*f.scale,blink&&!f.buff.veil?.58:1,f.buff.veil);
    this.drawn[f.i]=frame;
    if(f.hurt>3)glow(c,f.x,f.y-57,57,'#fff8f3',.76);
    if(f.shield||f.move?.def.counter){
      const r=(f.shield?46+f.guard*.27:74)*f.scale,x=f.x,y=f.y-55*f.scale;
      const g=c.createRadialGradient(x,y,r*.2,x,y,r);g.addColorStop(0,h.color+'00');g.addColorStop(.82,h.color+'52');g.addColorStop(1,h.color+'ce');
      oval(c,x,y,r,r,g,h.light,2.5);arc(c,x,y,r-7,3.48,4.62,'#ffffff',3);
      if(f.shield){box(c,x-32,y+43,64,6,2,'#172e49');box(c,x-31,y+44,62*f.guard/100,4,2,f.guard<30?'#ff5f70':h.light);}
    }
    if(f.dizzy)for(let i=0;i<3;i++)star(c,f.x+Math.sin(f.age*.11+i*2.09)*37,f.y-104+Math.cos(f.age*.11+i*2.09)*6,8,'#ffe352',5,.45);
    if(this.debug){
      oval(c,f.x,f.y-56*f.scale,33*f.scale,57*f.scale,'#00ff0033','#39ff51',1.3);
      if(f.move&&f.move.def.r>0){const b=a.box(f);oval(c,b.x,b.y,b.r,b.r,'#ff000033','#ff3954',1.2);}
    }
  }
  marker(a,f){
    const c=this.c,h=C[f.id],cy=f.y-141*Math.max(.85,f.scale);
    c.save();c.translate(f.x,cy);c.scale(1/this.cam.z,1/this.cam.z);
    const tag=characterTag(a,f);const w=tag.length>3?30:22;
    if(f.buff.veil){
      const n=f.buff.veil;
      box(c,-41,-39,82,21,6,'#1b2150f0','#ffe76d',1.7);
      txt(c,'★ 无敌 '+(n/60).toFixed(1)+'s',0,-28,'900 13px '+ui,n<=60?'#ffb678':'#fff89a');
      box(c,-38,-19,76*n/300,2.6,1,'#ffeb69');
    }
    box(c,-w,-13,2*w,23,6,'#0b1944f0',h.color,2);
    txt(c,tag,0,-1,'italic 900 15px '+ui,'#ffffff');poly(c,[-7,12,7,12,0,19],h.color);
    if(f.floor<0&&!f.hang){if(f.jumps)oval(c,-w-7,-2,3.5,3.5,'#ffffff','#292a5b',1);if(f.airRise)star(c,w+8,-2,6,h.light);}
    c.restore();
  }
  shot(s){
    const c=this.c,h=C[s.id],r=s.r,t=s.max-s.life;
    c.save();c.translate(s.x,s.y);c.scale(s.face,1);
    glow(c,0,0,r*1.85,h.color,.89);
    if(s.type==='rail'){
      const q=s.m.boost?1.2:1;c.scale(q,q);
      for(const edge of [-1,1])
       poly(c,[-87,12*edge,-26,4*edge,-2,7*edge,18,0,5,13*edge,-16,10*edge],grad(c,-87,0,9,0,h.color+'00',h.color,h.light));
      poly(c,[-68,2,-17,-5,-15,-2,21,0,-25,5,-20,1],h.light);
      for(let i=0;i<2;i++)star(c,-11-i*28,Math.sin(t*.42+i)*10,6-i,h.color,4,.44,.56);
    }else if(s.type==='crescent'){
      c.rotate(Math.atan2(s.vy,Math.abs(s.vx)));
      for(const [sweep,radius,w,col] of [[1.42,23,8,h.ink],[1.28,22,5.8,h.light],[1.13,14,2,h.color]])arc(c,-12,0,radius,-sweep,sweep,col,w);
      for(let i=0;i<4;i++)star(c,-15-i*9,Math.sin(t*.32+i)*15,6-i,h.light,4,.28,.4*i);
    }else if(s.type==='fan'){
      c.rotate(Math.atan2(s.vy,Math.abs(s.vx)));
      poly(c,[-24,-12,22,0,-12,3],h.light,h.ink,2);
      poly(c,[-12,2,22,0,-20,14,-15,6],h.color,h.ink,1.7);
      poly(c,[-10,2,-6,10,9,1],h.ink);
    }else if(s.type==='rift'){
      if(s.floor<0)c.rotate(t*.17);
      for(let i=2;i>=0;i--){
        const z=21-i*5,x=-i*15;
        poly(c,[x-z,20,x+1,-z,x+z,-z-9,x+z*.45,20],i?h.ink:h.color,h.light,2.3);
        poly(c,[x,11,x+5,-z+6,x+z-3,-z],h.light)
      }
      if(s.floor>=0)star(c,-8,14,10,h.light,5,.4,t*.17)
    }else if(s.type==='vortex'){
      const q=s.life<=9?1.7:1;
      c.rotate(-t*.1);c.scale(q,q*.92);
      oval(c,0,0,r,r,'#50207886',h.light,2.5);
      for(let i=0;i<3;i++){
        arc(c,0,0,r+i*6,i*2,i*2+1.55,h.color,4);
        star(c,Math.cos(i*2)*r*1.2,Math.sin(i*2)*r*1.2,7,h.light);
      }
      star(c,0,0,21,'#ffffff',4,.34);
    }else if(s.type==='sonar'){
      c.rotate(.16*Math.sin(t*.26));
      for(let i=0;i<3;i++)arc(c,-10*i,0,r+i*1.6,-1.34,1.34,i===0?'#ffffff':h.color,5-i);
      poly(c,[-12,-9,16,0,-12,9,-4,0],h.light,h.ink,2.2);
    }else if(s.type==='loop'){
      c.rotate(.18*Math.sin(t*.22));c.scale(1.35,.8);
      oval(c,0,0,r,r,null,h.color,10);oval(c,0,0,r,r,null,'#fff',3);
      for(let i=0;i<3;i++)star(c,r*Math.cos(t*.27+i*2.09),r*Math.sin(t*.27+i*2.09),7,h.light);
    }else if(s.type==='twin'){
      poly(c,[-54,0,0,-r*.55,8,0,0,r*.55],grad(c,-54,0,5,0,h.color+'00',h.light));
      star(c,0,0,r*1.12,h.color,5,.5,t*.18);star(c,0,0,r*.76,'#ffffff',5,.5,t*.18);
    }else {
      for(let j=0;j<3;j++)oval(c,-r-j*11,Math.sin(t*.22+j)*8,r*.4-j*3,r*.4-j*3,h.light+'9b');
      oval(c,0,0,r,r,h.color+'b5',h.light,2);
      oval(c,-r*.27,-r*.35,r*.32,r*.21,'#ffffff');
      arc(c,0,0,r*.79,.35,1.52,'#ffffff',2.7);
      if(s.type==='mine')star(c,0,0,11+3*Math.sin(t*.24),'#ffe07e',6,.4,t*.05);
    }
    c.restore();
  }
  effect(e) {
    const c=this.c,h=C[e.id],t=e.max-e.life,u=t/e.max,w=1-u;
    c.save();c.translate(e.x,e.y);c.globalAlpha*=Math.min(1,w*2.4);
    if(e.type==='spark'){
      c.translate(e.vx*t*.66,e.vy*t*.66+.086*t*t);c.rotate(Math.atan2(e.vy,e.vx));
      poly(c,[-e.r*2.4,0,0,-e.r*.43,e.r*1.2,0,0,e.r*.43],e.life%3?h.light:'#ffffff');
    }else if(e.type==='hit') {
      let r=(e.n>18?85:59)*(.68+.42*ease(u));
      c.rotate(.33);c.scale(1.15,.95);
      glow(c,0,0,r*1.5,h.color,.72);
      if(u<.68) {
        star(c,0,0,r,h.ink,8,.34,.06);star(c,0,0,r*.90,h.light,8,.32,.06);star(c,0,0,r*.8,'#ffffff',6,.36,.47);
      }
      arc(c,0,0,r*(.5+u),0,TAU,h.light,Math.max(.4,w*4));
    }else if(e.type==='swing'){
      c.scale(e.face,1);
      const up=['rise','upHeavy','uplight','upAir'].includes(e.move),low=['lowlight','lowHeavy','downAir','drop'].includes(e.move);
      const turn=up?-1.23:low?.82:e.move==='backAir'?Math.PI:0;
      c.rotate(turn+u*.7-.43);
      const r=50+20*e.n+ease(u)*19;
      const col=h.color;
      c.globalAlpha*=w;
      for(let i=0;i<3;i++)arc(c,0,0,r-i*8,-1.22+i*.25,.53-i*.10,i===1?'#ffffff':col,(i===1?5:9)*w);
    }else if(['palm','boost','warp'].includes(e.type)){
      c.scale(e.face,1);let r=27+ease(u)*49;
      if(e.type==='palm'){oval(c,r*.45,0,r*.28,r,null,h.light,w*6);oval(c,r*.90,0,r*.25,r*.76,null,h.color,w*5);}
      else for(let i=0;i<6;i++){const a=i*TAU/6;star(c,r*Math.cos(a),r*.84*Math.sin(a),11*w+2,h.light,4,.35,t*.12);}
    }else if(e.type==='nova'){
      const r=181*ease(Math.min(1,u*2));
      glow(c,0,0,120+u*160,h.color,w);
      c.rotate(t*.035);
      for(let i=0;i<12;i++){
        c.rotate(TAU/12);poly(c,[r*.35,4,r*1.30,-3,r*.89,14],i%2?h.light:h.color);
        star(c,r*1.12,0,14*w+3,'#ffffff',4,.24);
      }
      oval(c,0,0,r,r,h.color+'33',h.light,w*10);
    }else if(e.type==='ko'){
      const x=clamp(e.x,0,1280),y=clamp(e.y,-20,740);
      c.translate(x-e.x,y-e.y);
      c.rotate(e.x<0?Math.PI:e.x>1280?0:e.y<0?-Math.PI/2:Math.PI/2);
      const g=grad(c,-610,0,150,0,h.color+'00',h.color,h.light);
      c.scale(1,w*w+.10);
      poly(c,[-610,-8,290,-100,290,100],g);poly(c,[-460,0,350,-34,350,34],'#ffffff');
      for(let i=0;i<11;i++)star(c,-((i*113+t*17)%535),Math.sin(i*2)*128,14+10*Math.sin(i),h.light,4,.24,t*.04);
    }else if(['counter','parry','guard','break','grab','spawn'].includes(e.type)){
      let r=e.type==='spawn'?95:61;
      oval(c,0,0,16+r*ease(u),16+r*ease(u),null,h.light,w*7);
      star(c,0,0,r*w,'#ffffff',4,.20,t*.04);
    }else if(['jump','rise','ledge','slam','bounce','land'].includes(e.type)){
      const r=(14+ease(u)*(e.type==='slam'?120:e.n>1?58:42));
      oval(c,0,0,r,r*.21,null,e.n>1?h.light:'#fffffff0',w*5);
      if(e.type==='rise')poly(c,[-22,-12,0,-135*u,22,-12],grad(c,0,0,0,-110,h.color+'00',h.color));
      for(let j=-1;j<=1;j+=2)star(c,j*r,-18*u,9*w,h.light);
    }else if(e.type==='charge'){
      for(let i=0;i<5;i++)star(c,Math.cos(i*2.81)*78*w,Math.sin(i*2.81)*60*w,6,h.light);
    }else if(e.type==='dust'||e.type==='evade'){
      c.scale(e.face||1,1);c.globalAlpha*=.64*w;
      for(let j=0;j<3;j++)oval(c,u*27+j*8,-u*18-j*2,15-j*3,9-j*2,'#ffffff');
    }
    c.restore();
  }
  ui(a) {
    const c=this.c,watch=a.mode==='watch',train=a.mode==='train';
    const seconds=Math.ceil(Math.max(0,a.limit-a.time)/60);
    const clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    const label=train?'自由练习':a.overtime?'决胜局':clock;
    poly(c,[558,-3,722,-3,702,50,686,57,594,57,578,50],'#14204be8','#ffffffae',2);
    txt(c,label,640,27,'italic 900 '+(train||a.overtime?23:34)+'px '+ui,seconds<20&&!train?'#ffca71':'#ffffff');
    if(a.mode==='watch'){
      box(c,590,61,100,22,11,'#182047d8');
      oval(c,607,72,4,4,'#ff6d90');
      txt(c,'电脑观战',647,73,'800 14px '+ui,'#ffeaff');
    }
    const compact=a.fighters.length>2;
    for(let i=0;i<a.fighters.length;i++){
      const f=a.fighters[i],ch=C[f.id],h=this.hud[i],pos=compact?640+(i-(a.fighters.length-1)*.5)*(a.fighters.length===4?311:358):(this.touch?((i===0)?438:842):((i===0)?325:955));
      c.save();c.translate(pos,651);c.scale(compact?.90:1.09,compact?.9:1.09);
      if(!f.lives)c.globalAlpha=.53;
      poly(c,[-139,-35,-74,-40,-61,-32,143,-32,132,23,118,40,-127,40],ch.ink,'#121b40',5);
      poly(c,[-88,-29,140,-29,127,28,-78,28],grad(c,0,-28,0,26,'#28325d','#141f40'));
      poly(c,[-88,27,127,27,117,37,-94,37],'#0e1334');
      if(f.power>0)poly(c,[-87,29,-87+2.08*f.power,29,-92+2.08*f.power,36,-90,36],f.power===100?'#ffe764':ch.color);
      c.save();c.beginPath();c.arc(-106,-3,45,0,TAU);c.clip();
      stripe(c,-152,-49,92,92,grad(c,-142,-42,-85,33,ch.light,ch.ink));
      const im=this.imgs['hero'+f.id];let hh=159,ww=im.width/im.height*hh;c.drawImage(im,-106-ww*.56,-46,ww,hh);c.restore();
      oval(c,-106,-3,45,45,null,'#101531',5);oval(c,-106,-3,42,42,null,ch.color,3);
      box(c,-135,25,57,20,6,'#131d43',ch.color,1.6);
      txt(c,characterTag(a,f),-106,36,'italic 900 14px '+ui);
      txt(c,ch.name,-50,-13,'900 19px '+ui,ch.color,'left');
      txt(c,ch.ai,-51,-43,'italic 900 15px '+ui,'#ffffff','left','#101a3a',4);
      let stocks=train?0:f.lives;
      for(let j=0;j<(train?0:Math.max(a.lives,f.lives));j++){
        const size=Math.max(a.lives,f.lives)>3?6:8;
        star(c,-45+j*(Math.max(a.lives,f.lives)>3?11:19),12,size,j<stocks?ch.light:'#435274',4,.63,0);
      }
      if(train)txt(c,'∞',-30,11,'bold 24px '+ui);
      c.save();c.translate(69,-2-(h.kick>0?Math.sin(h.kick/11*Math.PI)*5:0));
      const scale=1+.12*h.kick/11;c.scale(scale,scale);
      const pct=Math.floor(f.pct),pc=pct>120?'#ff6977':pct>79?'#ff9869':pct>45?'#ffda74':'#ffffff';
      txt(c,f.lives?String(pct):'OUT',30,0,'italic 1000 '+(f.lives?(pct>99?47:52):34)+'px '+ui,pc,'right','#080f2c',5);
      if(f.lives)txt(c,'%',32,7,'italic 900 21px '+ui,pc,'left','#080f2c',4);c.restore();
      B.cargoHUD(c,f);
      if(f.power===100&&f.lives){
        box(c,-32,-53,135,22,5,'#ffea73','#172044',2);
        txt(c,f.human?(f.controller===0?'O':'6')+'  ·  超频就绪':'超频就绪',35,-42,'900 14px '+ui,'#1f2242');
      }
      c.restore();
    }
    for(const f of a.fighters)if(B.active(f)) {
      const x=640+(f.x-this.cam.x)*this.cam.z,y=360+(f.y-60-this.cam.y)*this.cam.z;
      if(x<-6||x>1286||y<-10||y>745){
        let px=clamp(x,32,1248),py=clamp(y,37,610);
        oval(c,px,py,23,23,'#182353',C[f.id].color,3);
        c.save();c.translate(px,py);c.rotate(Math.atan2(y-py,x-px));poly(c,[19,-8,31,0,19,8],C[f.id].color);c.restore();
        txt(c,characterTag(a,f),px,py+1,'800 13px '+ui);
      }
    }
    if(this.message){
      const s=this.message,tc=C[s.id];
      c.globalAlpha=clamp(s.life/7,0,1);
      txt(c,s.s,640,127,'italic 900 28px '+ui,tc.light,'center','#151a3e',6);c.globalAlpha=1;
    }
    if(a.count>0||a.time<35){
      const text=a.count>0?String(Math.min(3,Math.ceil(a.count/40))):'开战！';
      c.save();c.translate(640,275);
      const strength=a.count>0?(a.count%40)/40:1-a.time/35;
      const n=1+.15*strength**2;c.scale(n,n);
      if(!a.count)c.globalAlpha=clamp((35-a.time)/13,0,1);
      txt(c,text,0,6,'italic 1000 115px '+ui,'#ff5d87','center','#161743',16);
      txt(c,text,0,-2,'italic 1000 115px '+ui,'#fff084','center','#ffffff',4);c.restore();
    }
    if(a.done&&a.winner>=0){const f=a.fighters[a.winner];const h=C[f.id];
      txt(c,h.name+' 获胜！',640,257,'italic 1000 70px '+ui,'#ffec78','center','#151e47',12);
      txt(c,h.ai+'   /   VICTORY',640,322,'italic 900 25px '+ui,h.light,'center','#151e47',6);
    }
    if(this.cut&&!this.reduced&&!a.done){
      const {id,life,face}=this.cut,tc=C[id],im=this.imgs['hero'+id];
      c.save();c.globalAlpha=Math.min(1,life/12);
      c.translate(-30+Math.max(0,life-32)**2*-7,105);c.transform(1,-.045,0,1,0,0);
      poly(c,[0,0,508,0,441,116,0,116],tc.light);
      poly(c,[0,6,483,6,425,110,0,110],grad(c,0,0,410,0,tc.ink,'#111934'));
      c.save();c.beginPath();c.rect(0,0,236,116);c.clip();c.drawImage(im,10,-53,325*im.width/im.height,325);c.restore();
      txt(c,'OVERDRIVE',247,32,'italic 900 19px '+ui,tc.color,'left');
      txt(c,tc.moves[4],246,74,'italic 900 36px '+ui,'#ffffff','left');c.restore();
    }
    if(this.flash&&!this.reduced){stripe(c,0,0,1280,720,'#ffffff'+(this.flash===2?'33':'14'));}
  }
  draw(a) {
    this.drawn.length=0;
    const c=this.c;c.setTransform(this.canvas.width/1280,0,0,this.canvas.height/720,0,0);
    c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    this.background(a.stage);c.save();
    const cam=this.cam,bump=this.reduced?0:this.shake;
    c.translate(640+bump*Math.sin(this.tick*1.41),360+bump*.7*Math.sin(this.tick*1.98));
    c.scale(cam.z,a.loot.flip>0?-cam.z:cam.z);c.translate(-cam.x,-cam.y);
    extraStageWorld(this,a);
    for(let i=0;i<a.pads.length;i++){
      const p=a.pads[i];this.pad(p,a.stage,i===0);
      if(p.direction){
        const t=Math.sign(p.direction),x=(p.x1+p.x2)/2,turn=Math.abs(p.direction)<.21;
        c.save();c.translate(x,p.y+11);
        for(let j=-1;j<=1;j++){c.save();c.translate(15*j,0);c.scale(t,1);poly(c,[-7,-4,-2,-4,4,0,-2,4,-7,4,-2,0],turn?'#ffe875':'#c8ffff','#181d48',1);c.restore()}
        c.restore();
      }
    }
    for(const f of a.fighters)if(B.active(f)){
      const p=a.pads.filter(p=>p.y>=f.y-1&&f.x>=p.x1&&f.x<=p.x2).sort((a,b)=>a.y-b.y)[0];
      if(p){const s=clamp(1-(p.y-f.y)/490,.22,1);oval(c,f.x,p.y,42*s,7*s,'#071e5980');}
    }
    for(const f of a.fighters)if(B.active(f)&&f.mark){
      const h=C[f.id],m=f.mark,t=this.reduced?0:this.tick;
      c.save();c.translate(m.x,m.y-6);
      oval(c,0,0,38,8,h.ink+'85',h.color,2.3);
      const y=-30+Math.sin(t*.11)*3;
      glow(c,0,y,26,h.color,.56);
      arc(c,0,y,14,-Math.PI*.24,Math.PI*1.37,h.light,5);
      star(c,9,y-8,8,'#ffefb3',4,.41,t*.033);
      arc(c,0,y,22,-Math.PI*.5,TAU*m.time/240-Math.PI*.5,h.color,2.4);
      txt(c,characterTag(a,f),0,-66,'900 13px '+ui,h.light,'center',h.ink,4);c.restore()
    }
    B.cargoWorld(c,a,this.tick,0,this.reduced);
    for(const s of this.dash)this.sprite(c,s.id,s.frame,s.face,s.x,s.y,s.dx,s.dy,s.rot,s.sx,s.sy,s.life*.040);
    for(const h of a.loot.helpers)if(h.mimic!==undefined)this.sprite(c,h.mimic,h.attacking?5:0,h.face,h.x,h.y+51,0,0,0,.81,.81,.73);
    for(const f of a.fighters)if(B.active(f)){
     if(a.loot.hide&&!f.buff.veil)continue;
     this.fighter(a,f);
    }
    B.cargoWorld(c,a,this.tick,1,this.reduced);
    for(const s of a.shots)this.shot(s);
    for(const e of this.effects)this.effect(e);
    for(const f of a.fighters)if(B.active(f))this.marker(a,f);
    c.restore();
    if(a.loot.cover>0){c.save();c.globalAlpha=.83*a.loot.cover;const cx=640+Math.sin(this.tick*.016)*122,cy=386;
      for(let i=0;i<7;i++){const t=Math.PI*.28571*i;oval(c,cx+Math.cos(t)*94,cy+Math.sin(t)*102,105,114,['#535adc','#d86599','#73d3ec'][i%3],'#f4ffff',3)}
      oval(c,cx,cy,105,105,'#1c2c67','#fff6b0',7);txt(c,'☂',cx,cy+4,'900 137px '+ui);c.restore()}
    if(a.loot.dark>0){c.fillStyle='#120e31bd';c.fillRect(0,0,1280,720)}
    this.ui(a);B.cargoWorld(c,a,this.tick,2,this.reduced);
  }
}
B.View=View;
})(globalThis.Rush);

