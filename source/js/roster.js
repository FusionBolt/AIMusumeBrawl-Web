
/* Two independent playable profiles per identity. The source gallery is never a game dependency. */
(function(B){
'use strict';
const names=[
 ['deepseek','DeepSeek', 'DeepSeek',0,'#63d5fa','#2650ce','#f2ffff',1,1,1,1],
 ['claude','Claude', 'Claude',1,'#ffa46d','#d85332','#fff2cb',1,1,1,1],
 ['grok','Grok', 'Grok',2,'#c0d5ff','#424e81','#fff9ea',1.05,.974,.976,1.05],
 ['kimi','Kimi', 'Kimi',3,'#83d7ff','#3636c6','#e8ffc9',.98,1.03,1.02,.97],
 ['gpt','ChatGPT', 'ChatGPT',2,'#fff0ae','#9071b2','#ffffff',.977,1.05,1.035,1.02],
 ['gemini','Gemini', 'Gemini',3,'#d39cff','#7a3bc3','#fce5ff',1,1,1,1],
 ['qwen','千问', 'Qwen',0,'#bbadff','#5c35c9','#f3deff',.946,1.06,1.034,1.08],
 ['glm','智谱', 'GLM',1,'#59deeb','#235bba','#edffee',1.092,.976,.928,1.03]
];
// Functional identity is separate from the source artwork and available in single-image trials.
// Each extra profile shares movement ancestry, not its neutral or shot geometry.
const custom={
 grok:{tag:'穿阵狙手',neutral:'rail',moves:['斜栅电轨','疾讯突刺','电位攀升','逆流储能','极夜闪击'],trait:'直线电轨能穿过多名对手。精防或下技能反制后，为下一发电轨、突刺或回场充能。'},
 kimi:{tag:'月标旅人',neutral:'crescent',down:'bookmark',moves:['弦月刃','流光踏','双折飞跃','月标折返','银月倒影'],trait:'地面下技能留下 4 秒月标，再按下技能原路折返；月标跟随浮台。月刃先平飞再向上弯折。'},
 qwen:{tag:'纸阵游侠',neutral:'fan',moves:['三折纸扇','折纸回梭','纸鸢腾空','悬停纸雷','万纸过隙'],trait:'三片纸刃呈扇形散开，适合近距截跳。回梭能往返两击，下技能布设一颗浮雷。'},
 glm:{tag:'断层守卫',neutral:'rift',moves:['断层波','铁肩推进','岩脊升击','坚壁 / 坠击','地脉迸发'],trait:'地面冲击沿当前平台前进，遇到边缘消散。空中会先下坠，再沿落点展开。地面下技能近身防反。'}
};
const slots=['normal','q'].flatMap(variant=>names.map(([id,name,ai,kit,color,ink,light,speed,mass,power,reach],i)=>{
 const q=variant==='q',c=B.CAST[kit],key=variant+'-'+id;
 return {key,id,variant,index:i+1,ai,name:name+(q?'·Q':''),alias:ai.toUpperCase(),color,ink,light,kit,tag:c.tag,trait:c.trait,moves:c.moves.slice(),size:q?.86:1.046,...custom[id],
  speed:c.speed*speed*(q?1.06:1),accel:c.accel*speed*(q?1.09:1),mass:c.mass*mass*(q?.98:1),jump:c.jump*(q?1.045:1),
  power:c.power*power*(q?.989:1),reach:c.reach*reach*(q?1.095:1)};
}));
const neutral=B.neutral.slice(),down=B.down.slice();
const demo=B.CAST.slice(),demoAtlas=B.ATLAS?.slice()||[];
const labels={normal:'原版比例',q:'Q 版',demo:'原创试玩'};
const artOK=(key,a)=>a&&a.key===key&&typeof a.sha==='string'&&/^[0-9a-f]{64}$/.test(a.sha)&&
 Array.isArray(a.atlas)&&a.atlas.length===10&&a.atlas.every(v=>Array.isArray(v)&&v.length===6&&v.every(Number.isFinite)&&v[0]>=0&&v[1]>=0&&v[2]>0&&v[3]>0&&v[0]+v[2]<=1470&&v[1]+v[3]<=588&&v[4]>.1&&v[4]<.9&&v[5]>=65&&v[5]<=156);
function planRoster(art){
 const seen=new Set(),matched=slots.filter(slot=>{
  const a=art[slot.key];
  if(!artOK(slot.key,a)||seen.has(a.sha))return false;
  seen.add(a.sha);return true;
 });
 // Retain the four explicit demo fighters until a whole four-way match can be formed.
 const cast=matched.length>=4?matched:[...matched,...demo];
 const assets={},frames=[],state=slots.map(slot=>({...slot,player:cast.indexOf(slot)}));
 cast.forEach((c,i)=>{
   const local=c.variant!=='demo',a=art[c.key];
   frames.push(local?a.atlas:demoAtlas[c.kit]);
   for(const type of ['hero','motion'])assets[type+i]=local?c.key+'-'+a.sha.slice(0,12)+'-'+type:type+c.kit;
 });
 return {cast,frames,assets,state,installed:matched.length};
}
const {cast,frames,assets,state,installed}=planRoster(B.APPROVED||{});
B.CAST=cast;B.ATLAS=frames;B.MOVES=cast.map(c=>B.buildKit(c));
const trialNeutral=c=>c.neutral||neutral[c.kit],trialDown=c=>c.down||down[c.kit];
B.neutral=cast.map(trialNeutral);B.down=cast.map(trialDown);
Object.assign(B,{trialNeutral,trialDown,ROSTER:state,installed,variantLabels:labels,assetKeys:assets,planRoster});
})(globalThis.Rush);

