
/* Deterministic rules. No display, platform or audio API is used by this module. */
(function(B) {
'use strict';
if(!B.Loot&&typeof module!=='undefined'&&module.exports)require('./items.js');
const {INPUT:K,CAST:C,STAGES, WORLD:W, MOVES, clamp,sign,dir}=B;
const combat = K.light|K.heavy|K.skill|K.grab|K.burst;
const horizontal = x=>x<0?K.left:x>0?K.right:0;
const falloff = (x,step)=>sign(x)*Math.max(0,Math.abs(x)-step);
const human = (p,m)=>m==='watch' ? false : p===0 || (m==='local' && p===1);
const active = f=>f.lives>0 && !f.respawn;
function newFighter(i,id,x,y,lives,mode,face,air=false) {
  return {
    i,id,x,y,lives,face,vx:0,vy:0,human:human(i,mode),floor:air?-1:0,
    move:null,mark:null,age:0,stun:0,freeze:0,hurt:0,inv:0,coyote:0,lag:0,
    jumps:1,airDash:true,airGuard:true,airRise:true,turnReady:0,resonance:0,hang:0,regrab:0,drop:0,
    respawn:0,guard:100,shield:false,parry:0,dizzy:0,shieldLag:0,roll:0,rollFace:0,flash:0,
    charge:0,charging:null,holding:-1,held:-1,holdTicks:0,combo:0,comboTime:0,
    pct:0,power:0,ko:0,falls:0,dealt:0,hits:0,scored:0,lastBy:-1,afterHit:0,
    input:0,prev:0,pressed:0,queued:0,qTicks:0,jq:0,lastFace:0,tapTime:0,runTime:0,
    fastFall:false,justLanded:0,chain:0,multi:0,multiTimer:0,tech:0,dust:0,run:0,crouch:false,crouchTicks:0,stride:0,runPose:0,runFace:0,
    ai:{tick:0,mask:0,target:-1,hold:0,recover:0,skew:0}, 
  };
}
// Stage coordinates are world units and simulation ticks, independent of display size.
function moveRider(a,f){
 if(f.floor<0)return;
 const p=a.pads[f.floor];f.x+=p.shift;f.y+=p.dy||0;
}
function clipWall(a,f,oldX,oldY){
 for(const [l,r,t,b] of a.stage.walls||[]){
   const radius=24*f.scale;
   if(Math.min(oldY,f.y)<=t+.5||Math.max(oldY,f.y)-74*f.scale>=b)continue;
   if(oldX<=l&&f.x>l-radius){f.x=l-radius;f.vx=0;}
   else if(oldX>=r&&f.x<r+radius){f.x=r+radius;f.vx=0;}
   else if(f.x>l-radius&&f.x<r+radius&&oldX>l&&oldX<r){
     f.x=oldX<(l+r)/2?l-radius:r+radius;f.vx=0;
   }
 }
}
function wallBetween(a,x,y,xx,yy,radius=0){
 for(const [l,r,t,b] of a.stage.walls||[]){
    const lo=l-radius,hi=r+radius,top=t-radius,end=b+radius;
    if(Math.max(x,xx)<lo||Math.min(x,xx)>hi)continue;
    const dx=xx-x;
    if(!dx){if(Math.max(y,yy)>=top&&Math.min(y,yy)<=end)return true;continue;}
    const u0=Math.max(0,Math.min((lo-x)/dx,(hi-x)/dx)),u1=Math.min(1,Math.max((lo-x)/dx,(hi-x)/dx));
    if(u0>u1)continue;
    const y0=y+(yy-y)*u0,y1=y+(yy-y)*u1;
    if(Math.max(y0,y1)>=top&&Math.min(y0,y1)<=end)return true;
 }
 return false;
}
function flameState(a){
 const z=a.stage.fire;if(!z||!a.motion||a.overtime)return null;
 const t=a.time-z.offset;
 if(t<0)return {phase:'idle',left:-t,lane:null};
 const cycle=Math.floor(t/z.period),dt=t%z.period,lane=z.lanes[cycle%z.lanes.length];
 if(dt<z.lead)return {phase:'warning',left:z.lead-dt,lane,cycle};
 if(dt<z.lead+z.live)return {phase:'active',left:z.lead+z.live-dt,lane,cycle};
 return {phase:'idle',left:z.period-dt,lane:null,cycle};
}
function flameTick(a){
 const prior=a.stageHazard?.phase,fz=flameState(a);a.stageHazard=fz;
 if(fz?.lane&&fz.phase!==prior&&['warning','active'].includes(fz.phase))a.emit(fz.phase==='warning'?'flameWarn':'flameIgnite',(fz.lane[0]+fz.lane[1])/2,a.pads[0].y,0);
 if(fz?.phase!=='active')return;
 const [l,r]=fz.lane,y=a.pads[0].y;
 for(const f of a.fighters){
   if(!active(f)||f.inv||f.buff.veil||f.reserveFlame===fz.cycle||f.x<l||f.x>r||f.y<y-a.stage.fire.height||f.y>y+8)continue;
   f.reserveFlame=fz.cycle;a.release(f);f.pct=Math.min(999,Math.round((f.pct+8)*10)/10);
   f.move=null;f.charging=null;f.shield=false;f.roll=0;f.hang=0;f.floor=-1;f.coyote=0;f.crouch=false;f.runPose=0;
   f.vx=f.x<(l+r)/2?-4.2:4.2;f.vy=-10.4;f.stun=17;f.hurt=9;f.freeze=3;f.fastFall=false;
   f.lastBy=-1;f.afterHit=0;a.stats.stageHits=(a.stats.stageHits||0)+1;
   a.emit('flameHit',f.x,f.y-48,f.id,8,Math.sign(f.vx),{actor:f.i});
 }
}
function stageBot(a,f){
 if(f.stun||f.hang||f.roll||f.held>=0||f.holding>=0||f.hand?.hammer)return null;
 const z=flameState(a);
 if(z?.lane&&f.y>=a.pads[0].y-113&&f.x>=z.lane[0]-18&&f.x<=z.lane[1]+18){
   const route=f.x<640?K.right:K.left;
   if((z.left<23||z.phase==='active')&&!(f.prev&K.jump)&&(f.floor>=0||f.jumps>0))return route|K.jump;
   return route;
 }
 if(!a.stage.walls||f.floor<0)return null;
 const target=a.fighters.filter(o=>o!==f&&active(o)).sort((x,y)=>Math.abs(x.x-f.x)-Math.abs(y.x-f.x))[0];
 if(!target)return null;
 for(const [l,r,t] of a.stage.walls){
   const side=f.x<l&&target.x>=l?1:f.x>r&&target.x<=r?-1:0;
   const distance=side>0?l-f.x:f.x-r;
   if(side&&distance<115&&f.y>t+5){
     const d=side>0?K.right:K.left;return d|((f.prev&K.jump)?0:K.jump);
   }
 }
 return null;
}

class Arena {
  constructor(opts={}) {
    this.mode=opts.mode||'solo';
    this.stage=STAGES[opts.stage||0];this.motion=opts.motion!==false;
    this.level=opts.level??1;
    this.time=0; this.frame=0;
    this.count=opts.count??130; this.lives=opts.lives||3;
    this.limit=this.mode==='train'?0:(opts.seconds??180)*60;
    this.seed=(opts.seed??(Date.now()&0xffffffff))>>>0;
    this.pads=[this.stage.main,...this.stage.floats].map(([x1,x2,y],i)=>({x1,x2,y,shift:0,dy:0,roof:!!this.stage.roof?.includes(i)}));
    const ids=opts.ids||[0,1];
    this.fighters=ids.map((id,i)=>{
      const x=ids.length===3?this.stage.spawn.slice(0,2).concat([640])[i]:this.stage.spawn[i];
      const f=newFighter(i,id,x,this.pads[0].y,this.lives,this.mode,x<640?1:-1);
      f.controller=opts.controls?.[i]??(f.human?i:-1);f.human=f.controller>=0;return f;
    });
    this.events=[]; this.shots=[]; this.done=false;this.winner=-1;this.overtime=false;
    this.loot=new B.Loot(this,opts);
    this.practice=opts.practice||'stand'; this.focus=0; this.finishHold=0;
    this.stats={hits:0,launches:0,dodges:0,guards:0,grabs:0,counters:0,bursts:0,ledges:0,turns:0,boosts:0,returns:0,ringouts:0,self:0};
  }
  rand(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296;}
  emit(type,x,y,id=0,n=1,face=1,extra={}){
    this.events.push({type,x,y,id,n,face,tick:this.frame,...extra});
  }
  clearTraining(){
    if(this.mode!=='train')return;
    this.shots=[];this.events=[];this.focus=0;for(const key in this.stats)this.stats[key]=0;
    this.fighters=this.fighters.map((f,i)=>({...newFighter(i,f.id,i?795:485,this.pads[0].y,this.lives,this.mode,i?-1:1),controller:f.controller,human:f.human}));
    this.loot.reset();
  }
  step(inputs=[]) {
    this.events.length=0; if(this.done)return;
    this.frame++;
    if(this.count>0) {
      if(this.count===120 || this.count===80 || this.count===40 || this.count===1)this.emit('count',640,270,0,Math.ceil((this.count-1)/40));
      this.count--;return;
    }
    if(this.focus>0) {this.focus--;return;}
    this.time++;
    const fs=this.fighters;
    for(let i=0;i<this.stage.floats.length;i++){
      const [a,b,y,amp=0,speed=0,phase=0,lift=0]=this.stage.floats[i],p=this.pads[i+1];
      const x=a+(this.motion?Math.sin(this.time*speed+phase)*amp:0);p.direction=this.motion&&amp?Math.cos(this.time*speed+phase):0;
      const yy=y+(this.motion&&lift?Math.sin(this.time*speed+phase)*lift:0);p.dy=yy-p.y;p.y=yy;
      p.shift=x-p.x1;p.x1=x;p.x2=x+b-a;
    }
    this.loot.begin();
    for(const f of fs){
      if(!f.lives)continue;
      if(f.mark){
        const p=this.pads[f.mark.floor];
        if(!p||--f.mark.time<=0)f.mark=null;
        else{f.mark.x=p.x1+f.mark.local;f.mark.y=p.y}
      }
      if(f.respawn){
        if(!--f.respawn)this.spawn(f);else continue;
      }
      f.prev=f.input;
      f.raw=inputs[f.i]??(f.human?0:this.cpu(f));f.input=this.loot.input(f,f.raw);
      f.pressed=f.input&~f.prev;
      if(f.pressed & combat){f.queued=f.pressed;f.qTicks=8;}
      else if(f.qTicks>0 && !f.freeze){if(!--f.qTicks)f.queued=0;}
      if(f.pressed&K.jump&&(!f.hand?.hammer||f.floor>=0||f.coyote>0))f.jq=7;else if(f.jq>0&&!f.freeze)f.jq--;
    }
    for(const f of fs)if(active(f)){if(!f.offbeat)this.tick(f);else moveRider(this,f);}
    // Resolve soft player overlap before computing all impacts, so mutual hits can trade.
    for(let i=0;i<fs.length;i++)for(let j=0;j<i;j++){
      let a=fs[i],b=fs[j],d=a.x-b.x;
      if(!active(a)||!active(b)||a.ride!==b.ride&&!!(a.ride||b.ride)||a.stun||b.stun||a.roll||b.roll||a.hang||b.hang||a.holding>=0||b.holding>=0||a.freeze||b.freeze||a.floor<0||a.floor!==b.floor||Math.abs(d)>=57)continue;
      let push=(sign(d)||1)*(57-Math.abs(d))*.24;
      a.x+=push;b.x-=push;
    }
    const hits=[];
    for(const f of fs) {
      if(!active(f)||!f.move||f.freeze)continue;
      const a=f.move,m=a.def,t=a.t-m.start;
      if(t<0||t>=m.active||m.counter||m.shot||m.marker||m.id==='throw')continue;
      const {x,y,r}=this.box(f);this.loot.contactWithItems(f,m,x,y,r);
      for(const o of fs)if(f!==o && active(o) && !a.hit.has(o.i) && !o.inv && !o.buff.veil && o.held<0 && !wallBetween(this,f.x,f.y-46*f.scale,o.x,o.y-46*o.scale) && this.contact(x,y,r,o)){
        a.hit.add(o.i);
        hits.push([f,o,m,a.charge,m.back?-f.face:Math.abs(m.dx)<20?(sign(o.x-f.x)||f.face):f.face,false]);
      }
    }
    this.advanceShots(hits);
    
    const impacted=new Set(hits.map(h=>h[1].i));
    for (const h of hits)this.hit(...h);
    for(const f of fs){
      if(!active(f)||!f.buff.veil){f.starContacts=null;continue;}
      if(!f.starContacts)f.starContacts=new Map();
      for(const o of fs){
        if(f===o)continue;
        let pair=f.starContacts.get(o.i);
        if(!pair){pair={inside:false,until:0};f.starContacts.set(o.i,pair);}
        const dx=f.x-o.x,dy=(f.y-46*f.scale)-(o.y-46*o.scale),
          near=active(o)&&Math.abs(dx)<30*(f.scale+o.scale)&&Math.abs(dy)<36*(f.scale+o.scale);
        if(!near){pair.inside=false;continue;}
        if(pair.inside||this.frame<pair.until||f.held>=0||f.hang||o.held>=0||o.inv||o.buff.veil||o.freeze||impacted.has(o.i))continue;
        const speed=Math.abs(f.vx-o.vx)+.45*Math.abs(f.vy-o.vy);
        if(speed<1.15)continue;
        pair.inside=true;pair.until=this.frame+42;impacted.add(o.i);
        this.hit(f,o,{id:'starContact',dmg:4/Math.max(.01,f.damageMul||1),push:5.2,grow:0,angle:26},0,Math.sign(o.x-f.x)||f.face,true);
      }
    }
    flameTick(this);
    this.loot.finish();
    this.shots=this.shots.filter(s=>s.life>0&&s.y<W.bottom&&s.x>W.left&&s.x<W.right);
    const b=this.loot.bounds;for(const f of fs)if(active(f) && (f.x<b.left||f.x>b.right||f.y>b.bottom||f.y<b.top))this.knockout(f);
    if(this.mode==='train')return;
    let live=fs.filter(f=>f.lives);
    if(live.length===1){this.end(live[0]);return;}
    if(!live.length){this.tiebreak(fs);return;}
    if(this.limit && this.time>=this.limit && !this.overtime) {
       live.sort((a,b)=>b.lives-a.lives||Math.round(a.pct)-Math.round(b.pct));
       const top=live.filter(f=>f.lives===live[0].lives&&Math.round(f.pct)===Math.round(live[0].pct));
       if(top.length===1)this.end(top[0]);else this.tiebreak(top);
    }
  }
  box(f){const m=f.move.def;return {x:f.x+m.dx*f.face*f.scale,y:f.y-m.h*f.scale,r:m.r*f.scale};}
  contact(x,y,r,o){
    const h=o.shield?58:o.floor>=0&&!o.stun&&!o.charging&&(o.crouch&&!o.move||o.move?.def.id==='lowlight')?44:69;
    const dx=x-o.x,dy=y-clamp(y,o.y-h*o.scale-10,o.y-28*o.scale);return dx*dx+dy*dy<(r+(o.shield?51:33)*o.scale)**2;
  }
  spawn(f) {
    const {i,id,lives,ko,falls,dealt,hits,human,scored,controller}=f;
    Object.assign(f,newFighter(i,id,640+([-1,1,-1,1][i])*(i<2?137:300),88,lives,this.mode,i%2?-1:1,true), 
      {ko,falls,dealt,hits,human,scored,controller,inv:116});
    B.itemInit(f);this.emit('spawn',f.x,f.y,f.id);
  }
  tiebreak(top){
    this.overtime=true;this.loot.reset();this.count=80;this.shots=[];this.focus=0;
    for(const f of this.fighters){
      f.lives=top.includes(f)?1:0;if(!f.lives)continue;
      this.spawn(f);f.y=this.pads[0].y;f.floor=0;f.pct=145;f.inv=6;
    }
    this.emit('overtime',640,240);
  }
  end(f){this.done=true;this.winner=f.i;this.emit('finish',f.x,f.y,f.id);}
  knockout(f) {
    this.release(f);f.mark=null;this.stats.ringouts++;
    if(f.hand&&!f.hand.link&&!f.hand.hammer){const p=this.pads[0];this.loot.drop(f.hand.id,clamp(f.x,p.x1+65,p.x2-65),p.y-125,{uses:f.hand.uses})}
    B.itemInit(f);
    let by=this.fighters[f.lastBy];
    if(by&&f.afterHit>0){by.ko++;by.scored+=1;}else this.stats.self++;
    f.falls++;if(this.mode!=='train')f.lives--;
    f.respawn=this.mode==='train'?25:76;
    this.emit('ko',f.x,f.y,f.id,1,f.face,{by:by?.id,actor:f.i});
    this.shots=this.shots.filter(s=>s.owner!==f.i);
  }
  release(f) {
    if(f.held>=0){const other=this.fighters[f.held];other.holding=-1;other.lag=13;f.held=-1;}
    if(f.holding>=0){const other=this.fighters[f.holding];other.held=-1;other.stun=5;f.holding=-1;}
  }
  tick(f){
    if(f.freeze>0){moveRider(this,f);f.freeze--;return;}
    f.age++;
    for(const key of ['inv','hurt','lag','shieldLag','dizzy','parry','drop','regrab','coyote','tapTime','comboTime','afterHit','flash','justLanded','multiTimer','tech','dust','turnReady','resonance'])if(f[key]>0)f[key]--;
    if(!f.comboTime)f.combo=0;
    if(!f.multiTimer)f.multi=0;
    const c=C[f.id],k=f.input,d=dir(k),p=f.pressed;
    const wasCrouch=f.crouch;f.crouch=false;
    moveRider(this,f);
    if(f.held>=0){
      const a=this.fighters[f.held];f.x=a.x+48*a.face;f.y=a.y-12;f.vx=f.vy=0;return;
    }
    if(f.holding>=0) {
      const o=this.fighters[f.holding];
      o.x=f.x+f.face*50;o.y=f.y-11;
      f.holdTicks++;
      if(f.holdTicks>5&&(p&(combat|K.left|K.right|K.up|K.down)||f.holdTicks>23)){
        const angle=k&K.up?83:k&K.down?59:33;
        const m={...MOVES[f.id].throw,angle};
        this.release(f);f.lag=16;f.face=d||f.face;this.hit(f,o,m,0,f.face,false);
      }
      return;
    }
    if(f.hang){
      f.hang--;const inside=f.x<640?1:-1;
      if(f.jq || d===inside || p&(combat|K.guard) || !f.hang) {
        f.hang=0;f.regrab=40;f.face=inside;f.x+=inside*44;f.y=this.pads[0].y;
        f.inv=11;f.floor=0;f.airRise=f.airDash=f.airGuard=true;f.jumps=1;
        if(p&K.guard){f.roll=17;f.rollFace=inside;f.inv=12;}
      }else if(k&K.down||d===-inside){f.hang=0;f.regrab=27;f.vx=d*4;f.vy=1.5;return;}
      else return;
    }
    if(f.stun>0){
      f.stun--;f.vx*=.988;f.vx+=d*.09; 
      if(p&K.guard)f.tech=9;
      this.physics(f,true);return;
    }
    if(f.dizzy>0){f.vx*=.8;this.physics(f,false);return;}
    if(f.roll>0){
      f.roll--;
      if(f.floor>=0){f.vx=f.rollFace*(f.roll>4?9.2:3);if(f.rollFace&&f.roll<3)f.face=-f.rollFace;}
      else {f.vx*=.94;f.vy*=.91;}
      if(!f.roll){f.lag=f.floor>=0?3:8;f.vx*=.42;}
      this.physics(f,false);return;
    }
    if(C[f.id].kit===3&&f.turnReady&&f.floor<0&&f.move?.def.rise&&p&K.skill&&d){
      f.face=d;f.turnReady=0;f.airDash=false;f.inv=5;f.vy=0;this.start(f,'turn');this.stats.turns++;
      this.emit('warp',f.x,f.y-52,f.id,1,d);
    }
    if(f.charging){
      f.charge=Math.min(50,f.charge+1);f.vx*=.76;
      if(!(k&K.heavy)||f.charge===50||f.floor<0){this.start(f,f.charging,f.charge/50);f.charging=null;}
      else if(p&K.guard){f.charging=null;f.charge=0;f.lag=3;}
      else if(f.charge%9===3)this.emit('charge',f.x,f.y-51,f.id,f.charge/50);
    }
    if(!f.move&&!f.charging&&!f.lag&&!f.shieldLag){
      const inAir=f.floor<0;
      if(f.shield&&!(k&K.guard))f.shield=false;
      if(p&K.guard&&inAir&&f.airGuard){
        f.airGuard=false;f.roll=17;f.inv=12;f.rollFace=0;f.vx=d*10;f.vy=(k&K.up?-9:k&K.down?7:0);
        this.stats.dodges++;this.emit('evade',f.x,f.y-47,f.id,1,d);
      }else if(!inAir&&k&K.guard&&!f.jq&&!(p&K.grab)) {
        if(!f.shield){f.shield=true;f.parry=4;}
        if(d&&(p&(K.left|K.right|K.guard))||p&K.down){
          f.rollFace=d;f.roll=d?19:16;f.inv=d?13:11;f.shield=false;
          this.stats.dodges++;this.emit('evade',f.x,f.y-45,f.id,1,d);
        }else if(p&K.light){f.shield=false;this.start(f,'grab');}
      }else if(!inAir||f.shield)f.shield=false;
      if(!f.roll&&!f.move&&!f.shield) {
        if((f.floor>0&&!this.pads[f.floor].roof||f.ride)&&k&K.down&&!(f.queued&combat)&&(p&K.down || f.jq || !f.human&&this.mode!=='train')){
           f.floor=-1;f.drop=13;f.y+=4;f.vy=3;f.jq=0;f.coyote=0;
        }
        if(f.jq && (f.floor>=0||f.coyote>0||f.jumps>0)){
          const second=f.floor<0&&f.coyote<=0;
          if(second)f.jumps--;
          f.vy=-c.jump*f.jumpMul*(second?.95:1);f.floor=-1;f.coyote=0;f.jq=0;f.fastFall=false;
          this.emit('jump',f.x,f.y,f.id,second?2:1);
        }
        const a=f.queued, low=!!(a&K.down || f.floor>=0 && k&K.down);
        const direction=dir(a)||d;
        if(this.loot.act(f,a,direction)){}else if(a&K.burst&&f.power>=100){
          this.start(f,'nova');f.power=0;f.inv=24;this.focus=14;this.stats.bursts++;
          this.emit('burst',f.x,f.y-65,f.id,1,f.face,{owner:f.i});
        }else if(a&K.grab&&f.floor>=0){if(direction)f.face=direction;this.start(f,'grab');}
        else if(a&K.skill){
          if(direction)f.face=direction;
          if(a&K.up){if(f.airRise){this.start(f,'rise');f.airRise=false;}}
          else if(low)this.start(f,C[f.id].kit===1&&f.floor>=0?'weave':B.down[f.id]);
          else if(direction){if(f.airDash||f.floor>=0){this.start(f,C[f.id].kit===0?'sonar':'rush');f.airDash=false;}}
          else this.start(f,B.neutral[f.id]);
        }else if(a&K.heavy){
          if(direction)f.face=direction;
          if(f.floor<0)this.start(f,a&K.down?'downAir':a&K.up?'upAir':'airHeavy');
          else {f.charging=a&K.up?'upHeavy':low?'lowHeavy':'heavy';f.charge=0;f.queued=0;}
        }else if(a&K.light){
          let id;
          if(f.floor<0)id=a&K.up?'upAir':a&K.down?'downAir':direction===f.face?'frontAir':direction?'backAir':'neutralAir';
          else {
            if(direction)f.face=direction;
            id=a&K.up?'uplight':low?'lowlight':direction?f.run>11?'dash':'tilt':(['jab','jab2','jab3'][f.combo]||'jab');
          }
          this.start(f,id);
        }
      }
    }
    if(f.shield){
      f.guard=Math.max(0,f.guard-.33);
      if(!f.guard)this.breakShield(f);f.vx*=.68;
    }else if(!f.dizzy&&!f.shieldLag)f.guard=Math.min(100,f.guard+.22);
    if(f.move){this.advanceMove(f);}
    else if(!f.shield&&!f.charging&&!f.roll){
      const ground=f.floor>=0;
      f.crouch=ground&&!f.lag&&!f.hand?.hammer&&!!(k&K.down);
      if(d && !f.lag&&!f.crouch){
        if(ground)f.face=d;
        const v=d*c.speed*f.speedMul*(ground?1:.93),rate=c.accel*(ground?1:.59);
        f.vx+=clamp(v-f.vx,-rate,rate);
        f.run=ground?f.run+1:0;
        if(ground&&f.run%11===5)this.emit('dust',f.x-22*d,f.y,f.id,1,-d);
      }else {f.run=0;f.vx=falloff(f.vx,ground?(f.crouch?3.15:1.45):.18);}
      if(f.vy< -7.5 && !(k&K.jump) && f.vy> -16.5)f.vy+=.7;
      if(f.floor<0&&f.vy>0&&k&K.down&&!f.drop)f.fastFall=true;
    }
    const gx=f.x,gf=f.floor;
    this.physics(f,false);
    if(gf<0||f.floor<0||f.crouch||f.move||f.shield||f.charging||f.roll||f.hand?.hammer){f.runPose=0;f.stride=0;}
    else if(Math.abs(f.vx)>=.85&&Math.abs(f.x-gx)>.2){
      const direction=sign(f.vx);
      if(direction!==f.runFace)f.stride=0;
      f.runFace=direction;f.stride+=Math.abs(f.x-gx);f.runPose=d&&d===direction?1:2;
    }else {f.runPose=0;f.stride=0;}
    if(f.floor<0)f.crouch=false;
    f.crouchTicks=f.crouch?(wasCrouch?f.crouchTicks+1:0):0;
  }
  physics(f,stunned){
    const oldY=f.y,oldX=f.x,base=this.pads[0],move=f.move?.def, was=f.floor>=0;
    if(!was)f.vy=Math.min(stunned?32:f.fastFall?24:W.fall,f.vy+(stunned?.56:f.roll?.22:f.fastFall?1.8:W.gravity));
    if(was&&f.vy>0)f.vy=0;
    f.x+=f.vx;f.y+=f.vy;clipWall(this,f,oldX,oldY);
    // Main deck is solid from the sides; aerial recovery can catch a ledge just below it.
    const side=f.x<640?-1:1, ledge=side<0?base.x1:base.x2;
    const outside=(f.x-ledge)*side;
    if(!stunned&&!f.hand?.hammer&&!f.regrab&&!f.shield&&!was&&outside>=-4&&outside<41&&
       f.y>base.y-11 && f.y<base.y+94 && !(f.input&K.down) &&
       (f.vy>=0||move?.rise||Math.abs(f.vx)>1)){
      f.x=ledge+side*28;f.y=base.y+58;f.vx=f.vy=0;f.hang=52;f.face=-side;
      f.jumps=1;f.airRise=f.airDash=f.airGuard=true;f.move=null;f.charging=null;f.inv=23;f.lag=0;f.roll=0;f.fastFall=false;
      this.stats.ledges++;this.emit('ledge',ledge,base.y,f.id);return;
    }
    if(oldY>base.y&&oldY<base.y+126){
      if(oldX<=base.x1&&f.x>base.x1)f.x=base.x1-1;
      if(oldX>=base.x2&&f.x<base.x2)f.x=base.x2+1;
    }
    if(oldY>base.y+132&&f.y<=base.y+132&&f.x>base.x1&&f.x<base.x2 && f.vy<0){f.y=base.y+132;f.vy=1;}
    let next=-1;
    if(f.vy>=0)for(let i=0;i<this.pads.length;i++){
      const p=this.pads[i];
      if(i&&!p.roof&&(f.drop || (f.input&K.down&&f.floor!==i) || stunned || move?.drop))continue;
      if(f.x>=p.x1-4&&f.x<=p.x2+4&&oldY<=p.y+1.1&&f.y>=p.y-.1&&(next<0||p.y<this.pads[next].y))next=i;
    }
    if(f.ride){
      const h=f.ride;
      if(!h.life||stunned||f.drop||f.vy<0||f.held>=0||f.input&K.down||Math.abs(f.x-h.x)>54||Math.abs(f.y-h.y+8)>8)f.ride=null;
      else {f.floor=0;f.y=h.y-8;f.vy=0;f.coyote=0;return}
    }
    if(next<0&&was&&!stunned&&(f.roll||f.shield||f.charging||move?.drive||move?.step||f.lag)){
      const p=this.pads[f.floor];
      if(Math.abs(f.y-p.y)<2){
         f.x=clamp(f.x,p.x1+1,p.x2-1);f.vx=0;next=f.floor;
         if(f.roll)f.rollFace=0;
      }
    }
    if(next>=0){
      let p=this.pads[next];f.y=p.y;
      if(stunned&&!was&&f.vy>8&&f.stun>4){
        if(f.tech){f.stun=0;f.inv=13;f.vx=dir(f.input)*6;f.tech=0;this.emit('parry',f.x,f.y,f.id);}
        else{f.vy*=-.49;f.vx*=.81;this.emit('bounce',f.x,f.y,f.id,1);return;}
      }
      f.vy=0;f.jumps=1;f.turnReady=0;f.airRise=f.airDash=f.airGuard=true;f.fastFall=false;f.coyote=0;
      if(!was){
        f.justLanded=6;
        if(f.stun<=0)this.emit('land',f.x,f.y,f.id);
        if(move?.drop&&f.move.t>=move.start){
          f.move.t=move.start+move.active-5;f.move.slam=true;
          this.emit('slam',f.x,f.y,f.id,1.5);
        }else if(move?.id.includes('Air')||move?.id==='airHeavy'){
          f.lag=Math.max(f.lag,move.heavy?10:5);f.move=null;
        }
      }
    }else if(was) {
      if(!stunned)f.coyote=5;f.shield=false;
    }
    f.floor=next;
  }
  start(f,id,q=0) {
    let def=MOVES[f.id][id];
    if(C[f.id].kit===2&&f.resonance>0&&['loop','rail','rise','rush'].includes(id)){
      f.resonance=0;this.stats.boosts++;def={...def,dmg:def.dmg*1.35,r:def.r+12,push:def.push*1.09,boost:true};this.emit('boost',f.x,f.y-58,f.id,1,f.face);
    }
    if(C[f.id].kit===1&&id==='weave')f.vx=C[f.id].id==='glm'?0:-f.face*3.2;
    if(C[f.id].kit===2&&C[f.id].id!=='grok'&&id==='rush'&&this.fighters.some(o=>o!==f&&active(o)&&Math.abs(o.y-f.y)<70&&(o.x-f.x)*f.face>=0&&(o.x-f.x)*f.face<96))def={...def,velocity:3.4,angle:63,dmg:def.dmg+1.8,active:7};
    f.queued=0;f.run=0;f.shield=false;f.charge=0;f.fastFall=false;
    f.move={def,t:0,charge:q,hit:new Set(),fromAir:f.floor<0};
    if(id.startsWith('jab')){f.combo=(f.combo+1)%3;f.comboTime=35;}else f.combo=0;
    if(def.rise||def.drive){f.vy=Math.min(f.vy,0);f.vx*=.5;}
    if(def.super){f.vx=f.vy=0;}
    if(def.drop&&f.floor>=0){f.vy=-8;f.floor=-1;}
  }
  advanceMove(f) {
    const a=f.move,m=a.def,t=++a.t;
    if(t>m.start+m.active+m.lag){
      if(m.rise&&f.floor<0)f.lag=4;
      f.move=null;return;
    }
    const isLive=t>=m.start&&t<m.start+m.active;
    if(t===m.start) {
      if(m.marker){
        const home=f.mark;
        if(home){
          this.emit('warp',f.x,f.y-55,f.id,1,f.face);
          f.x=home.x;f.y=home.y;f.floor=home.floor;f.vx=f.vy=0;f.fastFall=false;f.drop=0;f.ride=null;
          f.inv=Math.max(6,f.inv);f.mark=null;f.jumps=1;f.airRise=f.airDash=f.airGuard=true;f.regrab=0;
          this.emit('warp',f.x,f.y-55,f.id,1,f.face)
        }else if(f.floor>=0&&!f.ride){
          const p=this.pads[f.floor];
          f.mark={x:f.x,y:p.y,local:clamp(f.x-p.x1,15,p.x2-p.x1-15),floor:f.floor,time:240};
          this.emit('charge',f.x,f.y-7,f.id,1,f.face)
        }else{
          this.loot.ping(f.x,f.y-88,'落地后设标','#c8e4ff',27)
        }
      }else if(m.shot){this.fire(f,m);if(m.id==='sonar'&&a.fromAir){f.vx=f.face*9.5;f.vy=-3;}}
      else if(!m.counter)this.emit(m.super?'nova':'swing',f.x,f.y-55,f.id,m.heavy?1.4:1,f.face,{move:m.id});
      if(m.rise){
         f.vy=-m.velocity;f.floor=-1;f.airRise=false;f.vx=dir(f.input)*5.5;f.regrab=0;f.inv=C[f.id].kit===3?7:3;
         this.emit('rise',f.x,f.y,f.id);if(C[f.id].kit===3)f.turnReady=19;
      }
      if(m.drive){f.vx=m.velocity*f.face;f.vy=-1.3;if(C[f.id].kit===3)f.inv=7;if(C[f.id].kit===2)this.emit('palm',f.x+f.face*51,f.y-59,f.id,1,f.face);}
      if(m.drop){f.vy=21;f.vx=dir(f.input)*2.5;f.floor=-1;}
    }
    if(m.id==='weave'&&t<9)f.vx=C[f.id].id==='glm'?0:-f.face*2.1;
    else if(isLive&&m.step)f.vx=m.step*f.face;
    else if(isLive&&m.drive){
      f.vx=m.velocity*f.face;f.vy=f.floor>=0?0:-.7;
      if(t%3===0)this.emit('trail',f.x,f.y-57,f.id,1,f.face);
    }else if(m.rise&&t>=m.start){
      f.vx=clamp(f.vx+dir(f.input)*.34,-6,6);
      if(isLive&&t%3===0)this.emit('trail',f.x,f.y-45,f.id,1,f.face);
    }else if(f.floor>=0)f.vx*=.73;
    else {
      f.vx=f.vx*.962+dir(f.input)*.25;
      if(m.super&&t<m.start+m.active)f.vy=-W.gravity;
    }
  }
  fire(f,m){
    const type=m.shot, face=f.face;
    const push=(vx,vy,life,r,dy=0)=>{
       this.shots.push({type,id:f.id,owner:f.i,face,x:f.x+face*(type==='vortex'?132:56),y:f.y-58+dy,vx:face*vx,vy,life,max:life,r,hit:new Set(),bounces:0,m});
    };
    if(type==='mine'||type==='vortex')this.shots=this.shots.filter(s=>s.type!==type||s.owner!==f.i);
    if(type==='rail'){push(21.7,0,25,m.boost?23:14);this.shots.at(-1).pierce=true}
    if(type==='crescent')push(13.8,-.15,38,23);
    if(type==='fan'){for(const i of [-1,0,1])push(i?12.8:14.6,i*3.1-.35,32,13,i*11)}
    if(type==='rift'){
      push(5.3,3.7,49,22,14);const q=this.shots.at(-1);
      q.floor=!f.ride?f.floor:-1;q.x=f.x+31*face;
      if(q.floor>=0){q.y=this.pads[q.floor].y-q.r;q.vy=0;q.vx=face*9.5}
    }
    if(type==='sonar')push(14,-2.2,54,20);
    if(type==='bubble')push(10.6,-2.65,66,23);
    if(type==='loop')push(13,-.6,64,m.boost?30:21);
    if(type==='twin'){push(13.7,-2.8,46,15,-6);push(11.4,1.65,46,16,6);}
    if(type==='mine')push(2,1.2,175,26,8);
    if(type==='vortex')push(.5,-.15,61,44);
    this.emit('shot',f.x+face*60,f.y-55,f.id,1,face);
  }
  advanceShots(hits) {
    for(const s of this.shots){
      const f=this.fighters[s.owner],t=s.max-s.life; s.life--;
      if(!active(f)){s.life=0;continue;}
      if(s.type==='crescent'&&t>=14){
        s.vy=Math.max(-14.5,s.vy-.98);s.vx*=.926;
      }
      if(s.type==='rift'){
        if(s.floor>=0){
          const p=this.pads[s.floor];s.x+=p.shift;s.y+=p.dy||0;
          if(s.x+s.vx<p.x1||s.x+s.vx>p.x2){s.life=0;continue}
        }else{
          s.vy+=.64;
          const floor=this.pads.findIndex(p=>s.x>=p.x1&&s.x<=p.x2&&s.y+s.r<=p.y&&s.y+s.r+s.vy>=p.y);
          if(floor>=0){s.floor=floor;s.vy=0;s.vx=s.face*9.5;s.y=this.pads[floor].y-s.r;this.emit('slam',s.x,s.y,s.id,.52)}
        }
      }
      if(s.type==='sonar'){
        if(t===18){s.hit.clear();s.face*=-1;this.stats.returns++;}
        if(t>=18){s.vx=clamp((f.x-s.x)*.19,-16,16);s.vy=clamp((f.y-54-s.y)*.2,-9,9);if(Math.hypot(f.x-s.x,f.y-54-s.y)<28){s.life=0;continue;}}
        else s.vy+=.118;
      }
      if(s.type==='loop'){
        if(t===23){s.hit.clear();s.face*=-1;}
        if(t>=23){
          s.vx=clamp((f.x-s.x)*.16,-14,14);s.vy=clamp((f.y-58-s.y)*.16,-9,9);
          if(Math.abs(f.x-s.x)<26&&Math.abs(f.y-58-s.y)<35){s.life=0;continue;}
        }
      }
      if(s.type==='bubble'||s.type==='mine'){
        const p=this.pads[0];
        s.vy+=s.type==='mine'?.32:.21;
        if(s.x>=p.x1&&s.x<=p.x2&&s.y+s.r<=p.y+1&&s.y+s.vy+s.r>=p.y){
          s.y=p.y-s.r;
          if(s.type==='mine'){s.vy=0;s.vx=0;}
          else if(s.bounces++<1)s.vy=-5.8;else s.life=0;
        }
      }
      if(wallBetween(this,s.x,s.y,s.x+s.vx,s.y+s.vy,Math.min(14,s.r||0))){s.life=0;this.emit('dust',s.x,s.y,s.id,.7,-s.face);continue;}
      s.x+=s.vx;s.y+=s.vy;this.loot.strikeShot(s,f);if(s.life<=0)continue;
      if(s.type==='vortex'&&s.life>9){
        for(const o of this.fighters)if(o!==f&&active(o)&&!o.shield&&!o.inv&&!o.buff.veil&&!o.hang&&!o.stun&&o.held<0&&Math.hypot(o.x-s.x,o.y-59-s.y)<170){
          o.vx+=clamp((s.x-o.x)*.022,-1.85,1.85);o.x+=clamp((s.x-o.x)*.023,-2.45,2.45);
        }
        continue;
      }
      if(s.type==='vortex'&&s.life===9)this.emit('slam',s.x,s.y,s.id,1.1);
      for(const o of this.fighters)if(o!==f&&active(o)&&!o.inv&&!o.buff.veil&&o.held<0&&!s.hit.has(o.i)&&this.contact(s.x,s.y,s.type==='vortex'?89:s.r,o)){
        s.hit.add(o.i);hits.push([f,o,s.m,0,s.face,s]);
        if(!['loop','vortex','sonar','rail'].includes(s.type)){s.life=0;break;}
      }
    }
  }
  breakShield(o){
    o.shield=false;o.guard=42;o.dizzy=83;o.vy=-9.5;o.floor=-1;
    this.emit('break',o.x,o.y-52,o.id);
  }
  hit(f,o,m,q,face,shot) {
    if(o.inv||!active(o)||!active(f)||this.loot.guard(f,o,m,face,shot))return;
    const counter=o.move?.def.counter && o.move.t>=o.move.def.start&&o.move.t<o.move.def.start+o.move.def.active;
    if(counter&&!m.grabs&&!(shot&&C[o.id].kit===1)){
      this.emit('counter',o.x,o.y-50,o.id);this.stats.counters++;
      o.inv=12;if(C[o.id].kit===2)o.resonance=240;o.power=clamp(o.power+12,0,100);o.face=sign(f.x-o.x)||o.face;
      if(shot&&typeof shot==='object'){
        shot.owner=o.i;shot.vx*=-1;shot.face*=-1;shot.life=Math.max(30,shot.life);shot.hit.clear();if(shot.type)shot.id=o.id;
      }else this.start(o,C[o.id].kit===1?'hook':'riposte');
      return;
    }
    if(m.grabs){
      if(f.stun||o.held>=0||f.held>=0||f.holding>=0||o.holding>=0||o.floor<0)return;
      o.move=null;o.shield=false;o.charging=null;o.held=f.i;f.holding=o.i;f.holdTicks=0;f.move=null;
      f.freeze=o.freeze=2;this.stats.grabs++;this.emit('grab',o.x,o.y-53,f.id);return;
    }
    const pwr=m.dmg*(1+q*.5)*(f.damageMul||1),superHit=m.super;
    if(o.shield && m.id!=='throw'){
      this.stats.guards++;
      if(o.parry){
        if(!shot){f.freeze=10;f.lag=12;f.move=null;f.vx=-face*3.2;}
        o.inv=9;if(C[o.id].kit===2)o.resonance=240;o.shieldLag=0;o.power=Math.min(100,o.power+11);
        this.emit('parry',o.x,o.y-58,o.id);return;
      }
      o.guard=Math.max(0,o.guard-pwr*2.25);o.shieldLag=6+Math.ceil(pwr*.36);
      o.vx=face*(2+pwr*.22);o.freeze=3;if(!shot)f.freeze=3;
      this.emit('guard',o.x-43*face,o.y-60,o.id,1,face);
      if(!o.guard)this.breakShield(o);return;
    }
    this.release(o);
    const oldPct=o.pct;
    const dmg=Math.round(pwr*10)/10;
    o.pct=Math.min(999,Math.round((oldPct+dmg)*10)/10);
    const power=(f.buff.powerGift?1.15:1)*(m.push+o.pct*m.grow*1.10)*(1+.32*q)/(C[o.id].mass*(o.weight||1));
    const angle=(m.spike&&o.floor>=0?69:m.angle)+(o.input&K.up?5:o.input&K.down?-5:0);
    const dirRad=angle*Math.PI/180;
    o.vx=face*Math.cos(dirRad)*power;o.vy=-Math.sin(dirRad)*power;
    o.move=null;o.charging=null;o.shield=false;o.dizzy=0;o.turnReady=0;o.roll=0;o.hang=0;o.floor=-1;o.coyote=0;
    o.stun=Math.round(clamp(6+power*1.47,10,68));o.lag=0;o.fastFall=false;
    o.hurt=8;o.regrab=10;o.lastBy=f.i;o.afterHit=220;
    f.dealt+=dmg;f.hits++;f.multi=f.multiTimer?f.multi+1:1;f.multiTimer=37;this.stats.hits++;
    if(power>=19)this.stats.launches++;
    f.power=Math.min(100,f.power+dmg*.86);o.power=Math.min(100,o.power+dmg*.65);
    const stop=superHit?11:m.heavy||power>21?7:shot?3:4;
    o.freeze=stop;if(!shot)f.freeze=stop;
    if(power>24&&o.lives===1&&!this.focus&&this.mode!=='train')this.focus=5;
    this.loot.impact(f,o,m);
    this.emit('hit',o.x-face*22,o.y-55,f.id,power,face,{dmg,superHit,multi:f.multi,owner:f.i,target:o.i,move:m.id});
  }
  cpu(f) {
    if(this.mode==='train'&&this.practice!=='fight') {
      if(this.practice==='guard')return K.guard;
      if(this.practice==='jump')return this.time%39===0?K.jump:0;
      return 0;
    }
    const a=f.ai, lvl=this.level, base=this.pads[0];
    const outside=Math.max(base.x1-f.x,f.x-base.x2);
    const inside=f.x<640?K.right:K.left;
    if(C[f.id].kit===3&&f.turnReady>1&&f.turnReady<=12&&f.move?.def.rise&&outside>20&&f.y<base.y-35)return inside|K.skill;
    if(f.hang)return inside|(this.rand()<.2?K.jump:0);
    if(f.stun)return inside|(f.stun<9&&f.vy>10&&lvl>0?K.guard:0);
    if(f.holding>=0)return f.holdTicks>7?(f.x<640?K.left:K.right)|K.light:0;
    if(f.floor<0&&outside>-8){
      if(f.mark&&f.mark.time>8&&!f.move&&!f.hang&&!f.hand?.hammer)return (f.prev&K.skill)?inside:K.down|K.skill;
      if(f.hand?.hammer)return inside|(f.hand.id==='ion'&&this.frame%9===0?K.jump:0);
      a.tick=0;
      let act=inside; const sinking=f.vy>-.8;
      if(f.y>base.y-100&&sinking&&f.jumps>0)act|=K.jump;
      else if(f.y>base.y-34&&sinking&&f.airRise)act|=K.up|K.skill;
      else if(outside>132&&f.y<base.y-22&&f.vy>-4&&f.airDash)act|=K.skill;
      return act;
    }
    if(f.charging){return f.charge<a.hold?K.heavy:0;}
    const stageInput=stageBot(this,f);if(stageInput!==null)return stageInput;
    if(f.buff.lift)return f.input&K.jump?0:K.jump;
    if(--a.tick>0)return a.mask;
    a.tick=Math.floor([12,7,4][lvl]+this.rand()*[9,7,5][lvl]);
    const others=this.fighters.filter(o=>o!==f&&active(o));
    if(!others.length){a.mask=0;return 0;}
    let target=others.reduce((best,o)=>Math.hypot(f.x-o.x,(f.y-o.y)*.8)<Math.hypot(f.x-best.x,(f.y-best.y)*.8)?o:best);
    a.target=target.i;
    const bonus=this.loot.ai(f,target);if(bonus!==null){
      let pick=bonus;if((f.prev&bonus)&combat)pick&=~combat;
      if((f.prev&bonus)&K.jump)pick&=~K.jump;
      a.mask=pick;a.tick=pick!==bonus?2:Math.min(6,a.tick);return pick;
    }
    const dx=target.x-f.x,dy=target.y-f.y,dist=Math.abs(dx),toward=horizontal(dx),away=horizontal(-dx);
    const ground=f.floor>=0, facing=sign(dx)===f.face, r=this.rand();
    const attack = (target.move&&target.move.t<=target.move.def.start+2&&!target.move.def.shot)||!!target.charging;
    let k=0;
    if(C[f.id].id==='kimi'&&ground&&!f.mark&&outside<-98&&dist>198&&r<.075){
      k=K.down|K.skill;
    }else if(outside>-53&&toward!==inside&&ground&&dist>99){
      k=inside|(this.rand()<.46?0:K.light);
    }else if(target.inv>18&&dist<175&&outside<-130){
      k=away;
    }else if(f.power>=100&&dist<165&&Math.abs(dy)<105&&!target.shield&&r<.70){
      k=K.burst;
    }else if(attack&&dist<146&&Math.abs(dy)<88&&f.guard>27&&r<[.10,.28,.54][lvl]){
      k=(C[f.id].kit===2||C[f.id].kit===1)&&r<.15?K.down|K.skill:K.guard|(r<.1?away:0);a.tick=11;
    }else if(dy>92&&f.floor>0){
      k=K.down|(dist>93?toward:0);
    }else if(dy<-93&&dist<220) {
      k=(dist>55?toward:0)|K.up;
      if(dist<91&&dy>-180)k|=this.rand()<.68?K.light:K.heavy;
      if(ground&&r<.18&&dist<75)k=K.up|K.skill;else if(ground||(f.jumps&&f.vy>2))k|=K.jump;
    }else if(dist>142||Math.abs(dy)>135){
      k=toward;
      if(floorAhead(f,target,base,dist)&&ground&&r<.17&&dist<305)k|=K.jump;
      if(facing&&Math.abs(dy)<84&&r<.23&&dist>211&&(C[f.id].kit!==1||C[f.id].id==='glm')&&ground)k=K.skill;
      else if(facing&&Math.abs(dy)<79&&dist<286&&dist>136&&r>.69&&outside<-125)k|=K.skill;
      else if(C[f.id].kit===3&&C[f.id].id!=='kimi'&&facing&&dist<211&&r<.37)k=K.down|K.skill;
      if(outside>-55&&k&toward&&inside!==toward&&f.floor>=0)k=K.guard;
    }else if(!ground){
      k=dy>66&&dist<92?K.down|K.light:dy<-60?(K.up|K.light|toward):toward|(r<.82?K.light:K.heavy);
      if(r<.1&&C[f.id].kit===1)k=K.down|K.skill;
    }else if(!facing&&dist>42){
      k=toward|(r<.8?K.light:0);
    }else if(target.shield&&dist<95){
      k=K.grab|toward;
    }else if(lvl===0&&r<.15){
      k=0;
    }else if((target.pct>70&&r<.43)||r<.205){
      k=toward|K.heavy;a.hold=Math.floor(3+this.rand()*19);
    }else if(r<.36){
      k=K.light|(dist>90?toward:0);
    }else if(r<.49){
      k=K.light|(r>.426?K.down:K.up)|toward;
    }else if(r<.64){
      k=(dist<100&&r<.54)?toward|K.grab:toward|K.light;
    }else if(r<.78){
      k=this.rand()<.6?K.skill:K.skill|K.down;
    }else if(r<.90){
      k=toward|K.jump|K.light;
    }else if(r<.96){
      k=K.guard;a.tick=13;
    }else k=floorAhead(f,target,base,dist)?K.jump|away:inside;
    if(k&K.jump&&f.prev&K.jump){k&=~K.jump;a.tick=2;}
    if((k&combat)&&(f.prev&k&combat)){k&=~combat;a.tick=2;}
    if(k&K.heavy&&!(f.prev&K.heavy))a.hold=a.hold||4;
    if(f.move&&!f.move.def.rise&&!f.move.def.drive&&f.move.t+7<f.move.def.start+f.move.def.active+f.move.def.lag)k&=~combat;
    a.mask=k;return k;
  }
}
function floorAhead(f,target,base,d){ return f.x>base.x1+95&&f.x<base.x2-95; }
Object.assign(B,{Arena,active});
})(globalThis.Rush);

