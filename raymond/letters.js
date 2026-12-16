// Raymond festival letters: full-screen envelope -> letter, hand-drawn line art
(function(){
const INK='#3b3329',GOLD='#a8843f';
const g=(s,c,w)=>'<g fill="none" stroke="'+(c||INK)+'" stroke-width="'+(w||1.1)+'" stroke-linecap="round" stroke-linejoin="round">'+s+'</g>';
const ART={
ny:g('<circle cx="100" cy="62" r="30"/><circle cx="100" cy="62" r="26" stroke-width=".6"/><path d="M100 32v-6M96 24h8a4 4 0 0 1-8 0"/><path d="M100 62V42M100 62l9-4"/><path d="M100 39v3M100 82v3M74 62h3M123 62h3M87 39.5l1.5 2.6M113 39.5l-1.5 2.6M87 84.5l1.5-2.6M113 84.5l-1.5-2.6" stroke-width=".8"/><path d="M104 20c14-4 30 2 38 12s10 26 2 34" stroke-dasharray="2 3" stroke-width=".8"/>')+g('<path d="M40 30l4 4M44 30l-4 4M42 26v12M36 32h12M160 22v10M155 27h10M152 21l3 3M168 21l-3 3M150 96v8M146 100h8" stroke-width=".8"/>',GOLD)+'<circle cx="100" cy="62" r="2" fill="'+INK+'"/>',
val:g('<path d="M100 44c-8 0-12 6-9 11 3 5 12 5 14-1 2-5-3-9-7-7-3 2-2 6 1 6"/><path d="M91 55c-6 4-6 13 0 17 6 4 16 3 20-3 4-6 2-14-3-16"/><path d="M86 52c-6 6-4 20 6 24M114 50c6 6 4 20-6 24"/><path d="M100 76c0 12-2 24-6 34"/><path d="M97 92c-10-6-18-2-20 4 8 2 15 0 20-4zM96 100c8-6 16-4 18 2-8 2-14 0-18-2z"/>')+g('<path d="M60 96c10 10 26 12 34 6M140 96c-10 10-26 12-34 6M88 104l-6 12M112 104l6 12" stroke-width=".9"/>',GOLD),
spring:g('<rect x="70" y="34" width="44" height="64" rx="3"/><path d="M70 48c14 10 30 10 44 0"/>')+g('<circle cx="92" cy="54" r="7"/><path d="M89 57l3-7 3 7M90 55h4" stroke-width=".8"/><path d="M76 82h32M76 88h32" stroke-width=".6"/>',GOLD)+g('<path d="M140 14v14"/><ellipse cx="140" cy="44" rx="14" ry="16"/><path d="M134 28h12M134 60h12M140 60v12M137 72l3 8 3-8M132 31c-4 8-4 18 0 26M148 31c4 8 4 18 0 26" stroke-width=".9"/>','#9b2a22'),
lantern:g('<path d="M30 112c2-30 0-60 4-96M36 60c10-6 22-8 34-6M34 40c-8-4-14-4-20 0M170 112c-2-30 0-60-4-96M164 50c-12-4-24-4-36 2M166 34c8-4 14-4 20 0M60 112c1-12 1-22 3-30M140 112c-1-12-1-22-3-30"/><path d="M80 104c6 4 34 4 40 0M84 104c0 6 6 8 16 8s16-2 16-8"/><circle cx="94" cy="102" r="3" stroke-width=".7"/><circle cx="104" cy="101" r="3" stroke-width=".7"/>')+g('<path d="M50 56v8M116 52v8M148 40v8M64 30v6"/><ellipse cx="50" cy="70" rx="5" ry="6"/><ellipse cx="116" cy="66" rx="5" ry="6"/><ellipse cx="148" cy="54" rx="5" ry="6"/><ellipse cx="64" cy="41" rx="4" ry="5"/>',GOLD,.9),
'520':g('<path d="M64 112L132 26"/><path d="M132 26c4-6 12-8 16-4 3 3 1 8-4 8"/><path d="M128 31l6 3" stroke-width="2.4"/><path d="M62 112l2 4"/>')+g('<path d="M84 56c-6 0-9 5-6 9 3 3 9 3 10-2 1-4-3-6-5-4"/><path d="M78 64c-4 4-2 12 4 13 7 1 12-4 11-10M80 76c-4 10-10 22-18 30M74 92c-8-2-14 2-14 6 6 1 11-1 14-6z"/>','#7a2230'),
qixi:g('<path d="M10 112L44 20h112l34 92M44 20l20 92M156 20l-20 92M100 20v92M27 66h146" stroke-width=".7"/>')+g('<path d="M50 34c30 20 70 28 110 30" stroke-dasharray="1 4" stroke-width="1.6"/><path d="M70 44l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM134 52l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',GOLD,.9)+g('<path d="M96 92c4-4 10-4 14 0l12-4-10 6c0 4-4 6-8 6l-8 6 4-8c-2-1-4-3-4-6z"/>'),
mid:g('<circle cx="134" cy="38" r="20"/><path d="M126 30a4 4 0 1 0 1 0M140 44a3 3 0 1 0 1 0" stroke-width=".6"/>',GOLD)+g('<path d="M30 112V70h60v42M30 84h60M44 70V58h32v12M52 96h16"/><path d="M96 112c0-10-4-18-2-30 2 12 8 20 6 30M110 112c0-8-6-16-4-26 3 10 10 18 8 26M150 112c0-12-6-22-4-34 3 12 10 22 8 34M170 112c0-8-4-14-3-22 3 8 7 14 6 22" stroke-width=".9"/><path d="M14 112h176"/>'),
xmas:g('<path d="M100 22l-24 30h12l-20 26h14l-22 28h80l-22-28h14l-20-26h12z"/><path d="M96 106v8h8v-8"/><path d="M84 72l6 2M110 60l6-2M78 94l8 2M114 92l8-2" stroke-width=".7"/>')+g('<path d="M100 8l2.6 6.4 6.9.4-5.3 4.4 1.7 6.7L100 22.3 94.1 26l1.7-6.7-5.3-4.4 6.9-.4z"/><circle cx="92" cy="66" r="1.8"/><circle cx="108" cy="80" r="1.8"/><circle cx="96" cy="94" r="1.8"/><circle cx="104" cy="50" r="1.5"/>',GOLD,.9)+g('<path d="M150 114L166 46c1-6 8-8 12-4 2 3 0 6-4 5"/><path d="M164 52l6 2" stroke-width="2.2"/>'),
bd:g('<rect x="70" y="70" width="60" height="34" rx="3"/><path d="M70 82c10 6 20-6 30 0s20-6 30 0M60 108h80"/><path d="M100 70V54"/>')+g('<path d="M100 52c-4-4-2-10 0-14 2 4 4 10 0 14z"/>',GOLD)+g('<ellipse cx="160" cy="88" rx="10" ry="13"/><ellipse cx="160" cy="88" rx="7" ry="10" stroke-width=".6"/><path d="M160 75v-6c0-6 8-10 14-8" stroke-dasharray="1.5 2" stroke-width=".8"/>','#6b6f78')
};
const CAP={ny:'零点的怀表。那一刻我在看你，不在看它。',val:'白玫瑰。你嫌红的俗。',spring:'红封，和你说的那种灯笼。',lantern:'林子里挂了一百二十盏灯。',520:'手杖靠在门口，今天不用它。',qixi:'花房的玻璃顶。两颗星，我让人标出来了。',mid:'庄园上空的月亮。',xmas:'今年的树。还有我的手杖。',bd:'一支蜡烛，一只旧吊坠。'};
const css=`#lw{position:fixed;inset:0;z-index:40;background:radial-gradient(ellipse at 50% 30%,#1b1a18,#08090b 70%);overflow-y:auto;display:none;-webkit-overflow-scrolling:touch}
#lw.on{display:block}
#lw .in{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:70px 18px 40px}
#lw .cl{position:fixed;right:14px;top:calc(14px + env(safe-area-inset-top));width:40px;height:40px;border-radius:50%;border:1px solid rgba(216,180,106,.45);background:rgba(10,11,13,.7);color:#d8b46a;font-size:20px;z-index:2}
#lw .bk2{position:fixed;left:14px;top:calc(14px + env(safe-area-inset-top));height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(216,180,106,.45);background:rgba(10,11,13,.7);color:#d8b46a;font-size:13px;letter-spacing:.15em;z-index:2}
#lw .tt{text-align:center;color:#e8dcc2;margin-bottom:22px}
#lw .tt b{display:block;font-size:19px;font-weight:500;letter-spacing:.4em}
#lw .tt em{display:block;font-family:Georgia,serif;font-size:12px;color:#a8946c;letter-spacing:.18em;margin-top:6px}
.lv{position:relative;width:100%;max-width:340px;aspect-ratio:1.55;background:linear-gradient(160deg,#fbf8f1,#efe8da);border-radius:4px;box-shadow:0 14px 40px rgba(0,0,0,.55);overflow:hidden}
.lv::before{content:"";position:absolute;inset:7px;border:.6px solid rgba(168,132,63,.55);border-radius:2px}
.lv .fp{position:absolute;left:0;right:0;top:0;height:54%;background:linear-gradient(180deg,#f6f1e6,#e9e1cf);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .6s ease;z-index:2}
.lv .fp::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom right,transparent 49.6%,rgba(168,132,63,.5) 50%,transparent 50.6%),linear-gradient(to bottom left,transparent 49.6%,rgba(168,132,63,.5) 50%,transparent 50.6%)}
.lv .em{position:absolute;left:16px;top:14px;z-index:3;font-family:Georgia,serif;font-size:10px;letter-spacing:.3em;color:#7d6f55}
.lv .to{position:absolute;left:0;right:0;bottom:14px;text-align:center;z-index:3;color:#3b3329}
.lv .to b{display:block;font-size:15px;letter-spacing:.35em;font-weight:500}
.lv .to small{display:block;font-family:Georgia,serif;font-size:10px;color:#8b7d62;letter-spacing:.2em;margin-top:4px}
.lv .sl{position:absolute;left:50%;top:54%;width:58px;height:58px;transform:translate(-50%,-50%);border-radius:50%;z-index:4;border:0;box-shadow:0 3px 6px rgba(0,0,0,.35),inset 0 0 0 4px rgba(0,0,0,.12);font-family:Georgia,serif;font-style:italic;font-size:24px;color:rgba(255,230,210,.55);transition:transform .4s,opacity .4s}
.lv.op .sl{transform:translate(-50%,-50%) scale(1.3);opacity:0}.lv.op .fp{transform:scaleY(-1)}
#lw .hint{color:#8b7d62;font-size:12px;letter-spacing:.25em;margin-top:18px}
.lp{display:none;width:100%;max-width:370px;background:linear-gradient(170deg,#fdfbf6,#f3ede0);color:#2a2520;padding:30px 24px 22px;border-radius:3px;position:relative;box-shadow:0 18px 50px rgba(0,0,0,.6);animation:up .7s ease}
@keyframes up{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
.lp::before{content:"";position:absolute;inset:9px;border:.6px solid rgba(168,132,63,.5);pointer-events:none}
.lp .hd{display:flex;align-items:center;gap:10px;border-bottom:.6px solid rgba(168,132,63,.6);padding-bottom:10px;margin-bottom:16px}
.lp .hd i{width:30px;height:30px;border-radius:50%;flex:none;box-shadow:0 1px 2px rgba(0,0,0,.3);font-family:Georgia,serif;font-size:14px;color:rgba(255,230,210,.6);display:flex;align-items:center;justify-content:center}
.lp .hd b{display:block;font-family:Georgia,serif;font-weight:400;font-size:12px;letter-spacing:.38em;color:#3b3329}
.lp .hd small{display:block;font-size:10px;letter-spacing:.2em;color:#8b7d62;margin-top:3px}
.lp h3{font-size:16px;font-weight:600;letter-spacing:.2em;margin-bottom:12px;color:#1d1a16}
.lp h3 span{border-bottom:1px dashed #a8946c}
.lp figure{margin:4px 0 16px;text-align:center}
.lp figure svg{width:100%;max-width:300px;height:auto;display:block;margin:0 auto}
.lp figcaption{font-size:12px;color:#7d6f55;letter-spacing:.08em;margin-top:6px}
.lp p{font-size:15px;line-height:2;margin-bottom:8px;text-indent:2em;color:#2a2520}
.lp .ps{text-indent:0;font-size:13.5px;color:#4a4134;margin-top:12px;line-height:1.9}
.lp .ft{display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px;border-top:.6px solid rgba(168,132,63,.5);padding-top:10px}
.lp .ft span{font-family:Georgia,serif;font-size:10.5px;color:#7d6f55;letter-spacing:.06em}
.lp .ft b{font-family:"Snell Roundhand","Brush Script MT",Georgia,serif;font-style:italic;font-weight:400;font-size:23px;color:#1d1a16}
.lb{width:100%;max-width:360px;display:flex;flex-direction:column;gap:10px}
.li{display:flex;align-items:center;gap:14px;background:linear-gradient(160deg,#fbf8f1,#efe8da);border-radius:3px;padding:12px 14px;position:relative;box-shadow:0 6px 16px rgba(0,0,0,.45);cursor:pointer}
.li::before{content:"";position:absolute;inset:5px;border:.5px solid rgba(168,132,63,.5);pointer-events:none}
.li i{width:36px;height:36px;border-radius:50%;flex:none;box-shadow:0 2px 3px rgba(0,0,0,.3);font-family:Georgia,serif;font-style:italic;font-size:15px;color:rgba(255,230,210,.6);display:flex;align-items:center;justify-content:center}
.li .t{flex:1}.li .t b{font-size:16px;letter-spacing:.25em;color:#2a2520;font-weight:600}.li .t em{font-family:Georgia,serif;font-size:11px;color:#8b7d62;margin-left:8px}
.li .t div{font-size:12px;color:#6b5e48;margin-top:4px;letter-spacing:.05em}
.li.lk{background:linear-gradient(160deg,#2a2722,#1c1a17)}.li.lk .t b{color:#cfc3a6}.li.lk .t div{color:#a8946c}.li.lk i{filter:grayscale(.6) brightness(.7)}
.li.nw::after{content:"新";position:absolute;right:10px;top:8px;font-size:10px;color:#fff;background:#7a1c1c;padding:0 5px;border-radius:2px}
#lw .set{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:20px;font-size:13px;color:#a8946c}
#lw .set input{background:#0b0c0e;border:1px solid #3a342a;color:#e8dcc2;padding:6px 8px;font-size:13px}
#lw .set button{background:none;border:1px solid #b89c62;color:#d8b46a;padding:6px 12px;font-size:13px}`;
const st0=document.createElement('style');st0.textContent=css;document.head.appendChild(st0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const seal=c=>'background:radial-gradient(circle at 38% 32%,'+c+'aa,'+c+' 62%,#000 140%)';
function shell(inner,back){lw.innerHTML='<button class="cl" aria-label="关闭">×</button>'+(back?'<button class="bk2">‹ 信匣</button>':'')+'<div class="in">'+inner+'</div>';lw.querySelector('.cl').onclick=()=>lw.classList.remove('on');if(back)lw.querySelector('.bk2').onclick=window.openBox;lw.classList.add('on');lw.scrollTop=0}
window.openBox=function(){const R=window.RAY;let h='<div class="tt"><b>信匣</b><em>Lettres d’Augustine</em></div><div class="lb">';
for(const L of R.LET){const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let line;
if(f.ok)line=f.date+' · 已寄达';else if(!f.date)line='在下面填上你的生日';else{const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);line=f.date+' 寄达 · 还有 '+dd+' 天'}
h+='<div class="li'+(f.ok?'':' lk')+(f.ok&&!seen?' nw':'')+'" data-k="'+L.k+'"><i style="'+seal(L.c)+'">A</i><div class="t"><b>'+L.n+'</b><em>'+L.en+'</em><div>'+line+'</div></div></div>'}
h+='</div><div class="set">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">保存</button></div>';
shell(h,false);
lw.querySelectorAll('.li').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.t div'),o=d.textContent;d.textContent=L.k==='bd'&&!R.st.bd?'先在下面填你的生日':'还没到日子，那天他会寄来';setTimeout(()=>d.textContent=o,1800);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY;R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'你');
const h='<div class="tt"><b>'+L.n+'</b><em>'+L.en+'</em></div>'
+'<div class="lv" id="lv"><div class="fp"></div><div class="em">AUGUSTINE</div><button class="sl" style="'+seal(L.c)+'">A</button><div class="to"><b>致 '+nm+'</b><small>Domaine Augustine · '+date+'</small></div></div><div class="hint" id="lh">轻点火漆，拆开</div>'
+'<div class="lp" id="lp"><div class="hd"><i style="'+seal(L.c)+'">A</i><div><b>AUGUSTINE</b><small>'+L.n+' · '+L.en+'</small></div></div>'
+'<h3>致 <span id="nm">'+nm+'</span>：</h3><figure><svg viewBox="0 0 200 120">'+ART[L.k]+'</svg><figcaption>'+CAP[L.k]+'</figcaption></figure>'
+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p>'
+'<div class="ft"><span>Domaine Augustine<br>'+R.frD(date)+'</span><b>Raymond</b></div></div>';
shell(h,true);const lv=lw.querySelector('#lv');
lv.onclick=()=>{lv.classList.add('op');setTimeout(()=>{lv.style.display='none';lw.querySelector('#lh').style.display='none';lw.querySelector('#lp').style.display='block';lw.scrollTop=0},650)};
lw.querySelector('#nm').onclick=e=>{const v=prompt('他该怎么称呼你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();e.target.textContent=R.st.name||'你'}}};
})();
