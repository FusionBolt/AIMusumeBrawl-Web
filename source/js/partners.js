
/* Local art is optional and non-executable. An empty pack enables the labelled mechanics lab. */
(function(B){
'use strict';
function planPartners(raw){
 const partners={},partnerKeys={},partnerCodes=[],seen=new Set();
 if(!raw||Array.isArray(raw)||typeof raw!=='object')return {partners,partnerKeys,partnerCodes};
 for(let code=0;code<55;code++){
  const id=('0'+(code+1)).slice(-2),row=raw[id];
  if(!Object.prototype.hasOwnProperty.call(raw,id)||!row||typeof row!=='object')continue;
  const {name,sha,poses}=row;
  if(typeof name!=='string'||name.trim()!==name||[...name].length<1||[...name].length>18||
     !/^[\p{L}\p{N} ·・（）()\-]+$/u.test(name)||typeof sha!=='string'||!/^[0-9a-f]{64}$/.test(sha)||
     seen.has(sha)||!['still','pair',undefined].includes(poses))continue;
  const entry={name,code,still:poses==='still',sha};
  for(const pose of ['ready','attack']){
    const key='echo'+id+pose;
    partnerKeys[key]='echo-'+id+'-'+sha.slice(0,12)+'-'+pose;
    entry[pose]=key;
  }
  partners[code]=entry;
  partnerCodes.push(code);seen.add(sha);
 }
 return {partners,partnerKeys,partnerCodes};
}
function partnerFrame(h){
 const p=h.family==='pulse'&&B.partners[h.code];
 if(!p)return;
 const active=h.flashes>0||h.trace?.some(t=>t.kind==='beam')||h.caught>0||h.charge>0||h.thrown||
   h.code===9&&h.phase>=85||h.code===7&&h.life<51||h.code===51&&h.rider;
 return p.still||!active?p.ready:p.attack;
}
Object.assign(B,planPartners(B.COMPANIONS),{planPartners,partnerFrame,partnerImages:{}});
})(globalThis.Rush);

