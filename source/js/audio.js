
/* Original music. Each map has a 16 bar lead, its own bass and harmony. WebAudio synth; no network. */
(function(B){
'use strict';
const freq=n=>440*Math.pow(2,(n-69)/12);
const scores=[
 {ch:[0,7,9,5,0,4,5,7,9,7,5,0,2,5,7,7],scale:[0,2,4,5,7,9,11],wave:'triangle',
  riffs:[[0,2,4,-1,6,4,2,1],[2,-1,1,0,2,4,-1,7],[6,4,2,0,-1,2,4,1],[3,5,-1,4,3,2,1,-1]]},
 {ch:[0,0,8,10,5,7,8,7,0,3,5,10,8,7,5,7],scale:[0,2,3,5,7,8,10],wave:'sine',
  riffs:[[4,-1,7,6,-1,4,2,3],[0,2,-1,6,4,-1,2,-1],[2,3,4,6,7,-1,6,4],[3,-1,4,2,-1,0,-1,1]]},
 {ch:[0,5,7,9,0,5,7,7,9,7,5,0,2,9,5,7],scale:[0,2,4,5,7,9,11],wave:'triangle',
  riffs:[[4,4,2,-1,4,5,4,2],[0,1,2,4,7,-1,4,-1],[3,4,-1,2,0,2,4,-1],[5,4,3,2,-1,1,2,0]]}
];
class Audio {
 constructor(){this.ctx=null;this.sound=true;this.music=true;this.playing=false;this.index=-1;this.step=0;this.next=0;this.throttle={};}
 unlock(){
   if(!this.ctx){
     const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
     const a=this.ctx=new A(),master=a.createGain();master.gain.value=.72;
     const limiter=a.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=6;
     master.connect(limiter).connect(a.destination);
     this.bgm=a.createGain();this.sfx=a.createGain();this.bgm.connect(master);this.sfx.connect(master);
     this.bgm.gain.value=this.music?.55:0;this.sfx.gain.value=this.sound?.84:0;
     this.noise=a.createBuffer(1,a.sampleRate*.7|0,a.sampleRate);
     const samples=this.noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 }
 set(bgm,sfx){
   this.music=bgm;this.sound=sfx;
   if(!this.ctx)return;
   const t=this.ctx.currentTime;
   this.bgm.gain.setTargetAtTime(bgm&&this.playing?.55:0,t,.055);
   this.sfx.gain.setTargetAtTime(sfx?.84:0,t,.02);
 }
 start(index){this.index=index;this.step=0;this.next=this.ctx?.currentTime||0;this.resume();}
 resume(){this.playing=true;this.next=(this.ctx?.currentTime||0)+.03;this.set(this.music,this.sound);}
 pause(){this.playing=false;this.set(this.music,this.sound);}
 tone(f,dur,vol,wave='sine',end=f,time=null,music=false,attack=.006){
    if(!this.ctx)return;
    const a=this.ctx,t=time??a.currentTime,o=a.createOscillator(),g=a.createGain();
    o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(7,end),t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(music?this.bgm:this.sfx);o.start(t);o.stop(t+dur+.01);
 }
 hiss(hz,dur,vol,t=null,music=false,q=1.1){
   if(!this.ctx)return;
   const a=this.ctx,start=t??a.currentTime,src=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();
   src.buffer=this.noise;bp.type='bandpass';bp.frequency.value=hz;bp.Q.value=q;
   g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+.003);g.gain.exponentialRampToValueAtTime(.0001,start+dur);
   src.connect(bp).connect(g).connect(music?this.bgm:this.sfx);src.start(start);src.stop(start+dur+.015);
 }
 poll(){
   if(!this.ctx||!this.playing||this.index<0||this.ctx.state!=='running'||!this.music)return;
   const t=this.ctx.currentTime,stage=B.STAGES[this.index],score=scores[stage.score??this.index],span=60/stage.bpm/4;
   if(this.next<t-.18)this.next=t+.02;
   while(this.next<t+.15){
     const j=this.step%16,bar=(this.step>>4)%16,start=this.next,ch=score.ch[bar],root=stage.tonic+ch;
     if(j%4===0)this.tone(118,.26,.255,'sine',39,start,true,.003);
     if(j===4||j===12){this.hiss(1860,.16,.18,start,true,.63);this.tone(245,.12,.105,'triangle',102,start,true);}
     if(j%2===0||bar%4===3&&j>12)this.hiss(7820,j%4===2?.1:.045,j%4===2?.09:.045,start,true);
     if([0,3,6,8,10,14].includes(j)){
       const p=freq(root-24+(j===6?7:j===10?12:0));this.tone(p,.29,.18,'triangle',p,start,true,.008);
     }
     if(j===2||j===10||bar%2===1&&j===7){
       const third=score.scale.includes((ch+4)%12)?4:3;
       for(const offset of [0,third,7]){const f=freq(root-12+offset);this.tone(f,.42,.05,'triangle',f,start,true,.02);}
     }
     if(!(j%2)){
       let note=score.riffs[(bar+(bar>>2))%4][j/2];
       if(note>=0){
         note+=(bar>=8?2:0)+(bar===15?1:0);
         const f=freq(stage.tonic+score.scale[note%7]+12*(note/7|0));
         this.tone(f,span*3.4,.114,score.wave,f*.998,start,true,.008);
         this.tone(f*2,span*1.6,.037,'sine',f*2,start,true,.005);
         if(bar%2===0)this.tone(f,span*2,.023,'sine',f,start+span*3,true);
       }
     }
     this.step++;this.next+=span;
   }
 }
 effect(e){
   if(!this.ctx||!this.sound)return;
   const t=this.ctx.currentTime,z=((e.id??0)%8)*43,f=1+Math.random()*.04;
   if(t-(this.throttle[e.type]??-10)<.025)return;
   this.throttle[e.type]=t;
   switch(e.type){
     case 'incoming':this.tone(610,.105,.108,'sine',970);this.tone(860,.15,.114,'triangle',1190,t+.095);break;
     case 'flameWarn':this.tone(480,.14,.10,'triangle',570);this.tone(544,.14,.09,'sine',660,t+.19);break;
     case 'flameIgnite':this.hiss(690,.40,.18);this.tone(144,.19,.08,'triangle',78);break;
     case 'flameHit':this.hiss(1480,.15,.13);break;
     case 'cargo':this.tone(502,.16,.08,'triangle',230);break;
     case 'med':case 'got':this.tone(716+z,.12,.102,'triangle',1130+z);this.tone(1075+z,.19,.08,'sine',1500,t+.074);break;
     case 'choose':this.tone(560+z,.12,.12,'triangle',810+z);break;
     case 'start':for(let i=0;i<3;i++)this.tone(392*2**(i/3),.22,.15,'triangle',398*2**(i/3),t+i*.07);break;
     case 'count':this.tone(e.n?520:1040,e.n?.16:.5,.18,'sine');break;
     case 'jump':this.tone(230+z,.17,.092,'sine',e.n===2?810:557);break;
     case 'land':this.hiss(470,.09,.15);break;
     case 'swing':this.hiss(810+z,.125,.20);break;
     case 'hammer':{
       const k=e.n>1?1.48:1;
       this.hiss(540,.115,.18);this.tone(153*k,.18,.16,'sine',57*k);
       this.tone(417*k,.139,.075,'triangle',308*k,t+.023);break;
     }
     case 'squeak':this.tone(766,.071,.108,'sine',1360);this.tone(1340,.086,.082,'sine',659,t+.068);break;
     case 'float':this.hiss(2900,.16,.065);this.tone(650,.123,.042,'sine',1120);break;
     case 'hit':{
       const b=e.n>18;this.hiss(1420*f,b?.23:.14,b?.54:.34,null,false,.8);this.tone(190*f,b?.35:.22,b?.49:.27,'sine',36);
       this.tone((b?420:630)*f,.09,.12,'triangle',90);if(b)this.hiss(390,.36,.36);break;
     }
     case 'guard':case 'grab':this.tone(257,.17,.15,'triangle',90);this.hiss(2600,.09,.13);break;
     case 'counter':case 'parry':case 'ledge':this.tone(1060,.35,.13,'sine',1460);this.tone(1580,.27,.08);break;
     case 'rise':case 'evade':this.hiss(1800,.26,.18);this.tone(160+z,.28,.105,'triangle',930);break;
     case 'shot':this.tone(840+z,.28,.14,'triangle',170+z);break;
     case 'charge':this.tone(510+e.n*550,.072,.073,'sine',600+e.n*600);break;
     case 'break':case 'slam':this.hiss(630,.37,.55);this.tone(235,.43,.38,'sine',45);break;
     case 'burst':this.tone(123,.53,.31,'triangle',990);this.hiss(1800,.45,.27);break;
     case 'nova':this.hiss(440,.62,.75);this.tone(185,.6,.5,'sine',32);break;
     case 'ko':this.hiss(640,.55,.66);this.tone(95,.66,.39,'sine',34);this.tone(240,.44,.21,'triangle',1260);break;
     case 'finish':[62,66,69,74,78,81].forEach((n,i)=>this.tone(freq(n),.76,.19,'triangle',freq(n),t+.10*i));break;
   }
 }
}
B.Audio=Audio;
})(globalThis.Rush);

