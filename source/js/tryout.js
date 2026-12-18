
/* Memory-only, opt-in single/multiple image playtest for the player's own transparent PNGs.
 * No network, filesystem writes, source records, game-package edits or persistent image storage.
 * A trial never becomes an approved multi-pose pack and cannot overwrite one.
 */
(function(B){
'use strict';
const $=s=>document.querySelector(s);
const preview=(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})
};
const fail=msg=>{throw Error(msg)};
async function localPNG(file,partner=false){
 if(!file||file.size>20*1024*1024||file.size<45)fail('请选择小于 20 MB 的透明 PNG。');
 const bytes=await file.arrayBuffer(),raw=new Uint8Array(bytes),n=new DataView(bytes);
 if(n.getUint32(0)!==0x89504e47||n.getUint32(4)!==0x0d0a1a0a||n.getUint32(12)!==0x49484452)fail('只能读取 PNG，不会访问外部链接。');
 const w=n.getUint32(16),h=n.getUint32(20);
 if(w<64||h<96||w>4096||h>4096||w*h>14000000)fail('画布过小或过大。请使用 64×96 至 4096×4096、总像素不超过 1400 万的 PNG。');
 for(let p=8;p+12<=raw.length;){
  const length=n.getUint32(p),tag=n.getUint32(p+4);p+=12+length;
  if(p>raw.length)fail('这份 PNG 不完整。');
  if(tag===0x6163544c||tag===0x6663544c||tag===0x66644154)fail('试装只读静态 PNG，不支持动画文件。');
  if(tag===0x49454e44){if(p!==raw.length)fail('PNG 尾部有多余数据。');break}
 }
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'})),img=new Image();
 img.src=url;try{await img.decode()}catch{fail('无法解码这张 PNG，请重新导出。')}finally{URL.revokeObjectURL(url)}
 if(img.naturalWidth!==w||img.naturalHeight!==h)fail('请将 PNG 的旋转方向应用到像素后重新导出。');
 const scale=Math.min(1,900/Math.max(w,h)),W=Math.ceil(w*scale),H=Math.ceil(h*scale),g=preview(W,H);g.drawImage(img,0,0,W,H);
 const data=g.getImageData(0,0,W,H).data;
 let l=W,t=H,r=-1,b=-1,clear=0,solid=0;
 for(let i=3;i<data.length;i+=4){
  if(data[i]<8)clear++;
  if(data[i]<36)continue;
  if(data[i]>160)solid++;
  const u=i>>>2,x=u%W,y=Math.floor(u/W);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
 }
 const sw=r-l+1,sh=b-t+1;
 if(clear<W*H*.025)fail('需要透明背景，不能整块背景一起进入场地。');
 if(solid<292||sh<48||sw<28)fail('可见人物太小，建议提供清晰的全身立绘。');
 if(sw/sh<(partner?.1:.19)||sw/sh>(partner?3:2.1))fail('请用一张完整的单人图，不要使用多视图排版或横向图集。');
 const sig=preview(32,40);sig.drawImage(g.canvas,l,t,sw,sh,0,0,32,40);
 const signature=sig.getImageData(0,0,32,40).data;
 return {w,h,canvas:g.canvas,l,t,sw,sh,signature};
}
function equivalent(a,b){
 let f=0,r=0;for(let i=0;i<a.length;i+=4){
   const j=(i&~127)+124-(i&127);
   for(let k=0;k<4;k++){f+=Math.abs(a[i+k]-b[i+k]);r+=Math.abs(a[i+k]-b[j+k])}
 }
 return Math.min(f,r)/(a.length*255)<.015;
}
const poseKeys=['ready','run1','run2','jump','guard','attack','kick','special','hurt','win'];
const poseLabels=['待机','跑步 1','跑步 2','跳跃','防御','普攻','踢击','技能','受伤','胜利'];
const sourceOf=(poses,k)=>poses[k]?k:k==='kick'&&poses.attack?'attack':k==='run2'&&poses.run1?'run1':'ready';
async function readPoses(list,valid){
 if(list.length>10||list.reduce((s,f)=>s+f.size,0)>80*1024*1024)fail('每次只选一位角色，最多 10 张、合计 80 MB。');
 const jobs=new Map(),poses={};
 for(const f of list){
   const name=list.length===1?'ready':f.name.toLowerCase().replace(/\.png$/,'');
   if(!poseKeys.includes(name)||!f.name.toLowerCase().endsWith('.png'))fail('多张图请按动作名命名，如 ready.png、attack.png。');
   if(jobs.has(name))fail('同一个动作只能提供一张图。');jobs.set(name,f);
 }
 if(!jobs.has('ready'))fail('多张动作图必须包含 ready.png 待机全身图。');
 for(const key of poseKeys){
   if(!jobs.has(key))continue;
   if(!valid())return;
   let pic;
   try{pic=await localPNG(jobs.get(key))}catch(e){fail((list.length>1?key+'.png：':'')+(e.message||'图片读取失败'))}
   if(Object.values(poses).some(p=>equivalent(p.signature,pic.signature)))fail(key+'.png 与另一动作相同或只是镜像，请只选不同的图。');
   pic.pivot=.5;poses[key]=pic;
 }
 return poses;
}
async function fit(poses,flip){
 const names=Object.keys(poses),single=names.length===1;
 const sheet=preview(294*Math.min(5,names.length),294*Math.ceil(names.length/5)),rects={};
 const draw=(g,pic,x,y,w,h)=>{
    const {canvas,l,t,sw,sh}=pic;
    g.save();g.translate(x+(flip?w:0),y);if(flip)g.scale(-1,1);
    g.imageSmoothingQuality='high';g.drawImage(canvas,l,t,sw,sh,0,0,w,h);g.restore();
 };
 const head=async p=>{
    const z=Math.min(1,640/Math.max(p.sw,p.sh)),W=Math.round(p.sw*z),H=Math.round(p.sh*z);
    const g=preview(W,H);draw(g,p,0,0,W,H);
    const img=new Image();img.src=g.canvas.toDataURL('image/png');await img.decode();return img;
 };
 for(const [i,key] of names.entries()){
    const p=poses[key],z=284/Math.max(p.sw,p.sh),w=Math.max(1,Math.round(p.sw*z)),h=Math.max(1,Math.round(p.sh*z));
    const x=i%5*294+Math.floor((294-w)/2),y=Math.floor(i/5)*294+Math.floor((294-h)/2);
    draw(sheet,p,x,y,w,h);rects[key]=[x,y,w,h,flip?1-p.pivot:p.pivot];
 }
 const H=single?[119,118,117,114,108,117,117,120,112,120]:[120,111,111,107,104,109,111,119,112,118];
 const atlas=poseKeys.map((key,i)=>[...rects[sourceOf(poses,key)],H[i]]);
 return {pose:sheet.canvas,portrait:await head(poses.ready),victory:poses.win?await head(poses.win):null,atlas};
}
function createTryout({images,open,choose,update,back}){
 const originals=B.CAST.length,slots=B.ROSTER.filter(c=>c.player<0),loaded=new Map();
 function clear(){
   for(const slot of loaded.keys()){
    delete images['motion'+slot.player];delete images['hero'+slot.player];delete images['victory'+slot.player];slot.player=-1;
   }
   loaded.clear();
   for(const group of [B.CAST,B.ATLAS,B.MOVES,B.neutral,B.down])group.length=originals;
   B.trialCount=0;update();
 }
 async function apply(slot,input,flip,visible){
  if(!slots.includes(slot))fail('正式角色不会被试装覆盖。');
  const signatures=Object.values(input).map(p=>p.signature),poseCount=signatures.length;
  for(const [prior,profile] of loaded)if(prior!==slot&&signatures.some(a=>profile.signatures.some(b=>equivalent(a,b))))fail('有一幅图已试装在其他人或另一种比例上，请使用独立立绘。');
  const {pose,portrait,victory,atlas}=await fit(input,flip);
  const art=window.RUSH_HD_READY_V1?.[slot.key],hdPortrait=art?new Image():null;
  if(hdPortrait){hdPortrait.src=art[0];await hdPortrait.decode();}
  if(!visible())return;
  const id=slot.player<0?B.CAST.length:slot.player;
  const label=poseCount===1?'单图':poseCount+' 姿势';
  const info={...slot,trial:true,poseCount,poseSources:poseKeys.map(k=>sourceOf(input,k)),ai:label+(slot.variant==='q'?' · Q 版':' · 原比例'),tag:label+'试玩',trait:label+'动作预演。'+slot.trait};
  B.CAST[id]=info;B.ATLAS[id]=atlas;B.MOVES[id]=B.buildKit(info);
  B.neutral[id]=B.trialNeutral(info);B.down[id]=B.trialDown(info);
  images['motion'+id]=pose;images['hero'+id]=hdPortrait||portrait;
  if(victory)images['victory'+id]=victory;else delete images['victory'+id];
  slot.player=id;loaded.set(slot,{signatures});B.trialCount=loaded.size;update();
  return id;
 }
 function show(seat){
   const available=slots.filter(s=>s.player<0);
   if(!slots.length)return;
   let slot=available[0]||slots[0],current,flip=false,epoch=0,shown='ready',applying=false;
   open('试装自己的立绘', '<div class="tryout"><div><button id="localPNG" type="button"><canvas width="390" height="404" hidden></canvas><span>＋ 选择或拖入透明 PNG</span><small>一位角色 · 支持多选动作图</small></button>'+
    '<input id="localFile" type="file" accept="image/png,.png" multiple hidden><div id="poseKeys" class="choices" hidden></div><label id="pivotLine" hidden>脚底中心 <input type="range" min="12" max="88" value="50" id="trialPivot"><output id="pivotRead">50%</output></label><div class="choices"><button id="mirrorTrial" disabled>左右翻转</button><button id="clearTrials" '+(!loaded.size?'disabled':'')+'>清空试装</button></div></div>'+
    '<div><div class="choices" id="trialStyles"><button data-style="normal">原版比例</button><button data-style="q">Q 版</button></div><div id="trialSlots"></div>'+
    '<p class="trayMsg" id="trialStatus" aria-live="polite"></p><p>单图即可试玩。多选时请带 ready.png，其他姿势按动作名命名。只用你提供、可在此游戏使用的独立图片，朝右。试装只在本页有效。</p><details id="poseGuide"><summary>动作图命名与对齐</summary><p>ready 待机，jump 跳，attack 普攻，special 技能，hurt 受伤，run1 / run2 跑步，guard 防御，kick 踢击，win 获胜。每张为透明 PNG，原版和 Q 版分开选。缺图回退已有姿势。点姿势名并调节虚线，对准双脚之间；身体向前探时不要把武器或尾巴算进中心。</p></details></div></div>'+
    '<div class="actions"><button id="backCatalog">返回阵容</button><button id="confirmTrial" class="primary" disabled>试装并选中</button></div>',true,'tryout');
   const file=$('#localFile'),drop=$('#localPNG'),go=$('#confirmTrial'),cv=drop.querySelector('canvas'),status=$('#trialStatus'),mirror=$('#mirrorTrial'),grid=$('#trialSlots');
   const tabs=$('#poseKeys'),slider=$('#trialPivot'),pivotLine=$('#pivotLine');
   const visible=()=>go===document.querySelector('#confirmTrial')&&!$('#overlay').hidden;
   const error=e=>{status.classList.add('problem');status.textContent=e.message||'未能装入文件。'};
   function updatePreview(){
     const pic=current?.[shown];
     if(!pic)return;
     const g=cv.getContext('2d'),{sw,sh,canvas,l,t}=pic,r=Math.min(364/sw,380/sh);
     g.clearRect(0,0,cv.width,cv.height);g.save();g.translate(195,201);if(flip)g.scale(-1,1);
     g.drawImage(canvas,l,t,sw,sh,-sw*r/2,-sh*r/2,sw*r,sh*r);g.restore();
     const pivot=flip?1-pic.pivot:pic.pivot,x=195+sw*r*(pivot-.5);
     slider.value=String(Math.round(100*pivot));$('#pivotRead').textContent=slider.value+'%';
     g.save();g.lineWidth=2;g.setLineDash([8,6]);g.strokeStyle='#fff7a4';g.shadowColor='#162549';g.shadowBlur=3;
     g.beginPath();g.moveTo(x,4);g.lineTo(x,400);g.stroke();g.restore();
   }
   slider.oninput=()=>{if(current?.[shown]){current[shown].pivot=flip?1-slider.value/100:slider.value/100;updatePreview()}};
   function render(){
     grid.innerHTML=B.ROSTER.filter(z=>z.variant===slot.variant).map(z=>'<button data-trial="'+z.key+'" '+(!slots.includes(z)?'disabled':z===slot?'aria-pressed="true"':'aria-pressed="false"')+'><em>'+String(z.index).padStart(2,'0')+'</em> '+z.ai+(z.player>=0?' ✓':'')+'</button>').join('');
     grid.querySelectorAll('button').forEach(b=>b.onclick=()=>{slot=slots.find(s=>s.key===b.dataset.trial);render()});
     document.querySelectorAll('[data-style]').forEach(b=>{
       b.classList.toggle('active',slot.variant===b.dataset.style);
       b.disabled=!slots.some(z=>z.variant===b.dataset.style);
       b.onclick=()=>{slot=slots.find(z=>z.variant===b.dataset.style&&z.id===slot.id)||slots.find(z=>z.variant===b.dataset.style);render()}
     });
     mirror.disabled=go.disabled=!current||applying;
     status.classList.remove('problem');
     const pic=current?.[shown],count=current?Object.keys(current).length:0;
     status.textContent='席位 0'+(seat+1)+' · '+slot.name+(pic?'　'+(count>1?count+' 个姿势 · ':'')+pic.w+' × '+pic.h:'　请选择图片')+(slot.player>=0?'（替换当前试装）':'');
     cv.hidden=pivotLine.hidden=!pic;tabs.hidden=count<2;
     tabs.innerHTML=Object.keys(current||{}).map(k=>'<button type="button" data-pose="'+k+'" class="'+(k===shown?'active':'')+'">'+poseLabels[poseKeys.indexOf(k)]+'</button>').join('');
     tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{shown=b.dataset.pose;render()});
     if(pic){
       updatePreview();
       drop.querySelector('span').textContent=count>1?poseLabels[poseKeys.indexOf(shown)]+' · 更换整组':'更换图片';
       drop.querySelector('small').textContent=flip?'全组已左右翻转':'保持图片方向'
     }else{drop.querySelector('span').textContent='＋ 选择或拖入透明 PNG';drop.querySelector('small').textContent='一位角色 · 支持多选动作图'}
   }
   async function read(files){
     if(!files?.length)return;
     const list=Array.from(files),token=++epoch;current=null;shown='ready';applying=false;render();status.textContent='正在检查 '+list.length+' 张图片…';
     try{const valid=()=>token===epoch&&visible(),info=await readPoses(list,valid);if(!valid()||!info)return;current=info;flip=false;render()}
     catch(e){if(visible()&&token===epoch){render();error(e)}}finally{file.value=''}
   }
   render();
   drop.onclick=()=>file.click();file.onchange=()=>read(file.files);
   drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
   drop.ondragleave=()=>drop.classList.remove('over');
   drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');read(e.dataTransfer?.files)};
   mirror.onclick=()=>{flip=!flip;render()};
   $('#backCatalog').onclick=()=>back(seat);
   $('#clearTrials').onclick=()=>{clear();back(seat)};
   go.onclick=async()=>{
     if(!current||go.disabled)return;go.disabled=true;applying=true;
     const token=++epoch,chosen=slot;
     try{
       const id=await apply(slot,current,flip,()=>visible()&&epoch===token&&chosen===slot);
       if(id===undefined||!visible())return;
       choose(seat,id);back(seat)
     }catch(e){if(visible()&&token===epoch)error(e)}finally{if(visible()&&token===epoch){applying=false;go.disabled=!current;mirror.disabled=!current}}
   }
 }
 return {show};
}
// Owner-provided companion art never enters the permanent game pack. The original
// registry and names are kept separate from the page's transient preview slots.
function createCompanionTray({images,open,back,change}){
 const trials=new Map(),padded=i=>String(i+1).padStart(2,'0'),master=i=>B.BALL_POOLS.omega.includes(i);
 const current=i=>trials.get(i);
 const removable=i=>!!current(i);
 const types={legendary:'传说',mythical:'幻',exception:'特殊',ordinary:'标准'};
 const crop=(pic,flip)=>{
  const {sw:w,sh:h}=pic,scale=Math.min(1,278/Math.max(w,h)),out=preview(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
  if(flip){out.translate(out.canvas.width,0);out.scale(-1,1)}
  out.imageSmoothingQuality='high';out.drawImage(pic.canvas,pic.l,pic.t,w,h,0,0,out.canvas.width,out.canvas.height);
  return {canvas:out.canvas,signature:pic.signature}
 };
 const forget=i=>{
  const el=current(i);if(!el)return;
  delete images[el.ready];delete images[el.attack];delete B.partners[i];trials.delete(i);B.partnerTrials=trials.size;change()
 };
 function show(initial=-1){
   const slots=B.ECHOES.filter(d=>!B.partnerCodes.includes(d.code));if(!slots.length)return;
   let code=slots.some(d=>d.code===initial)?initial:(slots.find(d=>!current(d.code))||slots[0]).code;
   let form=[null,null],mirror=false,busy=[false,false],generation=0,seq=[0,0];
   const input=(j,label)=>'<div><button data-buddy-pose="'+j+'" class="buddyPose"><span>'+label+'</span><canvas width="386" height="263" hidden></canvas><small>＋ 点选或拖入 PNG</small></button><input id="buddyFile'+j+'" type="file" accept=".png,image/png" hidden></div>';
   open('伙伴试装  /  本页有效',
      '<div class="buddyForm"><div><label>关联效果<select id="buddyEffect"></select></label><p id="buddyEffectNote"></p></div><div><label>伙伴名字<input id="buddyName" autocomplete="off" spellcheck="false" placeholder="留空使用效果名" maxlength="36"></label><p id="buddyPool"></p></div></div>'+
      '<div class="buddyForm">'+input(0,'01　待机 · 必需')+input(1,'02　出招 · 可选')+'</div>'+
      '<div class="choices buddyActions"><button id="buddyMirror">左右翻转</button><button id="buddyOne">仅用待机图</button><button id="buddyRemove">清除此项</button><button id="buddyClear">清空试装</button></div>'+
      '<p class="trayMsg" id="buddyStatus" aria-live="polite"></p><p>只选自己有权用于游戏的透明 PNG，面向右。仅在本页生效，刷新清空。每种球有图时只抽本池有图的效果，无图时显示试验符号。练习可指定。</p>'+
      '<div class="actions"><button id="buddyBack">返回设置</button><button class="primary" id="buddySave">应用到本页</button></div>',true,'buddy');
   const sel=$('#buddyEffect'),name=$('#buddyName'),status=$('#buddyStatus'),ok=$('#buddySave'),buttons=[...document.querySelectorAll('[data-buddy-pose]')];
   const visible=()=>ok===document.querySelector('#buddySave')&&!$('#overlay').hidden;
   const say=(s,err=false)=>{status.textContent=s;status.classList.toggle('problem',err)};
   const options=()=>{
    sel.replaceChildren();
    for(const d of slots){
     const opt=document.createElement('option');opt.value=d.code;opt.textContent=padded(d.code)+'　'+d.name+' · '+types[d.tier]+(current(d.code)?'　✓':'');sel.append(opt)
    }
    sel.value=code;
   };
   function redraw(){
    const can=!!form[0]&&!busy.some(Boolean);
    ok.disabled=!can;$('#buddyMirror').disabled=!form.some(Boolean);$('#buddyOne').disabled=!form[1];
    $('#buddyRemove').disabled=!removable(code);$('#buddyClear').disabled=trials.size===0;
    $('#buddyPool').textContent='试装 '+trials.size+' 份 · '+(master(code)?'两种球适用':'仅精灵球');
    $('#buddyEffectNote').textContent=B.ECHOES[code].note;
    buttons.forEach((el,j)=>{
      const cv=el.querySelector('canvas'),pic=form[j],text=el.querySelector('small');cv.hidden=!pic;
      text.textContent=busy[j]?'正在读取…':pic?'更换图片':'＋ 点选或拖入 PNG';
      const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);
      if(pic){const im=pic.canvas,z=Math.min((cv.width-12)/im.width,(cv.height-12)/im.height);g.save();
       g.translate(cv.width/2,cv.height/2);if(mirror)g.scale(-1,1);g.drawImage(im,-im.width*z/2,-im.height*z/2,im.width*z,im.height*z);g.restore()}
    });
   }
   function pick(){
    generation++;code=+sel.value;const d=current(code);mirror=false;busy=[false,false];form=d?[d.frames[0],d.frames[1]||null]:[null,null];
    name.value=d?.name||'';say(d?(d.still?'这项已试装单图。':'这项已试装待机和出招图。'):'添加一张待机图即可，也可再添加一张出招图。');redraw()
   }
   async function receive(file,j){
    if(!file)return;
    const session=generation,token=++seq[j];busy[j]=true;redraw();
    try{
     const image=await localPNG(file,true);if(!visible()||session!==generation||seq[j]!==token)return;
     form[j]=crop(image,false);say(form[0]?form[1]?'两张图已就绪，点击应用。':'单图可试玩，点击应用。':'出招图就绪。还需要待机图。')
    }catch(e){if(visible()&&session===generation&&token===seq[j])say(e.message,true)}
    finally{if(visible()&&session===generation&&token===seq[j]){busy[j]=false;redraw()}}
   }
   buttons.forEach((b,j)=>{
     const f=$('#buddyFile'+j);b.onclick=()=>f.click();f.onchange=()=>{receive(f.files[0],j);f.value=''};
     b.ondragover=e=>{e.preventDefault();b.classList.add('over')};b.ondragleave=()=>b.classList.remove('over');
     b.ondrop=e=>{e.preventDefault();b.classList.remove('over');receive(e.dataTransfer?.files?.[0],j)}
   });
   sel.onchange=pick;options();pick();
   $('#buddyMirror').onclick=()=>{mirror=!mirror;redraw()};
   $('#buddyOne').onclick=()=>{seq[1]++;busy[1]=false;form[1]=null;say('本次应用后仅使用待机图。');redraw()};
   $('#buddyRemove').onclick=()=>{forget(code);options();pick();say('已移除这项试装。')};
   $('#buddyClear').onclick=()=>{for(const x of [...trials.keys()])forget(x);options();pick();say('本页的伙伴试装已清空，正式素材未改。')};
   $('#buddyBack').onclick=back;
   ok.onclick=()=>{
     if(ok.disabled||!form[0]||busy.some(Boolean)||B.partnerCodes.includes(code))return;
     const label=name.value.trim()||B.ECHOES[code].name;
     if([...label].length>18||! /^[\p{L}\p{N} ·・（）()\-]+$/u.test(label)){say('名字最多 18 字，只用文字、数字、空格、间隔号、括号或短横线。',true);return}
     if(form[1]&&equivalent(form[0].signature,form[1].signature)){say('两张图过于相似。静态伙伴请点“仅用待机图”。',true);return}
     for(const [k,d] of trials)if(k!==code&&d.frames.some(previous=>form.some(pic=>pic&&equivalent(pic.signature,previous.signature)))){
       say('这张图已在另一个效果中试装，请为伙伴选择独立的立绘。',true);return
     }
     const frames=form.filter(Boolean).map(p=>!mirror?p:crop({...p,l:0,t:0,sw:p.canvas.width,sh:p.canvas.height},true));
     const record={name:label,code,trial:true,still:frames.length===1,ready:'localPartner'+code+'Ready',attack:'localPartner'+code+'Attack'};
     trials.set(code,{...record,frames});B.partners[code]=record;images[record.ready]=frames[0].canvas;images[record.attack]=(frames[1]||frames[0]).canvas;
     B.partnerTrials=trials.size;change();options();pick();say('已应用 '+label+' · '+padded(code)+' '+B.ECHOES[code].name+'。可继续添加，或返回设置。')
   };
 }
 return{show}
}
Object.assign(B,{poseKeys,trialCount:0,createTryout,partnerTrials:0,createCompanionTray});
})(globalThis.Rush);

