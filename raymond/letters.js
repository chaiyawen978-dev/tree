// Raymond festival letters: archive list -> envelope -> letter (Domaine Augustine style)
(function(){
const LE={
ny:{p:['The first minute of the year, I signed a document in the study. When I looked up, you were asleep on the sofa. You missed the entire countdown.','Every year I do the same thing: file away last year\u2019s accounts, rivals and risks, line by line. This year the sheet had one more line, and I gave it no category. That line is you.','I make no promises for the new year. Only one thing I will certainly do: wherever you want to go, the way will be ready before you arrive. Whoever you don\u2019t want to see, you won\u2019t see again.'],ps:['The fireworks were Gaspard\u2019s. Waking you was not my intention.','The first coffee of the year is made the way you like it.']},
val:{p:['I don\u2019t observe this day. Every year the press office receives a hundred invitations. I answer none.','This year I booked an entire restaurant, then cancelled. You said crowds make you nervous. So dinner is at the estate. I changed the menu three times.','You once asked whether a man like me ever says that word. It isn\u2019t that I can\u2019t. I act first, then speak. So this time, in writing: I love you. No reply needed.'],ps:['The roses are white. No red ones. I know you find them vulgar.','Don\u2019t show this to Gaspard.']},
spring:{p:['I had someone look up your New Year customs: staying up late, red envelopes, dumplings, no sweeping on the first day. No one swept the estate today. The butler is losing his mind.','Fireworks are rare in Europe, so I had Aegis set some off beyond the woods. They executed it with great care, more nervous than on any mission.','The red envelope is inside. Don\u2019t ask about the number. As you would say, it\u2019s a lucky one. Happy New Year. With me, every year can be safe and smooth, and you need fear no one.'],ps:['I made one dumpling. It\u2019s ugly. No photos.','Gifts for your family have already been sent.']},
lantern:{p:['You said today is for sweet dumplings and lanterns. I can\u2019t solve riddles, but I had a hundred and twenty lanterns hung outside the conservatory, each with a riddle beneath it.','I wrote the riddles. Some are difficult. Some have your name as the answer. I want to watch you find them, one by one.','The new year is over. Tomorrow I return to The Spire. But every evening, the car will be there for you on time.'],ps:['Black sesame. I tried one. Too sweet.','The answer to the last lantern is in the left drawer of my desk.']},
'520':{p:['Gaspard told me that today, where you\u2019re from, means \u201cI love you.\u201d Then he laughed for five full minutes.','I don\u2019t believe a date means anything. But every market in Europe is calm today, nothing needs me. So today, I\u2019m yours.','No meetings, no calls, the cane stays at the door. Wherever you want to go, I\u2019ll go. Wherever you want to stay, I\u2019ll stay.'],ps:['The group closed up 5.20% today. \u2026Not my doing.','Truly, it wasn\u2019t.']},
qixi:{p:['I read the story. They meet once a year, with a river between them.','I don\u2019t like it. With me, nothing keeps you on the far bank. No distance, no one, no rule.','If such a river existed, I would buy it and fill it in.'],ps:['The conservatory lights are off tonight. You can see the stars.','The observatory marked the two stars on the glass for you.']},
mid:{p:['You said today is for reunion. After my mother died, I was reunited with no one. The word is foreign to me.','Tonight\u2019s mooncakes were flown in from your hometown, the old shop you mentioned. I ate half. The other half is yours.','The moon is full and you\u2019re beside me. Perhaps this is what you meant by reunion. I think I begin to understand.'],ps:['I opened my mother\u2019s locket today. Once.','No one will disturb the terrace tonight.']},
xmas:{p:['I don\u2019t write letters. The last one in my own hand went to a lawyer: three lines, not one word too many. So if this one is poorly written, you\u2019re not allowed to laugh.','There hasn\u2019t been a tree at the estate in years. Not because no one thought of it. Because no one dared. This year you stood in the conservatory and said a tree was missing, and I said yes. Then I paused. I rarely agree to anything I haven\u2019t assessed.','I analyse everything, give it a name, then manage it. You are the one exception I can\u2019t finish analysing. I\u2019ve tried many times. The conclusion is always the same: I don\u2019t want to manage you. I want to keep you.','No documents tonight, no calls. Aegis has withdrawn beyond the woods. The blanket under the tree is yours, so is the sofa in my study. Tomorrow can wait until tomorrow.'],ps:['I hung my mother\u2019s locket myself, at a height you can reach.','Gaspard\u2019s fox is on the lowest branch. Leave it.','Keep the gloves. It\u2019s cold outside.']},
bd:{p:['Another year older today. I\u2019ve had many things prepared, but I wanted to write this first. Everything else can be bought. This can\u2019t.','The year you were born, I was closing my first acquisition. We missed many years. It doesn\u2019t matter. Every year from now on, I\u2019m here.','Happy birthday. You may ask for anything. I mean anything.'],ps:['The cake is your favourite. Not too much cream.','Your gift is in the conservatory. Open it yourself.','Gaspard\u2019s gift, you may throw away.']}};
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const css=`#lw{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;-webkit-overflow-scrolling:touch;color:#e8dcc2;
background:radial-gradient(ellipse at 20% 0%,rgba(60,52,40,.35),transparent 55%),radial-gradient(ellipse at 90% 80%,rgba(40,36,30,.35),transparent 60%),repeating-linear-gradient(115deg,rgba(255,255,255,.012) 0 3px,transparent 3px 9px),#0b0b0c}
#lw.on{display:block;animation:lwi .45s ease}@keyframes lwi{from{opacity:0}}
#lw .in{min-height:100%;display:flex;flex-direction:column;align-items:center;padding:calc(84px + env(safe-area-inset-top)) 16px 36px;box-sizing:border-box}
#lw .tb{position:fixed;left:0;right:0;top:0;padding:calc(14px + env(safe-area-inset-top)) 16px 0;display:flex;justify-content:space-between;align-items:center;z-index:3;pointer-events:none}
#lw .tb>*{pointer-events:auto}
#lw .pill{height:40px;padding:0 18px 0 14px;border-radius:20px;border:.6px solid rgba(216,180,106,.6);background:rgba(10,10,11,.6);color:#e9dcbc;font-size:14px;letter-spacing:.18em;font-family:inherit}
#lw .pill b{color:#d8b46a;font-weight:400;margin-right:10px}
#lw .ci{width:42px;height:42px;border-radius:50%;border:.6px solid rgba(216,180,106,.6);background:rgba(10,10,11,.6);color:#d8b46a;font-size:18px;display:flex;align-items:center;justify-content:center}
#lw .ci svg{width:20px;height:20px;fill:none;stroke:#d8b46a;stroke-width:1.1}
#lw .bare{border:0;background:none;color:#e9dcbc;font-size:15px;letter-spacing:.2em;font-family:inherit;height:40px}
#lw .bare b{font-weight:300;font-size:22px;margin-right:12px;color:#d8c9a6}
.ah{text-align:center;margin-bottom:22px}
.ah .k{font-family:Georgia,serif;font-size:11px;letter-spacing:.42em;color:#cbbd9c}
.ah h1{font-size:26px;font-weight:500;letter-spacing:.32em;padding-left:.32em;color:#f3e9d2;margin-top:12px}
.ah em{display:block;font-family:Georgia,serif;font-size:15px;letter-spacing:.14em;color:#b89c62;margin-top:10px}
.sep{display:flex;align-items:center;gap:10px;justify-content:center;color:#b89c62;font-size:9px;margin-top:16px}.sep:before,.sep:after{content:"";flex:1;max-width:130px;height:.5px;background:rgba(216,180,106,.45)}
.lb{width:100%;max-width:380px;display:flex;flex-direction:column;gap:9px}
.li{display:flex;align-items:center;min-height:74px;border-radius:3px;padding:0 16px;cursor:pointer;color:#2a2520;box-shadow:0 6px 16px rgba(0,0,0,.5);
background:linear-gradient(170deg,#f4efe4,#e6decd);position:relative}
.li .d{width:44px;text-align:center;font-family:Georgia,serif}.li .d b{display:block;font-size:22px;font-weight:400;color:#1f1b16;line-height:1}.li .d small{display:block;font-size:10.5px;letter-spacing:.12em;color:#6b5e48;margin-top:5px}
.li .v{width:.5px;align-self:stretch;margin:16px 16px;background:rgba(80,68,50,.35)}
.li .t{flex:1}.li .t b{display:block;font-size:18px;letter-spacing:.3em;font-weight:500;color:#1d1a16}.li .t em{display:block;font-family:Georgia,serif;font-size:13px;letter-spacing:.06em;color:#6b5e48;margin-top:4px}
.li .s{font-size:12.5px;letter-spacing:.12em;color:#5b4f3a}.li .s i{font-style:normal;margin-left:12px;font-size:18px;color:#5b4f3a;font-family:Georgia,serif}
.li.lk{background:linear-gradient(170deg,#e6dfd0,#d6cdb9);opacity:.6}
.li.nw .s{color:#7a1c1c}
.ft2{display:flex;align-items:center;gap:12px;margin-top:22px;font-family:Georgia,serif;font-size:10.5px;letter-spacing:.38em;color:#8b7d62}.ft2:before,.ft2:after{content:"";width:60px;height:.5px;background:rgba(216,180,106,.3)}
#lw .set{display:none;gap:8px;align-items:center;justify-content:center;margin:0 0 16px;font-size:13px;color:#a8946c}#lw .set.on{display:flex}
#lw .set input{background:#0b0c0e;border:.6px solid #3a342a;color:#e8dcc2;padding:6px 8px;font-size:13px}
#lw .set button{background:none;border:.6px solid #b89c62;color:#d8b46a;padding:6px 12px;font-size:13px}
.et{text-align:center;margin:18px 0 0}.et .h{display:flex;align-items:center;justify-content:center;gap:22px}.et .h:before,.et .h:after{content:"";width:72px;height:.5px;background:rgba(216,180,106,.45)}
.et b{font-size:28px;font-weight:500;letter-spacing:.5em;padding-left:.5em;color:#f3e9d2}.et em{display:block;font-family:Georgia,serif;font-size:17px;letter-spacing:.16em;color:#b89c62;margin-top:10px}
.ew{position:relative;width:100%;max-width:380px;margin:64px 0 0;perspective:900px}
.lv{position:relative;width:100%;aspect-ratio:1.5;cursor:pointer;z-index:2}
.lv .bd{position:absolute;inset:0;border-radius:2px;background:linear-gradient(165deg,#f3eee4,#e3dbcb);box-shadow:0 22px 44px rgba(0,0,0,.65),0 2px 4px rgba(0,0,0,.4)}
.lv .sd{position:absolute;inset:0;background:linear-gradient(to top right,transparent 49.7%,rgba(120,105,80,.28) 50%,transparent 50.4%),linear-gradient(to top left,transparent 49.7%,rgba(120,105,80,.28) 50%,transparent 50.4%);clip-path:polygon(0 100%,50% 50%,100% 100%)}
.lv .fp{position:absolute;left:0;right:0;top:0;height:58%;transform-origin:50% 0;transition:transform .8s cubic-bezier(.5,0,.3,1);z-index:3;transform-style:preserve-3d}
.lv .fp i{position:absolute;inset:0;background:linear-gradient(175deg,#efe9dd,#e2d9c7);clip-path:polygon(0 0,100% 0,50% 100%);filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))}
.lv .fp i:after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom right,transparent 49.6%,rgba(120,105,80,.35) 50%,transparent 50.4%),linear-gradient(to bottom left,transparent 49.6%,rgba(120,105,80,.35) 50%,transparent 50.4%)}
.lv .em{position:absolute;left:9%;top:11%;z-index:4;font-family:Georgia,serif;font-size:11px;letter-spacing:.36em;color:#4a4134}
.lv .to{position:absolute;left:0;right:0;bottom:8%;text-align:center;z-index:4;color:#2a2520}
.lv .to b{display:block;font-size:19px;letter-spacing:.45em;padding-left:.45em;font-weight:500}.lv .to small{display:block;font-family:Georgia,serif;font-size:11.5px;color:#4a4134;letter-spacing:.14em;margin-top:8px}
.lv .sl{position:absolute;left:50%;top:50%;width:76px;height:76px;transform:translate(-50%,-50%);z-index:5;transition:transform .5s,opacity .5s}
.lv .sl svg{width:100%;height:100%;filter:drop-shadow(0 4px 5px rgba(0,0,0,.45))}
.lv.op .sl{transform:translate(-50%,-50%) scale(1.25) rotate(-12deg);opacity:0}
.lv.op .fp{transform:rotateX(178deg);z-index:1}
.sh{position:absolute;left:6%;right:6%;top:6%;height:84%;background:linear-gradient(170deg,#fbf8f1,#efe8da);border-radius:2px;z-index:1;transition:transform 1s cubic-bezier(.3,0,.2,1) .55s;box-shadow:0 -4px 10px rgba(0,0,0,.15);padding:14% 10% 0}
.sh:before{content:"AUGUSTINE";font-family:Georgia,serif;font-size:9px;letter-spacing:.36em;color:#4a4134}.sh:after{content:"";position:absolute;left:10%;right:10%;top:34%;height:40%;background:repeating-linear-gradient(#0000 0 12px,rgba(80,68,50,.18) 12px 13px)}
.ew.op .sh{transform:translateY(-62%)}
.eh{display:flex;align-items:center;gap:16px;margin-top:64px;font-size:16px;letter-spacing:.2em;color:#cbb88f}.eh:before,.eh:after{content:"";width:70px;height:.5px;background:rgba(216,180,106,.4)}
.lp{display:none;width:100%;max-width:400px;background:linear-gradient(175deg,#f7f3ea,#ece5d6);color:#2a2520;padding:44px 26px 26px;border-radius:2px;position:relative;box-shadow:0 24px 60px rgba(0,0,0,.7);animation:up .8s cubic-bezier(.3,0,.2,1)}
@keyframes up{from{transform:translateY(80px);opacity:0}to{transform:none;opacity:1}}
.lp .k{font-family:Georgia,serif;font-size:13px;letter-spacing:.5em;color:#2a2520}.lp .dt{font-family:Georgia,serif;font-size:12px;letter-spacing:.3em;color:#4a4134;margin-top:8px}
.lp hr{border:0;height:.5px;background:rgba(60,52,40,.45);margin:20px 0 26px}
.lp h3{font-size:21px;font-weight:500;letter-spacing:.3em;margin-bottom:22px;color:#1d1a16}.lp h3 span{border-bottom:1px dashed rgba(120,105,80,.5)}
.lp p{font-size:16px;line-height:2.15;margin-bottom:20px;text-indent:2em;color:#2a2520;text-align:justify}
.lp .pe{font-family:Georgia,"Times New Roman",serif;font-style:italic;text-indent:0;font-size:15px;line-height:1.75;color:#4a4134;margin-bottom:8px;text-align:left}.lp .pse{font-family:Georgia,serif;font-style:italic;color:#5b4f3a;font-size:13.5px}.lp .ps{text-indent:0;font-size:14.5px;color:#2a2520;line-height:2;margin:8px 0 0}
.lp .sg{text-align:right;margin-top:8px;font-family:"Snell Roundhand","Brush Script MT",Georgia,serif;font-style:italic;font-size:26px;color:#1d1a16}`;
const st0=document.createElement('style');st0.textContent=css;document.head.appendChild(st0);
const lw=document.createElement('div');lw.id='lw';document.body.appendChild(lw);
const SEAL='<svg viewBox="0 0 80 80"><defs><radialGradient id="wx" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a4744"/><stop offset=".55" stop-color="#222120"/><stop offset="1" stop-color="#0c0c0c"/></radialGradient></defs><path fill="url(#wx)" d="M40 3c5 0 7 4 11 5s9-1 12 3 1 8 3 12 6 6 6 11-4 7-5 11 1 9-3 12-8 1-12 3-6 6-11 6-7-4-11-5-9 1-12-3-1-8-3-12-6-6-6-11 4-7 5-11-1-9 3-12 8-1 12-3 6-6 11-6z"/><circle cx="40" cy="40" r="23" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2"/><circle cx="40" cy="40" r="22" fill="none" stroke="#6a6662" stroke-opacity=".5" stroke-width=".8"/><text x="40" y="50" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="30" fill="#151413" stroke="#5e5a56" stroke-width=".6">A</text></svg>';
function shell(inner,left,right){lw.innerHTML='<div class="tb">'+left+right+'</div><div class="in">'+inner+'</div>';lw.classList.add('on');lw.scrollTop=0;
const c=lw.querySelector('[data-x]');if(c)c.onclick=()=>lw.classList.remove('on');const b=lw.querySelector('[data-b]');if(b)b.onclick=window.openBox}
const CLOSE='<button class="ci" data-x aria-label="关闭">✕</button>';
window.openBox=function(){const R=window.RAY;
let h='<div class="ah"><div class="k">DOMAINE AUGUSTINE</div><h1>节日信笺</h1><em>Lettres d’Augustine</em><div class="sep">✦</div></div><div class="set" id="set">你的生日 <input type="date" id="bdI" value="'+(R.st.bd||'')+'"><button id="bdS">保存</button></div><div class="lb">';
for(const L of R.LET){const f=R.info(L);const seen=R.st['r_'+L.k]===(f.date||'');let dd='--',mm='',s;
if(f.date){dd=f.date.slice(8,10);mm=MON[+f.date.slice(5,7)-1]}
if(f.ok)s=seen?'已寄达':'新来信';else if(!f.date)s='设定生日';else{const n=Math.ceil((new Date(f.date+'T00:00:00')-new Date(R.ld()+'T00:00:00'))/864e5);s='还有 '+n+' 天'}
h+='<div class="li'+(f.ok?'':' lk')+(f.ok&&!seen?' nw':'')+'" data-k="'+L.k+'"><div class="d"><b>'+dd+'</b><small>'+mm+'</small></div><div class="v"></div><div class="t"><b>'+L.n+'</b><em>'+L.en+'</em></div><div class="s">'+s+'<i>›</i></div></div>'}
h+='</div><div class="ft2">THE ARCHIVE OF AUGUSTINE</div>';
shell(h,'<button class="bare" data-x><b>‹</b>信匣</button>','<button class="ci" id="gear" aria-label="设置"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.2"/></svg></button>');
lw.querySelector('#gear').onclick=()=>lw.querySelector('#set').classList.toggle('on');
lw.querySelectorAll('.li').forEach(el=>el.onclick=()=>{const L=R.LET.find(x=>x.k===el.dataset.k),f=R.info(L);if(!f.ok){const d=el.querySelector('.s'),o=d.innerHTML;d.textContent=L.k==='bd'&&!R.st.bd?'点右上角设定':'那天他会寄来';if(L.k==='bd'&&!R.st.bd)lw.querySelector('#set').classList.add('on');setTimeout(()=>d.innerHTML=o,1800);return}window.readLetter(L,f.date)});
lw.querySelector('#bdS').onclick=()=>{R.st.bd=lw.querySelector('#bdI').value||'';R.save();window.openBox()}};
window.readLetter=function(L,date){const R=window.RAY;R.st['r_'+L.k]=date;R.save();const nm=R.esc(R.st.name||'你');
const h='<div class="et"><div class="h"><b>'+L.n.split('').join('')+'</b></div><em>'+L.en+'</em></div>'
+'<div class="ew" id="ew"><div class="sh"></div><div class="lv" id="lv"><div class="bd"></div><div class="sd"></div><div class="fp"><i></i></div><div class="em">AUGUSTINE</div><div class="sl">'+SEAL+'</div><div class="to"><b>致'+nm+'</b><small>Domaine Augustine · '+date+'</small></div></div></div><div class="eh" id="lh">轻点火漆，拆开</div>'
+'<div class="lp" id="lp"><div class="k">AUGUSTINE</div><div class="dt">'+date+'</div><hr><h3>致 <span id="nm">'+nm+'</span>：</h3>'
+L.p.map((x,i)=>{const e=(LE[L.k]||{p:[]}).p[i];return (e?'<p class="pe">'+e+'</p>':'')+'<p>'+x+'</p>'}).join('')+'<p class="ps">'+L.ps.map((x,i)=>{const e=(LE[L.k]||{ps:[]}).ps[i];return (e?'<span class="pse">P.S. '+e+'</span><br>':'')+'P.S. '+x}).join('<br>')+'</p><hr style="margin:22px 0 12px"><div class="sg">Raymond</div></div>';
shell(h,'<button class="pill" data-b><b>‹</b>信匣</button>',CLOSE);
const lv=lw.querySelector('#lv'),ew=lw.querySelector('#ew');let done=0;
lv.onclick=()=>{if(done)return;done=1;lv.classList.add('op');setTimeout(()=>ew.classList.add('op'),250);
setTimeout(()=>{ew.style.display='none';lw.querySelector('.et').style.display='none';lw.querySelector('#lh').style.display='none';lw.querySelector('.in').style.paddingTop='calc(70px + env(safe-area-inset-top))';lw.querySelector('.tb').firstChild.style.visibility='hidden';lw.querySelector('#lp').style.display='block';lw.scrollTop=0},1900)};
lw.querySelector('#nm').onclick=e=>{const v=prompt('他该怎么称呼你？',R.st.name||'');if(v!=null){R.st.name=v.trim();R.save();e.target.textContent=R.st.name||'你'}}};
})();
