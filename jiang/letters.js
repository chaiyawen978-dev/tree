// Jiang letters v6: soft paper envelope, bunny sticker seal, festival liner
(function(){
const T={
ny:{c:'#c0392b',bg:'#fdf8f2',d:'✦',s:'🎆',w:'新年快乐'},
val:{c:'#d4687c',bg:'#fff6f7',d:'♥',s:'💌',w:'情人节快乐'},
spring:{c:'#b8221a',bg:'#fff4ee',d:'福',s:'🧧',w:'新春快乐'},
lantern:{c:'#c8641e',bg:'#fff8ef',d:'◆',s:'🏮',w:'元宵快乐'},
520:{c:'#c75b8a',bg:'#fff5fa',d:'♡',s:'🌷',w:'520'},
qixi:{c:'#3f4a85',bg:'#f6f7fd',d:'✧',s:'🌌',w:'七夕快乐'},
mid:{c:'#a87a1f',bg:'#fffaf0',d:'○',s:'🥮',w:'中秋快乐'},
xmas:{c:'#2f6b45',bg:'#f6faf6',d:'❄',s:'🎄',w:'圣诞快乐'},
bd:{c:'#c9893a',bg:'#fffaf2',d:'✶',s:'🎂',w:'生日快乐'}};
const CAP={ny:'零点的桥。两杯热的，一杯是你的。',val:'番茄酱画的什么，你自己看。',spring:'饺子包丑了，红包没包丑。',lantern:'汤圆煮破三个，这碗是好的。',520:'第三次才做成。小兔碗，你的。',qixi:'看不清也没关系，靠着我。',mid:'月亮在桥上面，我在你旁边。',xmas:'两双拖鞋。这里是我们的家。',bd:'奶油抹得不平，不许笑。'};
const F='"Noto Serif SC","Songti SC","STSong","Source Han Serif SC",serif';
const GR="url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45 0 0 0 0 .42 0 0 0 0 .38 0 0 0 .08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
const EZ='cubic-bezier(.22,.8,.24,1)';
const css=`#lw{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;font-family:${F};color:#3a3c40;-webkit-overflow-scrolling:touch;background:${GR},radial-gradient(circle at 50% 0,#fbfaf8,#efede8 80%);background-size:160px,auto}
#lw.on{display:block;animation:lwin .5s ease}@keyframes lwin{from{opacity:0}}
#lw .in{min-height:100%;padding:84px 26px 48px;display:flex;flex-direction:column;align-items:center}
#lw .tb{position:fixed;left:0;right:0;top:0;height:60px;display:flex;align-items:center;justify-content:space-between;padding:0 8px;z-index:5}
#lw .tb button{border:0;background:none;font-size:15px;letter-spacing:.2em;color:#8a8e96;font-family:inherit;min-width:64px;height:44px}
#lw .hh{text-align:center;margin-bottom:34px}#lw .hh b{display:block;font-weight:400;font-size:19px;letter-spacing:.5em;padding-left:.5em;color:#3a3c40}
#lw .hh i{display:block;font-style:italic;font-family:Georgia,serif;font-size:11px;letter-spacing:.4em;color:#a6abb3;margin-top:8px}
.ev3{position:relative;width:100%;aspect-ratio:3/2;perspective:900px}
.ev3 .eb,.ev3 .ef,.ev3 .fl,.ev3 .ln{position:absolute;border-radius:6px}
.ev3 .eb{inset:0;background:${GR},linear-gradient(160deg,#fdfdfc,#ebe9e5);background-size:160px,auto;box-shadow:0 0 0 .5px rgba(150,152,160,.5),0 14px 30px rgba(80,72,62,.14)}
.ev3 .ep{position:absolute;left:7%;right:7%;top:8%;height:72%;border-radius:3px;background:${GR},linear-gradient(#fffefb,#f7f3ea);background-size:160px,auto;box-shadow:0 0 0 .5px rgba(160,150,130,.35);transition:transform 1s ${EZ} .3s;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:9%;box-sizing:border-box}
.ev3 .ep b{font-weight:400;font-size:15px;letter-spacing:.4em;padding-left:.4em;color:var(--c)}.ev3 .ep i{font-style:normal;font-size:10px;letter-spacing:.2em;color:#aaa;margin-top:6px}
.ev3 .ef{inset:0;background:${GR},linear-gradient(172deg,#fff,#f1f0ec);background-size:160px,auto;clip-path:polygon(0 0,50% 55%,100% 0,100% 100%,0 100%);z-index:2}
.ev3 .ef::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent 49.7%,rgba(150,152,160,.3) 50%,transparent 50.3%) left/50% 100% no-repeat,linear-gradient(to top left,transparent 49.7%,rgba(150,152,160,.3) 50%,transparent 50.3%) right/50% 100% no-repeat}
.ev3 .fl{left:0;right:0;top:0;height:57%;clip-path:polygon(0 0,100% 0,50% 100%);background:${GR},linear-gradient(180deg,#f6f5f2,#e6e4df);background-size:160px,auto;transform-origin:50% 0;z-index:3;transition:transform .8s cubic-bezier(.4,0,.2,1),z-index 0s .4s}
.ev3 .fl::after{content:"";position:absolute;left:7%;right:7%;top:0;height:84%;clip-path:polygon(0 0,100% 0,50% 100%);background:var(--c);opacity:0;transition:opacity .3s .35s}
.ev3 .bn{position:absolute;left:50%;top:57%;width:17%;aspect-ratio:1;transform:translate(-50%,-50%) rotate(-6deg);z-index:4;filter:drop-shadow(0 1px 1px rgba(60,50,40,.2)) drop-shadow(0 3px 5px rgba(60,50,40,.12));transition:transform .7s ${EZ},opacity .6s ease}
.ev3 .bn svg{display:block;width:100%;height:100%}
.ev3.op .bn{transform:translate(40%,-160%) rotate(28deg) scale(.9);opacity:0}
.ev3.op2 .fl{transform:rotateX(180deg);z-index:0}.ev3.op2 .fl::after{opacity:.16}
.ev3.op3 .ep{transform:translateY(-46%);z-index:1}
.it3{width:100%;max-width:300px;margin-bottom:40px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .3s ${EZ}}
.it3:active{transform:scale(.975)}
.it3 .lb{text-align:center;margin-top:16px}.it3 .lb b{font-weight:400;font-size:16px;letter-spacing:.4em;padding-left:.4em;color:#3a3c40}
.it3 .lb span{display:block;font-size:12px;letter-spacing:.18em;color:#9aa0a8;margin-top:6px}
.it3.lk{opacity:.42}.it3.lk .bn{filter:grayscale(1)}
.it3 .nw{display:inline-block;width:6px;height:6px;border-radius:50%;background:#d8655a;margin-left:2px;vertical-align:5px}
#lw .bd2{display:flex;gap:10px;align-items:center;justify-content:center;font-size:13px;letter-spacing:.15em;color:#8a8e96}
#lw .bd2 input{border:0;border-bottom:.5px solid #b8bcc4;background:transparent;font-size:14px;padding:4px;font-family:inherit;color:#3a3c40}
#lw .bd2 button{border:.5px solid #c3c7ce;background:transparent;border-radius:16px;padding:5px 14px;font-family:inherit;color:#5a5e66;letter-spacing:.2em}
.rd{width:100%;max-width:320px;margin-top:14vh}
#lw .ht{margin-top:26px;font-size:12px;letter-spacing:.5em;color:#a6abb3;animation:pl 2.4s ease-in-out infinite}@keyframes pl{50%{opacity:.4}}
.lt{display:none;width:100%;max-width:420px;padding:0 4px 30px;box-sizing:border-box;animation:lup 1s ${EZ};text-align:center}
@keyframes lup{from{opacity:0;transform:translateY(40px)}}
#lw.rdm{background:linear-gradient(118deg,transparent 30%,rgba(255,255,255,.75) 42%,transparent 54%),linear-gradient(160deg,transparent 55%,rgba(255,255,255,.6) 66%,transparent 78%),${GR},linear-gradient(180deg,#f6f5f3,#ecebe8);background-size:auto,auto,160px,auto}
#lw.rdm .in{padding-top:66px}
#lw.rdm .tb{background:linear-gradient(#f6f5f3 70%,rgba(246,245,243,0))}
.dv{display:flex;align-items:center;gap:12px;width:100%;color:var(--c);font-size:12px}.dv::before,.dv::after{content:"";flex:1;height:.5px;background:#cfd0d3}
.dv.s::before,.dv.s::after{flex:0 0 26%}.dv span{opacity:.75}
.lt h3{font-weight:400;font-size:30px;letter-spacing:.32em;padding-left:.32em;color:#34363a;margin:18px 0 10px}
.lt .ene{font-family:Georgia,serif;font-style:italic;font-size:11px;letter-spacing:.55em;padding-left:.55em;text-transform:uppercase;color:#a3a6ac}
.lt .dt2{display:flex;align-items:center;justify-content:center;gap:12px;margin:14px 0 20px;font-family:Georgia,serif;font-size:17px;letter-spacing:.18em;color:#55585e}
.lt .dt2::before,.lt .dt2::after{content:"";width:28px;height:.5px;background:#bfc1c5}
.lt .pic{padding:6px;background:rgba(255,255,255,.85);border-radius:10px;box-shadow:0 1px 2px rgba(0,0,0,.05),0 10px 24px rgba(60,60,70,.1);margin:0 2px 18px}
.lt .pic img{display:block;width:100%;border-radius:6px}
.lt .cp{font-size:14px;letter-spacing:.1em;color:#55585e;margin:14px 0 30px}
.lt .bd3{text-align:left;padding:0 8px}
.lt .to2{font-size:16px;letter-spacing:.1em;color:#3a3c40;margin-bottom:16px}.lt .to2 span{cursor:pointer}
.lt p{font-size:15.5px;line-height:2;letter-spacing:.07em;margin:0 0 18px;padding-left:2em;color:#3e4045}
.lt .ps{font-size:13px;color:#8a8e96;line-height:1.9}
.lt .ft{position:relative;margin-top:26px;height:120px}
.lt .sg{position:absolute;right:10px;top:4px;text-align:right;font-size:17px;letter-spacing:.3em;color:#3a3c40}.lt .sg small{display:block;font-family:Georgia,serif;font-style:italic;font-size:13px;letter-spacing:.12em;color:#8a8e96;margin-top:10px}
.lt .rb{position:absolute;left:0;right:0;bottom:0;height:90px;color:#a9abb0}
.lt .tip2{font-size:11px;letter-spacing:.2em;color:#b8bcc4;margin-top:16px}`;
const s0=document.createElement('style');s0.textContent=css;document.head.appendChild(s0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const BUN=`<svg viewBox="0 0 44 44" width="100%" height="100%"><circle cx="22" cy="22" r="21" fill="#fff" stroke="#ececea"/><ellipse cx="16.5" cy="12" rx="3.4" ry="7.5" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><ellipse cx="27.5" cy="12" rx="3.4" ry="7.5" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><ellipse cx="22" cy="26.5" rx="10" ry="8.3" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><circle cx="18.5" cy="25.5" r="1.2" fill="#3d342b"/><circle cx="25.5" cy="25.5" r="1.2" fill="#3d342b"/><path d="M21 29l1 1 1-1" stroke="#3d342b" fill="none" stroke-width=".9"/><circle cx="15.8" cy="28.6" r="1.7" fill="#f2b8b8" opacity=".75"/><circle cx="28.2" cy="28.6" r="1.7" fill="#f2b8b8" opacity=".75"/></svg>`;
const dotD=d=>d.replace(/-/g,'.');
function env(L,date){const t=T[L.k];return '<div class="ev3" style="--c:'+t.c+'"><div class="eb"></div><div class="ep"><b>'+t.w+'</b><i>'+(date?dotD(date):'')+'</i></div><div class="ef"></div><div class="fl"></div><div class="bn">'+BUN+'</div></div>'}
function shell(inner,back){lw.className='on';lw.innerHTML='<div class="tb"><button class="bb">'+(back?'‹ 返回':'')+'</button><button class="cc">关闭</button></div><div class="in">'+inner+'</div>';
lw.querySelector('.cc').onclick=()=>{lw.className=''};if(back)lw.querySelector('.bb').onclick=window.openBox;lw.scrollTop=0}
window.openBox=function(){const R=window.RAY;let h='<div class="hh"><b>节日的信</b><i>letters from chuan</i></div>';
R.LET.forEach(L=>{const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let sub;
if(f.ok)sub=dotD(f.date);else if(!f.date)sub='先填你的生日';else{const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);sub=dotD(f.date)+'  ·  还有 '+dd+' 天'}
h+='<div class="it3'+(f.ok?'':' lk')+'" data-k="'+L.k+'">'+env(L,f.date)+'<div class="lb"><b>'+L.n+'</b>'+(f.ok&&!seen?'<i class="nw"></i>':'')+'<span>'+sub+'</span></div></div>'});
h+='<div class="bd2">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">记下</button></div>';
shell(h,false);
lw.querySelectorAll('.it3').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.lb span'),o=d.textContent;d.textContent=L.k==='bd'&&!R.st.bd?'先在下面填生日':'还没到，别偷看';setTimeout(()=>d.textContent=o,1600);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY,t=T[L.k];R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'宝宝');const mt=(t.d+' ').repeat(5).trim();
const h='<div class="rd">'+env(L,date)+'</div><div class="ht" id="ht">轻触小兔</div>'
+'<div class="lt" id="lt" style="--c:'+t.c+'"><div class="dv"><span>✦</span></div><h3>'+t.w+'</h3><div class="ene">'+(L.k==='xmas'?'Merry Christmas':'Happy '+L.en)+'</div><div class="dt2">'+dotD(date)+'</div>'+'<div class="pic"><img src="p_'+L.k+'.jpg" alt=""></div><div class="dv s"><span>✦</span></div><div class="cp">'+CAP[L.k]+'</div>'+'<div class="bd3"><div class="to2"><span id="nm">'+nm+'</span>：</div>'+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p></div>'+'<div class="ft"><div class="sg">— 江寂川<small>'+dotD(date)+'</small></div><svg class="rb" viewBox="0 0 400 90" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 80 C90 66 170 72 240 80 S350 84 394 74"/><path d="M240 76 l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2z" fill="currentColor" stroke="none" opacity=".7"/><path d="M38 76 C30 76 26 68 30 60 C33 53 40 50 47 50 C46 42 44 30 42 20 C41 14 46 13 48 19 C50 27 51 36 52 46 C53 38 55 28 58 20 C60 14 65 16 63 22 C61 32 58 41 56 50 C64 52 69 58 68 66 C67 73 61 77 52 77 Z"/><circle cx="61" cy="60" r="1.2" fill="currentColor"/><path d="M66 64.5 l1.5 .8"/><path d="M30 70 c-5 0 -7 4 -4 6 c2 1.5 5 .5 6 -1" /></svg></div><div class="tip2">点名字，改成你想被叫的</div></div>';
shell(h,true);const e=lw.querySelector('.ev3');
e.onclick=()=>{if(e.classList.contains('op'))return;e.classList.add('op');lw.querySelector('#ht').style.opacity=0;setTimeout(()=>e.classList.add('op2'),420);setTimeout(()=>e.classList.add('op3'),900);
setTimeout(()=>{const r=lw.querySelector('.rd');r.style.transition='opacity .5s,transform .6s';r.style.opacity=0;r.style.transform='translateY(40px)'},1900);
setTimeout(()=>{lw.querySelector('.rd').style.display='none';lw.querySelector('#ht').style.display='none';lw.querySelector('#lt').style.display='block';lw.classList.add('rdm');lw.scrollTop=0},2400)};
lw.querySelector('#nm').onclick=ev=>{const v=prompt('他该怎么叫你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();ev.target.textContent=R.st.name||'宝宝'}}};
})();
