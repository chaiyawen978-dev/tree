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
const F='"Noto Serif SC","Source Han Serif SC","Songti SC",serif';
const css=`#lw{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;background:#f3f3f1;font-family:${F};color:#333;-webkit-overflow-scrolling:touch}
#lw.on{display:block}
#lw .in{min-height:100%;padding:76px 20px 40px;display:flex;flex-direction:column;align-items:center}
#lw .tb{position:fixed;left:0;right:0;top:0;height:58px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;background:rgba(243,243,241,.92);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:5}
#lw .tb b{font-weight:500;font-size:17px;letter-spacing:.3em;color:#444;padding-left:.3em}
#lw .tb button{border:0;background:none;font-size:16px;color:#777;font-family:inherit;min-width:52px;height:40px}
.en2{position:relative;width:100%;max-width:340px;aspect-ratio:300/170;filter:drop-shadow(0 6px 14px rgba(0,0,0,.08));perspective:900px}
.en2 svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.en2 .bk{z-index:1}.en2 .cd2{position:absolute;left:5%;right:5%;top:6%;height:88%;background:#fff;border-radius:3px;z-index:2;box-shadow:0 0 0 1px #eee;transition:transform .7s cubic-bezier(.3,.8,.3,1) ;display:flex;flex-direction:column;align-items:center;padding-top:10%;box-sizing:border-box}
.en2 .cd2 b{font-weight:500;font-size:20px;letter-spacing:.25em;color:var(--c)}.en2 .cd2 i{font-style:normal;font-size:12px;color:#aaa;margin-top:4px;letter-spacing:.1em}
.en2 .pk{z-index:3}.en2 .fl{z-index:4;transform-origin:50% 0;transition:transform .55s ease}
.en2 .dot{position:absolute;left:50%;top:55%;width:15%;aspect-ratio:1;transform:translate(-50%,-50%);z-index:5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.12));transition:opacity .25s}
.en2.op .dot{opacity:0}.en2.op .fl{transform:rotateX(180deg)}.en2.op2 .fl{z-index:1}.en2.op2 .cd2{transform:translateY(-62%)}
.it{width:100%;max-width:340px;margin-bottom:30px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.it:active .en2{transform:scale(.98)}
.it .lb{display:flex;justify-content:space-between;align-items:baseline;margin-top:12px;padding:0 4px}
.it .lb b{font-weight:500;font-size:17px;letter-spacing:.2em;color:#333}.it .lb span{font-size:13px;color:#999;letter-spacing:.05em}
.it.lk{opacity:.45}.it .nw{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e05a4f;margin-left:6px;vertical-align:4px}
#lw .bd2{display:flex;gap:8px;align-items:center;justify-content:center;margin:4px 0 6px;font-size:14px;color:#888}
#lw .bd2 input{border:0;border-bottom:1px solid #ccc;background:transparent;font-size:14px;padding:4px;font-family:inherit;color:#444}
#lw .bd2 button{border:0;background:#fff;border-radius:16px;padding:6px 14px;font-family:inherit;color:#555;box-shadow:0 1px 4px rgba(0,0,0,.08)}
#lw .ht{margin-top:22px;font-size:13px;color:#aaa;letter-spacing:.4em}
.lp{display:none;width:100%;max-width:380px;background:linear-gradient(180deg,var(--bg) 0,#fff 320px);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.07);padding:30px 24px 28px;box-sizing:border-box;animation:up .7s ease}
@keyframes up{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
.lp .dc{text-align:center;color:var(--c);letter-spacing:.8em;font-size:12px;opacity:.6;padding-left:.8em}
.lp .hd{text-align:center;margin:10px 0 6px;font-size:26px;font-weight:500;color:var(--c);letter-spacing:.25em;padding-left:.25em}
.lp .dt{text-align:center;font-size:13px;color:#aaa;letter-spacing:.15em;margin-bottom:22px}
.lp img{display:block;width:100%;border-radius:10px}
.lp .cp{text-align:center;font-size:13px;color:#999;margin:10px 0 24px}
.lp .bx{font-size:17px;line-height:2;color:#2b2b2b}
.lp .bx .to2{margin-bottom:4px}.lp .bx .to2 span{border-bottom:1px dashed #bbb}
.lp .bx p{margin:0 0 10px;text-indent:2em}
.lp .bx .ps{text-indent:0;color:#888;font-size:15px;margin-top:16px}
.lp .sg{text-align:right;font-size:17px;line-height:1.9;margin-top:18px;color:#333}.lp .sg small{display:block;font-size:13px;color:#aaa}
.lp .tip2{text-align:center;font-size:12px;color:#bbb;margin-top:22px}`;
const s0=document.createElement('style');s0.textContent=css;document.head.appendChild(s0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const dotD=d=>d.replace(/-/g,'.');
const SVG=(c,inner)=>'<svg class="'+c+'" viewBox="0 0 300 170" preserveAspectRatio="none">'+inner+'</svg>';
function env(L,date){const t=T[L.k];return '<div class="en2" style="--c:'+t.c+'">'
+SVG('bk','<rect x="0" y="0" width="300" height="170" rx="4" fill="#f1f1ef"/>')
+'<div class="cd2"><b>'+t.w+'</b><i>'+(date?dotD(date):'')+'</i></div>'
+SVG('pk','<defs><filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-opacity=".10"/></filter></defs><path d="M0,4 Q0,0 4,0 L150,100 L296,0 Q300,0 300,4 V166 Q300,170 296,170 H4 Q0,170 0,166 Z" fill="#fff"/><path d="M8,164 L122,96 M292,164 L178,96" stroke="#e9e9e7" stroke-width="1" fill="none"/><path d="M0,166 L118,98 Q150,80 182,98 L300,166" fill="none" stroke="#f0f0ee" stroke-width=".8"/>')
+SVG('fl','<path d="M2,1 Q4,0 8,0 H292 Q296,0 298,1 L162,93 Q150,101 138,93 Z" fill="#fff" filter="url(#sh)"/><path d="M2,1 L138,93 Q150,101 162,93 L298,1" fill="none" stroke="#ececea" stroke-width=".8"/>')
+'<div class="dot"><svg viewBox="0 0 44 44" width="100%" height="100%"><circle cx="22" cy="22" r="21" fill="#fff" stroke="#ececea"/><ellipse cx="16.5" cy="12" rx="3.4" ry="7.5" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><ellipse cx="27.5" cy="12" rx="3.4" ry="7.5" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><ellipse cx="22" cy="26.5" rx="10" ry="8.3" fill="#fff" stroke="#5a4d40" stroke-width="1.3"/><circle cx="18.5" cy="25.5" r="1.2" fill="#3d342b"/><circle cx="25.5" cy="25.5" r="1.2" fill="#3d342b"/><path d="M21 29l1 1 1-1" stroke="#3d342b" fill="none" stroke-width=".9"/><circle cx="15.8" cy="28.6" r="1.7" fill="#f2b8b8" opacity=".75"/><circle cx="28.2" cy="28.6" r="1.7" fill="#f2b8b8" opacity=".75"/></svg></div></div>'}
function shell(inner,back,title){lw.className='on';lw.innerHTML='<div class="tb"><button class="bb">'+(back?'‹ 返回':'')+'</button><b>'+title+'</b><button class="cc">✕</button></div><div class="in">'+inner+'</div>';
lw.querySelector('.cc').onclick=()=>{lw.className=''};if(back)lw.querySelector('.bb').onclick=window.openBox;lw.scrollTop=0}
window.openBox=function(){const R=window.RAY;let h='';
R.LET.forEach(L=>{const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let sub;
if(f.ok)sub=dotD(f.date);else if(!f.date)sub='先填生日';else{const dd=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);sub=dotD(f.date)+' · 还有'+dd+'天'}
h+='<div class="it'+(f.ok?'':' lk')+'" data-k="'+L.k+'">'+env(L,f.date)+'<div class="lb"><b>'+L.n+(f.ok&&!seen?'<i class="nw"></i>':'')+'</b><span>'+sub+'</span></div></div>'});
h+='<div class="bd2">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">记下</button></div>';
shell(h,false,'信');
lw.querySelectorAll('.it').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.lb span'),o=d.textContent;d.textContent=L.k==='bd'&&!R.st.bd?'先在下面填生日':'还没到，别偷看';setTimeout(()=>d.textContent=o,1600);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY,t=T[L.k];R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'宝宝');
const dc=(t.d+' ').repeat(5);
const h='<div style="height:12vh"></div>'+env(L,date)+'<div class="ht" id="ht">轻点信封</div>'
+'<div class="lp" id="lp" style="--c:'+t.c+';--bg:'+t.bg+'"><div class="dc">'+dc+'</div><div class="hd">'+t.w+'</div><div class="dt">'+dotD(date)+'</div>'
+'<img src="p_'+L.k+'.jpg" alt=""><div class="cp">'+CAP[L.k]+'</div>'
+'<div class="bx"><div class="to2"><span id="nm">'+nm+'</span>：</div>'+L.p.map(x=>'<p>'+x+'</p>').join('')+'<p class="ps">'+L.ps.map(x=>'P.S. '+x).join('<br>')+'</p></div>'
+'<div class="sg">江寂川<small>'+dotD(date)+'</small></div><div class="dc" style="margin-top:18px">'+dc+'</div><div class="tip2">点名字可以改成你想被叫的</div></div>';
shell(h,true,L.n);const e=lw.querySelector('.en2');
e.onclick=()=>{if(e.classList.contains('op'))return;e.classList.add('op');setTimeout(()=>e.classList.add('op2'),330);setTimeout(()=>{e.style.transition='opacity .4s';e.style.opacity=0},1250);
setTimeout(()=>{e.parentNode.firstChild.style.display='none';e.style.display='none';lw.querySelector('#ht').style.display='none';lw.querySelector('#lp').style.display='block';lw.scrollTop=0},1650)};
lw.querySelector('#nm').onclick=ev=>{const v=prompt('他该怎么叫你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();ev.target.textContent=R.st.name||'宝宝'}}};
})();
