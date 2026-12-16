// Jiang festival letters
(function(){
const INK='#3b3329',GOLD='#a8843f';
const g=(s,c,w)=>'<g fill="none" stroke="'+(c||INK)+'" stroke-width="'+(w||1.1)+'" stroke-linecap="round" stroke-linejoin="round">'+s+'</g>';
const ART={
ny:g('<path d="M14 100h172M44 100V62M156 100V62M44 62c36 28 76 28 112 0M64 100V84M80 100V78M100 100V76M120 100V78M136 100V84" stroke-width=".9"/><path d="M14 108c20-3 40 3 60 0s40-3 60 0 40 3 52 0" stroke-width=".6"/>')+g('<path d="M100 40v-14M100 40l10-10M100 40l14 0M100 40l10 10M100 40l-10 10M100 40l-14 0M100 40l-10-10M100 40v14M150 30v-8M150 30l6-6M150 30h8M150 30l6 6M150 30l-6 6M150 30h-8M150 30l-6-6M150 30v8" stroke-width=".9"/>',GOLD),
val:g('<ellipse cx="100" cy="74" rx="66" ry="30"/><ellipse cx="100" cy="74" rx="58" ry="24" stroke-width=".6"/><path d="M58 76c4-22 30-30 46-30s36 8 40 28c-12 8-74 10-86 2z"/>')+g('<path d="M100 72c-4-6-14-4-12 3 1 5 8 8 12 12 4-4 11-7 12-12 2-7-8-9-12-3z"/>','#a0453a',1.2),
spring:g('<path d="M30 84c0-18 18-30 34-30s34 12 34 30zM36 80c6-4 10 2 14-2s8 2 12-2 8 2 12-2 8 2 12-2" /><path d="M64 54v-4"/><path d="M20 92h90" stroke-width=".7"/>')+g('<rect x="124" y="30" width="44" height="64" rx="3"/><path d="M124 46c14 10 30 10 44 0"/><circle cx="146" cy="56" r="7" stroke-width=".8"/>','#a0453a'),
lantern:g('<path d="M50 70h100c0 22-22 38-50 38S50 92 50 70zM44 70h112"/><circle cx="82" cy="66" r="9"/><circle cx="102" cy="63" r="9"/><circle cx="120" cy="67" r="8"/><path d="M80 44c-4-6 4-10 0-16M100 40c-4-6 4-10 0-16M120 44c-4-6 4-10 0-16" stroke-width=".7"/>')+g('<path d="M160 12v10M172 20v10M184 14v8"/><circle cx="160" cy="26" r="4"/><circle cx="172" cy="34" r="4"/><circle cx="184" cy="26" r="3.5"/>',GOLD,.9),
'520':g('<path d="M44 40c-10 0-16 10-16 26s6 34 16 34 16-12 16-34-6-26-16-26zM30 58c8-6 20-6 28 0"/><path d="M80 40c-10 0-16 10-16 26s6 34 16 34 16-12 16-34-6-26-16-26zM66 58c8-6 20-6 28 0"/><path d="M122 56c-7 0-11 7-11 18s4 24 11 24 11-8 11-24-4-18-11-18zM112 68c6-4 14-4 20 0"/><path d="M150 56c-7 0-11 7-11 18s4 24 11 24 11-8 11-24-4-18-11-18zM140 68c6-4 14-4 20 0"/>'),
qixi:g('<path d="M10 112h180M10 92h180M20 92v20M50 92v20M80 92v20M110 92v20M140 92v20M170 92v20" stroke-width=".8"/>')+g('<path d="M50 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM146 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M60 40c26 14 56 14 80-10" stroke-dasharray="1 4" stroke-width="1.4"/><circle cx="96" cy="20" r="1"/><circle cx="120" cy="52" r="1"/><circle cx="30" cy="56" r="1"/><circle cx="176" cy="48" r="1"/>',GOLD,.9),
mid:g('<circle cx="100" cy="36" r="20"/>',GOLD)+g('<path d="M10 104h180M40 104V74M160 104V74M40 74c36 22 84 22 120 0M70 104V90M100 104V86M130 104V90" stroke-width=".9"/><path d="M60 112c20-3 60-3 80 0" stroke-width=".6"/>'),
xmas:g('<path d="M100 26l-22 28h10L70 78h12L62 104h76l-20-26h12l-18-24h10z"/><path d="M94 104v8h12v-8"/>')+g('<path d="M100 14l2.4 6 6.4.4-5 4 1.6 6.2L100 27.4l-5.4 3.2 1.6-6.2-5-4 6.4-.4z"/>',GOLD,.9)+g('<path d="M84 66c0-4 3-6 3-10 0 4 3 6 3 10M84 66a3 4 0 1 0 6 0" stroke-width=".8"/><circle cx="110" cy="84" r="3.5" fill="'+INK+'"/><path d="M110 78v2" stroke-width=".6"/>')+g('<path d="M150 104c0-10 4-16 10-16s10 6 10 16zM154 88c-2-8 0-14 2-14s3 6 2 14M164 88c0-8 2-14 4-14s2 6 0 14"/>'),
bd:g('<rect x="56" y="64" width="64" height="38" rx="3"/><path d="M56 76c10 6 22-6 32 0s22-6 32 0M46 106h84M88 64V50"/>')+g('<path d="M88 48c-4-4-2-10 0-14 2 4 4 10 0 14z"/>',GOLD)+g('<rect x="140" y="70" width="40" height="28" rx="3"/><circle cx="160" cy="84" r="9"/><circle cx="160" cy="84" r="5" stroke-width=".6"/><path d="M146 70v-4h10v4"/>')
};
const CAP={ny:'零点的桥，和烟花。',val:'蛋包饭，番茄酱画了什么你自己看。',spring:'一盘饺子，一个红包。',lantern:'一碗汤圆，阳台的小灯。',520:'两双拖鞋，一大一小。',qixi:'阳台栏杆，两颗星。',mid:'月亮在大桥上面。',xmas:'一棵树，一只小兔，一颗耳钉。',bd:'蛋糕，和我的相机。'};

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
.lv .sl{position:absolute;left:50%;top:54%;width:58px;height:58px;transform:translate(-50%,-50%);border-radius:50%;z-index:4;border:0;box-shadow:0 3px 6px rgba(0,0,0,.35),inset 0 0 0 4px rgba(0,0,0,.12);font-family:Georgia,serif;font-size:22px;color:rgba(255,240,225,.7);transition:transform .4s,opacity .4s}
.lv.op .sl{transform:translate(-50%,-50%) scale(1.3);opacity:0}.lv.op .fp{transform:scaleY(-1)}
#lw .hint{color:#8b7d62;font-size:12px;letter-spacing:.25em;margin-top:18px}
.lp{display:none;width:100%;max-width:370px;background:linear-gradient(170deg,#fdfbf6,#f3ede0);color:#2a2520;padding:30px 24px 22px;border-radius:3px;position:relative;box-shadow:0 18px 50px rgba(0,0,0,.6);animation:up .7s ease}
@keyframes up{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
.lp::before{content:"";position:absolute;inset:9px;border:.6px solid rgba(168,132,63,.5);pointer-events:none}
.lp .hd{display:flex;align-items:center;gap:10px;border-bottom:.6px solid rgba(168,132,63,.6);padding-bottom:10px;margin-bottom:16px}
.lp .hd i{width:30px;height:30px;border-radius:50%;flex:none;box-shadow:0 1px 2px rgba(0,0,0,.3);font-family:Georgia,serif;font-size:13px;color:rgba(255,240,225,.75);display:flex;align-items:center;justify-content:center}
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
.lp .ft b{font-family:inherit;font-weight:500;letter-spacing:.2em;font-size:18px;color:#1d1a16}
.lb{width:100%;max-width:360px;display:flex;flex-direction:column;gap:10px}
.li{display:flex;align-items:center;gap:14px;background:linear-gradient(160deg,#fbf8f1,#efe8da);border-radius:3px;padding:12px 14px;position:relative;box-shadow:0 6px 16px rgba(0,0,0,.45);cursor:pointer}
.li::before{content:"";position:absolute;inset:5px;border:.5px solid rgba(168,132,63,.5);pointer-events:none}
.li i{width:36px;height:36px;border-radius:50%;flex:none;box-shadow:0 2px 3px rgba(0,0,0,.3);font-family:Georgia,serif;font-size:15px;color:rgba(255,240,225,.75);display:flex;align-items:center;justify-content:center}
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
window.openBox=function(){const R=window.RAY;let h='<div class="tt"><b>信匣</b><em>给宝宝的信</em></div><div class="lb">';
for(const L of R.LET){const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let line;
if(f.ok)line=f.date+' · 已寄达';else if(!f.date)line='在下面填上你的生日';else{const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);line=f.date+' 寄达 · 还有 '+dd+' 天'}
h+='<div class="li'+(f.ok?'':' lk')+(f.ok&&!seen?' nw':'')+'" data-k="'+L.k+'"><i style="'+seal(L.c)+'">川</i><div class="t"><b>'+L.n+'</b><em>'+L.en+'</em><div>'+line+'</div></div></div>'}
h+='</div><div class="set">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">保存</button></div>';
shell(h,false);
lw.querySelectorAll('.li').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.t div'),o=d.textContent;d.textContent=L.k==='bd'&&!R.st.bd?'先在下面填你的生日':'还没到日子，那天他会寄来';setTimeout(()=>d.textContent=o,1800);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY;R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'宝宝');
const h='<div class="tt"><b>'+L.n+'</b><em>'+L.en+'</em></div>'
+'<div class="lv" id="lv"><div class="fp"></div><div class="em">云河公馆 · 24F</div><button class="sl" style="'+seal(L.c)+'">川</button><div class="to"><b>致 '+nm+'</b><small>清溪 · '+date+'</small></div></div><div class="hint" id="lh">轻点火漆，拆开</div>'
+'<div class="lp" id="lp"><div class="hd"><i style="'+seal(L.c)+'">川</i><div><b>江寂川</b><small>'+L.n+' · '+L.en+'</small></div></div>'
+'<h3>致 <span id="nm">'+nm+'</span>：</h3><figure><svg viewBox="0 0 200 120">'+ART[L.k]+'</svg><figcaption>'+CAP[L.k]+'</figcaption></figure>'
+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p>'
+'<div class="ft"><span>云河公馆 B座24楼<br>'+R.frD(date)+'</span><b>江寂川</b></div></div>';
shell(h,true);const lv=lw.querySelector('#lv');
lv.onclick=()=>{lv.classList.add('op');setTimeout(()=>{lv.style.display='none';lw.querySelector('#lh').style.display='none';lw.querySelector('#lp').style.display='block';lw.scrollTop=0},650)};
lw.querySelector('#nm').onclick=e=>{const v=prompt('他该怎么称呼你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();e.target.textContent=R.st.name||'宝宝'}}};
})();
