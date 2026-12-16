// Jiang festival letters: fridge door inbox, kraft envelope + washi tape, notebook paper + painted picture
(function(){
const CAP={ny:'零点的桥。两杯热的，一杯是你的。',val:'番茄酱画的什么，你自己看。',spring:'饺子包丑了，红包没包丑。',lantern:'汤圆煮破三个，这碗是好的。',520:'第三次才做成。小兔碗，你的。',qixi:'看不清也没关系，靠着我。',mid:'月亮在桥上面，我在你旁边。',xmas:'两双拖鞋。这里是我们的家。',bd:'奶油抹得不平，不许笑。'};
const KAI='"Kaiti SC","STKaiti","KaiTi","楷体",serif';
const css=`#lw{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;-webkit-overflow-scrolling:touch;font-family:${KAI};color:#3d342b}
#lw.on{display:block}
#lw.fr{background:linear-gradient(90deg,#e7e4dd 0,#f3f1ec 18%,#f7f5f1 50%,#efece6 100%)}
#lw.rm{background:radial-gradient(ellipse at 50% 20%,#fbf6ec,#efe5d3 75%)}
#lw .in{min-height:100%;padding:76px 18px 40px;display:flex;flex-direction:column;align-items:center}
#lw .hd2{position:fixed;left:0;right:0;top:0;height:calc(62px + env(safe-area-inset-top));padding-top:env(safe-area-inset-top);display:flex;align-items:center;justify-content:space-between;padding-left:12px;padding-right:12px;z-index:3;pointer-events:none}
#lw .hd2 button{pointer-events:auto;height:38px;min-width:38px;padding:0 12px;border-radius:19px;border:0;background:rgba(255,255,255,.85);box-shadow:0 2px 8px rgba(80,60,40,.18);color:#6b5a48;font-family:${KAI};font-size:15px}
#lw .fh{position:fixed;right:10px;top:30%;width:8px;height:120px;border-radius:4px;background:linear-gradient(90deg,#cfcac0,#f6f4ef,#c7c1b6);box-shadow:0 2px 6px rgba(0,0,0,.15)}
#lw .ft2{text-align:center;margin-bottom:18px}
#lw .ft2 b{font-size:22px;letter-spacing:.2em;font-weight:500;color:#4a3f34}
#lw .ft2 small{display:block;font-size:13px;color:#9a8a76;margin-top:6px;letter-spacing:.1em}
.fg{width:100%;max-width:380px;display:grid;grid-template-columns:1fr 1fr;gap:26px 16px;padding:6px 4px}
.fe{position:relative;cursor:pointer;transform:rotate(var(--r));transition:transform .2s}
.fe:active{transform:rotate(var(--r)) scale(.97)}
.fe .kv2{aspect-ratio:1.45;border-radius:3px;background:linear-gradient(160deg,#d8b98e,#c49f72);box-shadow:0 6px 12px rgba(90,60,30,.22);position:relative;overflow:hidden}
.fe .kv2::before{content:"";position:absolute;left:0;right:0;top:0;height:52%;background:linear-gradient(180deg,#ceae82,#bf9a6c);clip-path:polygon(0 0,100% 0,50% 100%)}
.fe .kv2::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(35deg,rgba(255,255,255,.04) 0 2px,transparent 2px 6px)}
.fe .mg{position:absolute;left:50%;top:-9px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,var(--m) 55%);box-shadow:0 2px 3px rgba(0,0,0,.3);z-index:2}
.fe .sn{position:absolute;left:8%;right:8%;bottom:-12px;background:#fdf0a8;padding:6px 8px 5px;box-shadow:0 2px 4px rgba(0,0,0,.15);transform:rotate(calc(var(--r) * -1.6));z-index:2}
.fe .sn b{display:block;font-size:17px;font-weight:500;color:#3d342b;letter-spacing:.1em}
.fe .sn i{display:block;font-style:normal;font-size:12px;color:#7a6a56;margin-top:1px}
.fe.lk .kv2{filter:grayscale(.7) brightness(1.08);opacity:.6}.fe.lk .sn{background:#eeeae0}
.fe.nw .mg::after{content:"";position:absolute;right:-3px;top:-3px;width:9px;height:9px;border-radius:50%;background:#d9534f;border:2px solid #fff}
#lw .bd2{display:flex;gap:8px;align-items:center;justify-content:center;margin-top:34px;font-size:14px;color:#7a6a56}
#lw .bd2 input{border:0;border-bottom:1px solid #b9a88f;background:transparent;font-size:14px;padding:4px;color:#3d342b;font-family:inherit}
#lw .bd2 button{border:1px solid #b9a88f;background:#fff;border-radius:14px;padding:4px 12px;font-family:inherit;color:#6b5a48}
/* envelope */
.ke{position:relative;width:100%;max-width:330px;aspect-ratio:1.5;margin-top:30px;transition:transform .6s,opacity .6s}
.ke .bk3{position:absolute;inset:0;border-radius:4px;background:linear-gradient(160deg,#d9bb90,#c29d70);box-shadow:0 14px 30px rgba(90,60,30,.3)}
.ke .bk3::after{content:"";position:absolute;inset:0;border-radius:4px;background:repeating-linear-gradient(35deg,rgba(255,255,255,.05) 0 2px,transparent 2px 6px)}
.ke .fl{position:absolute;left:0;right:0;top:0;height:55%;background:linear-gradient(180deg,#cfae83,#bb966a);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .5s .35s;z-index:3}
.ke .tp{position:absolute;left:50%;top:44%;width:120px;height:30px;margin-left:-60px;background:repeating-linear-gradient(90deg,rgba(236,190,190,.85) 0 8px,rgba(245,215,210,.85) 8px 16px);box-shadow:0 1px 2px rgba(0,0,0,.12);transform:rotate(-4deg);z-index:4;transition:transform .45s,opacity .45s;clip-path:polygon(3% 0,97% 4%,100% 50%,96% 100%,2% 96%,0 50%)}
.ke .bn{position:absolute;left:50%;top:44%;width:44px;height:44px;margin:-8px 0 0 -22px;z-index:5;transition:transform .45s,opacity .45s}
.ke .stk{position:absolute;right:14px;bottom:14px;background:#fdf0a8;padding:6px 12px;box-shadow:0 2px 4px rgba(0,0,0,.15);transform:rotate(3deg);z-index:2;font-size:17px}
.ke .pm{position:absolute;left:14px;bottom:16px;font-size:12px;color:#7d6248;z-index:2;letter-spacing:.05em}
.ke.op .tp{transform:translate(90px,-40px) rotate(28deg);opacity:0}.ke.op .bn{transform:translate(90px,-50px) rotate(30deg);opacity:0}
.ke.op .fl{transform:rotateX(180deg)}
.ke.go{transform:translateY(80px);opacity:0}
#lw .ht{margin-top:22px;font-size:14px;color:#9a8a76;letter-spacing:.2em}
/* paper */
.np{display:none;position:relative;width:100%;max-width:370px;background-color:#fffdf8;background-image:linear-gradient(90deg,transparent 34px,rgba(214,120,120,.45) 34px,rgba(214,120,120,.45) 35.5px,transparent 35.5px),repeating-linear-gradient(180deg,transparent 0 31px,rgba(120,150,190,.28) 31px 32px);background-position:0 0,0 14px;padding:26px 20px 26px 48px;box-shadow:0 12px 30px rgba(90,60,30,.22);border-radius:2px;animation:sl .8s cubic-bezier(.2,.8,.2,1)}
@keyframes sl{from{transform:translateY(120px) rotate(-2deg);opacity:0}to{transform:none;opacity:1}}
.np::before{content:"";position:absolute;left:0;right:0;top:-6px;height:12px;background:radial-gradient(circle at 6px 0,transparent 5px,#fffdf8 5.5px) 0 6px/12px 12px repeat-x}
.np .dt{text-align:right;font-size:14px;color:#8a7a66;line-height:32px}
.np .ph{position:relative;margin:6px auto 18px;width:86%;background:#fff;padding:9px 9px 34px;box-shadow:0 4px 10px rgba(0,0,0,.14);transform:rotate(-2deg)}
.np .ph img{display:block;width:100%;aspect-ratio:1;object-fit:cover}
.np .ph span{position:absolute;left:0;right:0;bottom:7px;text-align:center;font-size:14px;color:#5a4d40}
.np .ph::before,.np .ph::after{content:"";position:absolute;width:62px;height:20px;background:rgba(236,200,170,.75);top:-8px}
.np .ph::before{left:-12px;transform:rotate(-28deg)}.np .ph::after{right:-12px;transform:rotate(28deg)}
.np .to2{font-size:19px;line-height:32px;color:#2f2822}
.np .to2 span{border-bottom:1px dashed #b9a88f}
.np p{font-size:17px;line-height:32px;color:#2f2822;text-indent:2em}
.np .ps2{text-indent:0;font-size:15px;color:#5a4d40;margin-top:0}
.np .sg2{text-align:right;font-size:22px;line-height:40px;margin-top:6px;color:#2f2822}
.np .sg2 svg{width:30px;height:30px;vertical-align:-8px;margin-left:6px}
.np .tip2{text-align:center;font-size:12px;color:#a8998a;margin-top:10px}`;
const s0=document.createElement('style');s0.textContent=css;document.head.appendChild(s0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const BUN='<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#fff" stroke="#e8d5c8" stroke-width="1.5"/><ellipse cx="16" cy="11" rx="3.6" ry="8" fill="#fff" stroke="#6b5a48" stroke-width="1.2"/><ellipse cx="28" cy="11" rx="3.6" ry="8" fill="#fff" stroke="#6b5a48" stroke-width="1.2"/><ellipse cx="22" cy="26" rx="10" ry="8.5" fill="#fff" stroke="#6b5a48" stroke-width="1.2"/><circle cx="18.5" cy="25" r="1.1" fill="#3d342b"/><circle cx="25.5" cy="25" r="1.1" fill="#3d342b"/><path d="M21 28.5l1 1 1-1" stroke="#3d342b" fill="none" stroke-width=".9"/><circle cx="15.5" cy="28" r="1.6" fill="#f2b8b8" opacity=".7"/><circle cx="28.5" cy="28" r="1.6" fill="#f2b8b8" opacity=".7"/></svg>';
const dotD=d=>d.replace(/-/g,'.');
function shell(inner,cls,back){lw.className='on '+cls;lw.innerHTML='<div class="hd2">'+(back?'<button class="bb">‹ 冰箱</button>':'<span></span>')+'<button class="cc">×</button></div>'+(cls==='fr'?'<div class="fh"></div>':'')+'<div class="in">'+inner+'</div>';
lw.querySelector('.cc').onclick=()=>{lw.className=''};if(back)lw.querySelector('.bb').onclick=window.openBox;lw.scrollTop=0}
window.openBox=function(){const R=window.RAY;const rs=[-3,2,-1.5,3,-2,1.5,2.5,-2.5,1];let h='<div class="ft2"><b>贴在冰箱上的信</b><small>到日子了，他就贴一封上来</small></div><div class="fg">';
R.LET.forEach((L,i)=>{const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let line;
if(f.ok)line=dotD(f.date)+' · 能拆了';else if(!f.date)line='先填你的生日';else{const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);line=dotD(f.date)+' · 还有'+dd+'天'}
h+='<div class="fe'+(f.ok?'':' lk')+(f.ok&&!seen?' nw':'')+'" data-k="'+L.k+'" style="--r:'+rs[i]+'deg;--m:'+L.c+'"><div class="mg"></div><div class="kv2"></div><div class="sn"><b>'+L.n+'</b><i>'+line+'</i></div></div>'});
h+='</div><div class="bd2">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">记下</button></div>';
shell(h,'fr',false);
lw.querySelectorAll('.fe').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.sn i'),o=d.textContent;d.textContent=L.k==='bd'&&!R.st.bd?'先在下面填生日':'还没到，别偷看';setTimeout(()=>d.textContent=o,1600);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY;R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'宝宝');
const h='<div class="ke" id="ke"><div class="bk3"></div><div class="fl"></div><div class="tp"></div><div class="bn">'+BUN+'</div><div class="pm">'+L.n+' · '+dotD(date)+'</div><div class="stk">给 '+nm+'</div></div><div class="ht" id="ht">撕开胶带</div>'
+'<div class="np" id="np"><div class="dt">'+dotD(date)+' · '+L.n+'</div><div class="ph"><img src="p_'+L.k+'.jpg" alt=""><span>'+CAP[L.k]+'</span></div>'
+'<div class="to2"><span id="nm">'+nm+'</span>：</div>'+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps2">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p>'
+'<div class="sg2">—— 川'+BUN+'</div><div class="tip2">点名字可以改成你想被叫的</div></div>';
shell(h,'rm',true);const ke=lw.querySelector('#ke');
ke.onclick=()=>{if(ke.classList.contains('op'))return;ke.classList.add('op');setTimeout(()=>ke.classList.add('go'),950);setTimeout(()=>{ke.style.display='none';lw.querySelector('#ht').style.display='none';lw.querySelector('#np').style.display='block';lw.scrollTop=0},1500)};
lw.querySelector('#nm').onclick=e=>{const v=prompt('他该怎么叫你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();e.target.textContent=R.st.name||'宝宝'}}};
})();
