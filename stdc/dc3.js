// 仿 Discord 手机端「消息」页 · 酒馆欢迎页最近聊天美化 v2
// 酒馆助手脚本。关闭脚本自动还原。
(() => {
  const W = window.parent && window.parent !== window ? window.parent : window;
  const D = W.document;
  const ID = 'dc-msg-style';

  const CSS = `
.welcomePanel.dc{
  --bg:#fbfbfb;--card:#ffffff;--soft:#f2f3f5;--line:#e6e6ea;--pill:#ebebee;
  --ink:#060607;--sub:#5c5e66;--faint:#9a9ca4;
  --blurple:#5865f2;--green:#23a55a;--yellow:#f0b232;--red:#f23f43;--gray:#80848e;
  display:grid!important;grid-template-columns:68px minmax(0,1fr);grid-auto-rows:max-content;column-gap:0;row-gap:0!important;
  position:fixed!important;inset:0!important;z-index:99999!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;
  padding:0!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain;align-content:start;
  background:var(--bg)!important;border:none!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important;opacity:1!important;
  font-family:"gg sans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif!important;color:var(--ink)!important;text-shadow:none!important;
}
.welcomePanel.dc>*:not(.dc-rail){grid-column:2;min-width:0;min-height:min-content}
.welcomePanel.dc *{text-shadow:none!important}

/* 左侧服务器栏 */
.welcomePanel.dc .dc-rail{position:fixed;top:0;left:0;bottom:0;width:68px;z-index:6;height:100vh;height:100dvh;box-sizing:border-box;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;align-items:center;gap:12px;padding:calc(14px + env(safe-area-inset-top)) 0 24px;background:var(--soft);border-right:1px solid var(--line)}
.welcomePanel.dc .dc-rail::-webkit-scrollbar{display:none}
.welcomePanel.dc .dc-rail .ri{position:relative;width:48px;height:48px;flex:0 0 48px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.welcomePanel.dc .dc-rail .ri img,.welcomePanel.dc .dc-rail .home{width:48px;height:48px;border-radius:16px;object-fit:cover;display:block;transition:border-radius .2s}
.welcomePanel.dc .dc-rail .ri:active img{border-radius:24px}
.welcomePanel.dc .dc-rail .home{background:var(--blurple);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px}
.welcomePanel.dc .dc-rail .home::before{content:"";position:absolute;left:-8px;top:8px;width:4px;height:32px;border-radius:0 4px 4px 0;background:var(--ink)}
.welcomePanel.dc .dc-rail .ri.dot::before{content:"";position:absolute;left:-8px;top:20px;width:4px;height:8px;border-radius:0 4px 4px 0;background:var(--ink)}
.welcomePanel.dc .dc-rail .sep{width:30px;height:2px;border-radius:1px;background:var(--line);flex:0 0 2px}
.welcomePanel.dc .dc-rail .bd{position:absolute;right:-4px;bottom:-4px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:var(--red);color:#fff;font-size:11px;font-weight:700;line-height:14px;text-align:center;border:2px solid var(--soft)}

/* 顶部 */
.welcomePanel.dc .welcomeHeaderTitle{position:absolute;top:calc(18px + env(safe-area-inset-top));right:14px;width:auto!important;gap:2px!important;margin:0!important;z-index:2}
.welcomePanel.dc .welcomeHeaderLogo,.welcomePanel.dc .welcomeHeaderVersionDisplay{display:none!important}
.welcomePanel.dc .welcomeHeaderTitle .mes_button{color:var(--faint)!important;opacity:1!important;filter:none!important;padding:4px!important}
.welcomePanel.dc .welcomeHeader{display:none!important}
.welcomePanel.dc .dc-top{padding:calc(16px + env(safe-area-inset-top)) 14px 6px 16px}
.welcomePanel.dc .dc-top h2{margin:0 0 12px;font-size:26px;font-weight:800;color:var(--ink);letter-spacing:.02em;line-height:1.2;border:none;padding:0}
.welcomePanel.dc .dc-bar{display:flex;align-items:center;gap:10px}
.welcomePanel.dc .dc-bar .b{height:40px;border-radius:20px;border:1px solid var(--line);background:var(--soft);color:var(--ink);display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent;box-sizing:border-box}
.welcomePanel.dc .dc-bar .b:active{filter:brightness(.95)}
.welcomePanel.dc .dc-bar .s{width:40px;flex:0 0 40px}
.welcomePanel.dc .dc-bar .f{flex:1}
.welcomePanel.dc .dc-bar .p{width:44px;flex:0 0 44px;border-radius:14px;background:var(--blurple);border-color:var(--blurple);color:#fff;font-size:18px}
.welcomePanel.dc .dc-search{display:none;margin-top:10px}
.welcomePanel.dc.dc-sopen .dc-search{display:block}
.welcomePanel.dc .dc-search input{width:100%;box-sizing:border-box;height:38px;border-radius:12px;border:1px solid var(--line)!important;background:var(--card)!important;color:var(--ink)!important;font:inherit;font-size:15px;padding:0 12px;outline:none;box-shadow:none!important}

/* 动态卡片 */
.welcomePanel.dc .dc-cards{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;min-height:122px;box-sizing:border-box;flex-shrink:0;padding:8px 14px 6px 16px;scrollbar-width:none;scroll-snap-type:x mandatory}
.welcomePanel.dc .dc-cards::-webkit-scrollbar{display:none}
.welcomePanel.dc .dc-card{flex:0 0 78%;width:78%;max-width:320px;min-width:0;min-height:106px;scroll-snap-align:start;display:flex;gap:12px;align-items:center;padding:10px;border-radius:22px;background:var(--soft);border:1px solid var(--line);cursor:pointer;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.welcomePanel.dc .dc-card .cv{width:84px;height:84px;flex:0 0 84px;border-radius:16px;background-size:cover;background-position:center;position:relative;overflow:hidden}
.welcomePanel.dc .dc-card .cv::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(225,236,255,.72),rgba(255,255,255,.35))}
.welcomePanel.dc .dc-card .ci{min-width:0;flex:1;overflow:hidden;padding:2px 0}
.welcomePanel.dc .dc-card .ca{position:relative;width:34px;height:34px;margin-bottom:6px}
.welcomePanel.dc .dc-card .ca img{width:34px;height:34px;border-radius:50%;object-fit:cover}
.welcomePanel.dc .dc-card .cn{line-height:1.35;font-size:16px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.welcomePanel.dc .dc-card .cs{line-height:1.35;font-size:13px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}

/* 列表 */
.welcomePanel.dc .welcomeRecent{padding:4px 8px calc(96px + env(safe-area-inset-bottom)) 8px}
.welcomePanel.dc .recentChatList{gap:2px!important}
.welcomePanel.dc .recentChat{
  border:1px solid transparent!important;border-radius:18px!important;background:transparent!important;box-shadow:none!important;
  padding:9px 8px!important;gap:12px!important;align-items:center!important;transition:background-color .15s,border-color .15s;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none}
.welcomePanel.dc .recentChat:active,.welcomePanel.dc .recentChat.dc-open{background:var(--card)!important;border-color:var(--line)!important}
@media (hover:hover){.welcomePanel.dc .recentChat:hover{background:var(--card)!important;border-color:var(--line)!important}}
.welcomePanel.dc .recentChat .recentChatPinned{display:none!important}
.welcomePanel.dc .recentChat .avatar{position:relative!important;flex:0 0 48px!important;width:48px!important;height:48px!important;margin:0!important;padding:0!important;border:none!important;box-shadow:none!important;background:none!important;align-self:center!important}
.welcomePanel.dc .recentChat .avatar img{width:48px!important;height:48px!important;border-radius:50%!important;object-fit:cover!important;border:none!important;box-shadow:none!important;outline:none!important}

/* 状态点 */
.welcomePanel.dc .st{position:absolute;right:-3px;bottom:-3px;width:19px;height:19px;border-radius:50%;background:var(--bg);display:flex;align-items:center;justify-content:center}
.welcomePanel.dc .recentChat:active .st,.welcomePanel.dc .recentChat.dc-open .st{background:var(--card)}
.welcomePanel.dc .dc-card .st,.welcomePanel.dc .dc-rail .st{background:var(--soft);width:16px;height:16px}
.welcomePanel.dc .st::before{content:"";width:11px;height:11px;border-radius:50%;box-sizing:border-box}
.welcomePanel.dc .dc-card .st::before{width:9px;height:9px}
.welcomePanel.dc .st.off::before{border:3px solid var(--gray)}
.welcomePanel.dc .dc-card .st.off::before{border-width:2.5px}
.welcomePanel.dc .st.on::before{background:var(--green)}
.welcomePanel.dc .st.dnd::before{background:var(--red)}
.welcomePanel.dc .st.dnd::after{content:"";position:absolute;width:6px;height:2px;border-radius:1px;background:#fff}
.welcomePanel.dc .st.idle::before{background:radial-gradient(circle at 22% 22%,transparent 0 40%,var(--yellow) 42%)}

.welcomePanel.dc .recentChatInfo{align-self:center!important;gap:3px;min-width:0}
.welcomePanel.dc .chatNameContainer{align-items:center!important;gap:6px!important;font-size:17px!important;min-width:0}
.welcomePanel.dc .chatName{flex:0 1 auto!important;min-width:0;color:var(--ink)!important;line-height:1.3}
.welcomePanel.dc .chatName span{display:none!important}
.welcomePanel.dc .characterName{font-weight:500!important;color:var(--ink)!important}
.welcomePanel.dc .tag{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border-radius:7px;background:var(--pill);color:var(--ink);font-size:13px;font-weight:700;white-space:nowrap}
.welcomePanel.dc .tag i{color:var(--blurple);font-size:11px}
.welcomePanel.dc .sp{flex:1}
.welcomePanel.dc .tm{flex:0 0 auto;font-size:14px;color:var(--sub);white-space:nowrap;display:flex;align-items:center;gap:5px}
.welcomePanel.dc .tm i{font-size:12px;color:var(--sub);transform:rotate(35deg)}
.welcomePanel.dc .chatDate{display:none!important}
.welcomePanel.dc .chatMessageContainer{font-size:15px!important}
.welcomePanel.dc .chatMessage{color:var(--sub)!important;-webkit-line-clamp:1!important;line-clamp:1!important;line-height:1.35;word-break:break-all}
.welcomePanel.dc .chatStats{display:none!important}

/* 长按操作 */
.welcomePanel.dc .recentChat{position:relative!important}
.welcomePanel.dc .chatActions{display:none!important;position:absolute;right:10px;top:50%;transform:translateY(-50%);gap:4px!important;padding:4px;border-radius:14px;background:var(--card);border:1px solid var(--line);box-shadow:0 6px 18px rgba(0,0,0,.12);z-index:3}
.welcomePanel.dc .recentChat.dc-open .chatActions{display:flex!important}
.welcomePanel.dc .recentChat.dc-open .tm{visibility:hidden}
.welcomePanel.dc .chatActions .menu_button{width:34px;height:34px;min-height:0!important;padding:0!important;margin:0!important;border:none!important;box-shadow:none!important;border-radius:10px!important;background:transparent!important;color:var(--sub)!important;display:flex;align-items:center;justify-content:center;font-size:14px!important;filter:none!important}
.welcomePanel.dc .chatActions .menu_button:active{background:var(--soft)!important}
.welcomePanel.dc .chatActions .pinChat.active{color:var(--blurple)!important}
.welcomePanel.dc .chatActions .deleteChat{color:var(--red)!important}

.welcomePanel.dc .recentChat.hidden{display:none!important}
.welcomePanel.dc.dc-searching .recentChat.hidden{display:flex!important}
.welcomePanel.dc .recentChat.dc-miss{display:none!important}
.welcomePanel.dc.dc-searching .showMoreChats{display:none!important}
.welcomePanel.dc .showMoreChats{background:transparent!important;border:none!important;box-shadow:none!important;color:var(--sub)!important;width:100%;margin:2px 0 0!important;border-radius:12px!important}

/* 底部个人栏 */
.welcomePanel.dc .dc-me{position:fixed;left:78px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:5;margin:0;display:flex;align-items:center;gap:12px;padding:10px 14px 10px 10px;border-radius:24px;background:var(--card);border:1px solid var(--line);box-shadow:0 6px 20px rgba(0,0,0,.08);cursor:pointer;-webkit-tap-highlight-color:transparent}
.welcomePanel.dc .dc-me .ma{position:relative;width:46px;height:46px;flex:0 0 46px}
.welcomePanel.dc .dc-me .ma img,.welcomePanel.dc .dc-me .ma .ph{width:46px;height:46px;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center;background:var(--blurple);color:#fff;font-weight:700;font-size:18px}
.welcomePanel.dc .dc-me .ma .st{background:var(--card)}
.welcomePanel.dc .dc-me .mi{flex:1;min-width:0}
.welcomePanel.dc .dc-me .mn{display:flex;align-items:center;gap:6px;font-size:18px;font-weight:800;color:var(--ink);white-space:nowrap;overflow:hidden}
.welcomePanel.dc .dc-me .mn i{font-size:13px;color:var(--sub)}
.welcomePanel.dc .dc-me .ms{font-size:14px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.welcomePanel.dc .dc-me .bell{font-size:20px;color:var(--sub)}

/* 全屏时隐藏酒馆输入栏等底部元素 */
body.dc-full #form_sheld,body.dc-full #send_form,body.dc-full #movingDivs~#form_sheld{display:none!important}

/* 收起状态：恢复原样标题 */
.welcomePanel.dc.recentHidden{display:flex!important;position:relative!important;inset:auto!important;width:auto!important;height:auto!important;z-index:auto!important;border-radius:14px!important}
.welcomePanel.dc.recentHidden>.dc-rail,.welcomePanel.dc.recentHidden>.dc-top,.welcomePanel.dc.recentHidden>.dc-cards,.welcomePanel.dc.recentHidden>.dc-me{display:none!important}
.welcomePanel.dc.recentHidden .welcomeHeaderTitle{position:static;padding:12px 14px}
.welcomePanel.dc.recentHidden .welcomeHeaderLogo,.welcomePanel.dc.recentHidden .welcomeHeaderVersionDisplay{display:block!important}
`;

  D.getElementById(ID)?.remove();
  const style = D.createElement('style');
  style.id = ID;
  style.textContent = CSS;
  D.head.appendChild(style);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const statusOf = k => { const n = hash(k) % 10; return n < 5 ? 'off' : n < 7 ? 'idle' : n < 9 ? 'on' : 'dnd'; };

  function parseTime(row) {
    const el = row.querySelector('.chatDate');
    const t = (el?.getAttribute('title') || '').replace(/\s+at\s+/i, ' ');
    let d = Date.parse(t);
    if (!isNaN(d)) return d;
    let m = t.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*?(\d{1,2})[:：](\d{2})/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    m = (row.dataset.file || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})\s*@(\d{1,2})h\s*(\d{1,2})m/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    d = Date.parse(el?.textContent?.trim() || '');
    return isNaN(d) ? null : d;
  }
  function rel(ts, fallback) {
    if (!ts) return fallback || '';
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return '刚刚';
    if (s < 3600) return Math.floor(s / 60) + '分钟';
    if (s < 86400) return Math.floor(s / 3600) + '小时';
    if (s < 86400 * 30) return Math.floor(s / 86400) + '天';
    const d = new Date(ts), n = new Date();
    return d.getFullYear() === n.getFullYear() ? (d.getMonth() + 1) + '月' : d.getFullYear() + '/' + (d.getMonth() + 1);
  }
  const rowInfo = r => ({
    row: r,
    name: r.querySelector('.characterName')?.textContent?.trim() || '',
    img: r.querySelector('.avatar img')?.getAttribute('src') || '',
    msg: (r.querySelector('.chatMessage')?.textContent || '').trim(),
    count: +(r.querySelector('.counterBlock small')?.textContent || 0) || 0,
    key: r.dataset.avatar || r.dataset.group || r.querySelector('.characterName')?.textContent || '',
  });

  function enhanceRow(row) {
    if (row.dataset.dc) return;
    row.dataset.dc = '1';
    const info = rowInfo(row);
    const av = row.querySelector('.avatar');
    if (av) av.insertAdjacentHTML('beforeend', `<i class="st ${statusOf(info.key)}"></i>`);
    const box = row.querySelector('.chatNameContainer');
    const nm = row.querySelector('.chatName');
    if (box && nm) {
      const pinned = !!row.querySelector('.recentChatPinned');
      nm.insertAdjacentHTML('afterend',
        (info.count ? `<span class="tag"><i class="fa-solid fa-comment"></i>${info.count}</span>` : '') +
        `<span class="sp"></span><span class="tm">${pinned ? '<i class="fa-solid fa-thumbtack"></i>' : ''}${esc(rel(parseTime(row), row.querySelector('.chatDate')?.textContent?.trim()))}</span>`);
    }
    // 长按 / 右键 打开操作
    let timer = null, fired = false, sx = 0, sy = 0;
    const open = () => {
      fired = true;
      const was = row.classList.contains('dc-open');
      D.querySelectorAll('.welcomePanel.dc .recentChat.dc-open').forEach(r => r.classList.remove('dc-open'));
      if (!was) row.classList.add('dc-open');
      if (W.navigator.vibrate) W.navigator.vibrate(15);
    };
    row.addEventListener('touchstart', e => { fired = false; sx = e.touches[0].clientX; sy = e.touches[0].clientY; timer = setTimeout(open, 450); }, { passive: true });
    row.addEventListener('touchmove', e => { if (Math.abs(e.touches[0].clientX - sx) + Math.abs(e.touches[0].clientY - sy) > 10) clearTimeout(timer); }, { passive: true });
    row.addEventListener('touchend', () => clearTimeout(timer));
    row.addEventListener('mousedown', e => { if (e.button === 0) { fired = false; timer = setTimeout(open, 450); } });
    row.addEventListener('mouseup', () => clearTimeout(timer));
    row.addEventListener('mouseleave', () => clearTimeout(timer));
    row.addEventListener('contextmenu', e => { e.preventDefault(); open(); });
    row.addEventListener('click', e => {
      if (fired && !e.target.closest('.chatActions')) { e.stopPropagation(); e.preventDefault(); fired = false; }
    }, true);
  }

  function build(panel) {
    const rows = [...panel.querySelectorAll('.recentChat')];
    rows.forEach(enhanceRow);
    const infos = rows.map(rowInfo);
    const sig = infos.map(i => i.key + i.count).join('|');
    if (panel.dataset.dcSig === sig && panel.querySelector('.dc-rail')) return;
    panel.dataset.dcSig = sig;
    panel.querySelectorAll(':scope>.dc-rail,:scope>.dc-top,:scope>.dc-cards,:scope>.dc-me').forEach(n => n.remove());

    // 左栏
    const seen = new Set(), rail = [];
    for (const i of infos) { if (i.img && !seen.has(i.img)) { seen.add(i.img); rail.push(i); } if (rail.length >= 9) break; }
    const railEl = D.createElement('div');
    railEl.className = 'dc-rail';
    railEl.innerHTML = `<div class="ri"><div class="home"><i class="fa-solid fa-comment"></i></div></div><div class="sep"></div>` +
      rail.map((i, n) => `<div class="ri${n < 3 ? ' dot' : ''}" data-n="${infos.indexOf(i)}"><img src="${esc(i.img)}" alt="">${i.count && n < 4 ? `<span class="bd">${i.count > 99 ? '99+' : i.count}</span>` : ''}</div>`).join('');
    railEl.addEventListener('click', e => {
      const ri = e.target.closest('.ri[data-n]');
      if (ri) { e.stopPropagation(); infos[+ri.dataset.n]?.row.click(); }
      else if (e.target.closest('.home')) { e.stopPropagation(); panel.querySelector('.dc-cards')?.scrollTo({ left: 0, behavior: 'smooth' }); }
    });
    panel.prepend(railEl);

    // 顶部
    const top = D.createElement('div');
    top.className = 'dc-top';
    top.innerHTML = `<h2>消息</h2><div class="dc-bar"><div class="b s" data-a="search"><i class="fa-solid fa-magnifying-glass"></i></div><div class="b f" data-a="chars"><i class="fa-solid fa-user-plus"></i>添加好友</div><div class="b p" data-a="temp"><i class="fa-solid fa-plus"></i></div></div><div class="dc-search"><input type="search" placeholder="搜索" autocomplete="off"></div>`;
    top.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      e.stopPropagation();
      const a = b.dataset.a;
      if (a === 'search') { panel.classList.toggle('dc-sopen'); if (panel.classList.contains('dc-sopen')) top.querySelector('input').focus(); }
      if (a === 'chars') D.querySelector('#rightNavHolder .drawer-toggle, #rightNavDrawerIcon')?.click();
      if (a === 'temp') panel.querySelector('.openTemporaryChat')?.click();
    });
    const input = top.querySelector('input');
    ['click', 'mousedown', 'touchstart', 'keydown'].forEach(ev => input.addEventListener(ev, e => e.stopPropagation()));
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      panel.classList.toggle('dc-searching', !!q);
      panel.querySelectorAll('.recentChat').forEach(r => {
        const i = rowInfo(r);
        r.classList.toggle('dc-miss', !!q && !(i.name + ' ' + i.msg + ' ' + (r.dataset.file || '')).toLowerCase().includes(q));
      });
    });
    const recent = panel.querySelector('.welcomeRecent');
    recent?.parentNode.insertBefore(top, recent);

    // 动态卡片
    const cards = infos.slice(0, 3);
    if (cards.length) {
      const c = D.createElement('div');
      c.className = 'dc-cards';
      c.innerHTML = cards.map((i, n) => `<div class="dc-card" data-n="${n}"><div class="cv" style="background-image:url('${esc(i.img)}')"></div><div class="ci"><div class="ca"><img src="${esc(i.img)}" alt=""><i class="st ${statusOf(i.key)}"></i></div><div class="cn">${esc(i.name)}</div><div class="cs">${esc(i.msg.replace(/^[.…\s]+/, ''))}</div></div></div>`).join('');
      c.addEventListener('click', e => { const k = e.target.closest('.dc-card'); if (k) { e.stopPropagation(); infos[+k.dataset.n]?.row.click(); } });
      recent?.parentNode.insertBefore(c, recent);
    }

    // 底部个人栏
    let uname = 'You';
    try { uname = W.SillyTavern?.getContext?.()?.name1 || W.name1 || uname; } catch (e) { }
    const uimg = D.querySelector('#user_avatar_block .avatar-container.selected img, #user_avatar_block .avatar.selected img')?.getAttribute('src');
    const me = D.createElement('div');
    me.className = 'dc-me';
    me.innerHTML = `<div class="ma">${uimg ? `<img src="${esc(uimg)}" alt="">` : `<div class="ph">${esc(uname.slice(0, 1))}</div>`}<i class="st on"></i></div><div class="mi"><div class="mn">${esc(uname)}<i class="fa-solid fa-chevron-down"></i></div><div class="ms">在线</div></div><i class="bell fa-solid fa-bell"></i>`;
    me.addEventListener('click', e => { e.stopPropagation(); D.querySelector('#persona-management-button .drawer-toggle')?.click(); });
    panel.appendChild(me);
  }

  const fixed = new Map();
  const PROPS = ['transform', 'filter', 'backdrop-filter', '-webkit-backdrop-filter', 'perspective', 'contain', 'will-change', 'container-type', 'z-index'];
  function freeAncestors(panel) {
    for (let el = panel.parentElement; el && el !== D.documentElement; el = el.parentElement) {
      if (fixed.has(el)) continue;
      const cs = W.getComputedStyle(el);
      const bad = (cs.transform !== 'none') || (cs.filter !== 'none') || ((cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none') || (cs.perspective !== 'none') || /paint|layout|strict|content/.test(cs.contain || '') || /transform|filter|perspective/.test(cs.willChange || '') || ((cs.containerType || 'normal') !== 'normal');
      const z = cs.position !== 'static' && cs.zIndex !== 'auto';
      if (!bad && !z) continue;
      fixed.set(el, PROPS.map(p => [p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]));
      el.style.setProperty('transform', 'none', 'important');
      el.style.setProperty('filter', 'none', 'important');
      el.style.setProperty('backdrop-filter', 'none', 'important');
      el.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
      el.style.setProperty('perspective', 'none', 'important');
      el.style.setProperty('contain', 'none', 'important');
      el.style.setProperty('will-change', 'auto', 'important');
      el.style.setProperty('container-type', 'normal', 'important');
      if (z) el.style.setProperty('z-index', '99999', 'important');
    }
  }
  function restoreAncestors(all) {
    for (const [el, saved] of [...fixed]) {
      if (!all && el.querySelector('.welcomePanel.dc:not(.recentHidden)')) continue;
      saved.forEach(([p, v, pr]) => v ? el.style.setProperty(p, v, pr) : el.style.removeProperty(p));
      fixed.delete(el);
    }
  }
  function enhance() {
    D.querySelectorAll('.welcomePanel').forEach(p => {
      p.classList.add('dc');
      build(p);
      if (!p.classList.contains('recentHidden')) freeAncestors(p);
    });
    restoreAncestors(false);
    D.body.classList.toggle('dc-full', !!D.querySelector('.welcomePanel.dc:not(.recentHidden)'));
  }

  let queued = false;
  const schedule = () => { if (queued) return; queued = true; W.requestAnimationFrame(() => { queued = false; enhance(); }); };
  const obs = new W.MutationObserver(muts => {
    if (muts.some(m => m.type === 'attributes' && m.target.classList?.contains('welcomePanel'))) return schedule();
    if (muts.every(m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && (n.classList?.contains('st') || n.closest?.('.dc-rail,.dc-top,.dc-cards,.dc-me'))))) return;
    schedule();
  });
  obs.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  const closeOpen = e => { if (!e.target.closest?.('.chatActions')) D.querySelectorAll('.welcomePanel.dc .recentChat.dc-open').forEach(r => { if (!r.contains(e.target)) r.classList.remove('dc-open'); }); };
  D.addEventListener('click', closeOpen, true);
  D.addEventListener('touchstart', closeOpen, { capture: true, passive: true });

  enhance();

  function cleanup() {
    obs.disconnect();
    restoreAncestors(true);
    D.body.classList.remove('dc-full');
    D.removeEventListener('click', closeOpen, true);
    D.removeEventListener('touchstart', closeOpen, { capture: true });
    style.remove();
    D.querySelectorAll('.welcomePanel.dc').forEach(p => {
      p.classList.remove('dc', 'dc-searching', 'dc-sopen');
      delete p.dataset.dcSig;
      p.querySelectorAll('.dc-rail,.dc-top,.dc-cards,.dc-me,.st,.tag,.sp,.tm').forEach(n => n.remove());
      p.querySelectorAll('.recentChat').forEach(r => { r.classList.remove('dc-open', 'dc-miss'); delete r.dataset.dc; });
    });
  }
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);
})();

