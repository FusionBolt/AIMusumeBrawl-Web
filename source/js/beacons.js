
/* LINK RUSH: autonomous combat signals. All timing values are local 60 Hz rules.
   Angular, directional, field, positional, and status interactions are intentionally independent.
   No original third-party characters, textures or sounds are part of the runtime. */
(function(B){
'use strict';
const {INPUT:K,clamp,sign}=B;
const rows=[
 ["雾凇扇","喷雾冻结近处对手","ice",180],
 ["青藤屏","升起挡路的竖墙，可跃过","wall",248],
 ["暴拳连段","追身直拳，低位升钩","fist",275],
 ["影缚","近身禁锢，高百分比时收割","bind",193],
 ["日轮疾轨","三次横穿冲锋","flare",211],
 ["月棱镜","空中蓄能后扫过全场","ray",184],
 ["金币雨","锁定方向，连续射出金币","coin",162],
 ["延时爆破","警报后爆炸，临爆可按轻击拾起并扔走，当心误伤","blast",144],
 ["绒球突击","靠近时突然向前撞击","tackle",181],
 ["重力坠星","跳上高空，膨胀砸下，留意落点","weight",139],
 ["焰陷","向前喷火，多次推敌","fire",152],
 ["电光冲浪","在主地面来回滑行放电","surf",223],
 ["踏板拳","踩踏或受击时出拳，也能拾起投出，撞上对手时横向重击","spring",228],
 ["滚雷","滚向敌人，多次蓄电震荡","roll",187],
 ["磁暴","建立固定电场，同时向前追击","storm",252],
 ["迁移阵","移动对方到高处或场地侧面","tele",177],
 ["影子搭档","复现召唤者的进攻方式，可击退","twin",333],
 ["夜游拳","潜入影子后向上出拳","shadow",202],
 ["水花","只在原地蹦跳，不攻击","splash",165],
 ["推浪","卷动水流将对手带向场外","wave",156],
 ["炽翎","缓缓飞升，接触后强力击飞","flare",179],
 ["升空礼","向上飘走，仅带来好心情","drift",122],
 ["霜束","沿地面射线，近距离冻结","ice",188],
 ["飓流","从远处射出强劲气流","ray",196],
 ["奔流","持续推开，水流无伤，本体有伤","wave",215],
 ["反重力","短时翻转视野，不反向输入","flip",176],
 ["螺旋气柱","旋转喷流，末段击飞","spiral",205],
 ["坠流","给正在空中的对手追加下坠","earth",175],
 ["双寒潮","向两侧展开冰风暴","ice",180],
 ["鎏金祝福","提高召唤者的击飞力与伤害","power",201],
 ["弯月剪","跃向目标，连续斩击","blade",228],
 ["闪耀星阵","追踪到目标侧面，射出星形弹","star",199],
 ["幸运签","随机触发黑暗、埋地、冻结、睡眠或吸取","dice",147],
 ["小夜曲","使附近地面对手沉睡","sleep",187],
 ["镜光屏","保护范围内反射对方飞行道具","mirror",263],
 ["地鸣","踩踏地面，困住站立对手","earth",166],
 ["凛冬拳","卷起冰雪，接近后重拳出击","ice",184],
 ["火粟","向周围连续释放小爆炸","blast",143],
 ["火龙卷","火焰柱吸入并多次灼烧","fire",188],
 ["双流星","双向往返穿过场地，伴随风压","pair",213],
 ["天顶光","向上升起，垂直发射光束","ray",174],
 ["幽梦","吸引、催眠，睡眠时造成持续伤害","sleep",211],
 ["超频电池","赋予召唤者一次超频机会","power",99],
 ["摘星手","将对手带至空中连击后击落","bind",171],
 ["逐光枪","追击后向前刺出重击","blade",239],
 ["回音弹","射出能在场边反弹的音符","note",214],
 ["穿甲波","发射穿过目标的强能量弹","ray",187],
 ["飞叶","向前方连续发射叶片","leaf",190],
 ["火种阵","前方固定位置形成多段火柱","fire",155],
 ["尖喙","快速接近，连续点刺","bird",255],
 ["感应孢子","受到攻击才会向周围释放麻痹粉","sleep",271],
 ["疾风车","站到车顶搭乘，撞击途经对手","ride",236],
 ["黏糖","范围内的对手减速","time",222],
 ["软脚风","范围内地面对手滑倒，跳跃可躲","slip",196],
 ["雷网","在自身周围持续放电","storm",181]
];
// Shared index is zero-based. A paired flyby occupies one slot, not two.
// Source and status of rare exceptions are documented separately in docs/ITEM-COVERAGE.md.
const legendary=[4,5,14,20,22,23,24,25,26,28,29,38,39],
      mythical=[17,21,27,40,41,42,44,45,46], exception=[18,43];
const echoes=rows.map(([name,note,icon,ticks],code)=>{
 const tier=legendary.includes(code)?'legendary':mythical.includes(code)?'mythical':exception.includes(code)?'exception':'ordinary';
 return {name,note,icon,ticks,code,tier,rare:tier==='legendary'||tier==='mythical'};
});
const BALL_POOLS=Object.freeze({
 seed:Object.freeze(echoes.map(e=>e.code)),
 omega:Object.freeze(echoes.filter(e=>e.tier!=='ordinary').map(e=>e.code))
});
const ballCodes=(id,onlyInstalled=false)=>{
 const allowed=BALL_POOLS[id]||[];
 return onlyInstalled?allowed.filter(code=>B.partners?.[code]):allowed;
};
const rollBall=(l,id,forced)=>{
 const all=ballCodes(id);
 if(l.a.mode==='train'&&Number.isInteger(forced)&&all.includes(forced))return forced;
 const supplied=ballCodes(id,true),pool=supplied.length?supplied:all;
 const mass=code=>id==='omega'?(code===18?.32:code===43?.82:1):echoes[code].rare?.22:1;
 let score=random(l)*pool.reduce((s,code)=>s+mass(code),0);
 for(const code of pool)if((score-=mass(code))<0)return code;
 return pool.at(-1);
};
const valid=v=>v&&v.lives>0&&!v.respawn;
const exposed=v=>valid(v)&&!v.inv&&!v.buff.veil&&!v.hang&&v.held<0;
const canMove=v=>exposed(v)&&!v.shield;
const random=l=>((l.seed=(Math.imul(l.seed,1664525)+1013904223)>>>0)/4294967296);
const dist=(v,x,y)=>Math.hypot(v.x-x,v.y-51-y);
const projectile=(id,dmg,push,grow,angle,heavy=false)=>({id:'resonance:'+id,item:id,dmg,push,grow,angle,heavy});
const create=(loot,f,id,x,y,forced)=>{
 const isAid=id==='pilot',tab=isAid?B.BEACONS:echoes;
 const code=isAid?(loot.a.mode==='train'&&Number.isInteger(forced)&&tab[forced]?forced:Math.floor(random(loot)*tab.length)):rollBall(loot,id,forced);
 const d=tab[code],owner=f.i,skin=!isAid&&B.partners?.[code];
 const v=loot.a.fighters.filter(o=>o!==f&&valid(o)).sort((a,b)=>dist(a,x,y)-dist(b,x,y))[0];
 const face=sign((v?.x||640)-x)||f.face;
 const h={style:(isAid?'aid':'pulse')+(code+1),family:isAid?'aid':'pulse',id,code,icon:d.icon,name:skin?skin.name:d.name,skin:!!skin,trial:!!skin?.trial,age:0,originX:x,originY:y,face,startFace:face,x,y,owner,life:d.ticks,max:d.ticks,hp:isAid?(d.hp||28):code===16?24:Infinity,star:!!d.rare,phase:0,scale:1,flashes:0,hit:new Set(),charge:0,drift:0,ownerKey:f.id,trace:[],hits:0,pulse:0};
 loot.helpers.push(h);loot.metrics.assist++;
 loot.say(B.ITEMS[id].name+(skin?.trial?' · 试装 · ':isAid||skin?' · ':' · 效果测试 · ')+h.name,h.star?'#ffe976':'#baffff',84);
 loot.a.emit('got',x,y,f.id);loot.ping(x,y,'',B.ITEMS[id].color,73);
 return h;
};
function strike(l,h,f,move){
 if(!h.life||h.last===move)return;
 h.last=move;
 if(h.family==='pulse'){
   if(h.code===50||h.code===12)h.trigger=f.i+1;
   if(h.code!==16)return;
 }
 if(h.owner===f.i)return;
 if(h.family==='aid'&&B.beaconHit?.(l,h,f,move))return;
 h.hp-=move.def?.dmg||move.m?.dmg||7;h.x+=f.face*14;
 if(h.hp<=0){h.life=0;l.ping(h.x,h.y,'撤离','#f3ffff',59)}
}
function canLift(h,f){
 if(h.family!=='pulse'||h.carried||h.thrown||h.used||h.trigger||dist(f,h.x,h.y)>=72)return false;
 return h.code===7?h.life>1&&h.life<=51:h.code===12&&h.life>9
}
function releaseLink(l,h){
 if(!h.carried)return;
 const v=l.a.fighters[h.carried-1];if(v?.hand?.link===h)v.hand=null;
 h.carried=0
}
function takeBomb(l,f){
 const h=l.helpers.find(h=>canLift(h,f));
 if(!h)return false;
 f.hand={id:h.code===7?'fuse':'impactGlove',uses:1,charge:0,link:h};h.carried=f.i+1;f.queued=0;f.lockItem=4;l.metrics.pickup++;if(!f.human)l.metrics.botPickups++;
 l.say(h.code===7?'倒计时 · 赶快扔出！':'踏板拳 · 选好方向再投出！','#ffe157',38);return true
}
function tossBomb(l,f,b,d,k){
 const h=b.link;h.carried=0;h.thrown=true;h.throwFace=d;h.x=f.x+26*d;h.y=f.y-52;h.vx=d*(k&K.down?1.8:11.8);h.vy=k&K.up?-14:k&K.down?8:-5;h.owner=f.i;
 f.hand=null;f.lockItem=8;f.lag=7;l.a.emit('shot',h.x,h.y,f.id,1,d);l.metrics.throws++;
}
function step(l,h){
 const a=l.a,f=a.fighters[h.owner],t=h.age++,deck=a.pads[0],id=h.code;
 if(!valid(f)||--h.life<=0){releaseLink(l,h);h.life=0;return}
 const enemies=a.fighters.filter(v=>v!==f&&valid(v)).sort((a,b)=>dist(a,h.x,h.y)-dist(b,h.x,h.y));
 const o=enemies[0];if(!o){releaseLink(l,h);h.life=0;return}
 const dx=o.x-h.x,dy=o.y-51-h.y,side=sign(dx)||h.face,D=Math.hypot(dx,dy);
 h.face=side;h.trace=[];h.phase=t;if(h.flashes)h.flashes--;
 const fx=(x,y,r,col='#ffde65',n=17,str='')=>l.ping(x,y,str,col,r,n);
 const trace=(kind,x,y,X,Y,r=15,col='#fdea6c')=>h.trace.push({kind,x,y,X,Y,r,col});
 const cue=(x,y,r=112,color='#83ecff')=>trace('ring',x,y,x,y,r,color);
 const beam=(x,y,X,Y,r=15,col='#fdea6c')=>trace('beam',x,y,X,Y,r,col);
 const slip=(v,n=41)=>{if(!canMove(v))return;v.move=null;v.charging=null;v.vx=0;v.dizzy=Math.max(v.dizzy,n);v.queued=0};
 const status=(v,k,n)=>{if(!canMove(v))return;v.buff[k]=Math.max(v.buff[k]||0,n);if(k==='sleep'||k==='frost'||k==='root'||k==='bind')slip(v,n)};
 const tag=(v,x=h.x,y=h.y,p=0)=>{v.x+=clamp(x-v.x,-p,p);v.y+=clamp(y-v.y+51,-p,p);v.lastBy=f.i;v.afterHit=182};
 const hit=(v,dmg=8,push=8,angle=45,item='echo',face=sign(v.x-h.x)||side,heavy=false,grow=.07)=>{
  if(!exposed(v))return false;
  const ok=l.damage(f,v,projectile(item,dmg,push,grow,angle,heavy),face);
  if(ok){h.hits++;h.flashes=6}return ok;
 };
 const area=(x,y,r,dmg,push,angle,item='echo',heavy=false)=>{for(const v of enemies)if(dist(v,x,y)<r+20)hit(v,dmg,push,angle,item,sign(v.x-x)||side,heavy)};
 const follow=(speed,offset=0,height=0)=>{
  h.x+=clamp(dx-offset*side,-speed,speed);h.y+=clamp(dy-height,-speed*.92,speed*.92)
 };
 const shoot=(item,v,dmg=6,extra={})=>{
  const face=extra.face||side,life=extra.life||90;
  l.bullet(f,item,v,clamp(dy*.025,-4,4),life,extra.r||14,projectile(item,dmg,extra.push??6.4,extra.grow??.055,extra.angle??41),{x:h.x,y:h.y,vx:v*face,face,...extra});
  h.flashes=5;
 };
 const directed=(width,height,run)=>{
  for(const v of enemies)if(exposed(v)&&(v.x-h.x)*h.startFace>=-23&&(v.x-h.x)*h.startFace<=width&&Math.abs(v.y-51-h.y)<height)run(v)
 };
 const warp=(v,x,y)=>{fx(v.x,v.y-50,49,'#a7ffe5');v.x=x;v.y=y;v.floor=-1;v.vx=v.vy=0;v.lastBy=f.i;v.afterHit=138;v.stun=8;v.hang=0;v.airRise=v.airDash=true;fx(x,y-41,69,'#eaaaff')};
 const dash=(top,speed,span=t,dir=h.startFace)=>{
   if(span===0){h.x=dir>0?deck.x1-70:deck.x2+70;h.y=top;h.hit.clear()}
   h.x+=dir*speed;beam(h.x-dir*68,h.y,h.x-dir*16,h.y,13,'#86edff');
   for(const v of enemies)if(dist(v,h.x,h.y)<75&&!h.hit.has(v.i)&&hit(v,12,12,34,'rush',dir))h.hit.add(v.i)
 };
 const mirror=(x,y,r)=>{
   cue(x,y,r,'#85fff4');for(const s of [...a.shots,...l.shots])if(s.owner!==f.i&&Math.hypot(s.x-x,s.y-y)<=r+s.r){
    s.owner=f.i;s.vx=-s.vx;s.face=-s.face;s.hit.clear();if(s.type)s.id=f.id;fx(s.x,s.y,38,'#ccffff')
   }
 };
 const actor={l,h,a,f,t,deck,id,enemies,o,dx,dy,side,D,fx,trace,cue,beam,slip,status,tag,hit,area,follow,shoot,directed,warp,dash,mirror,exposed,canMove,dist,random};
 if(h.family==='aid')return B.beaconStep(actor);
 if(h.carried){
   const v=a.fighters[h.carried-1];
   if(v?.hand?.link!==h){h.carried=0;h.thrown=true;h.vx=0;h.vy=1;h.throwFace=h.face}
   else{h.x=v.x+v.face*37;h.y=v.y-52;h.face=v.face}
 }
 switch(id){
  case 0:
   if(t%49<28){beam(h.x,h.y,h.x+h.startFace*203,h.y,31,'#8ffaff');if(t%49===17)directed(221,60,v=>{if(hit(v,6,4,19,'ice'))status(v,'frost',43)})}break;
  case 1:{
   const height=Math.min(t*10,289,h.life*15);
   beam(h.x,h.y+18,h.x,h.y-height,23,'#75e496');h.scale=1+height/530;
   for(const v of a.fighters)if(valid(v)&&!v.buff.veil&&Math.abs(v.x-h.x)<46&&v.y>h.y-height-5&&v.y<h.y+112){
     const away=sign(v.x-h.x)||-sign(v.vx)||side;v.x=h.x+away*46;if(v.vx*away<0)v.vx=0;
   }break;}
  case 2:
   follow(4,38);if(t%47===21&&D<102){const up=dy<-10||t%94===68;hit(o,up?14:11,up?13:11,up?81:28,'fist',side,true);fx(h.x+side*50,h.y-11,62)}break;
  case 3:{
   if(!h.caught&&D<105&&canMove(o)){h.caught=o.i+1;h.began=t;h.life=75}
   const v=a.fighters[h.caught-1];if(!v)break;
   const tick=t-h.began;cue(h.x,h.y,90,'#e2a7ff');
   if(tick<61&&canMove(v)){tag(v,h.x,h.y,18);status(v,'bind',7);if(tick%10===2)hit(v,2.1,.8,60)}
   if(tick===61&&exposed(v)){if(v.pct>=112){v.lastBy=f.i;v.afterHit=90;v.vy=-46;v.stun=68;v.floor=-1;fx(v.x,v.y,128)}else hit(v,9,9,79)}
   break;}
  case 4:{const s=t%68,r=(t/68|0)%2?-1:1;if(s<11)beam(deck.x1,o.y-51,deck.x2,o.y-51,4,'#ffe36d');else dash(o.y-51,22,s-11,r);break;}
  case 5:
   if(t<43){h.x+=clamp(640-h.x,-10,10);h.y-=5.3;h.scale=1+t*.018}
   else {const x=deck.x1+(deck.x2-deck.x1)*(t-43)/139;beam(h.x,h.y,x,deck.y,t<54?4:29,'#cba2ff');if(t%15===4)area(x,deck.y-52,86,8,9,72,'laser')}break;
  case 6:
   h.y=h.originY-37;if(t>=16&&t<135&&t%7===2)shoot('laser',11.4,2.4,{visual:'coin',face:h.startFace,vy:0,r:12,life:89,push:2.6,angle:13,grow:.011});break;
  case 7:{
   if(h.thrown){h.x+=h.vx;h.vy+=.52;h.y+=h.vy;if(h.y>deck.y-20&&h.x>deck.x1&&h.x<deck.x2){h.y=deck.y-20;h.vy=0;h.vx*=.77}}
   h.scale=1+.35*(t/h.max)+.12*Math.sin(t*.38);cue(h.x,h.y,h.life<52?156:48,h.life<52?'#ff696e':'#ffe581');
   if(h.life===50)l.say('延时爆破 · 可拾取投掷！','#ff9981',38);
   if(h.life===1){
     releaseLink(l,h)
     if(random(l)<.055&&a.mode!=='train'){fx(h.x,h.y,65,'#fff',35,'哑火');break}
     l.detonate(f,'burn',h.x,h.y,161,19);fx(h.x,h.y,165,'#ff784b',25);
   }break;}
  case 8:
   if(D<168&&!h.charge){h.charge=23;h.drive=side}
   if(h.charge){h.x+=12*h.drive;if(--h.charge===0)h.life=1;if(D<72&&!h.hit.has(o.i)&&hit(o,12,12,31,'rush',h.drive))h.hit.add(o.i)}break;
  case 9:{
   const y=deck.y-52;
   if(t<31)h.y-=18;
   if(t>=31&&t<=85){h.y=-60;h.scale=1+(t-31)/17;cue(h.x,deck.y-12,143,'#ffd269')}
   if(t>85){h.y=Math.min(y,h.y+26);if(h.y!==y){for(const v of enemies)if(!h.hit.has(v.i)&&dist(v,h.x,h.y)<116&&hit(v,11,6,-64))h.hit.add(v.i);cue(h.x,deck.y-12,143,'#ffd269')}
    else if(!h.impact){h.impact=true;area(h.x,y,148,18,13,75,'weight',true);fx(h.x,y,175,'#ffcb6f',26);a.emit('slam',h.x,y,f.id,1.6);h.life=14}
   }break;}
  case 10:
   if(t>18&&t<144){beam(h.x,h.y,h.x+h.startFace*195,h.y-25,29,'#ff8953');if(t%12===0)directed(194,76,v=>hit(v,3,2,38,'flame',side,false,.012))}break;
  case 11:{
   const k=t%109;dash(deck.y-49,10.5,k,(t/109|0)%2?-1:1);if(k%12===0)area(h.x,h.y,66,3,4,69,'charge');break;}
  case 12:{
   if(h.used){beam(h.x,h.y,h.endX,h.endY,Math.max(3,h.life*1.6),'#ffca81');break}
   if(h.carried){h.trigger=0;break}
   if(h.thrown){
     const before=h.y+20;h.face=h.throwFace;h.x+=h.vx;h.vy+=.52;h.y+=h.vy;
     const pad=a.pads.filter(p=>p.active!==false&&h.x>=p.x1&&h.x<=p.x2&&before<=p.y&&h.y+20>=p.y).sort((p,q)=>p.y-q.y)[0];
     if(pad){h.y=pad.y-20;h.vx=h.vy=0}
     const target=enemies.find(v=>dist(v,h.x,h.y)<56||pad&&(v.x-h.x)*h.face>=0&&(v.x-h.x)*h.face<116&&Math.abs(v.y-51-h.y)<64);
     if(target)h.trigger=target.i+1;
     else if(pad){h.thrown=false;h.trigger=0;fx(h.x,h.y,31,'#ffd290',9)}
     else if(h.y>deck.y+290){h.life=0;break}
   }else if(!h.trigger&&o.vy>=0&&D<62)h.trigger=o.i+1;
   if(h.trigger){
     const v=a.fighters[h.trigger-1];h.trigger=0;
     if(!valid(v))break;
     h.endX=v.x;h.endY=v.y-63;beam(h.x,h.y,h.endX,h.endY,17);
     if(hit(v,16,16,h.thrown?31:82,'fist',h.thrown?h.throwFace:side,true)){
       h.used=true;h.life=8;fx(h.endX,h.endY,45,'#ffe985',11);a.emit('slam',h.endX,h.endY,f.id,1);
     }
   }break;}
  case 13:follow(5.8);if(t%24<12)cue(h.x,h.y,84);if(t%24===10)area(h.x,h.y,89,5,5,56,'charge');break;
  case 14:
   cue(h.originX,h.originY,159);follow(6.1);if(t%23===3){area(h.originX,h.originY,139,3,5,59,'charge');area(h.x,h.y,64,4,4,63,'charge')}break;
  case 15:
   if(t%65===28&&canMove(o)){const r=random(l);warp(o,r<.38?deck.x1-101:r<.76?deck.x2+101:640,deck.y-220)}break;
  case 16:
   follow(5.3,37);h.mimic=f.id;
   if(t%34===9){let m=f.move?.def||B.MOVES[f.id].tilt;
    if(m.shot||D>111)shoot('laser',10.8,4.2,{r:14});else hit(o,Math.max(4,m.dmg*.66),m.push*.8,m.angle);
    h.attacking=8}if(h.attacking)h.attacking--;break;
  case 17:
   if(t%62<36){h.x=o.x;h.y=o.y-6;h.scale=.47;cue(h.x,h.y,44,'#a480ff')}
   else if(t%62===36){h.scale=1.4;h.y-=54;area(h.x,h.y,65,10,10,82,'fist')}break;
  case 18:h.y=h.originY-48*Math.abs(Math.sin(t*.094));h.scale=1+.11*Math.sin(t*.18);break;
  case 19:
   h.x+=5.8*h.startFace;beam(h.x,h.y,h.x-h.startFace*96,h.y-31,41,'#87eeff');
   for(const v of enemies)if(canMove(v)&&dist(v,h.x,h.y-21)<88){v.x+=6.3*h.startFace;v.lastBy=f.i;v.afterHit=100;if(t%32===1)hit(v,3,3,17,'wave',h.startFace)}break;
  case 20:h.y-=2.65;h.scale=1.6;if(t%17===6)area(h.x,h.y,72,18,16,78,'flame',true);break;
  case 21:h.y-=4.1;h.x+=Math.sin(t*.086)*2;h.scale=1-t/h.max*.83;break;
  case 22:
   if(t%83===38){shoot('ice',18,12,{r:23,vy:0,pierce:1});directed(153,85,v=>status(v,'frost',46))}break;
  case 23:
   if(t<36)h.y-=3.7;
   else if(t%29===12){shoot('gust',15,1,{r:43,pierce:1,life:66});shoot('laser',14,6,{r:32,life:65,vy:4,angle:17})}break;
  case 24:
   h.y=h.originY-47+39*Math.sin(t*.058);if(t%36===12)area(h.x,h.y,47,8,12,44);
   if(t%54<33){beam(h.x,h.y,h.x+h.startFace*460,h.y,36,'#66e6ff');directed(464,75,v=>{if(canMove(v)){v.x+=4.55*h.startFace;v.vx+=.4*h.startFace;v.lastBy=f.i;v.afterHit=151}})}break;
  case 25:if(t===23){l.flip=141;l.say('重力倒转！','#cea8ff',48)}break;
  case 26:
   if(t%72<52){beam(h.x,h.y,h.x+h.startFace*340,h.y+40*Math.sin(.19*t),44,'#db9fff');if(t%9===0)directed(351,77,v=>hit(v,3,t%72===45?13:2.3,18,'wind',h.startFace,false,.018))}break;
  case 27:
   if(t%51===18)for(const v of enemies)if(canMove(v)&&v.floor<0){v.vy=24;v.fastFall=true;v.stun=19;v.lastBy=f.i;v.afterHit=174;fx(v.x,v.y-26,92,'#ffd677')}break;
  case 28:
   for(const s of [-1,1]){const x=h.x+s*(85+Math.sin(t*.036)*62);cue(x,h.y-40,82,'#85fcff');if(t%38===17)for(const v of enemies)if(dist(v,x,h.y-40)<110&&hit(v,6,6,65,'ice'))status(v,'frost',31)}break;
  case 29:if(!t){f.buff.powerGift=282;fx(f.x,f.y-47,100,'#ffe164',34,'强化')}break;
  case 30:
   follow(5.3,19);h.y-=Math.cos(t*.15)*4;if(t%41>18&&t%7===4&&D<=107)hit(o,4,t%41>32?11:3,40,'slash');break;
  case 31:{
    if(t<42)follow(11,110);else if(t%10===6)shoot('laser',13,2.5,{visual:'star',push:2.7,grow:.019,r:13,vy:clamp(dy*.07,-5,5)});break;}
  case 32:
   if(t===42){const k=['night','root','frost','sleep','drain'][random(l)*5|0];if(k==='night')l.dark=105;else for(const v of enemies)status(v,k,k==='drain'?157:51);
   fx(h.x,h.y,161,'#ffbbef')}break;
  case 33:cue(h.x,h.y,167,'#ffe1fc');if(t%58===13)for(const v of enemies)if(v.floor>=0&&dist(v,h.x,h.y)<176)status(v,'sleep',68);break;
  case 34:follow(1.9,88);mirror(h.x,h.y,128);break;
  case 35:
   h.y=h.originY-Math.abs(Math.sin(t*.064))*76;if(t%49===46){fx(h.x,h.y,173);for(const v of enemies)if(v.floor>=0&&dist(v,h.x,h.y)<204){hit(v,6,3,76);status(v,'root',42)}}break;
  case 36:
   if(t%76<38){cue(h.x,h.y,148,'#aeeaff');if(t%76===14)for(const v of enemies)if(dist(v,h.x,h.y)<169)status(v,'frost',45)}
   else if(t%76===39)area(h.x,h.y,151,13,13,38,'fist',true);break;
  case 37:
   if(t%19===12){const x=h.x+Math.sin(t*.16)*82,y=h.y-26+Math.cos(t*.16)*36;fx(x,y,73,'#ffb965');area(x,y,74,6,7,69,'fire')}break;
  case 38:
   beam(h.x,h.y,h.x,h.y-230,57,'#fc7849');for(const v of enemies)if(canMove(v)&&dist(v,h.x,h.y-88)<151){tag(v,h.x,h.y-57,4.7);if(t%14===5)hit(v,3,h.life<23?13:2,84,'fire',side,false,.01)}break;
  case 39:{
   const r=(t/54|0)%2?1:-1;dash(deck.y-66,23,t%54,r);trace('twin',1280-h.x,h.y-106,0,0,30,'#ffacc0');
   for(const v of enemies)if(canMove(v)){if(dist(v,1280-h.x,h.y-106)<69)hit(v,7,9,38,'rush',-r);else if(D<169)v.x+=2.4*r}break;}
  case 40:
   if(t<37){h.y=Math.max(80,h.y-14);h.x+=clamp(dx,-7,7)}
   else if(t<136){beam(h.x,h.y,h.x,deck.y,t<67?5:44,'#ff97d2');if(t>=67&&t%14===0)for(const v of enemies)if(Math.abs(v.x-h.x)<75)hit(v,7,7,79,'laser')}break;
  case 41:
   cue(h.x,h.y,204,'#e49cfe');for(const v of enemies)if(canMove(v)&&dist(v,h.x,h.y)<225){tag(v,h.x,h.y,2.5);if(t%64===29){status(v,'sleep',61);status(v,'drain',61)}}break;
  case 42:if(t===16){f.power=100;fx(f.x,f.y-65,90,'#ffdf60',29,'超频就绪')}break;
  case 43:
   if(!h.caught){follow(5.6,10);if(D<73&&canMove(o)){h.caught=o.i+1;h.began=t;h.life=75}}
   else {const v=a.fighters[h.caught-1],s=t-h.began;if(s<55&&canMove(v)){h.y-=3.6;tag(v,h.x,h.y,20);status(v,'bind',8);if(s%10===5)hit(v,2,.6,78)}else if(s===56)hit(v,12,15,-72,'slash',side,true)}break;
  case 44:follow(7.7,62);if(t%65===24){beam(h.x,h.y,h.x+side*133,h.y-22);if(D<159)hit(o,16,14,56,'slash',side,true)}break;
  case 45:if(t%36===19)shoot('laser',9.6,5,{visual:'note',bounce:4,life:222,r:18});break;
  case 46:if(t%71===41)shoot('laser',24,15,{pierce:1,push:13,r:30});else if(t%71<33&&t%12===0)shoot('laser',13,3,{pierce:1,r:10});break;
  case 47:if(t%8===3)shoot('laser',9.6,2.5,{face:h.startFace,visual:'leaf',vy:Math.sin(t*.11)*2.6,push:2.9,r:12,grow:.02});break;
  case 48:{
    const x=h.x+h.startFace*117;if(t>17){beam(x,h.y,x,h.y-132,36,'#ff9957');if(t%9===0)area(x,h.y-53,72,3.3,3,77,'fire')}break;}
  case 49:follow(7.1,20,14);if(t%12===9&&D<84)hit(o,2.4,t%48===45?9:2,20,'peck');break;
  case 50:if(h.trigger){h.trigger=0;fx(h.x,h.y,165,'#e6a6ff',27);for(const v of enemies)if(dist(v,h.x,h.y)<179)status(v,'root',58)}break;
  case 51:{
    const step=h.drive||3.8,x=h.x;h.x+=step;
    h.drive=h.x<deck.x1+15?5:h.x>deck.x2-15?-5:step;h.y=deck.y-37;h.face=sign(h.drive);
    h.riders=[];h.rider=0;
    for(const v of a.fighters){
      const onTop=v.ride===h||v.y>=h.y-13&&v.y<=h.y+Math.max(1,v.vy);
      if(!valid(v)||v.stun||v.drop||v.hang||v.held>=0||!onTop||Math.abs(v.x-x)>54||v.vy<0||v.input&K.down)continue;
      v.x+=h.x-x;v.ride=h;v.floor=0;v.y=h.y-8;v.vy=0;v.jumps=1;v.airRise=v.airDash=v.airGuard=true;v.fastFall=false;
      h.rider=v.i+1;h.riders.push(v.i);
    }
    for(const v of enemies)if(!h.riders.includes(v.i)&&dist(v,h.x,h.y)<56&&t%13===6)hit(v,8,11,40,'rush',sign(h.drive));break;}
  case 52:cue(h.x,h.y,166,'#ffced7');for(const v of enemies)if(dist(v,h.x,h.y)<176)status(v,'slow',16);break;
  case 53:cue(h.x,h.y,156,'#a4edff');if(t%45===12)for(const v of enemies)if(v.floor>=0&&dist(v,h.x,h.y)<161)slip(v,32);break;
  case 54:cue(h.x,h.y,115+17*Math.sin(t*.2));if(t%19===4)area(h.x,h.y,118,4,7,68,'charge');break;
 }
}
Object.assign(B,{ECHOES:echoes,BALL_POOLS,ballCodes,rollBall,echoCreate:create,echoTick:step,echoStrike:strike,takeBomb,tossBomb,canLift});
})(globalThis.Rush);

