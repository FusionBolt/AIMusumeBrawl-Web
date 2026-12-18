(function(){
 const el=document.querySelector('#screen'); if(!el)return;
 let prior=0,sawResize;
 function adapt(){
   const r=el.getBoundingClientRect(),d=window.devicePixelRatio||1;
   if(!r.width||!r.height)return;
   const cssPixels=Math.max(r.width,r.height*16/9);
   const w=Math.max(1920,Math.min(3840,2*Math.round(cssPixels*d/2))),h=Math.round(w*9/16);
   if(el.width!==w||el.height!==h){el.width=w;el.height=h;}
   prior=d;
 }
 function followScale(){
   if(sawResize)sawResize.removeEventListener?.('change',followScale);
   adapt();
   sawResize=matchMedia('(resolution: '+(devicePixelRatio||1)+'dppx)');
   sawResize.addEventListener?.('change',followScale,{once:true});
 }
 if('ResizeObserver'in window)new ResizeObserver(adapt).observe(el);
 window.addEventListener('resize',adapt,{passive:true});document.addEventListener('fullscreenchange',adapt);
 followScale();
 window.rushCombatRaster=()=>{
   if(prior!==(devicePixelRatio||1))followScale();
   const r=el.getBoundingClientRect();
   return {profile:'HD v4.1 · 蹲姿轻击',logical:[1280,720],canvas:[el.width,el.height],css:[r.width,r.height],dpr:devicePixelRatio||1,zoom:visualViewport?.scale||1,
      smoothing:el.getContext('2d')?.imageSmoothingEnabled,quality:el.getContext('2d')?.imageSmoothingQuality};
 };
})();