// ===== 第二部分：聊天页顶栏 / 时间 / 连发合并（样式在主题 CSS 里） =====
// 关闭脚本自动还原。
(() => {
  // ===== 可改设置 =====
  const CONFIG = {
    charTag: '',            // 角色名字旁的小标签文字，比如 '爸爸问题'；留空不显示
    userTag: '',            // 你自己名字旁的小标签文字；留空不显示
    tagIcon: 'fa-solid fa-heart', // 标签前的小图标
    groupMinutes: 7,        // 同一人几分钟内连发合并成一组（不重复头像和名字）
  };
  // ====================

  const W = window.parent && window.parent !== window ? window.parent : window;
  const D = W.document;
  const ID = 'dc-chat-style';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const CSS = `
body.dc-chat{--dbg:#fbfbfb;--dcard:#fff;--dsoft:#f2f3f5;--dline:#e6e6ea;--dpill:#ebebee;--dink:#060607;--dsub:#5c5e66;--dfaint:#9a9ca4;--dblurple:#5865f2;--dgray:#80848e}
/* 聊天时隐藏酒馆顶部图标栏，点顶栏名字可展开 */
body.dc-chat.dc-has-chat:not(.dc-topbar){--topBarBlockSize:0px!important}
body.dc-chat.dc-has-chat:not(.dc-topbar) #top-bar,body.dc-chat.dc-has-chat:not(.dc-topbar) #top-settings-holder{display:none!important}
body.dc-chat.dc-has-chat:not(.dc-topbar) #sheld{top:0!important;margin-top:0!important;height:100vh!important;height:100dvh!important;max-height:100dvh!important}
#dc-chat-head{display:none;flex:0 0 auto;align-items:center;gap:6px;height:58px;padding:env(safe-area-inset-top) 6px 0 2px;box-sizing:content-box;background:var(--dbg);border-bottom:1px solid var(--dline);position:relative;z-index:5;font-family:"gg sans","Noto Sans SC","PingFang SC",sans-serif;color:var(--dink)}
body.dc-chat.dc-has-chat #dc-chat-head{display:flex}
body.dc-chat.dc-has-chat.dc-topbar #dc-chat-head{padding-top:0}
#dc-chat-head .hb{width:42px;height:42px;flex:0 0 42px;display:flex;align-items:center;justify-content:center;font-size:21px;color:var(--dsub);cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}
#dc-chat-head .hb:active{background:var(--dsoft)}
#dc-chat-head .back{color:var(--dink);font-size:22px}
#dc-chat-head .who{display:flex;align-items:center;gap:10px;min-width:0;flex:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
#dc-chat-head .ha{position:relative;width:40px;height:40px;flex:0 0 40px}
#dc-chat-head .ha img{width:40px;height:40px;border-radius:50%;object-fit:cover;display:block}
#dc-chat-head .ha i{position:absolute;right:-3px;bottom:-3px;width:17px;height:17px;border-radius:50%;background:var(--dbg);display:flex;align-items:center;justify-content:center}
#dc-chat-head .ha i::before{content:"";width:10px;height:10px;border-radius:50%;box-sizing:border-box;border:2.5px solid var(--dgray)}
#dc-chat-head .hn{font-size:20px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#dc-chat-head .who .fa-chevron-right{font-size:15px;color:var(--dsub);flex:0 0 auto;transition:transform .2s}
body.dc-topbar #dc-chat-head .who .fa-chevron-right{transform:rotate(90deg)}
#dc-chat-search{display:none;padding:8px 12px;background:var(--dbg);border-bottom:1px solid var(--dline);flex:0 0 auto}
body.dc-chat.dc-has-chat.dc-sopen #dc-chat-search{display:block}
#dc-chat-search input{width:100%;box-sizing:border-box;height:38px;border-radius:12px;border:1px solid var(--dline)!important;background:var(--dcard)!important;color:var(--dink)!important;font-size:15px;padding:0 12px;outline:none;box-shadow:none!important}
body.dc-chat #chat .mes.dc-hit{background:#fff6d6!important}
/* 时间和标签 */
body.dc-chat #chat .mes .timestamp{display:none!important}
body.dc-chat #chat .mes .dc-ts{font-size:13px;color:var(--dsub);white-space:nowrap;flex:0 0 auto}
body.dc-chat #chat .mes .dc-tag{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:7px;background:var(--dpill);color:var(--dink);font-size:14px;font-weight:700;white-space:nowrap;flex:0 0 auto}
body.dc-chat #chat .mes .dc-tag i{font-size:11px;color:#eb459e}
body.dc-chat #chat .mes .name_text{flex:0 1 auto}
/* 连发合并 */
body.dc-chat #chat .mes.dc-cont{padding-top:2px!important}
body.dc-chat #chat .mes.dc-cont .mesAvatarWrapper{height:1px!important;visibility:hidden!important}
body.dc-chat #chat .mes.dc-cont .ch_name{height:0!important;min-height:0!important;margin:0!important;overflow:visible!important;position:relative}
body.dc-chat #chat .mes.dc-cont .ch_name .alignItemsBaseline{visibility:hidden}
body.dc-chat #chat .mes.dc-cont .mes_buttons{display:none!important;position:absolute;right:0;top:-6px;z-index:3;background:var(--dcard);border:1px solid var(--dline);border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.1);padding:4px 8px;gap:10px}
body.dc-chat #chat .mes.dc-cont.dc-show .mes_buttons{display:flex!important}
body.dc-chat #chat .mes.dc-cont .swipes-counter{display:none!important}
`;

  D.getElementById(ID)?.remove();
  const style = D.createElement('style');
  style.id = ID;
  style.textContent = CSS;
  D.head.appendChild(style);
  D.body.classList.add('dc-chat');

  const ctx = () => { try { return W.SillyTavern?.getContext?.() || {}; } catch (e) { return {}; } };

  // ---------- 时间 ----------
  function parseTs(el) {
    let t = (el?.getAttribute('title') || el?.textContent || '').trim();
    if (!t) return null;
    let s = t.replace(/\s+at\s+/i, ' ').replace(/(\d)\s*(am|pm)\b/i, '$1 $2');
    let d = Date.parse(s);
    if (!isNaN(d)) return d;
    const m = t.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*?(\d{1,2})[:：](\d{2})/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    d = Date.parse((el?.textContent || '').trim());
    return isNaN(d) ? null : d;
  }
  const p2 = n => String(n).padStart(2, '0');
  function fmt(ts) {
    const d = new Date(ts), n = new Date();
    const hm = p2(d.getHours()) + ':' + p2(d.getMinutes());
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(n) - day(d)) / 86400000);
    if (diff === 0) return hm;
    if (diff === 1) return '昨天 ' + hm;
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
  }

  // ---------- 单条消息 ----------
  function enhanceMes(mes) {
    const ts = mes.querySelector('.ch_name .timestamp');
    const row = mes.querySelector('.ch_name .alignItemsBaseline') || ts?.parentElement;
    if (!row) return null;
    const t = parseTs(ts);
    const label = t ? fmt(t) : (ts?.textContent || '').trim();
    let dts = row.querySelector('.dc-ts');
    if (!dts) {
      const isUser = mes.getAttribute('is_user') === 'true';
      const tag = isUser ? CONFIG.userTag : CONFIG.charTag;
      if (tag && mes.getAttribute('is_system') !== 'true') {
        row.querySelector('.name_text')?.insertAdjacentHTML('afterend', `<span class="dc-tag"><i class="${esc(CONFIG.tagIcon)}"></i>${esc(tag)}</span>`);
      }
      row.insertAdjacentHTML('beforeend', `<span class="dc-ts"></span>`);
      dts = row.querySelector('.dc-ts');
    }
    if (dts.textContent !== label) dts.textContent = label;
    return t;
  }

  function groupAll() {
    const list = [...D.querySelectorAll('#chat > .mes')];
    let prev = null, prevT = null;
    for (const mes of list) {
      const t = enhanceMes(mes);
      const key = mes.getAttribute('ch_name') + '|' + mes.getAttribute('is_user');
      const sys = mes.getAttribute('is_system') === 'true' || mes.querySelector('.welcomePanel');
      const cont = !!prev && !sys && prev.key === key && (t == null || prevT == null || (t - prevT) < CONFIG.groupMinutes * 60000 && t >= prevT);
      mes.classList.toggle('dc-cont', cont);
      prev = sys ? null : { key };
      prevT = t;
    }
  }

  // ---------- 顶栏 ----------
  let head = null, sbox = null;
  function ensureHead() {
    const chat = D.getElementById('chat');
    if (!chat) return;
    if (!head || !head.isConnected) {
      head = D.createElement('div');
      head.id = 'dc-chat-head';
      head.innerHTML = `<div class="hb back" data-a="back"><i class="fa-solid fa-arrow-left"></i></div><div class="who" data-a="card"><div class="ha"><img alt=""><i></i></div><div class="hn"></div><i class="fa-solid fa-chevron-right"></i></div><div class="hb" data-a="call"><i class="fa-solid fa-phone-volume"></i></div><div class="hb" data-a="video"><i class="fa-solid fa-video"></i></div><div class="hb" data-a="search"><i class="fa-solid fa-magnifying-glass"></i></div>`;
      head.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        const a = b.dataset.a;
        if (a === 'back') D.getElementById('option_close_chat')?.click();
        if (a === 'card') D.body.classList.toggle('dc-topbar');
        if (a === 'search') { D.body.classList.toggle('dc-sopen'); if (D.body.classList.contains('dc-sopen')) sbox.querySelector('input').focus(); else clearHits(); }
      });
      sbox = D.createElement('div');
      sbox.id = 'dc-chat-search';
      sbox.innerHTML = `<input type="search" placeholder="在聊天中搜索" autocomplete="off">`;
      const inp = sbox.querySelector('input');
      inp.addEventListener('input', () => {
        clearHits();
        const q = inp.value.trim().toLowerCase();
        if (!q) return;
        const hits = [...D.querySelectorAll('#chat > .mes')].filter(m => (m.querySelector('.mes_text')?.textContent || '').toLowerCase().includes(q));
        hits.forEach(m => m.classList.add('dc-hit'));
        hits[hits.length - 1]?.scrollIntoView({ block: 'center' });
      });
      chat.parentNode.insertBefore(head, chat);
      chat.parentNode.insertBefore(sbox, chat);
    }
    const c = ctx();
    const inChat = (c.characterId !== undefined && c.characterId !== null && c.characterId !== '') || !!c.groupId;
    const has = inChat && !D.querySelector('#chat .welcomePanel');
    D.body.classList.toggle('dc-has-chat', has);
    if (!has) return;
    let name = c.name2 || '';
    if (c.groupId) name = (c.groups || []).find(g => g.id === c.groupId)?.name || name;
    let img = [...D.querySelectorAll('#chat > .mes[is_user="false"]:not([is_system="true"]) .avatar img')].pop()?.getAttribute('src');
    if (!img && c.characters && c.characterId != null) {
      const av = c.characters[c.characterId]?.avatar;
      if (av) img = '/thumbnail?type=avatar&file=' + encodeURIComponent(av);
    }
    const hn = head.querySelector('.hn');
    if (hn.textContent !== name) hn.textContent = name;
    const hi = head.querySelector('.ha img');
    if (img && hi.getAttribute('src') !== img) hi.setAttribute('src', img);
    setPlaceholder(name);
  }
  const clearHits = () => D.querySelectorAll('#chat .mes.dc-hit').forEach(m => m.classList.remove('dc-hit'));

  // ---------- 输入栏 ----------
  const ta = D.getElementById('send_textarea');
  const saved = ta ? { ph: ta.getAttribute('placeholder'), ct: ta.getAttribute('connected_text') } : null;
  function setPlaceholder(name) {
    if (!ta || !name) return;
    const ph = '消息@' + name;
    if (ta.getAttribute('connected_text') !== ph) ta.setAttribute('connected_text', ph);
    if (!D.getElementById('send_form')?.classList.contains('no-connection') && ta.getAttribute('placeholder') !== ph) ta.setAttribute('placeholder', ph);
  }

  // 点一下连发消息显示它的操作按钮
  const onTap = e => {
    if (e.target.closest('.mes_buttons')) return;
    const m = e.target.closest('#chat > .mes.dc-cont');
    D.querySelectorAll('#chat .mes.dc-show').forEach(x => { if (x !== m) x.classList.remove('dc-show'); });
    if (m) m.classList.toggle('dc-show');
  };
  D.addEventListener('click', onTap, true);

  // ---------- 监听 ----------
  let queued = false;
  const run = () => { queued = false; try { groupAll(); ensureHead(); } catch (e) { console.warn('[dc-chat]', e); } };
  const schedule = () => { if (!queued) { queued = true; W.requestAnimationFrame(run); } };
  const mine = n => n.nodeType === 1 && (n.classList?.contains('dc-ts') || n.classList?.contains('dc-tag') || n.id === 'dc-chat-head' || n.id === 'dc-chat-search');
  const obs = new W.MutationObserver(muts => {
    if (muts.every(m => m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 3 ? m.target.classList?.contains('dc-ts') : mine(n)))) return;
    schedule();
  });
  obs.observe(D.getElementById('sheld') || D.body, { childList: true, subtree: true });
  let es = null, evs = [];
  try {
    const c = ctx();
    es = c.eventSource;
    const T = c.event_types || c.eventTypes || {};
    evs = [T.CHAT_CHANGED, T.MESSAGE_RECEIVED, T.MESSAGE_SENT, T.MESSAGE_UPDATED, T.MESSAGE_SWIPED].filter(Boolean);
    evs.forEach(e => es?.on?.(e, schedule));
  } catch (e) { }
  const tick = setInterval(schedule, 60000);
  run();

  function cleanup() {
    obs.disconnect();
    clearInterval(tick);
    try { evs.forEach(e => (es?.removeListener || es?.off)?.call(es, e, schedule)); } catch (e) { }
    D.removeEventListener('click', onTap, true);
    style.remove();
    head?.remove(); sbox?.remove();
    D.querySelectorAll('.dc-ts,.dc-tag').forEach(n => n.remove());
    D.querySelectorAll('#chat .mes.dc-cont,#chat .mes.dc-hit,#chat .mes.dc-show').forEach(m => m.classList.remove('dc-cont', 'dc-hit', 'dc-show'));
    D.body.classList.remove('dc-chat', 'dc-has-chat', 'dc-topbar', 'dc-sopen');
    if (ta && saved) {
      saved.ct != null ? ta.setAttribute('connected_text', saved.ct) : ta.removeAttribute('connected_text');
      if (saved.ph != null) ta.setAttribute('placeholder', saved.ph);
    }
  }
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);
})();
