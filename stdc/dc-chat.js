// 仿 Discord 手机端 · 聊天界面美化（酒馆助手脚本）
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
body.dc-chat{--dbg:#fbfbfb;--dcard:#fff;--dsoft:#f2f3f5;--dline:#e6e6ea;--dpill:#ebebee;--dink:#060607;--dsub:#5c5e66;--dfaint:#9a9ca4;--dblurple:#5865f2;--dgreen:#23a55a;--dred:#f23f43;--dgray:#80848e}
body.dc-chat #sheld{background:var(--dbg)!important}
body.dc-chat #chat{background:var(--dbg)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:none!important;box-shadow:none!important;padding:4px 0 10px!important;font-family:"gg sans","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif!important}
body.dc-chat #chat *{text-shadow:none!important}

/* 顶栏 */
#dc-chat-head{display:none;flex:0 0 auto;align-items:center;gap:10px;height:58px;padding:0 10px 0 6px;box-sizing:border-box;background:var(--dbg);border-bottom:1px solid var(--dline);position:relative;z-index:5;font-family:"gg sans","Noto Sans SC","PingFang SC",sans-serif;color:var(--dink)}
body.dc-chat.dc-has-chat #dc-chat-head{display:flex}
#dc-chat-head .hb{width:40px;height:40px;flex:0 0 40px;display:flex;align-items:center;justify-content:center;font-size:21px;color:var(--dsub);cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}
#dc-chat-head .hb:active{background:var(--dsoft)}
#dc-chat-head .back{color:var(--dink);font-size:22px}
#dc-chat-head .who{display:flex;align-items:center;gap:10px;min-width:0;flex:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
#dc-chat-head .ha{position:relative;width:38px;height:38px;flex:0 0 38px}
#dc-chat-head .ha img{width:38px;height:38px;border-radius:50%;object-fit:cover;display:block}
#dc-chat-head .ha i{position:absolute;right:-3px;bottom:-3px;width:16px;height:16px;border-radius:50%;background:var(--dbg);display:flex;align-items:center;justify-content:center}
#dc-chat-head .ha i::before{content:"";width:9px;height:9px;border-radius:50%;box-sizing:border-box;border:2.5px solid var(--dgray)}
#dc-chat-head .hn{font-size:19px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#dc-chat-head .who .fa-chevron-right{font-size:14px;color:var(--dsub);flex:0 0 auto}
#dc-chat-search{display:none;padding:8px 12px;background:var(--dbg);border-bottom:1px solid var(--dline);flex:0 0 auto}
body.dc-chat.dc-has-chat.dc-sopen #dc-chat-search{display:block}
#dc-chat-search input{width:100%;box-sizing:border-box;height:38px;border-radius:12px;border:1px solid var(--dline)!important;background:var(--dcard)!important;color:var(--dink)!important;font-size:15px;padding:0 12px;outline:none;box-shadow:none!important}
body.dc-chat #chat .mes.dc-hit{background:#fff6d6!important}

/* 消息 */
body.dc-chat #chat .mes{display:flex!important;flex-direction:row!important;align-items:flex-start!important;gap:12px!important;background:transparent!important;border:none!important;border-radius:0!important;box-shadow:none!important;outline:none!important;margin:0!important;padding:12px 14px 2px 12px!important;width:auto!important;max-width:none!important;filter:none!important;backdrop-filter:none!important}
body.dc-chat #chat .mes:active{background:rgba(6,6,7,.03)!important}
body.dc-chat #chat .mes .mesAvatarWrapper{order:0!important;flex:0 0 44px!important;width:44px!important;margin:0!important;padding:0!important;display:block!important}
body.dc-chat #chat .mes .avatar{width:44px!important;height:44px!important;margin:0!important;padding:0!important;border:none!important;border-radius:50%!important;box-shadow:none!important;background:none!important;overflow:hidden}
body.dc-chat #chat .mes .avatar img{width:44px!important;height:44px!important;border-radius:50%!important;object-fit:cover!important;border:none!important;box-shadow:none!important;outline:none!important}
body.dc-chat #chat .mes .mesIDDisplay,body.dc-chat #chat .mes .mes_timer,body.dc-chat #chat .mes .tokenCounterDisplay{display:none!important}
body.dc-chat #chat .mes .mes_block{order:1!important;flex:1 1 auto!important;min-width:0!important;margin:0!important;padding:0!important;background:transparent!important;border:none!important;box-shadow:none!important;border-radius:0!important;text-align:left!important}
body.dc-chat #chat .mes .ch_name{margin:0 0 2px!important;padding:0!important;align-items:center!important;min-height:0!important;background:none!important;border:none!important}
body.dc-chat #chat .mes .ch_name>.flex-container{min-width:0}
body.dc-chat #chat .mes .ch_name .alignItemsBaseline{align-items:center!important;gap:6px!important;flex-wrap:nowrap!important;min-width:0}
body.dc-chat #chat .mes .name_text{font-size:17px!important;font-weight:700!important;color:var(--dink)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;letter-spacing:0!important;font-family:inherit!important}
body.dc-chat #chat .mes .timestamp{display:none!important}
body.dc-chat #chat .mes .dc-ts{font-size:13px;color:var(--dsub);white-space:nowrap;flex:0 0 auto;margin-left:2px}
body.dc-chat #chat .mes .dc-tag{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:7px;background:var(--dpill);color:var(--dink);font-size:14px;font-weight:700;white-space:nowrap;flex:0 0 auto}
body.dc-chat #chat .mes .dc-tag i{font-size:11px;color:#eb459e}
body.dc-chat #chat .mes .mes_text{font-size:16px!important;line-height:1.6!important;color:var(--dink)!important;padding:0!important;margin:0!important;background:none!important;border:none!important;box-shadow:none!important;text-align:left!important;font-family:inherit!important}
body.dc-chat #chat .mes .mes_text p{margin:0 0 .35em!important}
body.dc-chat #chat .mes .mes_text p:last-child{margin-bottom:0!important}
body.dc-chat #chat .mes .mes_text em,body.dc-chat #chat .mes .mes_text i{color:var(--dsub)!important}
body.dc-chat #chat .mes .mes_text q{color:var(--dblurple)!important}
body.dc-chat #chat .mes .mes_text blockquote{border-left:4px solid var(--dline)!important;margin:4px 0!important;padding:0 0 0 10px!important;background:none!important}
body.dc-chat #chat .mes .mes_text code{background:var(--dsoft)!important;color:var(--dink)!important;border-radius:4px;border:none!important}
body.dc-chat #chat .mes .mes_text pre{background:var(--dsoft)!important;border:1px solid var(--dline)!important;border-radius:8px!important}
body.dc-chat #chat .mes .mes_text img,body.dc-chat #chat .mes .mes_media_wrapper img{border-radius:8px!important;max-width:min(260px,100%)!important}
body.dc-chat #chat .mes .mes_reasoning_details{background:var(--dsoft)!important;border:1px solid var(--dline)!important;border-radius:10px!important;color:var(--dsub)!important}
body.dc-chat #chat .mes .mes_buttons{color:var(--dfaint)!important;filter:none!important}
body.dc-chat #chat .mes .mes_button{color:var(--dfaint)!important}
body.dc-chat #chat .mes .swipe_left,body.dc-chat #chat .mes .swipe_right,body.dc-chat #chat .mes .swipes-counter{color:var(--dfaint)!important;filter:none!important;text-shadow:none!important}
body.dc-chat #chat .mes .swipeRightBlock{order:2!important}
body.dc-chat #chat .mes .swipe_left{order:3!important}
body.dc-chat #chat .mes[is_system="true"] .mes_text{color:var(--dsub)!important}

/* 连发合并 */
body.dc-chat #chat .mes.dc-cont{padding-top:2px!important}
body.dc-chat #chat .mes.dc-cont .mesAvatarWrapper{height:1px!important;visibility:hidden!important}
body.dc-chat #chat .mes.dc-cont .ch_name{height:0!important;min-height:0!important;margin:0!important;overflow:visible!important;position:relative}
body.dc-chat #chat .mes.dc-cont .ch_name .alignItemsBaseline{visibility:hidden}
body.dc-chat #chat .mes.dc-cont .mes_buttons{position:absolute;right:0;top:-2px}

/* 输入栏 */
body.dc-chat #form_sheld{background:var(--dbg)!important;border:none!important;box-shadow:none!important;padding:6px 12px calc(8px + env(safe-area-inset-bottom))!important;backdrop-filter:none!important}
body.dc-chat #send_form{background:var(--dpill)!important;border:none!important;border-radius:28px!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;min-height:52px;padding:0 6px 0 4px!important;margin:0!important}
body.dc-chat #nonQRFormItems{align-items:center!important;gap:2px}
body.dc-chat #leftSendForm,body.dc-chat #rightSendForm{align-items:center!important;display:flex!important;gap:2px}
body.dc-chat #options_button{color:var(--dsub)!important;font-size:22px!important;width:42px;height:42px;display:flex!important;align-items:center;justify-content:center;opacity:1!important;filter:none!important}
body.dc-chat #options_button::before{content:"\\2b"!important}
body.dc-chat #send_textarea{background:transparent!important;border:none!important;box-shadow:none!important;outline:none!important;color:var(--dink)!important;font-size:16px!important;padding:14px 4px!important;font-family:"gg sans","Noto Sans SC","PingFang SC",sans-serif!important}
body.dc-chat #send_textarea::placeholder{color:var(--dfaint)!important;opacity:1}
body.dc-chat #mes_impersonate,body.dc-chat #mes_continue{display:none!important}
body.dc-chat .dc-ic{width:38px;height:38px;display:flex;align-items:center;justify-content:center;font-size:21px;color:var(--dsub);flex:0 0 38px}
body.dc-chat.dc-typing .dc-ic{display:none}
body.dc-chat #send_but{width:38px;height:38px;border-radius:50%;background:var(--dblurple)!important;color:#fff!important;align-items:center;justify-content:center;font-size:15px!important;opacity:1!important;filter:none!important;margin-left:2px}
body.dc-chat #send_but:not(.displayNone){display:flex}
body.dc-chat #mes_stop{color:var(--dred)!important;font-size:24px!important}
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
        if (a === 'card') D.querySelector('#rightNavHolder .drawer-toggle, #rightNavDrawerIcon')?.click();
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
  const sendBut = D.getElementById('send_but');
  if (sendBut && !D.querySelector('#rightSendForm .dc-ic')) {
    sendBut.insertAdjacentHTML('beforebegin', `<div class="dc-ic"><i class="fa-solid fa-gift"></i></div><div class="dc-ic"><i class="fa-solid fa-face-smile"></i></div>`);
  }
  const onType = () => D.body.classList.toggle('dc-typing', !!ta?.value);
  ta?.addEventListener('input', onType);
  onType();

  // ---------- 监听 ----------
  let queued = false;
  const run = () => { queued = false; try { groupAll(); ensureHead(); onType(); } catch (e) { console.warn('[dc-chat]', e); } };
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
    ta?.removeEventListener('input', onType);
    style.remove();
    head?.remove(); sbox?.remove();
    D.querySelectorAll('.dc-ts,.dc-tag,#rightSendForm .dc-ic').forEach(n => n.remove());
    D.querySelectorAll('#chat .mes.dc-cont,#chat .mes.dc-hit').forEach(m => m.classList.remove('dc-cont', 'dc-hit'));
    D.body.classList.remove('dc-chat', 'dc-has-chat', 'dc-typing', 'dc-sopen');
    if (ta && saved) {
      saved.ct != null ? ta.setAttribute('connected_text', saved.ct) : ta.removeAttribute('connected_text');
      if (saved.ph != null) ta.setAttribute('placeholder', saved.ph);
    }
  }
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('unload', cleanup);
})();
