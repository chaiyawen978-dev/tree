/* DOMAINE AUGUSTINE · 开屏组件（独立，不改动主页逻辑） */
(function(){
var KEY='ray_splash_seen',RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var css='#dsp{position:fixed;inset:0;z-index:60;background:#000;overflow:hidden;color:#e9dcbc;transition:opacity 1.4s ease;-webkit-tap-highlight-color:transparent}'+
'#dsp.out{opacity:0;pointer-events:none}'+
'#dsp .sky{position:absolute;inset:0;background:radial-gradient(120% 60% at 75% 8%,#1b2740 0%,#0c1222 45%,#05070d 100%)}'+
'#dsp .moon{display:none}'+
'#dsp .cam{position:absolute;left:50%;top:50%;width:max(100vw,56.25vh);height:max(100vh,177.78vw);transform:translate(-50%,-50%) scale(1.02);transform-origin:50% 62%;will-change:transform}'+
'#dsp .bg{position:absolute;inset:0;background:url(sp_bg.jpg?v=2) center/100% 100% no-repeat;filter:brightness(.08) saturate(.6);will-change:filter}'+
'#dsp .lt{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,110,.55),rgba(255,170,80,0));mix-blend-mode:screen;opacity:0}'+
'#dsp .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(4,6,14,.35),rgba(0,0,0,0) 40%,rgba(0,0,0,0) 80%,rgba(0,0,0,.45))}'+
'#dsp canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}'+
'#dsp .hd{position:absolute;left:0;right:0;top:calc(10vh + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:center;text-align:center}'+
'#dsp .crest{position:relative;width:min(27vw,15vh);aspect-ratio:400/410}'+
'#dsp .crest img{width:100%;height:100%;display:block;mix-blend-mode:screen;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}'+
'#dsp .crest i{position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,240,205,.75) 50%,transparent 60%) no-repeat;background-size:250% 100%;background-position:120% 0;-webkit-mask:url(sp_crest.png) center/100% 100% no-repeat;mask:url(sp_crest.png) center/100% 100% no-repeat;mix-blend-mode:screen;opacity:.8}'+
''+
'#dsp .t1{margin-top:1.6vh;font-family:"Cormorant Garamond",Didot,"Bodoni 72","Times New Roman",Georgia,serif;font-size:clamp(16px,5.2vw,24px);letter-spacing:.14em;padding-left:.14em;white-space:nowrap;text-shadow:0 2px 12px rgba(0,0,0,.7);color:#e8d6aa;font-weight:400}'+
'#dsp .rule{width:64vw;max-width:320px;height:1px;margin:1.1vh auto 1.2vh;background:linear-gradient(90deg,transparent,rgba(214,186,128,.75) 30%,rgba(214,186,128,.75) 70%,transparent)}'+
'#dsp .t2{font-family:"Noto Serif SC","Source Han Serif SC","Songti SC",STSong,SimSun,serif;font-size:clamp(20px,6.2vw,28px);letter-spacing:.3em;padding-left:.3em;color:#f1e6c8;text-shadow:0 2px 12px rgba(0,0,0,.7)}'+
'#dsp .t3{margin-top:.9vh;text-shadow:0 2px 10px rgba(0,0,0,.8);font-family:Georgia,serif;font-style:italic;font-size:13px;letter-spacing:.18em;color:#b8a57c}'+
'#dsp .en{position:absolute;left:0;right:0;bottom:calc(5vh + env(safe-area-inset-bottom));text-align:center;font-family:Georgia,serif;font-size:11.5px;letter-spacing:.5em;padding-left:.5em;color:#cdb98d;pointer-events:none}'+
'#dsp.ready .en{pointer-events:auto;animation:dspB 2.6s ease-in-out infinite}'+
'#dsp .ctl{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;display:flex;gap:8px}'+
'#dsp .ctl button{font:12px/1 Georgia,serif;letter-spacing:.18em;color:#cdb98d;background:rgba(10,12,18,.45);border:1px solid rgba(205,185,141,.35);border-radius:16px;padding:8px 12px;cursor:pointer}'+
'@keyframes dspB{0%,100%{opacity:.45}50%{opacity:1}}'+
'#dsp.go .moon{animation:dspF 3s 1s ease both}'+
'#dsp.go .bg{animation:dspBg 4.2s .2s ease both}'+
'#dsp.go .cam{animation:dspCam 9s 1.6s cubic-bezier(.25,.1,.25,1) both}'+
'#dsp.go .lt{animation:dspF 2.2s ease both}'+
'#dsp.go .crest{animation:dspCr 2.2s 4s ease both}'+
'#dsp.go .crest i{animation:dspSh 2.4s 5.2s ease both}'+
'#dsp.go .t1{animation:dspT 1.4s 6s ease both}#dsp.go .rule{animation:dspF 1.4s 6.4s ease both}'+
'#dsp.go .t2{animation:dspT 1.4s 6.7s ease both}#dsp.go .t3{animation:dspT 1.4s 7.3s ease both}'+
'#dsp.go .en{animation:dspF 1.2s 8.2s ease both}'+
'@keyframes dspF{from{opacity:0}to{opacity:1}}@keyframes dspT{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'+
'@keyframes dspCr{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}'+
'@keyframes dspSh{from{background-position:120% 0}to{background-position:-30% 0}}'+
'@keyframes dspBg{0%{filter:brightness(.08) saturate(.6)}45%{filter:brightness(.35) saturate(.7)}100%{filter:brightness(1) saturate(1)}}'+
'@keyframes dspCam{from{transform:translate(-50%,-50%) scale(1.02)}to{transform:translate(-50%,-50%) scale(1.1)}}'+
'#dsp:not(.go):not(.rm):not(.ready) .hd,#dsp:not(.go):not(.rm):not(.ready) .en{opacity:0}#dsp.rm *{animation:none!important;opacity:1!important;transform:none!important}#dsp.rm .bg{filter:none!important}#dsp.rm .crest i{display:none}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var d=document.createElement('div');d.id='dsp';
d.innerHTML='<div class="sky"></div><div class="moon"></div><div class="cam"><div class="bg"></div>'+
'<div class="lt" style="left:34%;top:52%;width:44%;height:28%;animation-delay:2.4s"></div><div class="lt" style="left:-6%;top:39%;width:24%;height:14%;animation-delay:2.8s"></div><div class="lt" style="left:84%;top:39%;width:24%;height:14%;animation-delay:2.8s"></div><div class="lt" style="left:64%;top:48%;width:30%;height:34%;animation-delay:3.3s"></div>'+
'<div class="shade"></div></div><canvas></canvas>'+
'<div class="hd"><div class="crest"><img src="sp_crest.png" alt=""><i></i></div><div class="t1">DOMAINE AUGUSTINE</div><div class="rule"></div><div class="t2">奥古斯丁庄园</div><div class="t3">Yvelines, France</div></div>'+
'<div class="en">— PRESS TO ENTER —</div>'+
'<div class="ctl"><button class="snd" aria-label="声音">♪ 声音 关</button><button class="sk">跳过 ›</button></div>';
var old=document.getElementById('splash');if(old)old.remove();
document.body.appendChild(d);
var sndBtn=d.querySelector('.snd'),au=null,on=false,raf=0,done=false,timers=[];
function fade(a,to,ms,cb){var s=a.volume,t0=performance.now();(function f(n){var k=Math.min(1,(n-t0)/ms);a.volume=s+(to-s)*k;k<1?requestAnimationFrame(f):cb&&cb()})(t0)}
sndBtn.onclick=function(e){e.stopPropagation();on=!on;sndBtn.textContent='♪ 声音 '+(on?'开':'关');
 if(on){if(!au){au=new Audio('music/3.mp3');au.loop=true;au.volume=0}au.play().then(function(){fade(au,.55,2500)}).catch(function(){})}else if(au){fade(au,0,600,function(){au.pause()})}};
/* snow */
var cv=d.querySelector('canvas'),cx=cv.getContext('2d'),W,H,fl=[],dpr=Math.min(2,devicePixelRatio||1);
function rs(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)}
function mk(y){return{x:Math.random()*W,y:y==null?Math.random()*H:y,r:Math.random()*1.6+.5,v:Math.random()*.35+.25,w:Math.random()*6.28,a:Math.random()*.5+.35}}
function tick(){cx.clearRect(0,0,W,H);for(var i=0;i<fl.length;i++){var p=fl[i];p.y+=p.v;p.w+=.01;p.x+=Math.sin(p.w)*.25;if(p.y>H+4){fl[i]=mk(-4);continue}cx.globalAlpha=p.a;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fillStyle='#f2f4fa';cx.fill()}raf=requestAnimationFrame(tick)}
function enter(){if(done)return;done=true;try{sessionStorage.setItem(KEY,'1')}catch(e){}
 timers.forEach(clearTimeout);d.classList.add('out');
 var keep=on&&au;
 setTimeout(function(){cancelAnimationFrame(raf);removeEventListener('resize',rs);if(au&&!keep){au.pause();au.src=''}
  if(keep){fade(au,0,900,function(){au.pause();au.src='';var mb=document.getElementById('musBtn');mb&&mb.click()})}
  d.remove();st.remove()},1500)}
d.querySelector('.sk').onclick=function(e){e.stopPropagation();enter()};
d.onclick=function(){if(d.classList.contains('ready'))enter()};
document.addEventListener('visibilitychange',function(){if(au&&!done){document.hidden?au.pause():on&&au.play().catch(function(){})}});
function start(){if(RM){d.classList.add('rm','ready');return}
 rs();addEventListener('resize',rs);var n=Math.round(Math.min(90,W*H/7000));for(var i=0;i<n;i++)fl.push(mk());tick();
 d.classList.add('go');timers.push(setTimeout(function(){d.classList.add('ready')},8200))}
var seen=false;try{seen=sessionStorage.getItem(KEY)}catch(e){}
if(seen){d.classList.add('ready');d.querySelector('.sk').textContent='进入 ›'}
/* 静态首帧先显示，资源就绪后再启动 */
var need=['sp_bg.jpg?v=2','sp_crest.png'],left=need.length,go=function(){if(--left<=0)start()};
need.forEach(function(s){var im=new Image();im.onload=im.onerror=go;im.src=s});
setTimeout(function(){if(left>0){left=0;start()}},4000);
})();
