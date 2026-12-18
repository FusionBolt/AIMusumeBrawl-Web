
/* 59 independent support protocols. Positive durability means disarmable. */
(function(B){
'use strict';
const {clamp,sign,INPUT:K}=B;
const rows=[
 ["银霜守卫","飞梭巡回，近距冰杖封冻","ice",261,28],
 ["标准防线","近身升踢，远程发波","fist",271,30],
 ["小型音乐会","聚光灯收束，临时缩小出界区","note",284,0],
 ["方位雷","十字引爆，打击可推走雷芯","blast",270,32],
 ["短拳流","贴身反复连击，末段推开","fist",252,33],
 ["暮光飞刃","连斩后散成翼影换位","blade",294,36],
 ["银锋","冲刺追身，挡开飞弹","blade",274,29],
 ["牵引力场","抬升、重摔、推离","tele",240,26],
 ["停摆","先减速，后短暂停住对手","time",209,0],
 ["啄地器","入地、转移、连续钻击","bird",239,32],
 ["离子斩","突进、近斩、上挑轮换","blade",263,36],
 ["寻矿镐","横扫、反弹、挖掘补给","earth",262,32],
 ["破空天体","预警、逼近、广域撞击","weight",164,0],
 ["汤锅","捞近身目标并产出食物，否则飞盘","coin",268,34],
 ["焦灼翼","咆哮定身再喷火","fire",295,46],
 ["夜之臂","近身揪住再暗能投掷","bind",250,33],
 ["薄雾签","雾区随机触发异常状态","dice",236,0],
 ["蜂群导弹","多枚追踪火箭轮流点火","flare",222,26],
 ["刀术练习","贴地快速连斩，节奏加快","blade",242,31],
 ["四色回路","四个不同轨道的碰撞点","pair",232,0],
 ["风轮忍者","远程回旋镖，近距斩击","blade",245,31],
 ["落脚点","踏地钉住目标，接着击飞","tackle",229,30],
 ["铁壁重剑","缓行高耐久，重斩近敌","blade",294,83],
 ["重型护腕","远处巨拳与踢击，结束时可能送礼","fist",243,49],
 ["红钻","潜入地面上勾拳，组合拳后追击","earth",246,31],
 ["旧相机","快门短暂停止运动，附带持续伤害","bind",196,27],
 ["光轮组合","投出飞盘、翻滚冲锋、近身抛投","roll",255,33],
 ["云端吊车","从上方锁定后抓起，跳跃可挣脱","bind",203,27],
 ["咔嚓钳","弹跳夹住目标，随后抛出","tackle",215,23],
 ["高速列车","横穿舞台并带走接触的对手","ride",182,0],
 ["落石","在空中等待目标，落下后复位","weight",259,0],
 ["弹簧臂","跳动长拳，后半程高速连打","spring",258,29],
 ["折影刃","瞬移回台，远近交替飞刀与斩击","blade",261,32],
 ["雷迹","位移后从上空落雷","storm",213,23],
 ["双端反弹","纵移挡板将发光弹来回弹射","roll",296,0],
 ["追踪链","跳动锁定，再高速突进咬击","tackle",224,32],
 ["磁力贴","吸附并持续伤害，连按跳跃挣脱","bind",229,26],
 ["集束塔","卫星护身，蓄能后发出宽射线","ray",226,45],
 ["雨幕","从远处向场内喷射密集弹幕","star",263,0],
 ["拳影","连续短拳后重拳或挑空","fist",192,33],
 ["遮阳伞","暂时遮住屏幕中部","drift",172,0],
 ["旋转陀螺","巡场旋转攻击","roll",242,14],
 ["变色流","蛇形与蛙跳攻击交替，换形间可击破","dice",281,25],
 ["星空巡逻","空中巡回，多方向开火","star",211,24],
 ["黑旋风","滚动追击，蓄力后重撞","roll",265,33],
 ["元素舱","瞬移，冰火电逐轮射击","tele",257,29],
 ["扑光网","追踪飞点，将网拍落下","bird",232,0],
 ["涂鸦笔","涂层贴住目标，持续缓慢伤害","leaf",227,0],
 ["火翼","上升后向下喷出扇形火浪","fire",237,37],
 ["设计图","画出能影响双方的障碍物","wall",234,25],
 ["夜幕","暂时遮暗战场","sleep",200,0],
 ["飞锤匠","持续抛出弧线重锤","fist",247,23],
 ["扰频","随机反转画面、输入或隐藏人物","flip",191,0],
 ["念波门","瞬移并射出念力波","ray",228,23],
 ["蓄势斩","积蓄能量后现身于对手旁，一次强斩","blade",148,0],
 ["偏航","平移视角与出界线","tele",219,0],
 ["高塔","在目标下方升起方柱，向上击飞","wall",212,0],
 ["数字合并","击打改变数字方向，相加到十引爆","dice",300,0],
 ["百宝袋","轮换治疗、冰冻、睡眠、偷取、增幅","power",263,31]
];
B.BEACONS=rows.map(([name,note,icon,ticks,hp],code)=>({name,note,icon,ticks,hp:hp||Infinity,code}));
B.beaconHit=(l,h,f,move)=>{
 if(h.code===42&&h.phase%94>24)return true;
 if(h.code===36&&move.m?.item==='ice')h.hp=1;
 return h.hp===Infinity;
};
B.beaconSense=(l,h,f,x,y,r,move)=>{
 if(h.code===3&&h.mine&&h.mine.last!==move&&Math.hypot(h.mine.x-x,h.mine.y-y)<r+25){h.mine.v=8*f.face;h.mine.last=move}
 if(h.code===57)for(const n of h.digits||[])if(n.last!==move&&Math.hypot(n.x-x,n.y-y)<r+29){n.v=f.face*7.4;n.last=move}
};
B.beaconStep=actor=>{
 const {l,h,a,f,t,deck,id,enemies,o,dx,dy,side,D,fx,trace,cue,beam,slip,status,tag,hit,area,follow,shoot,directed,warp,dash,mirror,exposed,canMove,dist,random}=actor;
 const ground=deck.y,clampX=x=>clamp(x,deck.x1+18,deck.x2-18);
 const swipe=(r=101,p=7,d=8,ang=53,n=17)=>{
  const x=h.x+side*r*.64,y=h.y-10;beam(h.x,h.y,x,y,n,'#fff397');
  if(D<r+21)hit(o,d,p,ang,'slash',side,d>=12);
 };
 const blink=(x,y)=>{fx(h.x,h.y,64,'#d5a6ff');h.x=x;h.y=y;fx(x,y,64,'#e498ff')};
 const stunZone=(r=169,n=32)=>{cue(h.x,h.y,r);for(const v of enemies)if(dist(v,h.x,h.y)<r)slip(v,n)};
 const latched=()=>a.fighters[h.target-1];
 const bind=(v,n=6)=>{if(canMove(v)){tag(v,h.x,h.y,15);status(v,'bind',n)}};
 const supportDrop=(id,x,y)=>{if(l.pool.some(d=>d.key===id))l.drop(id,x,y,{vx:(random(l)-.5)*7,vy:-6})};
 switch(id){
  case 0:{
   const phase=t%78;h.x+=clamp(dx,-4,4);h.y+=clamp(dy,-4,4)+Math.sin(.1*t)*2;
   if(phase>12&&phase<24){beam(h.x,h.y,h.x+side*112,h.y-66,9,'#9de7ff');if(phase===16&&D<147&&hit(o,8,5,33,'ice'))status(o,'frost',42)}
   if(phase===62&&D>138)shoot('ice',8,5);break;}
  case 1:
   if(D>147){if(t%50===8)shoot('laser',11,5.5,{r:21,push:8,bounce:1})}
   else {if(t%34===7){h.y-=34;swipe(116,11,12,73)}h.y+=clamp(h.originY-h.y,-4,4)}break;
  case 2:{
   const strength=Math.min(1,t/67,h.life/46);h.y=ground-145+12*Math.sin(.09*t);h.x=640;
   l.zoom=strength;for(let k=0;k<5;k++){const x=640+Math.cos(.02*t+k*1.24)*480;beam(640,ground-396,x,ground,11,['#ffd75f','#ffa2f9','#94f9ff'][k%3])}
   if(t%41===17)fx(h.x,h.y,128,'#b8f0ff');break;}
  case 3:{
   const z=t%86;
   if(z===0)h.mine={x:clampX(o.x),y:ground-22,v:0};
   const m=h.mine;if(!m)break;m.x=clampX(m.x+m.v);m.v*=.95;
   trace('spark',m.x,m.y,0,0,21,'#ff6454');
   if(z>=49){const d=z<65?4:24;beam(m.x-178,m.y,m.x+178,m.y,d,'#ff9a61');beam(m.x,m.y-223,m.x,m.y+85,d,'#ffbe71')}
   if(z===66){for(const v of enemies)if(Math.abs(v.x-m.x)<43&&Math.abs(v.y-51-m.y)<223||Math.abs(v.y-51-m.y)<54&&Math.abs(v.x-m.x)<200)hit(v,15,13,57,'burn');fx(m.x,m.y,108,'#ff8d54')}
   if(z===77)h.mine=null;break;}
  case 4:
   follow(5.7,38);if([6,15,24].includes(t%48))swipe(74,3,3,25);if(t%48===33)swipe(101,12,11,38);break;
  case 5:{
   const s=t%96;if(s<61){follow(5.5,53);h.scale=1.1;if(s%15===7)swipe(108,s<48?4.5:11,7)}
   else {h.scale=.45;h.y-=Math.cos((s-61)*.09)*6;h.x+=clamp(dx+76*side,-10,10);for(let i=0;i<3;i++)trace('twin',h.x+Math.cos(t*.11+i*2)*44,h.y+Math.sin(t*.11+i*2)*22,0,0,14,'#bf84ff')}break;}
  case 6:
   follow(9,37);mirror(h.x,h.y,62);if(t%21===11)swipe(112,8,7,35,9);break;
  case 7:{
   const k=t%74;if(k<28){follow(3.2,127);cue(o.x,o.y-56,68,'#c69bff')}
   if(D<332&&canMove(o)){if(k>=28&&k<50){o.vy=-5.4;o.floor=-1;slip(o,6);beam(h.x,h.y,o.x,o.y-56,8,'#daabff')}
    if(k===50){hit(o,10,13,-61,'push');fx(o.x,o.y-42,77,'#cd9dff')}}
   break;}
  case 8:
   h.y-=Math.sin(t*.05);for(const v of enemies){if(t<102)status(v,'slow',16);else if(t===105)status(v,'root',56)}if(t===104)fx(h.x,h.y,350,'#c4bbfb');break;
  case 9:{
   const r=t%65;if(r<29){h.x=clampX(o.x);h.y=ground-5;h.scale=.39;cue(h.x,h.y,48)}
   else{h.scale=1.16;h.y=ground-43-Math.sin((r-29)*.087)*84;if(r%8===0)area(h.x,h.y,65,5,6,73,'peck')}break;}
  case 10:{
   let r=t%76;if(r===0)h.dir=side;
   if(r<18){h.x+=h.dir*12;beam(h.x,h.y,h.x-h.dir*92,h.y,11,'#a3fdfd');if(r===12)area(h.x,h.y,81,7,8,33)}
   else {follow(6.9,53);if(r===37)swipe(131,6,9,20);if(r===53)swipe(124,12,10,81)}
   break;}
  case 11:
   h.x+=clamp(dx,-4.8,4.8);h.y=ground-42-130*Math.abs(Math.sin(t*.056));
   if(t%56===54){area(h.x,h.y,94,9,10,84,'earth');fx(h.x,h.y,83);if(random(l)<.44)supportDrop(random(l)<.5?'berry':'lance',h.x,h.y-48)}break;
  case 12:
   h.x=640;h.scale=1+t*.019;h.y=-64+Math.max(0,t-41)*5;cue(640,ground,282,'#ff907b');
   if(t===137){area(640,ground-54,288,20,17,77,'earth',true);fx(640,ground-60,298,'#ff8c5e',32);a.emit('slam',640,ground,f.id,1.6)}break;
  case 13:{
   const r=t%93;if(r<31){follow(3.6,65);if(D<177&&canMove(o))h.target=o.i+1}
   if(r===32&&!latched())shoot('laser',12,6,{visual:'coin'});
   if(latched()&&r>=31&&r<=59){bind(latched());beam(h.x,h.y,h.x+side*52,h.y-84,11)}
   if(r===62&&latched()){hit(latched(),9,12,76,'stew');supportDrop('berry',h.x+46,h.y-56);h.target=0}break;}
  case 14:
   h.scale=1.5;h.y=ground-86;if(t%96===15)stunZone(247,24);
   if(t%96>=35&&t%8===4)shoot('flame',10,4,{r:27,life:33,vy:Math.sin(t*.12)*2,push:5});break;
  case 15:
   if(t%55<27)follow(5.8,32);
   else if(t%55===27&&D<161&&canMove(o))h.target=o.i+1;
   else if(t%55<45&&latched()){bind(latched());cue(h.x,h.y,53,'#b588fe')}
   else if(t%55===45&&latched()){hit(latched(),13,13,28,'bind',-side,true);h.target=0}break;
  case 16:
   cue(h.x,h.y,191,'#d698ff');if(t%39===7)for(const v of enemies)if(dist(v,h.x,h.y)<202)status(v,['slow','root','sleep','drain','reverse'][random(l)*5|0],59);break;
  case 17:
   if(t%82<50&&t%11===2)shoot('rocket',3,6,{seek:true,vy:-6,life:66,r:13,push:7});break;
  case 18:
   follow(6.7,47);if(t%(t>112?13:22)===7)swipe(109,7,6.6,33,10);break;
  case 19:
   for(let i=0;i<4;i++){
    const x=640+(i%2?-1:1)*Math.sin(.022*t+i*1.57)*367,y=ground-43-76*(i%3)+Math.cos(.071*t+i)*43;
    trace('twin',x,y,0,0,32,['#ff8b77','#9efffd','#d18aff','#ffdf66'][i]);if(t%15===2)area(x,y,51,i===3?3:6,i===3?11:7,28)
   }break;
  case 20:follow(3.8,48);if(t%34===13){if(D>113)shoot('laser',13,7,{visual:'star',r:17});else swipe(121,10,10,42)}break;
  case 21:{
   const r=t%84;follow(5.5,27);if(r===23&&D<124){status(o,'root',41);fx(o.x,o.y-9,55)}if(r===55)swipe(132,14,13,38);break;}
  case 22:follow(2.05,56);if(t%73>42&&t%73<57)beam(h.x,h.y,h.x+side*131,h.y-82,8);if(t%73===59)swipe(169,16,19,42,26);break;
  case 23:
   if(t%68===17){const x=o.x-side*52;trace('spark',x,o.y-76,0,0,56,'#f6b292');fx(x,o.y-76,81);area(x,o.y-74,100,12,11,61,'fist')}
   if(t%68===44)swipe(169,11,12,27);if(h.life===3&&random(l)<.55)supportDrop('lance',f.x,f.y-83);break;
  case 24:{
   const r=t%82;if(r<21){h.x=o.x;h.y=ground-10;h.scale=.38}else if(r===21){h.y-=49;h.scale=1.24;swipe(94,7,6,83)}
   else{follow(r>61?13:5.3,27);if(r===34||r===44)swipe(76,4,4);if(r===73)swipe(109,12,12,33)}break;}
  case 25:
   follow(2.4,153);if(t%85>26&&t%85<53)cue(o.x,o.y-52,123,'#7ceefe');
   if(t%85===54){fx(o.x,o.y-51,168,'#fff',14);for(const v of enemies)if(dist(v,o.x,o.y-51)<161){status(v,'root',39);status(v,'drain',114)}}break;
  case 26:{
   const r=t%89;if(r===15)shoot('laser',11,6,{visual:'coin',bounce:2,life:136,r:21});if(r>27&&r<58){follow(10);if(r%14===3)area(h.x,h.y,66,6,7,23)}
   if(r===66&&D<117&&canMove(o))hit(o,10,13,79,'bind',-side);break;}
  case 27:{
   const r=t%101;if(r<26){h.x=o.x;h.y=Math.max(51,o.y-231)}
   if(r>=26&&r<43)h.y+=10;beam(h.x,36,h.x,h.y,5,'#efe8d6');
   if(r===43&&D<94&&canMove(o)){o.buff.lift=34;o.lastBy=f.i;o.afterHit=172;o.mash=0}
   if(r>43)h.y=Math.max(44,h.y-10);break;}
  case 28:
   if(!h.target){follow(6.6,31);h.y+=Math.sin(.21*t)*3;if(D<76&&canMove(o)){h.target=o.i+1;h.began=t}}
   else if(t-h.began<37){bind(latched());if(t%12===2)hit(latched(),3,1,37)}
   else{hit(latched(),10,12,37,'bite',side,true);h.target=0}break;
  case 29:{
   const d=h.startFace;
   if(t===0)h.x=d>0?deck.x1-100:deck.x2+100;
   h.y=ground-59;h.scale=2.1;h.x+=d*8.85;
   for(const v of enemies)if(canMove(v)&&dist(v,h.x,h.y)<79){v.x=h.x+d*27;v.stun=5;v.vx=7.9*d;v.lastBy=f.i;v.afterHit=165;v.y=h.y+52;v.vy=0}break;}
  case 30:
   if(!h.fall){h.y=Math.max(ground-261,h.y-8);h.x+=clamp(dx,-2.3,2.3);if(h.y<=ground-260&&Math.abs(dx)<52)h.fall=25}
   else {h.y=Math.min(ground-31,h.y+19);if(h.y>=ground-32&&h.fall>6){area(h.x,h.y,82,15,13,70,'weight');h.fall=6}h.fall--}break;
  case 31:
   h.x+=clamp(dx,-2,2);h.y=ground-49-71*Math.abs(Math.sin(t*.089));if(t%(t>136?9:32)===5)swipe(176,t>136?5:8,t>136?3:8,51,13);break;
  case 32:
   if(h.x<deck.x1||h.x>deck.x2||t%95===1)blink(clampX(o.x-side*161),o.y-53);
   if(t%37===17&&D>131)shoot('laser',14,6,{visual:'blade',r:18});else {follow(4.4,69);if(t%29===13)swipe(141,10,9,32)}
   break;
  case 33:{
   const r=t%66;if(r===2){blink(clampX(o.x-side*86),o.y-135);h.aim=o.x}if(r>2&&r<34)beam(h.aim,41,h.aim,ground,r>27?26:3,'#ffe14b');
   if(r===30)for(const v of enemies)if(Math.abs(v.x-h.aim)<65)hit(v,13,10,80,'charge');break;}
  case 34:{
   const z=t%148,x=deck.x1+35+(deck.x2-deck.x1-70)*(1-Math.abs(74-z)/74),y=ground-94+68*Math.cos(t*.048);
   beam(deck.x1+35,y-48,deck.x1+35,y+48,11);beam(deck.x2-35,y-48,deck.x2-35,y+48,11);trace('twin',x,y,0,0,18,'#ccffff');if(t%5===0)area(x,y,29,9,9,31);break;}
  case 35:{
   const r=t%74;if(r<39){h.y=ground-62-44*Math.abs(Math.sin(t*.16));h.dir=side;cue(o.x,o.y-45,48)}
   else if(r<60){h.x+=h.dir*15.9;if(r%9===0)area(h.x,h.y,76,10,11,26,'bite')}
   else follow(4,116);break;}
  case 36:{
   const v=latched();if(v&&exposed(v)){h.x=v.x;h.y=v.y-106;if(t%16===1)hit(v,2,.7,58,'drain',side,false,.004);
    if(v.pressed&K.jump)h.charge++;if(h.charge>=3){h.charge=0;h.target=0;h.x+=133*side;h.life=Math.min(66,h.life)}}
   else {follow(5.6,20);h.target=D<67&&canMove(o)?o.i+1:0}break;}
  case 37:
   for(let i=0;i<3;i++){const x=h.x+91*Math.cos(t*.044+2.09*i),y=h.y+91*Math.sin(t*.044+2.09*i);trace('twin',x,y,0,0,14,'#fca6df');if(t%12===1)area(x,y,33,3,6,44)}
   if(t%95>47&&t%95<79){beam(h.x,h.y,h.x+side*657,h.y,t%95<59?4:38,'#fb80f4');if(t%95===62)shoot('laser',27,16,{r:42,pierce:1,push:13,vy:0})}break;
  case 38:
   if(!t){h.x=h.startFace===1?deck.x1:deck.x2;h.y=ground-209}
   if(t%22===15)for(const j of [-1,0,1])shoot('laser',8,5,{r:16,vy:2.2+j*2+Math.sin(t*.13),face:h.startFace,life:135});break;
  case 39:follow(6,36);if(t%52<29&&t%6===0&&D<92)hit(o,2.3,1,38,'fist',side,false,.014);if(t%52===34)swipe(117,14,13,t%104<52?28:81);break;
  case 40:
   l.cover=Math.min(1,t/39,h.life/42);break;
  case 41:
   h.x=640+Math.sin(.026*t)*383;h.y=ground-54+Math.sin(.117*t)*23;cue(h.x,h.y,54,'#e6f873');if(t%12===7)area(h.x,h.y,68,5,6,35);break;
  case 42:{
   const r=t%94;h.scale=r<25?.85:1.47;
   if(r<25)follow(3,89);else if(r<58){h.x+=side*7;h.y=ground-27+9*Math.sin(t*.34);if(r%12===1)area(h.x,h.y,74,7,8,25)}
   else {h.x+=clamp(dx,-5.2,5.2);h.y=ground-48-141*Math.sin((r-58)*.087);if(r===89)area(h.x,h.y,101,12,10,69)}break;}
  case 43:
   h.x=640+344*Math.sin(t*.05);h.y=ground-217+61*Math.sin(t*.12);
   if(t%29===14)for(let k=-1;k<=1;k++)shoot('laser',7.5,4.5,{face:k||1,vx:k*7.5,vy:9,r:9,push:4});break;
  case 44:
   if(t<155){follow(8.7);if(t%27===9&&D<91)hit(o,7,7,29)}
   else if(t<192){h.dir=side;cue(h.x,h.y,64+Math.sin(t)*14,'#ffe765')}
   else{h.x+=h.dir*15;beam(h.x,h.y,h.x-h.dir*91,h.y,13);if(t%7===1)area(h.x,h.y,71,18,16,22,'rush',true)}break;
  case 45:
   if(t%75===1){blink(clampX(o.x-side*172),o.y-96);h.element=['ice','flame','charge'][Math.floor(t/75)%3]}
   if(t%75>14&&t%75<58&&t%14===7)shoot(h.element||'charge',10,6,{vy:2.7,r:17});break;
  case 46:{
   const r=t%76,lead=t>=76?clamp((r-7)/21,0,1):0;
   const x=(640+283*Math.sin(.051*t))*(1-lead)+clampX(o.x+o.vx*6)*lead,y=(ground-71+63*Math.sin(.13*t))*(1-lead)+(o.y-61)*lead;
   if(r<32){h.x=x;h.y=y-94}if(r<43){trace('twin',h.x,h.y+94,0,0,15,'#fbcb78');if(r>31)cue(h.x,h.y+94,112,'#ffa96c')}
   if(r===43){h.y+=91;area(h.x,h.y,112,13,12,72);fx(h.x,h.y,102)}break;}
  case 47:
   if(t%51===19){h.target=o.i+1;status(o,'drain',73)}if(latched())latched().buff.paint=3;break;
  case 48:
   if(t<33){h.y-=4.9;h.scale=1+t*.032}
   else if(t%18===4)for(const j of [-1,0,1])shoot('flame',9,5,{r:24,vy:4.9+2.1*j,push:5.2,life:49});break;
  case 49:{
   const r=t%76;if(r===13){h.aim=clampX(o.x);l.field(f,'pad',h.aim,ground-28,48,89)}
   if(r>13&&r<34)cue(h.aim,ground-28,48,'#fc8fee');if(r===52)supportDrop('slick',h.x,h.y);break;}
  case 50:if(t===15)l.dark=168;break;
  case 51:
   follow(2,188);if(t%24===12)shoot('laser',7.8,9,{r:21,vy:clamp(dy/Math.max(2,Math.abs(dx)/7.8)-.19*(Math.abs(dx)/7.8+1),-11,3),gravity:.38,visual:'fist',push:9});break;
  case 52:if(t===14){const k=random(l);if(k<.34)l.flip=156;else if(k<.67)for(const v of enemies)status(v,'reverse',156);else l.hide=127}break;
  case 53:if(t%68===9)blink(clampX(o.x-side*197),o.y-53);if(t%68===34)shoot('laser',14,12,{r:19,pierce:true,visual:'star',push:11});break;
  case 54:
   if(t<80)cue(h.x,h.y,30+t*.61,'#ffc966');
   if(t===86){blink(o.x-side*49,o.y-44);h.dir=side}
   if(t>=86&&t<100)beam(h.x-58,h.y+74,h.x+127,h.y-96,17,'#96fff5');
   if(t===92)area(h.x,h.y,142,21,19,29,'blade',true);break;
  case 55:l.pan=h.startFace*Math.min(1,t/42,h.life/41)*258;break;
  case 56:{
   const r=t%97;if(r===0)h.aim=clampX(o.x);
   if(r<37)cue(h.aim,ground-17,72,'#f9d967');
   else {const height=Math.min(1,(r-37)/13,(97-r)/27)*235;beam(h.aim,ground,h.aim,ground-height,62,'#8bd7fa');if(r===47)for(const v of enemies)if(Math.abs(v.x-h.aim)<94&&v.y>ground-height-71)hit(v,13,14,84,'earth')}
   break;}
  case 57:{
   if(!t)h.digits=[{n:3,x:deck.x1+35,v:2.6,y:ground-53},{n:7,x:deck.x2-35,v:-2.6,y:ground-53},{n:4,x:deck.x1+88,v:2.9,y:ground-159},{n:6,x:deck.x2-52,v:-2.1,y:ground-159}];
   for(const n of h.digits){if(n.gone)continue;n.x+=n.v;if(n.x<deck.x1||n.x>deck.x2)n.v=-n.v;
    trace('digit',n.x,n.y,n.n,0,19,'#ffdf65');
    for(const m of h.digits)if(m!==n&&!m.gone&&n.n+m.n===10&&Math.abs(n.x-m.x)<38){m.gone=n.gone=true;area(n.x,n.y,181,17,14,46,'burn');fx(n.x,n.y,186,'#ffa76a',26,'10');break}
   }break;}
  case 58:
   if(t%51===20){const n=random(l)*5|0;switch(n){
    case 0:l.heal(f,14);break;case 1:status(o,'frost',39);break;case 2:status(o,'sleep',43);break;
    case 3:if(o.hand&&!o.hand.link&&!f.hand&&canMove(o)){f.hand=o.hand;o.hand=null}else {const p=Math.min(o.power,17);o.power-=p;f.power=Math.min(100,f.power+p)}break;
    case 4:f.buff.powerGift=111;break}fx(h.x,h.y,94,'#ffbfdb')
   }break;
 }
};
})(globalThis.Rush);

