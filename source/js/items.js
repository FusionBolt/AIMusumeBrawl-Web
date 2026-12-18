
/* LINK RUSH · original item rules. Presentation lives in cargo.js. Use deterministic
   independent RNG streams: bots may be replaced by an input tape during replay. */
(function(B){
'use strict';
if(!B.ECHOES&&typeof module!=='undefined'&&module.exports)require('./resonance.js');
if(!B.BEACONS&&typeof module!=='undefined'&&module.exports)require('./beacons.js');
const {INPUT:K,clamp,sign,dir,WORLD:W}=B;
const live=f=>f&&f.lives>0&&!f.respawn;
const across=x=>x<0?K.left:x>0?K.right:0;
const delta=(x,y,target)=>Math.hypot(x-target.x,y-target.y+48);
const arrows=K.left|K.right|K.up|K.down;
const T={
  supply:['补给','#75ffe0'],wear:['装备','#9feaff'],bat:['近战','#ffd063'],gun:['射击','#9fd1ff'],
  toss:['投掷','#ff9278'],field:['机关','#eda9ff'],cache:['货箱','#ffe9a8'],drone:['援护','#56ffe9'],clash:['争夺','#ffdb62']
};
const data={},list=[];
function group(group,rows){
 for(const [key,name,icon,action,uses=1,weight=1] of rows){
   if(data[key])throw Error('item id: '+key);
   const item={key,name,group,icon,action,uses,weight,color:T[group][1]};
   data[key]=item;list.push(item);
 }
}
group('supply',[
 ['berry','汽泡果','berry','恢复 8–18% 伤害',1,2.1],['juice','活力罐','can','恢复 32% 伤害',1,1.8],
 ['pulse','脉冲心','heart','恢复 68% 伤害',1,.5],['care','急救舱','med','伤害达到 100% 时恢复 72%，否则可转投',1,.66],
 ['sprig','续航芽','leaf','逐渐治疗，被近身击中会易主',1,.8],['oasis','修护泉','plus','按轻击投出，落地展开共享修护区',1,.85]
]);
group('wear',[
 ['giant','扩容芯','up','触碰后暂时变大，增强攻防'],['mini','压缩芯','down','触碰变小、攻防降低，留意移动轨迹'],
 ['veil','无敌星','superstar','直接碰触即无敌 5 秒，防击飞和抓投，但出界仍丢命',1,2.12],['alloy','重装甲','armor','触碰后金属化，更重、更快下坠'],
 ['skate','弹簧靴','wing','提高移速与跳跃高度'],['flare','火芯糖','fire','自动喷出短焰，稍微加速'],
 ['delay','时滞表','time','拖慢对手，偶尔作用于自己',1,.74],['shrink','逆相电','bolt','压缩对手，有概率反噬',1,.64],
 ['mirror','反射片','mirror','自动反弹来自前方的飞行道具'],['spin','旋光轮','ring','起跳时产生近身旋击'],
 ['rear','背防片','shield','可抵消三次背后攻击，抓投例外'],['glide','风筝尾','leaf','空中按住跳跃可缓降'],
 ['fuel','喷射背包','jet','空中按住跳跃向上推进，消耗燃料']
]);
group('bat',[
 ['lance','光锥刃','blade','长距离挥斩，重击附加突进',6,1.5],['wand','流星笔','wand','短挥；重击可附加弹道',5],
 ['driver','垒击棒','club','长前摇后强力击飞，注意空挥',3,.86],['mallet','大锤','hammer','J 拾起后自动重砸 7 秒。只能走和单跳，偶有锤头脱落',1,1.24],
 ['ion','黄金锤','hammer','自动快速挥砸；空中连按跳跃可漂浮，偶有空响',1,.59],
 ['thorn','棘花枝','leaf','击中后持续积累伤害',5],['torch','燃环链','fire','每挥一次都会缩短的火焰链',6],
 ['gale','风洞扇','fan','慢速重挥，击出旋风',4],['phase','相位剑','blade','发亮时伤害和推力强化',7],
 ['arc','断路钩','hook','重击可直接清除高损伤目标的一条命',3,.47]
]);
group('gun',[
 ['laser','棱光枪','gun','有限弹药，按住连射',9,1.42],['flame','热风筒','fire','近身连发火流，维持轻击',15],
 ['charge','电容炮','scope','轻击连射，重击蓄力后释放',12],['gust','鼓风机','fan','持续吹离对手，不直接造成伤害',18],
 ['rocket','推进筒','jet','先慢后快的鱼雷',4],['drill','破层锥','drill','一次性多段贯穿钻头',1],
 ['oilgun','飞油弹','gun','开火后手中保留一团滑油，再按轻击或投掷布置陷阱',1],['risk','红线炮','scope','损伤越高，弹力越大',5],
 ['virus','错频器','spiral','累计命中后，短暂反转移动方向',7],['sniper','远星杖','wand','射程越远，命中越重',4]
]);
group('toss',[
 ['fuse','定时果','bomb','接触爆破；久置后会自行移动',1,1.4],['orb','滑旋盘','ring','沿台面高速滑行，可被打回'],
 ['ice','冰棱','ice','冻住目标，落地会滑行'],['ram','撞锤仔','head','可走动，命中时大幅损伤护盾'],
 ['tag','吸附雷','pin','附着后延时爆炸，贴身碰撞会转移'],['nova','扩散弹','bomb','多段扩张爆炸，有时延时'],
 ['flash','眩光珠','sun','使地面目标眩晕，空中目标被击飞'],['smoke','幕烟弹','cloud','落点产生遮蔽烟雾'],
 ['crawler','爬行雷','bug','沿台边转向移动后自爆'],['cross','斜射雷','cross','向四条交叉射线发射爆破脉冲'],
 ['comet','飞天炮','jet','升空后高坠，砸中触发范围爆破'],['quake','震波盒','wave','触发三次波及所有落地者的震荡',3],
 ['hunt','追冠星','crown','追踪当前领先者后垂直坠落'],['return','回旋羽','hook','自动返回，接住后下一投更强',4],
 ['lift','浮空钳','claw','夹住对手升空，攻击可改变轨迹'],['flock','羽风号','wing','唤来一群俯冲的机械飞鸟'],
 ['swarm','群刺巢','bug','蜂群追刺目标，难以防御'],['warp','跳跃弹','ring','短暂消失，折跃至目标附近冲锋'],
 ['crush','蓄爆匣','bomb','举过头顶后近距爆破，中心伤害更高'],['pierce','闪航钻','drill','手动定向高速冲锋，小心冲出边界'],
 ['dive','天坠翼','wing','升空瞄准后下砸，左右微调落点']
]);
group('field',[
 ['mine','感应雷','mine','贴在平台，有人靠近才激活'],['pad','弹力鼓','ring','接触时强制弹离'],
 ['snare','隐形阱','down','埋入地面，踩到后暂时受困'],['ring','沿轨火','fire','沿平台巡逻，火属性会使它变大'],
 ['slick','滑油','drop','接触滑倒，跳过即可避开'],['thornpot','棘球','spike','投出或受击后展开尖刺，再击可弹起'],
 ['turret','哨戒塔','scope','贴住台面反复发射，可攻击使其转向'],['tractor','升空器','ufo','牵引上方区域，连续按跳可挣脱'],
 ['hole','引力涡','spiral','将周围选手和场地道具拉向中心'],['gate','斜射门','arrow','方向键调整发射角，进入者被弹射'],
 ['flag','信标旗','flag','站稳并完成举旗，获得一命，最多 6 命',1,.32]
]);
group('cache',[
 ['box','补给箱','box','打破或投出释放两件物资，可能爆炸',1,1.45],['cart','滑行箱','cart','受击后沿地面冲撞、破裂并掉落物资'],
 ['barrel','滚筒','drum','投出滚动撞击，撞破释放物资'],['pod','微型仓','egg','打破或投出，释放一件物资'],
 ['air','升空舱','drop','升起后空投成组补给，可能同一类型'],['burn','危险品箱','fire','可搬运，火属性攻击直接引爆']
]);
group('drone',[
 ['pilot','援护奖杯','prize','拾取后站稳，自动呼叫临时援护；部分可击退',1,2.28],
 ['seed','精灵球','summon','J 拾取，再按 J 或 U 投出。全池 55 项',1,4.3],['omega','大师球','summon','独立 24 项：传说、幻与两个例外',1,1.28]
]);
group('clash',[
 ['core','虹晶核','prism','争夺目标：击碎者立即获得一次超频',1,2.55],
 ['mimic','裂晶核','prism','仿制品，击碎后斜向爆炸，注意外框',1,.7],
 ['target','训练芯','head','受击累积推力，并可能掉落补给',1,.8],['ball','冲击球','ball','只能击打，沿攻击方向冲击敌人',1,1.0],
 ['wingpart','飞翼片','wing','收集 3 片，瞄准后冲击一次',1,.85],['canonpart','炮芯片','scope','集齐 3 片，获得一次大功率射击',1,.85]
]);
// The detached head can be thrown but never appears as its own airdrop or item toggle.
data.hammerhead={key:'hammerhead',name:'脱落锤头',group:'toss',icon:'hammerhead',color:'#fcad68',uses:1,weight:0,action:'拾起后可以投掷'};
data.impactGlove={key:'impactGlove',name:'踏板拳',group:'toss',icon:'glove',color:'#ff9c8d',uses:1,weight:0,action:'朝对手投掷，触碰后出拳'};
data.mallet.color='#ffa769';data.ion.color='#ffe259';
data.veil.color='#ffe35f';data.seed.color='#ffacb6';data.omega.color='#d3abff';
const touchSet=new Set(['veil','alloy','giant','mini']);
const hitOnly=new Set(['core','mimic','target','ball']);
const landSet=new Set(['oasis','seed','omega','mine','pad','snare','ring','slick','thornpot','turret','tractor','hole','gate','smoke','nova','cross','comet','hunt','crawler','flash','swarm','flock']);
const rng=(self)=>((self.seed=(Math.imul(self.seed,1664525)+1013904223)>>>0)/4294967296);
const take=(self,arr)=>arr[Math.floor(rng(self)*arr.length)];
function init(f){
 f.hand=null;f.buff={};f.pieces={wingpart:0,canonpart:0};f.special='';f.lockItem=0;f.itemMove=null;
 f.scale=B.CAST[f.id].size;f.weight=1;f.damageMul=1;f.speedMul=1;f.jumpMul=1;f.fuel=0;f.reverse=0;f.shell=0;
 f.attached=null;f.itemHold=0;f.vMark=0;f.heldPulse=0;f.mash=0;f.offbeat=false;
}
function nearest(a,f,x=f.x,y=f.y-48){
 let good=null,best=Infinity;
 for(const o of a.fighters)if(o!==f&&live(o)&&delta(x,y,o)<best){good=o;best=delta(x,y,o)}
 return good;
}
function spec(id,dmg,push=7,grow=.075,angle=35,more={}){return {id:'cargo:'+id,dmg,push,grow,angle,item:id,...more}}
function tiny(k){return Math.round(k*10)/10}

// Pivot, head position and collision use this same time curve and coordinate frame.
function hammerArc(f){
 const b=f.hand;if(!b?.hammer)return;
 const n=b.elapsed%b.period,t=n/b.period,gold=b.id==='ion',len=gold?62:60;
 const t1=clamp((t-.06)/.43,0,1),t2=clamp((t-.61)/.39,0,1);
 const p=t1*t1*(3-2*t1)-t2*t2*(3-2*t2);
 const angle=-.45+2.28*p,scale=f.scale||1;
 const frame=p<.53?7:5,raised=frame===7,hero=B.CAST[f.id];
 const pose={frame,dx:-3+p*5,dy:-.4+4*Math.sin(t*Math.PI)**2,rot:-.083+p*.17,sy:1.046-p*.11,sx:.976+p*.066};
 const grips=hero.variant==='demo'?(raised?[[29,110],[32,111],[25,111],[35,110]]:[[48,54],[39,52],[45,51],[48,51]]):null;
 const [gx,gy]=grips?.[hero.kit]||[raised?25:37,raised?93:53];
 const mid=raised?59.5:54.5,u=gx*pose.sx,v=(mid-gy)*pose.sy;
 const X=f.x+f.face*(pose.dx+(u*Math.cos(pose.rot)-v*Math.sin(pose.rot))*scale);
 const Y=f.y+pose.dy+(-mid*pose.sy+u*Math.sin(pose.rot)+v*Math.cos(pose.rot))*scale;
 return {pose,X,Y,x:X+Math.sin(angle)*f.face*len*scale,y:Y-Math.cos(angle)*len*scale,
  angle,len,gold,phase:t,sweep:p,r:(gold?37:34)*scale,scale,active:t>=.11&&t<.71};
}
class Loot {
 constructor(a,opts){
  this.a=a;this.rate=clamp(opts.rate??(a.mode==='train'?0:2),0,3)|0;this.initialSeed=(a.seed^0x125596a7)>>>0;
  this.baseRate=this.rate;
  this.groups=(opts.groups||Object.keys(T)).filter(k=>T[k]);this.excluded=new Set(opts.excluded||[]);this.pool=list.filter(x=>this.groups.includes(x.group)&&!this.excluded.has(x.key));
  this.reset();
 }
 reset(){
   this.rate=this.baseRate;this.seed=this.initialSeed;this.clock=0;this.next=[Infinity,283,173,106][this.rate];this.announced=null;this.serial=0;
   this.drops=[];this.zones=[];this.shots=[];this.helpers=[];this.fx=[];this.notice=null;this.recent=[];this.packs=[];
   this.frags=[];this.wild=[];this.manual=false;this.grass=null;this.nextGrass=this.a.stage.key==='sky'&&this.a.motion?322:Infinity;this.flip=0;this.dark=0;this.hide=0;this.cover=0;this.zoom=0;this.pan=0;this.signature=[];this.spawnIndex=0;this.picks=[];this.veilOwner=-1;
   if(this.rate>=2&&this.a.mode!=='train'){
    // Two featured drops in shuffled order among the first four. No scripted winner.
    const pair=rng(this)<.5?['seed','veil']:['veil','seed'];
    for(const [j,id] of pair.entries())if(this.pool.some(d=>d.key===id))this.signature[2*j+Math.floor(2*rng(this))]=id;
   }
   this.metrics={hammerSwings:0,hammerHits:0,brokenHeads:0,squeaks:0,grassPulled:0,starTouch:0,ballsThrown:0,ballsOpen:0,airdrop:0,pickup:0,uses:0,throws:0,breaks:0,heals:0,assist:0,claimed:0,thrownHits:0,botPickups:0};
   this.a.fighters.forEach(init)
 }
 get bounds(){
  const d=this.zoom*228;
  return {left:W.left+d+this.pan,right:W.right-d+this.pan,top:W.top+.67*d,bottom:W.bottom-.56*d}
 }
 get on(){return this.rate>0&&(this.pool.length>0||this.manual)&&!this.a.overtime}
 choose(){
   const sig=this.signature[this.spawnIndex++];if(sig){this.recent.push(sig);return sig}
   if(this.frags.length)return this.frags.shift();
   const available=this.pool.filter(d=>!this.recent.includes(d.key)&&!this.signature.slice(this.spawnIndex).includes(d.key));
   const options=available.length?available:this.pool;
   let v=rng(this)*options.reduce((sum,z)=>sum+z.weight,0);
   const id=(options.find(z=>(v-=z.weight)<=0)||options[0]).key;
   if(id==='wingpart'||id==='canonpart')this.frags.push(id,id);
   this.recent.push(id);if(this.recent.length>6)this.recent.shift();return id;
 }
 say(str,color='#ffe976',n=57){this.notice={str,color,n}}
 ping(x,y,str='',col='#ffe87d',radius=30,n=30){
   this.fx.push({x,y,str,col,radius,life:n,max:n});
 }
 drop(id,x,y=80,opts={}){
   if(!this.on||!data[id]||this.drops.length>=12||this.excluded.has(id)&&this.a.mode!=='train'&&!opts.launched)return null;
   const d=data[id],o={id,x,y,index:++this.serial,vx:0,vy:.5,age:0,life:760,floor:-1,dir:1,owner:-1,
     launched:false,hp:id==='core'||id==='mimic'?20:id==='burn'?22:id==='box'?9:id==='target'?36:6,
     hit:new Set(),charge:0,uses:d.uses,...opts};
   this.drops.push(o);
   if(!o.launched&&!o.derived&&id!=='hammerhead'){this.metrics.airdrop++;this.picks.push(id);if(this.picks.length>24)this.picks.shift()}
   this.a.emit('cargo',x,y,0,.8,1,{item:id});return o;
 }
 plant(x,y,floor=0){
  this.grass={x,y,floor,age:0};
 }
 pluck(f){
  if(!this.grass||this.grass.floor!==f.floor||Math.abs(this.grass.x-f.x)>71||this.drops.length>=10)return false;
  const g=this.grass;this.grass=null;this.nextGrass=this.clock+696;this.metrics.grassPulled++;
  const bag=this.pool.filter(d=>['bat','gun','toss','supply','drone'].includes(d.group));
  const id=take(this,bag.length?bag:this.pool.length?this.pool:list).key;
  this.drop(id,g.x,g.y-25,{vx:f.face*1.3,vy:-8});this.ping(g.x,g.y-46,'拔出 · '+data[id].name,'#c1ff82',83,35);
  f.lag=8;f.queued=0;f.lockItem=6;this.a.emit('got',g.x,g.y,f.id);return true;
 }
 testDrop(key,seat=0,forced=undefined){
   if(forced!==undefined&&B.BALL_POOLS[key]&&!B.BALL_POOLS[key].includes(forced))return false;
   if(this.a.mode==='train'&&(data[key]||key==='grass')){this.manual=true;if(!this.rate){this.rate=2;this.next=Infinity}}
   if(key==='grass'&&this.a.mode==='train'){const f=this.a.fighters[seat];this.plant(f.x+f.face*39,f.y,f.floor);this.clearHand(f);this.say('草丛 · 贴近按轻击拔取');return true}
   if(this.a.mode!=='train'||!this.on||!data[key])return false;
   const f=this.a.fighters[seat],x=clamp(f.x+f.face*(touchSet.has(key)?95:hitOnly.has(key)?62:33),this.a.pads[0].x1+10,this.a.pads[0].x2-10);
   if(f.hand)this.clearHand(f);
   this.drops=this.drops.filter(z=>Math.abs(z.x-x)>90);
   this.drop(key,x,f.y-(hitOnly.has(key)?58:25),{manual:1,forced,lab:true,floor:hitOnly.has(key)?-1:f.floor});
   this.say(data[key].name+' · '+(forced==='fault'?'失灵试验 · J 拾取':touchSet.has(key)?'直接触碰':hitOnly.has(key)?'直接攻击':'靠近按轻击'));
   return true;
 }
 heal(f,value){
   const d=Math.min(f.pct,value);if(d<=0)return;this.metrics.heals++;f.pct=tiny(f.pct-d);
   this.ping(f.x,f.y-102,'−'+tiny(d)+'%','#7effce',39);this.a.emit('med',f.x,f.y,f.id);
 }
 clearHand(f){f.hand=null;f.itemMove=null;f.itemHold=0;f.lockItem=0}
 nearestDrop(f,range=73){
   let best=range,item=null;
   for(const z of this.drops)if(z.life>0&&!z.launched&&!touchSet.has(z.id)&&!hitOnly.has(z.id)&&z.age>=0){
     const d=delta(z.x,z.y,f);if(d<best){best=d;item=z}
   }
   return item;
 }
 pickup(f,o){
   const d=data[o.id],id=o.id;
   if(['mini','giant','alloy'].includes(id)){
     o.life=0;f.buff[id]=id==='mini'?225:331;
     if(id==='mini')delete f.buff.giant;if(id==='giant')delete f.buff.mini;
     this.metrics.pickup++;if(!f.human)this.metrics.botPickups++;this.a.emit('got',o.x,o.y,f.id);
     this.ping(o.x,o.y-65,d.name,d.color,74);return;
   }
   if(id==='veil'){
     o.life=0;f.buff.veil=301;this.metrics.starTouch++;this.veilOwner=f.i;this.metrics.pickup++;
     if(!f.human)this.metrics.botPickups++;
     for(const k of ['drain','lift','slow','reverse','frost','sleep'])delete f.buff[k];
     if(f.held>=0)this.a.release(f);
     f.dizzy=0;this.a.emit('got',o.x,o.y,f.id);
     this.say(B.CAST[f.id].name+' · 无敌星 5 秒',d.color,92);this.ping(o.x,o.y,'无敌！',d.color,105,44);return;
   }
   o.life=0;f.queued=0;f.qTicks=0;f.lockItem=6;f.lag=5;
   this.metrics.pickup++;if(!f.human)this.metrics.botPickups++;
   this.a.emit('got',o.x,o.y,f.id);this.ping(o.x,o.y-44,d.name,d.color,38);
   if(id==='wingpart'||id==='canonpart'){
     if(++f.pieces[id]===3){f.pieces[id]=0;f.special=id;this.say(d.name+' · 组装完成！轻击释放',d.color)}
     else this.say(d.name+' '+f.pieces[id]+'/3',d.color,32);
   }else if(['berry','juice','pulse'].includes(id)||id==='care'&&f.pct>=100){
     this.heal(f,id==='berry'?take(this,[8,11,14,18]):id==='juice'?32:id==='pulse'?68:72);
   }else if(id==='sprig'){f.buff.sprig=307}
   else if(d.group==='wear'&&id!=='mini'){
     if(id==='delay'||id==='shrink'){
       const back=rng(this)<.16;for(const v of this.a.fighters)if(live(v)&&!v.buff.veil&&(v===f)===back)v.buff[id==='delay'?'slow':'mini']=174;
       if(back)this.say('改写反噬！',d.color)
     }else{
       f.buff[id]=330;if(id==='rear')f.shell=3;if(id==='fuel')f.fuel=90;
       if(id==='giant')delete f.buff.mini;
     }
   }else if(id==='mallet'||id==='ion'){
     const gold=id==='ion',fail=o.lab?o.forced==='fault':rng(this)<.08;
     f.hand={id,hammer:true,uses:1,elapsed:0,period:gold?15:22,remaining:420,fail,headless:false,cycle:null};
     f.jq=0;f.shield=false;f.charging=null;f.lag=1;
     this.say(d.name+' · '+(gold?'连按跳跃可漂浮':'自动重砸 · 可走和单跳'),d.color,77);
   }else f.hand={id,forced:o.forced,uses:o.uses,charge:o.charge||0};
 }
 power(f,k){
   const a=this.a,id=f.special;f.special='';this.metrics.uses++;f.queued=0;f.inv=16;
   if(id==='canonpart'){this.bullet(f,id,21,0,50,42,spec(id,25,15,.14,30,{heavy:true}),{pierce:1});this.say('星轨全开！')}
   else {const o=nearest(a,f);const target=o?o.x:640;
     f.itemMove={id:'wingpart',n:44,x:target,span:44};this.say('飞翼 · 调整落点',data[id].color,42)}
   f.lockItem=24;
 }


 input(f,k){
   if(!this.on)return k;
   if(f.buff.reverse>0)k=(k&~(K.left|K.right))|across(-dir(k));
   if(f.hand?.hammer){
     k&=K.left|K.right|K.jump;
     if(f.floor<0&&!f.coyote&&f.hand.id==='ion'&&k&K.jump&&!(f.input&K.jump)&&f.vy>-.9&&!f.stun&&!f.dizzy&&!f.freeze&&f.held<0){
       f.hand.float=12;f.vy=Math.min(f.vy,-.75);f.fastFall=false;this.a.emit('float',f.x,f.y-5,f.id,.5)
     }
   }
   return k;
 }
 act(f,a,d){
   if(!this.on)return false;
   const any=a&(K.grab|K.light|K.heavy),b=f.hand,id=b?.id,m=data[id];
   if(f.itemMove)return true;
   if(!f.lockItem&&!b&&f.special&&any){this.power(f,a);return true}
   if(!b&&a&(K.light|K.grab)){
     if(B.takeBomb(this,f))return true;
     if(this.pluck(f))return true;
     const o=this.nearestDrop(f);
     if(o){this.pickup(f,o);return true}
   }
   if(!b)return false;
   if(id==='pilot'||b.hammer)return true;
   const repeat=m.group==='gun'&&id!=='sniper'&&f.input&K.light;
   if(!any&&!repeat&&!f.itemHold)return false;
   if(f.lockItem){if(f.queued&K.grab||f.queued&K.light)return true;return false}
   if(d)f.face=d;f.queued=0;f.qTicks=0;
   if(b.link&&any){B.tossBomb(this,f,b,d||f.face,a|f.input);return true}
   if(a&K.grab){
     this.toss(f,b,a|f.input);this.metrics.throws++;return true;
   }
   if(id==='charge'&&(a&K.heavy||f.itemHold)){
     if(f.input&K.heavy&&++f.itemHold<57)return true;
   }
   this.metrics.uses++;
   const strong=!!(a&K.heavy);
   if(m.group==='bat'){
     const time=this.clock%106,bright=id==='phase'&&time<43, q=id==='torch'?b.uses/6:1;
     const [speed,dmg,base,grow,angle,r,dx]=({
       lance:[6,11,10,.10,41,56,100],wand:[6,7,8,.072,37,48,74],driver:[21,23,18,.139,30,53,88],
       thorn:[7,6,6,.073,49,47,79],
       torch:[5,8+6*q,8,.08,33,40,54+78*q],gale:[14,13,12,.091,47,60,97],
       phase:[6,bright?15:7,bright?13:7,bright?.110:.075,45,47,89],arc:[12,10,9,.08,61,62,81]
     })[id];
     const def=spec(id,dmg*(strong?1.22:1),base,grow,angle,{start:speed+(strong?4:0),active:6,lag:speed>=12?21:9,r,dx,h:53,heavy:strong||speed>=12,step:strong?4:1.5,finisher:id==='arc'&&strong});
     f.move={def,t:0,charge:0,hit:new Set(),fromAir:f.floor<0};f.lockItem=9;
     if((id==='wand'&&strong)||id==='gale')this.bullet(f,id,12,-.6,38,id==='wand'?17:37,spec(id,6,8,.08,29),{pierce:id==='gale'});
   }else if(m.group==='gun'){
     const ch=f.itemHold/57;
     const [v,life,r,n,dmg,push,angle]=({
       laser:[19,41,11,9,5,5,27],flame:[10,16,21,6,3,4,50],charge:[17,57,12+27*ch,8+ch*12,4+16*ch,5+8*ch,35],
       gust:[13,20,29,4,0,0,0],rocket:[3,70,15,18,10,9,42],drill:[12,49,22,24,3,5,11],oilgun:[17,47,16,12,9,9,34],
       risk:[15,48,23,15,6+Math.min(12,f.pct*.09),8+f.pct*.03,37],virus:[9,27,22,10,3,2,55],sniper:[29,41,13,23,4,5,23]
     })[id];
     this.bullet(f,id,v,a&K.up?-v*.47:a&K.down?v*.38:0,life,r,spec(id,dmg,push,id==='gust'?0:.065,angle),{pierce:id==='drill'||id==='gust'});
     if(id==='oilgun'){f.hand={id:'slick',uses:1,charge:0,derived:true};this.say('剩下滑油 · 按方向 ＋ 投掷布置！',data.slick.color,49)}
     if(id==='charge')b.uses-=Math.floor(ch*4);
     f.itemHold=0;f.lockItem=n|0;f.vx-=f.face*(ch*4+.3);f.lag=3;
   }else if(id==='care'&&f.pct>=100)this.heal(f,72);
   else if(id==='dive'||id==='pierce'||id==='crush'||id==='flag'){
     const span={dive:44,pierce:24,crush:38,flag:94}[id];
     f.itemMove={id,n:span,span,x:f.x,vx:dir(f.input)||(!(a&(K.up|K.down))?f.face:0),vy:a&K.up?-1:a&K.down?1:0,hit:new Set()};f.lockItem=span;
     if(id==='dive'){f.inv=23;f.floor=-1;f.vy=-21}
     if(id==='pierce'){f.floor=-1;f.inv=17;}
     this.say(m.name+' · '+(id==='flag'?'守住位置！':'启动'),m.color,40);
   }else if(id==='quake'){
     this.field(f,id,f.x,f.y,16,3,{},true);f.lockItem=31;f.lag=7;
   }else {this.toss(f,b,a|f.input);return true}
   if(--b.uses<=0&&b===f.hand)f.hand=null;
   return true;
 }
 toss(f,b,k){
   const id=b.id,d=dir(k)||f.face;
   if(id==='seed'||id==='omega'){this.metrics.ballsThrown++;if(!(k&K.grab))this.metrics.throws++}
   const heavy=['box','cart','barrel','burn','crush'].includes(id);
   const drop=!!(k&K.down),up=!!(k&K.up),vx=drop?2.2:up?5:heavy?8.5:12.2+b.charge*1.3;
   this.drop(id,f.x+36*d,f.y-51,{launched:true,owner:f.i,dir:d,vx:vx*d,vy:drop?8:up?-15:-4.8,
      life:256,forced:b.forced,charge:b.charge,uses:b.uses,face:d,dy:up?-1:drop?0:-.75});
   this.a.emit('shot',f.x,f.y-49,f.id,1,d);f.hand=null;f.itemHold=0;f.lag=heavy?14:8;f.lockItem=f.lag;f.vx=-d*1.1;
 }
 bullet(f,id,v,vy,life,r,m,extra={}){
   if(this.shots.length>42)return;
   this.shots.push({x:f.x+f.face*46,y:f.y-55,vx:v*f.face,vy,face:f.face,m,id,owner:f.i,life,max:life,r,hit:new Set(),...extra});
   this.a.emit('shot',f.x,f.y-52,f.id,.7,f.face)
 }
 damage(f,o,m,dirSign=0,shot=true){
   if(!live(o)||!live(f)||o.inv||o.buff.veil||o.held>=0||o.hang||o===f&&m.id!=='cargo:mimic'&&m.id!=='cargo:tag'&&m.id!=='cargo:crawler'&&m.id!=='cargo:burn')return false;
   const before=this.a.stats.hits;
   this.a.hit(f,o,m,0,dirSign||sign(o.x-f.x)||f.face,shot);
   if(this.a.stats.hits===before)return false;
   this.metrics.thrownHits++;return true;
 }
 impact(f,o,m){
   if(!this.on)return;
   if(o.itemMove){o.itemMove=null;o.lockItem=Math.min(o.lockItem,7)}
   if(o.buff.sprig&&f!==o&&Math.abs(o.x-f.x)<137){
      f.buff.sprig=o.buff.sprig;f.cureLock=this.clock+58;delete o.buff.sprig;this.ping(f.x,f.y-84,'接力治疗','#6affc7');
   }
   if(m.item==='thorn')o.buff.drain=175;
   if(m.item==='ice')o.freeze=Math.max(o.freeze,58);
   if(m.item==='virus'&&++o.vMark>=2){o.vMark=0;o.buff.reverse=163}
   if(m.item==='flash'&&o.vy<=0&&Math.abs(o.y-this.a.pads[0].y)<15)o.dizzy=74;
   if(m.finisher&&o.pct>=114){o.vy=-54;o.vx=0;o.stun=76;this.ping(o.x,o.y-80,'断路！','#ff84bd',97)}
   if((m.heavy||m.super||m.dmg>=15)&&o.hand&&!o.hand.link&&!o.hand.hammer&&rng(this)<.37&&this.drops.length<10){
     this.drop(o.hand.id,o.x,o.y-68,{vx:-sign(o.vx)*2.7,vy:-6,uses:o.hand.uses});this.clearHand(o)
   }
   if(m.heavy&&o.pieces)for(const id of ['wingpart','canonpart'])if(o.pieces[id]&&rng(this)<.4){
      this.drop(id,o.x,o.y-80,{vx:-3,vy:-8});o.pieces[id]--
   }
 }
 guard(f,o,m,face,shot){
   if(!this.on||!o.buff)return false;
   if(o.buff.veil)return true;
   if(m.grabs||m.id==='throw')return false;
   if(shot&&typeof shot==='object'&&o.buff.mirror&&face!==o.face){
      shot.owner=o.i;shot.vx=-shot.vx;shot.face=-face;shot.life=Math.max(28,shot.life);shot.hit.clear();if(shot.type)shot.id=o.id;
      this.a.emit('parry',o.x,o.y-48,o.id);return true;
   }
   if(o.buff.rear&&face===o.face&&o.shell>0){
     if(!--o.shell)delete o.buff.rear;
     this.a.emit('guard',o.x,o.y-47,o.id);return true;
   }
   return false;
 }
 field(f,id,x,y,r=91,life=128,extra={},quake=false){
   if(this.zones.length>28||!f)return;
   const o={id,x,y,r,life,max:life,owner:f.i,face:f.face,floor:-1,hit:new Set(),...extra};
   this.zones.push(o);this.ping(x,y,'',data[id]?.color||'#fff',Math.min(110,r),18);
   if(quake)this.a.emit('slam',x,y,f.id,1.8);
   return o
 }
 detonate(f,id,x,y,range=121,splash=13){
   if(!f)return;this.ping(x,y,'','#ffae65',range,21);this.a.emit('slam',x,y,f.id,1.5);
   for(const o of this.a.fighters)if(live(o)&&delta(x,y,o)<range+18){
     const t=clamp(1-delta(x,y,o)/range,0,1);
     this.damage(f,o,spec(id,splash*(.8+t*.5),10+t*4,.09,60,{heavy:true}),sign(o.x-x))
   }
 }
 arm(f,o){
   if(!f)return;
   const {id,x,y,dir:face}=o,p=o.floor>=0?o.floor:0;
   o.life=0;
   const place=(r,n,extra={})=>this.field(f,id,x,y,r,n,{face,floor:p,...extra});
   switch(id){
    case 'seed':case 'omega':this.metrics.ballsOpen++;this.summon(f,id,x,y,o.forced);break;
    case 'smoke':place(118,182);break;
    case 'mine':place(64,330);break;
    case 'pad':place(41,260);break;
    case 'snare':place(37,340);break;
    case 'ring':place(31,265,{vx:face*3.3});break;
    case 'slick':place(27,263);break;
    case 'thornpot':place(48,302);break;
    case 'turret':place(42,251);break;
    case 'tractor':place(64,246);break;
    case 'hole':place(150,126);break;
    case 'gate':place(56,251,{dy:o.dy});break;
    case 'oasis':place(111,269);break;
    case 'flash':this.detonate(f,id,x,y,149,5);break;
    case 'nova':place(119,74,{delay:rng(this)<.17?25:3});break;
    case 'cross':case 'mimic':place(113,46);break;
    case 'crawler':place(32,114,{vx:face*6.1});break;
    case 'hunt':case 'comet':{
      const lead=this.a.fighters.filter(v=>v!==f&&live(v)).sort((a,b)=>(b.lives-a.lives)||a.pct-b.pct)[0];
      place(105,81,{target:lead?.i??0,floor:-1,ground:this.a.pads[0].y,px:x});break}
    case 'swarm':case 'flock':place(69,157,{target:(nearest(this.a,f,x,y)||f).i,floor:-1});break;
    case 'air':place(52,54,{floor:-1});break;
    default: this.detonate(f,id,x,y,110);
   }
 }
 spill(o,f) {
   o.life=0;this.metrics.breaks++;
   const {id,x,y}=o;
   if(id==='burn'||rng(this)<.09){this.detonate(f,'burn',x,y,154,14);return}
   if(id==='air'){this.arm(f,o);return}
   const count=id==='pod'?1:id==='cart'?3:2;
   for(let i=0;i<count;i++)this.drop(take(this,['lance','laser','juice','berry','gust','fuse','thorn','ice','wand','seed','pad','skate']),x,y,{vx:(i-(count-1)*.5)*6,vy:-7-i});
   this.ping(x,y,'开箱','#fff09b',66);
 }


 strike(o,f,power,face,fire=false){
   if(!live(f)||o.life<=0||o.latch===this.clock)return;
   const d=data[o.id],id=o.id;o.latch=this.clock;
   if(id==='core'||id==='mimic'){
     o.hp-=power;this.a.emit('guard',o.x,o.y,f.id);o.vx=face*4;o.vy=-2.8;
     if(o.hp>0)return;
     this.metrics.breaks++;o.life=0;
     if(id==='core'){f.power=100;f.inv=Math.max(f.inv,14);this.metrics.claimed++;
       this.a.emit('med',f.x,f.y,f.id);this.say(B.CAST[f.id].name+' 夺得超频！',d.color,72);this.ping(o.x,o.y,'超频就绪',d.color,135)}
     else this.arm(f,o);return
   }
   if(id==='target'||id==='ball'||id==='orb'||id==='cart'||id==='barrel'||id==='lift'){
     if(id==='target'){o.hp-=power;o.charge+=power;if(o.hp<1){this.drop(take(this,['berry','sprig','laser']),o.x,o.y);o.hp=36}}
     o.owner=f.i;o.launched=true;o.dir=face;o.age=0;o.floor=-1;o.hit.clear();
     o.vx=face*(id==='ball'?18:id==='target'?5+o.charge*.21:10);o.vy=id==='ball'?-2.6:id==='target'?-4-o.charge*.08:-.7;return;
   }
   if(d.group==='cache'){
     o.hp-=power;
     if(o.hp<=0||id==='burn'&&fire)this.spill(o,f);
     else this.ping(o.x,o.y,'',d.color,37);
   }else if(id==='thornpot'||id==='flock'){o.dir=face;this.arm(f,o)}
   else if(id==='fuse'||id==='crush') {this.detonate(f,'burn',o.x,o.y);o.life=0}
 }
 contactWithItems(f,m,x,y,r,move=f.move){
   if(!this.on||m.shot||m.grabs||m.counter)return;
   for(const o of this.drops){
     if(o.life<=0||!hitOnly.has(o.id)&&!['cache'].includes(data[o.id].group)&&!['orb','thornpot','flock','fuse','lift','crush'].includes(o.id)||Math.hypot(o.x-x,o.y-y)>r+24||move.hit.has('o'+o.index))continue;
     move.hit.add('o'+o.index);this.strike(o,f,m.dmg*(1+move.charge*.5),f.face,['meteor','torch'].includes(m.item||m.id));
   }
   for(const o of this.zones){
     if(o.life<=0||!['thornpot','turret','ring','tractor'].includes(o.id)||Math.hypot(o.x-x,o.y-y)>r+37||o.last===move)continue;
     o.last=move;
     if(o.id==='ring'&&['meteor','torch'].includes(m.item||m.id))o.r=Math.min(67,o.r+15);
     if(o.id==='turret'){o.face=f.face;o.owner=f.i}
     if(o.id==='thornpot'){o.life=0;this.drop(o.id,o.x,o.y,{vx:f.face*3,vy:-5})}
     if(o.id==='tractor')o.life=0;
   }
   for(const h of this.helpers)if(h.life>0&&h.last!==move){
     if(h.family==='aid')B.beaconSense(this,h,f,x,y,r,move);
     if(Math.hypot(h.x-x,h.y-y)<r+39)B.echoStrike(this,h,f,move);
   }
 }
 strikeShot(s,f){
   if(!this.on)return;
   for(const h of this.helpers)if(h.life>0&&h.family&&h.last!==s&&Math.hypot(h.x-s.x,h.y-s.y)<s.r+34){B.echoStrike(this,h,f,s)}
   for(const o of this.drops)if(o.life>0&&Math.hypot(o.x-s.x,o.y-s.y)<s.r+20&&!s.hit.has('o'+o.index)&&(hitOnly.has(o.id)||data[o.id].group==='cache')){
     s.hit.add('o'+o.index);this.strike(o,f,s.m.dmg,s.face,['twin','flame','rocket'].includes(s.type||s.id));if(!s.pierce)s.life=0;break;
   }
 }
 drift(o,gravity=.43){
   const a=this.a,pads=a.pads;
   if(o.floor>=0){let p=pads[o.floor];o.x+=p.shift+o.vx;o.y=p.y-23;
     if(o.x<p.x1||o.x>p.x2){o.floor=-1;o.vy=1.3}
     return o.floor>=0;
   }
   let oldY=o.y;o.vy=Math.min(15,o.vy+gravity);o.x+=o.vx;o.y+=o.vy;
   let next=-1;
   for(let i=0;i<pads.length;i++){const p=pads[i];
     if(oldY+23<=p.y+2&&o.y+23>=p.y&&o.x>p.x1&&o.x<p.x2&&(next<0||p.y<pads[next].y))next=i;
   }
   if(next<0)return false;o.floor=next;o.y=pads[next].y-23;o.vy=0;return true;
 }
 moveDrop(o){
   const a=this.a,{id}=o, d=data[id],p=a.pads[0],f=a.fighters[o.owner];
   if(--o.life<=0||o.y>W.bottom+80||o.x<W.left-50||o.x>W.right+50){o.life=0;return}
   if(o.owner>=0&&!live(f)){o.launched=false;o.owner=-1;o.vx=0}
   const t=++o.age;
   if(touchSet.has(id)){
     if(id!=='veil'){
       if(this.drift(o)&&!o.manual&&id!=='alloy')o.vx=o.dir*2.3;
       if(o.floor>=0){const edge=a.pads[o.floor];if(o.x<edge.x1+22||o.x>edge.x2-22)o.dir=o.x<(edge.x1+edge.x2)*.5?1:-1}
     }else if(!o.manual){
       if(!o.vx)o.vx=(o.x<640?1:-1)*2.9;
       if(this.drift(o,.49)){o.vy=-8.7;o.floor=-1}
       if(o.x<p.x1+22||o.x>p.x2-22)o.vx=o.x<640?2.9:-2.9;
     }
     const v=a.fighters.filter(v=>live(v)&&a.contact(o.x,o.y,22,v)).sort((f,g)=>delta(o.x,o.y,f)-delta(o.x,o.y,g))[0];
     if(v)this.pickup(v,o);return;
   }
   if(id==='core'||id==='mimic'){
     if(o.manual&&t<90)return;
     const dy=p.y-72-47*Math.sin(o.index+t*.031);
     o.vx+=clamp((640+Math.sin(t*.015+.75*o.index)*244-o.x)*.001,-.29,.29);
     o.vy+=clamp((dy-o.y)*.0045,-.48,.48);o.vy*=.91;o.vx*=.93;
     o.x=clamp(o.x+o.vx,p.x1+45,p.x2-45);o.y=clamp(o.y+o.vy,86,p.y-25);
     return;
   }
   if(!o.launched){
     if(this.drift(o)){
       o.vx*=.77;
       if(['fuse','ram','ice'].includes(id)&&t>90){
         o.vx=(id==='ice'?2.1:1.2)*o.dir;
         const pad=a.pads[o.floor];if(o.x>pad.x2-14||o.x<pad.x1+14)o.dir=-sign(o.x-(pad.x1+pad.x2)*.5);
         if(id==='fuse'&&t>288){const enemy=a.fighters.find(v=>live(v)&&delta(o.x,o.y,v)<107);
           if(enemy){const foe=nearest(a,enemy);if(foe)this.detonate(foe,id,o.x,o.y);o.life=0}}
       }
     }
     return;
   }
   if(id==='return'){
     if(t===17){o.hit.clear();o.dir*=-1}
     if(t>=17){
       o.vx=clamp((f.x-o.x)*.21,-17,17);o.vy=clamp((f.y-54-o.y)*.2,-12,12);
       if(delta(o.x,o.y,f)<39){o.life=0;if(!f.hand&&o.uses>1)f.hand={id,uses:o.uses-1,charge:o.charge+1};return}
     }
     o.x+=o.vx;o.y+=o.vy;
   }else if(id==='warp'&&t<17){
     if(t===16){let v=nearest(a,f);if(v){o.x=v.x-139*o.dir;o.y=v.y-49;o.vx=o.dir*18;o.vy=-.7}}
     return;
   }else if(['lift','ball','warp'].includes(id)){o.x+=o.vx;o.y+=o.vy;if(id==='ball')o.vy+=.095;}
   else this.drift(o);
   if(o.floor>=0){
     if(landSet.has(id)){this.arm(f,o);return}
     if(d.group==='cache'&&!['cart','barrel'].includes(id)){this.spill(o,f);return}
     if(['fuse','crush'].includes(id)){this.detonate(f,id,o.x,o.y);o.life=0;return}
     if(!['orb','target','ram','ice','cart','barrel'].includes(id)&&t>=6){
       o.launched=false;o.owner=-1;o.life=338;o.vx*=.3;return;
     }
     if(id==='target')o.vx*=.96;
   }
   if(['cart','barrel'].includes(id)&&(t>57||o.x<p.x1+12||o.x>p.x2-12)){this.spill(o,f);return}
   if(id==='target'&&Math.abs(o.vx)<1.3){o.launched=false;o.owner=-1;o.vx=0;return}
   for(const v of a.fighters)if(live(v)&&f!==v&&!v.inv&&!v.buff.veil&&!o.hit.has(v.i)&&a.contact(o.x,o.y,22,v)){
      o.hit.add(v.i);
      if(v.buff.mirror&&v.face!==o.dir){o.vx*=-1;o.dir*=-1;o.owner=v.i;o.hit.clear();this.a.emit('parry',v.x,v.y,v.id);return}
      if(landSet.has(id)&&!['seed','omega','oasis','snare','mine','gate','slick'].includes(id)){this.arm(f,o);return}
      if(['fuse','crush','burn'].includes(id)){this.detonate(f,id,o.x,o.y);o.life=0;return}
      if(id==='tag'&&!v.shield){v.attached={n:132,owner:f.i,delay:23};o.life=0;return}
      if(id==='care'&&!v.shield&&v.pct>=100){this.heal(v,72);o.life=0;return}
      if(id==='lift'&&!v.shield){v.buff.lift=49;v.lastBy=f.i;v.afterHit=154;v.mash=0;o.life=0;return}
      if(id==='ram'&&v.shield){this.a.breakShield(v);o.life=0;return}
      const punch=id==='ball'||id==='target'||id==='orb'||d.group==='cache';
      const capsule=id==='seed'||id==='omega';
      this.damage(f,v,id==='hammerhead'?spec(id,17,13.4,.11,36,{heavy:true}):spec(id,capsule?3:punch?12:id==='return'?8+o.charge*2:8,capsule?3.5:punch?11.5:8,.081,31),o.dir);
      if(id==='seed'||id==='omega'){o.vx*=-.23;o.vy=-.84;return}
      if(d.group==='cache'){this.spill(o,f);return}
      if(!['return','ball','target','orb','seed','omega','oasis','snare','mine','gate','slick'].includes(id)){o.life=0;return}
   }
 }
 fly(s){
   const a=this.a,f=a.fighters[s.owner],t=s.max-s.life;
   if(!live(f)||--s.life<=0){s.life=0;return}
   if(s.id==='rocket')s.vx=clamp(s.vx*1.07,-22,22);
   if(s.seek){const o=nearest(a,f,s.x,s.y);if(o)s.vy=clamp(s.vy*.86+(o.y-s.y-45)*.017,-8,8)}
   if(s.gravity)s.vy+=s.gravity;
   s.x+=s.vx;s.y+=s.vy;if(s.x<W.left||s.x>W.right||s.y>W.bottom||s.y<W.top){s.life=0;return}
   if(s.id==='drill'&&t%7===0)s.hit.clear();
   if(s.bounce&&(s.x<a.pads[0].x1||s.x>a.pads[0].x2)&&s.bounce>0){s.vx*=-1;s.face*=-1;s.hit.clear();s.bounce--}
   this.strikeShot(s,f);if(!s.life)return;
   for(const v of a.fighters)if(live(v)&&v!==f&&!v.inv&&!v.buff.veil&&!s.hit.has(v.i)&&a.contact(s.x,s.y,s.r,v)){
     if(s.id==='gust'&&!v.shield){v.vx+=s.face*2.1;v.x+=s.face*3.4;v.afterHit=116;v.lastBy=f.i;continue}
     s.hit.add(v.i);
     const m=s.id==='sniper'?{...s.m,dmg:Math.min(25,4+t*.68),push:Math.min(16,5+t*.4)}:s.m;
     const owner=s.owner;
     this.damage(f,v,m,s.face,s);
     if(s.owner!==owner)break;
     if(!s.pierce){s.life=0;break}
   }
 }
 zone(z){
   const a=this.a,f=a.fighters[z.owner],{id,x,y}=z,t=z.max-z.life;
   if(!live(f)||--z.life<=0){z.life=0;return}
   if(z.floor>=0)z.x+=a.pads[z.floor].shift;
   if(id==='air'){z.y-=2.5;if(z.life===1){const same=rng(this)<.25?take(this,['berry','laser','fuse']):'';
     for(let i=-2;i<=2;i++)this.drop(same||take(this,['ice','lance','berry','laser','pad','wand']),z.x,z.y,{vx:2.8*i,vy:-5})}return}
   if(id==='smoke')return;
   if(id==='ring'||id==='crawler'){
      const deck=a.pads[z.floor];z.x+=z.vx;
      if(z.x<=deck.x1+8||z.x>=deck.x2-8)z.vx=-sign(z.x-(deck.x1+deck.x2)*.5)*Math.abs(z.vx);
      if(id==='crawler'&&z.life===1)this.detonate(f,id,z.x,z.y);
   }
   if(id==='turret'){
      if(t%37===19)this.bullet(f,'laser',12,0,64,14,spec('turret',5,6,.048,39),{x:z.x,y:z.y-30,vx:z.face*12,face:z.face});return
   }
   if(id==='hunt'||id==='comet'){
     const v=a.fighters[z.target];
     if(t<48){z.y=Math.max(54,z.y-14);if(id==='comet'&&t%6===0)for(const v of a.fighters)if(v!==f&&live(v)&&delta(z.x,z.y,v)<68)this.damage(f,v,spec(id,3.5,5,.035,84));if(id==='hunt'&&live(v))z.x+=clamp(v.x-z.x,-10,10)}
     else {z.y+=17;if(z.y>z.ground-29){this.detonate(f,id,z.x,z.y,156,16);z.life=0;return}}
   }
   if(id==='flock'||id==='swarm'){
     const v=a.fighters[z.target];if(live(v)){z.x+=clamp(v.x-z.x,-8,8);z.y+=clamp(v.y-z.y-42,-6,6)}
   }
   if(id==='hole'){
      for(const o of this.drops)if(o.life&&Math.hypot(o.x-x,o.y-y)<z.r+66){o.x+=(x-o.x)*.06;o.y+=(y-o.y)*.045}
   }
   if(['cross','mimic'].includes(id)&&t%9===1){
     for(const dx of [-1,1])for(const dy of [-1,1]){
       const radius=(t+5)*4.8,xx=x+dx*radius,yy=y+dy*radius;
       this.detonate(f,id,xx,yy,60,10);
     }return
   }
   if(id==='cross'||id==='mimic')return;
   if(id==='nova'){if(t<z.delay)return;if((t-z.delay)%14===0)this.detonate(f,id,x,y,70+t*1.75,7);return}
   for(const v of a.fighters){
     if(!live(v)||v.inv||v.buff.veil||v.hang||v.held>=0||z.life<1)continue;
     const dx=v.x-z.x,dy=v.y-48-z.y,d=Math.hypot(dx,dy);
     if(id==='quake'){if(f!==v&&v.floor>=0&&!z.hit.has(v.i)){z.hit.add(v.i);this.damage(f,v,spec('quake',7,10,.072,82))}continue}
     if(id==='oasis'){if(t%29===0&&d<z.r+12)this.heal(v,4);continue}
     if(id==='tractor'){if(f!==v&&Math.abs(dx)<z.r&&dy<27&&dy>-175&&t>20){v.buff.lift=42;v.lastBy=f.i;v.afterHit=172;v.mash=0;z.life=0}continue}
     if(id==='gate'&&d<z.r+9&&t>9){v.vx=19*z.face;v.vy=17*z.dy;v.floor=-1;v.stun=17;v.afterHit=148;if(v!==f)v.lastBy=f.i;z.life=0;continue}
     if(id==='hole'&&d<z.r+37&&v!==f){v.vx-=dx*.027;v.x-=dx*.055;v.vy-=dy*.012;v.y-=dy*.059;continue}
     if(d>z.r+18||f===v&&id!=='pad'&&id!=='slick'&&id!=='crawler'||t<5)continue;
     if(id==='mine'){this.detonate(f,id,z.x,z.y);z.life=0;}
     if(id==='pad'&&!v.stun){v.vx=13*sign(dx);v.vy=-15;v.floor=-1;v.stun=14;v.lastBy=f===v?-1:f.i;v.afterHit=145;a.emit('bounce',v.x,v.y,v.id)}
     if((id==='slick'||id==='snare')&&v.floor>=0){v.dizzy=id==='slick'?33:61;v.vx=0;v.shield=false;v.move=null;v.charging=null;z.life=0;this.ping(v.x,v.y-90,id==='slick'?'滑倒':'卡住','#fedf70')}
     if(id==='crawler'){this.detonate(f,id,z.x,z.y);z.life=0}
     if(['thornpot','ring','swarm','comet','flock'].includes(id)&&t%13===5){
       if(id==='swarm')v.shield=false;
       this.damage(f,v,spec(id,id==='swarm'?2.6:6,6,.051,63),sign(dx));
     }
   }
 }


 summon(f,id,x,y,forced=undefined){return B.echoCreate(this,f,id,x,y,forced)}
 help(h){B.echoTick(this,h)}
 tickFighter(f){
   const a=this.a,b=f.buff;
   if(!live(f))return;
   if(f.lockItem>0)f.lockItem--;
   if(f.hand?.hammer){
     const h=f.hand;
     if(--h.remaining<=0){this.ping(f.x,f.y-80,'',data[h.id].color,42);this.clearHand(f)}
     else if(h.float>0){
       h.float--;
       if(f.floor<0&&!f.stun&&!f.freeze&&f.held<0)f.vy=clamp(f.vy,-2,-.39);
       else h.float=0;
     }
   }
   for(const k of Object.keys(b))if(--b[k]<=0)delete b[k];
   const factor=b.mini?.74:b.giant?1.28:1;f.scale=B.CAST[f.id].size*factor;f.weight=factor*(b.alloy?1.55:1);f.damageMul=(b.giant?1.24:b.mini?.73:1)*(b.powerGift?1.24:1);
   f.speedMul=(b.skate?1.3:b.flare?1.08:b.alloy?.8:1)*(b.slow?.73:1)*(f.hand?.hammer?f.hand.id==='ion'?.88:.67:1);
   f.jumpMul=b.skate?1.18:b.alloy?.86:1;f.offbeat=!!b.slow&&this.clock%3===0;
   if(f.attached){
     const tag=f.attached;tag.delay--;
     if(--tag.n<=0){this.detonate(a.fighters[tag.owner],'tag',f.x,f.y-52);f.attached=null}
     else if(tag.delay<=0){
       const other=nearest(a,f);if(other&&delta(other.x,other.y-40,f)<62&&!other.attached){other.attached={...tag,delay:29};f.attached=null}
     }
   }
   if(b.sprig){
     if(b.sprig%36===6)this.heal(f,4);
     if(this.clock>(f.cureLock||0)){
       const other=nearest(a,f);if(other&&!other.buff.sprig&&delta(f.x,f.y-50,other)<58){
        other.buff.sprig=b.sprig;other.cureLock=this.clock+58;delete b.sprig;
        this.ping(other.x,other.y-83,'接力治疗','#72ffce');
       }
     }
   }
   if(!b.veil&&b.drain&&b.drain%22===1)f.pct=Math.min(999,tiny(f.pct+1.8));
   if(b.lift&&!b.veil){
     if(f.pressed&K.jump)f.mash++;
     if(f.mash>=3)delete b.lift;
     else {f.floor=-1;f.stun=2;f.vy=-9.8;f.vx*=.81}
   }
   if(f.freeze||f.stun||f.hang||f.held>=0)return;
   if(f.hand?.id==='pilot'&&f.floor>=0&&!f.lockItem&&!f.lag&&!f.move&&!f.shield&&!f.roll&&!f.dizzy){
     this.summon(f,'pilot',f.x+f.face*79,f.y-60,f.hand.forced);this.metrics.uses++;this.clearHand(f);f.lag=8;
   }
   if(b.flare&&this.clock%18===1)this.bullet(f,'flame',8,0,15,17,spec('flare',2,4,.034,45));
   if(b.alloy&&f.floor<0)f.vy+=.28;
   if(f.input&K.jump&&f.floor<0){
     if(b.glide&&f.vy>2)f.vy=1.25;
     if(b.fuel&&f.fuel>0&&f.vy>-8){f.vy-=1.21;f.fuel--;}
   }
   if(b.spin&&f.floor<0&&f.vy<0&&this.clock%8===2)for(const v of a.fighters)if(v!==f&&live(v)&&delta(f.x,f.y-52,v)<96)this.damage(f,v,spec('spin',4,6,.053,75));
   if(f.itemMove){
     const m=f.itemMove, t=m.span-(--m.n);
     if(m.id==='flag'){
       if(f.floor<0){f.itemMove=null;return}
       f.vx=0;f.lag=2;
       if(m.n===0){f.lives=Math.min(6,f.lives+1);this.say('守住信标 · 命数 +1')}
     }
     if(m.id==='crush'){
       f.lag=2;f.vx=0;
       if(m.n===0)this.detonate(f,'crush',f.x,f.y-73,157,18);
     }
     if(m.id==='pierce'){
       f.floor=-1;f.lag=2;f.vx=m.vx*21;f.vy=m.vy*16-.79;f.stun=0;
       for(const o of a.fighters)if(live(o)&&o!==f&&!m.hit.has(o.i)&&delta(f.x,f.y-49,o)<95){m.hit.add(o.i);this.damage(f,o,spec(m.id,13,13,.1,44))}
       if(!m.n)f.vx*=.4;
     }
     if(m.id==='dive'){
       f.lag=2;f.vx=dir(f.input)*6.5;
       if(t<=20)f.vy=f.y<50?0:-17;else f.vy=23;
       if(t>20&&f.floor>=0){this.detonate(f,'dive',f.x,f.y-40,135,15);m.n=0}
     }
     if(m.id==='wingpart'){
       f.lag=2;m.x=clamp(m.x+dir(f.input)*7,50,1230);
       if(m.n===0){this.detonate(f,m.id,m.x,a.pads[0].y-49,162,24);this.say('飞翼穿云')}
     }
     if(m.n<=0)f.itemMove=null
   }
 }
 begin(){
   if(!this.on)return;
   const a=this.a,p=a.pads[0];
   this.clock++;if(this.flip)this.flip--;if(this.dark)this.dark--;if(this.hide)this.hide--;this.cover=0;this.zoom=0;this.pan=0;
   if(this.notice&&--this.notice.n<1)this.notice=null;
   this.fx=this.fx.filter(o=>--o.life>0);
   if(this.pool.length&&this.clock>=this.nextGrass&&!this.grass&&!(this.a.mode==='train'&&this.manual&&!this.baseRate)){
     const side=this.metrics.grassPulled%2?1:-1;this.plant(640+side*245,p.y);
   }
   if(this.grass)this.grass.age++;
   if(!this.announced&&this.pool.length&&this.clock>=this.next-69&&this.drops.length<5){
      const id=this.choose();let x=clamp(640+(rng(this)-.5)*586,p.x1+112,p.x2-112);
      if(this.clock<=300&&this.recent.length===1)x=640+(rng(this)-.5)*195;
      this.announced={id,x,delay:this.next-this.clock};a.emit('incoming',x,120,0);
   }
   if(this.announced){
     this.announced.delay=this.next-this.clock;
     if(this.clock>=this.next){const {id,x}=this.announced;this.drop(id,x);this.announced=null;
       const interval=this.frags.length?133:Math.round([0,560,336,186][this.rate]*(.78+.46*rng(this)));
       this.next=this.clock+interval;
     }
   }
   for(const z of this.drops)if(z.life>0)this.moveDrop(z);
   this.drops=this.drops.filter(o=>o.life>0);
   for(const f of a.fighters)this.tickFighter(f);
 }
 hammer(f){
   const b=f.hand;
   if(!b?.hammer||!live(f)||f.stun||f.dizzy||f.freeze||f.hang||f.held>=0||f.roll||f.offbeat)return;
   b.elapsed++;
   const arc=hammerArc(f),t=b.elapsed%b.period,gold=arc.gold;
   if(t===1||!b.cycle){
     this.metrics.hammerSwings++;this.metrics.uses++;
     const def=gold?spec('ion',24,16.2,.113,44,{heavy:true}):spec('mallet',21,14.7,.103,44,{heavy:true});
     b.cycle={def,charge:0,hit:new Set()};
   }
   if(t===4&&b.fail&&!gold&&!b.headless){
     b.headless=true;this.metrics.brokenHeads++;
     this.drop('hammerhead',arc.x,arc.y,{derived:true,vx:f.face*4.6,vy:-3.7,life:400});
     this.say('锤头飞了！别人也可捡起投掷','#ffb388',84);
     this.a.emit('break',arc.x,arc.y,f.id);this.ping(arc.x,arc.y,'','#ffb874',72,21)
   }
   if(t===Math.round(b.period*.4)){
     if(b.fail&&gold){
       this.metrics.squeaks++;if(b.elapsed<b.period*2)this.say('黄金锤 · 只有吱吱声！','#fff3ad',50);
       this.a.emit('squeak',arc.x,arc.y,f.id)
     }else if(!b.fail)this.a.emit('hammer',arc.x,arc.y,f.id,gold?1.4:1,f.face)
   }
   if(!arc.active||b.fail)return;
   const m=b.cycle.def;
   this.contactWithItems(f,m,arc.x,arc.y,arc.r,b.cycle);
   for(const other of this.a.fighters){
     if(!live(other)||other===f||other.inv||other.buff.veil||other.held>=0||b.cycle.hit.has(other.i)||!this.a.contact(arc.x,arc.y,arc.r,other))continue;
     b.cycle.hit.add(other.i);
     const before=this.a.stats.hits;
     this.a.hit(f,other,m,0,sign(other.x-f.x)||f.face,false);
     if(this.a.stats.hits>before){
       this.metrics.hammerHits++;this.ping(arc.x,arc.y,'',gold?'#fff594':'#ffa565',86,14)
     }
   }
 }
 finish(){
   if(!this.on)return;
   for(const f of this.a.fighters)if(f.hand?.hammer)this.hammer(f);
   for(const z of this.zones)if(z.life>0)this.zone(z);
   for(const h of this.helpers)if(h.life>0)this.help(h);
   for(const s of this.shots)if(s.life>0)this.fly(s);
   this.zones=this.zones.filter(z=>z.life>0);this.helpers=this.helpers.filter(z=>z.life>0);
   this.shots=this.shots.filter(s=>s.life>0);this.drops=this.drops.filter(o=>o.life>0);
 }
 ai(f,o){
   if(!this.on||f.itemMove||f.stun||f.held>=0||f.holding>=0||f.move||f.charging||f.lag)return null;
   const a=this.a,p=a.pads[0],dx=o.x-f.x,dy=o.y-f.y,dist=Math.abs(dx),toward=across(dx),b=f.hand;
   if(f.special)return toward|K.light;
   if(!b&&this.helpers.some(h=>B.canLift(h,f)))return K.light;
   if(b){
     if(f.lockItem)return null;
     const m=data[b.id];
     if(b.id==='pilot')return 0;
     if(b.link)return toward|(dist<154&&dy>-67?K.down:0)|K.grab;
     if(b.id==='seed'||b.id==='omega')return toward|(f.floor!==0||f.x+Math.sign(dx)*370>p.x2||f.x+Math.sign(dx)*370<p.x1?K.down:0)|K.grab;
     if(b.id==='care'&&f.pct<100)return toward|K.grab;
     if(b.hammer){
       if(f.x<p.x1+62&&toward===K.left||f.x>p.x2-62&&toward===K.right)return f.x<640?K.right:K.left;
       const leap=f.floor>=0&&dy<-78&&dist<188;
       return (dist>72||f.face!==sign(dx)?toward:0)|(leap?K.jump:0)
     }
     if(m.group==='gun'&&Math.abs(dy)<125)return toward|(b.id==='charge'&&dist>240?K.heavy:K.light);
     if(m.group==='bat'&&dist<155&&Math.abs(dy)<111)return toward|(f.ai.skew++%3===1?K.heavy:K.light);
     if(m.group==='bat'&&dist>420&&Math.abs(dy)<71)return toward|K.grab;
     if(m.group==='toss'||m.group==='cache'||m.group==='field'||m.group==='drone'||m.group==='wear'||m.group==='supply'){
        if(b.id==='pierce'&&dist<155)return toward|K.grab;
        if(b.id==='flag'&&dist<195)return null;
        if(['slick','mine','snare','gate','sprig'].includes(b.id))return K.down|K.light;
        if(b.id==='oasis')return K.down|K.light;
        return toward|(m.group==='cache'||m.group==='toss'&&f.ai.skew++%4===0?K.grab:K.light)
     }
     return null;
   }
   const hand=this.nearestDrop(f);
   if(hand&&(!(f.pct<6&&['berry','juice','pulse'].includes(hand.id))||dist<110))return K.light;
   let want=null,cost=Infinity;
   for(const z of this.drops){
     if(z.life<=0||z.launched||z.x<p.x1+29||z.x>p.x2-29||z.y<141||z.y>p.y+2)continue;
     if(f.pct<15&&['berry','juice','pulse','sprig'].includes(z.id))continue;
     const v=delta(z.x,z.y,f)-(z.id==='mini'?-147:z.id==='core'||z.id==='veil'?185:z.id==='seed'||z.id==='omega'?104:0)-(data[z.id].group==='supply'&&f.pct>72?123:0);
     if(v<cost){want=z;cost=v}
   }
   if(this.grass&&this.grass.floor===f.floor&&Math.abs(f.x-this.grass.x)<66&&(!want||cost>95)&&dist>117)return K.light;
   if(!want||cost>409||dist<107&&cost>89)return null;
   const d=want.x-f.x,y=want.y+29-f.y,go=across(d);
   if(hitOnly.has(want.id)&&Math.abs(d)<112&&Math.abs(y)<104)return go|K.light;
   if(Math.abs(d)<126&&y<-92&&(f.floor>=0||f.jumps&&f.vy>0))return (Math.abs(d)>40?go:0)|K.jump;
   if(y>78&&f.floor>0)return K.down|(Math.abs(d)>68?go:0);
   if(Math.abs(d)>43||want.id==='veil'&&Math.abs(d)>9)return go;
   return null;
 }
 describe(){
   const part=z=>({id:z.id,name:data[z.id]?.name,x:Math.round(z.x),y:Math.round(z.y),owner:z.owner});
   return {rate:this.rate,history:this.picks,grass:this.grass,flip:this.flip,dark:this.dark,hide:this.hide,cover:this.cover,zoom:this.zoom,pan:this.pan,bounds:this.bounds,notice:this.notice?.str,warning:this.announced?.id??null,metrics:this.metrics,items:this.drops.map(z=>({...part(z),thrown:z.launched,hp:z.hp})),zones:this.zones.map(part),bullets:this.shots.map(s=>({...part(s),visual:s.visual})),helpers:this.helpers.map(h=>({...part(h),type:h.style,summon:h.name,art:!!h.skin,trial:!!h.trial,pose:h.skin?B.partnerFrame(h):undefined,code:h.code,phase:h.phase,scale:h.scale,attacks:h.hits,held:h.carried,thrown:h.thrown})),counts:{allowed:this.pool.length,all:list.length}};
 }
}
Object.assign(B,{Loot,ITEMS:data,ITEMLIST:list,ITEMGROUPS:T,itemInit:init,hammerArc});
})(globalThis.Rush);

