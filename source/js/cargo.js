
/* Original miniature loadout icons and in-world item cues. */
(function(B){
'use strict';
const {CAST,ITEMS:I,ITEMGROUPS:colors,clamp}=B,TAU=Math.PI*2,ink='#17224c',white='#fffceb',gold='#ffe267',coral='#ff5f7d',blue='#51dff8',mint='#6ef9c3',pink='#ff89d9';
const keys=Object.keys(I),font=' "Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
const caption=(c,str,x,y,sz=14,col=white)=>{c.font='900 '+sz+'px'+font;c.textAlign='center';c.textBaseline='middle';c.strokeStyle=ink;c.lineWidth=3.8;c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)};
function shape(c,fill,line=ink,w=2.8){if(fill){c.fillStyle=fill;c.fill()}if(line&&w){c.strokeStyle=line;c.lineWidth=w;c.stroke()}}
function p(c,pts,fill,line=ink,w=2.8){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(fill)c.closePath();shape(c,fill,line,w)}
function b(c,x,y,w,h,r,fill,line=ink,sw=2.8){c.beginPath();c.roundRect(x,y,w,h,r);shape(c,fill,line,sw)}
function o(c,x,y,r,fill,line=ink,sw=2.8,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);shape(c,fill,line,sw)}
function star(c,x,y,r,fill,line=ink,n=4){const a=[];for(let i=0;i<n*2;i++){const t=i*Math.PI/n-Math.PI*.5,u=r*(i%2?.47:1);a.push(x+Math.cos(t)*u,y+Math.sin(t)*u)}p(c,a,fill,line,2)}
function hammerArt(c,auric,headless=false,loose=false,time=0){
 // The same 60/62 unit shaft is used by the hit solver. The portable head is its own object.
 const len=auric?62:60,stroke=auric?'#653c25':'#172047',edge=auric?'#9c5709':'#242c4c';
 const frame=auric?'#ffe26c':'#a6b7ce',shadow=auric?'#bd740e':'#4e6080';
 c.save();c.lineJoin='round';c.lineCap='round';
 if(!loose){
   b(c,-7,-len,14,len+15,4,auric?'#e69210':'#984d2d',stroke,4);
   p(c,[-3,-len+4,-3,8],null,auric?'#ffe879':'#f6b062',4);
   for(let k=0;k<3;k++)p(c,[-5,-9+k*8,5,-14+k*8],null,auric?'#fff8bb':'#602720',2.6);
   b(c,-10,7,20,10,3,shadow,stroke,3.2);
   b(c,-10,-len+18,20,9,3,frame,stroke,3.2);
   c.translate(0,-len)
 }
 if(!headless){
   const grad=c.createLinearGradient(0,-21,0,21);
   (auric?['#fffed2','#ffec70','#f9af19','#b06305']:['#697c95','#445574','#26314c','#121a35']).forEach((col,i)=>grad.addColorStop([0,.27,.71,1][i],col));
   b(c,-34,-20,68,40,7,grad,stroke,4);
   for(const s of [-1,1]){
     c.save();c.scale(s,1);
     b(c,23,-23,14,46,4,frame,stroke,4);b(c,24,-2,12,22,3,shadow,null,0);
     p(c,[27,-15,27,-9],null,white,3.3);
     o(c,16,-9,2.4,frame,null,0);o(c,16,10,2.4,frame,null,0);c.restore()
   }
   p(c,[-17,-14,17,-14],null,auric?'#fffef0':'#91a2be',2.8);
   if(auric){
     star(c,0,0,13,'#fffdd8',edge,4);star(c,0,-1,6,'#ffae17',null,4);
     star(c,24,-21,6+2*Math.sin(time*.22),white,null,4);
   }else{
     b(c,-9,-10,18,20,5,'#ffaf56',edge,2.6);p(c,[-4,-1,0,3,4,-1],null,'#793c34',2.8);
   }
 }
 c.restore()
}
function paintHammer(c,f,time,reduce){
 const a=B.hammerArc(f),h=f.hand;
 c.save();c.translate(a.X,a.Y);c.scale(f.face*a.scale,a.scale);
 if(!h.fail&&!reduce&&a.phase>.2&&a.phase<.76&&!f.dizzy&&!f.stun){
   const opacity=clamp((.76-a.phase)*5,0,1);
   c.save();c.globalAlpha*=opacity;
   for(const [r,w,col] of [[60,27,a.gold?'#fff6877d':'#ffcb8180'],[81,6,a.gold?'#ffed78':'#ffe8da'],[47,3,white]]){
     c.beginPath();c.arc(0,0,r,-1.95,a.angle-Math.PI*.5,false);c.strokeStyle=col;c.lineWidth=w;c.stroke()
   }
   c.restore()
 }
 c.rotate(a.angle);hammerArt(c,a.gold,h.headless,false,reduce?0:time);
 b(c,-9,-7,19,14,6,CAST[f.id].ink,ink,2);b(c,-8,-6,16,6,3,CAST[f.id].color,null,0);c.restore();
 if(a.gold&&h.float&&!reduce)for(let s=-1;s<=1;s+=2)star(c,f.x+21*s,f.y+8+(time+s*13)%19,4+Math.cos(time*.23),gold,null)
}
function badge(c,id,x,y,scale=1,time=0,angle=0){
 const d=I[id];if(!d)return;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
 const color=d.color,other=id==='ion'||id==='omega'?gold:id==='phase'&&time%106<43?gold:[blue,gold,pink,mint,coral,'#ae94ff'][keys.indexOf(id)%6];
 const O=(...v)=>o(c,...v),P=(...v)=>p(c,...v),A=(...v)=>b(c,...v),S=(...v)=>star(c,...v);
 const line=(pts,col=white,w=2.7)=>P(pts,null,col,w);
 const plus=(x,y,r,col)=>{line([x-r,y,x+r,y],col,4);line([x,y-r,x,y+r],col,4)};
 switch(d.icon){
  case 'superstar':{
   c.rotate(.14*Math.sin(time*.067));const g=c.createLinearGradient(0,-21,0,20);g.addColorStop(0,'#fffcb2');g.addColorStop(.47,'#ffea36');g.addColorStop(1,'#ffa620');
   S(0,1,26,'#ffaf00',ink,5);S(0,0,22,g,'#fff4a6',5);S(0,-1,9,'#fffcef','#ec941b',4);
   O(-13,-8,2.3,white,null);O(14,-10,1.9,white,null);
   break;
  }
  case 'prize':{
   O(0,4,17,'#48ccfc',ink,3.1,18);P([-14,-8,-23,-16,-19,1,-12,5],gold);P([14,-8,23,-16,19,1,12,5],gold);
   A(-9,11,18,7,3,gold,ink,2);A(-17,16,34,7,3,'#ffbd54');P([-15,-17,15,-17,11,0,0,12,-11,0],gold);S(0,-5,9,white,ink,5);break;
  }
  case 'summon':{
   // A custom dual-shell relay with a diagonal chevron clasp and three fins.
   const rare=id==='omega',shell=rare?'#8c55ee':'#ff3d53';
   c.rotate(-.24);O(0,0,20,white,ink,3);
   c.beginPath();c.arc(0,0,20,Math.PI,TAU);c.lineTo(7,4);c.lineTo(0,1);c.lineTo(-9,4);c.lineTo(-20,0);shape(c,shell,ink,2.8);
   P([-9,0,0,-8,9,0,0,9],ink,ink,1);P([-6,0,0,-5,6,0,0,6],rare?gold:mint,white,1.8);line([-12,-9,-8,-13,-4,-14],white,3);
   line([-6,13,0,15,7,13],rare?'#cc99ff':'#77bed3',2.2);
   if(rare){P([-13,-12,-17,-24,-5,-19,0,-27,5,-19,17,-24,13,-12],gold,ink,2);S(0,-18,4,white,null)}
   break;
  }
  case 'prism':{
   const g=c.createLinearGradient(-21,-23,20,21);['#60f9ff','#d86bfe','#ff6699','#ffd362','#aaffdc'].forEach((col,i)=>g.addColorStop(i/4,col));
   c.save();c.rotate(time*.031);for(let a=0;a<3;a++){c.rotate(TAU/3);P([-11,-18,2,-27,15,-18,4,-15],a===0?pink:a===1?blue:gold,ink,2)}c.restore();
   P([-19,0,-9,-18,9,-18,19,0,0,22],g,ink,3);
   P([-13,-1,0,-14,13,-1,0,14],ink,white,1.8);
   if(id==='mimic'){line([-4,-6,5,5],coral,3);line([5,-6,-4,5],coral,3)}else S(0,0,8,white,null);break}
  case 'box':case 'cart':case 'drum':
   if(d.icon==='drum'){A(-15,-19,30,37,7,'#cb7a3f');A(-18,-16,36,7,3,other);A(-18,6,36,7,3,other);line([0,-6,0,3],gold,3)}
   else {A(-19,-16,38,31,4,'#d8874d');A(-17,-14,34,13,2,gold,ink,2.1);line([-16,10,-9,4],white);line([15,10,8,4],white);A(-6,-16,12,31,2,other,ink,2);A(-7,-6,14,11,3,white);S(0,-1,4,ink,null);if(d.icon==='cart'){O(-12,15,5,ink,white,2);O(12,15,5,ink,white,2)}}break;
  case 'hammer':case 'hammerhead':{
   const loose=id==='hammerhead';
   c.save();c.rotate(loose?-.18:.63);c.scale(loose?.57:.47,loose?.57:.47);if(!loose)c.translate(0,28);
   hammerArt(c,id==='ion',false,loose,time);c.restore();break;
  }
  case 'blade':case 'club':case 'wand':case 'hook':
   c.rotate(.63);A(-3,-11,6,36,2,'#935c59');A(-6,17,12,6,1.8,other,ink,2.3);
   if(d.icon==='blade'){P([-6,7,-6,-15,1,-24,6,-15,6,7],other);line([0,-16,0,3],white,2);A(-12,5,24,5,2,gold)}
   if(d.icon==='club'){A(-7,-25,14,33,6,'#ffc675');line([-3,-19,-3,-1],white,2.7)}
   if(d.icon==='wand')S(0,-11,15,gold,ink,5);
   if(d.icon==='hook'){P([-17,-15,-8,-20,10,-15,21,-1,12,-5,-10,-8],other);line([-13,-15,5,-13],white,2)}
   break;
  case 'scope':case 'gun':case 'drill':
   c.rotate(-.37);A(-14,-1,9,19,3,'#655d8e');A(-18,-10,32,16,5,other);A(8,-12,8,20,2,color);
   if(d.icon==='scope'){A(-8,-17,18,7,2,white);A(-2,-3,19,5,2,gold,ink,1.5)}
   if(d.icon==='drill'){P([7,-11,26,-1,7,8],white);line([11,-7,12,3],ink,2)}
   O(-8,-2,5,color,ink,2);line([-9,-3,-7,-3]);break;
  case 'wing':case 'jet':case 'arrow':
   c.rotate(.62);P([-4,1,-20,-7,-13,14,-3,11],other);P([4,1,20,-7,13,14,3,11],other);
   P([-7,7,-6,-11,0,-21,6,-11,7,7],white);O(0,-4,4.5,blue,ink,2);P([-4,10,4,10,0,21],gold);break;
  case 'glove':
   A(-19,-5,22,18,6,'#803346');A(-11,-16,30,29,10,'#f5716a');A(-8,-2,14,12,5,coral);
   line([0,-11,7,-11,10,-9],white,3);A(-20,-11,9,25,4,white);break;
  case 'bomb':case 'mine':case 'pin':
   line([1,-10,5,-21,13,-20],ink,5);S(14,-19,7,gold);O(-1,3,16,'#484692');
   A(-11,-3,21,10,4,other,ink,1.6);line([-7,1,-2,1],white,3);O(-6,-8,2.5,white,null);if(d.icon==='mine')A(-19,8,37,9,4,coral);
   if(d.icon==='pin')line([-4,8,-4,21],gold,3);break;
  case 'can':case 'drum2':case 'med':case 'plus':
   A(-14,-17,28,35,6,other);A(-14,-19,28,7,3,white);A(-10,-7,20,18,6,white,null);plus(0,2,6,coral);break;
  case 'berry':case 'heart':case 'leaf':
   if(d.icon==='heart'){P([0,18,-18,-1,-17,-12,-8,-16,0,-10,8,-16,17,-12,18,-1],coral);plus(0,0,6,white)}
   else if(d.icon==='berry'){O(-6,2,12,coral);O(8,6,11,'#fc89b5');P([0,-8,0,-18,16,-19,9,-10],mint);O(-9,-1,3,white,null)}
   else{P([-13,14,-18,-2,-9,-15,17,-19,14,5,3,14],mint);line([-17,20,8,-10],ink,3);line([1,-5,0,-13],white,2)}
   break;
  case 'shield':case 'armor':case 'mirror':
   P([0,-20,-17,-13,-13,8,0,20,13,8,17,-13],other);P([0,-14,-11,-9,-8,4,0,13,8,4,11,-9],color,ink,2);S(0,-3,8,white,null);break;
  case 'ice':case 'drop':case 'egg':
   if(d.icon==='egg'){O(0,0,15,id==='omega'?gold:white,ink,3,19);P([-14,3,-6,-3,0,4,7,-3,14,3,7,15,-6,15],other,ink,2);S(-3,-9,6,color,ink,4)}
   else {P([0,-22,-16,2,-12,13,0,19,12,13,16,2],blue);S(0,4,10,white,null);line([-7,1,-4,-5],white,2)}
   break;
  case 'fire':P([0,-22,4,-8,13,-13,17,5,8,16,-6,17,-17,4,-10,-11,-7,-5],coral);P([1,-7,8,7,2,15,-6,10,-7,5],gold,null);break;
  case 'flag':line([-11,-19,-11,19],ink,6);line([-11,-19,-11,19],gold,2);P([-10,-18,19,-14,10,-5,17,4,-10,2],other);S(0,-7,6,white,null);break;
  case 'bug':case 'head':case 'ufo':case 'claw':
   if(d.icon==='bug'||d.icon==='ufo'){O(-13,-1,10,white);O(13,-1,10,white)}
   A(-17,-12,34,26,11,color);A(-13,-7,26,16,7,ink,null);O(-6,1,2.8,other,null,0,4);O(6,1,2.8,other,null,0,4);line([0,-12,0,-18],ink,3);O(0,-20,3.7,gold,ink,2);
   if(d.icon==='claw')line([-12,13,-8,19,8,19,12,13],ink,3);break;
  case 'cloud':O(-10,2,10,'#afb8e5');O(9,3,11,'#8189bc');O(0,-6,12,'#d1dcf8');line([-6,-8,-3,-12],white,2.6);break;
  case 'crown':P([-16,14,-20,-10,-9,-2,0,-18,9,-2,20,-10,16,14],gold);line([-10,9,10,9],white);O(0,2,4,coral,ink,2);break;
  case 'hook2':case 'spike':case 'sun':case 'cross':S(0,0,22,other,ink,d.icon==='cross'?4:8);O(0,0,9,white);O(0,0,6,coral,ink,2);break;
  default:
   O(0,0,18,other);O(0,0,13,ink,null);
   if(d.icon==='time')line([0,-9,0,0,7,4],color,3);
   else if(d.icon==='bolt')P([3,-13,-10,2,-2,2,-4,13,11,-3,4,-3],gold,null);
   else if(d.icon==='ball'){S(0,0,11,white,null,5);O(0,0,4.4,other,null)}
   else if(d.icon==='up'||d.icon==='down'){if(d.icon==='down')c.scale(1,-1);P([0,-11,-9,-1,-4,-1,-4,9,4,9,4,-1,9,-1],white,null)}
   else if(d.icon==='wave')line([-11,1,-6,1,-3,-6,2,8,7,-2,11,-2],white,2);
   else if(d.icon==='fan'){for(let i=0;i<4;i++){O(6,3,5,color,null,0,3);c.rotate(Math.PI/2)}}
   else if(d.icon==='spiral'){c.beginPath();for(let i=0;i<45;i++)c.lineTo(i*.25*Math.cos(i*.28),i*.25*Math.sin(i*.28));shape(c,null,white,2)}
   else O(0,0,8,null,white,3);
 }
 c.restore()
}
const clipped=(c,x,y,s,sz,col=white)=>{
 c.font='900 '+sz+'px'+font;const w=c.measureText(s).width+17;
 b(c,x-w/2,y-sz*.79,w,sz*1.58,sz*.48,'#101b45ee',col,1.25);caption(c,s,x,y+.4,sz,col)
};
/* Battle signs use an action-specific silhouette inside a diamond light gate. */
function signet(c,icon,t,color,code=0){
 const paint=(x,y,r,fill,line=ink,w=2.8,ry=r)=>o(c,x,y,r,fill,line,w,ry);
 const line=(points,col=white,w=3)=>p(c,points,null,col,w);
 const sparkle=(x,y,r,fill)=>star(c,x,y,r,fill,ink,5);
 switch(icon){
 case 'coin':paint(0,0,17,'#fd9e23',ink,3,19);paint(0,-2,12,gold,'#fff5ac',2,15);p(c,[0,-11,6,-1,0,8,-6,-1],white,'#f0ab30',2);break;
 case 'splash':case 'surf':case 'wave':
  p(c,[-22,-5,-12,-14,0,-15,13,-5,22,-14,18,7,11,3,4,12,-10,13,-20,6],icon==='splash'?'#fe945e':blue);
  paint(-11,-3,4,white,ink,2);line([-2,-3,1,2,6,-2],white,2);p(c,[-15,16,-6,12,6,17,19,12],null,'#8affff',4);break;
 case 'blast':
  paint(0,2,17,'#fe4b61');p(c,[-5,-13,-8,-20,6,-20,5,-12],gold);line([0,-19,4,-25,14,-23],ink,3);sparkle(16,-22,7,gold);
  p(c,[-2,-9,7,-9,2,-1,9,-1,-5,12,-2,4,-9,4],white,ink,1.4);break;
 case 'weight':{
  const g=c.createLinearGradient(0,-14,0,19);g.addColorStop(0,'#ffca58');g.addColorStop(1,'#ed7958');
  p(c,[-16,-14,-8,-20,9,-20,16,-14,22,14,14,19,-14,19,-22,14],g,ink,3);
  p(c,[-13,-4,0,5,13,-4,12,3,0,13,-12,3],white,ink,1.5);paint(-6,-9,2.2,ink,null);paint(6,-9,2.2,ink,null);break}
 case 'time':case 'mirror':case 'flip':case 'tele':case 'spiral':
  paint(0,0,16,'#7555af');paint(0,0,13,'#734cc5','#e4fcff',1.8);
  if(icon==='time')line([-1,-9,-1,1,7,5],white,3);else{c.save();c.rotate(t*.05);for(let j=0;j<3;j++){c.rotate(TAU/3);line([2,-2,6,-8,10,-6],white,3)}c.restore()}break;
 case 'wall':case 'leaf':
  p(c,[-4,18,-12,14,-20,3,-20,-8,-7,-6,1,5,2,-8,11,-17,21,-16,18,-4,10,4,3,8,3,19],mint);line([-13,-2,0,9,12,-10],ink,2.2);break;
 case 'shadow':case 'bind':case 'sleep':
  paint(0,0,18,'#624bcf');paint(5,-5,15,'#9f8df3',null);line([-8,0,-4,3,0,0],white,2);line([6,0,10,3,14,0],white,2);sparkle(16,-15,7,gold);break;
 case 'blade':case 'bird':case 'pair':case 'tackle':case 'fist':
  p(c,[-21,-7,0,-4,-12,-14,3,-14,21,-1,5,14,-11,14,-3,7,-17,7],color);line([1,-8,11,-1,1,7],white,3);break;
 case 'fire':case 'flare':
  p(c,[-14,12,-19,-2,-8,-18,-7,-6,3,-22,16,-6,18,5,9,16,-5,18],'#ff6750');p(c,[-9,12,-6,1,-2,6,4,-6,10,7,5,15,-3,16],gold,null);break;
 case 'ice':for(let j=0;j<6;j++){c.rotate(TAU/6);line([0,0,0,-19],ink,6);line([-4,-15,0,-10,4,-15],blue,3);line([0,0,0,-17],white,2.5)}break;
 case 'note':paint(-7,8,8,pink);paint(11,3,7,pink);line([-1,7,-1,-12,16,-17,16,5],ink,4);line([0,-9,14,-13],pink,4);break;
 case 'ride':p(c,[-23,-8,15,-8,22,0,14,8,-21,8],blue);paint(-13,9,6,ink,white,2);paint(11,9,6,ink,white,2);line([-10,-2,6,-2],white,2);break;
 case 'storm':case 'roll':p(c,[-3,-20,13,-20,5,-3,18,-3,-7,21,-4,5,-17,5],gold,ink,2.5);break;
 default:
   sparkle(0,0,21,color);sparkle(0,-1,11,'#fcfff5');break;
 }
}
function drawSignal(c,h,color,t,reduce){
 const local=t-h.phase,phase=reduce?0:t;
 for(const q of h.trace||[]){
   c.save();const {x,y,X,Y,kind,col,r}=q;
   if(kind==='ring'){
    c.setLineDash([12,9]);c.lineDashOffset=-phase*.44;
    o(c,x,y,r,col+'20',col,3,h.icon==='weight'?14:r);
   }else if(kind==='beam'){
    p(c,[x,y,X,Y],null,col+'66',r*2.3);p(c,[x,y,X,Y],null,col+'bd',r*1.42);p(c,[x,y,X,Y],null,white,r*.31);
   }else if(kind==='twin'){c.translate(x,y);c.scale(-r/21,r/21);signet(c,'pair',t,col)}
   else if(kind==='digit'){o(c,x,y,23,'#101846',gold,3.5);caption(c,String(X),x,y,23,gold)}
   else if(kind==='spark'){c.translate(x,y);c.scale(r/16,r/16);signet(c,'blast',t,col)}
   c.restore();
 }
 const y=h.y+(reduce||h.icon==='weight'?0:Math.sin(t*.097)*3),x=h.x;
 c.save();c.translate(x,y);c.lineCap='round';c.lineJoin='round';
 const artwork=h.skin&&B.partnerImages[B.partnerFrame(h)];
 if(artwork&&h.mimic===undefined){
  const size=80*h.scale/Math.max(artwork.width,artwork.height),w=artwork.width*size,k=artwork.height*size;
  c.save();c.scale(h.face||1,1);
  c.shadowBlur=h.flashes&&!reduce?13:5;c.shadowColor=h.star?gold:color;
  c.drawImage(artwork,-w/2,-k/2,w,k);c.restore();
 }else if(h.mimic===undefined&&!h.carried){
  c.save();const scale=h.scale||1;c.scale(h.face*scale,scale);
  if(h.star||h.flashes){o(c,0,0,30,h.flashes?'#fff9b6a3':'#fae77e47',gold,1.6)}
  if(h.icon!=='weight'){o(c,0,2,26,'#152148e3',color,2.4);p(c,[-24,-3,-36,-7,-29,4,-24,6],color)}
  c.save();signet(c,h.icon,phase,h.star?gold:color,h.code);c.restore();c.restore()
 }
 if(y>42){const hint=h.icon==='blast'&&h.code===7?' '+(h.life/60).toFixed(1)+'s':'';
  clipped(c,0,-Math.max(40,(artwork?40:26)*h.scale+10),(h.trial?'试装 · ':h.family==='pulse'&&!artwork?'试验 · ':'')+h.name+hint,13,h.star?gold:color)}
 c.restore()
}
function content(c,a,time,layer,reduce=false){
 const loot=a.loot;if(!loot?.on)return;
 const {drops,helpers,shots,zones,announced:u}=loot;
 if(layer===0){
   if(loot.grass){
     const {x,y,age}=loot.grass;c.save();c.translate(x,y-7);
     o(c,0,2,32,'#0c2a42ae',null,0,7);
     for(let i=-2;i<=2;i++){c.save();c.rotate(i*.48+(reduce?0:Math.sin(age*.06)*.07));
      p(c,[-4,1,-8,-11,-5,-22,2,-32,7,-19,6,-8,4,1],i%2?'#64d687':'#b7ec65',ink,2.4);
      p(c,[1,-3,-1,-16],null,'#f6fff6',1.6);c.restore()}
     clipped(c,0,-52,'拔草 · 轻击',13,'#b5ff92');c.restore()
   }
   if(u){
     const pad=a.pads.filter(p=>p.x1<u.x&&p.x2>u.x).sort((a,b)=>a.y-b.y)[0]||a.pads[0];
     const y=pad.y-7,dx=Math.min(52,8+u.delay*.6);
     o(c,u.x,y,dx,'#ffdf682d','#ffef80',2.6,8);c.save();c.setLineDash([7,8]);
     p(c,[u.x,144,u.x,y-6],null,'#fff8b394',2);c.restore();
     p(c,[u.x-10,y-53,u.x,y-38,u.x+10,y-53],gold);badge(c,u.id,u.x,y-85,.88,time);
   }
   for(const z of zones){
     const {id,x,y,r}=z,t=z.max-z.life,col=I[id].color;
     if(id==='smoke')continue;
     c.save();
     if(z.life<19)c.globalAlpha=clamp(z.life/16,.1,1);
     if(id==='oasis'||id==='hole'||id==='pad'||id==='nova'||id==='gate'){
       const tone=id==='oasis'?mint:id==='hole'?pink:col;
       o(c,x,y,r,tone+'29',tone,3);
       c.save();c.translate(x,y);c.rotate(time*.045);for(let k=0;k<5;k++){c.rotate(TAU/5);star(c,r*.77,0,6,white,null)}c.restore()
     }
     if(id==='hunt'||id==='comet'){
       o(c,x,z.ground-4,r*.72,'#ff7d7d55','#ff797e',3,9);
       p(c,[x-10,y+27,x,y+40,x+10,y+27],coral);
     }
     if(id==='tractor')p(c,[x-13,y,x-r,y-171,x+r,y-171,x+13,y],'#92fdfd49',mint,1.5);
     if(id==='swarm'||id==='flock'){
       for(let i=0;i<5;i++)badge(c,id,x+Math.sin(t*.11+i*1.3)*50,y+Math.cos(t*.16+i*1.7)*28,.42,time)
     }else if(id==='quake'){o(c,x,y+7,49+t*24,null,gold,4,t*.62+4)}
     else if(id==='snare'&&t>21){o(c,x,y+20,24,'#161d4988',col,1,4)}
     else if(id==='cross'||id==='mimic'){
       for(let sign of [1,-1])p(c,[x-155,y-sign*155,x+155,y+sign*155],null,'#ffe6a69b',5);
     }else badge(c,id,x,y,id==='thornpot'?1.6:.95,time);
     c.restore()
   }
   for(const d of drops){
     const {id,x,y}=d,rare=id==='core'||id==='mimic';if(id==='warp'&&d.launched&&d.age<15)continue;
     const col=I[id].color,off=d.floor>=0&&!d.launched?Math.sin(time*.069+d.index)*3:0;
     c.save();if(d.life<100&&d.life%18<7)c.globalAlpha=.62;
     if(!d.launched){o(c,x,y+20,22,'#121a4c65',null,0,5);o(c,x,y+off,26,col+'27',white,2.4);
       if(rare)o(c,x,y+off,31,null,gold,3);
     }
     badge(c,id,x,y+off,['mallet','ion'].includes(id)?1.38:['seed','veil','omega'].includes(id)?1.23:rare?1.08:1,time,d.launched?d.age*.16*d.dir:0);
     if(!d.launched){
       const label=id==='core'||id==='mimic'?I[id].name+' '+Math.ceil(d.hp):I[id].name;
       clipped(c,x,y-43+off,label,13,col)
     }
     c.restore()
   }
   for(const h of helpers){
     const col=CAST[a.fighters[h.owner].id].color;
     if(h.family){drawSignal(c,h,col,time,reduce);continue}
     c.save();c.translate(h.x,h.y+Math.sin(time*.12)*5);
     for(const v of [-1,1]){c.save();c.scale(v,1);p(c,[12,-8,38,-15,29,0,16,6],h.star?gold:col);c.restore()}
     badge(c,'pilot',0,0,1.21,time);clipped(c,0,-40,h.name,13,col);c.restore()
   }
   return;
 }
 if(layer===1){
   for(const f of a.fighters)if(B.active(f)){
     const b=f.buff,x=f.x,y=f.y-55,hand=f.hand;
     if(b.paint){c.save();c.translate(x,y);c.rotate(-.5);for(let j=-1;j<=1;j++)p(c,[-54,22*j,54,22*j+7],null,['#78ecf3','#f9bc57','#f66785'][j+1],28);c.restore()}
     if(b.frost) o(c,x,y,46,'#81f5ff8e','#a1f5ff',4,67);
     if(b.sleep)clipped(c,x+34,y-56,'Z z',16,'#ecb4ff');
     if(b.root||b.bind)o(c,x,y+26,36,'#d996ff35','#ffcbff',3,13);
     if(b.powerGift)o(c,x,y,57,'#f7ce5543','#ffef75',3.3,69);
     if(b.veil){
       const phase=reduce?0:300-b.veil;
       for(let k=0;k<8;k++){
         const t=((phase+k*11)%54)/54,u=k%2?-1:1;
         const x1=x+u*(24+(k%4)*7+Math.cos(t*4+k)*7),y1=y+53-112*t;
         const r=(reduce?5:3+Math.sin(Math.PI*t)*5)*Math.min(1,b.veil/30);
         star(c,x1,y1,r,k%3===0?gold:white,'#faca53',4);
       }
     }
     if(b.mirror||b.spin&&f.floor<0)o(c,x,y,63,'#f7fcff18',b.mirror?blue:mint,3.3);
     if(b.rear)p(c,[x-f.face*38,y-39,x-f.face*50,y-1,x-f.face*34,y+36],null,blue,7);
     if(b.fuel&&f.input&B.INPUT.jump&&f.floor<0)star(c,x-f.face*25,y+37,17,gold,null);
     if(b.drain||b.sprig)badge(c,'sprig',x+26,y-52,.54,time);
     if(b.lift)badge(c,'lift',x,y-76,.8,time);
     if(f.attached)badge(c,'tag',x-f.face*32,y,.73,time);
     if(f.itemMove?.id==='wingpart'){const xx=f.itemMove.x,yy=a.pads[0].y-59;o(c,xx,yy,50,null,coral,5);p(c,[xx-66,yy,xx+66,yy],null,coral,4);p(c,[xx,yy-66,xx,yy+66],null,coral,4)}
     if(f.itemMove&&I[f.itemMove.id])badge(c,f.itemMove.id,x,y-67,.92,time);
     const swing=f.move?.def.item,id=swing||hand?.id;
     if(hand?.hammer){paintHammer(c,f,time,reduce)}
     else if(id&&!(hand?.link?.skin&&B.partnerImages[B.partnerFrame(hand.link)])){
       const t=f.move?.t||0,angle=swing?clamp((t-f.move.def.start)*.22,-1.4,1.34):0;
       c.save();c.translate(x+f.face*31,y+3);c.scale(f.face,1);c.rotate(angle);
       badge(c,id,swing?43:19,swing?-22:-7,swing?1.62:.94,time);c.restore()
     }
     if(f.itemHold)o(c,x+f.face*58,y,9+f.itemHold*.35,'#74faffaa',white,2);
   }
   for(const s of shots){const col=I[s.id]?.color||blue;
     const l=Math.min(4.8,35/(Math.abs(s.vx)+1));p(c,[s.x-s.vx*l,s.y-s.vy*l,s.x,s.y],null,col+'85',s.r*1.15);
     if(s.visual){c.save();c.translate(s.x,s.y);c.rotate(s.visual==='coin'?0:time*.12);c.scale(s.r/16,s.r/16);signet(c,s.visual,time,col);c.restore();continue}
     o(c,s.x,s.y,s.r,col+'b8',ink,2.1);star(c,s.x,s.y,s.r*.85,white,null,4)}
   for(const z of zones)if(z.id==='smoke'){
      c.save();c.globalAlpha=.74*Math.min(1,z.life/28);
      for(let i=0;i<11;i++)o(c,z.x+Math.cos(i*2.6+time*.013)*z.r*.66,z.y-32+Math.sin(i*1.1+time*.014)*54,51,i%2?'#adb2d3':'#7381a0',null);
      c.restore()
   }
   for(const f of loot.fx){
     c.save();c.globalAlpha=clamp(f.life/f.max*1.45,.08,1);
     const r=(1-f.life/f.max)*f.radius,yy=f.y-r*.48;
     o(c,f.x,f.y,r,null,f.col,3);
     if(f.str)caption(c,f.str,f.x,yy-16,18,f.col);
     c.restore()
   }
   return;
 }
 if(a.done)return;
 if(u)clipped(c,640,82,'空投 · '+I[u.id].name+'  '+Math.max(.1,u.delay/60).toFixed(1)+'s',17,I[u.id].color);
 else if(loot.notice)clipped(c,640,82,loot.notice.str,17,loot.notice.color);
}
function slot(c,f){
 const hand=f.hand,id=hand?.id||f.special||Object.keys(f.buff).find(k=>I[k])||Object.keys(f.pieces).find(k=>f.pieces[k]);
 if(!id||!f.lives)return;
 const label=hand?.headless?'空锤柄':hand?.hammer&&hand.fail?'空响金锤':I[id]?.name;if(!label)return;
 const v=hand?.hammer?' '+(hand.remaining/60).toFixed(1)+'s':hand?hand.uses>1?' ×'+hand.uses:'':f.special?' 就绪':f.buff[id]?' '+Math.ceil(f.buff[id]/60)+'s':' '+f.pieces[id]+'/3';
 const y=f.power===100?-82:-63;clipped(c,-6,y,label+v,14,I[id].color);badge(c,id,-82,y,.51,0)
}
Object.assign(B,{cargoIcon:badge,cargoWorld:content,cargoHUD:slot});
})(globalThis.Rush);

