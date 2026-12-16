// Jiang letters v4: school-days post envelopes (红框邮编 + 邮票 + 邮戳), festival-themed letter paper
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
const F='"Songti SC","Noto Serif SC","Source Han Serif SC","SimSun",serif';
const css=`#lw{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;background:#f2efe9;font-family:${F};color:#333;-webkit-overflow-scrolling:touch}
#lw.on{display:block}
#lw .in{min-height:100%;padding:70px 16px 40px;display:flex;flex-direction:column;align-items:center}
#lw .tb{position:fixed;left:0;right:0;top:0;height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:rgba(242,239,233,.94);z-index:3;border-bottom:1px solid #e2ddd3}
#lw .tb b{font-weight:500;font-size:18px;letter-spacing:.2em;color:#444}
#lw .tb button{border:0;background:none;font-size:17px;color:#666;font-family:inherit;min-width:44px;height:40px}
.ev{position:relative;width:100%;max-width:380px;aspect-ratio:1.9;background:#fff;border-radius:3px;box-shadow:0 2px 8px rgba(0,0,0,.08);margin-bottom:16px;padding:12px 14px;cursor:pointer;box-sizing:border-box}
.ev:active{transform:scale(.985)}
.ev .pc{display:flex;gap:4px}.ev .pc i{width:20px;height:24px;border:1.5px solid #d9534f;display:block;box-sizing:border-box;font-style:normal;font-size:15px;line-height:21px;text-align:center;color:#555}
.ev .st{position:absolute;right:14px;top:12px;width:52px;height:62px;background:#fff;padding:3px;box-sizing:border-box;box-shadow:0 0 0 1px #ddd;background-image:radial-gradient(circle at 50% 0,#f2efe9 2px,transparent 2.5px),radial-gradient(circle at 50% 100%,#f2efe9 2px,transparent 2.5px);background-size:8px 100%;}
.ev .st div{width:100%;height:100%;background:var(--c);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:24px}
.ev .st small{font-size:9px;letter-spacing:.1em;margin-top:2px}
.ev .pm{position:absolute;right:46px;top:34px;width:56px;height:56px;border:1.5px solid rgba(60,60,60,.45);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9px;color:rgba(60,60,60,.6);transform:rotate(-12deg);line-height:1.3;background:transparent}
.ev .to{position:absolute;left:18px;right:100px;top:52%;font-size:19px;border-bottom:1px solid #ccc;padding-bottom:3px;color:#222}
.ev .fr{position:absolute;right:16px;bottom:12px;font-size:13px;color:#888;text-align:right;line-height:1.5}
.ev .fn{position:absolute;left:18px;bottom:12px;font-size:15px;color:var(--c);letter-spacing:.15em}
.ev.lk{opacity:.5}.ev.lk .st div{background:#bbb}
.ev .nw{position:absolute;left:-4px;top:-4px;width:10px;height:10px;border-radius:50%;background:#d9534f}
#lw .bd2{display:flex;gap:8px;align-items:center;justify-content:center;margin:10px 0 6px;font-size:15px;color:#666}
#lw .bd2 input{border:0;border-bottom:1px solid #aaa;background:transparent;font-size:15px;padding:4px;font-family:inherit}
#lw .bd2 button{border:1px solid #aaa;background:#fff;border-radius:14px;padding:4px 12px;font-family:inherit}
/* open */
.oe{width:100%;max-width:380px;margin-top:40px;transition:transform .7s,opacity .7s}
.oe.go{transform:translateY(60px) scale(.96);opacity:0}
#lw .ht{margin-top:18px;font-size:15px;color:#999;letter-spacing:.3em}
.lp{display:none;width:100%;max-width:380px;background:var(--bg);border-radius:3px;box-shadow:0 6px 20px rgba(0,0,0,.1);padding:20px 22px 24px;box-sizing:border-box;animation:up .7s ease;position:relative;border-top:6px solid var(--c)}
@keyframes up{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
.lp .dc{text-align:center;color:var(--c);letter-spacing:.6em;font-size:14px;opacity:.75}
.lp .hd{text-align:center;margin:8px 0 4px;font-size:24px;color:var(--c);letter-spacing:.2em}
.lp .dt{text-align:center;font-size:14px;color:#999;margin-bottom:14px}
.lp img{display:block;width:100%;border-radius:4px;margin-bottom:6px}
.lp .cp{text-align:center;font-size:14px;color:#888;margin-bottom:14px}
.lp .bx{background-image:repeating-linear-gradient(180deg,transparent 0 33px,var(--ln) 33px 34px);line-height:34px;font-size:18px;color:#2a2a2a}
.lp .bx .to2 span{border-bottom:1px dashed #aaa}
.lp .bx p{margin:0;text-indent:2em}
.lp .bx .ps{text-indent:0;color:#666;font-size:16px}
.lp .sg{text-align:right;font-size:18px;line-height:34px;margin-top:4px}
.lp .tip2{text-align:center;font-size:12px;color:#aaa;margin-top:12px}`;
const s0=document.createElement('style');s0.textContent=css;document.head.appendChild(s0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const dotD=d=>d.replace(/-/g,'.');
function env(L,f,extra){const t=T[L.k],dt=f.date?dotD(f.date):'—';const R=window.RAY;const nm=R.esc(R.st.name||'宝宝');
return '<div class="ev'+(extra||'')+'" data-k="'+L.k+'" style="--c:'+t.c+'"><div class="pc"><i>2</i><i>0</i><i>0</i><i>1</i><i>2</i><i>4</i></div>'
+'<div class="pm"><span>清溪</span><span>'+dt+'</span></div><div class="st"><div>'+t.s+'<small>'+L.n+'</small></div></div>'
+'<div class="to">'+nm+' 收</div><div class="fn">'+L.n+'</div><div class="fr">云河公馆 B座24楼<br>江寂川 寄</div></div>'}
function shell(inner,back,title){lw.className='on';lw.innerHTML='<div class="tb"><button class="bb">'+(back?'‹ 返回':'')+'</button><b>'+title+'</b><button class="cc">✕</button></div><div class="in">'+inner+'</div>';
lw.querySelector('.cc').onclick=()=>{lw.className=''};if(back)lw.querySelector('.bb').onclick=window.openBox;lw.scrollTop=0}
window.openBox=function(){const R=window.RAY;let h='';
R.LET.forEach(L=>{const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let e=env(L,f,f.ok?'':' lk');h+=e.replace('<div class="pc">',(f.ok&&!seen?'<span class="nw"></span>':'')+'<div class="pc">')});
h+='<div class="bd2">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">记下</button></div>';
shell(h,false,'信');
lw.querySelectorAll('.ev').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.fn'),o=d.textContent;
let m='还没到';if(L.k==='bd'&&!R.st.bd)m='先在下面填生日';else if(f.date){const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);m=dotD(f.date)+' · 还有'+dd+'天'}
d.textContent=m;setTimeout(()=>d.textContent=o,1800);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY,t=T[L.k];R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'宝宝');
const ln=t.c+'33';
const h='<div class="oe" id="oe">'+env(L,{date})+'</div><div class="ht" id="ht">轻点拆开</div>'
+'<div class="lp" id="lp" style="--c:'+t.c+';--bg:'+t.bg+';--ln:'+ln+'"><div class="dc">'+(t.d+' ').repeat(7)+'</div><div class="hd">'+t.w+'</div><div class="dt">'+dotD(date)+' · '+L.n+'</div>'
+'<img src="p_'+L.k+'.jpg" alt=""><div class="cp">'+CAP[L.k]+'</div>'
+'<div class="bx"><div class="to2"><span id="nm">'+nm+'</span>：</div>'+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p></div>'
+'<div class="sg">江寂川<br>'+dotD(date)+'</div><div class="dc" style="margin-top:10px">'+(t.d+' ').repeat(7)+'</div><div class="tip2">点名字可以改成你想被叫的</div></div>';
shell(h,true,L.n);const oe=lw.querySelector('#oe');
oe.onclick=()=>{oe.classList.add('go');setTimeout(()=>{oe.style.display='none';lw.querySelector('#ht').style.display='none';lw.querySelector('#lp').style.display='block';lw.scrollTop=0},650)};
lw.querySelector('#nm').onclick=e=>{const v=prompt('他该怎么叫你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();e.target.textContent=R.st.name||'宝宝'}}};
})();
