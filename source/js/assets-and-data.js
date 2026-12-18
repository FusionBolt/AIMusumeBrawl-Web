
window.RUSH_ASSETS=@@FILE:source/packs/base-assets.json@@;
/* 芯动对决 · design data. World units: 1280 × 720, x right, y down; timing in 60 Hz ticks. */
(function(G) {
'use strict';
const B = G.Rush = {};
const KEYS = ['left','right','up','down','jump','light','heavy','skill','guard','grab','burst'];
const INPUT = Object.fromEntries(KEYS.map((k,i)=>[k,1<<i]));
const BINDINGS = [
  ['KeyA','KeyD','KeyW','KeyS','Space','KeyJ','KeyK','KeyL','KeyI','KeyU','KeyO'],
  ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Numpad0','Numpad1','Numpad2','Numpad3','Numpad5','Numpad4','Numpad6'],
];
const CAST = [
  { name:'澜音', alias:'NAMI', ai:'试玩 · NAMI', tag:'潮汐炮手', color:'#55dcff', ink:'#1461f7', light:'#aeffff', 
    speed:6.65, accel:0.90, mass:1.06, jump:15.6, power:1.01, reach:1.06, 
    moves:['声呐水弹','回潮飞梭','鲸落逆流','泡沫浮雷','深海回声'], trait:'横技能抛出折返飞梭；空中可借力滑行。下技能放置浮雷。'},
  { name:'烁橙', alias:'CORA', ai:'试玩 · CORA', tag:'爆燃拳手', color:'#ff955f', ink:'#ef3d1c', light:'#ffeba0',
    speed:6.25, accel:0.82, mass:1.065, jump:15.0, power:1.035, reach:0.96, 
    moves:['熔芯直拳','掠火摆拳','升焰勾拳','折焰 / 震地','日冕爆轰'], trait:'贴身拳击威力高。地面下技能后摆反打；空中下技能砸地。'},
  { name:'绮环', alias:'MINT', ai:'试玩 · MINT', tag:'回环武师', color:'#70ffd0', ink:'#008975', light:'#d9ffc8',
    speed:7.25, accel:1.05, mass:0.993, jump:15.8, power:0.98, reach:1.02, 
    moves:['往返气环','跳频推掌','螺旋升龙','镜面反制','千环连破'], trait:'成功反制或精准防御后，下一次气环、推掌或回场会增幅。'},
  { name:'绫星', alias:'LYRA', ai:'试玩 · LYRA', tag:'双星术士', color:'#dfa5ff', ink:'#873bdc', light:'#ffe0ff',
    speed:7.55, accel:1.11, mass:1.014, jump:16.25, power:1.04, reach:1.0,
    moves:['双子星矢','折光跃迁','星轨二折','逆引力井','群星坠落'], trait:'上技能冲高后再按横向 + 技能，空中可折向一次。下技能聚敌。'},
];
const STAGES = [
  {name:'云巅中继站',title:'SKY RELAY', key:'sky', accent:'#5ae2ff', shade:'#1554af', edge:'#fff4aa', note:'三层高台 · 争夺制高点',
   main:[170,1110,527], floats:[[259,508,387],[772,1021,387],[526,754,249]], spawn:[375,905,525,755], bpm:135, tonic:62},
  {name:'深蓝潜航舱',title:'ABYSS LINE', key:'night', accent:'#5dffdd', shade:'#6337b5', edge:'#ff86fa', note:'双向滑轨 · 随台移动',spawn:[400,880,522,758],
   main:[180,1100,534], floats:[[328,552,360,72,0.021,0],[728,952,360,72,0.021,Math.PI]], bpm:126, tonic:57},
  {name:'日落观测台',title:'SOLAR PEAK', key:'sunset', accent:'#ffbe55', shade:'#a83b61', edge:'#96fff5', note:'单层平地 · 边缘压制',spawn:[437,843,539,741],
   main:[229,1051,510], floats:[], bpm:144, tonic:65}
];
const EXTRA_STAGES=[
 {name:'回声闸庭',title:'ECHO BULWARK',key:'bulwark',accent:'#70eacf',shade:'#3b597e',edge:'#f5deab',note:'中央挡墙 · 要翻上墙顶或跳过去',
  main:[170,1110,532], floats:[[592,688,413],[361,523,444],[758,920,444]],spawn:[422,858,503,777],walls:[[592,688,413,532]],roof:[1],bpm:120,tonic:60,score:1},
 {name:'云港升降枢纽',title:'CLOUD LIFTS',key:'lifts',accent:'#96dbff',shade:'#55479c',edge:'#dcd0ff',note:'交错升降梯 · 踩上电梯等待接驳',off:'电梯停靠 · 保留高低层路线',
  main:[176,1104,536],floats:[[345,514,408,0,.021,0,87],[766,935,408,0,.021,Math.PI,87],[550,730,266]],spawn:[389,891,488,792],bpm:132,tonic:64,score:0},
 {name:'余烬冷却走廊',title:'EMBER CORRIDOR',key:'foundry',accent:'#ffb86e',shade:'#a14950',edge:'#fff0a5',note:'脚下预警后喷火 · 去中间安全带或踏上平台',off:'关闭喷火 · 三处高台保留',
  main:[167,1113,540],floats:[[288,505,392],[770,990,392],[550,730,431]],spawn:[444,836,523,757],bpm:145,tonic:55,score:2,fire:{period:390,lead:96,live:54,offset:130,height:112,lanes:[[252,515],[765,1028]]}},
];
STAGES.push(...EXTRA_STAGES);
const stagePoster={};
for(const s of EXTRA_STAGES){
 const roof=s.key==='bulwark',lift=s.key==='lifts';
 const bg=roof?['#11263a','#446764']:lift?['#1d2858','#6f6bad']:['#241629','#713f48'];
 let sets='';
 for(let i=0;i<10;i++){
  const x=24+i*132,top=335-((i*191)%160),w=74+((i*53)%58);
  if(roof)sets+='<path d="M'+x+' 720V'+(top+36)+'L'+(x+w/2)+' '+top+'L'+(x+w)+' '+(top+36)+'V720z" fill="#152e46" opacity=".55"/>';
  else if(lift)sets+='<path d="M'+x+' 720V'+top+'H'+(x+w)+'V720z M'+(x+8)+' '+(top+27)+'h'+(w-16)+'" fill="#27375d" stroke="#8dbcf1" stroke-opacity=".26" stroke-width="3"/>';
  else sets+='<path d="M'+x+' 720V'+top+'q0 -26 25 -26h36v30h-30v'+(720-top)+'z" fill="#261c32" opacity=".61"/>';
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><defs><linearGradient id="g" x2=".15" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="'+bg[0]+'"/><stop offset="1" stop-color="'+bg[1]+'"/></linearGradient><pattern id="p" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M0 56V0H56" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="1"/></pattern></defs><path fill="url(#g)" d="M0 0h1280v720H0z"/><circle cx="640" cy="207" r="106" fill="'+s.accent+'" opacity=".15"/><circle cx="640" cy="207" r="77" fill="'+s.accent+'" opacity=".14"/><path d="M0 386L250 214l195 145L674 184l226 174l183-136l197 110v388H0z" fill="#111e38" opacity=".37"/>'+sets+'<path d="M0 0h1280v720H0z" fill="url(#p)"/><path d="M0 585H1280 M0 624H1280" stroke="'+s.accent+'" opacity=".21" stroke-width="3"/></svg>';
 stagePoster[s.key]='data:image/svg+xml;base64,'+btoa(svg);
}
B.stagePoster=stagePoster;

const MODE = [
  {value:'solo',name:'人机对战',label:'1P × CPU'},
  {value:'watch',name:'观战',label:'CPU × CPU'},
  {value:'local',name:'同屏双人',label:'1P × 2P'},
  {value:'train',name:'自由练习',label:'TRAINING'},
];
const WORLD={w:1280,h:720,left:-169,right:1449,top:-190,bottom:852,gravity:.79,fall:17.9};
// start, active, endlag, damage, base, scaling, angle, forward, height, radius, optional traits.
// Angles use y up and are mirrored by facing. Hitbox centers use feet as the origin.
const M={};
function move(id,start,active,lag,dmg,push,grow,angle,dx,h,r,extra={}){
  M[id] = {id,start,active,lag,dmg,push,grow,angle,dx,h,r,...extra};
}
move('jab',3,4,9,4,4.4,0.045,24,52,52,35,{step:1.8});
move('jab2',4,4,10,5,5.6,0.051,23,57,57,38,{step:2.6});
move('jab3',5,5,13,7,8.8,0.095,44,61,56,37,{step:2.3});
move('tilt',6,5,14,8.5,8.7,0.091,33,67,55,42,{step:1.75});
move('uplight',6,7,12,8,8.6,0.088,79,16,99,54);
move('lowlight',5,6,12,7,7,0.075,57,57,24,42,{step:2});
move('dash',7,8,16,10,9.4,0.091,35,62,48,44,{step:5.4});
move('neutralAir',4,9,10,7,8,0.084,46,0,54,77);
move('frontAir',7,7,13,10.5,9.3,0.097,36,64,54,46);
move('backAir',6,6,15,12,10.1,0.101,31,-57,53,45,{back:true});
move('upAir',5,7,11,8,8.4,0.088,82,9,111,50);
move('downAir',9,9,16,11,9.2,0.090,-68,11,-4,53,{spike:true});
move('heavy',12,6,22,15,11.5,.118,34,74,60,55,{step:3.6,heavy:true});
move('upHeavy',11,7,22,14,11.0,.120,84,4,118,69,{heavy:true});
move('lowHeavy',13,7,21,13,10.8,.113,25,0,24,105,{heavy:true});
move('airHeavy',14,6,19,14,10.2,.109,32,70,45,51,{heavy:true});
move('grab',5,4,20,0,0,0,0,50,58,30,{grabs:true});
move('throw',4,1,15,9,9.2,.085,33,0,0,0);
move('rise',3,16,21,9,8.5,.088,68,12,78,61,{rise:true});
move('rush',7,12,17,11,9,.101,25,50,52,46,{drive:true});
move('sonar',8,2,21,7.6,7.7,.061,46,0,0,0,{shot:'sonar'});
move('weave',3,10,18,0,0,0,0,0,0,0,{counter:true});
move('hook',3,7,17,14,11,.110,64,46,65,59,{heavy:true,step:4.4});
move('turn',2,9,14,7,7.6,.071,48,21,58,50,{drive:true,velocity:16.1});
move('bubble',10,2,19,7,6.7,.058,46,0,0,0,{shot:'bubble'});
move('meteor',12,7,25,16,12,.12,32,83,55,61,{step:6.4,heavy:true});
move('loop',9,2,19,6,6.1,.052,55,0,0,0,{shot:'loop'});
move('twin',8,2,19,4.5,5.4,.058,38,0,0,0,{shot:'twin'});
move('mine',9,1,20,11,9.5,.09,68,0,0,0,{shot:'mine'});
move('drop',8,44,20,15,11,.108,55,0,12,69,{drop:true});
move('counter',3,21,19,0,0,0,0,0,0,0,{counter:true});
move('riposte',2,8,17,15,11.5,.11,42,12,60,100);
move('vortex',12,1,24,9,8.1,.085,75,0,0,0,{shot:'vortex'});
// Distinct original projectile families and a position marker; no fighter art dependency.
move('rail',13,1,21,8.3,7.1,.058,20,0,0,0,{shot:'rail'});
move('crescent',8,1,17,7.7,7.5,.063,63,0,0,0,{shot:'crescent'});
move('bookmark',6,1,15,0,0,0,0,0,0,0,{marker:true});
move('fan',10,1,21,3.8,4.8,.044,42,0,0,0,{shot:'fan'});
move('rift',11,1,23,9.6,9.2,.083,67,0,0,0,{shot:'rift'});
move('nova',14,11,28,21,14,.121,42,35,65,183,{super:true});
for (const [kit,c] of CAST.entries())Object.assign(c,{kit,key:'demo-'+kit,variant:'demo',size:1});
function buildKit(c,i=c.kit){
 const kit={}; for(const [id,m] of Object.entries(M))kit[id]={...m,dmg:m.dmg*c.power,dx:m.dx*c.reach,r:m.r*c.reach};
 Object.assign(kit.rise,[
   {velocity:19.6,r:67},{velocity:17.9,r:60,dmg:13},{velocity:20.0,r:59},{velocity:19.7,r:50}
 ][i]);
 Object.assign(kit.rush,[
   {velocity:12.3,angle:50},{velocity:11.9,dmg:14,dx:48,active:10},{velocity:10.1,angle:42,dx:61,r:53,active:9},{velocity:15.7,angle:56}
 ][i]);
 Object.assign(kit.nova,[
   {r:206,angle:60},{r:171,push:15.5},{r:185,dx:95},{r:215,angle:72}
 ][i]);
 if(c.id==='grok'){
  Object.assign(kit.rush,{velocity:13.2,angle:19,active:8,dx:68,r:43,dmg:9.8*c.power});
  Object.assign(kit.rise,{velocity:18.9,angle:49,active:13});
  Object.assign(kit.nova,{r:149,dx:145,angle:18});
 }
 if(c.id==='kimi'){
  Object.assign(kit.turn,{velocity:13.4,active:10});
  Object.assign(kit.rise,{velocity:18.1});Object.assign(kit.nova,{r:178,dx:0,h:116,angle:84});
 }
 if(c.id==='qwen'){
  Object.assign(kit.sonar,{start:6,lag:19,dmg:5.7*c.power});
  Object.assign(kit.mine,{start:8,lag:18,dmg:8.8*c.power,push:10.4,angle:80});
  Object.assign(kit.nova,{r:171,dx:75,angle:33});
 }
 if(c.id==='glm'){
  Object.assign(kit.rush,{velocity:9.7,dx:36,active:12,r:55,push:11,dmg:13.8*c.power});
  Object.assign(kit.weave,{start:5,active:16,lag:18});
  Object.assign(kit.hook,{angle:35,dx:64,step:3.4,dmg:16*c.power});
  Object.assign(kit.nova,{r:192,dx:0,h:0,angle:77});
 }
 return kit;
}
const MOVES=CAST.map(c=>buildKit(c));
Object.assign(B,{buildKit,KEYS,INPUT,BINDINGS,CAST,STAGES,WORLD,MODE,MOVES,
  neutral:['bubble','meteor','loop','twin'],down:['mine','drop','counter','vortex'],
  clamp:(x,a,b)=>Math.max(a,Math.min(b,x)), sign:(x)=>x<0?-1:x>0?1:0,
  dir:(mask)=>Number(!!(mask&INPUT.right))-Number(!!(mask&INPUT.left))});
})(globalThis);

