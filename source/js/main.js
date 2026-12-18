
(function(B){
'use strict';
const $=sel=>document.querySelector(sel);
const {CAST:C,MODE,STAGES,INPUT:K,KEYS,BINDINGS,clamp,Arena,Audio,View}=B;
const app=$('#app'),lobby=$('#lobby'),hud=$('#hud'),canvas=$('#screen'),audio=new Audio(),images={};
const root=globalThis.RUSH_ASSETS||{};
const qs=new URLSearchParams(location.search);
const opts={mode:'solo',stage:0,heroes:C.map((_,i)=>i),players:[0],size:2,excluded:[],rate:2,practiceRate:0,motion:true,rotate:false,level:1,lives:3,auto:true,music:true,sound:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches};
try{
 const p=JSON.parse(localStorage.getItem('link-rush-private-ten-v1')||'{}');
 for(const key of ['music','sound','reduce','auto','motion','rotate'])if(typeof p[key]==='boolean')opts[key]=p[key];
 if([1,2,3,5].includes(p.lives))opts.lives=p.lives;
 if([0,1,2].includes(p.level))opts.level=p.level;
 if(Number.isInteger(p.stage)&&p.stage>=0&&p.stage<STAGES.length)opts.stage=p.stage;
 if([2,3,4].includes(p.size))opts.size=p.size;
 if([0,1,2,3].includes(p.rate))opts.rate=p.rate;
 if([0,1,2,3].includes(p.practiceRate))opts.practiceRate=p.practiceRate;
 if(Array.isArray(p.excluded))opts.excluded=[...new Set(p.excluded.filter(x=>B.ITEMS[x]))];
 if(Array.isArray(p.players))opts.players=p.players;
 if(MODE.some(m=>m.value===p.mode))opts.mode=p.mode;
 if(Array.isArray(p.heroKeys))opts.heroes=Array.from(new Set([...p.heroKeys.map(k=>C.findIndex(c=>c.key===k)).filter(id=>id>=0),...opts.heroes]));
 else if(!B.installed&&Array.isArray(p.heroes)&&p.heroes.every(id=>Number.isInteger(id)&&C[id]))opts.heroes=Array.from(new Set(p.heroes.concat(opts.heroes)));
}catch{}
function save(){try{
 const ids=opts.heroes.filter(id=>C[id]&&!C[id].trial);
 localStorage.setItem('link-rush-private-ten-v1',JSON.stringify({...opts,heroes:ids,heroKeys:ids.map(id=>C[id].key)}));
}catch{}}
let state='loading',modal='',view,match,speed=1,acc=0,last=performance.now(),ending=0,nextIn=0;
const RECAP_TICKS=8*60;
let cfg,records=[],lastBout=null,replaying=false,recapping=false,replayStart=0,joinFrame=-1,audioGesture=false,practice='stand';
const pressed=new Set(),tap=[0,0],padLast=[0,0],touches=new Map();
let stickId=null,stickMask=0,touchMode=matchMedia('(any-pointer: coarse)').matches;
const keymap={};
BINDINGS.forEach((codes,p)=>codes.forEach((code,i)=>keymap[code]=[p,K[KEYS[i]]]));
Object.assign(keymap,{ShiftRight:[1,K.jump],Comma:[1,K.light],Period:[1,K.heavy],Slash:[1,K.skill],Semicolon:[1,K.guard],Quote:[1,K.grab],Backslash:[1,K.burst]});
function resetKeys(){
  pressed.clear();tap.fill(0);touches.clear();stickId=null;stickMask=0;
  $('#stick div').style.transform='none';document.querySelectorAll('.buttons .down').forEach(b=>b.classList.remove('down'));
}
function poll(p){
  let k=tap[p];tap[p]=0;
  for(const code of pressed)if(keymap[code]?.[0]===p)k|=keymap[code][1];
  if(p===0){k|=stickMask;for(const mask of touches.values())k|=mask;}
  let device;try{device=navigator.getGamepads?.()[p]}catch{}
  if(device){
    const btn=i=>!!device.buttons[i]?.pressed;
    if(btn(14)||device.axes[0]<-.32)k|=K.left;
    if(btn(15)||device.axes[0]>.32)k|=K.right;
    if(btn(12)||device.axes[1]<-.43)k|=K.up;
    if(btn(13)||device.axes[1]>.44)k|=K.down;
    for(const [i,b] of [[0,K.jump],[2,K.light],[1,K.heavy],[3,K.skill],[4,K.grab],[5,K.guard],[6,K.burst],[7,K.guard]])if(btn(i))k|=b;
  }
  return k;
}
function gamepadMenu(){
  let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
  for(let i=0;i<2;i++){
    const pad=pads[i];if(!pad)continue;
    const b=n=>pad.buttons[n]?.pressed;
    const mask=(b(9)?1:0)|(b(14)?2:0)|(b(15)?4:0)|(b(0)?8:0)|(b(1)?16:0);
    const once=mask&~padLast[i];padLast[i]=mask;
    if(!once)continue;
    if(modal){if(once&(1|16))closeDialog();continue;}
    if((once&1)&&state==='play'){pause();continue;}
    if(state==='lobby'){
      if(once&(2|4))choose(i,(opts.heroes[i]+(once&2?C.length-1:1))%C.length);
      if(once&(1|8))start();
    }else if(state==='result'&&once&(1|8))start();
  }
}
function soundUnlock(){
  if(!audioGesture||audio.ctx?.state==='suspended'){audio.unlock();audioGesture=true;applyAudio();}
}
function applyAudio(){
  audio.set(opts.music,opts.sound);$('#sound').classList.toggle('off',!opts.sound&&!opts.music||!audioGesture);
  $('#sound').setAttribute('aria-label',!audioGesture?'启用音乐与音效':'开关声音');
  if(view)view.reduced=opts.reduce;
}
function screen(next){
 state=next;app.dataset.state=next;lobby.hidden=next!=='lobby';
 hud.hidden=!['play','paused'].includes(next);$('#result').hidden=next!=='result';
 $('#tools').hidden=next==='loading';$('#loader').hidden=next!=='loading';
 canvas.hidden=next==='lobby'||next==='loading';
 const touch=touchMode&&!replaying&&match&&match.mode!=='watch'&&!hud.hidden;
 if(view)view.touch=!!touch&&innerWidth>innerHeight;app.classList.toggle('touching',!!touch);$('#touch').hidden=!touch||next!=='play';
}
function visibleCast(){return C.map((_,id)=>id).filter(id=>!B.privateReady||C[id].trial);}
function heroIDs(){ return opts.heroes.slice(0,opts.mode==='train'?2:opts.size); }
function seatList(){
 const count=heroIDs().length;
 if(opts.mode==='train')return [0,-1];
 return Array.from({length:count},(_,i)=>opts.players.indexOf(i));
}
function seatTag(i){const seat=seatList()[i];return seat>=0?'P'+(seat+1):opts.mode==='train'?'靶':'CPU '+(i+1)}
function normalizePlayers(){
 if(opts.mode==='train'||opts.mode==='watch'){opts.players=opts.mode==='train'?[0]:[];return;}
 const n=opts.mode==='local'?2:1;
 opts.players=Array.from(new Set(opts.players.concat([0,1,2,3]).filter(i=>Number.isInteger(i)&&i>=0&&i<opts.size))).slice(0,n);
}
function alterSeat(i,p){
 const seats=seatList(),other=seats.indexOf(p);
 if(p>=0&&other>=0)seats[other]=seats[i];
 seats[i]=p;
 opts.players=[seats.indexOf(0),seats.indexOf(1)].filter(id=>id!==-1);
 opts.mode=['watch','solo','local'][opts.players.length];
 pickLobby();
}
function modeChange(v){opts.mode=v;normalizePlayers();pickLobby();audio.effect({type:'choose'});}
function fighterBook(seat=0,index=0){
 const pages=B.ROSTER.slice(0,8).filter((s,n)=>!B.privateReady||s.player>=0||B.ROSTER[n+8].player>=0).map(s=>s.index-1);
 if(!pages.includes(index))index=pages[0];
 const active=B.ROSTER[index],q=B.ROSTER[index+8],names=['技能','横 + 技能','上 + 技能','下 + 技能','超频'];
 const status=c=>c.player<0?'待素材':C[c.player].trial?C[c.player].tag:'已安装';
 const cards=pages.map(k=>B.ROSTER[k]).map(s=>s).map((s)=>[s,s.index-1]).map(([s,k])=>'<button data-page="'+k+'" class="'+(k===index?'active':'')+'" aria-pressed="'+(k===index)+'">'+s.name+'</button>').join('');
 const data=[['地面速度','speed'],['起跳速度','jump'],['抗击飞质量','mass'],['招式威力','power'],['体型系数','size']];
 const rows=data.map(([label,k])=>'<span>'+label+'</span><strong>'+active[k].toFixed(2)+'</strong><strong>'+q[k].toFixed(2)+'</strong>').join('');
 const skills=active.moves.map((name,k)=>'<div><span>'+names[k]+'</span><b>'+name+'</b></div>').join('');
 const info='<div class="movePage" style="--tone:'+active.color+';--deep:'+active.ink+'"><div><h3>0'+active.index+'　'+active.name+' · '+active.tag+'</h3>'+skills+'</div><div><h3>同一招式，两个体型</h3><div class="moveStats"><span>属性</span><b>原版比例</b><b>Q 版</b><span>角色素材</span><em>'+status(active)+'</em><em>'+status(q)+'</em>'+rows+'</div></div></div><p class="lineupTip">'+active.trait+'</p>';
 openDialog('招式册　0'+(pages.indexOf(index)+1)+' / 0'+pages.length, '<div class="choices bookTabs">'+cards+'</div>'+info+
 '<div class="actions"><button class="primary" id="bookBack">返回阵容</button></div>',true,'fighterBook');
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>fighterBook(seat,+b.dataset.page));
 $('#bookBack').onclick=()=>rosterCatalog(seat)
}
function rosterCatalog(i=0){
 const seatTabs=heroIDs().map((id,j)=>'<button class="'+(i===j?'active':'')+'" data-for-seat="'+j+'" aria-pressed="'+(i===j)+'">'+seatTag(j)+' · '+C[id].name+'</button>').join('');
 let html='<div class="row"><span>指定席位</span><div class="choices">'+seatTabs+'</div></div>';
 if(!B.privateReady&&B.installed<16)html+='<div class="row tryRow"><p class="rosterNote">动作包 '+B.installed+' / 16　·　临时试装 '+B.trialCount+'　·　灰色为待素材席位</p><button class="menuOption" id="tryLocal">＋ 试装本机立绘</button></div>';
 function tile(c,id){
  const active=opts.heroes[i]===id;
  return '<button class="rosterTile'+(active?' current':'')+'" style="--deep:'+c.ink+';--tone:'+c.color+'" '+(id<0?'disabled':'data-pick="'+id+'" aria-pressed="'+active+'"')+'>'+
   (id>=0?'<img src="'+images['hero'+id].src+'" alt="">':'<span>0'+c.index+'</span>')+'<b>'+c.name+'</b><small>'+(id<0?'待素材':C[id].trial?active?'试装 · 已选':C[id].tag:active?'已选':c.tag)+'</small></button>';
 }
 if(!B.privateReady&&C.some(c=>c.variant==='demo')){
  html+='<h3>原创试玩 · 当前可以参战</h3><div class="rosterTiles demoTiles">'+C.map((c,j)=>c.variant==='demo'?tile(c,j):'').join('')+'</div>';
 }
 for(const group of ['normal','q'])html+='<h3>'+B.variantLabels[group]+'</h3><div class="rosterTiles" data-variant="'+group+'">'+B.ROSTER.filter(c=>c.variant===group&&(!B.privateReady||c.player>=0)).map(c=>tile(c,c.player)).join('')+'</div>';
 html+='<div class="actions"><button id="book">查阅招式册</button><button id="catalogDone" class="primary">返回选人</button></div>';
 const oldTop=modal==='roster'?$('#content').scrollTop:0;
 openDialog('全阵容  /  '+visibleCast().length+' 名可玩',html,true,'roster');
 $('#content').scrollTop=oldTop;
 document.querySelectorAll('[data-for-seat]').forEach(b=>b.onclick=()=>rosterCatalog(+b.dataset.forSeat));
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{choose(i,+b.dataset.pick);rosterCatalog(i)});
 $('#catalogDone').onclick=closeDialog;$('#book').onclick=()=>fighterBook(i);
 if($('#tryLocal'))$('#tryLocal').onclick=()=>trial.show(i);
}
function seatMenu(i){
 const who=C[opts.heroes[i]],train=opts.mode==='train',seat=seatList()[i];
 const ordered=group=>C.map((ch,j)=>ch.variant!==group||B.privateReady&&!ch.trial?'':'<button class="choiceHero '+(opts.heroes[i]===j?'chosen':'')+'" data-hero="'+j+'" style="--tone:'+ch.color+';--deep:'+ch.ink+'" aria-pressed="'+(opts.heroes[i]===j)+'"><img alt="" src="'+images['hero'+j].src+'"><b>'+ch.name+'</b><small>'+ch.ai+'</small><small>'+ch.tag+'</small></button>').join('');
 let html=['normal','q','demo'].map(group=>C.some(c=>c.variant===group&&(!B.privateReady||c.trial))?'<h3>'+B.variantLabels[group]+'</h3><div class="crewPads">'+ordered(group)+'</div>':'').join('');
 if(!train)html+='<div class="row"><span>由谁操作</span><div class="choices">'+[-1,0,1].map((p,k)=>'<button aria-pressed="'+(p===seat)+'" class="'+(p===seat?'active':'')+'" data-player="'+p+'">'+['CPU','P1','P2'][k]+'</button>').join('')+'</div></div>';
 html+='<p class="lineupTip">'+who.name+' · '+who.trait+'</p><p>选择已在场的选手会交换位置。'+(train?'':'最多两位本地玩家；仅一位时使用 P1 键位。')+'</p><div class="actions"><button id="allSlots">查看全阵容</button><button class="primary" id="crewDone">确定</button></div>';
 openDialog('席位 0'+(i+1)+'  /  '+seatTag(i)+' · 选择角色',html,true,'crew');
 document.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>{alterSeat(i,Number(b.dataset.player));seatMenu(i)});
 document.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>{choose(i,Number(b.dataset.hero));seatMenu(i)});
 $('#crewDone').onclick=closeDialog;$('#allSlots').onclick=()=>rosterCatalog(i);
}
function changeSize(n){opts.size=clamp(n,2,4);normalizePlayers();pickLobby();}
function stagePicker(){
 const html='<div class="mapGrid">'+STAGES.map((s,j)=>{
    const blocks=(s.walls||[]).map(([l,r,t,b])=>'<em class="terrainWall" style="left:'+l/12.8+'%;width:'+(r-l)/12.8+'%;top:'+t/7.2+'%;height:'+(b-t)/7.2+'%"></em>').join('');
    const pads=[s.main,...s.floats].map(([x1,x2,y,amp,speed,phase,lift],idx)=>'<i class="'+(idx===0?'deck':'')+'" style="left:'+x1/12.8+'%;width:'+(x2-x1)/12.8+'%;top:'+y/7.2+'%;'+(lift&&opts.motion?'--pad-y:'+y/7.2+'%;--lift:'+(phase?-lift:lift)/7.2+'%;animation:liftPreview '+(Math.PI*2/speed/60)+'s ease-in-out infinite;':amp&&opts.motion?'--ride:'+(phase?-amp:amp)/(x2-x1)*100+'%;animation:shuttle '+(Math.PI*2/speed/60)+'s ease-in-out infinite;':'')+'"></i>').join('');
    return '<button class="mapCard" data-map="'+j+'" aria-pressed="'+(j===opts.stage)+'" style="--tint:'+s.accent+'"><div class="terrain"><img src="'+images[s.key].src+'" alt="">'+blocks+pads+'</div><small>0'+(j+1)+' / '+s.title+'</small><b>'+s.name+'</b><span>'+(!opts.motion?(s.off||(j===1?'滑轨锁定 · 两层静态':s.note)):s.note)+'</span></button>'
 }).join('')+'</div>'+row('场地机关','motion',[true,false],['开启','关闭机关'])+row('再来一局时','rotate',[false,true],['保留场地','随机换图'])+'<div class="actions"><button class="primary" id="mapDone">确定</button></div>';
 openDialog('选择场地',html,true,'arena');
 document.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>{opts.stage=Number(b.dataset.map);pickLobby();audio.effect({type:'choose'});closeDialog()});
 document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{opts[b.dataset.key]=JSON.parse(b.dataset.v);pickLobby();stagePicker()});
 $('#mapDone').onclick=closeDialog;
}
function chooseMapAgain(){
 if(opts.rotate)opts.stage=(opts.stage+1+Math.floor(Math.random()*(STAGES.length-1)))%STAGES.length;
 pickLobby();
}
function pickLobby(){
 normalizePlayers();
 const [first,second]=opts.heroes, ids=heroIDs(),train=opts.mode==='train',party=ids.length>2, stage=STAGES[opts.stage];
 $('#back').style.backgroundImage='url("'+images[stage.key].src+'")';
 $('#stageName').innerHTML='<small>选场地&nbsp; '+(opts.stage+1)+' / '+STAGES.length+' ▾</small>'+stage.name;
 $('#stageName').title=stage.note;
 lobby.dataset.size=ids.length;
 $('#party').hidden=!party;$('#seatCount').hidden=train;
 for(const btn of $('#seatCount').children)btn.setAttribute('aria-pressed',Number(btn.dataset.size)===ids.length);
 $('#party').innerHTML=party?ids.map((id,i)=>{
   const ch=C[id];return '<button class="seat" data-seat="'+i+'" style="--tone:'+ch.color+';--deep:'+ch.ink+'" aria-label="更换席位 '+(i+1)+' '+seatTag(i)+' '+ch.ai+'"><span>'+seatTag(i)+'</span><img alt="" draggable="false" src="'+images['hero'+id].src+'"><div><b>'+ch.name+'</b><small>'+ch.ai+'　▾</small></div></button>';
 }).join(''):'';
 $('#party').querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>seatMenu(Number(b.dataset.seat)));
 $('#side0').hidden=$('#side1').hidden=party;
 for(const btn of $('#modes').children){
   const set=btn.dataset.mode===opts.mode;btn.classList.toggle('active',set);btn.setAttribute('aria-pressed',set);
 }
 [first,second].forEach((id,i)=>{
   const f=C[id],el=$('#side'+i),im=el.querySelector('img');
   el.style.setProperty('--tone',f.color);el.style.setProperty('--deep',f.ink);
   if(im.src!==images['hero'+id].src){im.src=images['hero'+id].src;const hero=el.querySelector('.hero');hero.classList.remove('pop');void hero.offsetWidth;hero.classList.add('pop');}
   im.alt=f.name+' · '+B.variantLabels[f.variant];window.applyReadyDensity?.(im,f.key);
   el.querySelector('.letter').textContent=f.alias;
   el.querySelector('.namebox b').textContent=f.name;
   el.querySelector('.namebox small').textContent=f.ai;
   el.querySelector('.namebox em').textContent=f.tag;
   el.querySelector('.tag').textContent=seatTag(i)+' ▾';
   for(const btn of el.querySelector('.picks').children){
      const j=+btn.dataset.fighter;
      btn.classList.toggle('active',j===id);btn.setAttribute('aria-pressed',id===j);
      if(!party&&j===id&&C.length>4){const tray=btn.parentNode;tray.scrollLeft=btn.offsetLeft+.5*(btn.offsetWidth-tray.clientWidth);}
   }
 });
 $('#rulesButton').textContent=train?'练习设置 · '+(opts.practiceRate?'道具开':'道具关')+' ›':opts.lives+' 命 · '+(opts.rate&&opts.excluded.length<B.ITEMLIST.length?['','少量道具','道具开','大量道具'][opts.rate]:'道具关')+' · 设置 ›';
 $('#start-btn span').textContent=({solo:'开始对战',watch:'开始观战',local:'双人开战',train:'进入练习'})[opts.mode];
 $('#hint').textContent=party?'点选手更换角色或操控方':touchMode?'点头像更换选手':'点头像选人 · Enter 开始';
 save();
}
function choose(i,id){
 const j=opts.heroes.indexOf(id);
 if(j!==i&&j>=0)opts.heroes[j]=opts.heroes[i];
 opts.heroes[i]=id;pickLobby();audio.effect({type:'choose',id});
}
function changeStage(d){opts.stage=(opts.stage+d+STAGES.length)%STAGES.length;pickLobby();audio.effect({type:'choose',id:opts.stage});}
function randomize(rotate=false){
 const ids=visibleCast();
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
 if(ids[0]===opts.heroes[0]&&ids[1]===opts.heroes[1])ids.reverse();
 opts.heroes=ids;
 if(rotate)chooseMapAgain();else pickLobby();
}
function toLobby(){
 audio.pause();resetKeys();modal='';$('#overlay').hidden=true;ending=0;nextIn=0;replaying=recapping=false;replayStart=0;match=null;
 screen('lobby');pickLobby();$('#start-btn').focus({preventScroll:true});$('#start-btn').blur();
}
function replayLabel(){return recapping?'决胜回看':'回放 · REPLAY'}
function stepRecord(a){
 if(a.frame===joinFrame)takeControl();
 const row=lastBout.records[a.frame];
 if(!row||a.done)return false;
 a.step(row);return true;
}
function cueEnding(a){
 // Re-simulate from recorded raw input, not a new AI decision. Only warm up the
 // last second of camera, trails and hit FX. Never replay sound for skipped ticks.
 const lead=Math.max(0,replayStart-90);
 while(a.frame<lead&&stepRecord(a)){}
 view.reset(a);view.tick=a.frame;
 while(a.frame<replayStart&&stepRecord(a)){
    for(const e of a.events)view.event(e);
    view.advance(a);
 }
}
function start(replay=false,recap=false){
 if(!view||replay&&!lastBout)return;
 modal='';$('#overlay').hidden=true;ending=0;nextIn=0;acc=0;speed=1;last=performance.now();
 replaying=replay;recapping=replay&&recap;joinFrame=replay?lastBout.joinFrame:-1;
 replayStart=recapping?Math.max(0,lastBout.records.length-RECAP_TICKS):0;
 if(replay)cfg=lastBout.cfg;
 else{save();cfg={mode:opts.mode,ids:heroIDs(),controls:seatList(),motion:opts.motion,excluded:opts.mode==='train'?[]:opts.excluded.slice(),rate:opts.mode==='train'?opts.practiceRate:opts.rate,stage:opts.stage,lives:opts.lives,level:opts.level,seed:Math.floor(Math.random()*4294967296),practice};records=[];}
 match=new Arena(cfg);resetKeys();screen('play');
 if(recapping)cueEnding(match);else view.reset(match);
 $('#stageLabel').textContent=match.stage.name;
 $('#modeLabel').textContent=replay?replayLabel():MODE.find(m=>m.value===match.mode).name+' · '+(match.mode==='train'?'∞':match.lives+' 命');
 $('.arenaTitle').style.setProperty('--ice',match.stage.accent);
 $('#training').hidden=match.mode!=='train';$('#spectate').hidden=!(match.mode==='watch'||replay);
 $('#swap').hidden=replay;$('#slow').textContent='1×';
 $('#dummy').textContent={stand:'木桩',jump:'跳跃',guard:'防御',fight:'陪练'}[practice];
 $('#helpStrip').textContent=match.loot.rate?'A D 移动　空格 跳跃　J 拾取 / 使用　U 投掷　L 技能　I 防御':'A D 移动　空格 跳跃　J 轻击　K 重击　L 技能　I 防御';$('#helpStrip').hidden=touchMode||match.mode==='watch'||replay;
 audio.start(cfg.stage);if(!recapping)audio.effect({type:'start'});view.draw(match);last=performance.now();
}
function finish(){
 const a=match,f=a.fighters[a.winner],ch=C[f.id];
 if(!replaying)lastBout={cfg:{...cfg},records,joinFrame};
 audio.pause();screen('result');resetKeys();$('#result').style.setProperty('--champ',ch.color);
 $('#winHero').src=(images['victory'+f.id]||images['hero'+f.id]).src;$('#winHero').alt=ch.name;window.applyReadyDensity?.($('#winHero'),ch.key);
 $('#winCap').textContent=(replaying?'REPLAY  /  ':'')+ch.ai.toUpperCase()+'   ·   VICTORY';
 $('#winner').textContent=ch.name+' 获胜！';
 let html='<div class="scoreline"><span>选手</span><span>击飞</span><span>余命</span><span>总伤害</span></div>';
 for(const o of [...a.fighters].sort((x,y)=>y.lives-x.lives||y.ko-x.ko)){
    const c=C[o.id];html+='<div class="scoreline"><span style="color:'+c.color+'">'+(o.human?'P'+(o.controller+1):'AI')+'  '+c.name+'</span><span>'+o.ko+'</span><span>'+o.lives+'</span><span>'+Math.round(o.dealt)+'%</span></div>';
 }
 $('#winStats').innerHTML=html;
 $('#recap').hidden=lastBout.records.length<=RECAP_TICKS;
 nextIn=(a.mode==='watch'&&opts.auto&&!replaying)?9:0;
 $('#replayHint').textContent='本局 '+Math.floor(a.time/60)+' 秒 · '+a.stats.hits+' 次命中 · '+a.loot.metrics.pickup+' 次拾取';
}
function frame(){
 const a=match;
 if(!a||state!=='play')return;
 if(ending>0){
   view.advance(a);
   if(!--ending)finish();return;
 }
 if(replaying){
   if(!stepRecord(a)){if(a.done)finish();else toLobby();return;}
 }else{
   const inputs=a.fighters.map(f=>f.human?poll(f.controller):undefined);
   a.step(inputs);
   if(a.mode!=='train')records.push(a.fighters.map(f=>f.raw??f.input));
 }
 for(const e of a.events){view.event(e);audio.effect(e);}
 view.advance(a);
 if(a.time>190||a.loot.notice||a.loot.announced)$('#helpStrip').hidden=true;
 if(a.done)ending=70;
}
function loop(now){
 const past=clamp(now-last,0,120);last=now;
 gamepadMenu();
 if(state==='play'){
   acc+=past*speed;
   let n=0;while(acc>=1000/60&&n++<16){frame();acc-=1000/60;}
   if(match)view.draw(match);
   audio.poll();
 }else if(state==='result'&&nextIn>0&&!modal){
   nextIn-=past/1000;
   $('#replayHint').textContent=Math.ceil(nextIn)+' 秒后自动换组 · 点击选人停止';
   if(nextIn<=0){randomize(true);start();}
 }
 requestAnimationFrame(loop);
}
function takeControl(){
 if(!match||match.mode!=='watch')return;
 if(match.fighters[0].lives<=0&&match.fighters.some(f=>f.lives>0)){if(!replaying){opts.mode='solo';start();}return;}
 if(!replaying)joinFrame=match.frame;
 match.mode='solo';match.fighters[0].human=true;match.fighters[0].controller=0;match.fighters[0].input=0;
 $('#spectate').hidden=!replaying;
 $('#modeLabel').textContent=replaying?replayLabel():'已接管 P1';
 if(!replaying){opts.mode='solo';speed=1;save();}
 screen('play');
}
function openDialog(title,html,wide=false,kind='panel'){
 if(state==='play'){screen('paused');resetKeys();audio.pause();}
 modal=kind;$('#dialog').dataset.kind=kind;$('#dialogTitle').textContent=title;$('#dialog').classList.toggle('wide',wide);
 $('#content').innerHTML=html;$('#overlay').hidden=false;$('#content').scrollTop=0;
}
function closeDialog(){
 const old=modal;modal='';$('#overlay').hidden=true;if(old==='tryout'||old==='buddy')$('#content').replaceChildren();
 if(state==='paused'){
   if(old==='pauseHelp'||old==='pauseSound'){pause();return;}
   last=performance.now();acc=0;resetKeys();screen('play');audio.resume();
 }
}
function pause(){
 if(!match)return;
 openDialog(replaying?'回放暂停':'暂停', '<div class="actions"><button class="primary" id="continue">继续</button><button id="restart">重新开始</button><button id="chooseAgain">返回选人</button></div><div class="actions"><button id="helpPause">查看操作</button><button id="soundPause">声音与动效</button></div>',false,'pause');
 $('#continue').onclick=closeDialog;$('#restart').onclick=()=>start(replaying,recapping);$('#chooseAgain').onclick=toLobby;
 $('#helpPause').onclick=()=>help('pauseHelp');$('#soundPause').onclick=()=>settings('pauseSound');
}
function row(title,key,values,names){
 return '<div class="row"><span>'+title+'</span><div class="choices">'+values.map((x,i)=>'<button data-key="'+key+'" data-v="'+JSON.stringify(x)+'" class="'+(opts[key]===x?'active':'')+'" aria-pressed="'+(opts[key]===x)+'">'+names[i]+'</button>').join('')+'</div></div>';
}
function itemSwitch(group='all'){
 const disabled=new Set(opts.excluded),shelf=B.ITEMLIST.filter(z=>group==='all'||z.group===group);
 const tabs=['all',...Object.keys(B.ITEMGROUPS)].map(k=>'<button data-pool="'+k+'" class="'+(group===k?'active':'')+'">'+(k==='all'?'全部':B.ITEMGROUPS[k][0])+'</button>').join('');
 const list=shelf.sort((a,b)=>['veil','seed','omega','mallet','ion','pilot','core'].includes(b.key)-['veil','seed','omega','mallet','ion','pilot','core'].includes(a.key)).map(d=>{
  const on=!disabled.has(d.key);
  return '<button class="itemCard swItem" data-switch="'+d.key+'" aria-pressed="'+on+'"><canvas width="100" height="100"></canvas><div><b>'+d.name+'</b><small>'+(on?'可掉落':'已关闭')+'</small></div></button>';
 }).join('');
 const prev=modal==='itemSwitch'?$('#content').scrollTop:0;
 openDialog('道具开关  /  '+(B.ITEMLIST.length-disabled.size)+' 种开启','<p>影响普通对战与观战。练习时可独立指定道具。草丛跟随云巅场地机关，并非空投。</p><div class="choices"> <button id="onSet">全开本组</button><button id="offSet">关闭本组</button><button id="onlyBall">只出精灵球</button><button id="onlyMaster">只出大师球</button><button id="onlyHammer">两种锤</button><button id="stars">精灵球 + 无敌星</button><button id="doneSet" class="active">确定</button></div><div class="itemTabs choices">'+tabs+'</div><div class="itemList">'+list+'</div>',true,'itemSwitch');
 $('#content').scrollTop=prev;
 const changed=()=>{opts.excluded=[...disabled];if(disabled.size<B.ITEMLIST.length&&!opts.rate)opts.rate=2;pickLobby();itemSwitch(group)};
 const setOnly=ids=>{disabled.clear();for(const d of B.ITEMLIST)if(!ids.includes(d.key))disabled.add(d.key);changed()};
 $('#onSet').onclick=()=>{shelf.forEach(d=>disabled.delete(d.key));changed()};
 $('#offSet').onclick=()=>{shelf.forEach(d=>disabled.add(d.key));changed()};
 $('#onlyBall').onclick=()=>setOnly(['seed']);$('#onlyMaster').onclick=()=>setOnly(['omega']);$('#onlyHammer').onclick=()=>setOnly(['mallet','ion']);$('#stars').onclick=()=>setOnly(['seed','veil']);$('#doneSet').onclick=()=>settings();
 document.querySelectorAll('[data-pool]').forEach(b=>b.onclick=()=>itemSwitch(b.dataset.pool));
 document.querySelectorAll('[data-switch]').forEach(b=>{
  const id=b.dataset.switch;B.cargoIcon(b.querySelector('canvas').getContext('2d'),id,50,50,1.9);
  b.onclick=()=>{if(disabled.has(id))disabled.delete(id);else disabled.add(id);changed()}
 });
}
function chooseSignal(which='seed'){
 const isAid=which==='pilot',source=B.ITEMS[which],rows=isAid?B.BEACONS:B.ballCodes(which).map(i=>B.ECHOES[i]);
 const active=isAid?0:B.ballCodes(which,true).length;
 const intro=isAid?'':which==='omega'?'大师球可触发 13 组传说、9 种幻及 2 个例外。':'精灵球含全部 55 项，传说与幻出现概率较低。';
 const cells=rows.map(d=>{
   const p=!isAid&&B.partners[d.code],tag=which==='omega'?({legendary:'传说',mythical:'幻',exception:'例外'}[d.tier]+' · '):'';
   return '<button class="signalCard" data-outcome="'+d.code+'"><i>'+String(d.code+1).padStart(2,'0')+'</i>'+
      (p?'<canvas width="96" height="96" class="partnerThumb"></canvas>':'')+
      '<div><b>'+tag+(p?p.name:d.name)+'</b><small>'+(p?(p.trial?'试装 · ':'')+d.name+(p.still?' · 单图':'')+' · ':isAid?'':'试验 · ')+d.note+'</small></div></button>';
 }).join('');
 openDialog('练习  /  '+source.name+' · '+rows.length+' 种效果','<div class="row"><span>指定下次援护</span><button class="menuOption" id="toItems">返回道具</button></div><p>选中后按 J 拾取，'+(which==='pilot'?'站稳后自动触发。':'再按 J 或 U 投出，落地后触发。')+'正常对战仍为随机抽取。'+intro+(isAid?'':active?'当前 '+active+' / '+rows.length+' 项有图（含试装），随机只抽本池有图的项。':'当前仅测试技能效果，尚未装入角色立绘。')+'</p><div class="itemList">'+cells+'</div>',true,'signal');
 $('#toItems').onclick=()=>itemMenu(true);
 for(const cv of document.querySelectorAll('.partnerThumb')){
   const partner=B.partners[+cv.parentElement.dataset.outcome],im=images[partner.ready],k=96/Math.max(im.width,im.height);
   cv.getContext('2d').drawImage(im,(96-im.width*k)/2,(96-im.height*k)/2,im.width*k,im.height*k)
 }
 document.querySelectorAll('[data-outcome]').forEach(b=>b.onclick=()=>{
   if(!match.loot.rate){match.loot.rate=2;match.loot.next=Infinity}
   match.loot.testDrop(which,0,+b.dataset.outcome);closeDialog();
 });
}
function itemMenu(training=false,group='all'){
  const groups=Object.keys(B.ITEMGROUPS);
  const rank=k=>['seed','veil','omega','mallet','ion','core','pilot'].indexOf(k);
  const options=B.ITEMLIST.filter(row=>group==='all'||row.group===group).sort((a,b)=>(rank(a.key)<0?99:rank(a.key))-(rank(b.key)<0?99:rank(b.key)));
  const tabs=['all',...groups].map(k=>'<button data-cat="'+k+'" class="'+(group===k?'active':'')+'">'+(k==='all'?'全部':B.ITEMGROUPS[k][0])+'</button>').join('');
  const list=options.map(d=>'<button class="itemCard" data-item="'+d.key+'"><canvas width="100" height="100"></canvas><div><b>'+d.name+'</b><small>'+d.action+'</small></div></button>').join('');
  const header='<p class="tips">精灵球：J 拾取，J 或 U 扔出。无敌星：碰触即生效。虹晶核：打碎争夺。'+(training?'点任意道具在 P1 身旁生成。':'练习场可逐件试用。')+'</p>';
  openDialog((training?'练习 · 召唤道具':'道具图鉴')+'  /  '+B.ITEMLIST.length,header+'<div class="itemTabs choices">'+tabs+(training?'<button id="echoPick">精灵球 · 指定效果</button><button id="masterPick">大师球 · 指定效果</button><button id="grassPick">草丛</button><button id="detachedPick">试验 · 掉锤头</button><button id="squeakPick">试验 · 空响</button>'+(B.BEACONS?'<button id="aidPick">指定援护</button>':''):'')+'</div><div class="itemList">'+list+'</div>',true,training?'dropTest':'list');
  if(training){
    $('#detachedPick').onclick=()=>{match.loot.testDrop('mallet',0,'fault');closeDialog()};
    $('#squeakPick').onclick=()=>{match.loot.testDrop('ion',0,'fault');closeDialog()};
  }
  if($('#grassPick'))$('#grassPick').onclick=()=>{match.loot.testDrop('grass');closeDialog()};
  if($('#echoPick'))$('#echoPick').onclick=()=>chooseSignal();if($('#masterPick'))$('#masterPick').onclick=()=>chooseSignal('omega');if($('#aidPick'))$('#aidPick').onclick=()=>chooseSignal('pilot');
  $('#content').querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>itemMenu(training,b.dataset.cat));
  $('#content').querySelectorAll('.itemCard').forEach(b=>{
     const id=b.dataset.item,c=b.querySelector('canvas').getContext('2d');
     B.cargoIcon(c,id,50,50,1.9);
     if(!training)b.tabIndex=-1;else b.onclick=()=>{
        if(!match.loot.rate){match.loot.rate=2;match.loot.next=Infinity}
        match.loot.testDrop(id);closeDialog();
     };
  });
  if(!training){$('#content').insertAdjacentHTML('beforeend','<div class="actions"><button id="backRules" class="primary">返回设置</button></div>');$('#backRules').onclick=()=>settings()}
}
function settings(kind='rules'){
 let html='';
 if(state==='lobby'){
   if(opts.mode!=='train')html+=row('参赛人数','size',[2,3,4],['两人','三人','四人'])+row('每人命数','lives',[1,2,3,5],['1','2','3','5']);
   if(opts.mode!=='local'||opts.size>2)html+=row('电脑难度','level',[0,1,2],['简单','标准','高手']);
   html+=row('道具掉落',opts.mode==='train'?'practiceRate':'rate',[0,1,2,3],['关闭','较少','标准','频繁']);
   if(opts.mode==='watch')html+=row('自动换组观战','auto',[true,false],['开启','关闭']);
 }
 html+=row('背景音乐','music',[true,false],['开','关'])+row('战斗音效','sound',[true,false],['开','关'])+row('减少镜头晃动','reduce',[true,false],['开','关']);
 html+='<div class="actions">'+(state==='lobby'?'<button id="itemsList">道具图鉴</button>'+(B.partnerCodes.length<55?'<button id="partnerTry">伙伴试装'+(B.partnerTrials?' · '+B.partnerTrials:'')+'</button>':'')+(opts.mode==='train'?'':'<button id="itemSwitch">道具开关 · '+(B.ITEMLIST.length-opts.excluded.length)+'</button>'):'')+'<button class="primary" id="ok">完成</button></div>';
 openDialog(state==='lobby'?'对战设置':'声音与动效',html,false,kind);
 $('#dialog').querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{
   opts[b.dataset.key]=JSON.parse(b.dataset.v);applyAudio();save();if(state==='lobby')pickLobby();settings(kind);
 });
 if($('#partnerTry'))$('#partnerTry').onclick=()=>partners.show();
 if($('#itemsList'))$('#itemsList').onclick=()=>itemMenu();if($('#itemSwitch'))$('#itemSwitch').onclick=()=>itemSwitch();
 $('#ok').onclick=closeDialog;
}
function help(kind='help'){
 const keyboard=[['移动 / 上、下方向','A D / W S','← → / ↑ ↓'],['跳跃 · 可二段跳','空格','右 Shift / 小键盘 0'],['轻击 / 蓄力重击','J / K','逗号 / 句号 或 1 / 2'],['技能 / 防御','L / I','斜杠 / 分号 或 3 / 5'],['抓投 / 超频','U / O','单引号 / 反斜杠 或 4 / 6']];
 let html='<p>把对手打出场外。百分比越高，受击就飞得越远。耗尽命数淘汰；3 分钟后先比余命，再比谁的百分比更低。平手进入一击决胜。</p><div class="helpGrid"><div><h3>键位 · P1 / P2</h3>';
 for(const [label,a,b] of keyboard)html+='<div class="keyline"><span>'+label+'</span><kbd>'+a+'</kbd><kbd>'+b+'</kbd></div>';
 html+='<p>第二套数字指小键盘。Esc / P 暂停，F 全屏。触屏用左侧摇杆和右侧动作键，同屏双人需键盘或手柄。</p>';
 html+='<h3>空投与装备</h3><p><strong>轻击</strong>拾取、使用或挥击，<strong>抓投</strong>扔出。用方向键改变投掷角度。虹晶核靠打碎争夺；避开带叉的裂晶核。进入练习点「道具」可选任意装备试用。</p><h3>上手三招</h3><p><strong>回场：</strong>被击飞后朝舞台移动，补一次跳跃，按上 + 技能冲高。贴近边缘可挂住，朝内或跳跃回场。</p><p><strong>攻防：</strong>不按方向连续轻击打出三连。方向 + 轻击改变角度；重击按住蓄力。防御加方向翻滚，抓住后按方向投出。</p><p><strong>空战：</strong>空中下 + 轻击可向下击落。下穿浮台，空中防御闪避。积满底部能量条后用超频打出大招。</p></div>';
 html+='<div><h3>技能 · 无方向 / 横向 / 上 / 下</h3>';
 C.forEach((c,i)=>{if(B.privateReady&&!c.trial)return;html+='<div class="helpFighter"><img alt="" src="'+images['hero'+i].src+'"><div><b style="color:'+c.color+'">'+c.name+' · '+c.ai+'</b><br><small>'+c.moves.slice(0,4).join(' / ')+'<br>'+c.trait+'</small></div></div>';});
 html+='<p>标准手柄：左摇杆移动，A 跳，X 轻击，B 重击，Y 技能，LB 抓投，RB 防御，LT 超频，Start 暂停。</p><p>选角分为原版比例和 Q 版。仅已装入的角色可以参战；原创试玩阵容单独标记。</p></div></div>';
 openDialog('招式与操作',html,true,kind);
}
function fullscreen(){
 if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return;}
 if(app.requestFullscreen)app.requestFullscreen().catch(()=>{});else if(app.webkitRequestFullscreen)app.webkitRequestFullscreen();
}
function rebuildPicks(){
 for(let i=0;i<2;i++)$('#side'+i+' .picks').replaceChildren();
 for(let i=0;i<2;i++)C.forEach((c,id)=>{
   if(B.privateReady&&!c.trial)return;
   const b=document.createElement('button'),im=new Image();
   b.className='pick';b.dataset.fighter=id;b.title=c.name+' · '+c.ai+' / '+c.tag;b.setAttribute('aria-label',(i?'右方':'左方')+'选择'+b.title);
   b.style.setProperty('--soft',c.color);b.style.setProperty('--deep',c.ink);
   im.src=images['hero'+id].src;im.alt='';im.draggable=false;
   b.append(im);b.onclick=()=>choose(i,id);$('#side'+i+' .picks').append(b);
 });
 $('#catalog').textContent='全阵容 · '+visibleCast().length+' 名可玩 ›';$('#catalog').onclick=()=>rosterCatalog(0);
}
const partners=B.createCompanionTray({images,open:openDialog,back:()=>settings(),change:()=>{lastBout=null}});
const trial=B.createTryout({images,open:openDialog,choose,back:rosterCatalog,update(){
 opts.heroes=[...new Set([...opts.heroes.filter(id=>C[id]),...C.map((_,id)=>id)])];
 lastBout=null;rebuildPicks();pickLobby();
}});
function controls(){
 for(const m of MODE){
   const b=document.createElement('button');b.textContent=m.name;b.dataset.mode=m.value;
   b.onclick=()=>modeChange(m.value);$('#modes').append(b);
 }
 rebuildPicks();
 for(let i=0;i<2;i++)$('#side'+i+' .tag').onclick=()=>seatMenu(i);
 $('#seatCount').querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>changeSize(Number(b.dataset.size)));
 $('#start-btn').onclick=()=>start();$('#again').onclick=()=>{chooseMapAgain();start()};$('#replay').onclick=()=>start(true);$('#recap').onclick=()=>start(true,true);
 $('#random').onclick=()=>randomize();$('#stageNext').onclick=()=>changeStage(1);$('#stageName').onclick=stagePicker;$('#stagePrev').onclick=()=>changeStage(-1);
 $('#backLobby').onclick=toLobby;$('#pause').onclick=pause;$('#close').onclick=closeDialog;
 $('#rulesButton').onclick=$('#rulesShortcut').onclick=()=>settings();
 $('#overlay').onclick=e=>{if(e.target===$('#overlay'))closeDialog();};
 $('#help').onclick=()=>help();$('#full').onclick=fullscreen;
 $('#sound').onclick=()=>{
   if($('#sound').dataset.justOpened==='true'){$('#sound').dataset.justOpened='false';opts.sound=opts.music=true;}
   else opts.sound=opts.music=!(opts.sound||opts.music);
   applyAudio();save();audio.effect({type:'choose'});
 };
 $('#swap').onclick=takeControl;$('#slow').onclick=()=>{speed=speed===1?.5:speed===.5?2:1;$('#slow').textContent=speed+'×';};
 $('#dropTest').onclick=()=>itemMenu(true);
 $('#plus').onclick=()=>{let f=match.fighters[1];f.pct=Math.min(999,f.pct+30);};
 $('#max').onclick=()=>match.fighters[0].power=100;$('#reset').onclick=()=>{match.clearTraining();view.reset(match);};
 $('#dummy').onclick=()=>{
   const modes=['stand','guard','jump','fight'];practice=modes[(modes.indexOf(practice)+1)%4];match.practice=practice;
   $('#dummy').textContent={stand:'木桩',jump:'跳跃',guard:'防御',fight:'陪练'}[practice];
 };
 document.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'&&!touchMode){touchMode=true;screen(state);}
   if(!audioGesture&&e.target.closest('#sound'))$('#sound').dataset.justOpened='true';
   soundUnlock();
 },{capture:true});
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const code=e.code;
   if(code==='Tab')return;
   soundUnlock();
   if(modal){
     if(code==='Escape'||(code==='KeyP'&&modal==='pause')){e.preventDefault();if(!e.repeat)closeDialog();}
     return;
   }
   if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&(code==='Enter'||code==='Space')&&state!=='play')return;
   if(code==='KeyF'){e.preventDefault();if(!e.repeat)fullscreen();return;}
   if(code==='Escape'||code==='KeyP'){
     e.preventDefault();if(e.repeat)return;
     if(state==='play')pause();else if(state==='result')toLobby();return;
   }
   if(code==='KeyH'){if(!e.repeat)help();return;}
   if(code==='Enter'&&(state==='lobby'||state==='result')){e.preventDefault();if(!e.repeat)start();return;}
   if(state==='lobby'){
     if(code==='ArrowLeft'||code==='ArrowRight'||code==='KeyA'||code==='KeyD'){
       e.preventDefault();const i=code.startsWith('Arrow')?1:0;choose(i,(opts.heroes[i]+(['ArrowRight','KeyD'].includes(code)?1:C.length-1))%C.length);
     }
     return;
   }
   if(state!=='play')return;
   if(code==='KeyB'&&match.mode==='train'&&!e.repeat){view.debug=!view.debug;return;}
   if(code==='KeyR'&&match.mode==='train'&&!e.repeat){$('#reset').click();return;}
   const binding=keymap[code];
   if(binding){e.preventDefault();if(!pressed.has(code)&&!e.repeat)tap[binding[0]]|=binding[1];pressed.add(code);}
 });
 document.addEventListener('keyup',e=>pressed.delete(e.code));
 window.addEventListener('blur',()=>{resetKeys();if(state==='play'&&!replaying&&match.mode!=='watch')pause();});
 window.addEventListener('resize',()=>{if(view)view.touch=app.classList.contains('touching')&&innerWidth>innerHeight;});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){resetKeys();audio.pause();if(state==='play'&&match.mode!=='watch'&&!replaying)pause();}
   else{last=performance.now();if(state==='play')audio.resume();}
 });
 const stick=$('#stick'),dot=$('#stick div');
 function moveStick(e) {
   if(e.pointerId!==stickId)return;
   const r=stick.getBoundingClientRect(),radius=r.width*.36;
   let x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius;
   const q=Math.max(1,Math.hypot(x,y));x/=q;y/=q;
   dot.style.transform='translate('+x*radius+'px,'+y*radius+'px)';
   stickMask=(Math.abs(x)>.31?(x<0?K.left:K.right):0)|(Math.abs(y)>.48?(y<0?K.up:K.down):0);
 }
 stick.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e);};
 stick.onpointermove=moveStick;
 stick.onlostpointercapture=()=>{dot.style.transform='none';stickId=null;stickMask=0;};
 document.querySelectorAll('[data-act]').forEach(btn=>{
   btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);btn.classList.add('down');
      const bit=K[btn.dataset.act];tap[0]|=bit|stickMask;touches.set(e.pointerId,bit);};
   btn.onlostpointercapture=e=>{btn.classList.remove('down');touches.delete(e.pointerId);};
 });
}
function snapshot(){
 const a=match;
 return {
  state,dialog:modal,mode:a?.mode||opts.mode,stage:a?.stage.name||STAGES[opts.stage].name,players:heroIDs().map(id=>C[id].name),seats:a?a.fighters.map(f=>f.human?f.controller:-1):seatList(),motion:a?.motion??opts.motion,rate:a?.loot?.rate??(opts.mode==='train'?opts.practiceRate:opts.rate),roster:visibleCast().length,rosterPlanned:B.privateReady?visibleCast().length:B.ROSTER.length,rosterInstalled:B.installed,trialCount:B.trialCount,trialPoses:C.filter(c=>c.trial).map(c=>[c.key,c.poseCount]),companionsInstalled:B.partnerCodes.length,partnerTrials:B.partnerTrials,keys:heroIDs().map(id=>C[id].key),cargo:a?.loot.describe(),
  coords:'1280x720 feet; +x right, +y down',frame:a?.frame,count:a?.count,remaining:a?.limit?Math.ceil((a.limit-a.time)/60):null,
  replay:replaying,recap:recapping,replayStart,speed,winner:a?.winner,stats:a?.stats,platforms:a?.pads,terrain:a?.stage.walls||[],stageHazard:a?.stageHazard||null,
  fighters:a?.fighters.map(f=>({p:f.i,hero:C[f.id].name,human:f.human,pose:B.poseKeys[view.drawn[f.i]],trialSource:C[f.id].poseSources?.[view.drawn[f.i]],x:+f.x.toFixed(1),y:+f.y.toFixed(1),floor:f.floor,mark:f.mark&&{x:f.mark.x,y:f.mark.y,left:f.mark.time},hand:f.hand?.id,uses:f.hand?.uses,hammer:f.hand?.hammer?{left:f.hand.remaining,age:f.hand.elapsed,fail:f.hand.fail,detached:f.hand.headless,hover:f.hand.float||0,arc:B.hammerArc(f)}:undefined,aura:Object.keys(f.buff||{}),starFrames:f.buff.veil||0,itemAction:f.itemMove?.id,parts:f.pieces,
    action:f.respawn?'out':f.stun?'hurt':f.hang?'ledge':f.charging?'charging':f.shield?'guard':f.roll?'evade':f.move?.def.id|| (f.floor<0?'air':f.crouch?'crouching':f.runPose===2?'braking':f.run?'running':'idle'),
    pct:f.pct,lives:f.lives,inv:f.inv,guard:Math.round(f.guard),energy:Math.floor(f.power),ko:f.ko,hits:f.hits,damage:+f.dealt.toFixed(1),jumps:f.jumps})),
  projectiles:a?.shots.map(s=>s.type)};
}
async function boot(){
 const names=[...STAGES.map(s=>s.key),...C.map((c,i)=>'hero'+i),...C.map((c,i)=>'motion'+i),...Object.keys(B.partnerKeys)];let done=0;
 await Promise.all(names.map(async name=>{
   const im=new Image();im.src=B.stagePoster?.[name]||root[name]||'assets/'+(B.assetKeys[name]||B.partnerKeys[name]||name)+'.webp';
   await im.decode();images[name]=im;$('#progress').style.width=100*(++done/names.length)+'%';
 }));
 B.partnerImages=images;view=new View(canvas,images);controls();applyAudio();toLobby();
 window.setCombinedTrialCast=(keys)=>{
 const order=keys.map(key=>C.findIndex(c=>c.key===key&&c.trial));
 if(order.length!==16||order.some(n=>n<0)||new Set(order).size!==16)throw Error('未装全十六位，不能用占位顶替');
 B.privateReady=true;opts.heroes=order;opts.mode='solo';opts.size=2;opts.players=[0];opts.auto=false;opts.stage=2;opts.rate=2;
 rebuildPicks();pickLobby();
};
 window.render_game_to_text=()=>JSON.stringify(snapshot());
 window.advanceTime=ms=>{
    const ticks=Math.max(0,Math.round(ms*60/1000));for(let i=0;i<ticks&&state==='play';i++)frame();
    if(match)view.draw(match);last=performance.now();acc=0;return snapshot();
 };
 if(qs.has('watch')){
    opts.mode='watch';opts.size=clamp(Number(qs.get('watch'))||2,2,4)|0;opts.stage=clamp(Number(qs.get('stage'))||0,0,STAGES.length-1)|0;
    opts.auto=true;pickLobby();if(qs.get('autoplay')==='1')start();
 }
 requestAnimationFrame(loop);
}
boot().catch(err=>{console.error(err);$('#loadMsg').textContent='没有载入完整游戏素材，请从项目目录打开 index.html。';});
})(globalThis.Rush);

