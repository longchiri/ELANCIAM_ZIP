/* ELANCIA_M — 앱 로직 (라우팅 · 홈 · 지도 · 퀘스트 · 숙제 · 도구 · 백업) */
(function () {
  'use strict';

  const D = window.EL_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const fmtNum = (n) => Number(n).toLocaleString('ko-KR');
  const clampInt = (v, min, max, def) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    json(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  };

  const K = {
    theme: 'el_m_theme', quests: 'el_m_quests', daily: 'el_m_daily', bosses: 'el_m_bosses',
    server: 'el_m_server', notify: 'el_m_notify', cmp: 'el_m_cmp', quiz: 'el_m_quiz',
    map: 'el_m_map', mapDone: 'el_m_mapdone',
    codexDone: 'el_m_codex_done', qextDone: 'el_m_qext_done', tabletSim: 'el_m_tablet_sim',
    collDone: 'el_m_coll_done',
    collCart: 'el_m_coll_cart',
    guildSim: 'el_m_guild_sim',
    todo: 'el_m_todo_custom'
  };

  const WORLD_NAME = { lorancia: '로랜시아', epiloria: '에필로리아', sernica: '세르니카' };
  const CAT_LABEL = { note: '바랜 쪽지', hidden: '히든', timed: '시간 한정', unlock: '해금·퀴즈' };
  const PIN_COLOR = { boss: '#a3321e', note: '#8a641c', hidden: '#2f5d8c', timed: '#6d3f8c', unlock: '#2d6b4e', indoor: '#375d63' };
  const LAYER_DEF = [
    { id: 'boss', label: '필드 보스', color: PIN_COLOR.boss },
    { id: 'quest', label: '쪽지 · 히든', color: PIN_COLOR.note },
    { id: 'timed', label: '시간 한정', color: PIN_COLOR.timed },
    { id: 'unlock', label: '해금 · 퀴즈', color: PIN_COLOR.unlock },
    { id: 'indoor', label: '실내 메아리돌 입구', color: PIN_COLOR.indoor }
  ];

  // ── 전역 상태 ──
  const state = {
    tab: 'home',
    theme: store.get(K.theme, 'light') === 'dark' ? 'dark' : 'light',
    quests: { filter: 'all', query: '', subtab: 'core' },
    questDone: new Set(store.json(K.quests, [])),
    qext: { q: '', lv: 'all', page: 0, status: 'all', reward: 'all', cross: null },
    qextDone: new Set(store.json(K.qextDone, [])),
    codex: { tab: 'items', q: '', f1: '', f2: '', page: 0, guildView: 'table', lifeView: 'furniture', ratesSheet: 'prob', ratesSec: -1, recView: 'crafts', recIng: '', colCat: '', colStatus: 'all', colView: 'list', colStat: '' },
    map: { view: 'world', cp: null, pins: [], off: [], selected: null },
    mapDone: new Set(store.json(K.mapDone, [])),
    todo: { items: [], edit: false },
    daily: { coreOnly: false, store: store.json(K.daily, null), view: 'todo' },
    bosses: store.json(K.bosses, {}) || {},
    server: store.get(K.server, '') || '',
    notify: store.get(K.notify, '0') === '1',
    quiz: { picks: [null, null, null] },
    toolsPane: 'calc',
    huntAb: null
  };

  // ── 토스트 ──
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function copyText(text) {
    const done = () => toast(`📋 복사했어요: ${text}`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(text)).then(done).catch(() => fallbackCopy(String(text), done));
    } else fallbackCopy(String(text), done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 차단됐어요 — 길게 눌러 복사해 주세요'); }
    ta.remove();
  }

  // ── 테마 ──
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = $('#themeToggle');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? '☀' : '☾';
      btn.setAttribute('aria-label', state.theme === 'dark' ? '라이트(양피지) 모드로 전환' : '다크(밤) 모드로 전환');
      btn.title = state.theme === 'dark' ? '양피지 테마로' : '밤 테마로';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#141c10' : '#1d1f18');
    store.set(K.theme, state.theme);
  }

  // ── el-v28: URL 해시 동기화 — 새로고침해도 같은 탭·하위 탭·글·카드가 열리게 ──
  function setUrlHash(h) {
    const target = !h ? '' : (h.charAt(0) === '#' ? h : '#' + h);
    if ((location.hash || '') === target) return;
    try { history.replaceState(null, '', location.pathname + location.search + target); }
    catch (e) { try { location.hash = target.replace(/^#/, ''); } catch (e2) {} }
  }
  function hashForTab(tab) {
    if (tab === 'tools') return '#tools=' + (TOOLS_PANES.indexOf(state.toolsPane) >= 0 ? state.toolsPane : 'calc');
    if (tab === 'tips') {
      const ts = window.EL_TIPS && window.EL_TIPS.state ? window.EL_TIPS.state() : null;
      return ts && ts.id ? '#tips=' + encodeURIComponent(ts.id) : '#tips';
    }
    if (tab === 'codex') return '#codex=' + encodeURIComponent(cx.tab || 'items');
    if (tab === 'map') return state.map.selected ? '#map=' + encodeURIComponent(state.map.selected) : '#map';
    if (tab === 'sim') { const h = location.hash || ''; if (h.indexOf('#sim=') === 0) return h; return '#sim'; }
    return '#' + tab;
  }
  function syncTabHash(tab) { setUrlHash(hashForTab(tab || state.tab)); }
  function syncTipsHash(id) {
    if (state.tab !== 'tips') return;
    setUrlHash(id ? '#tips=' + encodeURIComponent(id) : '#tips');
  }

  // ── 탭 라우팅 ──
  function switchTab(tab, opts = {}) {
    const valid = ['home', 'map', 'codex', 'quests', 'tips', 'daily', 'sim', 'tools'];
    if (!valid.includes(tab)) tab = 'home';
    state.tab = tab;
    $$('.tab-panel').forEach((p) => { const on = p.id === 'tab-' + tab; p.hidden = !on; p.classList.toggle('is-active', on); });
    $$('#mainTabs .tab-btn, #bottomBar .bbtn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    if (tab === 'map') mapShown();
    if (tab === 'codex') codexShown();
    if (tab === 'daily') dailyShown();
    if (tab === 'tips' && window.EL_TIPS && window.EL_TIPS.show) window.EL_TIPS.show();
    if (tab === 'tools') showToolsPane(state.toolsPane, true);
    if (!opts.noScroll) window.scrollTo({ top: 0, behavior: 'auto' });
    if (!opts.noHash) syncTabHash(tab);
  }

  // ── el-v27: 도구 하위 탭 (계산기 · 직업 도감 · 가이드·FAQ · 백업) ──
  const TOOLS_PANES = ['calc', 'jobs', 'guide', 'backup'];
  function showToolsPane(name, silent) {
    if (TOOLS_PANES.indexOf(name) < 0) name = 'calc';
    state.toolsPane = name;
    $$('#toolsSubtabs .tools-subtab').forEach((b) => {
      const on = b.dataset.toolsPane === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('#tab-tools [data-tools-pane-body]').forEach((pn) => { pn.hidden = pn.dataset.toolsPaneBody !== name; });
    if (!silent && state.tab === 'tools') setUrlHash('#tools=' + name);
  }
  function toolsPaneOf(el) {
    const pn = el && el.closest ? el.closest('[data-tools-pane-body]') : null;
    return pn ? pn.dataset.toolsPaneBody : null;
  }
  function openTools(anchorId) {
    let id = anchorId || '';
    let el = id ? document.getElementById(id) : null;
    if (!el && id) {
      const cand = 'tool' + id.charAt(0).toUpperCase() + id.slice(1);
      if (document.getElementById(cand)) { id = cand; el = document.getElementById(cand); }
    }
    switchTab('tools');
    const pn = el ? toolsPaneOf(el) : null;
    showToolsPane(pn || 'calc', true);
    if (id) setUrlHash('#' + id); else syncTabHash('tools');
    if (el && el.scrollIntoView) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40);
  }
  function applyHash(h) {
    h = h || '';
    if (!h || h === '#' || h === '#home') { switchTab('home', { noScroll: true, noHash: !h || h === '#' }); return; }
    if (h.indexOf('#sim=') === 0 || h === '#sim') { switchTab('sim', { noScroll: true }); return; }
    if (h === '#tools' || h === '#tools=calc') { showToolsPane('calc', true); switchTab('tools', { noScroll: true }); return; }
    if (h.indexOf('#tools=') === 0) { showToolsPane(h.slice(7), true); switchTab('tools', { noScroll: true }); return; }
    if (/^#tool[A-Za-z]/.test(h) && document.getElementById(h.slice(1))) { openTools(h.slice(1)); return; }
    if (h.indexOf('#tips=') === 0) {
      let id = h.slice(6); try { id = decodeURIComponent(id); } catch (e) {}
      switchTab('tips', { noScroll: true });
      if (window.EL_TIPS && window.EL_TIPS.open) window.EL_TIPS.open(id);
      return;
    }
    if (h === '#tips') { switchTab('tips', { noScroll: true }); return; }
    if (h.indexOf('#codex=') === 0) {
      let t = h.slice(7); try { t = decodeURIComponent(t); } catch (e) {}
      switchTab('codex', { noScroll: true });
      openCodex(t);
      return;
    }
    if (h === '#codex') { switchTab('codex', { noScroll: true }); return; }
    if (h.indexOf('#map=') === 0) {
      let pid = h.slice(5); try { pid = decodeURIComponent(pid); } catch (e) {}
      switchTab('map', { noScroll: true });
      openMap(null, pid);
      return;
    }
    if (h === '#map') { switchTab('map', { noScroll: true }); return; }
    if (h === '#quests' || h === '#daily') { switchTab(h.slice(1), { noScroll: true }); return; }
    switchTab('home', { noScroll: true });
  }

  // ════════════════════ 홈 (클래식 3단 웹 포털) ════════════════════
  const NOTICES = () => (Array.isArray(window.EL_NOTICES) ? window.EL_NOTICES : []);

  function dday(expiry) {
    const target = new Date(expiry + 'T23:59:59+09:00').getTime();
    const diff = target - Date.now();
    if (diff <= 0) return { text: '기간 만료', soon: true, days: 0 };
    const days = Math.ceil(diff / 86400000);
    return { text: `D-${days}`, soon: days <= 3, days };
  }

  // ── 히어로 배너 (손그림 수채화 숲 일러스트 이미지 + 보랏빛 START 버튼) ──
  function renderHomeHero() {
    const hero = $('#homeHero');
    if (!hero) return;
    hero.innerHTML = `
    <div class="hero-banner">
      <div class="hero-bg" aria-hidden="true">
        <img src="./images/hero-forest.jpg" width="1400" height="467" alt="" draggable="false">
      </div>
      <div class="hero-content">
        <div class="hero-start-box">
          <button type="button" class="hero-start" data-quick-tab="sim" aria-label="숙련 시뮬레이터 시작하기 — START">
            <span class="hs-ring"><span class="hs-core">START<small>시작하기</small></span></span>
          </button>
        </div>
        <div class="hero-copy">
          <h2 class="hero-title">일랜시아 모바일</h2>
          <p class="hero-sub">동서양이 만난 판타지 월드 · 비공식 팬 포털</p>
          <p class="hero-ver">v1.2.6</p>
        </div>
      </div>
    </div>`;
  }

  // ── 새소식 보드 (js/notices.js 자동 반영) ──
  function renderNoticeBoard() {
    const list = $('#noticeList');
    if (!list) return;
    const N = NOTICES();
    const tagCls = (t) => (t === '점검' ? 'is-maint' : t === '공지' ? 'is-notice' : 'is-update');
    list.innerHTML = N.length ? N.map((n) => `
      <li class="notice-item" data-nid="${esc(n.id)}">
        <button type="button" class="notice-row" data-notice="${esc(n.id)}" aria-expanded="false">
          <span class="n-tag ${tagCls(n.tag)}">${esc(n.tag)}</span>
          <span class="n-title">${esc(n.title)}</span>
          <span class="n-date">${esc(n.date)}</span>
        </button>
        <div class="notice-detail" hidden>
          <div class="nd-meta"><span class="nd-ver">v${esc(n.version)}</span><span>${esc(n.date)}</span><span class="nd-tag">${esc(n.tag)}</span>${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">공식 허브에서 확인 ↗</a>` : ''}</div>
          <p>${esc(n.summary)}</p>
        </div>
      </li>`).join('') : '<li class="notice-empty">등록된 공지가 아직 없어요.</li>';
    const latest = N[0];
    const tkText = latest ? `최신 ${latest.tag} · ${latest.title}` : '등록된 공지가 아직 없어요';
    const tk = $('#tickerNotice');
    if (tk) tk.textContent = tkText;
    $$('.js-ticker-clone').forEach((e) => { e.textContent = tkText; });
  }

  // ── 탭 게시판 (퀘스트 | 쿠폰 | 공략) ──
  function renderHomeBoard() {
    const qBox = $('#bbQuests'), cBox = $('#bbCoupons'), gBox = $('#bbGuides');
    if (!qBox) return;
    const picks = ['q13', 'q11', 'q14', 'q19', 'q20'].map((id) => D.QUESTS.find((q) => q.id === id)).filter(Boolean);
    qBox.innerHTML = picks.map((q) => `<button type="button" class="bb-row" data-board-quest="${esc(q.id)}"><span class="bb-dot"></span><span class="bb-text">${esc(q.title)}<small>${esc(q.step)} · Lv.${q.lv} · ${esc(q.place)}</small></span><span class="bb-meta">${esc(WORLD_NAME[q.world])}</span></button>`).join('')
      + `<button type="button" class="bb-row bb-more" data-quick-tab="quests"><span class="bb-dot"></span><span class="bb-text">전체 39건 퀘스트 검색기 열기<small>바랜 쪽지 13 · 히든 14 · 시간 한정 3 · 해금·퀴즈 9</small></span><span class="bb-meta">전체 ›</span></button>`;

    cBox.innerHTML = D.COUPONS.map((c) => {
      const dd = c.expires ? dday(c.expires) : null;
      return `<div class="bb-row bb-row-coupon"><span class="bb-dot"></span><span class="bb-text">${esc(c.code)}<small>${esc(c.name)} · ${esc(c.expiresLabel)}</small></span><span class="bb-meta">${dd ? dd.text : '상시'}</span><button type="button" class="bb-copy" data-copy="${esc(c.code)}">복사</button></div>`;
    }).join('')
      + `<a class="bb-row bb-more" href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener"><span class="bb-dot"></span><span class="bb-text">공식 게임 허브 코드 교환처<small>hub.el.gameduo.net/ko → 코드 교환 → 받을 서버·캐릭터 선택</small></span><span class="bb-meta">↗</span></a>`;

    const guides = [
      { t: '꿀팁 게시판 — 결정 드랍처 · 어빌 수련 업적 · 전설 펫 · 스킬북 총정리 · 재료별 파밍 지도 (28편)', s: '꿀팁', tab: 'tips' },
      { t: '실측 사냥터 A vs B & 24시간 물약값 계산', s: '도구 → 계산기', tab: 'tools', anchor: 'toolHuntAb' },
      { t: '소야 5% 수수료 계산 — 실수령액 · 등록가 역산', s: '도구 → 계산기', tab: 'tools', anchor: 'toolSoya' },
      { t: '묶음 상품 개당 단가 A vs B 비교', s: '도구 → 계산기', tab: 'tools', anchor: 'toolBundle' },
      { t: '채광 광맥 6곳 · 낚시터 22곳 정리', s: '꿀팁 게시판', tab: 'tips', tips: 'gathering-fishing' },
      { t: '전투 7직업 · 생활 8직업 도감 + 성향별 직업 찾기', s: '도구 → 직업 도감', tab: 'tools', anchor: 'toolJobs' },
      { t: '초보 FAQ — 막타 · 생제 · 루카 · AI 모드 · 인연 · 그레이드', s: '도구 → 가이드·FAQ', tab: 'tools', anchor: 'toolFaq' }
    ];
    gBox.innerHTML = guides.map((g) => `<button type="button" class="bb-row" ${g.tips && !g.anchor ? `data-tips-jump="${g.tips}"` : `data-quick-tab="${g.tab}"${g.anchor ? ` data-quick-anchor="${g.anchor}"` : ''}`}><span class="bb-dot"></span><span class="bb-text">${esc(g.t)}<small>${esc(g.s)}</small></span><span class="bb-meta">열기 ›</span></button>`).join('');
  }

  // ── 왼쪽 레일: 보스 · 오크 습격 미니 시간표 ──
  function renderHomeBossMini() {
    const el = $('#homeBossMini');
    if (!el) return;
    const top = ['gorem', 'yuing', 'orc', 'pepe', 'icegorem'].map((id) => D.BOSSES.find((b) => b.id === id)).filter(Boolean);
    el.innerHTML = `<div class="bm-row bm-orc"><span class="bm-rank">1</span><b>변이된 오크 습격</b><span class="bm-cd" data-home-orc>--:--:--</span></div>`
      + top.map((b, i) => `<button type="button" class="bm-row" data-boss-jump="${esc(b.id)}" title="${esc(WORLD_NAME[b.world])} · ${esc(b.zone)} · ${esc(b.schedule)}"><span class="bm-rank">${i + 2}</span><b>${esc(b.name)}</b><span class="bm-cd" data-home-boss="${esc(b.id)}">--:--:--</span></button>`).join('');
  }

  function couponHTML(c, compact) {
    const dd = c.expires ? dday(c.expires) : null;
    if (compact) {
      return `<div class="side-coupon"><b>${esc(c.code)}</b><small>${esc(c.expiresLabel)} · ${esc(c.name)}</small><button type="button" class="btn" data-copy="${esc(c.code)}">📋 코드 복사</button></div>`;
    }
    return `<article class="coupon-card" data-coupon="${esc(c.code)}">
      <div class="coupon-top"><span class="coupon-code">${esc(c.code)}</span>${dd ? `<span class="coupon-dday${dd.soon ? ' soon' : ''}" data-dday="${esc(c.expires)}">${dd.text}</span>` : '<span class="coupon-dday" style="background:var(--accent)">상시</span>'}</div>
      <div class="coupon-name">${esc(c.name)}</div>
      <div class="coupon-rewards">${esc(c.rewards)}</div>
      <div class="coupon-actions">
        <button type="button" class="btn primary" data-copy="${esc(c.code)}">코드 복사</button>
        <a class="btn ghost small" href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener">공식 게임 허브 코드 교환 ↗</a>
        <span class="coupon-exp">${esc(c.expiresLabel)}</span>
      </div>
    </article>`;
  }

  function renderHomeCoupons() {
    const el = $('#homeCoupons');
    if (!el) return;
    el.innerHTML = `
    <div class="paper-head">
      <h3>유효 쿠폰</h3>
      <span class="paper-badge">확인 ${esc(D.META.checkedAt)}</span>
    </div>
    <div class="coupon-stack">${D.COUPONS.map((c) => couponHTML(c, false)).join('')}</div>
    <p class="coupon-warn">출처 불명 블로그 코드와 기한이 지난 출시 쿠폰은 모두 제외했어요. 공식 게임 허브(<a href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener">hub.el.gameduo.net/ko</a>)의 <b>코드 교환</b>에 입력하고, 받을 서버·캐릭터를 정확히 고르세요.</p>`;
  }

  // ── 왼쪽 레일: 내 서버 (컴팩트 <select> — 6월드 × 4서버 = 24개) ──
  function renderHomeServers() {
    const el = $('#homeServers');
    if (!el) return;
    el.innerHTML = `<div class="srv-mini" role="group" aria-label="내 서버 선택 — 6월드 × 4서버">
      <label class="srv-select-row" for="homeServer"><span>내 서버</span>
        <select id="homeServer" aria-label="내 서버 선택">
          <option value="">서버를 고르세요</option>
          ${D.WORLDS.map((w) => `<optgroup label="${esc(w.name)}${w.id === 'ktuga' ? ' · NEW' : ''}">${[1, 2, 3, 4].map((n) => { const id = `${w.name} ${n}`; return `<option value="${esc(id)}"${state.server === id ? ' selected' : ''}>${esc(id)}서버</option>`; }).join('')}</optgroup>`).join('')}
        </select>
      </label>
    </div>`;
  }

  function renderHomeQuick() {
    const el = $('#homeQuick');
    if (!el) return;
    const tiles = [
      { label: '3대륙 실제 지도', sub: '사냥터 · 보스 · 퀘스트 핀', tab: 'map' },
      { label: '도감 — 아이템·몬스터', sub: '아이템 1,303 · 몬스터 580', tab: 'codex', codex: 'items' },
      { label: '도감 — 수집품도감', sub: '2,081개 완료 체크 · 사진', tab: 'codex', codex: 'collection' },
      { label: '퀘스트 검색기', sub: '쪽지 39 · 전체 619', tab: 'quests' },
      { label: '꿀팁 게시판', sub: '28편 · 결정 드랍처 · 전설 펫 · 스킬북 총정리 · 재료별 파밍 지도', tab: 'tips' },
      { label: '하루 숙제 체크', sub: '초기화 카운트다운', tab: 'daily' },
      { label: '숙련 시뮬레이터', sub: '7직업 × 12숙련', tab: 'sim' },
      { label: '소야 수수료 계산', sub: '도구 → 계산기 · 5%', tab: 'tools', anchor: 'toolSoya' },
      { label: '채광 · 낚시 가이드', sub: '꿀팁 · 광맥 6 · 낚시터 22', tab: 'tips', tips: 'gathering-fishing' },
      { label: '직업 도감 · 성향 퀴즈', sub: '도구 → 직업 도감 · 전투 7 · 생활 8', tab: 'tools', anchor: 'toolJobs' },
      { label: '내정보 백업 · 불러오기', sub: '도구 → 백업 · 엑셀 체크리스트', tab: 'tools', anchor: 'toolBackup' },
      { label: '실측 사냥터 A vs B 계산', sub: '도구 → 계산기 · 24시간 물약값', tab: 'tools', anchor: 'toolHuntAb' }
    ];
    el.innerHTML = `<div class="card quick-card"><h3 class="card-title">바로가기</h3><div class="quick-grid">${tiles.map((t) => `<button type="button" class="quick-tile" ${t.tips && !t.anchor ? `data-tips-jump="${t.tips}"` : `data-quick-tab="${t.tab}"${t.codex ? ` data-quick-codex="${t.codex}"` : ''}${t.anchor ? ` data-quick-anchor="${t.anchor}"` : ''}`}><span class="qi" aria-hidden="true"></span><span>${t.label}<small>${t.sub}</small></span></button>`).join('')}</div></div>`;
  }

  function renderRailOfficial() {
    const el = $('#railOfficial');
    if (!el) return;
    const wanted = [['공식 게임 허브 (쿠폰·출석)', '게임 허브'], ['게임듀오 PC 런처', 'PC 런처'], ['Google Play', 'Google Play'], ['App Store', 'App Store'], ['공식 홈페이지', '공식 홈']];
    el.innerHTML = wanted.map(([name, short]) => { const o = D.META.official.find((x) => x.name === name); return o ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(short)}</a>` : ''; }).join('');
  }

  function renderHomeCp() {
    const inp = $('#homeCp'), st = $('#homeCpState');
    if (inp && document.activeElement !== inp) inp.value = state.map.cp == null ? '' : state.map.cp;
    if (st) st.textContent = state.map.cp == null ? '아직 저장된 투력이 없어요.' : `저장된 내 투력: ${fmtNum(state.map.cp)} · 지도 사냥터에 권장 투력과 비교해 표시돼요.`;
  }

  // ════════════════════ 지도 (실제 게임 화면 지도) ════════════════════
  const MD = window.EL_MAPDATA || { images: {}, tabs: [], regions: [], kinds: [], pins: [], questLinks: {}, bossLinks: {} };
  const mapStage = $('#mapStage');
  const mapView = $('#mapView');
  const mapCanvas = $('#mapCanvas');
  const mapImg = $('#mapImg');
  const mapMarks = $('#mapMarks');
  const mapWorld = $('#mapWorld');
  const mapRegions = $('#mapRegions');
  const mapControls = $('#mapControls');
  const mapDetail = $('#mapDetail');
  const mapList = $('#mapList');
  const mapBest = $('#mapBest');
  const mapSearchEl = $('#mapSearch');
  const mapCpEl = $('#mapCp');
  const mapPinAddBtn = $('#mapPinAdd');

  const KIND_BY = {};
  (MD.kinds || []).forEach((k) => { KIND_BY[k.k] = k; });
  const CODE_TO_VIEW = { R: 'lorancia', E: 'epiloria', S: 'sernica' };
  const VIEW_TO_CODE = { lorancia: 'R', epiloria: 'E', sernica: 'S', world: 'W' };
  const CNAME = { R: '로랜시아', E: '에필로리아', S: '세르니카', W: '세계' };

  const mv = { x: 0, y: 0, s: 1 }; // 지도 확대·이동 (CSS px)
  let mapNeedsFit = true;
  let addingPin = false;
  let mapQuery = '';
  let pinHay = new Map();

  function loadMapState() {
    const saved = store.json(K.map, null) || {};
    const cpRaw = saved.cp;
    state.map.cp = (cpRaw === '' || cpRaw == null || !isFinite(+cpRaw)) ? null : Math.max(0, Math.floor(+cpRaw));
    state.map.pins = Array.isArray(saved.pins) ? saved.pins.filter((p) => p && p.id && p.c && isFinite(p.x) && isFinite(p.y)).map((p) => ({ id: String(p.id), c: String(p.c), k: 'p', n: String(p.n || '내 핀'), x: +p.x, y: +p.y })) : [];
    state.map.off = Array.isArray(saved.off) ? saved.off.filter((k) => k !== 'p' && KIND_BY[k]) : [];
    state.mapDone = new Set((store.json(K.mapDone, []) || []).filter((x) => typeof x === 'string'));
  }
  function saveMapState() {
    store.set(K.map, JSON.stringify({ cp: state.map.cp == null ? '' : state.map.cp, pins: state.map.pins, off: state.map.off }));
  }
  function saveMapDone() { store.set(K.mapDone, JSON.stringify([...state.mapDone])); }

  function basePins() { return MD.pins || []; }
  function allPins() {
    const base = basePins();
    if (!state.map.pins.length) return base;
    return base.concat(state.map.pins.map((p) => ({ ...p, k: 'p' })));
  }
  function findPin(id) { return allPins().find((p) => p.id === id) || null; }
  function pinHayText(p) {
    const q = p.qid ? (D.QUESTS.find((x) => x.id === p.qid) || {}) : {};
    return [p.n, p.m, p.z, p.h, p.g, p.note, q.clue, q.answer, q.place, CNAME[p.c]].filter(Boolean).join(' ').toLowerCase();
  }
  function rebuildPinHay() {
    pinHay = new Map();
    allPins().forEach((p) => pinHay.set(p.id, pinHayText(p)));
  }
  function visPins() {
    const q = mapQuery.trim().toLowerCase();
    return allPins().filter((p) => !state.map.off.includes(p.k) && (!q || (pinHay.get(p.id) != null ? pinHay.get(p.id) : pinHayText(p)).includes(q)));
  }
  function isHi(p) { return p && p.v != null && state.map.cp != null && p.v > state.map.cp; }
  function isPinDone(p) {
    if (p.qid) return state.questDone.has(p.qid);
    return state.mapDone.has(p.id);
  }

  function updateMapBest() {
    if (!mapBest) return;
    if (state.map.cp == null) {
      mapBest.textContent = '내 투력을 입력하면 맞는 사냥터를 알려드려요';
      return;
    }
    const hunts = basePins().filter((p) => p.k === 'h' && p.v != null);
    const fit = hunts.filter((p) => p.v <= state.map.cp).sort((a, b) => b.v - a.v);
    if (fit.length) {
      const b = fit[0];
      mapBest.innerHTML = `맞는 곳: <b>${esc(b.n)}</b> <small>(${esc(CNAME[b.c])} · 권장 투력 ${fmtNum(b.v)})</small>`;
    } else {
      const low = Math.min.apply(null, hunts.map((p) => p.v));
      mapBest.innerHTML = `아직 추천 사냥터가 없어요 · 최저 권장 투력은 ${fmtNum(low)}이에요`;
    }
  }

  function renderMapTabs() {
    const el = $('#worldTabs');
    if (!el) return;
    el.innerHTML = (MD.tabs || []).map((t) => `<button type="button" class="world-tab${state.map.view === t.id ? ' is-active' : ''}" role="tab" aria-selected="${state.map.view === t.id}" data-world="${esc(t.id)}">${esc(t.name)}<small>${esc(t.sub)}</small></button>`).join('');
  }
  function renderMapLayers() {
    const el = $('#mapLayers');
    if (!el) return;
    el.innerHTML = (MD.kinds || []).map((k) => {
      const on = !state.map.off.includes(k.k);
      return `<button type="button" class="layer-chip" data-layer="${esc(k.k)}" aria-pressed="${on}"><span class="layer-dot" style="background:${esc(k.color)}"></span>${esc(k.name)}</button>`;
    }).join('');
  }
  function renderMapRegions() {
    if (!mapRegions) return;
    mapRegions.innerHTML = (MD.regions || []).map((r) => `<button type="button" class="map-region" data-region="${esc(r.t)}" aria-label="${esc(r.name)} 지도 열기" style="left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%"><span>${esc(r.name)} ↗</span></button>`).join('');
  }

  function renderMapMarks() {
    if (!mapMarks) return;
    if (state.map.view === 'world') { mapMarks.innerHTML = ''; return; }
    const c = VIEW_TO_CODE[state.map.view];
    const list = visPins().filter((p) => p.c === c);
    mapMarks.innerHTML = list.map((p) => {
      const k = KIND_BY[p.k] || { color: '#888' };
      const done = isPinDone(p);
      const hi = isHi(p);
      const sel = state.map.selected === p.id;
      const glyph = p.k === 'q' ? 'Q' : p.k === 'n' ? '!' : p.k === 'p' ? '★' : '';
      const ring = 'htbi'.indexOf(p.k) >= 0 ? ' is-ring' : '';
      const label = `${p.n}${p.v != null ? ' · 권장 투력 ' + fmtNum(p.v) : ''}${p.l != null ? ' · Lv.' + p.l : ''}`;
      return `<div class="map-mk k-${p.k}${done ? ' is-done' : ''}${sel ? ' is-sel' : ''}${hi ? ' is-hi' : ''}" data-pin="${esc(p.id)}" data-kind="${p.k}" data-c="${p.c}" style="left:${p.x}px;top:${p.y}px;--c:${k.color}">` +
        `<button type="button" class="map-mk-btn${ring}" data-pin="${esc(p.id)}" aria-label="${esc(label)}"><u>${glyph}</u></button>` +
        (p.v != null ? `<em class="map-mk-cp${hi ? ' hi' : ''}">${fmtNum(p.v)}</em>` : '') +
        `</div>`;
    }).join('');
  }

  function renderMapList() {
    if (!mapList) return;
    const q = mapQuery.trim();
    const list = visPins().filter((p) => q || state.map.view === 'world' || p.c === VIEW_TO_CODE[state.map.view]);
    const cnt = $('#mapCount');
    if (cnt) cnt.textContent = `${list.length}개`;
    if (!list.length) {
      mapList.innerHTML = '<p class="map-list-empty">맞는 항목이 없어요. 다른 말로 찾아보거나 위 종류 버튼을 켜 보세요.</p>';
      return;
    }
    mapList.innerHTML = list.map((p) => {
      const k = KIND_BY[p.k] || { color: '#888' };
      const done = isPinDone(p);
      const hi = isHi(p);
      const small = (q || state.map.view === 'world') ? ` <small>${esc(CNAME[p.c])} · ${esc(k.name)}</small>` : '';
      const val = p.v != null ? fmtNum(p.v) : (p.l != null ? 'Lv.' + p.l : (p.k === 'b' ? '보스' : ''));
      return `<button type="button" class="map-list-item${done ? ' is-done' : ''}${hi ? ' is-hi' : ''}${state.map.selected === p.id ? ' is-sel' : ''}" data-pin="${esc(p.id)}"><i class="ml-dot" style="background:${esc(k.color)}"></i><span class="ml-name">${esc(p.n)}${small}</span><small class="ml-val">${esc(val)}</small></button>`;
    }).join('');
  }

  // 고정 시간표 보스: 다음 출현 시각 (KST 기준)
  function bossFixedNext(b, now) {
    if (!b) return null;
    now = now || Date.now();
    const k = new Date(now + 9 * 3600000); // UTC 필드 = KST 벽시계
    const dayStart = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - 9 * 3600000;
    if (b.times === 'sat') {
      const day = k.getUTCDay(); // 0=일 … 6=토
      let t = dayStart + ((6 - day + 7) % 7) * 86400000 + 1260 * 60000;
      if (t <= now) t += 7 * 86400000;
      return t;
    }
    if (Array.isArray(b.times) && b.times.length) {
      for (let i = 0; i < b.times.length; i++) {
        const t = dayStart + b.times[i] * 60000;
        if (t > now) return t;
      }
      return dayStart + b.times[0] * 60000 + 86400000;
    }
    return null;
  }

  function hideMapCard() { if (mapDetail) { mapDetail.hidden = true; mapDetail.innerHTML = ''; } }

  function showMapCard(p) {
    if (!p || !mapDetail) return;
    const k = KIND_BY[p.k] || { name: p.k };
    const cname = CNAME[p.c] || '';
    const done = isPinDone(p);
    const parts = [];
    parts.push(`<div class="map-detail-head"><div><div class="map-detail-title">${esc(p.n)}</div><div class="map-detail-badges"><span class="badge kind-${esc(p.k)}">${esc(k.name)}</span><span class="badge">${esc(cname)}</span>${p.l != null ? `<span class="badge">Lv.${p.l}</span>` : ''}${p.v != null ? `<span class="badge">권장 투력 ${fmtNum(p.v)}</span>` : ''}</div></div><button type="button" class="map-detail-close" data-detail-close aria-label="닫기">×</button></div>`);
    if (p.k === 'h') {
      if (state.map.cp == null) parts.push(`<p>권장 투력 <b>${fmtNum(p.v)}</b> · 내 투력을 입력하면 지금 갈 수 있는지 알려드려요.</p>`);
      else if (isHi(p)) parts.push(`<p class="cp-warn">권장 투력 ${fmtNum(p.v)} — 내 투력보다 ${fmtNum(p.v - state.map.cp)} 높아요.</p>`);
      else parts.push(`<p class="cp-ok">✔ 권장 투력 ${fmtNum(p.v)} — 지금 투력으로 갈 수 있어요.</p>`);
      if (p.m) parts.push(`<p>몬스터: ${esc(p.m)}</p>`);
      else parts.push('<p class="muted">레벨과 몬스터 자료는 아직 없어요.</p>');
    } else if (p.k === 't') {
      if (p.h) parts.push(`<p>${esc(p.h)}</p>`);
    } else if (p.k === 'b') {
      const boss = p.bossId ? D.BOSSES.find((b) => b.id === p.bossId) : null;
      if (p.z) parts.push(`<p>위치: ${esc(p.z)}</p>`);
      if (p.hp) parts.push(`<p>체력 <b>${esc(p.hp)}</b></p>`);
      const sched = boss ? boss.schedule : (p.s || '');
      if (sched) parts.push(`<p>출현: ${esc(sched)}</p>`);
      const nx = bossFixedNext(boss, Date.now());
      if (boss && nx) parts.push(`<p class="md-next">⏰ 다음 출현: <b>${fmtKST(nx)}</b> · <span data-map-cd="${esc(p.id)}">${fmtHMS(nx - Date.now())}</span> 남음</p>`);
      else if (!boss && p.s) parts.push(`<p class="md-next">⏰ ${esc(p.s)}</p>`);
      else if (!p.s) parts.push('<p class="muted">출현 시간은 게임의 보스 현황에서 확인해주세요.</p>');
      if (boss && boss.drops) parts.push(`<p class="muted">주요 보상: ${esc(boss.drops)}</p>`);
    } else if (p.k === 'q') {
      if (p.h) parts.push(`<p>${esc(p.h)}</p>`);
      if (p.r) parts.push(`<p class="muted">먼저 할 것: ${esc(p.r)}</p>`);
      if (p.g) parts.push(`<p class="muted">좌표 ${esc(p.g)}</p>`);
      const q = p.qid ? D.QUESTS.find((x) => x.id === p.qid) : null;
      if (q) {
        parts.push(`<dl><dt>단계</dt><dd>${esc(q.step)} · ${esc(q.place)}</dd>${p.h ? '' : `<dt>단서</dt><dd>${esc(q.clue)}</dd>`}<dt>정답</dt><dd><b>${esc(q.answer)}</b></dd><dt>보상</dt><dd>${esc(q.reward)}</dd></dl>`);
      }
    } else if (p.k === 'n') {
      if (p.h) parts.push(`<p>${esc(p.h)}</p>`);
      if (p.g) parts.push(`<p class="muted">좌표 ${esc(p.g)}</p>`);
    } else if (p.k === 'i') {
      if (p.h) parts.push(`<p>${esc(p.h)}</p>`);
      if (p.note) parts.push(`<p class="muted">${esc(p.note)}</p>`);
    } else if (p.k === 'p') {
      parts.push('<p class="muted">내가 지도에 남긴 핀 · 이 브라우저에만 저장돼요.</p>');
    }
    const acts = [];
    if (p.k === 'q' || p.k === 'n' || p.k === 'b') {
      acts.push(`<button type="button" class="btn small${done ? '' : ' primary'}" data-map-done="${esc(p.id)}" aria-pressed="${done}">${done ? '✔ 완료함 (해제)' : '✔ 완료 체크'}</button>`);
    }
    if (p.g) acts.push(`<button type="button" class="btn small" data-copy="${esc(p.g)}">좌표 복사</button>`);
    if (p.qid) acts.push(`<button type="button" class="btn small ghost" data-goto-quest="${esc(p.qid)}">퀘스트 카드로</button>`);
    if (p.k === 'b' && p.bossId) acts.push(`<button type="button" class="btn small ghost" data-boss-goto="${esc(p.bossId)}">숙제 탭 보스 타이머</button>`);
    if (p.k === 'p') acts.push(`<button type="button" class="btn small danger" data-pin-del="${esc(p.id)}">핀 지우기</button>`);
    acts.push('<button type="button" class="btn small ghost" data-detail-close>닫기</button>');
    parts.push(`<div class="map-detail-actions">${acts.join('')}</div>`);
    mapDetail.innerHTML = parts.join('');
    mapDetail.hidden = false;
  }
  function refreshMapCard() {
    if (!state.map.selected) return;
    const p = findPin(state.map.selected);
    if (p) showMapCard(p); else { state.map.selected = null; hideMapCard(); }
  }

  function toggleMapDone(pinId) {
    const p = findPin(pinId);
    if (!p) return;
    if (p.qid) {
      if (state.questDone.has(p.qid)) state.questDone.delete(p.qid); else state.questDone.add(p.qid);
      saveQuestDone(); updateQuestProgress(); renderQuests();
      toast(state.questDone.has(p.qid) ? `✔ 완료: ${p.n}` : `↩ 완료 해제: ${p.n}`);
    } else {
      if (state.mapDone.has(p.id)) state.mapDone.delete(p.id); else state.mapDone.add(p.id);
      saveMapDone();
      toast(state.mapDone.has(p.id) ? `✔ 완료: ${p.n}` : `↩ 완료 해제: ${p.n}`);
    }
    renderMapMarks(); renderMapList(); showMapCard(p);
  }

  function curImage() { return MD.images[VIEW_TO_CODE[state.map.view]] || MD.images.W || { w: 573, h: 470, src: './images/map-world.jpg' }; }
  function applyMapTransform() {
    const im = curImage();
    const r = mapView.getBoundingClientRect();
    if (!r.width || !r.height) { mapNeedsFit = true; return; }
    const minS = Math.min(r.width / im.w, r.height / im.h) * 0.9;
    mv.s = Math.max(minS, Math.min(3, mv.s));
    mv.x = Math.min(r.width / 2, Math.max(r.width / 2 - im.w * mv.s, mv.x));
    mv.y = Math.min(r.height / 2, Math.max(r.height / 2 - im.h * mv.s, mv.y));
    mapCanvas.style.transform = `translate(${mv.x}px, ${mv.y}px) scale(${mv.s})`;
    mapCanvas.style.setProperty('--s', String(1 / mv.s));
  }
  function fitMap() {
    const im = curImage();
    const r = mapView.getBoundingClientRect();
    if (!r.width || !r.height) { mapNeedsFit = true; return; }
    mv.s = Math.min(r.width / im.w, r.height / im.h);
    mv.x = (r.width - im.w * mv.s) / 2;
    mv.y = (r.height - im.h * mv.s) / 2;
    applyMapTransform();
    mapNeedsFit = false;
  }
  function zoomMapAt(f, cx, cy) {
    const r = mapView.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (cx == null) cx = r.width / 2;
    if (cy == null) cy = r.height / 2;
    const im = curImage();
    const minS = Math.min(r.width / im.w, r.height / im.h) * 0.9;
    const old = mv.s;
    const ns = Math.max(minS, Math.min(3, mv.s * f));
    if (Math.abs(ns - old) < 0.0001) return;
    mv.x = cx - (cx - mv.x) * (ns / old);
    mv.y = cy - (cy - mv.y) * (ns / old);
    mv.s = ns;
    applyMapTransform();
  }

  function setAddingPin(on) {
    addingPin = !!on;
    if (mapView) mapView.classList.toggle('add-pin', addingPin);
    if (mapPinAddBtn) mapPinAddBtn.setAttribute('aria-pressed', String(addingPin));
  }

  function setMapView(vid) {
    if (!VIEW_TO_CODE[vid]) vid = 'world';
    state.map.view = vid;
    state.map.selected = null;
    hideMapCard();
    const isWorld = vid === 'world';
    mapWorld.hidden = !isWorld;
    mapCanvas.hidden = isWorld;
    if (mapControls) mapControls.hidden = isWorld;
    setAddingPin(false);
    if (isWorld) {
      mapMarks.innerHTML = '';
      mapNeedsFit = false;
      sizeMapWorld();
    } else {
      const im = curImage();
      if (mapImg.getAttribute('data-src') !== im.src) {
        mapImg.setAttribute('data-src', im.src);
        mapImg.src = im.src;
        mapImg.width = im.w; mapImg.height = im.h;
        mapImg.alt = im.name + ' 지도';
      }
      if (state.tab === 'map' && mapView.getBoundingClientRect().width > 0) fitMap(); else mapNeedsFit = true;
      renderMapMarks();
    }
    renderMapTabs();
    renderMapList();
    updateMapBest();
  }

  function sizeMapWorld() {
    if (!mapWorld) return;
    const inner = mapWorld.querySelector('.map-world-inner');
    const r = mapView.getBoundingClientRect();
    if (!inner || !r.width || !r.height) return;
    const w = Math.min(r.width, r.height * 573 / 470);
    inner.style.width = w + 'px';
    inner.style.height = (w * 470 / 573) + 'px';
  }

  function mapShown() {
    renderMapTabs();
    if (state.map.view === 'world') { sizeMapWorld(); renderMapList(); updateMapBest(); return; }
    if (mapNeedsFit) fitMap(); else applyMapTransform();
    renderMapMarks(); renderMapList(); updateMapBest();
    if (state.map.selected) showMapCard(findPin(state.map.selected) || undefined);
  }

  function centerOnPin(p) {
    const r = mapView.getBoundingClientRect();
    if (!r.width || !r.height) { mapNeedsFit = true; return; }
    const im = curImage();
    const fitS = Math.min(r.width / im.w, r.height / im.h);
    mv.s = Math.min(3, Math.max(mv.s, fitS * 2.4, 0.55));
    // 상세 카드(데스크톱 왼쪽 아래 · 모바일 아래쪽)에 가리지 않는 자리에 핀을 둔다
    const wide = r.width >= 700;
    mv.x = r.width * (wide ? 0.64 : 0.5) - p.x * mv.s;
    mv.y = r.height * (wide ? 0.46 : 0.34) - p.y * mv.s;
    applyMapTransform();
  }

  function pickPin(id, opts = {}) {
    const p = findPin(id);
    if (!p) return;
    const view = CODE_TO_VIEW[p.c] || state.map.view;
    if (state.map.view !== view) setMapView(view);
    state.map.selected = p.id;
    if (opts.move) centerOnPin(p);
    renderMapMarks(); renderMapList(); showMapCard(p);
    if (state.tab === 'map') setUrlHash('#map=' + encodeURIComponent(p.id));
  }

  function resolveMapPin(world, pinId) {
    if (!pinId) return null;
    if (pinId.indexOf('q-') === 0) return MD.questLinks[pinId.slice(2)] || null;
    if (pinId.indexOf('boss-') === 0) return MD.bossLinks[pinId.slice(5)] || null;
    if (pinId.indexOf('in-') === 0) return 'I' + pinId.slice(3);
    return pinId;
  }

  function openMap(world, pinId) {
    const target = resolveMapPin(world, pinId);
    let pin = target ? findPin(target) : null;
    if (!pin && pinId) pin = findPin(pinId);
    const view = pin ? (CODE_TO_VIEW[pin.c] || 'lorancia') : (world || 'lorancia');
    switchTab('map', { noScroll: true });
    setMapView(view);
    if (pin) {
      if (state.map.off.includes(pin.k)) {
        state.map.off = state.map.off.filter((k) => k !== pin.k);
        saveMapState(); renderMapLayers(); renderMapMarks();
      }
      if (mapQuery && !((pinHay.get(pin.id) || pinHayText(pin)).includes(mapQuery.trim().toLowerCase()))) {
        mapQuery = ''; if (mapSearchEl) mapSearchEl.value = '';
        renderMapMarks(); renderMapList();
      }
      pickPin(pin.id, { move: true });
    }
    setUrlHash(hashForTab('map'));
    if (mapStage && mapStage.scrollIntoView) mapStage.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function addCustomPin(clientX, clientY) {
    if (state.map.view === 'world') return;
    const r = mapView.getBoundingClientRect();
    const x = (clientX - r.left - mv.x) / mv.s;
    const y = (clientY - r.top - mv.y) / mv.s;
    const im = curImage();
    if (x < 0 || y < 0 || x > im.w || y > im.h) { toast('지도 안쪽을 눌러 주세요'); return; }
    let n = 1;
    state.map.pins.forEach((p) => { const mm = /^내 핀 (\d+)/.exec(p.n || ''); if (mm) n = Math.max(n, +mm[1] + 1); });
    const pin = { id: 'p' + Date.now(), c: VIEW_TO_CODE[state.map.view], k: 'p', n: '내 핀 ' + n, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    state.map.pins.push(pin);
    state.map.off = state.map.off.filter((k) => k !== 'p');
    saveMapState(); rebuildPinHay(); setAddingPin(false); renderMapLayers();
    state.map.selected = pin.id;
    renderMapMarks(); renderMapList(); showMapCard(pin);
    toast(`📍 ${pin.n}을(를) 추가했어요 (이 기기에 저장)`);
  }
  function deleteCustomPin(id) {
    const p = state.map.pins.find((x) => x.id === id);
    if (!p) return;
    state.map.pins = state.map.pins.filter((x) => x.id !== id);
    saveMapState(); rebuildPinHay();
    state.map.selected = null; hideMapCard();
    renderMapMarks(); renderMapList();
    toast(`🗑️ ${p.n}을(를) 지웠어요`);
  }

  function renderIndoorList() {
    $('#mapIndoor').innerHTML = `
    <div class="card">
      <h3 class="card-title">실내 · 동굴 메아리돌 입구 요약 <span class="badge">로랜시아 6곳 · 에필로리아 3곳</span></h3>
      <p class="card-desc">야외만 돌고 9개가 모자라면 건물·지하 통로·동굴 안을 확인하세요. 실내 메아리돌은 로랜시아 6곳(서쪽 지하 통로 2 · 해저 동굴 1 · 공용 스킬북 상점 1 · 신전 1 · 은행 1), 에필로리아 3곳(여관 · 보석+잡화 상점 · 요새 본부)이에요. 위치는 대략적인 자리예요.</p>
      <div class="indoor-list">
        ${D.INDOOR.map((i) => `<button type="button" class="indoor-item" data-indoor-pin="in-${esc(i.id)}" data-indoor-world="${esc(i.world)}"><span>${esc(i.name)}<small>${esc(i.count)} · ${esc(i.note)}</small></span><span class="badge">${esc(WORLD_NAME[i.world])} ↗</span></button>`).join('')}
      </div>
    </div>`;
  }

  function catBadge(cat) { return `<span class="badge ${cat}">${CAT_LABEL[cat] || cat}</span>`; }

  function mapHydrate() {
    loadMapState(); rebuildPinHay();
    if (mapCpEl) mapCpEl.value = state.map.cp == null ? '' : state.map.cp;
    renderMapLayers(); renderMapTabs();
    if (state.map.selected && !findPin(state.map.selected)) { state.map.selected = null; hideMapCard(); }
    if (state.tab === 'map') mapShown();
    else { renderMapMarks(); renderMapList(); updateMapBest(); }
    renderHomeCp();
  }

  function initMap() {
    loadMapState();
    rebuildPinHay();
    renderMapRegions();
    renderMapLayers();
    renderIndoorList();
    if (mapCpEl) mapCpEl.value = state.map.cp == null ? '' : state.map.cp;
    setMapView('world');

    $('#worldTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-world]');
      if (b) setMapView(b.dataset.world);
    });
    if (mapRegions) mapRegions.addEventListener('click', (e) => {
      const b = e.target.closest('[data-region]');
      if (!b) return;
      const v = CODE_TO_VIEW[b.dataset.region];
      if (v) setMapView(v);
    });
    $('#mapLayers').addEventListener('click', (e) => {
      const b = e.target.closest('[data-layer]');
      if (!b) return;
      const k = b.dataset.layer;
      state.map.off = state.map.off.includes(k) ? state.map.off.filter((x) => x !== k) : state.map.off.concat(k);
      saveMapState(); renderMapLayers();
      if (state.map.selected) {
        const sel = findPin(state.map.selected);
        if (sel && state.map.off.includes(sel.k)) { state.map.selected = null; hideMapCard(); }
      }
      renderMapMarks(); renderMapList();
    });
    mapSearchEl.addEventListener('input', () => { mapQuery = mapSearchEl.value; renderMapMarks(); renderMapList(); });
    mapCpEl.addEventListener('input', () => {
      const raw = mapCpEl.value.trim();
      state.map.cp = raw === '' ? null : Math.max(0, parseInt(raw, 10) || 0);
      saveMapState(); renderMapMarks(); renderMapList(); updateMapBest(); refreshMapCard(); renderHomeCp();
    });
    $('#mapZoomIn').addEventListener('click', () => zoomMapAt(1.4));
    $('#mapZoomOut').addEventListener('click', () => zoomMapAt(1 / 1.4));
    $('#mapReset').addEventListener('click', () => { if (state.map.view !== 'world') fitMap(); });
    mapPinAddBtn.addEventListener('click', () => {
      if (state.map.view === 'world') { toast('대륙 지도에서 내 핀을 남길 수 있어요'); return; }
      setAddingPin(!addingPin);
      toast(addingPin ? '📍 지도를 눌러 내 핀을 남기세요' : '핀 추가를 취소했어요');
    });

    const pt = new Map();
    let mapMoved = false, pinchDist = 0;
    mapView.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#mapDetail, #mapControls, #mapWorld')) return;
      if (state.map.view === 'world') return;
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (pt.size === 1) mapMoved = false;
      pinchDist = 0;
    });
    window.addEventListener('pointermove', (e) => {
      const p = pt.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (!mapMoved && pt.size === 1 && Math.hypot(dx, dy) < 5) return;
      mapMoved = true;
      mapView.classList.add('dragging');
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (pt.size === 1) {
        mv.x += dx; mv.y += dy; applyMapTransform();
      } else {
        const vals = Array.from(pt.values());
        const a = vals[0], b2 = vals[1];
        const n = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
        const r = mapView.getBoundingClientRect();
        if (pinchDist) zoomMapAt(n / pinchDist, (a[0] + b2[0]) / 2 - r.left, (a[1] + b2[1]) / 2 - r.top);
        pinchDist = n;
      }
    });
    const endPointer = (e) => {
      if (!pt.delete(e.pointerId)) return;
      pinchDist = 0;
      mapView.classList.remove('dragging');
      if (addingPin && !mapMoved && e.type === 'pointerup' && !(e.target.closest && e.target.closest('.map-mk, .map-mk-btn'))) {
        addCustomPin(e.clientX, e.clientY);
      }
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    mapView.addEventListener('click', (e) => {
      if (mapMoved) return;
      const btn = e.target.closest('.map-mk-btn[data-pin]');
      if (btn) pickPin(btn.dataset.pin);
    });
    mapView.addEventListener('wheel', (e) => {
      if (e.target.closest('#mapDetail')) return;
      if (state.map.view === 'world') return;
      e.preventDefault();
      const r = mapView.getBoundingClientRect();
      zoomMapAt(Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    mapDetail.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-detail-close')) { state.map.selected = null; hideMapCard(); renderMapMarks(); renderMapList(); return; }
      if (b.dataset.mapDone) { toggleMapDone(b.dataset.mapDone); return; }
      if (b.dataset.pinDel) { deleteCustomPin(b.dataset.pinDel); return; }
      if (b.dataset.gotoQuest) { gotoQuestCard(b.dataset.gotoQuest); return; }
      if (b.dataset.bossGoto) {
        switchTab('daily', { noScroll: true });
        const row = document.querySelector(`[data-boss-row="${b.dataset.bossGoto}"]`);
        if (row && row.scrollIntoView) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
    });
    mapList.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pin]');
      if (b) pickPin(b.dataset.pin, { move: true });
    });
    $('#mapIndoor').addEventListener('click', (e) => {
      const b = e.target.closest('[data-indoor-pin]');
      if (b) openMap(b.dataset.indoorWorld || state.map.view, b.dataset.indoorPin);
    });
    if (window.ResizeObserver && mapView) {
      new ResizeObserver(() => {
        if (state.tab !== 'map') return;
        if (state.map.view === 'world') sizeMapWorld();
        else if (mapNeedsFit) fitMap(); else applyMapTransform();
      }).observe(mapView);
    }
  }

  // 기존 코드 호환용 (퀘스트 완료 변경 등 지도 갱신)
  function renderPins() { renderMapMarks(); renderMapList(); updateMapBest(); refreshMapCard(); }

  // ════════════════════ 퀘스트 ════════════════════
  // el-v11: 핵심·쪽지 39 ↔ 전체 퀘스트 619 이름이 같은 퀘스트 연결 (지도 퀘스트 핀은 qid 로 state.questDone 과 이미 연결)
  const CORE_QEXT_BRIDGE = { q01: 'h1', q02: 'h2', q03: 'h3', q04: 'h4', q05: 'h5', q06: 'h6', q07: 'h7', q08: 'h8', q09: 'h9', q10: 'h10', q11: 'h11', q12: 'h12', q13: 'h21', q14: 'h33', q15: 'h32', q16: 'h34', q17: 'h38', q18: 'h30', q19: 'h31', q20: 'h40', q21: 'h35', q22: 'h36', q23: 'h37', q25: 'h41', q26: 's81', q27: 's85', q28: 'h51', q29: 'h52', q30: 'h53', q31: 'h55', q32: 'h39', q33: 'h58', q34: 'h56', q35: 'h57', q36: 'h59', q37: 'h54', q38: 'h60', q39: 'h61' };
  const QEXT_BRIDGE_CORE = {};
  Object.keys(CORE_QEXT_BRIDGE).forEach((k) => { QEXT_BRIDGE_CORE[CORE_QEXT_BRIDGE[k]] = k; });
  const QEXT_TOTAL = 619;
  const QREW_ORDER = ['exp', 'galid', 'item', 'coin', 'set'];
  const QREW_LABEL = { exp: '경험치', galid: '갈리드', item: '아이템', coin: '공헌 주화', set: '세트·효과' };

  function saveQuestDone() { store.set(K.quests, JSON.stringify([...state.questDone])); }
  function updateQuestProgress() {
    const el = $('#questProgress');
    if (el) el.textContent = `완료 ${state.questDone.size} / ${D.QUESTS.length}`;
  }
  function toggleQuestDone(id) {
    const on = !state.questDone.has(id);
    if (on) state.questDone.add(id); else state.questDone.delete(id);
    saveQuestDone();
    // el-v11: 전체 619 목록에 같은 이름의 퀘스트가 있으면 함께 체크/해제
    const bq = CORE_QEXT_BRIDGE[id];
    if (bq) {
      if (on) state.qextDone.add(bq); else state.qextDone.delete(bq);
      store.set(K.qextDone, JSON.stringify([...state.qextDone]));
    }
    updateQuestProgress();
    renderQuests();
    renderPins();
    if (qextRows) renderQext();
    renderQuestOverall();
    const q = D.QUESTS.find((x) => x.id === id);
    toast(on ? `✔ 완료: ${q.title}` : `↩ 완료 해제: ${q.title}`);
  }

  function questMatches(q) {
    if (state.quests.filter !== 'all' && q.cat !== state.quests.filter) return false;
    const query = state.quests.query.trim().toLowerCase();
    if (!query) return true;
    const hay = [q.title, q.step, q.place, q.clue, q.answer, q.prereq, q.reward, `${q.x}`, `${q.y}`, `${q.x},${q.y}`, `${q.x}, ${q.y}`, WORLD_NAME[q.world], CAT_LABEL[q.cat]].join(' ').toLowerCase();
    return query.split(/\s+/).every((t) => hay.includes(t));
  }

  function renderQuests() {
    const list = $('#questList');
    const items = D.QUESTS.filter(questMatches);
    $$('#questFilters .chip').forEach((c) => c.classList.toggle('is-active', c.dataset.qfilter === state.quests.filter));
    updateQuestProgress();
    renderQuestOverall();
    if (!items.length) {
      list.innerHTML = '<div class="quest-empty">조건에 맞는 퀘스트가 없어요. 검색어나 필터를 바꿔 보세요.</div>';
      return;
    }
    list.innerHTML = items.map((q) => {
      const done = state.questDone.has(q.id);
      const bq = CORE_QEXT_BRIDGE[q.id];
      return `<article class="quest-card${done ? ' is-done' : ''}" id="quest-card-${esc(q.id)}" data-quest="${esc(q.id)}" data-cat="${esc(q.cat)}">
        <div class="quest-top">
          <input type="checkbox" class="quest-check" data-qcheck="${esc(q.id)}" ${done ? 'checked' : ''} aria-label="${esc(q.title)} 완료 체크">
          <div class="quest-main">
            <div class="quest-title-line"><span class="quest-title">${esc(q.title)}</span>${catBadge(q.cat)}<span class="quest-step">${esc(q.step)} · Lv.${q.lv}</span></div>
            <div class="quest-meta"><span>${esc(q.place)} (${q.x}, ${q.y})</span><span>${esc(WORLD_NAME[q.world])}</span></div>
            <div class="quest-body">
              <div><b>단서</b> · ${esc(q.clue)}</div>
              <div><b>정답</b> · <span class="ans">${esc(q.answer)}</span></div>
              <div><b>선행</b> · ${esc(q.prereq)}</div>
              <div><b>보상</b> · ${esc(q.reward)}</div>
            </div>
            <div class="quest-actions">
              <button type="button" class="btn small primary" data-quest-map="${esc(q.id)}">지도에서 보기</button>
              <button type="button" class="btn small ghost" data-copy="${q.x}, ${q.y}">좌표 복사</button>
              ${bq ? `<button type="button" class="btn small ghost" data-qext-goto="${esc(bq)}">전체 619에서 보기</button>` : ''}
            </div>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  function gotoQuestCard(id) {
    state.quests.filter = 'all';
    state.quests.query = '';
    const s = $('#questSearch'); if (s) s.value = '';
    setQuestSubtab('core');
    renderQuests();
    switchTab('quests', { noScroll: true });
    const card = document.getElementById('quest-card-' + id);
    if (card) {
      if (card.scrollIntoView) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
      card.classList.remove('flash');
      void card.offsetWidth;
      card.classList.add('flash');
    }
  }

  // ── 전체 퀘스트 (메인 232 · 서브 272 · 히든 115 · data/quests_ext.json 지연 로드) ──
  const QEXT_PAGE = 50;
  let qextFile = null;
  let qextRows = null;
  let qextHay = null;
  let qextTok = null;    // el-v11: 행별 보상 토큰 [{raw, name, qty, cat}]
  let qextCats = null;   // 행별 보상 종류 Set
  let qextTgt = null;    // 행별 목표(할 일) 파싱 {kind, name, qty}

  function qextSplitTokens(s) {
    if (!s) return [];
    const out = [];
    String(s).split('/').forEach((seg) => {
      seg.split(/,(?!\d{3}(?:\D|$))/).forEach((p) => { const t = p.trim(); if (t) out.push(t); });
    });
    return out;
  }
  function qextTokName(raw) {
    let t = raw.replace(/\s*[×xX]\s*[\d,]+\s*$/, '');
    t = t.replace(/\s+[\d,]+\s*$/, '');
    return t.trim();
  }
  function qextTokQty(raw) {
    const m = /[×xX]\s*([\d,]+)\s*$/.exec(raw) || /\s([\d,]+)\s*$/.exec(raw);
    if (!m) return null;
    const n = parseInt(m[1].replace(/,/g, ''), 10);
    return Number.isFinite(n) ? n : null;
  }
  function qextTokCat(raw, name) {
    if (name.indexOf('경험치') === 0) return 'exp';
    if (name === '갈리드') return 'galid';
    if (name.indexOf('공헌 주화') >= 0) return 'coin';
    if (name.indexOf(' · ') >= 0 || name.indexOf('+') >= 0) return 'set';
    return 'item';
  }
  function qextParseReward(s) {
    return qextSplitTokens(s).map((raw) => {
      const name = qextTokName(raw);
      return { raw, name, qty: qextTokQty(raw), cat: qextTokCat(raw, name) };
    }).filter((t) => t.name);
  }
  function qextParseTarget(s) {
    if (!s) return null;
    let m = /에게\s+(.+?)\s*(\d+)\s*개/.exec(s) || /^(.+?)\s+(\d+)\s*개/.exec(s);
    if (m) return { kind: 'item', name: m[1].trim(), qty: +m[2] };
    m = /^(.+?)\s*처치\s*[×x]\s*([\d,]+)/.exec(s);
    if (m) return { kind: 'monster', name: m[1].trim(), qty: parseInt(m[2].replace(/,/g, ''), 10) };
    m = /([가-힣A-Za-z0-9()]+)\s*낚기\s*[×x]\s*([\d,]+)/.exec(s);
    if (m) return { kind: 'item', name: m[1].trim(), qty: parseInt(m[2].replace(/,/g, ''), 10) };
    return null;
  }
  function qextPrepRows() {
    qextTok = qextRows.map((r) => qextParseReward(r[9]));
    qextCats = qextTok.map((toks) => { const s = new Set(); toks.forEach((t) => s.add(t.cat)); return s; });
    qextTgt = qextRows.map((r) => qextParseTarget(r[5]));
  }

  function ensureQuestsExt() {
    if (!qextFile) {
      qextFile = fetch('./data/quests_ext.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
        qextRows = j.rows;
        qextHay = qextRows.map((r) => [r[1], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11]].filter(Boolean).join(' ').toLowerCase());
        qextPrepRows();
        return j;
      }).catch((err) => { qextFile = null; throw err; });
    }
    return qextFile;
  }

  function setQuestSubtab(sub, opts) {
    const valid = ['core', 'main', 'sub', 'hidden'];
    if (!valid.includes(sub)) sub = 'core';
    state.quests.subtab = sub;
    if (!opts || !opts.keepCross) state.qext.cross = null;
    $$('#questSubtabs .qsub-tab').forEach((b) => { const on = b.dataset.qtab === sub; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const core = sub === 'core';
    const pc = $('#questPaneCore'), pe = $('#questPaneExt');
    if (pc) pc.hidden = !core;
    if (pe) pe.hidden = core;
    if (!core) {
      state.qext.page = 0;
      if (!qextRows) {
        const list = $('#qextList');
        if (list) list.innerHTML = '<div class="quest-empty">전체 퀘스트를 불러오는 중…</div>';
        const meta = $('#qextMeta'); if (meta) meta.textContent = '';
        ensureQuestsExt().then(() => { if (state.quests.subtab === sub) renderQext(); }).catch(() => {
          const l = $('#qextList'); if (l) l.innerHTML = '<div class="quest-empty">전체 퀘스트 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
        });
      } else renderQext();
    } else { renderQuestOverall(); renderBackBars(); }
  }

  // el-v11: 아이템·몬스터 이름 경계 검사 (할 일 문장 안에서 목표 찾기)
  function nameBoundaryRe(name) { return new RegExp('(^|[\\s,/(])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[\\s,)×x0-9])'); }
  const qextItemRe = new Map();
  function questMatchesItem(idx, name) {
    if (!name || !qextRows) return false;
    const r = qextRows[idx];
    const toks = (qextTok && qextTok[idx]) || [];
    if (toks.some((t) => t.name === name)) return true;
    const tg = qextTgt && qextTgt[idx];
    if (tg && tg.kind === 'item' && tg.name === name) return true;
    if (name.length >= 2) {
      let re = qextItemRe.get(name);
      if (!re) { re = nameBoundaryRe(name); qextItemRe.set(name, re); }
      if (re.test(r[5] || '')) return true;
    }
    return false;
  }
  const qextMonRe = new Map();
  function questMatchesMonster(idx, name) {
    if (!name || !qextRows) return false;
    let re = qextMonRe.get(name);
    if (!re) { re = nameBoundaryRe(name); qextMonRe.set(name, re); }
    return re.test(qextRows[idx][5] || '');
  }

  function qextMatch(r, idx) {
    const cr = state.qext.cross;
    if (!cr) {
      if (r[0] !== state.quests.subtab) return false;
    } else if (cr.type === 'item') {
      if (!questMatchesItem(idx, cr.name)) return false;
    } else if (cr.type === 'monster') {
      if (!questMatchesMonster(idx, cr.name)) return false;
    }
    const done = state.qextDone.has(r[1]);
    if (state.qext.status === 'todo' && done) return false;
    if (state.qext.status === 'done' && !done) return false;
    if (state.qext.reward !== 'all' && qextCats && !qextCats[idx].has(state.qext.reward)) return false;
    if (state.qext.lv !== 'all') {
      const p = state.qext.lv.split('-'); const a = +p[0], b = +p[1]; const qlv = r[2] == null ? 0 : r[2];
      if (qlv < a || qlv > b) return false;
    }
    const q = state.qext.q.trim().toLowerCase();
    if (q && !q.split(/\s+/).every((t) => qextHay[idx].includes(t))) return false;
    return true;
  }

  function qextRewardHTML(r, idx) {
    if (!r[9]) return '';
    const toks = (qextTok && qextTok[idx]) || [];
    const chips = toks.map((t) => {
      if (t.cat === 'item') return `<button type="button" class="cx-link qrew qrew-item" data-cx-item="${esc(t.name)}" title="${esc(t.name)} — 아이템 도감에서 보기">${esc(t.raw)}</button>`;
      return `<span class="qrew qrew-${t.cat}">${esc(t.raw)}</span>`;
    }).join('');
    return `<div class="qext-reward"><b>보상</b> · <span class="qrew-line">${chips || esc(r[9])}</span></div>`;
  }
  function qextTargetHTML(idx) {
    const tg = qextTgt && qextTgt[idx];
    if (!tg) return '';
    const qty = tg.qty ? ` ×${fmtNum(tg.qty)}` : '';
    if (tg.kind === 'monster') return `<div class="qext-target"><b>목표</b> · <button type="button" class="cx-link qlink qlink-mon" data-cx-monster-target="${esc(tg.name)}" title="${esc(tg.name)} — 몬스터 도감에서 보기">${esc(tg.name)}${qty}</button></div>`;
    return `<div class="qext-target"><b>목표</b> · <button type="button" class="cx-link qlink qlink-item" data-cx-item="${esc(tg.name)}" title="${esc(tg.name)} — 아이템 도감에서 보기">${esc(tg.name)}${qty}</button></div>`;
  }

  function qextCardHTML(r, idx) {
    const done = state.qextDone.has(r[1]);
    const parts = [];
    if (r[5]) parts.push(`<div><b>할 일</b> · ${esc(r[5])}</div>`);
    parts.push(qextTargetHTML(idx));
    if (r[6]) parts.push(`<div><b>정답</b> · <span class="ans">${esc(r[6])}</span></div>`);
    if (r[7]) parts.push(`<div><b>선행</b> · ${esc(r[7])}</div>`);
    if (r[8]) parts.push(`<div><b>위치</b> · ${esc(r[8])}</div>`);
    parts.push(qextRewardHTML(r, idx));
    if (r[10]) parts.push(`<div><b>이어짐</b> · ${esc(r[10])}</div>`);
    return `<article class="qext-card${done ? ' is-done' : ''}" data-kind="${esc(r[0])}" data-qext-id="${esc(r[1])}">
      <div class="qext-top">
        <input type="checkbox" class="quest-check qext-check" data-qext-check="${esc(r[1])}" ${done ? 'checked' : ''} aria-label="${esc(r[3])} 완료 체크">
        <div class="qext-main">
          <div class="qext-title-line"><span class="qext-title">${esc(r[3])}</span>${r[11] ? `<span class="cx-tag">${esc(r[11])}</span>` : ''}${QEXT_BRIDGE_CORE[r[1]] ? '<span class="cx-tag qext-linked" title="핵심·쪽지 39 퀘스트와 이름이 같아 완료 체크가 함께 바뀝니다">핵심 연결</span>' : ''}<span class="qext-id">${esc(String(r[1]).toUpperCase())} · Lv.${r[2] != null ? r[2] : '-'}</span></div>
          ${r[4] ? `<div class="qext-meta"><span>${esc(r[4])}</span></div>` : ''}
          <div class="qext-body">${parts.filter(Boolean).join('')}</div>
        </div>
      </div>
    </article>`;
  }

  function renderQextControls(kind) {
    if (!qextRows) return;
    let total = 0, doneN = 0;
    const catN = { all: 0, exp: 0, galid: 0, item: 0, coin: 0, set: 0 };
    qextRows.forEach((r, i) => {
      if (r[0] !== kind) return;
      total++;
      if (state.qextDone.has(r[1])) doneN++;
      catN.all++;
      (qextCats[i] || new Set()).forEach((c) => { if (catN[c] != null) catN[c]++; });
    });
    const st = $('#qextStatus');
    if (st) {
      const opts = [['all', `전체 ${fmtNum(total)}`], ['todo', `미완료 ${fmtNum(total - doneN)}`], ['done', `완료 ${fmtNum(doneN)}`]];
      st.innerHTML = opts.map(([v, l]) => `<button type="button" class="chip${state.qext.status === v ? ' is-active' : ''}" data-qstatus="${v}">${esc(l)}</button>`).join('');
    }
    const rw = $('#qextReward');
    if (rw) {
      const opts = [['all', `전체 보상 ${fmtNum(catN.all)}`]].concat(QREW_ORDER.map((c) => [c, `${QREW_LABEL[c]} ${fmtNum(catN[c])}`]));
      rw.innerHTML = opts.map(([v, l]) => `<button type="button" class="chip${state.qext.reward === v ? ' is-active' : ''}" data-qreward="${v}">${esc(l)}</button>`).join('');
    }
    const cb = $('#qextCrossBar');
    if (cb) {
      const cr = state.qext.cross;
      if (cr) {
        cb.hidden = false;
        cb.innerHTML = `<span>『<b>${esc(cr.name)}</b>』${cr.type === 'item' ? '이(가) 보상·목표인 퀘스트' : '이(가) 목표인 퀘스트'}만 전체 619건에서 보고 있어요</span><button type="button" class="btn small ghost" data-qext-cross-clear="1">필터 해제 ✕</button>`;
      } else { cb.hidden = true; cb.innerHTML = ''; }
    }
  }

  function renderQext() {
    if (!qextRows) return;
    const list = $('#qextList');
    const kind = state.quests.subtab;
    const idxs = [];
    for (let i = 0; i < qextRows.length; i++) if (qextMatch(qextRows[i], i)) idxs.push(i);
    const total = idxs.length;
    const pages = Math.max(1, Math.ceil(total / QEXT_PAGE));
    if (state.qext.page >= pages) state.qext.page = pages - 1;
    if (state.qext.page < 0) state.qext.page = 0;
    const slice = idxs.slice(state.qext.page * QEXT_PAGE, (state.qext.page + 1) * QEXT_PAGE);
    list.innerHTML = total ? slice.map((i) => qextCardHTML(qextRows[i], i)).join('') : '<div class="quest-empty">조건에 맞는 퀘스트가 없어요. 검색어나 레벨 범위를 바꿔 보세요.</div>';
    const pr = $('#qextProgress');
    if (state.qext.cross) {
      const md = idxs.filter((i) => state.qextDone.has(qextRows[i][1])).length;
      if (pr) pr.textContent = `완료 ${fmtNum(md)} / ${fmtNum(total)}`;
    } else {
      let kindTotal = 0, doneCount = 0;
      qextRows.forEach((r) => { if (r[0] === kind) { kindTotal++; if (state.qextDone.has(r[1])) doneCount++; } });
      if (pr) pr.textContent = `완료 ${fmtNum(doneCount)} / ${fmtNum(kindTotal)}`;
    }
    const meta = $('#qextMeta');
    if (meta) meta.textContent = `총 ${fmtNum(total)}건 · ${state.qext.page + 1} / ${pages} 페이지`;
    renderPager($('#qextPager'), state.qext.page, pages, 'data-qext-page');
    renderQextControls(kind);
    renderQuestOverall();
    renderBackBars();
  }

  function toggleQextDone(id) {
    const on = !state.qextDone.has(id);
    if (on) state.qextDone.add(id); else state.qextDone.delete(id);
    store.set(K.qextDone, JSON.stringify([...state.qextDone]));
    // el-v11: 핵심·쪽지 39 의 같은 퀘스트 + 지도 퀘스트 핀 완료 표시도 함께 바뀜
    const cq = QEXT_BRIDGE_CORE[id];
    if (cq) {
      if (on) state.questDone.add(cq); else state.questDone.delete(cq);
      saveQuestDone(); updateQuestProgress(); renderQuests(); renderPins();
    }
    const row = qextRows ? qextRows.find((r) => r[1] === id) : null;
    renderQext();
    toast(`${on ? '✔ 완료: ' : '↩ 완료 해제: '}${row ? row[3] : id}`);
  }

  function resetQextDone() {
    if (!state.qextDone.size) { toast('지울 완료 체크가 없어요'); return; }
    if (typeof window.confirm === 'function' && !window.confirm('전체 퀘스트 619건의 완료 체크를 모두 지울까요? 핵심·쪽지 39건과 지도 퀘스트 핀의 연결된 완료 표시도 함께 지워집니다.')) return;
    state.qextDone.clear();
    store.set(K.qextDone, JSON.stringify([]));
    Object.keys(CORE_QEXT_BRIDGE).forEach((cid) => { if (state.questDone.has(cid)) state.questDone.delete(cid); });
    saveQuestDone(); updateQuestProgress(); renderQuests(); renderPins();
    if (qextRows) renderQext();
    renderQuestOverall();
    toast('전체 퀘스트 완료 체크를 초기화했어요');
  }

  function renderQuestOverall() {
    const el = $('#questOverallText');
    if (!el) return;
    let done = 0;
    if (qextRows) qextRows.forEach((r) => { if (state.qextDone.has(r[1])) done++; });
    else done = Math.min(state.qextDone.size, QEXT_TOTAL);
    const pct = Math.round((done / QEXT_TOTAL) * 1000) / 10;
    el.textContent = `전체 완료 ${fmtNum(done)} / ${fmtNum(QEXT_TOTAL)}`;
    const pe = $('#questOverallPct'); if (pe) pe.textContent = `${pct}%`;
    const bar = $('#questOverallBar'); if (bar) bar.style.width = Math.min(100, pct) + '%';
    const box = $('#questOverall'); if (box) { const qb = box.querySelector('.qo-bar'); if (qb) qb.setAttribute('aria-valuenow', String(done)); }
  }

  function gotoQextRow(id) {
    const go = () => {
      const idx = qextRows.findIndex((r) => r[1] === id);
      if (idx < 0) { toast('전체 퀘스트 목록에서 찾지 못했어요'); return; }
      const kind = qextRows[idx][0];
      state.qext.cross = null; state.qext.q = ''; state.qext.lv = 'all'; state.qext.status = 'all'; state.qext.reward = 'all';
      const xe = $('#qextSearch'); if (xe) xe.value = '';
      const lv = $('#qextLv'); if (lv) lv.value = 'all';
      switchTab('quests');
      setQuestSubtab(kind);
      let pos = 0, n = 0;
      for (let i = 0; i < qextRows.length; i++) { if (qextMatch(qextRows[i], i)) { if (i === idx) { pos = n; break; } n++; } }
      state.qext.page = Math.floor(pos / QEXT_PAGE);
      renderQext();
      const card = document.querySelector(`#qextList .qext-card[data-qext-id="${id}"]`);
      if (card) {
        if (card.scrollIntoView) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      }
    };
    if (!qextRows) ensureQuestsExt().then(go).catch(() => toast('전체 퀘스트 데이터를 불러오지 못했어요'));
    else go();
  }

  function initQuests() {
    $('#questFilters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-qfilter]');
      if (!b) return;
      state.quests.filter = b.dataset.qfilter;
      renderQuests();
    });
    $('#questSearch').addEventListener('input', (e) => { state.quests.query = e.target.value; renderQuests(); });
    $('#questList').addEventListener('change', (e) => {
      const cb = e.target.closest('.quest-check');
      if (cb) toggleQuestDone(cb.dataset.qcheck);
    });
    $('#questList').addEventListener('click', (e) => {
      const m = e.target.closest('[data-quest-map]');
      if (m) {
        const q = D.QUESTS.find((x) => x.id === m.dataset.questMap);
        if (q) openMap(q.world, 'q-' + q.id);
        return;
      }
      const gq = e.target.closest('[data-qext-goto]');
      if (gq) { gotoQextRow(gq.dataset.qextGoto); return; }
      const c = e.target.closest('[data-copy]');
      if (c) copyText(c.dataset.copy);
    });
    const qsub = $('#questSubtabs');
    if (qsub) qsub.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qtab]');
      if (b) setQuestSubtab(b.dataset.qtab);
    });
    const qxs = $('#qextSearch');
    if (qxs) qxs.addEventListener('input', () => { state.qext.q = qxs.value; state.qext.page = 0; if (qextRows) renderQext(); });
    const qlv = $('#qextLv');
    if (qlv) qlv.addEventListener('change', () => { state.qext.lv = qlv.value; state.qext.page = 0; if (qextRows) renderQext(); });
    const qst = $('#qextStatus');
    if (qst) qst.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qstatus]');
      if (!b) return;
      state.qext.status = b.dataset.qstatus === 'todo' || b.dataset.qstatus === 'done' ? b.dataset.qstatus : 'all';
      state.qext.page = 0;
      if (qextRows) renderQext();
    });
    const qrw = $('#qextReward');
    if (qrw) qrw.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qreward]');
      if (!b) return;
      const v = b.dataset.qreward;
      state.qext.reward = QREW_ORDER.includes(v) ? v : 'all';
      state.qext.page = 0;
      if (qextRows) renderQext();
    });
    const qrs = $('#qextReset');
    if (qrs) qrs.addEventListener('click', resetQextDone);
    const qcb = $('#qextCrossBar');
    if (qcb) qcb.addEventListener('click', (e) => {
      if (!e.target.closest('[data-qext-cross-clear]')) return;
      state.qext.cross = null; state.qext.page = 0;
      if (qextRows) renderQext();
    });
    const qxl = $('#qextList');
    if (qxl) {
      qxl.addEventListener('change', (e) => { const cb = e.target.closest('.qext-check'); if (cb) toggleQextDone(cb.dataset.qextCheck); });
      qxl.addEventListener('click', (e) => {
        const it = e.target.closest('[data-cx-item]');
        if (it) { e.preventDefault(); jumpToItem(it.dataset.cxItem); return; }
        const mt = e.target.closest('[data-cx-monster-target]');
        if (mt) { e.preventDefault(); jumpToMonsterTarget(mt.dataset.cxMonsterTarget); return; }
        const mn = e.target.closest('[data-cx-monster]');
        if (mn) { e.preventDefault(); jumpToMonster(mn.dataset.cxMonster); return; }
      });
    }
    const qxp = $('#qextPager');
    if (qxp) qxp.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qext-page]');
      if (!b || b.disabled) return;
      state.qext.page += +b.dataset.qextPage;
      renderQext();
    });
    const qbk = $('#questBackBar');
    if (qbk) qbk.addEventListener('click', (e) => { if (e.target.closest('[data-jump-back]')) goBack(); });
    renderQuests();
    renderQuestOverall();
  }

  // ════════════════════ 도감 (data/*.json 지연 로드) ════════════════════
  const CODEX_TABS = [
    { id: 'items', label: '아이템', file: 'data/items.json' },
    { id: 'monsters', label: '몬스터', file: 'data/monsters.json' },
    { id: 'recipes', label: '제작법', file: 'data/recipes.json' },
    { id: 'collection', label: '수집품도감', file: 'data/collection.json' },
    { id: 'growth', label: '스킬·펫·탈것', file: 'data/growth.json' },
    { id: 'hunting', label: '사냥터', file: 'data/hunting.json' },
    { id: 'echo', label: '메아리돌', file: 'data/hunting.json' },
    { id: 'guild', label: '석판·길드', file: 'data/growth.json' },
    { id: 'life', label: '생활·꾸미기', file: 'data/lifestyle.json' },
    { id: 'rates', label: '확률·마일스톤', file: 'data/rates.json' }
  ];
  const CODEX_PAGE = 50;
  const GRADE_CLS = { '신화': 'g-myth', '전설': 'g-leg', '영웅': 'g-epic', '희귀': 'g-rare', '고급': 'g-unc', '일반': 'g-com' };
  const CODEX_PLACE = {
    items: '이름 · 등급 · 능력치 · 입수처 검색', monsters: '이름 · 능력치 · 출현 위치 · 드롭 검색',
    recipes: '제작 아이템 · 분류 · 재료 검색', collection: '수집 이름 · 필요 아이템 · 능력치 · 몬스터 검색',
    growth: '스킬 · 펫 · 탈것 이름 · 효과 검색', hunting: '사냥터 · 몬스터 · 지역 검색',
    echo: '장소 · 대륙 · 종류 검색', guild: '석판 · 길드 연구 · 생활 어빌리티 검색',
    life: '가구 · 머리·염색 · 업적 검색', rates: '확률 · 항목 · 단계 · 섹션 검색'
  };
  const codexFiles = {};
  const cxData = {};
  const cx = state.codex;
  const cxDone = { items: new Set(), col: new Set(), echo: new Set(), furn: new Set(), ach: new Set() };
  const LIFE_VIEW_LABEL = { furniture: '가구', hair: '머리·염색', ach: '업적' };

  function gradeTag(g) { return g ? `<span class="cx-tag ${GRADE_CLS[g] || ''}">${esc(g)}</span>` : ''; }
  function low(arr) { return arr.filter((x) => x != null && x !== '').join(' ').toLowerCase(); }

  // 아이템 아이콘 (32px 목록 / 48px 상세) — 아이콘이 없거나 로드 실패 시 이름 첫 글자로 대체
  function itemIconHTML(img, name, size) {
    const s = size === 48 ? 48 : (size === 24 ? 24 : (size === 20 ? 20 : 32));
    const ch = name ? String(name).trim().charAt(0) : '?';
    if (img) {
      return `<span class="cx-ico cx-ico-${s}" data-ch="${esc(ch)}" aria-hidden="true"><img class="cx-ico-img" src="${esc(img)}" alt="" width="${s}" height="${s}" loading="lazy" decoding="async"></span>`;
    }
    return `<span class="cx-ico cx-ico-${s} cx-ico-ph" aria-hidden="true">${esc(ch)}</span>`;
  }
  // 이미지 로드 실패 시 빈 사각형 + 첫 글자 fallback (error 는 버블되지 않아 capture 로 받음)
  function iconErrorFallback(e) {
    const img = e.target;
    if (!img || !img.tagName || img.tagName !== 'IMG' || !img.classList || !img.classList.contains('cx-ico-img')) return;
    const wrap = img.parentElement;
    if (!wrap) return;
    wrap.classList.add('cx-ico-ph');
    wrap.textContent = wrap.dataset.ch || '?';
  }

  function loadCodexDone() {
    const o = store.json(K.codexDone, {}) || {};
    cxDone.items = new Set(Array.isArray(o.items) ? o.items : []);
    // el-v14: 수집품도감 완료 체크는 el_m_coll_done 에 따로 저장 (2,081건 키 = '분류|이름')
    cxDone.col = new Set((store.json(K.collDone, []) || []).map(String));
    cxDone.echo = new Set(Array.isArray(o.echo) ? o.echo.map(String) : []);
    cxDone.furn = new Set(Array.isArray(o.furn) ? o.furn.map(String) : []);
    cxDone.ach = new Set(Array.isArray(o.ach) ? o.ach.map(String) : []);
  }
  function saveCodexDone() {
    store.set(K.codexDone, JSON.stringify({ items: [...cxDone.items], echo: [...cxDone.echo], furn: [...cxDone.furn], ach: [...cxDone.ach] }));
    store.set(K.collDone, JSON.stringify([...cxDone.col]));
  }

  // el-v14: collection.json + collection_detail.json(필요 아이템 476 · 펫 51 · 탈것 36) 을 한 번에 지연 로드
  let collPromise = null;
  function ensureCollectionData() {
    if (!collPromise) {
      collPromise = Promise.all([ensureCodexFile('data/collection.json'), ensureCodexFile('data/collection_detail.json')])
        .then(([a, d]) => Object.assign({}, a, { detail: d }))
        .catch((err) => { collPromise = null; throw err; });
    }
    return collPromise;
  }

  function ensureCodexFile(file) {
    if (!codexFiles[file]) {
      codexFiles[file] = fetch('./' + file).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch((err) => { delete codexFiles[file]; throw err; });
    }
    return codexFiles[file];
  }

  function prepareCodexTab(tab, json) {
    if (cxData[tab]) return cxData[tab];
    let rows = [], hay = [], meta = {};
    if (tab === 'items') {
      rows = json.items || [];
      prepLinkItems(json);
      hay = rows.map((r) => low([r[0], r[1], r[2], r[3], r[4], r[7], r[8], r[9], r[11] ? r[11].map((s) => s[0] + ' ' + s[1]).join(' ') : '']));
    } else if (tab === 'monsters') {
      rows = json.monsters || [];
      prepLinkMonsters(json);
      hay = rows.map((r) => low([r[1], r[2], r[10], r[15], r[16]]));
      meta = { bosses: json.bosses || [], bossCols: json.bossCols || [] };
    } else if (tab === 'recipes') {
      // el-v10: 제작법(402 = rich 355 + 구 자료 47) ↔ 재료 모음(57) 하위 보기
      const craftRows = json.rows || [];
      const matRows = json.materials || [];
      prepLinkRecipes(json);
      cxData.recipes = {
        views: {
          crafts: { rows: craftRows, hay: craftRows.map((r) => low([r[0], r[1], r[2], r[3], r[4], r[5], r[10], r[11], r[14], (r[13] || []).map((g) => g.name + ' ' + g.qty).join(' ')])) },
          materials: { rows: matRows, hay: matRows.map((r) => low([r[0], r[1], r[3], r[4], r[5]])) }
        },
        meta: { matCols: json.matCols || [] }
      };
      return cxData.recipes;
    } else if (tab === 'collection') {
      // el-v14: 수집품도감 2,081건 — 장비 284 · 아이템 699 · 낚시 467 · 수집품 111 · 업적 30 · 펫 수집 188 · 탈것 수집 141 · 몬스터 코인 161
      return prepareCollectionTab(json);
    } else if (tab === 'growth') {
      (json.skills.rows || []).forEach((r) => rows.push(['skill', r]));
      (json.pets.rows || []).forEach((r) => rows.push(['pet', r]));
      (json.mounts.rows || []).forEach((r) => rows.push(['mount', r]));
      hay = rows.map((x) => x[0] === 'skill' ? low([x[1][0], x[1][1], x[1][2], x[1][3], x[1][4], x[1][5], x[1][6]]) : low([x[1][0], x[1][1], x[1][2], x[1][3]]));
    } else if (tab === 'hunting') {
      rows = json.grounds || [];
      hay = rows.map((r) => low([r[1], r[2], r[5], r[6], r[8], r[9]]));
    } else if (tab === 'echo') {
      rows = json.echo || [];
      hay = rows.map((r) => low([r[0], r[1], r[3], r[6]]));
    } else if (tab === 'guild') {
      (json.slabs.rows || []).forEach((r) => rows.push(['slab', r]));
      (json.guild.rows || []).forEach((r) => rows.push(['research', r]));
      const life = json.life || { abilities: [], levels: [] };
      (life.abilities || []).forEach((ab, ai) => (life.levels[ai] || []).forEach((pair, li) => rows.push(['life', [ab, li, pair[0], pair[1]]])));
      hay = rows.map((x) => x[0] === 'slab' ? low([x[1][0], '석판 축복', x[1][3], x[1][4]]) : x[0] === 'research' ? low([x[1][0], '길드 연구']) : low([x[1][0], '생활 어빌리티 경험치']));
    } else if (tab === 'life') {
      const mk = (list, fn) => ({ rows: list || [], hay: (list || []).map(fn) });
      const views = {
        furniture: mk(json.furniture && json.furniture.rows, (r) => low([r[0], r[1], r[2], r[3]])),
        hair: mk(json.hair && json.hair.rows, (r) => low([r[0], r[1], r[2], r[3], r[4], r[5]])),
        ach: mk(json.ach && json.ach.rows, (r) => low([r[0], r[1], r[2], r[3], r[4]]))
      };
      cxData.life = { views, meta: { req: (json.req && json.req.rows) || [] } };
      return cxData.life;
    } else if (tab === 'rates') {
      cxData.rates = { prob: json.prob, growth: json.growth };
      return cxData.rates;
    }
    cxData[tab] = { rows, hay, meta };
    return cxData[tab];
  }

  // 도감 탭별 현재 행 목록 (생활·꾸미기는 하위 토글에 따라 달라짐)
  function activeCodexRows(tab) {
    if (tab === 'life') {
      const d = cxData.life;
      return d ? d.views[cx.lifeView] : null;
    }
    if (tab === 'recipes') {
      const d = cxData.recipes;
      return d ? d.views[cx.recView] : null;
    }
    return cxData[tab];
  }

  function ensureLifestyle() {
    if (cxData.life) return Promise.resolve(cxData.life);
    return ensureCodexFile('data/lifestyle.json').then((json) => prepareCodexTab('life', json));
  }

  function codexFilterDefs(tab) {
    const d = activeCodexRows(tab);
    if (!d) return { f1: null, f2: null };
    const rows = d.rows;
    const uniq = (arr) => { const out = []; arr.forEach((v) => { if (v != null && v !== '' && !out.includes(v)) out.push(v); }); return out; };
    if (tab === 'items') return {
      f1: { label: '등급 필터', opts: [['', '전체 등급'], ['신화', '신화'], ['전설', '전설'], ['영웅', '영웅'], ['희귀', '희귀'], ['고급', '고급'], ['일반', '일반']] },
      f2: { label: '대분류 필터', opts: [['', '전체 대분류']].concat(uniq(rows.map((r) => r[2])).map((v) => [v, v])) }
    };
    if (tab === 'monsters') return { f1: { label: '종류 필터', opts: [['', '전체 종류'], ['필드 보스', '필드 보스'], ['던전 보스', '던전 보스'], ['몬스터', '몬스터'], ['광물', '광물'], ['사물', '사물']] }, f2: null };
    if (tab === 'recipes') {
      if (cx.recView === 'materials') {
        return { f1: { label: '재료 등급 필터', opts: [['', '전체 등급']].concat(uniq(rows.map((r) => r[1])).map((v) => [v, v])) }, f2: null };
      }
      return {
        f1: { label: '제작 분류 필터', opts: [['', '전체 분류']].concat(uniq(rows.map((r) => r[2])).map((v) => [v, v])) },
        f2: { label: '등급 필터', opts: [['', '전체 등급'], ['신화', '신화'], ['전설', '전설'], ['영웅', '영웅'], ['희귀', '희귀'], ['고급', '고급'], ['일반', '일반']] }
      };
    }
    if (tab === 'collection') return { f1: null, f2: null }; // el-v14: 분류 칩 · 상태 필터 · 서브뷰는 #collPanel 이 맡는다
    if (tab === 'growth') return {
      f1: { label: '구분 필터', opts: [['', '전체 구분'], ['skill', '스킬'], ['pet', '펫'], ['mount', '탈것']] },
      f2: { label: '등급 필터', opts: [['', '전체 등급']].concat(uniq(rows.map((x) => x[0] === 'skill' ? x[1][4] : x[1][1])).map((v) => [v, v])) }
    };
    if (tab === 'hunting') return { f1: { label: '지역 필터', opts: [['', '전체 지역']].concat(uniq(rows.map((r) => r[2])).map((v) => [v, v])) }, f2: null };
    if (tab === 'echo') return {
      f1: { label: '종류 필터', opts: [['', '전체 종류'], ['메아리돌', '메아리돌'], ['반짝이는 무언가', '반짝이는 무언가']] },
      f2: { label: '대륙 필터', opts: [['', '전체 대륙']].concat(uniq(rows.map((r) => r[1])).map((v) => [v, v])) }
    };
    if (tab === 'guild') return { f1: { label: '구분 필터', opts: [['', '전체 구분'], ['slab', '석판 축복'], ['research', '길드 연구'], ['life', '생활 경험치']] }, f2: null };
    if (tab === 'life') {
      if (cx.lifeView === 'furniture') return { f1: { label: '가구 종류 필터', opts: [['', '전체 종류']].concat(uniq(rows.map((r) => r[1])).map((v) => [v, v])) }, f2: null };
      if (cx.lifeView === 'hair') return {
        f1: { label: '구분 필터', opts: [['', '전체 구분'], ['머리 모양', '머리 모양'], ['염색', '염색']] },
        f2: { label: '분류 필터', opts: [['', '전체 분류'], ['여자', '여자'], ['남자', '남자']] }
      };
      return { f1: null, f2: null };
    }
    return { f1: null, f2: null };
  }

  function updateCodexProgress(tab) {
    const el = $('#codexProgress');
    if (!el) return;
    if (tab === 'life') {
      const d = activeCodexRows('life');
      if (cx.lifeView === 'furniture') { el.hidden = false; el.textContent = `완료 ${fmtNum(cxDone.furn.size)} / ${fmtNum(d ? d.rows.length : 324)}`; }
      else if (cx.lifeView === 'ach') { el.hidden = false; el.textContent = `완료 ${fmtNum(cxDone.ach.size)} / ${fmtNum(d ? d.rows.length : 35)}`; }
      else el.hidden = true;
      return;
    }
    const d = cxData[tab];
    if (tab === 'collection') { el.hidden = false; el.textContent = `완료 ${fmtNum(collDoneCount())} / ${fmtNum(d ? d.rows.length : 2081)}`; }
    else if (tab === 'items') { el.hidden = false; el.textContent = `보유 ${fmtNum(cxDone.items.size)} / ${fmtNum(d ? d.rows.length : 1303)}`; }
    else if (tab === 'echo') { el.hidden = false; el.textContent = `발견 ${fmtNum(cxDone.echo.size)} / ${fmtNum(d ? d.rows.length : 188)}`; }
    else el.hidden = true;
  }

  function codexToolbarInit() {
    const tab = cx.tab;
    const search = $('#codexSearch');
    if (search && document.activeElement !== search) search.value = cx.q;
    if (search) search.placeholder = CODEX_PLACE[tab] || '검색';
    const defs = codexFilterDefs(tab);
    const fill = (el, def, val, key) => {
      if (!el) return;
      if (!def || !def.opts || !def.opts.length) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.setAttribute('aria-label', def.label);
      el.innerHTML = def.opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
      el.value = def.opts.some(([v]) => v === val) ? val : '';
      cx[key] = el.value;
    };
    fill($('#codexFilter1'), defs.f1, cx.f1, 'f1');
    fill($('#codexFilter2'), defs.f2, cx.f2, 'f2');
    updateCodexProgress(tab);
  }

  function codexMatch(tab, r, i, q, d) {
    if (q && d.hay[i].indexOf(q) < 0) return false;
    const f1 = cx.f1, f2 = cx.f2;
    if (tab === 'life') {
      if (cx.lifeView === 'furniture') return !f1 || r[1] === f1;
      if (cx.lifeView === 'hair') return (!f1 || r[0] === f1) && (!f2 || r[1] === f2);
      return true;
    }
    if (tab === 'items') return (!f1 || r[1] === f1) && (!f2 || r[2] === f2);
    if (tab === 'monsters') return !f1 || r[2] === f1;
    if (tab === 'recipes') {
      if (cx.recView === 'materials') return !f1 || r[1] === f1;
      if (f1 && r[2] !== f1) return false;
      if (f2 && r[1] !== f2) return false;
      if (cx.recIng && !(r[13] || []).some((g) => g.name === cx.recIng)) return false;
      return true;
    }
    if (tab === 'collection') return true; // el-v14: renderCollList 가 자체 필터(분류 칩 · 상태 · 검색 · 서브뷰)를 적용
    if (tab === 'growth') {
      if (f1 && r[0] !== f1) return false;
      if (f2) { const g = r[0] === 'skill' ? r[1][4] : r[1][1]; if (g !== f2) return false; }
      return true;
    }
    if (tab === 'hunting') return !f1 || r[2] === f1;
    if (tab === 'echo') return (!f1 || r[0] === f1) && (!f2 || r[1] === f2);
    if (tab === 'guild') return !f1 || r[0] === f1;
    return true;
  }

  function recipeRateBadges(r) {
    const out = [];
    if (r[6] != null) out.push(`<span class="cx-rate r-ok" title="성공 확률">성공 ${r[6]}%</span>`);
    if (r[7] != null) out.push(`<span class="cx-rate r-great" title="대성공 확률">대성공 ${r[7]}%</span>`);
    if (r[8] != null) out.push(`<span class="cx-rate r-fail" title="실패 확률">실패 ${r[8]}%</span>`);
    return out.join('');
  }
  function recipeIngChips(r) {
    return (r[13] || []).map((g) => `<span class="cx-ing" data-cx-ing="${esc(g.name)}" role="button" tabindex="0" title="${esc(g.name)} ×${fmtNum(g.qty)} — 이 재료로 만드는 제작법만 보기">${itemIconHTML(g.img, g.name, 20)}<span class="cx-ing-t">${esc(g.name)} ×${fmtNum(g.qty)}</span></span>`).join('');
  }

  function codexRowHTML(tab, i, r) {
    if (tab === 'items') {
      const done = cxDone.items.has(r[0]);
      return `<div class="cx-row${done ? ' is-done' : ''}" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <input type="checkbox" class="cx-check" data-cx-check="items" data-cx-key="${esc(r[0])}" ${done ? 'checked' : ''} aria-label="${esc(r[0])} 보유 체크">
        ${itemIconHTML(r[13], r[0], 32)}
        ${gradeTag(r[1])}
        <span class="cx-main"><b class="cx-name">${esc(r[0])}</b><small>${esc([r[2], r[3], r[7]].filter(Boolean).join(' · '))}</small></span>
        <span class="cx-side">${r[6] != null ? '판매 ' + fmtNum(r[6]) + ' G' : (r[12] ? '강화 +' + r[12].length : '')}</span>
      </div>`;
    }
    if (tab === 'monsters') {
      const st = [];
      if (r[4] != null) st.push('Lv.' + r[4]);
      if (r[5] != null) st.push('HP ' + fmtNum(r[5]));
      if (r[6] != null) st.push('공 ' + fmtNum(r[6]));
      if (r[7] != null) st.push('방 ' + fmtNum(r[7]));
      if (r[13] != null) st.push('EXP ' + fmtNum(r[13]));
      const firstLoc = r[15] ? String(r[15]).split(' / ')[0] : '';
      const mDrops = linkData.dropItemsByMonster ? (linkData.dropItemsByMonster.get(r[1]) || []) : null;
      const dropChips = mDrops && mDrops.length ? `<span class="cx-ingchips cx-dropchips">${mDrops.slice(0, 4).map((d) => `<button type="button" class="cx-link cx-drop-chip" data-cx-item="${esc(d.item)}" title="${esc(d.item)} — 아이템 도감에서 보기">${esc(d.item)}</button>`).join('')}${mDrops.length > 4 ? `<span class="cx-more">+${mDrops.length - 4}</span>` : ''}</span>` : '';
      return `<div class="cx-row" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <span class="cx-tag ${r[2] === '필드 보스' || r[2] === '던전 보스' ? 't-boss' : ''}">${esc(r[2] || '몬스터')}</span>
        <span class="cx-main"><b class="cx-name">${esc(r[1])}</b><small>${esc([st.join(' · '), firstLoc].filter(Boolean).join(' · ') || '상세 능력치 없음')}</small>${dropChips}</span>
      </div>`;
    }
    if (tab === 'recipes') {
      if (cx.recView === 'materials') {
        const srcTxt = r[4] ? String(r[4]) : '등록된 입수처가 없어요.';
        const usedTxt = r[5] ? String(r[5]) : '—';
        return `<div class="cx-row cx-row-mat" data-cx-ing="${esc(r[0])}" role="button" tabindex="0" title="${esc(r[0])}(으)로 만드는 제작법 보기">
          ${itemIconHTML(r[2], r[0], 32)}
          ${gradeTag(r[1])}
          <span class="cx-main">
            <b class="cx-name">${esc(r[0])}</b>
            <small class="cx-mat-line">쓰이는 제작 <b>${fmtNum(r[3])}</b>건</small>
            <small class="cx-mat-src" title="${esc(srcTxt)}"><span class="cx-mini-label">얻는 곳</span>${esc(srcTxt)}</small>
            <small class="cx-mat-used" title="${esc(usedTxt)}"><span class="cx-mini-label">쓰이는 곳</span>${esc(usedTxt)}</small>
          </span>
          <button type="button" class="btn small ghost cx-mat-go" data-cx-ing="${esc(r[0])}">제작법 보기</button>
        </div>`;
      }
      return `<div class="cx-row cx-row-rc" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        ${itemIconHTML(r[12], r[0], 32)}
        ${gradeTag(r[1])}
        <span class="cx-tag cx-cat">${esc(r[2] || '제작')}</span>
        <span class="cx-main">
          <span class="cx-rc-title"><b class="cx-name">${esc(r[0])}</b>${r[15] ? '<span class="cx-tag cx-legacy" title="이전 제작법 목록에만 있던 항목">구 자료</span>' : ''}</span>
          <small>${esc([r[3], r[4], r[5] != null ? fmtNum(r[5]) + ' G' : ''].filter(Boolean).join(' · '))}</small>
          <span class="cx-ingchips">${recipeIngChips(r)}</span>
        </span>
        <span class="cx-rates">${recipeRateBadges(r)}</span>
      </div>`;
    }
    if (tab === 'collection') {
      const key = String(i);
      const done = cxDone.col.has(key);
      return `<div class="cx-row${done ? ' is-done' : ''}" data-cx-row="${i}">
        <input type="checkbox" class="cx-check" data-cx-check="col" data-cx-key="${key}" ${done ? 'checked' : ''} aria-label="${esc(r[1])}${r[2] ? ' ' + esc(r[2]) : ''} 완료 체크">
        <span class="cx-tag">${esc(r[0])}</span>
        <span class="cx-main"><b class="cx-name">${esc(r[1])}${r[2] ? ` <span class="muted">${esc(r[2])}</span>` : ''}</b><small>${esc(r[3] || '')}</small></span>
        <span class="cx-need">${esc(r[4] || '')}</span>
      </div>`;
    }
    if (tab === 'growth') {
      const g = r[0], x = r[1];
      if (g === 'skill') return `<div class="cx-row" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <span class="cx-tag">스킬</span>${gradeTag(x[4])}
        <span class="cx-main"><b class="cx-name">${esc(x[3])}</b><small>${esc([x[0], x[1], x[2], x[5], x[6]].filter(Boolean).join(' · '))}</small></span>
      </div>`;
      if (g === 'pet') return `<div class="cx-row" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <span class="cx-tag">펫</span>${gradeTag(x[1])}
        <span class="cx-main"><b class="cx-name">${esc(x[0])}</b><small>${esc(x[2] || '')}</small></span>
      </div>`;
      return `<div class="cx-row" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <span class="cx-tag">탈것</span>${gradeTag(x[1])}
        <span class="cx-main"><b class="cx-name">${esc(x[0])}</b><small>${esc(['이동속도 ' + x[2], x[3]].filter(Boolean).join(' · '))}</small></span>
      </div>`;
    }
    if (tab === 'hunting') {
      return `<div class="cx-row" data-cx-row="${i}" data-cx-modal="1" role="button" tabindex="0">
        <span class="cx-rank">${r[0] != null ? '#' + r[0] : '-'}</span>
        <span class="cx-main"><b class="cx-name">${esc(r[1])}</b><small>${esc([r[2], r[5], r[3] != null ? '마릿수 ' + fmtNum(r[3]) : '', r[4] != null ? '빽빽함 ' + r[4] : ''].filter(Boolean).join(' · '))}</small></span>
        <span class="cx-side">${r[6] != null ? '권장 전투력 ' + fmtNum(r[6]) : ''}</span>
      </div>`;
    }
    if (tab === 'echo') {
      const key = `${r[0]}|${r[1]}|${r[2]}`;
      const done = cxDone.echo.has(key);
      return `<div class="cx-row${done ? ' is-done' : ''}" data-cx-row="${i}">
        <input type="checkbox" class="cx-check" data-cx-check="echo" data-cx-key="${esc(key)}" ${done ? 'checked' : ''} aria-label="${esc(r[1])} ${esc(r[3] || '')} 발견 체크">
        <span class="cx-tag">${r[0] === '메아리돌' ? '메아리돌' : '반짝이'}</span>
        <span class="cx-main"><b class="cx-name">${esc(r[1])} #${r[2]} · ${esc(r[3] || '')}</b><small>X ${r[4]}, Y ${r[5]}${r[6] ? ' · 필드 스캔 ' + esc(r[6]) : ''}</small></span>
        <button type="button" class="btn small ghost" data-copy="${r[4]}, ${r[5]}">좌표 복사</button>
      </div>`;
    }
    if (tab === 'life') {
      if (cx.lifeView === 'furniture') {
        const done = cxDone.furn.has(r[0]);
        return `<div class="cx-row${done ? ' is-done' : ''}" data-cx-row="${i}">
          <input type="checkbox" class="cx-check" data-cx-check="furn" data-cx-key="${esc(r[0])}" ${done ? 'checked' : ''} aria-label="${esc(r[0])} 보유 체크">
          <span class="cx-tag">${esc(r[1] || '가구')}</span>
          <span class="cx-main"><b class="cx-name">${esc(r[0])}</b><small>되팔기 ${r[3] != null ? fmtNum(r[3]) + ' G' : '—'}</small></span>
          <span class="cx-side">${r[2] != null ? fmtNum(r[2]) + ' G' : ''}</span>
        </div>`;
      }
      if (cx.lifeView === 'hair') {
        return `<div class="cx-row" data-cx-row="${i}">
          <span class="cx-tag">${esc(r[0] || '머리')}</span>${r[1] ? `<span class="cx-tag">${esc(r[1])}</span>` : ''}
          <span class="cx-main"><b class="cx-name">${esc(r[2])}</b><small>${esc([r[4], r[5]].filter(Boolean).join(' · '))}</small></span>
          <span class="cx-side">${esc(r[3] || '')}</span>
        </div>`;
      }
      const done = cxDone.ach.has(r[0]);
      return `<div class="cx-row${done ? ' is-done' : ''}" data-cx-row="${i}">
        <input type="checkbox" class="cx-check" data-cx-check="ach" data-cx-key="${esc(r[0])}" ${done ? 'checked' : ''} aria-label="${esc(r[0])} 완료 체크">
        <span class="cx-tag">${esc(r[1] || '업적')}</span>
        <span class="cx-main"><b class="cx-name">${esc(r[0])}</b><small>${esc(r[2] || '')}</small>${r[3] ? `<small>목표: ${esc(r[3])}</small>` : ''}${r[4] ? `<small>보상: ${esc(r[4])}</small>` : ''}</span>
      </div>`;
    }
    if (tab === 'guild') {
      const g = r[0], x = r[1];
      if (g === 'slab') return `<div class="cx-row" data-cx-row="${i}">
        <span class="cx-tag">석판</span>
        <span class="cx-main"><b class="cx-name">${esc(x[0])} ${x[1]}단계</b><small>${esc([x[4], x[3], x[2] != null ? fmtNum(x[2]) + ' G' : ''].filter(Boolean).join(' · '))}</small></span>
      </div>`;
      if (g === 'research') return `<div class="cx-row" data-cx-row="${i}">
        <span class="cx-tag">길드 연구</span>
        <span class="cx-main"><b class="cx-name">${esc(x[0])} ${x[1]}단계</b><small>${esc([x[2] != null ? '수치 ' + x[2] : '', x[3] != null ? '기부금 ' + fmtNum(x[3]) + ' G' : '', x[4] != null ? x[4] + '시간' : ''].filter(Boolean).join(' · '))}</small></span>
      </div>`;
      return `<div class="cx-row" data-cx-row="${i}">
        <span class="cx-tag">생활</span>
        <span class="cx-main"><b class="cx-name">${esc(x[0])} Lv.${x[1]} → ${x[1] + 1}</b><small>필요 경험치 ${fmtNum(x[2])} · 누적 ${fmtNum(x[3])}</small></span>
      </div>`;
    }
    return '';
  }

  function renderPager(el, page, pages, attr) {
    if (!el) return;
    el.innerHTML = `<button type="button" class="btn small ghost" ${attr}="-1" ${page <= 0 ? 'disabled' : ''}>‹ 이전</button>
      <span class="cx-page-info">${page + 1} / ${pages}</span>
      <button type="button" class="btn small ghost" ${attr}="1" ${page >= pages - 1 ? 'disabled' : ''}>다음 ›</button>`;
  }

  function renderCodexList() {
    const tab = cx.tab;
    if (tab === 'collection') { renderCollList(); return; }
    const d = activeCodexRows(tab);
    if (!d) return;
    const q = cx.q.trim().toLowerCase();
    const idxs = [];
    for (let i = 0; i < d.rows.length; i++) if (codexMatch(tab, d.rows[i], i, q, d)) idxs.push(i);
    const total = idxs.length;
    const pages = Math.max(1, Math.ceil(total / CODEX_PAGE));
    if (cx.page >= pages) cx.page = pages - 1;
    if (cx.page < 0) cx.page = 0;
    const slice = idxs.slice(cx.page * CODEX_PAGE, (cx.page + 1) * CODEX_PAGE);
    const list = $('#codexList');
    if (list) list.innerHTML = total ? slice.map((i) => codexRowHTML(tab, i, d.rows[i])).join('') : '<div class="quest-empty">조건에 맞는 항목이 없어요. 검색어나 필터를 바꿔 보세요.</div>';
    const cnt = $('#codexCount');
    if (cnt) cnt.textContent = total ? `총 ${fmtNum(total)}건 · ${cx.page + 1} / ${pages} 페이지` : '검색 결과 0건';
    renderPager($('#codexPager'), cx.page, pages, 'data-cx-page');
    updateCodexProgress(tab);
  }

  function renderCodexExtra(tab) {
    const ib = $('#recipeIngBar');
    if (ib) {
      if (tab === 'recipes' && cx.recIng) {
        ib.hidden = false;
        ib.innerHTML = `<span>재료 <b>${esc(cx.recIng)}</b>이(가) 들어가는 제작법만 보고 있어요 (역검색)</span><button type="button" class="btn small ghost" data-cx-ing-clear="1">필터 해제 ✕</button>`;
      } else { ib.hidden = true; ib.innerHTML = ''; }
    }
    const box = $('#codexExtra');
    if (box) {
      const d = cxData[tab];
      if (tab === 'monsters' && d && d.meta.bosses && d.meta.bosses.length) {
        box.innerHTML = `<details class="cx-boss-details"><summary>보스 체력표 ${d.meta.bosses.length}종 펼치기</summary><div class="table-scroll"><table class="data-table"><thead><tr><th>분류</th><th>보스</th><th>체력</th><th>방어력</th><th>재출현(초)</th></tr></thead><tbody>${d.meta.bosses.map((b) => `<tr><td>${esc(b[0])}</td><td><b>${esc(b[1])}</b></td><td>${fmtNum(b[2])}</td><td>${b[3] != null ? fmtNum(b[3]) : '—'}</td><td>${b[4] != null ? fmtNum(b[4]) : '—'}</td></tr>`).join('')}</tbody></table></div></details>`;
      } else box.innerHTML = '';
    }
    renderGuildView();
  }


  // ════════════════════ el-v14: 수집품도감 (2,081건 — 수집 1,591 · 펫 수집 188 · 탈것 수집 141 · 몬스터 코인 161) ════════════════════
  const COLL_CATS = ['장비', '아이템', '낚시', '수집품', '업적', '펫 수집', '탈것 수집', '몬스터 코인'];
  const COLL_CAT_ALIAS = { '펫': '펫 수집', '탈것': '탈것 수집', '어종': '낚시' };
  const COLL_STAT_RE = /^(.+?)\s*\+\s*([0-9]+(?:\.[0-9]+)?)\s*(%?)$/;
  const COLL_DONE_MARKS = new Set(['☑', '✓', '✔', 'o', '1', 'true', '완료', 'y']);
  const collImp = { last: null, error: '' };
  // el-v15: 목표 장바구니 (담은 수집 key 목록 — el_m_coll_cart)
  let collCart = (() => { const a = store.json(K.collCart, []); return Array.isArray(a) ? a.filter((k) => typeof k === 'string') : []; })();
  function collSaveCart() { store.set(K.collCart, JSON.stringify(collCart)); }
  function collCartHas(key) { return collCart.indexOf(key) >= 0; }

  function collNormName(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }
  function collKey(r) { return r.cat + '|' + r.name; }
  function collDoneCount() {
    const d = cxData.collection; if (!d) return 0;
    let n = 0; cxDone.col.forEach((k) => { if (d.keyToIdx.has(k)) n++; }); return n;
  }
  // '다 모으면 오르는 능력치' 줄 → [{name, v10, pct, raw, odd}] (v10 = 소수 첫째 자리까지 ×10)
  function collParseStats(txt) {
    const out = [];
    String(txt == null ? '' : txt).split('\n').forEach((ln) => {
      ln.split(' · ').forEach((part) => {
        const t = part.trim(); if (!t) return;
        const m = COLL_STAT_RE.exec(t);
        if (m) out.push({ name: m[1].trim(), v10: Math.round(parseFloat(m[2]) * 10), pct: m[3] === '%', raw: t });
        else out.push({ name: t, v10: 0, pct: false, raw: t, odd: true });
      });
    });
    return out;
  }
  function collStatChips(txt) {
    return collParseStats(txt).map((s) => `<span class="cx-stat${s.odd ? ' is-odd' : ''}">${esc(s.raw)}</span>`).join('');
  }
  // 드롭 몬스터 (지역) / 낚시 장소 텍스트 → 검색용 이름 목록 (몬스터 이름 · 지역 이름 · 낚시 장소)
  function collDropNames(txt) {
    const out = [];
    String(txt || '').split('\n').forEach((ln) => {
      const t = ln.trim(); if (!t) return;
      let m = /^Lv\.\d+\s+(.+?)\s+\(([^)]+)\)$/.exec(t);
      if (m) { out.push(m[1], m[2]); return; }
      m = /^낚시:\s*(.+)$/.exec(t);
      if (m) { m[1].split(',').forEach((x) => { if (x.trim()) out.push(x.trim()); }); return; }
      out.push(t);
    });
    return out;
  }

  function prepareCollectionTab(json) {
    if (cxData.collection) return cxData.collection;
    const rows = json.rows || [];
    const detail = json.detail || { items: {}, pets: [], mounts: [] };
    const items = detail.items || {}; const pets = detail.pets || []; const mounts = detail.mounts || [];
    const petByName = new Map(pets.map((p) => [p.name, p]));
    const mountByName = new Map(mounts.map((m) => [m.name, m]));
    const keyToIdx = new Map(), exactKey = new Map(), nameExact = new Map(), normMap = new Map();
    rows.forEach((r, i) => {
      const k = collKey(r);
      keyToIdx.set(k, i); exactKey.set(k, i);
      if (!nameExact.has(r.name)) nameExact.set(r.name, i);
      const nn = collNormName(r.name);
      if (!normMap.has(nn)) normMap.set(nn, []);
      normMap.get(nn).push(i);
    });
    const usedBy = new Map(), usedPet = new Map(), usedMount = new Map();
    rows.forEach((r, i) => {
      const m = r.cat === '펫 수집' ? usedPet : r.cat === '탈것 수집' ? usedMount : usedBy;
      (r.need || []).forEach((n) => {
        if (!m.has(n.name)) m.set(n.name, []);
        const arr = m.get(n.name); if (arr[arr.length - 1] !== i) arr.push(i);
      });
    });
    const hay = rows.map((r) => {
      const parts = [r.cat, r.name, r.stat];
      (r.need || []).forEach((n) => {
        parts.push(n.name);
        const it = items[n.name];
        if (it && it.drop) collDropNames(it.drop).forEach((x) => parts.push(x));
      });
      return low(parts);
    });
    const itemNames = Object.keys(items);
    const itemHay = new Map(itemNames.map((nm) => { const it = items[nm]; return [nm, low([it.name, it.kind, it.grade, it.desc, it.src, it.craft, it.drop, it.used])]; }));
    const petHay = new Map(pets.map((p) => [p.name, low([p.name, p.grade, p.stat, '펫', '펫 수집'])]));
    const mountHay = new Map(mounts.map((m) => [m.name, low([m.name, m.grade, m.effect, '탈것', '탈것 수집', '이동속도 ' + m.speed])]));
    // el-v15: 능력치 필터용 — 항목별 정규화 능력치 key(명중 · 치명타 · 치명타% · …)와 전체 빈도
    const statKeys = []; const statCounts = new Map();
    rows.forEach((r) => {
      const set = [];
      collParseStats(r.stat).forEach((s) => {
        if (s.odd) return;
        const k = s.name + (s.pct ? '%' : '');
        if (set.indexOf(k) < 0) set.push(k);
      });
      statKeys.push(set);
      set.forEach((k) => statCounts.set(k, (statCounts.get(k) || 0) + 1));
    });
    // 장바구니에 남아 있는 key 중 사라진 항목은 정리
    const kept = collCart.filter((k) => keyToIdx.has(k));
    if (kept.length !== collCart.length) { collCart = kept; collSaveCart(); }
    cxData.collection = { rows, hay, cats: json.cats || [], detail, items, pets, mounts, petByName, mountByName, keyToIdx, exactKey, nameExact, normMap, usedBy, usedPet, usedMount, itemNames, itemHay, petHay, mountHay, statKeys, statCounts };
    prepLinkCollection(json);
    return cxData.collection;
  }

  // ── 요약 바 · 분류 칩 · 상태 필터 · 서브뷰 · 내정보 버튼 (진행률/누적 능력치 실시간 갱신) ──
  function renderCollPanel() {
    const box = $('#collPanel'); const d = cxData.collection;
    if (!box || !d) return;
    if (!box.dataset.built) {
      box.innerHTML = `
        <div class="coll-summary">
          <div class="coll-sum-card coll-prog-card">
            <div class="coll-prog-head"><span class="coll-prog-title">수집 진행률</span><b id="collProgTxt">완료 0 / ${fmtNum(d.rows.length)} · 0.0%</b></div>
            <div class="coll-bar" role="progressbar" aria-label="수집품도감 진행률" aria-valuemin="0" aria-valuemax="${d.rows.length}" aria-valuenow="0"><span id="collBarFill"></span></div>
            <div class="coll-tools">
              <label class="btn small primary coll-file-btn" for="collFile">내정보 불러오기 (엑셀)</label>
              <input type="file" id="collFile" class="coll-file" accept=".xlsx,.csv,.tsv" hidden>
              <button type="button" class="btn small" id="collSave">브라우저에 저장하기</button>
              <button type="button" class="btn small ghost" id="collExport">내정보 백업하기 (엑셀)</button>
              <button type="button" class="btn small ghost" id="collClear">초기화</button>
            </div>
            <div id="collUploadMsg" class="coll-msg" hidden></div>
          </div>
          <div class="coll-sum-card coll-stat-card">
            <div class="coll-stat-head"><b>누적 능력치 합산</b><small id="collStatNote">체크한 수집 항목의 능력치를 자동 합산해요</small></div>
            <div id="collStatChips" class="coll-stat-chips"></div>
          </div>
        </div>
        <details class="coll-cart" id="collCart" open>
          <summary class="coll-cart-head">
            <span class="coll-cart-title">목표 장바구니 (<b id="collCartCount">0</b>)</span>
            <small class="coll-cart-hint">담은 수집의 필요 재료·강화 장비와 오르는 능력치를 합산해요</small>
          </summary>
          <div class="coll-cart-body" id="collCartBody"></div>
        </details>
        <div class="coll-chips" id="collCats" role="tablist" aria-label="수집 분류"></div>
        <div class="coll-subrow">
          <select id="collStat" class="codex-select coll-statfilter" aria-label="능력치 필터"></select>
          <div class="coll-status" id="collStatus" role="group" aria-label="완료 상태 필터"></div>
          <div class="coll-views" id="collViews" role="tablist" aria-label="수집품도감 보기"></div>
        </div>`;
      box.dataset.built = '1';
    }
    collUpdateSummary();
  }

  function collUpdateSummary() {
    const box = $('#collPanel'); const d = cxData.collection;
    if (!box || !d) return;
    const rows = d.rows; const total = rows.length;
    const doneTotal = collDoneCount();
    const pct = total ? (doneTotal / total * 100) : 0;
    const pctTxt = pct >= 100 ? '100%' : pct.toFixed(1) + '%';
    const pt = $('#collProgTxt'); if (pt) pt.textContent = `완료 ${fmtNum(doneTotal)} / ${fmtNum(total)} · ${pctTxt}`;
    const fill = $('#collBarFill'); if (fill) fill.style.width = pct.toFixed(2) + '%';
    const bar = box.querySelector('.coll-bar'); if (bar) { bar.setAttribute('aria-valuenow', String(doneTotal)); bar.setAttribute('aria-valuetext', `완료 ${fmtNum(doneTotal)} / ${fmtNum(total)} · ${pctTxt}`); }
    // 분류별 완료 수
    const tot = {}, done = {};
    rows.forEach((r) => {
      tot[r.cat] = (tot[r.cat] || 0) + 1;
      if (cxDone.col.has(collKey(r))) done[r.cat] = (done[r.cat] || 0) + 1;
    });
    const cats = $('#collCats');
    if (cats) {
      const list = [['', '전체', doneTotal, total]].concat(COLL_CATS.map((c) => [c, c, done[c] || 0, tot[c] || 0]));
      cats.innerHTML = list.map(([v, l, dn, n]) => {
        const on = (cx.colCat || '') === v;
        return `<button type="button" class="coll-chip${on ? ' is-active' : ''}" data-coll-cat="${esc(v)}" data-coll-total="${n}" data-coll-done="${dn}" role="tab" aria-selected="${on}">${esc(l)} <b>${fmtNum(dn)}</b>/${fmtNum(n)}</button>`;
      }).join('');
    }
    const st = $('#collStatus');
    if (st) st.innerHTML = [['all', '전체'], ['todo', '미완료'], ['done', '완료']].map(([v, l]) => `<button type="button" class="coll-sbtn${(cx.colStatus || 'all') === v ? ' is-active' : ''}" data-coll-status="${v}" aria-pressed="${(cx.colStatus || 'all') === v}">${l}</button>`).join('');
    const ssel = $('#collStat');
    if (ssel) {
      if (!ssel.dataset.built) {
        const keys = [...d.statCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
        ssel.innerHTML = `<option value="">전체 능력치</option>` + keys.map(([k, n]) => `<option value="${esc(k)}">${esc(k.endsWith('%') ? k.slice(0, -1) + ' (%)' : k)} (${fmtNum(n)})</option>`).join('');
        ssel.dataset.built = '1';
      }
      if (cx.colStat && !d.statCounts.has(cx.colStat)) cx.colStat = '';
      ssel.value = cx.colStat || '';
    }
    const vw = $('#collViews');
    if (vw) {
      const list = [['list', '수집 목록', total, '건'], ['items', '필요 아이템 상세', d.itemNames.length, '종'], ['pets', '펫 도감', d.pets.length, '마리'], ['mounts', '탈것 도감', d.mounts.length, '종']];
      vw.innerHTML = list.map(([v, l, n, u]) => `<button type="button" class="coll-viewbtn${(cx.colView || 'list') === v ? ' is-active' : ''}" data-coll-view="${v}" role="tab" aria-selected="${(cx.colView || 'list') === v}">${l} <small>${fmtNum(n)}${u}</small></button>`).join('');
    }
    // 누적 능력치
    const sum = new Map(); let odd = 0; const oddNames = [];
    cxDone.col.forEach((key) => {
      const i = d.keyToIdx.get(key); if (i == null) return;
      collParseStats(d.rows[i].stat).forEach((s) => {
        if (s.odd) { odd++; if (oddNames.length < 5 && oddNames.indexOf(s.raw) < 0) oddNames.push(s.raw); return; }
        const k = s.name + (s.pct ? '%' : '');
        const cur = sum.get(k) || { name: s.name, pct: s.pct, v10: 0 };
        cur.v10 += s.v10; sum.set(k, cur);
      });
    });
    const list = [...sum.values()].sort((a, b) => Math.abs(b.v10) - Math.abs(a.v10) || a.name.localeCompare(b.name, 'ko'));
    const sc = $('#collStatChips');
    if (sc) sc.innerHTML = (list.length
      ? list.map((s) => `<span class="coll-stat-chip${s.pct ? ' is-pct' : ''}"><b>${esc(s.name)}</b> +${fmtTenths(s.v10)}${s.pct ? '%' : ''}</span>`).join('')
      : '<span class="tsim-empty">아직 체크한 수집 항목이 없어요 — 완료한 항목을 체크하면 능력치가 여기서 합산돼요.</span>')
      + (odd ? `<span class="coll-stat-odd">해석하지 못한 능력치 표기 ${fmtNum(odd)}건: ${esc(oddNames.join(', '))}${odd > oddNames.length ? ' …' : ''}</span>` : '');
    const note = $('#collStatNote');
    if (note) note.textContent = list.length ? `${list.length}종 능력치 합산 · 체크 ${fmtNum(doneTotal)}건` : '체크한 수집 항목의 능력치를 자동 합산해요';
    box.classList.toggle('is-sub', (cx.colView || 'list') !== 'list');
    collRenderMsg();
    collRenderCart();
  }

  function collRenderMsg() {
    const els = [$('#collUploadMsg'), $('#backupMsg')].filter(Boolean);
    if (!els.length) return;
    if (collImp.error) { els.forEach((el) => { el.hidden = false; el.className = 'coll-msg is-err'; el.textContent = '❌ ' + collImp.error; }); return; }
    const r = collImp.last;
    if (!r) { els.forEach((el) => { el.hidden = true; el.textContent = ''; }); return; }
    const html = `<b>${esc(r.file)}</b> → <b>${fmtNum(r.matched)}건 매칭 완료</b> · 신규 체크 ${fmtNum(r.added)}건 · 미매칭 ${fmtNum(r.unmatched)}건${r.skipped ? ` · 미체크 ${fmtNum(r.skipped)}건 건너뜀` : ''}${r.misses.length ? `<br><small>미매칭 예: ${esc(r.misses.join(', '))}${r.unmatched > r.misses.length ? ' …' : ''}</small>` : ''}`;
    els.forEach((el) => { el.hidden = false; el.className = 'coll-msg is-ok'; el.innerHTML = html; });
  }

  // ── el-v15: 목표 장바구니 — 담은 수집 목록 · 필요 재료·강화 장비 총합 · 예상 오르는 능력치 합계 ──
  function collCartKeys() {
    const d = cxData.collection;
    return collCart.filter((k) => d.keyToIdx.has(k));
  }
  function collSyncCartButtons() {
    $$('#codexList [data-coll-cart]').forEach((b) => {
      const on = collCartHas(b.dataset.collCart);
      b.classList.toggle('is-in', on);
      b.textContent = on ? '담김 ✓' : '+ 담기';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function collCartToggle(key) {
    const d = cxData.collection; if (!d || !d.keyToIdx.has(key)) return;
    if (collCartHas(key)) { collCart = collCart.filter((k) => k !== key); toast('🧺 목표 장바구니에서 뺐어요'); }
    else { collCart.push(key); toast('🧺 목표 장바구니에 담았어요'); }
    collSaveCart();
    collUpdateSummary();
    collSyncCartButtons();
  }
  function collCartRemove(key) {
    collCart = collCart.filter((k) => k !== key);
    collSaveCart();
    collUpdateSummary();
    collSyncCartButtons();
  }
  function collCartDone(key) {
    const d = cxData.collection; if (!d || !d.keyToIdx.has(key)) return;
    if (!cxDone.col.has(key)) { cxDone.col.add(key); saveCodexDone(); }
    collCart = collCart.filter((k) => k !== key);
    collSaveCart();
    renderCodexActive();
    toast('✅ 완료 처리했어요 — 수집품도감 완료에 반영했어요');
  }
  function collCartPruneDone() {
    const d = cxData.collection; if (!d) return;
    const before = collCart.length;
    collCart = collCart.filter((k) => { const i = d.keyToIdx.get(k); return i != null && !cxDone.col.has(k); });
    collSaveCart(); collUpdateSummary(); collSyncCartButtons();
    toast(`🧺 완료 항목 ${fmtNum(before - collCart.length)}건을 장바구니에서 뺐어요`);
  }
  function collCartClear() {
    collCart = [];
    collSaveCart(); collUpdateSummary(); collSyncCartButtons();
    toast('🧺 목표 장바구니를 비웠어요');
  }
  function collRenderCart() {
    const body = $('#collCartBody'); const d = cxData.collection; if (!body || !d) return;
    const keys = collCartKeys();
    const cnt = $('#collCartCount'); if (cnt) cnt.textContent = fmtNum(keys.length);
    if (!keys.length) {
      body.innerHTML = '<p class="coll-cart-empty">아직 담은 수집 항목이 없어요 — 미완료 수집 행의 <b>+ 담기</b>를 누르면 필요 재료·예상 능력치가 여기에 합산돼요.</p>';
      return;
    }
    const items = keys.map((k) => ({ key: k, i: d.keyToIdx.get(k), done: cxDone.col.has(k) })).filter((x) => x.i != null);
    const todoItems = items.filter((x) => !x.done);
    const doneItems = items.filter((x) => x.done);
    // 필요 재료 합산 — 같은 (아이템명, +N강)끼리 수량 합산
    const mats = new Map();
    todoItems.forEach(({ i }) => {
      (d.rows[i].need || []).forEach((n) => {
        const enh = n.enh || 0; const ek = n.name + '|' + enh;
        const cur = mats.get(ek) || { name: n.name, enh, qty: 0, img: n.img || '' };
        cur.qty += (n.qty || 0); if (!cur.img && n.img) cur.img = n.img;
        mats.set(ek, cur);
      });
    });
    // 예상 오르는 능력치 합산 (완료 항목 제외)
    const sum = new Map();
    todoItems.forEach(({ i }) => {
      collParseStats(d.rows[i].stat).forEach((s) => {
        if (s.odd) return;
        const k = s.name + (s.pct ? '%' : '');
        const cur = sum.get(k) || { name: s.name, pct: s.pct, v10: 0 };
        cur.v10 += s.v10; sum.set(k, cur);
      });
    });
    const statList = [...sum.values()].sort((a, b) => Math.abs(b.v10) - Math.abs(a.v10) || a.name.localeCompare(b.name, 'ko'));
    const matList = [...mats.values()];
    const itemHTML = items.map(({ key, i, done }) => {
      const r = d.rows[i];
      return `<div class="coll-cart-item${done ? ' is-done' : ''}" data-cart-key="${esc(key)}">
        <span class="coll-cart-itemmain">
          <span class="cx-tag cx-colcat">${esc(r.cat)}</span>
          <b class="coll-cart-name">${esc(r.name)}</b>
          <span class="cx-stats">${collStatChips(r.stat)}</span>
          ${done ? '<span class="coll-cart-donetag">완료됨</span>' : ''}
        </span>
        <span class="coll-cart-itemacts">
          ${done ? '' : `<button type="button" class="btn small primary" data-coll-cart-done="${esc(key)}">완료 처리</button>`}
          <button type="button" class="btn small ghost" data-coll-cart-remove="${esc(key)}">빼기</button>
        </span>
      </div>`;
    }).join('');
    const matHTML = matList.length ? matList.map((m) => {
      const inner = `${itemIconHTML(m.img, m.name, 24)}<span class="coll-cart-matname">${esc(m.name)}</span>${m.enh ? `<span class="cx-need-enh">+${m.enh}강</span>` : ''}<span class="cx-need-q">×${fmtNum(m.qty)}</span>`;
      if (d.items[m.name]) return `<button type="button" class="coll-cart-mat" data-coll-cart-mat="${esc(m.name)}" data-cart-enh="${m.enh}" data-coll-detail="${esc(m.name)}" title="${esc(m.name)} — 필요 아이템 상세 보기">${inner}</button>`;
      return `<span class="coll-cart-mat is-plain" data-coll-cart-mat="${esc(m.name)}" data-cart-enh="${m.enh}">${inner}</span>`;
    }).join('') : '<span class="tsim-empty">필요 재료가 없어요.</span>';
    const statHTML = statList.length
      ? statList.map((s) => `<span class="coll-stat-chip coll-cart-stat${s.pct ? ' is-pct' : ''}"><b>${esc(s.name)}</b> +${fmtTenths(s.v10)}${s.pct ? '%' : ''}</span>`).join('')
      : '<span class="tsim-empty">담은 수집 항목의 능력치가 없어요.</span>';
    body.innerHTML = `<div class="coll-cart-sec">
        <h5 class="coll-cart-sub">담은 수집 <small>${fmtNum(items.length)}건${doneItems.length ? ` · 완료 ${fmtNum(doneItems.length)}건` : ''}</small></h5>
        <div class="coll-cart-items" id="collCartItems">${itemHTML}</div>
      </div>
      <div class="coll-cart-sec">
        <h5 class="coll-cart-sub">필요 재료 · 강화 장비 총합 <small>${fmtNum(matList.length)}종${doneItems.length ? ' · 완료 항목 제외' : ''}</small></h5>
        <div class="coll-cart-mats" id="collCartMats">${matHTML}</div>
      </div>
      <div class="coll-cart-sec">
        <h5 class="coll-cart-sub">예상 오르는 능력치 합계 <small>${fmtNum(statList.length)}종${doneItems.length ? ' · 완료 항목 제외' : ''}</small></h5>
        <div class="coll-cart-stats" id="collCartStats">${statHTML}</div>
      </div>
      <div class="coll-cart-tools">
        ${doneItems.length ? `<button type="button" class="btn small" id="collCartPrune">완료 항목 빼기 (${fmtNum(doneItems.length)})</button>` : ''}
        <button type="button" class="btn small ghost" id="collCartClear">전체 비우기</button>
      </div>`;
  }

  // ── 수집 목록 · 필요 아이템 상세 · 펫 도감 · 탈것 도감 ──
  function collNeedChips(r) {
    const d = cxData.collection;
    return (r.need || []).map((n) => {
      const icon = itemIconHTML(n.img, n.name, 20);
      const txt = `<span class="cx-need-t">${esc(n.name)}</span>${n.enh ? `<span class="cx-need-enh">+${n.enh}강</span>` : ''}<span class="cx-need-q">×${fmtNum(n.qty)}</span>`;
      if (d.items[n.name]) return `<button type="button" class="cx-needchip" data-coll-detail="${esc(n.name)}" title="${esc(n.name)} — 필요 아이템 상세 보기">${icon}${txt}</button>`;
      if (d.petByName.has(n.name)) return `<button type="button" class="cx-needchip" data-coll-pet="${esc(n.name)}" title="${esc(n.name)} — 펫 도감에서 보기">${icon}${txt}</button>`;
      if (d.mountByName.has(n.name)) return `<button type="button" class="cx-needchip" data-coll-mount="${esc(n.name)}" title="${esc(n.name)} — 탈것 도감에서 보기">${icon}${txt}</button>`;
      return `<span class="cx-needchip cx-needchip-plain">${icon}${txt}</span>`;
    }).join('');
  }

  function collRowHTML(i) {
    const r = cxData.collection.rows[i];
    const key = collKey(r);
    const done = cxDone.col.has(key);
    return `<div class="cx-row cx-col-row${done ? ' is-done' : ''}" data-cx-row="${i}" data-coll-row="${i}" data-coll-key="${esc(key)}" role="button" tabindex="0">
      <input type="checkbox" class="cx-check" data-cx-check="col" data-cx-key="${esc(key)}" ${done ? 'checked' : ''} aria-label="${esc(r.name)} 완료 체크">
      ${itemIconHTML(r.img, r.name, 32)}
      <span class="cx-tag cx-colcat">${esc(r.cat)}</span>
      <span class="cx-main">
        <b class="cx-name">${esc(r.name)}</b>
        <span class="cx-stats">${collStatChips(r.stat)}</span>
        <span class="cx-needs">${collNeedChips(r)}</span>
      </span>
      ${done ? '' : `<button type="button" class="coll-cartbtn${collCartHas(key) ? ' is-in' : ''}" data-coll-cart="${esc(key)}" aria-pressed="${collCartHas(key)}" title="${esc(r.name)} — 목표 장바구니에 담기">${collCartHas(key) ? '담김 ✓' : '+ 담기'}</button>`}
    </div>`;
  }
  function collItemRowHTML(name) {
    const it = cxData.collection.items[name];
    return `<div class="cx-row cx-det-row" data-coll-detail="${esc(name)}" role="button" tabindex="0">
      ${itemIconHTML(it.img, it.name, 32)}
      ${gradeTag(it.grade)}
      <span class="cx-tag">${esc(it.kind)}</span>
      <span class="cx-main"><b class="cx-name">${esc(it.name)}</b><small>${esc(it.src)}</small></span>
    </div>`;
  }
  function collPetCardHTML(p) {
    return `<article class="coll-card" data-coll-pet="${esc(p.name)}" role="button" tabindex="0">
      <span class="coll-card-img"><img src="${esc(p.img)}" alt="" width="142" height="141" loading="lazy" decoding="async"></span>
      <span class="coll-card-body">
        <span class="coll-card-top"><b class="coll-card-name">${esc(p.name)}</b>${gradeTag(p.grade)}</span>
        <small class="coll-card-meta">최대 Lv.${p.maxLv} · 쓰이는 수집 ${p.n}개</small>
        <span class="coll-card-lines">${String(p.stat || '').split('\n').filter(Boolean).slice(0, 4).map((x) => `<span class="coll-line">${esc(x)}</span>`).join('')}</span>
      </span>
    </article>`;
  }
  function collMountCardHTML(m) {
    return `<article class="coll-card" data-coll-mount="${esc(m.name)}" role="button" tabindex="0">
      <span class="coll-card-img"><img src="${esc(m.img)}" alt="" width="117" height="117" loading="lazy" decoding="async"></span>
      <span class="coll-card-body">
        <span class="coll-card-top"><b class="coll-card-name">${esc(m.name)}</b>${gradeTag(m.grade)}</span>
        <small class="coll-card-meta">이동속도 ${m.speed} · 쓰이는 수집 ${m.n}개</small>
        <span class="coll-card-lines">${String(m.effect || '').split('\n').filter(Boolean).slice(0, 4).map((x) => `<span class="coll-line">${esc(x)}</span>`).join('')}</span>
      </span>
    </article>`;
  }

  function renderCollList() {
    const d = cxData.collection; if (!d) return;
    const list = $('#codexList'); const cnt = $('#codexCount'); const pager = $('#codexPager');
    renderCollPanel();
    const view = cx.colView || 'list';
    const q = cx.q.trim().toLowerCase();
    let keys = [], htmlFor = null, unit = '건';
    if (view === 'list') {
      for (let i = 0; i < d.rows.length; i++) {
        const r = d.rows[i];
        if (cx.colCat && r.cat !== cx.colCat) continue;
        const done = cxDone.col.has(collKey(r));
        if (cx.colStatus === 'todo' && done) continue;
        if (cx.colStatus === 'done' && !done) continue;
        if (cx.colStat && (d.statKeys[i] || []).indexOf(cx.colStat) < 0) continue;
        if (q && d.hay[i].indexOf(q) < 0) continue;
        keys.push(i);
      }
      htmlFor = collRowHTML; unit = '건';
    } else if (view === 'items') {
      keys = d.itemNames.filter((nm) => !q || d.itemHay.get(nm).indexOf(q) >= 0);
      htmlFor = collItemRowHTML; unit = '종';
    } else if (view === 'pets') {
      keys = d.pets.filter((p) => !q || d.petHay.get(p.name).indexOf(q) >= 0).map((p) => p.name);
      htmlFor = (nm) => collPetCardHTML(d.petByName.get(nm)); unit = '마리';
    } else {
      keys = d.mounts.filter((m) => !q || d.mountHay.get(m.name).indexOf(q) >= 0).map((m) => m.name);
      htmlFor = (nm) => collMountCardHTML(d.mountByName.get(nm)); unit = '종';
    }
    const total = keys.length;
    const pages = Math.max(1, Math.ceil(total / CODEX_PAGE));
    if (cx.page >= pages) cx.page = pages - 1;
    if (cx.page < 0) cx.page = 0;
    const slice = keys.slice(cx.page * CODEX_PAGE, (cx.page + 1) * CODEX_PAGE);
    if (list) {
      list.className = 'codex-list' + ((view === 'pets' || view === 'mounts') ? ' coll-card-grid' : '');
      list.innerHTML = total ? slice.map(htmlFor).join('') : '<div class="quest-empty">조건에 맞는 항목이 없어요. 검색어나 필터를 바꿔 보세요.</div>';
    }
    if (cnt) cnt.textContent = total ? `총 ${fmtNum(total)}${unit} · ${cx.page + 1} / ${pages} 페이지` : '검색 결과 0건';
    renderPager(pager, cx.page, pages, 'data-cx-page');
    updateCodexProgress('collection');
  }

  // ── 상세 모달 (필요 아이템 상세 · 수집 항목 · 펫 · 탈것) ──
  function collShowModal(title, bodyHTML, kind, key) {
    const modal = $('#codexModal'); if (!modal) return;
    cxModalFocus = document.activeElement; cxModalTab = kind || 'coll'; cxModalIdx = key == null ? -1 : key; cxModalToken++;
    const t = $('#codexModalTitle'); if (t) t.textContent = title;
    const b = $('#codexModalBody'); if (b) b.innerHTML = bodyHTML;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const cb = modal.querySelector('.codex-modal-close'); if (cb) cb.focus();
    renderBackBars();
  }
  function collDropLineHTML(line) {
    const t = String(line || '').trim();
    let m = /^Lv\.(\d+)\s+(.+?)\s+\(([^)]+)\)$/.exec(t);
    if (m) return `<div class="coll-drop-row"><span class="coll-drop-lv">Lv.${m[1]}</span><button type="button" class="cx-link" data-cx-monster="${esc(m[2])}" title="${esc(m[2])} — 몬스터 도감에서 보기">${esc(m[2])}</button><small class="coll-drop-place">${esc(m[3])}</small></div>`;
    m = /^낚시:\s*(.+)$/.exec(t);
    if (m) return `<div class="coll-drop-row"><span class="cx-tag">낚시</span><span class="cx-stats">${m[1].split(',').map((x) => `<span class="cx-stat">${esc(x.trim())}</span>`).join('')}</span></div>`;
    return `<div class="coll-drop-row">${esc(t)}</div>`;
  }
  function collUsedListHTML(arr, catOf) {
    const d = cxData.collection;
    if (!arr || !arr.length) return '<span class="muted">아직 쓰이는 수집이 없어요.</span>';
    return arr.map((i) => `<button type="button" class="cx-link coll-used-link" data-coll-jump="${i}">${esc(d.rows[i].name)}${catOf ? `<span class="coll-used-cat">${esc(d.rows[i].cat)}</span>` : ''}</button>`).join('');
  }
  function collOpenItemModal(name) {
    const d = cxData.collection; const it = d && d.items[name]; if (!it) return;
    const used = d.usedBy.get(name) || [];
    const src = String(it.src || '').split(',').map((s) => s.trim()).filter(Boolean);
    const craft = String(it.craft || '').split(' · ').filter(Boolean);
    const dropLines = String(it.drop || '').split('\n').filter(Boolean);
    let h = `<div class="coll-det-head">${itemIconHTML(it.img, it.name, 48)}
      <div class="coll-det-meta"><div class="coll-det-tags">${gradeTag(it.grade)}<span class="cx-tag">${esc(it.kind)}</span></div>
      <p class="coll-det-desc">${esc(it.desc)}</p></div></div>`;
    h += '<dl class="cx-dl coll-dl">';
    h += `<dt>획득처</dt><dd><span class="cx-stats">${src.map((s) => `<span class="cx-stat">${esc(s)}</span>`).join('')}</span></dd>`;
    h += `<dt>제작 재료</dt><dd>${craft.length ? `<span class="cx-stats">${craft.map((s) => `<span class="cx-stat">${esc(s)}</span>`).join('')}</span>` : '<span class="muted">제작 재료 없음</span>'}</dd>`;
    h += `<dt>드롭 몬스터 (지역) / 낚시 장소</dt><dd class="coll-drop-list">${dropLines.length ? dropLines.map(collDropLineHTML).join('') : '<span class="muted">정보 없음</span>'}</dd>`;
    h += `<dt>쓰이는 수집 (${used.length})</dt><dd><div class="coll-used-list">${collUsedListHTML(used, true)}</div>${it.used ? `<p class="coll-used-note">수집 목록 표기: ${esc(it.used)}</p>` : ''}</dd>`;
    h += '</dl>';
    collShowModal(it.name, h, 'collItem', name);
  }
  function collOpenCollectibleModal(i) {
    const d = cxData.collection; const r = d && d.rows[i]; if (!r) return;
    let h = `<div class="coll-det-head">${itemIconHTML(r.img, r.name, 48)}
      <div class="coll-det-meta"><div class="coll-det-tags"><span class="cx-tag">${esc(r.cat)}</span></div>
      <p class="coll-det-desc">${r.need.length}개 아이템을 모으면 얻는 수집 항목이에요.</p></div></div>`;
    h += '<dl class="cx-dl coll-dl">';
    h += `<dt>다 모으면 오르는 능력치</dt><dd><span class="cx-stats">${collStatChips(r.stat)}</span></dd>`;
    h += `<dt>필요 아이템 (${r.need.length})</dt><dd><div class="cx-needs">${collNeedChips(r)}</div></dd>`;
    h += '</dl>';
    collShowModal(r.name, h, 'collRow', i);
  }
  function collOpenPetModal(name) {
    const d = cxData.collection; const p = d && d.petByName.get(name); if (!p) return;
    const used = d.usedPet.get(name) || [];
    let h = `<div class="coll-det-head"><span class="coll-card-img"><img src="${esc(p.img)}" alt="" width="142" height="141" loading="lazy" decoding="async"></span>
      <div class="coll-det-meta"><div class="coll-det-tags">${gradeTag(p.grade)}<span class="cx-tag">펫</span></div>
      <p class="coll-det-desc">최대 레벨 ${p.maxLv} · 쓰이는 수집 ${p.n}개</p></div></div>`;
    h += '<dl class="cx-dl coll-dl">';
    h += `<dt>기여 스탯</dt><dd><span class="cx-stats">${String(p.stat || '').split('\n').filter(Boolean).map((x) => `<span class="cx-stat">${esc(x)}</span>`).join('')}</span></dd>`;
    h += `<dt>쓰이는 수집 (${used.length})</dt><dd><div class="coll-used-list">${collUsedListHTML(used, false)}</div>${p.used ? `<p class="coll-used-note">수집 목록 표기: ${esc(p.used)}</p>` : ''}</dd>`;
    h += '</dl>';
    collShowModal(name, h, 'collPet', name);
  }
  function collOpenMountModal(name) {
    const d = cxData.collection; const m = d && d.mountByName.get(name); if (!m) return;
    const used = d.usedMount.get(name) || [];
    let h = `<div class="coll-det-head"><span class="coll-card-img"><img src="${esc(m.img)}" alt="" width="117" height="117" loading="lazy" decoding="async"></span>
      <div class="coll-det-meta"><div class="coll-det-tags">${gradeTag(m.grade)}<span class="cx-tag">탈것</span></div>
      <p class="coll-det-desc">이동속도 ${m.speed} · 쓰이는 수집 ${m.n}개</p></div></div>`;
    h += '<dl class="cx-dl coll-dl">';
    h += `<dt>장착 효과</dt><dd><span class="cx-stats">${String(m.effect || '').split('\n').filter(Boolean).map((x) => `<span class="cx-stat">${esc(x)}</span>`).join('')}</span></dd>`;
    h += `<dt>쓰이는 수집 (${used.length})</dt><dd><div class="coll-used-list">${collUsedListHTML(used, false)}</div>${m.used ? `<p class="coll-used-note">수집 목록 표기: ${esc(m.used)}</p>` : ''}</dd>`;
    h += '</dl>';
    collShowModal(name, h, 'collMount', name);
  }

  // 필요 아이템 상세의 '쓰이는 수집' → 수집 목록의 그 행으로 점프
  function collJumpToRow(idx) {
    const d = cxData.collection; if (!d || !d.rows[idx]) return;
    closeCodexModal();
    cx.tab = 'collection'; cx.colView = 'list'; cx.colCat = ''; cx.colStatus = 'all'; cx.colStat = ''; cx.q = '';
    cx.page = Math.floor(idx / CODEX_PAGE);
    const search = $('#codexSearch'); if (search) search.value = '';
    renderCodexSubtabs();
    renderCodexActive();
    const row = $('#codexList [data-coll-row="' + idx + '"]');
    if (row) {
      try { row.scrollIntoView({ block: 'center' }); } catch (e) {}
      row.classList.add('coll-flash');
      setTimeout(() => row.classList.remove('coll-flash'), 1800);
    }
  }

  // ── 내정보: 체크리스트 엑셀 불러오기 · 백업(엑셀) · 브라우저 저장 · 초기화 ──
  function collMapCat(c) { const s = String(c == null ? '' : c).trim(); return COLL_CAT_ALIAS[s] || s; }
  function collIsMarked(v) { const s = String(v == null ? '' : v).trim().toLowerCase(); return COLL_DONE_MARKS.has(s); }
  function collMatchRow(d, cat, name) {
    if (cat) { const i = d.exactKey.get(cat + '|' + name); if (i != null) return i; }
    else { const i = d.nameExact.get(name); if (i != null) return i; }
    const cands = d.normMap.get(collNormName(name)) || [];
    if (!cands.length) return null;
    if (cat) { const same = cands.filter((i) => d.rows[i].cat === cat); if (same.length) return same[0]; }
    const byExactName = d.nameExact.get(String(name).trim());
    return byExactName != null ? byExactName : cands[0];
  }
  function collPickSheet(sheets) {
    let sh = sheets.find((x) => String(x.name || '').trim() === '완료 체크리스트');
    if (!sh) {
      sh = sheets.find((x) => (x.rows || []).slice(0, 10).some((r) => { const t = (r || []).map((v) => String(v == null ? '' : v).trim()); return t.indexOf('수집 이름') >= 0 || (t.indexOf('분류') >= 0 && t.indexOf('이름') >= 0); }));
    }
    if (!sh) return null;
    const rows = sh.rows || [];
    let hi = 0;
    for (let i = 0; i < Math.min(rows.length, 12); i++) {
      const t = (rows[i] || []).map((v) => String(v == null ? '' : v).trim());
      if (t.indexOf('수집 이름') >= 0 || (t.indexOf('분류') >= 0 && t.indexOf('이름') >= 0)) { hi = i; break; }
    }
    return { name: sh.name, rows, headerIdx: hi };
  }
  function collApplyRows(sheet, fileName) {
    const d = cxData.collection;
    const rows = sheet.rows || []; const head = (rows[sheet.headerIdx] || []).map((v) => String(v == null ? '' : v).trim());
    const iDone = head.indexOf('완료'), iCat = head.indexOf('분류'), iName = head.indexOf('수집 이름');
    if (iName < 0) throw new Error('「수집 이름」 열을 찾지 못했어요');
    const hasDone = iDone >= 0;
    let matched = 0, added = 0, unmatched = 0, skipped = 0; const misses = [];
    for (let ri = sheet.headerIdx + 1; ri < rows.length; ri++) {
      const row = rows[ri] || [];
      const name = String(row[iName] == null ? '' : row[iName]).trim(); if (!name) continue;
      if (hasDone && !collIsMarked(row[iDone])) { skipped++; continue; }
      const cat = iCat >= 0 ? collMapCat(row[iCat]) : '';
      const idx = collMatchRow(d, cat, name);
      if (idx == null) { unmatched++; if (misses.length < 8) misses.push((cat ? cat + ' ' : '') + name); continue; }
      matched++;
      const key = collKey(d.rows[idx]);
      if (!cxDone.col.has(key)) { cxDone.col.add(key); added++; }
    }
    saveCodexDone();
    collImp.last = { file: fileName, sheet: sheet.name, matched, added, unmatched, skipped, misses };
    collImp.error = '';
    return collImp.last;
  }
  async function collImportFile(file) {
    if (!file) return;
    if (cxData.collection == null) {
      try { prepareCollectionTab(await ensureCollectionData()); }
      catch (e) { collImp.last = null; collImp.error = '수집품도감 데이터를 불러오지 못했어요'; collRenderMsg(); toast('❌ ' + collImp.error); return; }
    }
    const d = cxData.collection;
    try {
      const P = window.EL_COLLXLSX; if (!P) throw new Error('체크리스트를 읽을 수 없어요');
      const sheets = await P.parseFile(file);
      const sheet = collPickSheet(sheets);
      if (!sheet) throw new Error('완료 체크리스트 시트를 찾지 못했어요 (분류 · 수집 이름 열이 있는 시트가 필요해요)');
      const r = collApplyRows(sheet, file.name || '체크리스트');
      if (state.tab === 'codex' && cx.tab === 'collection') renderCodexActive();
      collRenderMsg();
      toast(`📥 ${fmtNum(r.matched)}건 매칭 완료 · 신규 체크 ${fmtNum(r.added)}건 · 미매칭 ${fmtNum(r.unmatched)}건`);
    } catch (err) {
      collImp.last = null; collImp.error = (err && err.message) ? err.message : '체크리스트를 읽지 못했어요';
      collRenderMsg();
      toast('❌ ' + collImp.error);
    }
  }
  function collExportFileName() {
    const dt = new Date(Date.now() + 9 * 3600000);
    return `ELANCIAM_내정보_체크리스트_${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}.xlsx`;
  }
  function collBuildXlsxBlob() {
    const d = cxData.collection; if (!d) return null;
    const P = window.EL_COLLXLSX; if (!P || !P.buildXlsx) return null;
    const label = { '펫 수집': '펫', '탈것 수집': '탈것' };
    const tot = {}, done = {};
    d.rows.forEach((r) => {
      tot[r.cat] = (tot[r.cat] || 0) + 1;
      if (cxDone.col.has(collKey(r))) done[r.cat] = (done[r.cat] || 0) + 1;
    });
    let totalAll = 0, doneAll = 0;
    const sumRows = [['분류', '완료', '전체', '남은 수집', '완료율']];
    COLL_CATS.forEach((c) => {
      const n = tot[c] || 0, dn = done[c] || 0; totalAll += n; doneAll += dn;
      sumRows.push([label[c] || c, dn, n, n - dn, n ? +(dn / n).toFixed(4) : 0]);
    });
    sumRows.push(['합계', doneAll, totalAll, totalAll - doneAll, totalAll ? +(doneAll / totalAll).toFixed(4) : 0]);
    sumRows.push([]);
    sumRows.push(['수집품도감 완료 항목 백업 — ELANCIAM_ZIP el-v14']);
    const listRows = [['완료', '분류', '수집 이름', '오른 능력치', '필요 아이템 1', '필요 아이템 2', '필요 아이템 3', '필요 아이템 4']];
    d.rows.forEach((r) => {
      if (!cxDone.col.has(collKey(r))) return;
      const needs = (r.need || []).slice(0, 4).map((n) => `${n.name}${n.enh ? ' +' + n.enh + '강' : ''} ×${n.qty}`);
      while (needs.length < 4) needs.push('');
      listRows.push(['☑', label[r.cat] || r.cat, r.name, r.stat, needs[0], needs[1], needs[2], needs[3]]);
    });
    return P.buildXlsx([{ name: '요약', rows: sumRows }, { name: '완료 체크리스트', rows: listRows }]);
  }
  function collExportXlsx() {
    if (cxData.collection == null) {
      ensureCollectionData().then((j) => { prepareCollectionTab(j); collExportXlsx(); }).catch(() => toast('❌ 수집품도감 데이터를 불러오지 못했어요'));
      return;
    }
    const blob = collBuildXlsxBlob();
    if (!blob) { toast('❌ 엑셀 파일을 만들지 못했어요'); return; }
    const name = collExportFileName();
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (e) {}
    toast(`📤 내정보 백업 완료 — 완료 ${fmtNum(collDoneCount())}건을 엑셀(${name})로 저장했어요`);
  }
  function collSaveNow() {
    saveCodexDone();
    toast(`💾 브라우저에 저장했어요 — 수집 체크 ${fmtNum(collDoneCount())} / ${fmtNum(cxData.collection ? cxData.collection.rows.length : 2081)}건`);
  }
  function collClearDone() {
    cxDone.col.clear(); saveCodexDone();
    collImp.last = null; collImp.error = '';
    if (state.tab === 'codex' && cx.tab === 'collection') renderCodexActive();
    collRenderMsg();
    toast('🧹 수집품도감 완료 체크를 모두 비웠어요');
  }

  function initCollection() {
    const panel = $('#collPanel');
    if (panel) {
      panel.addEventListener('click', (e) => {
        const det = e.target.closest('[data-coll-detail]');
        if (det) { e.preventDefault(); collOpenItemModal(det.dataset.collDetail); return; }
        const cbtn = e.target.closest('[data-coll-cart]');
        if (cbtn) { collCartToggle(cbtn.dataset.collCart); return; }
        const crm = e.target.closest('[data-coll-cart-remove]');
        if (crm) { collCartRemove(crm.dataset.collCartRemove); return; }
        const cdn = e.target.closest('[data-coll-cart-done]');
        if (cdn) { collCartDone(cdn.dataset.collCartDone); return; }
        if (e.target.closest('#collCartPrune')) { collCartPruneDone(); return; }
        if (e.target.closest('#collCartClear')) { collCartClear(); return; }
        const cat = e.target.closest('[data-coll-cat]');
        if (cat) { cx.colCat = cat.dataset.collCat || ''; cx.page = 0; renderCodexActive(); return; }
        const st = e.target.closest('[data-coll-status]');
        if (st) { cx.colStatus = st.dataset.collStatus || 'all'; cx.page = 0; renderCodexActive(); return; }
        const vw = e.target.closest('[data-coll-view]');
        if (vw) { cx.colView = vw.dataset.collView || 'list'; cx.page = 0; cx.q = ''; const s = $('#codexSearch'); if (s) s.value = ''; renderCodexActive(); return; }
        if (e.target.closest('#collExport')) { collExportXlsx(); return; }
        if (e.target.closest('#collSave')) { collSaveNow(); return; }
        if (e.target.closest('#collClear')) { collClearDone(); return; }
      });
      panel.addEventListener('change', (e) => {
        const f = e.target.closest('#collFile');
        if (f && f.files && f.files[0]) { const file = f.files[0]; f.value = ''; collImportFile(file); return; }
        const ss = e.target.closest('#collStat');
        if (ss) { cx.colStat = ss.value || ''; cx.page = 0; renderCodexActive(); return; }
      });
    }
    const modal = $('#codexModal');
    if (modal) modal.addEventListener('click', (e) => {
      const jump = e.target.closest('[data-coll-jump]');
      if (jump) { e.preventDefault(); collJumpToRow(+jump.dataset.collJump); return; }
      const det = e.target.closest('[data-coll-detail]');
      if (det) { e.preventDefault(); collOpenItemModal(det.dataset.collDetail); return; }
      const pet = e.target.closest('[data-coll-pet]');
      if (pet) { e.preventDefault(); collOpenPetModal(pet.dataset.collPet); return; }
      const mnt = e.target.closest('[data-coll-mount]');
      if (mnt) { e.preventDefault(); collOpenMountModal(mnt.dataset.collMount); return; }
    });
  }

  // ── el-v9: 확률·마일스톤 (확률표 · 성장·생활 표 — 섹션별 표) ─────────────
  // el-v19: rates.growth 별자리 내실 3섹션은 제목이 모두 '신화와 창조'로 같아서 첫 행 내용으로 구분해 표시한다
  function ratesDisplayTitle(s) {
    const t = String(s && s.t != null ? s.t : '');
    if (t.indexOf('[별자리 내실]') >= 0 && t.indexOf('신화와 창조') >= 0 && Array.isArray(s.r)) {
      const first = String((s.r[0] && s.r[0][1]) || '');
      let label = null;
      if (first.indexOf('명중') >= 0 || first.indexOf('회피') >= 0) label = '명중 (35단계)';
      else if (first.indexOf('공격') >= 0 || first.indexOf('방어관통') >= 0 || first.indexOf('치명타') >= 0) label = '공격 (33단계)';
      else if (first.indexOf('방어') >= 0 || first.indexOf('최대체력') >= 0 || first.indexOf('치명저항') >= 0) label = '방어·생존 (34단계)';
      if (label) return '[별자리 내실] 신화와 창조 단계표 — ' + label;
    }
    return t;
  }
  function ratesShortTitle(t) { return String(t == null ? '' : t).replace(/^\[[^\]]+\]\s*/, ''); }
  function ratesSectionTitle(s) { return ratesShortTitle(ratesDisplayTitle(s)); }
  function ratesSheetData() {
    const r = cxData.rates; if (!r) return null;
    return cx.ratesSheet === 'growth' ? r.growth : r.prob;
  }
  function ratesCellClass(v) {
    const s = String(v == null ? '' : v).trim();
    if (!s || s === '-') return 'rt-dash';
    if (/^[+\-]?[0-9][0-9,.]*\s*(%|%p|G)?$/.test(s)) return 'rt-num';
    return '';
  }
  function syncRatesSelect(d) {
    const sel = $('#ratesSection'); if (!sel) return;
    const secs = d.sections || [];
    if (cx.ratesSec >= secs.length || cx.ratesSec < -1) cx.ratesSec = -1;
    let html = `<option value="-1">전체 섹션 (${fmtNum(secs.length)}개)</option>`;
    const cats = [];
    secs.forEach((s) => { const c = s.cat || '기타'; if (!cats.includes(c)) cats.push(c); });
    cats.forEach((c) => {
      html += `<optgroup label="${esc(c)}">`;
      secs.forEach((s, i) => { if ((s.cat || '기타') === c) html += `<option value="${i}">${esc(ratesSectionTitle(s))}</option>`; });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
    sel.value = String(cx.ratesSec);
  }
  function renderRatesView() {
    const d = ratesSheetData(); if (!d) return;
    syncRatesSelect(d);
    const secs = d.sections || [];
    const pool = cx.ratesSec === -1 ? secs.map((_, i) => i) : [cx.ratesSec];
    const q = cx.q.trim().toLowerCase();
    const entries = [];
    pool.forEach((si) => {
      const s = secs[si]; if (!s) return;
      const titleHit = q && String(s.t).toLowerCase().indexOf(q) >= 0;
      const headText = (s.h || []).join(' ').toLowerCase();
      for (let ri = 0; ri < s.r.length; ri++) {
        if (q && !titleHit) {
          const rowText = (s.r[ri].join(' ') + ' ' + headText).toLowerCase();
          if (rowText.indexOf(q) < 0) continue;
        }
        entries.push([si, ri]);
      }
    });
    const total = entries.length;
    const pages = Math.max(1, Math.ceil(total / CODEX_PAGE));
    if (cx.page >= pages) cx.page = pages - 1;
    if (cx.page < 0) cx.page = 0;
    const slice = entries.slice(cx.page * CODEX_PAGE, (cx.page + 1) * CODEX_PAGE);
    const box = $('#codexRates');
    if (box) {
      if (!total) {
        box.innerHTML = '<div class="rt-empty">조건에 맞는 표 항목이 없어요. 검색어나 섹션을 바꿔 보세요.</div>';
      } else {
        const groups = [];
        slice.forEach(([si, ri]) => {
          const last = groups[groups.length - 1];
          if (last && last.si === si) last.rows.push(ri); else groups.push({ si, rows: [ri] });
        });
        box.innerHTML = groups.map((g) => {
          const s = secs[g.si];
          const cols = Math.max((s.h || []).length, ...g.rows.map((ri) => (s.r[ri] || []).length));
          const head = [];
          for (let j = 0; j < cols; j++) head.push(s.h && s.h[j] != null ? String(s.h[j]) : '');
          const body = g.rows.map((ri) => {
            const row = s.r[ri] || [];
            const tds = [];
            for (let j = 0; j < cols; j++) {
              const v = row[j] == null ? '' : row[j];
              const cls = j === 0 ? '' : ratesCellClass(v);
              tds.push(`<td${cls ? ` class="${cls}"` : ''}>${esc(v)}</td>`);
            }
            return `<tr>${tds.join('')}</tr>`;
          }).join('');
          return `<div class="rt-group" data-rt-sec="${g.si}">
            <div class="rt-title">${esc(ratesDisplayTitle(s))}</div>
            <div class="table-scroll"><table class="rt-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
          </div>`;
        }).join('');
      }
    }
    const cnt = $('#codexCount');
    if (cnt) cnt.textContent = total ? `총 ${fmtNum(total)}건 · ${cx.page + 1} / ${pages} 페이지` : '검색 결과 0건';
    renderPager($('#codexPager'), cx.page, pages, 'data-cx-page');
    const pg = $('#codexProgress'); if (pg) pg.hidden = true;
  }

  function syncCodexChrome() {
    const panel = $('#tab-codex'); if (!panel) return;
    const isLife = cx.tab === 'life', isRates = cx.tab === 'rates';
    panel.classList.toggle('is-rates', isRates);
    const collBox = $('#collPanel'); if (collBox) collBox.hidden = cx.tab !== 'collection';
    const gNote = $('#guildSimNote'); if (gNote) gNote.hidden = cx.tab !== 'guild';
    const lb = $('#lifeViewBar');
    if (lb) {
      lb.hidden = !isLife;
      lb.querySelectorAll('[data-life-view]').forEach((b) => { const on = b.dataset.lifeView === cx.lifeView; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    }
    const rb = $('#ratesViewBar');
    if (rb) {
      rb.hidden = !isRates;
      rb.querySelectorAll('[data-rates-sheet]').forEach((b) => { const on = b.dataset.ratesSheet === cx.ratesSheet; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    }
    const rs = $('#codexRates'); if (rs) rs.hidden = !isRates;
    const sel = $('#ratesSection'); if (sel) sel.hidden = !isRates;
    const rvb = $('#recipeViewBar');
    if (rvb) {
      rvb.hidden = cx.tab !== 'recipes';
      rvb.querySelectorAll('[data-rec-view]').forEach((b) => { const on = b.dataset.recView === cx.recView; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    }
  }

  function renderCodexActive() {
    if (cx.tab === 'rates') { if (cxData.rates) renderRatesView(); }
    else if (cxData[cx.tab]) renderCodexList();
  }

  function renderCodexMain(tab) {
    syncCodexChrome();
    if (tab === 'rates') renderRatesView();
    else { renderCodexList(); updateCodexProgress(tab); }
    renderCodexExtra(tab);
  }

  // ════════════════════ 석판 축복 시뮬레이터 (도감 → 석판·길드) ════════════════════
  const TSim = { built: false, order: [], tabs: {}, lv: {}, cur: {}, mode: 'balanced', whyHTML: '', whySig: '' };

  // ── 석판 추천 점수 모델 (el-v8) — data/growth.json 석판 180행의 실제 능력치 이름 기준 ──
  const TSIM_MODES = {
    balanced: { label: '가성비 균형 (PvE)' },
    attack: { label: '공격·명중 우선' },
    survival: { label: '생존·방어 우선' },
    pvp: { label: 'PvP 특화' },
    starter: { label: '저비용 1차 세팅' }
  };
  const TSIM_FOCUS = ['balanced', 'attack', 'survival', 'pvp'];
  // 능력치 +1(또는 +1%)당 기본 점수
  const TSIM_W = {
    '공격력': 10, '무기공격력': 8, '추가대미지': 8, '방어관통': 8, '치명타': 6, '극대화': 5, '명중': 5,
    '상태이상적중': 2, '약화효과적중': 2, '일반몬스터 공격력': 7, '보스몬스터 공격력': 9,
    'PvE 추가대미지': 8, 'PvE 치명타': 6, 'PvE 명중': 5,
    'PvP 추가대미지': 8, 'PvP 치명타': 6, 'PvP 명중': 5,
    '방어력': 8, '일반 방어력': 7, 'PvP 방어력': 8, '최대체력': 3, '체력회복': 10,
    '회피': 5, '일반 회피': 4, 'PvE 회피': 5, 'PvP 회피': 5, '일반 명중': 4,
    '대미지감소': 8, '일반 대미지감소': 7, 'PvE 대미지감소': 8, 'PvP 대미지감소': 8,
    '치명저항': 3, '극대화저항': 3, '상태이상저항': 3, '약화효과저항': 3, 'PvE 치명저항': 3,
    '일반몬스터 방어력': 6, '보스몬스터 방어력': 7,
    '스킬 공격력': 1, '스킬 대미지감소': 6, '스킬 명중': 4, '스킬 방어력': 6, '스킬 회피': 4
  };
  const TSIM_OFF = new Set(['공격력', '무기공격력', '추가대미지', '방어관통', '치명타', '극대화', '명중', '일반몬스터 공격력', '보스몬스터 공격력', 'PvE 추가대미지', 'PvE 치명타', 'PvE 명중', '스킬 공격력', '스킬 명중', '상태이상적중', '약화효과적중']);
  const TSIM_DEF = new Set(['방어력', '일반 방어력', '최대체력', '체력회복', '회피', '일반 회피', '대미지감소', '일반 대미지감소', '치명저항', '극대화저항', '상태이상저항', '약화효과저항', 'PvE 회피', 'PvE 대미지감소', 'PvE 치명저항', '일반몬스터 방어력', '보스몬스터 방어력', '스킬 방어력', '스킬 회피', '스킬 대미지감소']);
  function tsimStatMult(name, mode) {
    const pvp = name.indexOf('PvP') === 0; const pve = name.indexOf('PvE') === 0;
    if (mode === 'balanced') { if (pvp) return 0.15; if (pve) return 1.15; return 1.0; }
    const c = pvp ? 'pvp' : (TSIM_OFF.has(name) ? 'off' : (TSIM_DEF.has(name) ? 'def' : 'util'));
    if (mode === 'attack') return { off: 1.8, def: 0.35, pvp: 0.3, util: 0.8 }[c];
    if (mode === 'survival') return { off: 0.35, def: 1.8, pvp: 0.2, util: 0.8 }[c];
    if (mode === 'pvp') { if (pvp) return 2.2; if (name === '명중') return 1.0; if (pve) return 0.2; return { off: 0.5, def: 0.5, pvp: 2.2, util: 0.4 }[c]; }
    return 1.0;
  }
  // 재료는 거래가 데이터가 없어 등급별 환산가로 체감 비용에만 합산 (원석 500 · 시온 1,000 · 사리온/디온 3,000 G)
  function tsimMatEq(mat) {
    if (!mat || !mat.name) return 0;
    if (/\(원석\)/.test(mat.name)) return 500 * mat.qty;
    if (/시온$/.test(mat.name)) return 1000 * mat.qty;
    return 3000 * mat.qty;
  }
  function tsimStageScore(s, mode) { return (s.stat.val10 / 10) * (TSIM_W[s.stat.name] || 0) * tsimStatMult(s.stat.name, mode); }
  function tsimStageCost(s) { return (s.gal || 0) + tsimMatEq(s.mat); }
  function tsimStageEff(s, mode) { const c = tsimStageCost(s); return c > 0 ? tsimStageScore(s, mode) / (c / 10000) : 0; }
  function tsimScoreSum(levelMap, mode) {
    let sum = 0;
    TSim.order.forEach((n) => {
      const lv = Math.min(levelMap[n] || 0, TSim.tabs[n].length);
      for (let i = 0; i < lv; i++) sum += tsimStageScore(TSim.tabs[n][i], mode);
    });
    return sum;
  }
  function tsimFmtScore(v) { return v.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function tsimGainText(st) { return `+${st.stat.name} ${fmtTenths(st.stat.val10)}${st.stat.pct ? '%' : ''}`; }
  // 지금 단계에서 하나 올릴 수 있는 ‘다음 단계(lv+1)’ 후보를 효율 순으로 정렬
  function tsimBestNext(levelMap, mode) {
    const out = [];
    TSim.order.forEach((name, idx) => {
      const lv = levelMap[name] || 0; const arr = TSim.tabs[name];
      if (lv >= arr.length) return;
      const st = arr[lv]; const score = tsimStageScore(st, mode); const cost = tsimStageCost(st);
      out.push({ name, idx, from: lv, to: lv + 1, st, score, cost, eff: cost > 0 ? score / (cost / 10000) : 0 });
    });
    out.sort((a, b) => b.eff - a.eff || b.score - a.score || a.idx - b.idx);
    return out;
  }
  function tsimLvSig() { return TSim.order.map((n) => TSim.lv[n]).join(','); }
  const TSIM_PRESET_STEPS = 60;
  function tsimPresetTargets(preset) {
    const lv = {}; TSim.order.forEach((n) => { lv[n] = 0; });
    if (preset === 'starter') {
      // 체감비용 4,000 G 이하 초반 구간만: 6종 모두 1~5단계
      TSim.order.forEach((n) => { let k = 0; const arr = TSim.tabs[n]; while (k < arr.length && tsimStageCost(arr[k]) <= 4000) k++; lv[n] = k; });
      return lv;
    }
    // 효율(점수/체감비용) 높은 ‘다음 단계’부터 순서대로 상위 60단계(180단계의 1/3)까지
    for (let guard = 0; guard < TSIM_PRESET_STEPS; guard++) {
      const cands = tsimBestNext(lv, preset);
      if (!cands.length) break;
      const pick = cands[0];
      lv[pick.name] = pick.to;
    }
    return lv;
  }
  function tsimMatTotal(mats) { let n = 0; mats.forEach((q) => { n += q; }); return n; }
  function tsimWhyHTML(preset, lv) {
    const total = tsimTotals(lv); const mode = preset === 'starter' ? 'balanced' : preset;
    const steps = Object.keys(lv).reduce((a, k) => a + lv[k], 0);
    const score = tsimScoreSum(lv, mode);
    const lvText = TSim.order.map((n) => `${n} ${lv[n]}`).join(' · ');
    const rule = preset === 'starter'
      ? '체감비용 4,000 G 이하 초반 구간만 6종 1~5단계'
      : `다음 단계 효율(점수/체감비용)이 높은 순서로 상위 ${TSIM_PRESET_STEPS}단계(180단계의 1/3)까지 채움`;
    const matTitle = tsimMatText(total.mats).join(' · ');
    return `<b>${esc(TSIM_MODES[preset].label)}</b> → ${esc(lvText)}단계 (${fmtNum(steps)}/180단계) · <span class="tsim-why-gal">갈리드 ${fmtNum(total.gal)} G</span> · <span title="${esc(matTitle)}">재료 ${fmtNum(tsimMatTotal(total.mats))}개</span> · 능력치 점수 ${tsimFmtScore(score)}점(${total.stats.size}종) — ${esc(rule)}`;
  }

  function fmtTenths(v10) {
    const neg = v10 < 0; const a = Math.abs(v10);
    const whole = Math.floor(a / 10); const frac = a % 10;
    return (neg ? '-' : '') + fmtNum(whole) + (frac ? '.' + frac : '');
  }
  function parseSlabStat(s) {
    const str = String(s == null ? '' : s).trim();
    const m = /^(.+?)\s*\+\s*([0-9]+(?:\.[0-9]+)?)\s*(%?)$/.exec(str);
    if (!m) return { name: str || '능력치', val10: 0, pct: false };
    return { name: m[1].trim(), val10: Math.round(parseFloat(m[2]) * 10), pct: m[3] === '%' };
  }
  function parseSlabMat(s) {
    const str = String(s == null ? '' : s).trim();
    if (!str) return null;
    const m = /^(.+?)\s*[×xX]\s*([0-9]+)$/.exec(str);
    if (!m) return { name: str, qty: 1 };
    return { name: m[1].trim(), qty: parseInt(m[2], 10) };
  }
  function slabStatText(st) { return `${st.name} +${fmtTenths(st.val10)}${st.pct ? '%' : ''}`; }

  function tsimLoadSaved() {
    const saved = store.json(K.tabletSim, null);
    const out = { lv: {}, cur: {}, mode: 'balanced' };
    if (saved && typeof saved === 'object') {
      if (saved.lv && typeof saved.lv === 'object') Object.keys(saved.lv).forEach((k) => { out.lv[k] = saved.lv[k]; });
      if (saved.cur && typeof saved.cur === 'object') Object.keys(saved.cur).forEach((k) => { out.cur[k] = saved.cur[k]; });
      if (typeof saved.mode === 'string' && TSIM_FOCUS.includes(saved.mode)) out.mode = saved.mode;
    }
    return out;
  }
  function tsimSave() { store.set(K.tabletSim, JSON.stringify({ lv: TSim.lv, cur: TSim.cur, mode: TSim.mode })); }

  function tsimInitData() {
    if (TSim.built) return true;
    const d = cxData.guild;
    if (!d) return false;
    const order = []; const by = {};
    d.rows.forEach((x) => {
      if (x[0] !== 'slab') return;
      const r = x[1]; const name = r[0]; if (!name) return;
      if (!by[name]) { by[name] = []; order.push(name); }
      by[name].push({
        step: r[1] || by[name].length + 1, gal: r[2] || 0,
        mat: parseSlabMat(r[3]), matRaw: r[3] || '',
        stat: parseSlabStat(r[4]), statRaw: r[4] || ''
      });
    });
    order.forEach((n) => by[n].sort((a, b) => a.step - b.step));
    const saved = tsimLoadSaved();
    TSim.order = order; TSim.tabs = by; TSim.lv = {}; TSim.cur = {}; TSim.mode = saved.mode || 'balanced';
    TSim.whyHTML = ''; TSim.whySig = '';
    order.forEach((n) => {
      const max = by[n].length;
      TSim.lv[n] = clampInt(saved.lv[n], 0, max, 0);
      TSim.cur[n] = clampInt(saved.cur[n], 0, max, 0);
    });
    TSim.built = true;
    return true;
  }

  function tsimTotals(levelMap) {
    const stats = new Map(); const mats = new Map();
    let gal = 0, steps = 0;
    TSim.order.forEach((n) => {
      const lv = levelMap[n] || 0; const arr = TSim.tabs[n];
      for (let i = 0; i < lv && i < arr.length; i++) {
        const s = arr[i];
        steps++; gal += s.gal;
        if (s.mat && s.mat.qty) mats.set(s.mat.name, (mats.get(s.mat.name) || 0) + s.mat.qty);
        const key = s.stat.name + (s.stat.pct ? '%' : '');
        const cur = stats.get(key) || { name: s.stat.name, pct: s.stat.pct, val10: 0 };
        cur.val10 += s.stat.val10; stats.set(key, cur);
      }
    });
    return { stats, mats, gal, steps };
  }
  function tsimSortedStats(stats) { return [...stats.values()].sort((a, b) => b.val10 - a.val10 || a.name.localeCompare(b.name, 'ko')); }
  function tsimMatText(mats) { return [...mats.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).map(([n, q]) => `${n} ×${fmtNum(q)}`); }

  function tsimCardHTML(name, idx) {
    const steps = TSim.tabs[name]; const max = steps.length;
    const rows = steps.map((s, i) => `<tr data-tsim-row="${i + 1}"><td class="tsim-stp">${s.step}</td><td>${esc(s.statRaw || '—')}</td><td class="tsim-num">${s.gal ? fmtNum(s.gal) + ' G' : '0 G'}</td><td>${esc(s.matRaw || '—')}</td></tr>`).join('');
    return `<article class="tsim-card" data-tsim-idx="${idx}" data-tsim-tablet="${esc(name)}">
      <div class="tsim-chead">
        <span class="tsim-name">${esc(name)}</span>
        <span class="tsim-lvbadge">Lv.<b data-tsim-lv>0</b> <small>/ ${max}</small></span>
        <span class="tsim-curwrap">내 현재 <b data-tsim-curlv>0</b>단계 <button type="button" class="tsim-mark" data-tsim-markcur title="지금 단계를 내 현재 단계로 저장">현재로 지정</button></span>
      </div>
      <div class="tsim-ctl">
        <button type="button" class="tsim-pm" data-tsim-dec aria-label="${esc(name)} 1단계 내리기">−</button>
        <input type="range" class="tsim-range" min="0" max="${max}" step="1" value="0" data-tsim-range aria-label="${esc(name)} 석판 단계">
        <button type="button" class="tsim-pm" data-tsim-inc aria-label="${esc(name)} 1단계 올리기">+</button>
        <div class="tsim-quick">
          <button type="button" data-tsim-set="0">0</button>
          <button type="button" data-tsim-set="cur" title="내 현재 단계로 되돌리기">현재</button>
          <button type="button" data-tsim-set="max">MAX</button>
        </div>
      </div>
      <div class="tsim-currow"><span class="tsim-curstats" data-tsim-curstats>0단계 · 적용 능력치 없음</span><span class="tsim-curcost" data-tsim-curcost></span></div>
      <div class="tsim-next" data-tsim-next></div>
      <details class="tsim-steps"><summary>${esc(name)} 1~${max}단계 전체 표</summary>
        <div class="table-scroll"><table class="tsim-table"><thead><tr><th>단계</th><th>능력치</th><th>갈리드</th><th>재료</th></tr></thead><tbody>${rows}</tbody></table></div>
      </details>
    </article>`;
  }

  function tsimRenderBox() {
    const box = $('#guildSim');
    if (!box || !TSim.built) return;
    if (!box.dataset.built) {
      const totalSteps = TSim.order.reduce((a, n) => a + TSim.tabs[n].length, 0);
      box.innerHTML = `<div class="tsim-top">
          <div class="tsim-tophead"><h3 class="tsim-h">석판 축복 시뮬레이터</h3><span class="tsim-note">석판 ${TSim.order.length}종 · ${fmtNum(totalSteps)}단계 — 단계를 올리면 능력치·갈리드·재료가 바로 합산돼요</span></div>
          <div class="tsim-acts">
            <button type="button" class="btn small ghost" data-tsim-global="reset">전체 초기화</button>
            <button type="button" class="btn small" data-tsim-global="step1">+1씩</button>
            <button type="button" class="btn small primary" data-tsim-global="max">전체 MAX</button>
          </div>
          <div class="tsim-summary">
            <section class="tsim-sum tsim-sum-stats">
              <h4>누적 총 능력치 합계 <small id="tsimStepCount">0 / ${fmtNum(totalSteps)}단계</small></h4>
              <div id="tsimStatList" class="tsim-stats"></div>
            </section>
            <section class="tsim-sum tsim-sum-gal">
              <h4>누적 소모 갈리드</h4>
              <b class="tsim-galtotal" id="tsimGal">0 G</b>
              <small class="tsim-galsub" id="tsimGalSub"></small>
            </section>
            <section class="tsim-sum tsim-sum-mats">
              <h4>누적 필요 재료</h4>
              <div id="tsimMats" class="tsim-mats"></div>
            </section>
          </div>
          <section class="tsim-rec" id="tsimRec" aria-label="지금 올릴 추천 TOP 5">
            <div class="tsim-rec-head">
              <h4>지금 올릴 추천 TOP 5</h4>
              <label class="tsim-rec-modelabel">추천 기준 <select id="tsimRecMode">
                <option value="balanced">균형 (PvE)</option>
                <option value="attack">공격·명중</option>
                <option value="survival">생존·방어</option>
                <option value="pvp">PvP</option>
              </select></label>
            </div>
            <ol class="tsim-rec-list" id="tsimRecList"></ol>
          </section>
        </div>
        <section class="tsim-presetbar" id="tsimPresetBar" aria-label="원클릭 세팅 프리셋">
          <div class="tsim-preset-head">
            <span class="tsim-preset-title">원클릭 세팅 프리셋</span>
          </div>
          <div class="tsim-preset-btns" role="group" aria-label="석판 세팅 프리셋">
            <button type="button" data-tsim-preset="balanced">가성비 균형 (PvE)</button>
            <button type="button" data-tsim-preset="attack">공격·명중 우선</button>
            <button type="button" data-tsim-preset="survival">생존·방어 우선</button>
            <button type="button" data-tsim-preset="pvp">PvP 특화</button>
            <button type="button" data-tsim-preset="starter">저비용 1차 세팅</button>
          </div>
          <details class="tsim-crit"><summary>점수 · 효율 계산 기준 (석판 180행 실제 능력치 기준)</summary>
            <ul>
              <li><b>기본 점수</b> = 능력치 값 × 가중치 (＋1 또는 ＋1%당) — 공격력 10 · 무기공격력 8 · 추가대미지 8 · 방어관통 8 · 치명타 6 · 극대화 5 · 명중 5 · 상태이상적중 2 · 약화효과적중 2 · 일반몬스터 공격력 7 · 보스몬스터 공격력 9 · PvE 추가대미지 8 · PvE 치명타 6 · PvE 명중 5 · PvP 추가대미지 8 · PvP 치명타 6 · PvP 명중 5 · 방어력 8 · 일반 방어력 7 · PvP 방어력 8 · 최대체력 3 · 체력회복 10 · 회피 5 · 일반 회피 4 · 일반 명중 4 · PvE 회피 5 · PvP 회피 5 · 대미지감소 8 · 일반 대미지감소 7 · PvE 대미지감소 8 · PvP 대미지감소 8 · 치명저항 3 · 극대화저항 3 · 상태이상저항 3 · 약화효과저항 3 · PvE 치명저항 3 · 일반몬스터 방어력 6 · 보스몬스터 방어력 7 · 스킬 공격력 1 · 스킬 대미지감소 6 · 스킬 명중 4 · 스킬 방어력 6 · 스킬 회피 4</li>
              <li><b>모드 계수</b> — 균형(PvE): PvE ×1.15 · PvP ×0.15 / 공격·명중: 공격 계열 ×1.8 · 방어 계열 ×0.35 · PvP ×0.3 / 생존·방어: 방어 계열 ×1.8 · 공격 계열 ×0.35 · PvP ×0.2 / PvP: PvP ×2.2 · 명중 ×1.0 · PvE ×0.2 · 일반 공격·방어 ×0.5</li>
              <li><b>체감 비용</b> = 갈리드 + 재료 환산(원석 1개 500 G · 시온 1개 1,000 G · 사리온·디온 1개 3,000 G) — 재료 거래가 데이터가 없어 등급별 환산가로만 계산해요</li>
              <li><b>효율</b> = 능력치 점수 ÷ (체감 비용 ÷ 10,000) → <b>점/만G</b>. 프리셋과 TOP 5는 모두 지금 단계의 ‘다음 단계(＋1)’만 후보로 두고 효율이 높은 순서대로 고릅니다. 프리셋 4종은 효율 순 상위 60단계(180단계의 1/3)까지, 저비용 1차 세팅은 체감비용 4,000 G 이하 초반 구간(6종 1~5단계)만 채워요.</li>
            </ul>
          </details>
        </section>
        <div class="tsim-why" id="tsimPresetWhy"></div>
        <div class="tsim-cards" id="tsimCards">${TSim.order.map((n, i) => tsimCardHTML(n, i)).join('')}</div>`;
      box.dataset.built = '1';
    }
    tsimUpdateAll();
  }

  function tsimUpdateAll() {
    if (!TSim.built) return;
    const box = $('#guildSim'); if (!box || !box.dataset.built) return;
    const total = tsimTotals(TSim.lv);
    const statArr = tsimSortedStats(total.stats);
    const statList = $('#tsimStatList');
    if (statList) statList.innerHTML = statArr.length
      ? statArr.map((st) => `<span class="tsim-chip tsim-chip-stat${st.pct ? ' is-pct' : ''}"><b>${esc(st.name)}</b> +${fmtTenths(st.val10)}${st.pct ? '%' : ''}</span>`).join('')
      : '<span class="tsim-empty">0단계예요 — 석판 단계를 올리면 누적 능력치가 여기에 표시돼요.</span>';
    const totalStepsAll = TSim.order.reduce((a, n) => a + TSim.tabs[n].length, 0);
    const sc = $('#tsimStepCount'); if (sc) sc.textContent = `${fmtNum(total.steps)} / ${fmtNum(totalStepsAll)}단계`;
    const gal = $('#tsimGal'); if (gal) gal.textContent = fmtNum(total.gal) + ' G';
    const galSub = $('#tsimGalSub'); if (galSub) galSub.textContent = total.steps ? `${fmtNum(total.steps)}단계 누적` : '';
    const mats = $('#tsimMats');
    if (mats) mats.innerHTML = total.mats.size
      ? tsimMatText(total.mats).map((t) => { const i = t.lastIndexOf(' ×'); return `<span class="tsim-chip tsim-chip-mat">${esc(t.slice(0, i))} <b>${esc(t.slice(i + 1))}</b></span>`; }).join('')
      : '<span class="tsim-empty">아직 필요한 재료가 없어요.</span>';

    TSim.order.forEach((name, idx) => {
      const card = box.querySelector(`.tsim-card[data-tsim-idx="${idx}"]`);
      if (!card) return;
      const steps = TSim.tabs[name]; const max = steps.length; const lv = TSim.lv[name];
      const lvEl = card.querySelector('[data-tsim-lv]'); if (lvEl) lvEl.textContent = lv;
      const curEl = card.querySelector('[data-tsim-curlv]'); if (curEl) curEl.textContent = TSim.cur[name];
      const range = card.querySelector('[data-tsim-range]'); if (range) { range.value = lv; range.style.setProperty('--p', (max ? (lv / max) * 100 : 0).toFixed(1) + '%'); }
      const dec = card.querySelector('[data-tsim-dec]'); if (dec) dec.disabled = lv <= 0;
      const inc = card.querySelector('[data-tsim-inc]'); if (inc) inc.disabled = lv >= max;
      card.classList.toggle('is-max', lv >= max);
      card.classList.toggle('is-zero', lv <= 0);
      const sub = tsimTotals({ [name]: lv });
      const subStats = tsimSortedStats(sub.stats);
      const cs = card.querySelector('[data-tsim-curstats]');
      if (cs) cs.textContent = lv ? `${lv}단계 · ${subStats.map(slabStatText).join(' · ')}` : '0단계 · 적용 능력치 없음';
      const cc = card.querySelector('[data-tsim-curcost]');
      if (cc) cc.textContent = lv ? `${fmtNum(sub.gal)} G` + (sub.mats.size ? ' · ' + tsimMatText(sub.mats).join(' · ') : '') : '';
      const nx = lv < max ? steps[lv] : null;
      const nextEl = card.querySelector('[data-tsim-next]');
      if (nextEl) nextEl.innerHTML = nx
        ? `<span class="tsim-nlabel">다음 +1단계</span> <b>${nx.step}단계</b> → <span class="tsim-nstat">${esc(nx.statRaw || '—')}</span> <span class="tsim-nsep">·</span> <span class="tsim-ngal">${nx.gal ? fmtNum(nx.gal) + ' G' : '0 G'}</span>${nx.matRaw ? ` <span class="tsim-nsep">·</span> <span class="tsim-nmat">${esc(nx.matRaw)}</span>` : ''}`
        : `<span class="tsim-maxed">MAX · ${esc(name)} 석판 ${max}단계 완료</span>`;
      card.querySelectorAll('[data-tsim-row]').forEach((tr) => {
        const s = +tr.dataset.tsimRow;
        tr.classList.toggle('is-on', s <= lv);
        tr.classList.toggle('is-next', s === lv + 1);
      });
    });
    tsimRenderRec();
    const why = $('#tsimPresetWhy');
    if (why) {
      if (TSim.whyHTML && TSim.whySig === tsimLvSig()) why.innerHTML = TSim.whyHTML;
      else if (TSim.whyHTML) why.innerHTML = '<span class="tsim-why-stale">프리셋 적용 뒤 단계가 바뀌었어요 — 프리셋을 다시 누르면 표준 배분으로 되돌려요.</span>';
      else why.innerHTML = '<span class="tsim-why-hint">프리셋을 누르면 6종 석판 단계를 한 번에 맞추고, 왜 그렇게 골랐는지 여기에 적어요.</span>';
    }
    tsimSave();
  }

  function tsimRenderRec() {
    const sel = $('#tsimRecMode');
    if (sel && sel.value !== TSim.mode) sel.value = TSim.mode;
    const list = $('#tsimRecList'); if (!list) return;
    const cands = tsimBestNext(TSim.lv, TSim.mode);
    if (!cands.length) {
      list.innerHTML = '<li class="tsim-rec-empty">6종 석판이 모두 30단계 MAX예요 — 지금 올릴 다음 단계가 없어요.</li>';
      return;
    }
    list.innerHTML = cands.slice(0, 5).map((c, i) => {
      const st = c.st;
      return `<li class="tsim-rec-row${i === 0 ? ' is-top' : ''}" data-tsim-rec-tablet="${esc(c.name)}" data-tsim-rec-to="${c.to}">
        <span class="tsim-rank">${i + 1}위</span>
        <span class="tsim-rec-main">
          <b class="tsim-rec-name">${esc(c.name)} <span class="tsim-rec-trans">${c.from}→${c.to}</span></b>
          <span class="tsim-rec-stat">${esc(tsimGainText(st))}</span>
          <span class="tsim-rec-cost">${fmtNum(st.gal)} G${st.matRaw ? ' · ' + esc(st.matRaw) : ''}</span>
        </span>
        <span class="tsim-rec-eff" title="능력치 점수 ${tsimFmtScore(c.score)}점 ÷ 체감비용 ${fmtNum(Math.round(c.cost))} G">효율 ${c.eff.toFixed(1)}점/만G</span>
        <button type="button" class="tsim-rec-apply" data-tsim-rec-apply aria-label="${esc(c.name)} ${c.to}단계 적용">적용</button>
      </li>`;
    }).join('');
  }

  function tsimApplyPreset(preset) {
    if (!TSIM_MODES[preset]) return;
    const target = tsimPresetTargets(preset);
    TSim.order.forEach((n) => { TSim.lv[n] = target[n]; });
    TSim.mode = preset === 'starter' ? 'balanced' : preset;
    TSim.whyHTML = tsimWhyHTML(preset, TSim.lv);
    TSim.whySig = tsimLvSig();
    tsimUpdateAll();
    const total = tsimTotals(TSim.lv);
    toast(`✨ ${TSIM_MODES[preset].label} 적용 — ${fmtNum(total.gal)} G · 재료 ${fmtNum(tsimMatTotal(total.mats))}개 · ${total.steps}단계`);
  }

  // el-v14: 석판 축복 시뮬레이터는 시뮬레이터 탭(#simPaneTablet > #guildSim)으로 이동.
  // 도감 → 석판·길드 탭은 '시뮬레이터 탭으로 옮겼어요' 안내 + 바로가기 버튼 + 원데이터 표만 둔다.
  function renderGuildView() {
    const note = $('#guildSimNote'); const panel = $('#tab-codex');
    if (!panel) return;
    panel.classList.remove('is-guild-sim');
    if (note) note.hidden = cx.tab !== 'guild';
  }

  // 시뮬레이터 탭의 '석판 축복' 하위 탭이 불릴 때: growth.json(석판 180행) 지연 로드 → 렌더
  function ensureTabletSim(forceRender) {
    const box = $('#guildSim');
    if (!box) return Promise.resolve(false);
    if (cxData.guild && tsimInitData()) {
      if (forceRender || !box.dataset.built) tsimRenderBox();
      return Promise.resolve(true);
    }
    return ensureCodexFile('data/growth.json').then((json) => {
      CODEX_TABS.filter((x) => x.file === 'data/growth.json').forEach((x) => prepareCodexTab(x.id, json));
      if (tsimInitData()) { tsimRenderBox(); return true; }
      return false;
    }).catch(() => { toast('석판 데이터를 불러오지 못했어요'); return false; });
  }

  // 도감 → 석판·길드 안내의 [석판 시뮬레이터 열기] · 시뮬레이터 → 석판 축복 탭에서 호출
  function openTabletSim() {
    state.tab = 'sim';
    if (typeof switchTab === 'function') switchTab('sim');
    const btn = $('#simSubtabs [data-sim-pane="tablet"]');
    if (btn) btn.click();
  }

  function tsimReload() {
    TSim.built = false;
    const box = $('#guildSim');
    if (box) { delete box.dataset.built; box.innerHTML = ''; }
    if (state.tab === 'sim' && cxData.guild && !(document.getElementById('simPaneTablet') || {}).hidden) {
      if (tsimInitData()) tsimRenderBox();
    }
  }

  function tsimSet(name, lv) {
    const max = TSim.tabs[name].length;
    TSim.lv[name] = clampInt(lv, 0, max, 0);
    tsimUpdateAll();
  }

  function initTabletSim() {
    const box = $('#guildSim');
    if (!box) return;
    box.addEventListener('click', (e) => {
      if (!TSim.built) return;
      const pb = e.target.closest('[data-tsim-preset]');
      if (pb) {
        tsimApplyPreset(pb.dataset.tsimPreset);
        return;
      }
      const recRow = e.target.closest('.tsim-rec-row');
      if (recRow && e.target.closest('[data-tsim-rec-apply]')) {
        const rname = recRow.dataset.tsimRecTablet;
        if (!rname || !TSim.tabs[rname]) return;
        const from = TSim.lv[rname]; const to = Math.min(from + 1, TSim.tabs[rname].length);
        tsimSet(rname, to);
        return;
      }
      const gb = e.target.closest('[data-tsim-global]');
      if (gb) {
        const act = gb.dataset.tsimGlobal;
        if (act === 'reset') TSim.order.forEach((n) => { TSim.lv[n] = 0; });
        else if (act === 'step1') TSim.order.forEach((n) => { TSim.lv[n] = Math.min(TSim.lv[n] + 1, TSim.tabs[n].length); });
        else if (act === 'max') TSim.order.forEach((n) => { TSim.lv[n] = TSim.tabs[n].length; });
        tsimUpdateAll();
        return;
      }
      const card = e.target.closest('.tsim-card');
      if (!card) return;
      const idx = +card.dataset.tsimIdx; const name = TSim.order[idx];
      if (!name) return;
      const max = TSim.tabs[name].length;
      if (e.target.closest('[data-tsim-inc]')) { tsimSet(name, TSim.lv[name] + 1); return; }
      if (e.target.closest('[data-tsim-dec]')) { tsimSet(name, TSim.lv[name] - 1); return; }
      const setBtn = e.target.closest('[data-tsim-set]');
      if (setBtn) {
        const v = setBtn.dataset.tsimSet;
        tsimSet(name, v === 'max' ? max : v === 'cur' ? TSim.cur[name] : 0);
        return;
      }
      if (e.target.closest('[data-tsim-markcur]')) {
        TSim.cur[name] = TSim.lv[name];
        tsimUpdateAll();
        toast(`📌 ${name} 석판 내 현재 단계를 ${TSim.lv[name]}단계로 저장했어요`);
      }
    });
    box.addEventListener('input', (e) => {
      if (!TSim.built) return;
      const range = e.target.closest('[data-tsim-range]');
      if (!range) return;
      const card = range.closest('.tsim-card'); if (!card) return;
      const name = TSim.order[+card.dataset.tsimIdx]; if (!name) return;
      tsimSet(name, +range.value);
    });
    box.addEventListener('change', (e) => {
      if (!TSim.built) return;
      const ms = e.target.closest('#tsimRecMode');
      if (ms && TSIM_FOCUS.includes(ms.value) && ms.value !== TSim.mode) {
        TSim.mode = ms.value;
        tsimUpdateAll();
      }
    });
  }

  // ════════════════════ el-v15: 길드 연구 시뮬레이터 (시뮬레이터 → 길드 연구 · data/growth.json guild 29종 117단계) ════════════════════
  const GSim = { built: false, order: [], by: {}, cur: {}, target: {}, q: '', sort: 'default' };

  function gsimLoadSaved() {
    const s = store.json(K.guildSim, null);
    const out = { cur: {}, target: {} };
    if (s && typeof s === 'object') {
      if (s.cur && typeof s.cur === 'object') Object.keys(s.cur).forEach((k) => { out.cur[k] = s.cur[k]; });
      if (s.target && typeof s.target === 'object') Object.keys(s.target).forEach((k) => { out.target[k] = s.target[k]; });
    }
    return out;
  }
  function gsimSave() { store.set(K.guildSim, JSON.stringify({ cur: GSim.cur, target: GSim.target })); }
  function gsimInitData() {
    if (GSim.built) return true;
    const d = cxData.guild; if (!d) return false;
    const order = [], by = {};
    d.rows.forEach((x) => {
      if (x[0] !== 'research') return;
      const r = x[1]; const name = r[0]; if (!name) return;
      if (!by[name]) { by[name] = []; order.push(name); }
      by[name].push({ step: r[1] || by[name].length + 1, value: r[2], donation: r[3] || 0, hours: r[4] || 0 });
    });
    order.forEach((n) => by[n].sort((a, b) => a.step - b.step));
    const saved = gsimLoadSaved();
    GSim.order = order; GSim.by = by; GSim.cur = {}; GSim.target = {}; GSim.q = ''; GSim.sort = 'default';
    order.forEach((n) => {
      const max = by[n].length;
      const c = clampInt(saved.cur[n], 0, max, 0);
      GSim.cur[n] = c;
      GSim.target[n] = clampInt(saved.target[n], c, max, c);
    });
    GSim.built = true;
    return true;
  }
  function gsimValText(v) {
    if (v == null) return '—';
    return Number.isInteger(+v) ? fmtNum(v) : String(v);
  }
  function gsimTotals() {
    let donation = 0, hours = 0, steps = 0, done = 0;
    const effects = [];
    GSim.order.forEach((n) => {
      const arr = GSim.by[n]; const cur = GSim.cur[n], tgt = GSim.target[n];
      for (let i = cur; i < tgt && i < arr.length; i++) { donation += arr[i].donation; hours += arr[i].hours; steps++; }
      if (arr.length > 0 && tgt >= arr.length) done++;
      if (tgt > 0) effects.push({ name: n, value: arr[tgt - 1].value, step: tgt, max: arr.length });
    });
    return { donation, hours, steps, done, total: GSim.order.length, effects };
  }
  function gsimCardHTML(n) {
    const arr = GSim.by[n]; const max = arr.length; const cur = GSim.cur[n], tgt = GSim.target[n];
    let copts = '', topts = '';
    for (let i = 0; i <= max; i++) {
      copts += `<option value="${i}"${i === cur ? ' selected' : ''}>${i}단계</option>`;
      topts += `<option value="${i}"${i === tgt ? ' selected' : ''}>${i}단계</option>`;
    }
    return `<article class="gsim-row${tgt <= 0 ? ' is-zero' : ''}${tgt >= max ? ' is-max' : ''}" data-gsim-research="${esc(n)}">
      <div class="gsim-rhead">
        <b class="gsim-name">${esc(n)}</b>
        <span class="gsim-rtot" data-gsim-rtot></span>
      </div>
      <div class="gsim-rctl">
        <label class="gsim-selwrap">현재 <select class="gsim-sel" data-gsim-cur aria-label="${esc(n)} 현재 단계">${copts}</select></label>
        <span class="gsim-arrow" aria-hidden="true">→</span>
        <label class="gsim-selwrap">목표 <select class="gsim-sel" data-gsim-tgt-sel aria-label="${esc(n)} 목표 단계">${topts}</select></label>
        <span class="gsim-reff" data-gsim-reff></span>
      </div>
    </article>`;
  }
  function gsimApplyList() {
    const list = $('#gsimList'); if (!list) return;
    const q = GSim.q.trim().toLowerCase();
    const order = [...GSim.order];
    if (GSim.sort === 'name') order.sort((a, b) => a.localeCompare(b, 'ko'));
    else if (GSim.sort === 'steps') order.sort((a, b) => GSim.by[b].length - GSim.by[a].length || a.localeCompare(b, 'ko'));
    const names = order.filter((n) => !q || n.toLowerCase().indexOf(q) >= 0);
    list.innerHTML = names.length ? names.map(gsimCardHTML).join('') : '<div class="quest-empty">검색 결과가 없어요.</div>';
  }
  function gsimRenderBox() {
    const box = $('#guildResearchSim'); if (!box || !GSim.built) return;
    if (!box.dataset.built) {
      const totalSteps = GSim.order.reduce((a, n) => a + GSim.by[n].length, 0);
      box.innerHTML = `<div class="gsim-top">
          <div class="gsim-tophead"><h3 class="gsim-h">길드 연구 시뮬레이터</h3><span class="gsim-note">길드 연구 ${GSim.order.length}종 · ${fmtNum(totalSteps)}단계 — 현재 → 목표 단계를 고르면 기부금·시간·효과가 바로 합산돼요</span></div>
          <div class="gsim-acts">
            <button type="button" class="btn small ghost" data-gsim-global="reset">전체 초기화</button>
            <button type="button" class="btn small" data-gsim-preset="one">전체 1단계</button>
            <button type="button" class="btn small primary" data-gsim-preset="max">전체 최대</button>
          </div>
          <div class="gsim-summary">
            <section class="gsim-sum gsim-sum-don"><h4>총 기부액</h4><b class="gsim-big" id="gsimDonation">0 G</b><small class="gsim-sub" id="gsimSteps">0 / ${fmtNum(totalSteps)}단계</small></section>
            <section class="gsim-sum gsim-sum-time"><h4>총 소요 시간</h4><b class="gsim-big" id="gsimHours">0시간</b><small class="gsim-sub" id="gsimTimeSub"></small></section>
            <section class="gsim-sum gsim-sum-done"><h4>연구 완료</h4><b class="gsim-big" id="gsimDone">0 / ${GSim.order.length}</b><small class="gsim-sub">목표 단계가 MAX인 연구</small></section>
          </div>
          <section class="gsim-effects-wrap"><h4>누적 상승 효과 <small id="gsimEffCount">0종</small></h4><div id="gsimEffects" class="gsim-effects"></div></section>
        </div>
        <div class="gsim-tools">
          <label class="gsim-searchwrap"><span class="sr-only">연구 이름 검색</span><input id="gsimSearch" type="search" placeholder="연구 이름 검색" autocomplete="off"></label>
          <label class="gsim-sortwrap">정렬 <select id="gsimSort" class="gsim-sel"><option value="default">기본 순서</option><option value="name">이름순</option><option value="steps">최대 단계순</option></select></label>
        </div>
        <div class="gsim-list" id="gsimList"></div>`;
      box.dataset.built = '1';
    }
    const si = $('#gsimSearch'); if (si && si.value !== GSim.q) si.value = GSim.q;
    const so = $('#gsimSort'); if (so && so.value !== GSim.sort) so.value = GSim.sort;
    gsimApplyList();
    gsimUpdateAll();
  }
  function gsimUpdateAll() {
    if (!GSim.built) return;
    const box = $('#guildResearchSim'); if (!box || !box.dataset.built) return;
    const t = gsimTotals();
    const don = $('#gsimDonation'); if (don) don.textContent = fmtNum(t.donation) + ' G';
    const totalSteps = GSim.order.reduce((a, n) => a + GSim.by[n].length, 0);
    const st = $('#gsimSteps'); if (st) st.textContent = `${fmtNum(t.steps)} / ${fmtNum(totalSteps)}단계`;
    const hr = $('#gsimHours'); if (hr) hr.textContent = fmtNum(t.hours) + '시간';
    const hs = $('#gsimTimeSub');
    if (hs) { const d = Math.floor(t.hours / 24), r = t.hours % 24; hs.textContent = d ? `${fmtNum(d)}일${r ? ' ' + fmtNum(r) + '시간' : ''}` : ''; }
    const dn = $('#gsimDone'); if (dn) dn.textContent = `${fmtNum(t.done)} / ${fmtNum(t.total)}`;
    const ec = $('#gsimEffCount'); if (ec) ec.textContent = `${fmtNum(t.effects.length)}종`;
    const ef = $('#gsimEffects');
    if (ef) ef.innerHTML = t.effects.length
      ? t.effects.map((e) => `<span class="gsim-eff${e.step >= e.max ? ' is-max' : ''}" data-gsim-effect="${esc(e.name)}"><b>${esc(e.name)}</b> +${esc(gsimValText(e.value))}</span>`).join('')
      : '<span class="tsim-empty">아직 목표 단계를 올린 연구가 없어요 — 연구의 목표 단계를 고르면 누적 상승 효과가 여기에 표시돼요.</span>';
    $$('#gsimList .gsim-row').forEach((row) => {
      const n = row.dataset.gsimResearch; const arr = GSim.by[n]; if (!arr) return;
      const max = arr.length; const cur = GSim.cur[n], tgt = GSim.target[n];
      const cs = row.querySelector('[data-gsim-cur]'); if (cs && +cs.value !== cur) cs.value = String(cur);
      const ts = row.querySelector('[data-gsim-tgt-sel]'); if (ts && +ts.value !== tgt) ts.value = String(tgt);
      let don2 = 0, hrs2 = 0;
      for (let i = cur; i < tgt && i < arr.length; i++) { don2 += arr[i].donation; hrs2 += arr[i].hours; }
      const rt = row.querySelector('[data-gsim-rtot]');
      if (rt) rt.textContent = tgt > cur ? `${fmtNum(don2)} G · ${fmtNum(hrs2)}시간` : '변경 없음';
      const re = row.querySelector('[data-gsim-reff]');
      if (re) re.innerHTML = tgt > 0 ? `단계 효과 <b>+${esc(gsimValText(arr[tgt - 1].value))}</b> <small>· ${cur + 1}~${tgt}단계${tgt >= max ? ' · MAX' : ''}</small>` : '목표 단계를 고르면 효과가 표시돼요';
      row.classList.toggle('is-zero', tgt <= 0);
      row.classList.toggle('is-max', tgt >= max);
    });
    gsimSave();
  }
  function gsimSet(name, kind, val) {
    const arr = GSim.by[name]; if (!arr) return;
    const max = arr.length;
    const v = clampInt(val, 0, max, 0);
    if (kind === 'cur') { GSim.cur[name] = v; if (GSim.target[name] < v) GSim.target[name] = v; }
    else { GSim.target[name] = v; if (GSim.cur[name] > v) GSim.cur[name] = v; }
    gsimUpdateAll();
  }
  function gsimPreset(kind) {
    GSim.order.forEach((n) => {
      const max = GSim.by[n].length;
      GSim.cur[n] = 0;
      GSim.target[n] = kind === 'max' ? max : Math.min(1, max);
    });
    gsimUpdateAll();
    const t = gsimTotals();
    toast(kind === 'max' ? `🏰 길드 연구 전체 최대 — ${fmtNum(t.donation)} G · ${fmtNum(t.hours)}시간` : `🏰 길드 연구 전체 1단계 — ${fmtNum(t.donation)} G · ${fmtNum(t.hours)}시간`);
  }
  function gsimReset() {
    GSim.order.forEach((n) => { GSim.cur[n] = 0; GSim.target[n] = 0; });
    gsimUpdateAll();
  }
  function initGuildResearch() {
    const box = $('#guildResearchSim'); if (!box) return;
    box.addEventListener('click', (e) => {
      if (!GSim.built) return;
      const gb = e.target.closest('[data-gsim-global]');
      if (gb) { gsimReset(); return; }
      const pb = e.target.closest('[data-gsim-preset]');
      if (pb) { gsimPreset(pb.dataset.gsimPreset === 'max' ? 'max' : 'one'); return; }
    });
    box.addEventListener('change', (e) => {
      if (!GSim.built) return;
      const row = e.target.closest('.gsim-row');
      if (row) {
        const n = row.dataset.gsimResearch;
        if (e.target.matches('[data-gsim-cur]')) { gsimSet(n, 'cur', +e.target.value); return; }
        if (e.target.matches('[data-gsim-tgt-sel]')) { gsimSet(n, 'target', +e.target.value); return; }
      }
      if (e.target.id === 'gsimSort') { GSim.sort = e.target.value || 'default'; gsimApplyList(); gsimUpdateAll(); return; }
    });
    box.addEventListener('input', (e) => {
      if (!GSim.built) return;
      if (e.target.id === 'gsimSearch') { GSim.q = e.target.value || ''; gsimApplyList(); gsimUpdateAll(); return; }
    });
  }
  function ensureGuildSim(forceRender) {
    const box = $('#guildResearchSim');
    if (!box) return Promise.resolve(false);
    if (cxData.guild && gsimInitData()) {
      if (forceRender || !box.dataset.built) gsimRenderBox();
      return Promise.resolve(true);
    }
    return ensureCodexFile('data/growth.json').then((json) => {
      CODEX_TABS.filter((x) => x.file === 'data/growth.json').forEach((x) => prepareCodexTab(x.id, json));
      if (gsimInitData()) { gsimRenderBox(); return true; }
      return false;
    }).catch(() => { toast('길드 연구 데이터를 불러오지 못했어요'); return false; });
  }
  function openResearchSim() {
    state.tab = 'sim';
    switchTab('sim');
    const btn = $('#simSubtabs [data-sim-pane="research"]');
    if (btn) btn.click();
  }

  function renderCodexSubtabs() {
    $$('#codexSubtabs .codex-subtab').forEach((b) => { const on = b.dataset.codex === cx.tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }

  function currentCodexTab() { return CODEX_TABS.find((x) => x.id === cx.tab) || CODEX_TABS[0]; }

  function showCodexLoading(t) {
    const list = $('#codexList');
    if (list) list.innerHTML = `<div class="quest-empty">${esc(t.label)} 데이터를 불러오는 중…</div>`;
    const cnt = $('#codexCount'); if (cnt) cnt.textContent = '불러오는 중…';
    const pg = $('#codexPager'); if (pg) pg.innerHTML = '';
    const ex = $('#codexExtra'); if (ex) ex.innerHTML = '';
    const gb = $('#guildSimNote'); if (gb) gb.hidden = true;
    const cp = $('#collPanel'); if (cp) cp.hidden = true;
    const lb = $('#lifeViewBar'); if (lb) lb.hidden = true;
    const rb = $('#ratesViewBar'); if (rb) rb.hidden = true;
    const rvb = $('#recipeViewBar'); if (rvb) rvb.hidden = true;
    const rib = $('#recipeIngBar'); if (rib) { rib.hidden = true; rib.innerHTML = ''; }
    const rs = $('#codexRates'); if (rs) { rs.hidden = true; rs.innerHTML = ''; }
    const panel = $('#tab-codex'); if (panel) { panel.classList.remove('is-guild-sim'); panel.classList.remove('is-rates'); }
  }

  function codexShown() {
    const t = currentCodexTab();
    cx.tab = t.id;
    renderCodexSubtabs();
    renderBackBars();
    const search = $('#codexSearch'); if (search && document.activeElement !== search) search.value = cx.q;
    updateCodexProgress(t.id);
    if (!cxData[t.id]) {
      showCodexLoading(t);
      (t.id === 'collection' ? ensureCollectionData() : ensureCodexFile(t.file)).then((json) => {
        if (t.id === 'collection') prepareCollectionTab(json);
        else CODEX_TABS.filter((x) => x.file === t.file).forEach((x) => prepareCodexTab(x.id, json));
        if (state.tab === 'codex' && cx.tab === t.id) { codexToolbarInit(); renderCodexMain(t.id); codexAfterRender(t.id); }
      }).catch(() => {
        if (state.tab === 'codex' && cx.tab === t.id) {
          const list = $('#codexList');
          if (list) list.innerHTML = '<div class="quest-empty">도감 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
          const cnt = $('#codexCount'); if (cnt) cnt.textContent = '';
        }
      });
      return;
    }
    codexToolbarInit();
    renderCodexMain(t.id);
    codexAfterRender(t.id);
  }

  // el-v11: 몬스터 목록의 드롭 아이템 칩을 위해 아이템 도감을 한 번만 더 불러옴
  function codexAfterRender(tab) {
    if (tab === 'monsters' && !linkData.dropItemsByMonster) {
      linkEnsureItems().then(() => {
        if (state.tab === 'codex' && cx.tab === 'monsters') renderCodexActive();
      }).catch(() => {});
    }
  }

  function openCodex(tab, q) {
    const t = CODEX_TABS.find((x) => x.id === tab) || CODEX_TABS[0];
    cx.tab = t.id; cx.q = q != null ? String(q) : ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
    if (t.id === 'collection') { cx.colCat = ''; cx.colStatus = 'all'; cx.colView = 'list'; cx.colStat = ''; }
    if (t.id === 'life') cx.lifeView = 'furniture';
    if (t.id === 'rates') { cx.ratesSheet = 'prob'; cx.ratesSec = -1; }
    if (t.id === 'recipes') { cx.recView = 'crafts'; cx.recIng = ''; }
    closeCodexModal();
    renderCodexSubtabs();
    codexShown();
    if (state.tab === 'codex') setUrlHash('#codex=' + encodeURIComponent(cx.tab));
  }

  // ════════════════════ el-v15: 제작법 계산기 (N회 확정 재료 · 확률 기반 기대값) ════════════════════
  // rateSuccess + rateGreat + rateFail = 100 (402건 전부) · p = 성공률 + 대성공률
  function rcGetRow() {
    const box = document.querySelector('#rcCalc'); if (!box) return null;
    const d = cxData.recipes; if (!d) return null;
    return d.views.crafts.rows[+box.dataset.rcIdx] || null;
  }
  function rcFmt1(x) {
    const v = Math.round(x * 10) / 10;
    return Number.isInteger(v) ? fmtNum(v) : v.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function rcFmtPct(x) { return Number(x.toFixed(4)) + '%'; }
  function rcCalcData(r, n) {
    const ings = r[13] || [];
    const gal = (r[5] == null) ? null : +r[5];
    const sr = r[6] != null ? +r[6] : 0, gr = r[7] != null ? +r[7] : 0, fr = r[8] != null ? +r[8] : 0;
    const prob = sr + gr; // 성공 + 대성공 = 성공(비실패) 확률
    const p = prob / 100;
    const canFail = prob < 100 && fr > 0;
    const tries = p > 0 ? n / p : 0;
    const out = { ings, gal, sr, gr, fr, prob, p, canFail, tries };
    out.fixed = ings.map((g) => ({ name: g.name, qty: g.qty * n, img: g.img }));
    out.fixedGal = gal != null ? gal * n : null;
    out.expMats = canFail ? ings.map((g) => ({ name: g.name, qty: g.qty * tries, img: g.img })) : [];
    out.expGal = canFail && gal != null ? gal * tries : null;
    out.expGreat = gr > 0 ? tries * gr / 100 : 0;
    return out;
  }
  function rcRenderCalc(forceN) {
    const box = $('#rcCalc'); const r = rcGetRow(); if (!box || !r) return;
    const inp = $('#rcCalcN');
    const n = forceN != null ? clampInt(forceN, 1, 999, 1) : clampInt(inp ? inp.value : 1, 1, 999, 1);
    if (inp && String(inp.value) !== String(n)) inp.value = n;
    box.dataset.rcN = String(n);
    box.querySelectorAll('.rc-calc-qbtn').forEach((b) => b.classList.toggle('is-active', +b.dataset.rcN === n));
    const c = rcCalcData(r, n);
    const out = $('#rcCalcOut'); if (!out) return;
    const matRows = c.fixed.map((g) => `<li class="rc-mat" data-rc-mat="${esc(g.name)}">${itemIconHTML(g.img, g.name, 20)}<span class="rc-mat-nm">${esc(g.name)}</span><b class="rc-mat-q">×${fmtNum(g.qty)}</b></li>`).join('');
    const galTxt = c.fixedGal != null ? `${fmtNum(c.fixedGal)} G` : '갈리드 미기재';
    const triesTxt = c.prob > 0 ? (c.canFail ? rcFmt1(c.tries) : fmtNum(n)) + '회' : '—';
    const expRows = [];
    if (c.canFail) {
      expRows.push(`<dt>예상 총 재료</dt><dd id="rcExpMats">${c.expMats.map((g) => `<span class="rc-expmat" data-rc-expmat="${esc(g.name)}">${esc(g.name)} ×${rcFmt1(g.qty)}</span>`).join(' · ')}</dd>`);
      expRows.push(`<dt>예상 총 갈리드</dt><dd id="rcExpGal">${c.expGal != null ? fmtNum(Math.round(c.expGal * 10) / 10) + ' G' : '갈리드 미기재'}</dd>`);
    }
    if (c.canFail || c.gr > 0) expRows.push(`<dt>대성공 기대 횟수</dt><dd id="rcGreat">${c.gr > 0 ? rcFmt1(c.expGreat) + '회' : '0회'}</dd>`);
    out.innerHTML = `<div class="rc-calc-block">
        <h5 class="rc-calc-h">확정 필요 재료 <small>${fmtNum(n)}회 시도 기준</small></h5>
        <ul class="rc-matlist" id="rcFixedMats">${matRows}<li class="rc-mat rc-mat-gal"><span class="rc-mat-nm">총 갈리드</span><b class="rc-mat-q" id="rcFixedGal">${esc(galTxt)}</b></li></ul>
      </div>
      <div class="rc-calc-block">
        <h5 class="rc-calc-h">확률 기반 기대값 <small>성공률 + 대성공률 기준</small></h5>
        <dl class="rc-expl">
          <dt>성공률 + 대성공률</dt><dd id="rcProb">${rcFmtPct(c.prob)}</dd>
          <dt>평균 시도 횟수</dt><dd id="rcTries">${triesTxt}</dd>
          ${expRows.join('')}
        </dl>
        ${c.gr > 0 && r[9] ? `<p class="rc-calc-hint">대성공하면 <b>${esc(r[9])}</b>이(가) 나와요 — 대성공 기대 횟수는 평균 시도 횟수 × 대성공률로 계산했어요.</p>` : ''}
        ${c.fr > 0 ? `<p class="rc-calc-hint">실패 확률 ${esc(String(c.fr))}% — 평균 시도 횟수 ${esc(rcFmt1(c.tries))}회 기준으로 예상 재료·갈리드를 계산했어요.</p>` : ''}
      </div>`;
  }

  function codexModalContent(tab, i, d) {
    const r = d.rows[i];
    if (!r) return null;
    if (tab === 'items') {
      const badges = [gradeTag(r[1]), r[2] ? `<span class="cx-tag">${esc(r[2])}</span>` : '', r[3] ? `<span class="cx-tag">${esc(r[3])}</span>` : '', r[4] ? `<span class="cx-tag">${esc(r[4])}</span>` : ''].join('');
      const meta = [['상점 판매가', r[6] != null ? fmtNum(r[6]) + ' 갈리드' : '—']];
      if (r[4]) meta.push(['장착 부위', r[4]]);
      if (r[5]) meta.push(['사용 어빌리티', r[5]]);
      meta.push(['제작 가능', r[9] ? '가능 — 제작법 탭에서 검색' : '—']);
      meta.push(['수집품도감 재료', r[10] ? '사용' : '—']);
      const src = r[11] && r[11].length ? `<ul class="cx-src-list">${r[11].map((s) => `<li><span class="cx-src-kind">${esc(s[0] || '기타')}</span><span>${esc(s[1])}</span></li>`).join('')}</ul>` : `<p class="muted">${esc(r[8] || '등록된 입수처가 없어요.')}</p>`;
      const enh = r[12] && r[12].length ? `<table class="cx-enh-table"><thead><tr><th>단계</th><th>추가 능력치</th><th>비용</th></tr></thead><tbody>${r[12].map((e) => `<tr><td>+${e[0]}</td><td>${esc(e[1] || '—')}</td><td>${e[2] != null ? fmtNum(e[2]) + ' G' : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">강화 정보가 없는 아이템이에요.</p>';
      return {
        title: r[0],
        body: `<div class="cx-dhero">
            ${itemIconHTML(r[13], r[0], 48)}
            <div class="cx-dhero-main">
              <div class="cx-badges">${badges}</div>
              ${r[7] ? `<div class="cx-stat-main">기본 능력치 · ${esc(r[7])}</div>` : '<div class="cx-stat-main muted">기본 능력치 없음</div>'}
            </div>
          </div>
          <h4>기본 정보</h4><dl class="cx-dl">${meta.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
          <h4>입수처 (${r[11] ? r[11].length : 0})</h4>${src}
          <div id="cxLinks" class="cx-links"><p class="muted">연결된 도감 항목을 찾는 중…</p></div>
          <h4>강화 ${r[12] && r[12].length ? `(+1 ~ +${r[12][r[12].length - 1][0]})` : ''}</h4>${enh}`
      };
    }
    if (tab === 'monsters') {
      const dl = [
        ['번호', r[0]], ['종류', r[2] || '몬스터'], ['선공', r[3] ? '선공' : null],
        ['레벨', r[4]], ['체력', r[5] != null ? fmtNum(r[5]) : null], ['공격력', r[6]], ['방어력', r[7]],
        ['명중', r[8]], ['회피', r[9]], ['공격 방식', r[10]], ['공격 간격', r[11]], ['다시 나타남', r[12]],
        ['경험치', r[13] != null ? fmtNum(r[13]) : null], ['갈리드', r[14] != null ? fmtNum(r[14]) : null],
        ['무기 피해', r[17]], ['방어 관통', r[18]], ['치명 저항', r[19]], ['치명피해 저항', r[20]],
        ['극대화 저항', r[21]], ['추가타 저항', r[22]], ['상태이상 저항', r[23]]
      ].filter((x) => x[1] != null && x[1] !== '');
      return {
        title: r[1],
        body: `<div class="cx-badges"><span class="cx-tag ${r[2] === '필드 보스' || r[2] === '던전 보스' ? 't-boss' : ''}">${esc(r[2] || '몬스터')}</span></div>
          <h4>능력치</h4><dl class="cx-dl">${dl.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
          ${r[15] ? `<h4>출현 위치</h4><p>${esc(r[15])}</p>` : ''}
          ${r[16] ? `<h4>드롭·기타</h4><p>${esc(r[16])}</p>` : ''}
          <div id="cxLinks" class="cx-links"><p class="muted">연결된 도감 항목을 찾는 중…</p></div>`
      };
    }
    if (tab === 'recipes') {
      const ings = r[13] || [];
      const badges = [r[2] ? `<span class="cx-tag">${esc(r[2])}</span>` : '', gradeTag(r[1]), r[15] ? '<span class="cx-tag cx-legacy" title="이전 제작법 목록에만 있던 항목">구 자료</span>' : ''].join('');
      const meta = [['제작 분류', r[2]], ['필요 어빌리티', r[3] || '누구나']];
      if (r[4]) meta.push(['얻는 경험치', r[4]]);
      meta.push(['갈리드', r[5] != null ? fmtNum(r[5]) + ' 갈리드' : '—']);
      if (r[10]) meta.push(['비고', r[10]]);
      if (r[14]) meta.push(['다른 이름', r[14]]);
      const rateBox = (cls, label, v) => v != null
        ? `<span class="cx-ratebox r-${cls}"><small>${label}</small><b>${v}%</b></span>`
        : `<span class="cx-ratebox is-none" title="이 제작에는 해당 확률이 없어요"><small>${label}</small><b>—</b></span>`;
      const rateBoxes = [rateBox('ok', '성공', r[6]), rateBox('great', '대성공', r[7]), rateBox('fail', '실패', r[8])];
      const ingHtml = ings.length ? `<ul class="cx-ing-list">${ings.map((g) => `<li class="cx-ing-row"><button type="button" class="cx-ing-btn" data-cx-ing="${esc(g.name)}" title="재료 모음에서 ${esc(g.name)} 보기">${itemIconHTML(g.img, g.name, 32)}<span class="cx-ing-nm">${esc(g.name)}</span><b class="cx-ing-q">×${fmtNum(g.qty)}</b><span class="cx-ing-go">재료 모음 →</span></button><button type="button" class="cx-ing-itemlink" data-cx-item="${esc(g.name)}" title="${esc(g.name)} — 아이템 도감에서 보기">아이템 →</button></li>`).join('')}</ul>` : '<p class="muted">등록된 재료가 없어요.</p>';
      return {
        title: r[0],
        body: `<div class="cx-dhero">
            ${itemIconHTML(r[12], r[0], 48)}
            <div class="cx-dhero-main">
              <div class="cx-badges">${badges}</div>
              <div class="cx-stat-main">${esc([r[3], r[4], r[5] != null ? fmtNum(r[5]) + ' 갈리드' : ''].filter(Boolean).join(' · ') || '제작 정보')}</div>
              <div id="cxRecipeItemLink" class="cx-recipe-link"></div>
            </div>
          </div>
          <h4>제작 정보</h4><dl class="cx-dl">${meta.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
          <h4>성공 · 대성공 · 실패</h4>
          <div class="cx-rateboxes">${rateBoxes.join('')}</div>
          ${r[7] != null && r[9] ? `<p class="cx-great-out">대성공하면 <b>${esc(r[9])}</b>이(가) 나와요.</p>` : ''}
          <h4>재료 (${ings.length}종${r[5] != null ? ' + 갈리드' : ''})</h4>${ingHtml}
          <h4>제작 계산기</h4>
          <div class="rc-calc" id="rcCalc" data-rc-idx="${i}" data-rc-n="1">
            <div class="rc-calc-top">
              <label class="rc-calc-nlabel" for="rcCalcN">목표 수량 N</label>
              <input type="number" id="rcCalcN" class="rc-calc-input" min="1" max="999" step="1" inputmode="numeric" value="1" aria-label="목표 수량">
              <div class="rc-calc-quick" role="group" aria-label="목표 수량 빠른 선택">
                <button type="button" class="rc-calc-qbtn is-active" data-rc-n="1">1</button>
                <button type="button" class="rc-calc-qbtn" data-rc-n="5">5</button>
                <button type="button" class="rc-calc-qbtn" data-rc-n="10">10</button>
                <button type="button" class="rc-calc-qbtn" data-rc-n="50">50</button>
              </div>
            </div>
            <div id="rcCalcOut" class="rc-calc-out"></div>
            <p class="rc-calc-note">제작 확률은 측정 캐릭터 레벨 기준 수치이며, 레벨에 따라 달라질 수 있습니다.</p>
          </div>`
      };
    }
    if (tab === 'growth') {
      const g = r[0], x = r[1];
      if (g === 'skill') {
        const dl = [['직업', x[0]], ['무기', x[1]], ['구분', x[2]], ['등급', x[4]], ['재사용·MP', x[5]]].filter((q) => q[1] != null && q[1] !== '');
        return { title: x[3], body: `<div class="cx-badges"><span class="cx-tag">스킬</span>${gradeTag(x[4])}</div><h4>스킬 정보</h4><dl class="cx-dl">${dl.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><h4>효과</h4><p>${esc(x[6] || '—')}</p>` };
      }
      if (g === 'pet') return { title: x[0], body: `<div class="cx-badges"><span class="cx-tag">펫</span>${gradeTag(x[1])}</div><h4>능력치</h4><p>${esc(x[2] || '—')}</p>` };
      return { title: x[0], body: `<div class="cx-badges"><span class="cx-tag">탈것</span>${gradeTag(x[1])}</div><h4>능력치</h4><dl class="cx-dl"><dt>이동속도</dt><dd>${esc(x[2] != null ? x[2] : '—')}</dd></dl><p>${esc(x[3] || '—')}</p>` };
    }
    if (tab === 'hunting') {
      const mons = String(r[8] || '').split(' / ').filter((s) => s.trim());
      const dl = [['순위', r[0] != null ? '#' + r[0] : null], ['지역', r[2]], ['마릿수', r[3] != null ? fmtNum(r[3]) : null], ['빽빽함', r[4]], ['레벨', r[5]], ['권장 전투력', r[6] != null ? fmtNum(r[6]) : null], ['넓이', r[7] != null ? fmtNum(r[7]) : null], ['이동', r[9]]].filter((x) => x[1] != null && x[1] !== '');
      return {
        title: r[1],
        body: `<h4>사냥터 정보</h4><dl class="cx-dl">${dl.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
          <h4>몬스터 구성 (${mons.length})</h4><ul class="cx-mon-list">${mons.map((m) => `<li>${esc(m)}</li>`).join('') || '<li class="muted">없음</li>'}</ul>`
      };
    }
    return null;
  }

  let cxModalFocus = null;
  let cxModalTab = null;
  let cxModalIdx = -1;
  let cxModalToken = 0;
  function openCodexModal(tab, i) {
    const d = activeCodexRows(tab);
    if (!d) return;
    const c = codexModalContent(tab, i, d);
    const modal = $('#codexModal');
    if (!c || !modal) return;
    cxModalFocus = document.activeElement;
    cxModalTab = tab; cxModalIdx = i;
    cxModalToken++;
    $('#codexModalTitle').textContent = c.title;
    $('#codexModalBody').innerHTML = c.body;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const cb = modal.querySelector('.codex-modal-close');
    if (cb) cb.focus();
    renderBackBars();
    if (tab === 'items') hydrateItemLinks(d.rows[i], cxModalToken);
    else if (tab === 'monsters') hydrateMonsterLinks(d.rows[i], cxModalToken);
    else if (tab === 'recipes') { hydrateRecipeLinks(d.rows[i], cxModalToken); rcRenderCalc(1); }
  }
  function closeCodexModal() {
    const modal = $('#codexModal');
    if (!modal || modal.hidden) return;
    cxModalToken++;
    modal.hidden = true;
    const body = $('#codexModalBody'); if (body) body.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (cxModalFocus && cxModalFocus.focus) cxModalFocus.focus();
    cxModalFocus = null;
    renderBackBars();
  }

  function applyRecipeIngFilter(ingName) {
    if (!ingName) return;
    cx.tab = 'recipes';
    cx.recView = 'crafts';
    cx.recIng = ingName;
    cx.q = ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
    const search = $('#codexSearch'); if (search) search.value = '';
    renderCodexSubtabs();
    if (cxData.recipes) { codexToolbarInit(); renderCodexMain('recipes'); }
    else codexShown();
  }
  function openMaterialByName(name) {
    cx.tab = 'recipes';
    cx.recView = 'materials';
    cx.recIng = '';
    cx.q = name || ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
    const search = $('#codexSearch'); if (search) search.value = cx.q;
    renderCodexSubtabs();
    if (cxData.recipes) { codexToolbarInit(); renderCodexMain('recipes'); }
    else codexShown();
  }

  function initCodex() {
    loadCodexDone();
    const sub = $('#codexSubtabs');
    if (sub) sub.addEventListener('click', (e) => {
      const b = e.target.closest('[data-codex]');
      if (!b) return;
      const t = CODEX_TABS.find((x) => x.id === b.dataset.codex) || CODEX_TABS[0];
      cx.tab = t.id; cx.q = ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      if (t.id === 'collection') { cx.colCat = ''; cx.colStatus = 'all'; cx.colView = 'list'; cx.colStat = ''; }
      if (t.id === 'life') cx.lifeView = 'furniture';
      if (t.id === 'rates') { cx.ratesSheet = 'prob'; cx.ratesSec = -1; }
      if (t.id === 'recipes') { cx.recView = 'crafts'; cx.recIng = ''; }
      closeCodexModal();
      codexShown();
      if (state.tab === 'codex') setUrlHash('#codex=' + encodeURIComponent(cx.tab));
    });
    const gOpen = $('#guildSimOpen');
    if (gOpen) gOpen.addEventListener('click', () => { openTabletSim(); });
    const grOpen = $('#guildResearchOpen');
    if (grOpen) grOpen.addEventListener('click', () => { openResearchSim(); });
    initCollection();
    const lbar = $('#lifeViewBar');
    if (lbar) lbar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-life-view]');
      if (!b) return;
      const v = b.dataset.lifeView;
      cx.lifeView = (v === 'hair' || v === 'ach') ? v : 'furniture';
      cx.q = ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = '';
      if (cxData.life) { codexToolbarInit(); renderCodexMain('life'); }
      else { syncCodexChrome(); codexShown(); }
    });
    const rbar = $('#ratesViewBar');
    if (rbar) rbar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rates-sheet]');
      if (!b) return;
      cx.ratesSheet = b.dataset.ratesSheet === 'growth' ? 'growth' : 'prob';
      cx.ratesSec = -1; cx.q = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = '';
      if (cxData.rates) { codexToolbarInit(); renderCodexMain('rates'); }
      else { syncCodexChrome(); codexShown(); }
    });
    const recbar = $('#recipeViewBar');
    if (recbar) recbar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rec-view]');
      if (!b) return;
      cx.recView = b.dataset.recView === 'materials' ? 'materials' : 'crafts';
      cx.recIng = '';
      cx.q = ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = '';
      if (cxData.recipes) { codexToolbarInit(); renderCodexMain('recipes'); }
      else { syncCodexChrome(); codexShown(); }
    });
    const rsel = $('#ratesSection');
    if (rsel) rsel.addEventListener('change', () => {
      cx.ratesSec = parseInt(rsel.value, 10);
      if (!Number.isFinite(cx.ratesSec)) cx.ratesSec = -1;
      cx.page = 0;
      if (cx.tab === 'rates' && cxData.rates) renderRatesView();
    });
    initTabletSim();
    const search = $('#codexSearch');
    if (search) search.addEventListener('input', () => { cx.q = search.value; cx.page = 0; renderCodexActive(); });
    const f1 = $('#codexFilter1');
    if (f1) f1.addEventListener('change', () => { cx.f1 = f1.value; cx.page = 0; renderCodexActive(); });
    const f2 = $('#codexFilter2');
    if (f2) f2.addEventListener('change', () => { cx.f2 = f2.value; cx.page = 0; renderCodexActive(); });
    const list = $('#codexList');
    if (list) {
      list.addEventListener('change', (e) => {
        const cb = e.target.closest('.cx-check');
        if (!cb) return;
        const kind = cb.dataset.cxCheck; const key = cb.dataset.cxKey;
        if (!cxDone[kind]) return;
        if (cb.checked) cxDone[kind].add(key); else cxDone[kind].delete(key);
        saveCodexDone();
        const row = cb.closest('.cx-row'); if (row) row.classList.toggle('is-done', cb.checked);
        updateCodexProgress(cx.tab);
        // el-v14 수집품도감: 체크 즉시 누적 능력치 · 분류별 진행 수 갱신, 상태 필터(미완료/완료)면 목록 다시 그리기
        if (cx.tab === 'collection') {
          if (cx.colStatus && cx.colStatus !== 'all') { renderCodexActive(); }
          else { collUpdateSummary(); const wr = cb.closest('.cx-row'); if (wr) wr.classList.toggle('is-done', cb.checked); }
        }
      });
      list.addEventListener('click', (e) => {
        const cartBtn = e.target.closest('[data-coll-cart]');
        if (cartBtn) { e.preventDefault(); e.stopPropagation(); collCartToggle(cartBtn.dataset.collCart); return; }
        const itemEl = e.target.closest('[data-cx-item]');
        if (itemEl) { e.preventDefault(); e.stopPropagation(); jumpToItem(itemEl.dataset.cxItem); return; }
        const ingEl = e.target.closest('[data-cx-ing]');
        if (ingEl) { e.preventDefault(); e.stopPropagation(); applyRecipeIngFilter(ingEl.dataset.cxIng); return; }
        // el-v14 수집품도감: 필요 아이템 상세 · 펫 · 탈것 · 수집 행 상세
        const cDet = e.target.closest('[data-coll-detail]');
        if (cDet) { e.preventDefault(); e.stopPropagation(); collOpenItemModal(cDet.dataset.collDetail); return; }
        const cPet = e.target.closest('[data-coll-pet]');
        if (cPet) { e.preventDefault(); e.stopPropagation(); collOpenPetModal(cPet.dataset.collPet); return; }
        const cMnt = e.target.closest('[data-coll-mount]');
        if (cMnt) { e.preventDefault(); e.stopPropagation(); collOpenMountModal(cMnt.dataset.collMount); return; }
        if (e.target.closest('.cx-check, button, [data-copy]')) return;
        const cRow = e.target.closest('[data-coll-row]');
        if (cRow) { collOpenCollectibleModal(+cRow.dataset.collRow); return; }
        const row = e.target.closest('[data-cx-row][data-cx-modal]');
        if (row) openCodexModal(cx.tab, +row.dataset.cxRow);
      });
      list.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const ingEl = e.target.closest('[data-cx-ing]');
        if (ingEl) { e.preventDefault(); applyRecipeIngFilter(ingEl.dataset.cxIng); return; }
        const cRow = e.target.closest('[data-coll-row], [data-coll-detail], [data-coll-pet], [data-coll-mount]');
        if (cRow && e.target === cRow) {
          e.preventDefault();
          if (cRow.hasAttribute('data-coll-row')) collOpenCollectibleModal(+cRow.dataset.collRow);
          else if (cRow.hasAttribute('data-coll-detail')) collOpenItemModal(cRow.dataset.collDetail);
          else if (cRow.hasAttribute('data-coll-pet')) collOpenPetModal(cRow.dataset.collPet);
          else collOpenMountModal(cRow.dataset.collMount);
          return;
        }
        const row = e.target.closest('[data-cx-row][data-cx-modal]');
        if (!row || e.target !== row) return;
        e.preventDefault();
        openCodexModal(cx.tab, +row.dataset.cxRow);
      });
    }
    const pager = $('#codexPager');
    if (pager) pager.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cx-page]');
      if (!b || b.disabled) return;
      cx.page += +b.dataset.cxPage;
      renderCodexActive();
    });
    ['#codexExtra', '#recipeIngBar'].forEach((sel) => {
      const box = $(sel);
      if (box) box.addEventListener('click', (e) => {
        if (e.target.closest('[data-cx-ing-clear]')) {
          cx.recIng = ''; cx.page = 0;
          if (cx.tab === 'recipes' && cxData.recipes) renderCodexMain('recipes');
        }
      });
    });
    const modal = $('#codexModal');
    if (modal) modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-jump-back]')) { goBack(); return; }
      if (e.target.closest('[data-modal-close]')) { closeCodexModal(); return; }
      const rcq = e.target.closest('.rc-calc-qbtn[data-rc-n]');
      if (rcq) { e.preventDefault(); rcRenderCalc(+rcq.dataset.rcN); return; }
      const itemEl = e.target.closest('[data-cx-item]');
      if (itemEl) { e.preventDefault(); jumpToItem(itemEl.dataset.cxItem); return; }
      const monEl = e.target.closest('[data-cx-monster]');
      if (monEl) { e.preventDefault(); jumpToMonster(monEl.dataset.cxMonster); return; }
      const monT = e.target.closest('[data-cx-monster-target]');
      if (monT) { e.preventDefault(); jumpToMonsterTarget(monT.dataset.cxMonsterTarget); return; }
      const qItem = e.target.closest('[data-cx-quest-item]');
      if (qItem) { e.preventDefault(); jumpToQuests('item', qItem.dataset.cxQuestItem, qItem.dataset.qid || null); return; }
      const qMon = e.target.closest('[data-cx-quest-monster]');
      if (qMon) { e.preventDefault(); jumpToQuests('monster', qMon.dataset.cxQuestMonster, qMon.dataset.qid || null); return; }
      const recEl = e.target.closest('[data-cx-recipe]');
      if (recEl) { e.preventDefault(); jumpToRecipe(recEl.dataset.cxRecipe); return; }
      const recIng = e.target.closest('[data-cx-recipe-ing]');
      if (recIng) {
        e.preventDefault();
        const nm = recIng.dataset.cxRecipeIng;
        const snap = captureBack(codexLabelForBack());
        commitBack(snap);
        closeCodexModal();
        switchTab('codex');
        applyRecipeIngFilter(nm);
        return;
      }
      const colEl = e.target.closest('[data-cx-collection]');
      if (colEl) { e.preventDefault(); jumpToCollection(colEl.dataset.cxCollection); return; }
      const ingEl = e.target.closest('[data-cx-ing]');
      if (ingEl) { const nm = ingEl.dataset.cxIng; closeCodexModal(); openMaterialByName(nm); }
    });
    const cbk = $('#codexBackBar');
    if (cbk) cbk.addEventListener('click', (e) => { if (e.target.closest('[data-jump-back]')) goBack(); });
    // el-v15: 제작 계산기 목표 수량 입력 → 즉시 재계산
    if (modal) {
      const onRcN = (e) => { if (e.target && e.target.id === 'rcCalcN') rcRenderCalc(); };
      modal.addEventListener('input', onRcN);
      modal.addEventListener('change', onRcN);
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) closeCodexModal(); });
    // 아이콘 로드 실패 시 첫 글자 fallback
    if (list) list.addEventListener('error', iconErrorFallback, true);
    if (modal) modal.addEventListener('error', iconErrorFallback, true);
  }

  // ════════════════════ el-v11: 도감 교차 점프 (연결 인덱스 · 점프 · 이전 보기) ════════════════════
  const linkData = {
    items: null, monsters: null, recipes: null, collection: null,
    itemsByName: null, mNames: null, mNameSet: null,
    dropsByItem: null, dropItemsByMonster: null, recByResult: null, recByIng: null, recIdxReady: false, colHay: null
  };

  function prepLinkItems(json) {
    if (linkData.items) return;
    linkData.items = json;
    linkData.itemsByName = new Map();
    (json.items || []).forEach((r, i) => { if (!linkData.itemsByName.has(r[0])) linkData.itemsByName.set(r[0], i); });
    linkTryDrops(); linkTryRecipes();
  }
  function prepLinkMonsters(json) {
    if (linkData.monsters) return;
    linkData.monsters = json;
    const names = (json.monsters || []).map((r) => r[1]).filter(Boolean);
    linkData.mNameSet = new Set(names);
    linkData.mNames = names.slice().sort((a, b) => b.length - a.length);
    linkTryDrops();
  }
  function prepLinkRecipes(json) {
    if (linkData.recipes) return;
    linkData.recipes = json;
    linkTryRecipes();
  }
  function prepLinkCollection(json) {
    if (linkData.collection) return;
    linkData.collection = json;
    const items = (json.detail && json.detail.items) || {};
    linkData.colHay = (json.rows || []).map((r) => low([r.cat, r.name, r.stat].concat(
      (r.need || []).map((n) => n.name),
      [].concat.apply([], (r.need || []).map((n) => { const it = items[n.name]; return it && it.drop ? collDropNames(it.drop) : []; }))
    )));
  }
  function linkEnsureItems() { return ensureCodexFile('data/items.json').then((j) => { prepLinkItems(j); if (!cxData.items) prepareCodexTab('items', j); return j; }); }
  function linkEnsureMonsters() { return ensureCodexFile('data/monsters.json').then((j) => { prepLinkMonsters(j); if (!cxData.monsters) prepareCodexTab('monsters', j); return j; }); }
  function linkEnsureRecipes() { return ensureCodexFile('data/recipes.json').then((j) => { prepLinkRecipes(j); if (!cxData.recipes) prepareCodexTab('recipes', j); return j; }); }
  function linkEnsureCollection() { return ensureCollectionData().then((j) => { prepLinkCollection(j); if (!cxData.collection) prepareCollectionTab(j); return j; }); }

  // 아이템 입수처의 몬스터 문자열에서 몬스터 도감 이름 찾기 (예: '구덩이 언덕 미믹 모래 구덩이 언덕' → '미믹', '[보스] 오크 대장 왕의 영토' → '오크 대장', '탑의 돌 수문장 길드던전' → '길드던전 탑의 돌 수문장')
  function linkResolveMonster(raw) {
    if (!raw || !linkData.mNames) return null;
    let v = String(raw).trim();
    if (v.indexOf('[보스] ') === 0) v = v.slice(5).trim();
    if (v.slice(-4) === '길드던전') {
      const g = '길드던전 ' + v.slice(0, -4).trim();
      if (linkData.mNameSet.has(g)) return g;
    }
    for (let i = 0; i < linkData.mNames.length; i++) { const n = linkData.mNames[i]; if (v === n || v.indexOf(n + ' ') === 0) return n; }
    for (let i = 0; i < linkData.mNames.length; i++) { const n = linkData.mNames[i]; if (n.length >= 2 && v.indexOf(n) >= 0) return n; }
    return null;
  }
  function linkTryDrops() {
    if (linkData.dropsByItem || !linkData.items || !linkData.monsters) return;
    const byItem = new Map(); const byMon = new Map();
    (linkData.items.items || []).forEach((r, i) => {
      const seen = new Set();
      (r[11] || []).forEach((s) => {
        if (!s || s[0] !== '떨어뜨리는 몬스터') return;
        const raw = String(s[1] || '').trim();
        if (!raw) return;
        const nm = linkResolveMonster(raw);
        let arr = byItem.get(r[0]); if (!arr) { arr = []; byItem.set(r[0], arr); }
        if (nm) {
          if (seen.has(nm)) return; seen.add(nm);
          arr.push({ name: nm, loc: raw.slice(raw.indexOf(nm) + nm.length).trim(), raw });
          let d = byMon.get(nm); if (!d) { d = []; byMon.set(nm, d); }
          if (!d.some((x) => x.item === r[0])) d.push({ item: r[0], idx: i });
        } else arr.push({ name: null, raw });
      });
    });
    linkData.dropsByItem = byItem; linkData.dropItemsByMonster = byMon;
  }
  function linkRecipeResultItem(r) {
    if (!linkData.itemsByName) return null;
    const cands = [r[0], r[14], r[0] + ' (능력치)', r[0] + ' (꾸밈)'];
    for (let i = 0; i < cands.length; i++) if (cands[i] && linkData.itemsByName.has(cands[i])) return cands[i];
    return null;
  }
  function linkTryRecipes() {
    if (linkData.recIdxReady || !linkData.recipes || !linkData.itemsByName) return;
    const byRes = new Map(); const byIng = new Map();
    const rows = linkData.recipes.rows || [];
    rows.forEach((r, i) => {
      const it = linkRecipeResultItem(r);
      if (it) { let a = byRes.get(it); if (!a) { a = []; byRes.set(it, a); } a.push(i); }
      (r[13] || []).forEach((g) => { let a = byIng.get(g.name); if (!a) { a = []; byIng.set(g.name, a); } if (a[a.length - 1] !== i) a.push(i); });
    });
    linkData.recByResult = byRes; linkData.recByIng = byIng; linkData.recIdxReady = true;
  }
  function qkindLabel(k) { return k === 'main' ? '메인' : k === 'sub' ? '서브' : '히든'; }

  // ── 상세 모달의 '도감 연결' 섹션 채우기 ──
  function hydrateItemLinks(row, token) {
    const name = row[0];
    Promise.allSettled([linkEnsureItems(), linkEnsureMonsters(), linkEnsureRecipes(), linkEnsureCollection(), ensureQuestsExt()]).then((res) => {
      if (token !== cxModalToken) return;
      const box = $('#cxLinks'); if (!box) return;
      const okAt = (i) => res[i] && res[i].status === 'fulfilled';
      const parts = [];
      if (okAt(1) && linkData.dropsByItem) {
        const drops = linkData.dropsByItem.get(name) || [];
        const known = drops.filter((d) => d.name);
        const unknown = drops.filter((d) => !d.name);
        let h = `<h4>드롭 몬스터 (${known.length})</h4>`;
        if (known.length || unknown.length) {
          h += '<div class="cx-links-row">' + known.map((d) => `<button type="button" class="cx-link cx-mon-link" data-cx-monster="${esc(d.name)}" title="${esc(d.name)}${d.loc ? ' · ' + esc(d.loc) : ''} — 몬스터 도감에서 보기">${esc(d.name)}</button>`).join('') +
            unknown.map((d) => `<span class="cx-link cx-link-off" title="몬스터 도감에 같은 이름의 항목이 없어요">${esc(d.raw)}</span>`).join('') + '</div>';
        } else h += '<p class="muted">떨어뜨리는 몬스터 정보가 없어요.</p>';
        parts.push(h);
      }
      if (okAt(4) && qextRows) {
        const qi = [];
        for (let i = 0; i < qextRows.length; i++) if (questMatchesItem(i, name)) qi.push(i);
        let h = `<h4>획득·보상 퀘스트 (${qi.length})</h4>`;
        if (qi.length) {
          h += '<div class="cx-links-row">' + qi.slice(0, 8).map((i) => `<button type="button" class="cx-link cx-quest-link" data-cx-quest-item="${esc(name)}" data-qid="${esc(qextRows[i][1])}" title="${esc(qextRows[i][3])} — 퀘스트에서 보기">${esc(qextRows[i][3])}<span class="cx-qkind">${qkindLabel(qextRows[i][0])}</span></button>`).join('') +
            (qi.length > 8 ? `<span class="cx-more">+${qi.length - 8}건</span>` : '') + '</div>' +
            `<button type="button" class="btn small ghost cx-links-all" data-cx-quest-item="${esc(name)}" data-cx-quest-all="1">전체 ${qi.length}건 퀘스트에서 보기 →</button>`;
        } else h += '<p class="muted">이 아이템을 보상이나 목표로 주는 퀘스트가 없어요.</p>';
        parts.push(h);
      }
      if (okAt(2) && linkData.recByResult) {
        const rz = linkData.recByResult.get(name) || [];
        const iz = linkData.recByIng.get(name) || [];
        let h = `<h4>관련 제작법 (${rz.length + iz.length})</h4>`;
        if (rz.length || iz.length) {
          h += '<div class="cx-recipe-groups">';
          if (rz.length) h += `<div class="cx-links-row"><span class="cx-xl-label">결과</span>${rz.slice(0, 10).map((i) => `<button type="button" class="cx-link cx-recipe-link" data-cx-recipe="${esc(linkData.recipes.rows[i][0])}" title="${esc(linkData.recipes.rows[i][0])} 제작법 상세 보기">${esc(linkData.recipes.rows[i][0])}</button>`).join('')}${rz.length > 10 ? `<span class="cx-more">+${rz.length - 10}건</span>` : ''}</div>`;
          if (iz.length) h += `<div class="cx-links-row"><span class="cx-xl-label">재료</span><span class="cx-xl-count">이 아이템이 재료인 제작법 ${iz.length}건</span><button type="button" class="btn small ghost" data-cx-recipe-ing="${esc(name)}">제작법 역검색 →</button></div>`;
          h += '</div>';
        } else h += '<p class="muted">관련 제작법이 없어요.</p>';
        parts.push(h);
      }
      if (okAt(3) && linkData.colHay) {
        const key = name.toLowerCase();
        let n = 0;
        for (let i = 0; i < linkData.colHay.length; i++) if (linkData.colHay[i].indexOf(key) >= 0) n++;
        let h = `<h4>수집품도감 (${n})</h4>`;
        if (n) h += `<button type="button" class="btn small ghost cx-col-link" data-cx-collection="${esc(name)}">수집품도감에서 『${esc(name)}』 검색 →</button>`;
        else h += '<p class="muted">이 이름이 들어간 수집품도감 항목이 없어요.</p>';
        parts.push(h);
      }
      box.innerHTML = parts.join('');
    });
  }

  function hydrateMonsterLinks(row, token) {
    const name = row[1];
    Promise.allSettled([linkEnsureItems(), ensureQuestsExt()]).then(() => {
      if (token !== cxModalToken) return;
      const box = $('#cxLinks'); if (!box) return;
      const parts = [];
      if (linkData.dropItemsByMonster) {
        const d = linkData.dropItemsByMonster.get(name) || [];
        let h = `<h4>드롭 아이템 (${d.length})</h4>`;
        if (d.length) {
          h += '<div class="cx-links-row">' + d.slice(0, 24).map((x) => `<button type="button" class="cx-link cx-item-link" data-cx-item="${esc(x.item)}" title="${esc(x.item)} — 아이템 도감에서 보기">${esc(x.item)}</button>`).join('') +
            (d.length > 24 ? `<span class="cx-more">+${d.length - 24}종</span>` : '') + '</div>';
        } else h += '<p class="muted">아이템 입수처에 이 몬스터가 오르지 않았어요.</p>';
        parts.push(h);
      }
      if (qextRows) {
        const qi = [];
        for (let i = 0; i < qextRows.length; i++) if (questMatchesMonster(i, name)) qi.push(i);
        if (qi.length) {
          parts.push(`<h4>관련 퀘스트 (${qi.length})</h4><div class="cx-links-row">` + qi.slice(0, 8).map((i) => `<button type="button" class="cx-link cx-quest-link" data-cx-quest-monster="${esc(name)}" data-qid="${esc(qextRows[i][1])}" title="${esc(qextRows[i][3])} — 퀘스트에서 보기">${esc(qextRows[i][3])}<span class="cx-qkind">${qkindLabel(qextRows[i][0])}</span></button>`).join('') +
            (qi.length > 8 ? `<span class="cx-more">+${qi.length - 8}건</span>` : '') + '</div>' +
            `<button type="button" class="btn small ghost cx-links-all" data-cx-quest-monster="${esc(name)}">전체 ${qi.length}건 퀘스트에서 보기 →</button>`);
        }
      }
      box.innerHTML = parts.join('') || '<p class="muted">연결된 항목이 없어요.</p>';
    });
  }

  function hydrateRecipeLinks(row, token) {
    linkEnsureItems().then(() => {
      if (token !== cxModalToken) return;
      const resItem = linkRecipeResultItem(row);
      const rl = $('#cxRecipeItemLink');
      if (rl) rl.innerHTML = resItem ? `<button type="button" class="cx-link cx-result-link" data-cx-item="${esc(resItem)}">결과 아이템 · ${esc(resItem)} 아이템 정보 →</button>` : '';
      $$('#codexModalBody .cx-ing-itemlink').forEach((b) => { if (!linkData.itemsByName || !linkData.itemsByName.has(b.dataset.cxItem)) b.remove(); });
    }).catch(() => {});
  }

  // ── ← 이전 보기 스택 ──
  const backStack = [];
  function codexModalOpen() { const m = $('#codexModal'); return !!m && !m.hidden; }
  function codexLabelForBack() {
    if (codexModalOpen()) return ($('#codexModalTitle') || {}).textContent ? $('#codexModalTitle').textContent.trim() : '도감';
    const t = currentCodexTab();
    return t.label + (cx.q ? ' · ' + cx.q : '');
  }
  function currentBackLabel() {
    if (state.tab === 'quests') {
      if (state.qext.cross) return '퀘스트 · ' + state.qext.cross.name;
      const nm = { core: '핵심·쪽지', main: '메인', sub: '서브', hidden: '히든' }[state.quests.subtab] || '퀘스트';
      return '퀘스트 · ' + nm;
    }
    return codexLabelForBack();
  }
  function captureBack(label) {
    if (state.tab === 'quests') {
      return { tab: 'quests', label: label || '', quests: { subtab: state.quests.subtab, filter: state.quests.filter, query: state.quests.query }, qext: Object.assign({}, state.qext, { cross: state.qext.cross ? Object.assign({}, state.qext.cross) : null }) };
    }
    return {
      tab: 'codex', label: label || '',
      cx: { tab: cx.tab, q: cx.q, f1: cx.f1, f2: cx.f2, recView: cx.recView, recIng: cx.recIng, lifeView: cx.lifeView, guildView: cx.guildView, ratesSheet: cx.ratesSheet, ratesSec: cx.ratesSec, colCat: cx.colCat, colStatus: cx.colStatus, colStat: cx.colStat, colView: cx.colView },
      modal: codexModalOpen() ? { tab: cxModalTab, idx: cxModalIdx } : null
    };
  }
  function commitBack(snap) {
    backStack.push(snap);
    if (backStack.length > 10) backStack.shift();
    renderBackBars();
  }
  function renderBackBars() {
    const top = backStack.length ? backStack[backStack.length - 1] : null;
    ['#codexBackBar', '#questBackBar'].forEach((sel) => {
      const el = $(sel); if (!el) return;
      if (!top) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = `<button type="button" class="jump-back-btn" data-jump-back="1">← 이전 보기${top.label ? ' · ' + esc(top.label) : ''}</button>`;
    });
    const mb = $('#cxModalBack');
    if (mb) {
      const on = !!top && codexModalOpen();
      mb.hidden = !on;
      if (on) { mb.textContent = '← 이전 보기'; mb.title = '이전 보기' + (top.label ? ' · ' + top.label : ''); }
    }
  }
  function goBack() {
    const snap = backStack.pop();
    if (!snap) { renderBackBars(); return; }
    closeCodexModal();
    if (snap.tab === 'quests' && snap.quests) {
      state.quests.filter = snap.quests.filter; state.quests.query = snap.quests.query;
      const qs = $('#questSearch'); if (qs) qs.value = state.quests.query;
      const qx = snap.qext || {};
      state.qext.q = qx.q || ''; state.qext.lv = qx.lv || 'all'; state.qext.page = qx.page || 0;
      state.qext.status = qx.status || 'all'; state.qext.reward = qx.reward || 'all';
      state.qext.cross = qx.cross ? Object.assign({}, qx.cross) : null;
      const xe = $('#qextSearch'); if (xe) xe.value = state.qext.q;
      const lv = $('#qextLv'); if (lv) lv.value = state.qext.lv;
      switchTab('quests');
      renderQuests();
      setQuestSubtab(snap.quests.subtab, { keepCross: true });
      if (state.quests.subtab !== 'core' && qextRows) renderQext();
      renderBackBars();
      return;
    }
    const s = snap.cx || {};
    cx.tab = s.tab || 'items'; cx.q = s.q || ''; cx.f1 = s.f1 || ''; cx.f2 = s.f2 || ''; cx.page = 0;
    if (s.recView) cx.recView = s.recView;
    cx.recIng = s.recIng || '';
    if (s.lifeView) cx.lifeView = s.lifeView;
    if (s.guildView) cx.guildView = s.guildView;
    if (s.colStat != null) cx.colStat = s.colStat;
    if (s.colCat != null) cx.colCat = s.colCat;
    if (s.colStatus) cx.colStatus = s.colStatus;
    if (s.colView) cx.colView = s.colView;
    if (s.ratesSheet) cx.ratesSheet = s.ratesSheet;
    if (s.ratesSec != null) cx.ratesSec = s.ratesSec;
    const search = $('#codexSearch'); if (search) search.value = cx.q;
    switchTab('codex');
    codexShown();
    if (snap.modal && snap.modal.tab && snap.modal.idx >= 0 && cxData[snap.modal.tab]) openCodexModal(snap.modal.tab, snap.modal.idx);
    renderBackBars();
  }

  // ── 점프 ──
  function linkPageFor(d, tab, idx, name) {
    const qLow = String(name || '').trim().toLowerCase();
    if (!d) return 0;
    let n = 0;
    for (let i = 0; i < d.rows.length; i++) {
      if (codexMatch(tab, d.rows[i], i, qLow, d)) { if (i === idx) return Math.floor(n / CODEX_PAGE); n++; }
    }
    return 0;
  }
  function jumpToItem(name) {
    if (!name) return;
    const snap = captureBack(currentBackLabel());
    linkEnsureItems().then(() => {
      const idx = linkData.itemsByName.get(name);
      if (idx == null) { toast(`아이템 도감에 '${name}' 항목이 없어요`); return; }
      commitBack(snap); closeCodexModal();
      cx.tab = 'items'; cx.q = name; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = name;
      switchTab('codex');
      cx.page = linkPageFor(cxData.items, 'items', idx, name);
      renderCodexActive();
      openCodexModal('items', idx);
    }).catch(() => toast('아이템 도감 데이터를 불러오지 못했어요'));
  }
  function jumpToMonster(name) {
    if (!name) return;
    const snap = captureBack(currentBackLabel());
    linkEnsureMonsters().then((json) => {
      const idx = json.monsters.findIndex((r) => r[1] === name);
      if (idx < 0) { toast(`몬스터 도감에 '${name}' 항목이 없어요`); return; }
      commitBack(snap); closeCodexModal();
      cx.tab = 'monsters'; cx.q = name; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = name;
      switchTab('codex');
      cx.page = linkPageFor(cxData.monsters, 'monsters', idx, name);
      renderCodexActive();
      openCodexModal('monsters', idx);
    }).catch(() => toast('몬스터 도감 데이터를 불러오지 못했어요'));
  }
  function jumpToMonsterTarget(text) {
    if (!text) return;
    linkEnsureMonsters().then(() => {
      const nm = linkResolveMonster(text);
      if (nm) jumpToMonster(nm); else toast(`몬스터 도감에서 '${text}'을(를) 찾지 못했어요`);
    }).catch(() => toast('몬스터 도감 데이터를 불러오지 못했어요'));
  }
  function jumpToRecipe(name) {
    if (!name) return;
    const snap = captureBack(currentBackLabel());
    linkEnsureRecipes().then((json) => {
      const idx = (json.rows || []).findIndex((r) => r[0] === name);
      if (idx < 0) { toast(`제작법에 '${name}' 항목이 없어요`); return; }
      commitBack(snap); closeCodexModal();
      cx.tab = 'recipes'; cx.recView = 'crafts'; cx.recIng = ''; cx.q = name; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = name;
      switchTab('codex');
      const d = cxData.recipes ? cxData.recipes.views.crafts : null;
      cx.page = linkPageFor(d, 'recipes', idx, name);
      renderCodexActive();
      openCodexModal('recipes', idx);
    }).catch(() => toast('제작법 데이터를 불러오지 못했어요'));
  }
  function jumpToCollection(name) {
    if (!name) return;
    const snap = captureBack(currentBackLabel());
    linkEnsureCollection().then(() => {
      commitBack(snap); closeCodexModal();
      cx.tab = 'collection'; cx.q = name; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
      const search = $('#codexSearch'); if (search) search.value = name;
      switchTab('codex');
    }).catch(() => toast('수집품도감 데이터를 불러오지 못했어요'));
  }
  function jumpToQuests(type, name, focusId) {
    if (!name) return;
    const snap = captureBack(currentBackLabel());
    ensureQuestsExt().then(() => {
      commitBack(snap); closeCodexModal();
      switchTab('quests');
      let sub = state.quests.subtab;
      if (sub === 'core') sub = 'main';
      state.qext.cross = { type: type === 'monster' ? 'monster' : 'item', name };
      state.qext.q = ''; state.qext.lv = 'all'; state.qext.status = 'all'; state.qext.reward = 'all'; state.qext.page = 0;
      const xe = $('#qextSearch'); if (xe) xe.value = '';
      const lv = $('#qextLv'); if (lv) lv.value = 'all';
      renderQuests();
      setQuestSubtab(sub, { keepCross: true });
      if (focusId && qextRows) {
        const idx = qextRows.findIndex((r) => r[1] === focusId);
        if (idx >= 0) {
          let pos = 0, n = 0;
          for (let i = 0; i < qextRows.length; i++) { if (qextMatch(qextRows[i], i)) { if (i === idx) { pos = n; break; } n++; } }
          state.qext.page = Math.floor(pos / QEXT_PAGE);
        }
      }
      renderQext();
      if (focusId) {
        const card = document.querySelector(`#qextList .qext-card[data-qext-id="${focusId}"]`);
        if (card) { if (card.scrollIntoView) card.scrollIntoView({ block: 'center', behavior: 'smooth' }); card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
      }
      renderBackBars();
      toast(type === 'monster' ? `『${name}』이(가) 목표인 퀘스트를 모았어요` : `『${name}』 관련 퀘스트를 모았어요`);
    }).catch(() => toast('전체 퀘스트 데이터를 불러오지 못했어요'));
  }

  // ════════════════════ 숙제 · 초기화 · 보스 타이머 ════════════════════
  const DAY = 86400000;
  function kstShift(ms) { return new Date(Date.now() + 9 * 3600000 - (ms || 0)); }

  function periodKeys() {
    const k = new Date(Date.now() + 9 * 3600000); // UTC 필드 = KST 벽시계
    const d05 = new Date(k.getTime() - 5 * 3600000).toISOString().slice(0, 10);
    const d09 = new Date(k.getTime() - 9 * 3600000).toISOString().slice(0, 10);
    const w = new Date(k.getTime() - 5 * 3600000);
    const back = (w.getUTCDay() + 6) % 7;
    const mon = new Date(w.getTime() - back * DAY).toISOString().slice(0, 10);
    return { d05: 'd05-' + d05, d09: 'd09-' + d09, w: 'w-' + mon };
  }
  function nextResets() {
    const k = new Date(Date.now() + 9 * 3600000);
    const now = Date.now();
    let n05 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 5) - 9 * 3600000;
    if (n05 <= now) n05 += DAY;
    let n09 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 9) - 9 * 3600000;
    if (n09 <= now) n09 += DAY;
    const w = new Date(k.getTime() - 5 * 3600000);
    const back = (w.getUTCDay() + 6) % 7;
    let monStart = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() - back) - 4 * 3600000; // 월 05:00 KST
    if (monStart > now) monStart -= 7 * DAY;
    const nW = monStart + 7 * DAY;
    return { d05: n05, d09: n09, w: nW };
  }
  function fmtHMS(ms) {
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (d ? d + '일 ' : '') + pad(h) + ':' + pad(m) + ':' + pad(sec);
  }
  function fmtKST(ms) {
    const d = new Date(ms + 9 * 3600000);
    return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  function normalizeDaily() {
    const keys = periodKeys();
    let st = state.daily.store;
    if (!st || typeof st !== 'object') st = {};
    ['d05', 'd09', 'w'].forEach((p) => {
      if (!st[p] || st[p].key !== keys[p]) st[p] = { key: keys[p], done: {} };
      if (!st[p].done || typeof st[p].done !== 'object') st[p].done = {};
    });
    state.daily.store = st;
    return st;
  }
  function saveDaily() { store.set(K.daily, JSON.stringify(state.daily.store)); }

  // ════════════════════ 내 투두 리스트 (el-v9 · 하루 숙제 기본 화면) ════════════════════
  const TODO_PERIOD = {
    daily: { label: '매일', cls: 'p-daily' },
    weekly: { label: '매주', cls: 'p-weekly' },
    once: { label: '1회', cls: 'p-once' }
  };
  // 첫 방문 1회만 시드되는 기본 6종 (일일 의뢰 5종 + 의뢰판 3회)
  const TODO_STARTER = [
    { name: '게임 접속', period: 'daily', src: 'req:0' },
    { name: '몬스터 처치', period: 'daily', src: 'req:1' },
    { name: '광물 채집', period: 'daily', src: 'req:2' },
    { name: '낚시', period: 'daily', src: 'req:3' },
    { name: '길드 연구 기부', period: 'daily', src: 'req:4' },
    { name: '일일 의뢰판 3회 (무료 갱신 2회)', period: 'daily', src: 'chk:d_request' }
  ];
  const DAILY_VIEWS = { todo: 'dailyPaneTodo', boss: 'dailyPaneBoss', all: 'dailyPaneAll' };
  let lastPeriodSig = '';

  function todoPeriod(period) { return period === 'weekly' || period === 'once' ? period : 'daily'; }
  function todoPeriodKey(period) {
    period = todoPeriod(period);
    if (period === 'once') return 'once';
    const keys = periodKeys();
    return period === 'weekly' ? keys.w : keys.d05; // 매일 05:00 KST · 매주 월 05:00 KST
  }
  function todoSerial() {
    return { v: 1, items: state.todo.items.map((x) => ({ id: x.id, name: x.name, period: x.period, src: x.src, done: !!x.done, k: x.k })) };
  }
  function saveTodo() { store.set(K.todo, JSON.stringify(todoSerial())); }
  function loadTodo() {
    const raw = store.json(K.todo, null);
    if (raw && Array.isArray(raw.items)) {
      state.todo.items = raw.items.filter((x) => x && x.name).map((x, i) => {
        const period = todoPeriod(x.period);
        return {
          id: String(x.id || ('t' + i + '_' + Date.now().toString(36))),
          name: String(x.name), period,
          src: x.src ? String(x.src) : null,
          done: !!x.done,
          k: String(x.k || todoPeriodKey(period))
        };
      });
    } else {
      // 첫 방문에만 기본 6종 시드 (이후 사용자가 다 지워도 다시 시드하지 않음)
      state.todo.items = TODO_STARTER.map((s, i) => ({ id: 's' + (i + 1), name: s.name, period: s.period, src: s.src || null, done: false, k: todoPeriodKey(s.period) }));
      saveTodo();
    }
  }
  // 자동 초기화: 매일 05:00 / 매주 월 05:00 KST 가 지나면 done 해제, 1회는 그대로
  function normalizeTodo() {
    let changed = false;
    state.todo.items.forEach((it) => {
      const exp = todoPeriodKey(it.period);
      if (it.k !== exp) { if (it.done) it.done = false; it.k = exp; changed = true; }
    });
    if (changed) saveTodo();
    return changed;
  }
  function todoProgress() {
    const items = state.todo.items || [];
    return { done: items.filter((x) => x.done).length, total: items.length };
  }
  function refreshHomeTodo() {
    const el = $('#homeTodoCount'); if (!el) return;
    const p = todoProgress();
    el.textContent = `${p.done} / ${p.total}`;
    const w = $('#homeTodoWidget');
    if (w) w.setAttribute('aria-label', `오늘 투두 ${p.done} / ${p.total} — 하루 숙제 열기`);
  }
  function todoFind(id) { return state.todo.items.find((x) => x.id === id) || null; }
  function todoAddItem(name, period, src) {
    period = todoPeriod(period);
    if (src) { if (state.todo.items.some((x) => x.src === src)) return false; }
    else if (state.todo.items.some((x) => x.name === name && x.period === period)) return false;
    state.todo.items.push({ id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, period, src: src || null, done: false, k: todoPeriodKey(period) });
    saveTodo();
    return true;
  }
  function todoPickName(reqRow) {
    const kind = reqRow[0] || ''; const name = reqRow[1] || '';
    return kind === '의뢰판 목표 수량' ? name + ' (의뢰판 목표)' : name;
  }
  function renderTodo() {
    normalizeTodo();
    const p = todoProgress();
    const pt = $('#todoProgressText'); if (pt) pt.textContent = `오늘 완료 ${p.done} / ${p.total}`;
    const fill = $('#todoBarFill');
    if (fill) fill.style.width = (p.total ? Math.round((p.done / p.total) * 100) : 0) + '%';
    const ed = $('#todoEditToggle');
    if (ed) { ed.setAttribute('aria-pressed', String(state.todo.edit)); ed.classList.toggle('is-on', state.todo.edit); }
    const list = $('#todoList');
    if (list) {
      const edit = state.todo.edit;
      list.innerHTML = state.todo.items.length ? state.todo.items.map((it, idx) => {
        const per = TODO_PERIOD[it.period] || TODO_PERIOD.daily;
        return `<div class="todo-row${it.done ? ' done' : ''}" data-todo-id="${esc(it.id)}" data-todo-period="${it.period}">
          <input type="checkbox" class="todo-check" data-todo-check="${esc(it.id)}" ${it.done ? 'checked' : ''} aria-label="${esc(it.name)} 완료 체크">
          <span class="todo-tag ${per.cls}">${per.label}</span>
          <span class="todo-name">${esc(it.name)}</span>
          ${edit ? `<span class="todo-actions">
            <button type="button" class="todo-mini" data-todo-up="${esc(it.id)}" aria-label="${esc(it.name)} 위로 이동" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="todo-mini" data-todo-down="${esc(it.id)}" aria-label="${esc(it.name)} 아래로 이동" ${idx === state.todo.items.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="todo-mini danger" data-todo-del="${esc(it.id)}" aria-label="${esc(it.name)} 삭제">✕</button>
          </span>` : ''}
        </div>`;
      }).join('') : '<div class="todo-empty">아직 담긴 투두가 없어요. 아래에서 <b>+ 직접 추가</b>하거나 <b>전체 목록에서 담기 / 편집</b>으로 일일 의뢰 · 하루 숙제 항목을 담아 보세요.</div>';
    }
    refreshHomeTodo();
    renderTodoPicker();
  }
  function renderTodoPicker() {
    const box = $('#todoPicker'); if (!box) return;
    if (!state.todo.edit) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (!cxData.life) {
      box.innerHTML = '<div class="todo-pick-empty">일일 의뢰 목록을 불러오는 중…</div>';
      ensureLifestyle().then(() => { if (state.todo.edit) renderTodoPicker(); }).catch(() => {
        if (state.todo.edit) box.innerHTML = '<div class="todo-pick-empty">일일 의뢰 목록을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</div>';
      });
      return;
    }
    const picked = new Set(state.todo.items.map((x) => x.src).filter(Boolean));
    const reqs = (cxData.life.meta && cxData.life.meta.req) || [];
    const reqRows = reqs.map((r, i) => {
      const src = 'req:' + i; const on = picked.has(src); const name = todoPickName(r);
      return `<div class="todo-pick-row${on ? ' is-on' : ''}">
        <span class="todo-pick-kind">${esc(r[0] || '의뢰')}</span>
        <span class="todo-pick-main"><b>${esc(name)}</b><small>${esc(r[2] || '')}${r[3] ? ' · 보상 ' + esc(r[3]) : ''}</small></span>
        <button type="button" class="btn small ${on ? 'ghost' : 'primary'}" data-todo-pick="${src}" data-todo-period="daily" data-todo-name="${esc(name)}">${on ? '− 빼기' : '+ 담기'}</button>
      </div>`;
    }).join('');
    const allOn = reqs.length > 0 && reqs.every((_, i) => picked.has('req:' + i));
    const chkRows = D.CHECKLIST.map((it) => {
      const src = 'chk:' + it.id; const on = picked.has(src);
      const period = it.period === 'w' ? 'weekly' : 'daily';
      return `<div class="todo-pick-row${on ? ' is-on' : ''}">
        <span class="todo-pick-kind">${period === 'weekly' ? '매주' : '매일'}</span>
        <span class="todo-pick-main"><b>${esc(it.label)}</b><small>${esc(it.tip || '')}</small></span>
        <button type="button" class="btn small ${on ? 'ghost' : 'primary'}" data-todo-pick="${src}" data-todo-period="${period}" data-todo-name="${esc(it.label)}">${on ? '− 빼기' : '+ 담기'}</button>
      </div>`;
    }).join('');
    box.innerHTML = `<div class="todo-picker-sec">
        <div class="todo-picker-head"><b>일일 의뢰 <small>${fmtNum(reqs.length)}종</small></b><button type="button" class="btn small primary" id="todoAddAllReq" ${allOn ? 'disabled' : ''}>일일 의뢰 8종 전부 담기 (매일 할 일 5 + 의뢰판 목표 3)</button></div>
        ${reqRows}
      </div>
      <div class="todo-picker-sec">
        <div class="todo-picker-head"><b>하루 숙제 체크리스트 <small>${fmtNum(D.CHECKLIST.length)}종</small></b></div>
        ${chkRows}
      </div>`;
  }
  function setDailyView(view) {
    if (!DAILY_VIEWS[view]) view = 'todo';
    state.daily.view = view;
    $$('#dailySubtabs .daily-subtab').forEach((b) => { const on = b.dataset.dview === view; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    Object.keys(DAILY_VIEWS).forEach((k) => { const p = document.getElementById(DAILY_VIEWS[k]); if (p) p.hidden = k !== view; });
    if (view === 'all') renderChecklist();
    if (view === 'boss') renderBossTracker();
  }
  function dailyShown() {
    renderTodo();
    renderChecklist();
  }

  function renderResetCards() {
    $('#resetGrid').innerHTML = `
      <div class="reset-card"><h3>매일 05:00 초기화</h3><div class="cd" id="cd-d05">--:--:--</div><div class="cd-next">길드·일일 시간제(각 1h)·설산 던전·일일 상점·AI 복구(09시)</div></div>
      <div class="reset-card"><h3>매일 09:00 의뢰판</h3><div class="cd" id="cd-d09">--:--:--</div><div class="cd-next">일일 의뢰판 3회 · 무료 갱신 2회 · AI 유료 복구 한도</div></div>
      <div class="reset-card"><h3>매주 월 05:00 주간</h3><div class="cd" id="cd-w">--:--:--</div><div class="cd-next">광산·동굴 7h·주간 상점 4종·길드 미궁</div></div>`;
  }

  function renderChecklist() {
    const st = normalizeDaily();
    const core = state.daily.coreOnly;
    const groups = [
      { period: 'd05', title: '매일 05:00 일일 숙제', sub: '길드 출석 · 상점 · 시간제 · AI 모드' },
      { period: 'd09', title: '매일 09:00 의뢰판', sub: '일일 의뢰 3회' },
      { period: 'w', title: '매주 월 05:00 주간 숙제', sub: '광산 7h · 주간 상점 · 길드 미궁' }
    ];
    const items = D.CHECKLIST.filter((it) => !core || it.core);
    $('#checklistGroups').innerHTML = groups.map((g) => {
      const list = items.filter((it) => it.period === g.period);
      if (!list.length) return '';
      const doneCount = list.filter((it) => st[g.period].done[it.id]).length;
      let subtotalHTML = '';
      if (g.period === 'w') {
        const fullW = D.CHECKLIST.filter((it) => it.period === 'w');
        const allGali = fullW.reduce((a, it) => a + (Number(it.gali) || 0), 0);
        const doneGali = fullW.filter((it) => st[g.period].done[it.id] && it.gali).reduce((a, it) => a + Number(it.gali), 0);
        const doneN = fullW.filter((it) => st[g.period].done[it.id] && it.gali).length;
        const allN = fullW.filter((it) => it.gali).length;
        subtotalHTML = `<div class="group-subtotal" id="weeklyShopSubtotal"><span>주간 상점 예상 갈리드 — 체크한 항목 <b>${fmtNum(doneGali)} G</b> <small>(${doneN} / ${allN}개)</small></span><span class="group-subtotal-all">전체 ${fmtNum(allGali)} G</span></div>`;
      }
      return `<section class="group-card" data-period="${g.period}">
        <div class="group-head"><span>${g.title}</span><small>${doneCount} / ${list.length} 완료 · ${g.sub}</small></div>${subtotalHTML}
        ${list.map((it) => {
          const done = !!st[g.period].done[it.id];
          return `<label class="check-item${done ? ' done' : ''}"><input type="checkbox" data-check="${esc(it.id)}" data-period-key="${g.period}" ${done ? 'checked' : ''}><span><span class="check-label">${esc(it.label)}${it.core ? '<span class="core-star">핵심</span>' : ''}</span><br><span class="check-tip">${esc(it.tip)}</span></span><span class="check-tag">${esc(it.tag)}</span></label>`;
        }).join('')}
      </section>`;
    }).join('') || '<div class="quest-empty">표시할 항목이 없어요.</div>';
  }

  function bossCycle(b) {
    const rec = state.bosses[b.id];
    if (rec && rec.cycle != null) return rec.cycle;
    return b.cycleH;
  }
  function bossNext(b) {
    const rec = state.bosses[b.id];
    const cyc = bossCycle(b);
    if (!rec || !cyc) return null;
    return rec.t + cyc * 3600000;
  }

  function renderBossTracker() {
    const now = Date.now();
    $('#bossTracker').innerHTML = D.BOSSES.map((b) => {
      const rec = state.bosses[b.id];
      const cyc = bossCycle(b);
      const recNext = bossNext(b);
      const fixed = bossFixedNext(b, now);
      const unknown = b.cycleH == null && cyc == null;
      const focus = fixed || recNext;
      const soon = focus && focus > now && focus - now <= 5 * 60000;
      let nextText;
      if (fixed) {
        nextText = `⏰ 고정 시간표 다음 출현: <b>${fmtKST(fixed)}</b> · <span data-boss-cd="${esc(b.id)}">${fmtHMS(fixed - now)}</span> 남음`;
        if (rec && recNext) nextText += `<br><span class="muted">처치 기록 ${fmtKST(rec.t)} 기준 다음: ${fmtKST(recNext)}${recNext > now ? ` (${fmtHMS(recNext - now)} 남음)` : ' (지남)'}</span>`;
      } else if (unknown) {
        nextText = '<span class="muted">주기 확인 중 — 인게임 보스현황에서 확인한 주기를 오른쪽에 입력해 주세요.</span>';
      } else if (!rec) {
        nextText = `기록 없음 · 처치 기록을 남기면 다음 출현을 계산해요 (${cyc ? cyc + '시간 주기' : esc(b.schedule)})`;
      } else if (recNext <= now) {
        nextText = `예정 시각(${fmtKST(recNext)})이 지났어요 · 처치 기록을 다시 남겨 주세요`;
      } else {
        nextText = `다음 출현: <b>${fmtKST(recNext)}</b> · <span data-boss-cd="${esc(b.id)}">${fmtHMS(recNext - now)}</span> 남음`;
      }
      return `<div class="boss-row${soon ? ' soon' : ''}" data-boss-row="${esc(b.id)}">
        <div>
          <div class="boss-name-line"><span class="boss-name">${esc(b.name)}</span>${b.cycleH == null ? '<span class="badge" style="background:#6d3f8c;color:#fff">세르니카 NEW</span>' : ''}<span class="badge">${esc(WORLD_NAME[b.world])} · ${esc(b.zone)}</span></div>
          <div class="boss-sub">${esc(b.schedule)}${cyc ? ` · ${cyc}시간 주기` : ''}${rec ? ` · 마지막 처치 ${fmtKST(rec.t)}` : ''}</div>
          <div class="boss-next${unknown ? ' unknown' : ''}" data-boss-next="${esc(b.id)}">${nextText}</div>
        </div>
        <div class="boss-actions">
          ${b.cycleH == null ? `<input type="number" class="boss-cycle-input" min="1" max="336" step="1" inputmode="numeric" placeholder="주기(h)" data-boss-cycle-input="${esc(b.id)}" value="${rec && rec.cycle != null ? rec.cycle : ''}" aria-label="${esc(b.name)} 주기 시간 입력"><button type="button" class="btn small ghost" data-boss-cycle-save="${esc(b.id)}">주기 저장</button>` : ''}
          <button type="button" class="btn small primary" data-boss-record="${esc(b.id)}">처치 기록(방금 잡음)</button>
          ${rec ? `<button type="button" class="btn small ghost" data-boss-clear="${esc(b.id)}">기록 지우기</button>` : ''}
          <button type="button" class="btn small ghost" data-boss-map="${esc(b.id)}">지도</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderNotifyUI() {
    $$('.js-notify').forEach((b) => {
      b.setAttribute('aria-pressed', String(state.notify));
      b.textContent = `5분 전 알림 ${state.notify ? '켜짐' : '꺼짐'}`;
    });
    const st = $('#notifyState');
    if (st) {
      const supported = 'Notification' in window;
      st.textContent = !supported ? '이 브라우저는 알림 미지원' : state.notify ? '알림 켜짐 · 5분 전에 브라우저 알림을 띄워요' : '알림은 기본 꺼짐 · 이 브라우저에서만 동작';
    }
  }
  function toggleNotify() {
    if (!('Notification' in window)) { toast('이 브라우저는 알림을 지원하지 않아요'); return; }
    if (state.notify) {
      state.notify = false; store.set(K.notify, '0'); renderNotifyUI(); toast('🔕 5분 전 알림을 껐어요'); return;
    }
    const enable = () => { state.notify = true; store.set(K.notify, '1'); renderNotifyUI(); toast('🔔 5분 전 알림을 켰어요'); };
    if (Notification.permission === 'granted') enable();
    else if (Notification.permission === 'denied') toast('브라우저 설정에서 알림이 차단돼 있어요');
    else Notification.requestPermission().then((p) => { if (p === 'granted') enable(); else toast('알림 권한이 거부됐어요'); });
  }

  function initDaily() {
    normalizeDaily(); saveDaily();
    renderResetCards();
    loadTodo(); normalizeTodo();
    renderChecklist();
    renderBossTracker();
    // ── el-v9: 하루 숙제 보기 토글 (내 투두 | 보스 타이머 | 전체 숙제) ──
    const dsub = $('#dailySubtabs');
    if (dsub) dsub.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dview]');
      if (!b) return;
      setDailyView(b.dataset.dview);
    });
    setDailyView(state.daily.view || 'todo');
    // ── el-v9: 내 투두 리스트 ──
    renderTodo();
    const addForm = $('#todoAddForm');
    if (addForm) addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#todoAddName'); const sel = $('#todoAddPeriod');
      const name = inp ? inp.value.trim().replace(/\s+/g, ' ') : '';
      if (!name) { toast('할 일 이름을 적어 주세요'); if (inp) inp.focus(); return; }
      const period = todoPeriod(sel ? sel.value : 'daily');
      if (!todoAddItem(name, period, null)) { toast('이미 같은 할 일이 있어요'); return; }
      if (inp) inp.value = '';
      renderTodo();
      toast(`☑ "${name}" 추가 — ${TODO_PERIOD[period].label}`);
    });
    const edt = $('#todoEditToggle');
    if (edt) edt.addEventListener('click', () => { state.todo.edit = !state.todo.edit; renderTodo(); });
    const clr = $('#todoClearAll');
    if (clr) clr.addEventListener('click', () => {
      normalizeTodo();
      let any = false;
      state.todo.items.forEach((it) => { if (it.done) any = true; it.done = false; it.k = todoPeriodKey(it.period); });
      saveTodo(); renderTodo();
      toast(any ? '🧹 오늘 투두 체크를 모두 비웠어요' : '해제할 체크가 없어요');
    });
    const tlist = $('#todoList');
    if (tlist) {
      tlist.addEventListener('change', (e) => {
        const cb = e.target.closest('[data-todo-check]');
        if (!cb) return;
        const it = todoFind(cb.dataset.todoCheck); if (!it) return;
        it.done = cb.checked;
        it.k = todoPeriodKey(it.period);
        saveTodo(); renderTodo();
      });
      tlist.addEventListener('click', (e) => {
        const up = e.target.closest('[data-todo-up]');
        const dn = e.target.closest('[data-todo-down]');
        const del = e.target.closest('[data-todo-del]');
        const items = state.todo.items;
        if (up || dn) {
          const id = up ? up.dataset.todoUp : dn.dataset.todoDown;
          const i = items.findIndex((x) => x.id === id); if (i < 0) return;
          const j = up ? i - 1 : i + 1;
          if (j < 0 || j >= items.length) return;
          const tmp = items[i]; items[i] = items[j]; items[j] = tmp;
          saveTodo(); renderTodo();
          return;
        }
        if (del) {
          const it = todoFind(del.dataset.todoDel); if (!it) return;
          state.todo.items = items.filter((x) => x.id !== it.id);
          saveTodo(); renderTodo();
          toast(`🗑 "${it.name}" 삭제했어요`);
        }
      });
    }
    const tpick = $('#todoPicker');
    if (tpick) tpick.addEventListener('click', (e) => {
      if (e.target.closest('#todoAddAllReq')) {
        ensureLifestyle().then(() => {
          const reqs = (cxData.life && cxData.life.meta && cxData.life.meta.req) || [];
          reqs.forEach((r, i) => { if (!state.todo.items.some((x) => x.src === 'req:' + i)) todoAddItem(todoPickName(r), 'daily', 'req:' + i); });
          const have = reqs.filter((_, i) => state.todo.items.some((x) => x.src === 'req:' + i)).length;
          renderTodo();
          toast(`일일 의뢰 ${have}종을 내 투두에 담았어요`);
        }).catch(() => toast('일일 의뢰 목록을 불러오지 못했어요'));
        return;
      }
      const btn = e.target.closest('[data-todo-pick]');
      if (!btn) return;
      const src = btn.dataset.todoPick;
      const name = btn.dataset.todoName || '';
      const period = btn.dataset.todoPeriod || 'daily';
      if (state.todo.items.some((x) => x.src === src)) {
        state.todo.items = state.todo.items.filter((x) => x.src !== src);
        saveTodo(); renderTodo();
        toast(`뺐어요 — "${name}"`);
      } else if (todoAddItem(name, period, src)) {
        renderTodo();
        toast(`☑ "${name}" 담았어요`);
      } else {
        toast('이미 담긴 할 일이에요');
      }
    });
    $('#coreOnly').addEventListener('change', (e) => { state.daily.coreOnly = e.target.checked; renderChecklist(); });
    $('#dailyResetToday').addEventListener('click', () => {
      const keys = periodKeys();
      ['d05', 'd09', 'w'].forEach((p) => { state.daily.store[p] = { key: keys[p], done: {} }; });
      saveDaily(); renderChecklist(); toast('🧹 오늘 체크를 모두 비웠어요');
    });
    $('#checklistGroups').addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-check]');
      if (!cb) return;
      const id = cb.dataset.check, p = cb.dataset.periodKey;
      const st = normalizeDaily();
      if (cb.checked) st[p].done[id] = true; else delete st[p].done[id];
      saveDaily();
      renderChecklist();
    });
    $('#bossTracker').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.bossRecord) {
        const id = b.dataset.bossRecord;
        const prev = state.bosses[id] || {};
        state.bosses[id] = { t: Date.now(), cycle: prev.cycle != null ? prev.cycle : null };
        store.set(K.bosses, JSON.stringify(state.bosses));
        renderBossTracker();
        const boss = D.BOSSES.find((x) => x.id === id);
        const fixed = bossFixedNext(boss, Date.now());
        const nxt = fixed || bossNext(boss);
        toast(nxt ? `👹 ${boss.name} 처치 기록 — 다음 출현 ${fmtKST(nxt)}` : `👹 ${boss.name} 처치 기록 — 주기를 입력하면 다음 출현을 계산해요`);
        return;
      }
      if (b.dataset.bossClear) {
        const id = b.dataset.bossClear;
        delete state.bosses[id];
        store.set(K.bosses, JSON.stringify(state.bosses));
        renderBossTracker();
        toast('기록을 지웠어요');
        return;
      }
      if (b.dataset.bossCycleSave) {
        const id = b.dataset.bossCycleSave;
        const inp = document.querySelector(`[data-boss-cycle-input="${id}"]`);
        const v = clampInt(inp ? inp.value : '', 1, 336, 0);
        if (!v) { toast('1~336 사이의 주기(시간)를 입력해 주세요'); return; }
        state.bosses[id] = { t: (state.bosses[id] && state.bosses[id].t) || Date.now(), cycle: v };
        store.set(K.bosses, JSON.stringify(state.bosses));
        renderBossTracker();
        toast(`주기 ${v}시간 저장 — 처치 기록 기준으로 다음 출현을 계산해요`);
        return;
      }
      if (b.dataset.bossMap) {
        const boss = D.BOSSES.find((x) => x.id === b.dataset.bossMap);
        if (boss) openMap(boss.world, 'boss-' + boss.id);
      }
    });
    $('#notifyToggle').addEventListener('click', toggleNotify);
    renderNotifyUI();
    // 위젯(홈)의 알림 버튼은 이벤트 위임
    document.addEventListener('click', (e) => {
      const t = e.target.closest('.js-notify');
      if (t && t.id !== 'notifyToggle') { toggleNotify(); }
    });
  }

  // ════════════════════ 타이머 ════════════════════
  const notified = new Set();
  function updateTickers() {
    const now = Date.now();
    // 오크 습격: 매시 정각, :55 경고
    const d = new Date(now);
    const nextHour = new Date(now);
    nextHour.setMinutes(0, 0, 0);
    nextHour.setHours(nextHour.getHours() + 1);
    const diff = nextHour - now;
    const cd = $('#orcCountdown');
    if (cd) cd.textContent = fmtHMS(diff);
    const mins = d.getMinutes();
    const warn = mins >= 55;
    const warnEl = $('#orcWarn');
    if (warnEl) warnEl.hidden = !warn;
    const hoc = document.querySelector('[data-home-orc]');
    if (hoc) { hoc.textContent = fmtHMS(diff); hoc.classList.toggle('warn', warn); }

    // 초기화 카운트다운
    const nr = nextResets();
    const c05 = $('#cd-d05'), c09 = $('#cd-d09'), cw = $('#cd-w');
    if (c05) c05.textContent = fmtHMS(nr.d05 - now);
    if (c09) c09.textContent = fmtHMS(nr.d09 - now);
    if (cw) cw.textContent = fmtHMS(nr.w - now);

    // 자동 초기화 감지
    const keys = periodKeys();
    const st = state.daily.store;
    if (st && (st.d05.key !== keys.d05 || st.d09.key !== keys.d09 || st.w.key !== keys.w)) {
      normalizeDaily(); saveDaily();
      if (state.tab === 'daily') renderChecklist();
    }
    // 내 투두 자동 초기화 (매일 05:00 / 매주 월 05:00 KST) — 바뀔 때만 다시 그린다
    if (normalizeTodo()) renderTodo();

    // 보스 타이머 카운트다운 (고정 시간표 우선 · 없으면 처치 기록 기준)
    D.BOSSES.forEach((b) => {
      const fixed = bossFixedNext(b, now);
      const next = fixed || bossNext(b);
      const row = document.querySelector(`[data-boss-row="${b.id}"]`);
      if (row) {
        const soon = next && next > now && next - now <= 5 * 60000;
        row.classList.toggle('soon', !!soon);
        if (next && next > now) {
          const cdEl = row.querySelector(`[data-boss-cd="${b.id}"]`);
          if (cdEl) cdEl.textContent = fmtHMS(next - now);
        }
      }
      if (fixed) {
        const pinId = (MD.bossLinks || {})[b.id];
        const mapCd = pinId ? document.querySelector(`[data-map-cd="${CSS.escape(pinId)}"]`) : null;
        if (mapCd) mapCd.textContent = fmtHMS(fixed - now);
      }
      const hm = document.querySelector(`[data-home-boss="${b.id}"]`);
      if (hm) hm.textContent = (fixed && fixed > now) ? fmtHMS(fixed - now) : '확인 중';
    });

    // 브라우저 알림 (선택 · 기본 꺼짐)
    if (state.notify && 'Notification' in window && Notification.permission === 'granted') {
      const minuteKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}T${d.getHours()}:${mins}`;
      if (mins === 55 && !notified.has('orc-' + minuteKey)) {
        notified.add('orc-' + minuteKey);
        try { new Notification('⚔️ 변이된 오크 습격 5분 전', { body: '매시 정각 변이된 오크가 출현합니다. 지도에서 보라색 사냥터를 확인하세요.' }); } catch (e) {}
      }
      D.BOSSES.forEach((b) => {
        const next = bossFixedNext(b, now) || bossNext(b);
        if (!next) return;
        const left = next - now;
        if (left > 0 && left <= 5 * 60000) {
          const key = 'boss-' + b.id + '-' + next;
          if (!notified.has(key)) {
            notified.add(key);
            try { new Notification(`👹 ${b.name} 5분 전`, { body: `${WORLD_NAME[b.world]} · ${b.zone} · 지도 탭에서 확인하세요` }); } catch (e) {}
          }
        }
      });
    }
  }

  // ════════════════════ 도구 ════════════════════
  // 소야
  function updateSoya() {
    const price = Math.max(0, parseInt($('#soyaPrice').value, 10) || 0);
    const qty = Math.max(0, parseInt($('#soyaQty').value, 10) || 0);
    const total = price * qty;
    const fee = Math.round(total * 0.05);
    const net = total - fee;
    $('#soyaTotal').textContent = `${fmtNum(total)} G`;
    $('#soyaFee').textContent = `-${fmtNum(fee)} G`;
    $('#soyaNet').textContent = `${fmtNum(net)} G`;
    const goal = Math.max(0, parseInt($('#soyaGoal').value, 10) || 0);
    const req = Math.ceil(goal / 0.95);
    $('#soyaRevFee').textContent = `${fmtNum(req - goal)} G`;
    $('#soyaReq').textContent = `${fmtNum(req)} G`;
    const note = $('#soyaCapNote');
    if (req > 1e9) { note.textContent = '⚠️ 최대 등록 총액 10억 갈리드(1,000,000,000 G)를 넘어요. 나눠 등록하거나 1:1 거래를 고려하세요.'; note.style.color = 'var(--hot)'; }
    else { note.textContent = '최대 등록 총액 10억 갈리드 이내예요. 1:1 직접 거래는 수수료 0%.'; note.style.color = ''; }
  }
  // 묶음 비교
  function updateBundle() {
    const ap = Math.max(0, parseFloat($('#bunAPrice').value) || 0), ac = Math.max(1, parseInt($('#bunACount').value, 10) || 1);
    const bp = Math.max(0, parseFloat($('#bunBPrice').value) || 0), bc = Math.max(1, parseInt($('#bunBCount').value, 10) || 1);
    const ua = ap / ac, ub = bp / bc;
    const fmt = (x) => fmtNum(+x.toFixed(2));
    $('#bunAUnit').textContent = `개당 ${fmt(ua)} G`;
    $('#bunBUnit').textContent = `개당 ${fmt(ub)} G`;
    const res = $('#bunResult');
    if (Math.abs(ua - ub) < 0.0001) { res.textContent = '두 묶음의 개당 단가가 같아요'; return; }
    const cheaper = ua < ub ? 'A' : 'B';
    const hi = Math.max(ua, ub), diff = Math.abs(ua - ub);
    const pct = (diff / hi * 100).toFixed(1);
    res.textContent = `묶음 ${cheaper}가 개당 ${fmt(diff)} 갈리드 (${pct}%) 더 저렴해요`;
  }
  // 장비 비교
  function cmpSide(side) {
    const base = Math.max(0, parseFloat($('#cmp' + side + 'Base').value) || 0);
    const step = clampInt($('#cmp' + side + 'Step').value, 0, 12, 0);
    const per = Math.max(0, parseFloat($('#cmp' + side + 'Per').value) || 0);
    const extra = parseFloat($('#cmp' + side + 'Extra').value) || 0;
    const total = base + step * per + extra;
    $('#cmp' + side + 'Total').textContent = `+${step} 합계: ${fmtNum(+total.toFixed(2))}`;
    return { name: $('#cmp' + side + 'Name').value || side, base, step, per, extra, total };
  }
  function updateCompare(save) {
    const a = cmpSide('A'), b = cmpSide('B');
    const diff = b.total - a.total;
    const res = $('#cmpResult');
    if (Math.abs(diff) < 0.0001) res.textContent = 'A와 B의 합계가 같아요';
    else if (diff > 0) res.textContent = `${b.name}가 ${a.name}보다 ${fmtNum(+diff.toFixed(2))} 높아요`;
    else res.textContent = `${a.name}가 ${b.name}보다 ${fmtNum(+(-diff).toFixed(2))} 높아요`;
    if (save) store.set(K.cmp, JSON.stringify({ a, b }));
  }
  function loadCompareFromStorage() {
    const s = store.json(K.cmp, null);
    if (!s || !s.a || !s.b) return;
    ['a', 'b'].forEach((side) => {
      const o = s[side], S = side.toUpperCase();
      if ($('#cmp' + S + 'Name')) $('#cmp' + S + 'Name').value = o.name || '';
      if ($('#cmp' + S + 'Base')) $('#cmp' + S + 'Base').value = o.base ?? 0;
      if ($('#cmp' + S + 'Step')) $('#cmp' + S + 'Step').value = o.step ?? 0;
      if ($('#cmp' + S + 'Per')) $('#cmp' + S + 'Per').value = o.per ?? 0;
      if ($('#cmp' + S + 'Extra')) $('#cmp' + S + 'Extra').value = o.extra ?? 0;
    });
  }
  function applyCompareImport(text) {
    const t = (text || '').trim();
    if (!t) { toast('불러올 비교 값을 입력해 주세요'); return; }
    let arr = null;
    if (t.startsWith('{') || t.startsWith('[')) {
      try {
        const j = JSON.parse(t);
        if (Array.isArray(j)) arr = j.slice(0, 2);
        else if (j.a && j.b) arr = [j.a, j.b];
        else if (j.items && Array.isArray(j.items)) arr = j.items.slice(0, 2);
      } catch (e) { toast('불러올 형식을 확인해 주세요'); return; }
    } else {
      const rows = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2);
      arr = rows.map((r) => { const p = r.split(',').map((x) => x.trim()); return { name: p[0], base: +p[1] || 0, step: +p[2] || 0, per: +p[3] || 0, extra: +p[4] || 0 }; });
    }
    if (!arr || arr.length < 2) { toast('A·B 두 개의 아이템 데이터가 필요해요'); return; }
    arr.forEach((o, i) => {
      const S = i === 0 ? 'A' : 'B';
      $('#cmp' + S + 'Name').value = o.name || ('장비 ' + S);
      $('#cmp' + S + 'Base').value = o.base ?? o.baseStat ?? 0;
      $('#cmp' + S + 'Step').value = clampInt(o.step, 0, 12, 0);
      $('#cmp' + S + 'Per').value = o.per ?? o.perStep ?? 0;
      $('#cmp' + S + 'Extra').value = o.extra ?? 0;
    });
    updateCompare(true);
    toast('📥 A/B 데이터를 불러왔어요');
  }

  // 직업 도감 + 퀴즈
  function renderJobs() {
    $('#jobCodex').innerHTML = `
      <h4 class="tool-subhead">전투 직업 7종 (무기 어빌리티 Lv.15 전직 · 전용 스킬 15종 · 숙련 12종)</h4>
      <div class="job-grid">${D.JOBS.map((j) => `<article class="job-card"><h4>${esc(j.name)}<span class="job-role">${esc(j.range)} · ${esc(j.role)}</span></h4><div class="job-tag">${esc(j.weapon)} · 어빌리티 "${esc(j.mana)}" · ${esc(j.tag)}</div><p>${esc(j.desc)}</p></article>`).join('')}</div>
      <h4 class="tool-subhead">생활 직업 8종 (전투 직업과 별개로 함께 육성)</h4>
      <div class="life-grid">${D.LIFE_JOBS.map((j) => `<div class="life-card"><b>${esc(j.name)}</b><span>${esc(j.skill)}</span><p>${esc(j.desc)}</p></div>`).join('')}</div>`;
  }
  const QUIZ = [
    { q: '1. 어떤 방식의 전투가 끌리나요?', opts: [
      { label: '여러 적을 몰아 연타·광역', pts: { 무도가: 3, 투사: 2 } },
      { label: '한 방에 집중하는 1:1 결투', pts: { 검객: 3, 자객: 2 } },
      { label: '멀리서 안전하게 선공', pts: { 궁사: 3, 자객: 1 } },
      { label: '파티를 돕는 탱커·지원', pts: { 검사: 3, 악사: 3 } }
    ]},
    { q: '2. 주로 어떤 콘텐츠를 하나요?', opts: [
      { label: '혼자 AI 모드 24시간 사냥', pts: { 궁사: 3, 무도가: 1, 투사: 1 } },
      { label: '4인 던전 · 필드 보스', pts: { 검사: 3, 악사: 2 } },
      { label: 'PvP · 1:1 결투', pts: { 자객: 3, 검객: 2 } },
      { label: '시간제 던전 몰이 사냥', pts: { 무도가: 2, 투사: 3, 궁사: 1 } }
    ]},
    { q: '3. 내 플레이 스타일에 가까운 것은?', opts: [
      { label: '가장 안정적이고 편하게', pts: { 궁사: 2, 검사: 1 } },
      { label: '빠르게 이동·화려하게', pts: { 무도가: 2, 투사: 1 } },
      { label: '큰 숫자 · 치명타 손맛', pts: { 검객: 2, 자객: 2 } },
      { label: '팀의 생존을 책임지는 안정감', pts: { 검사: 2, 악사: 3 } }
    ]}
  ];
  function renderQuiz() {
    const box = $('#classQuiz');
    const picked = state.quiz.picks;
    box.innerHTML = `<h4>성향별 직업 찾기 퀴즈 (3문항)</h4>
      ${QUIZ.map((qq, qi) => `<div class="quiz-q"><p>${esc(qq.q)}</p><div class="quiz-opts">${qq.opts.map((o, oi) => `<button type="button" class="quiz-opt${picked[qi] === oi ? ' is-picked' : ''}" data-quiz-q="${qi}" data-quiz-o="${oi}" aria-pressed="${picked[qi] === oi}">${esc(o.label)}</button>`).join('')}</div></div>`).join('')}
      <div id="quizResult">${quizResultHTML()}</div>`;
    store.set(K.quiz, JSON.stringify(picked));
  }
  function quizResultHTML() {
    const picked = state.quiz.picks;
    if (picked.some((p) => p === null)) return '<p class="fine">세 문항을 모두 고르면 추천 직업이 나와요.</p>';
    const score = {};
    picked.forEach((oi, qi) => { const pts = QUIZ[qi].opts[oi].pts; Object.entries(pts).forEach(([k, v]) => { score[k] = (score[k] || 0) + v; }); });
    const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
    const top = ranked[0][0];
    const second = ranked[1] ? ranked[1][0] : null;
    const job = D.JOBS.find((j) => j.name === top);
    return `<div class="quiz-result">추천 직업: <b>${esc(top)}</b>${second ? ` <span class="muted">(차선: ${esc(second)})</span>` : ''}<br><span class="muted">${esc(job.weapon)} · ${esc(job.range)} · ${esc(job.role)} — ${esc(job.desc)}</span><br><button type="button" class="btn small primary" data-quiz-goto-sim style="margin-top:6px">⚔️ 숙련 시뮬에서 ${esc(top)} 찍어보기</button></div>`;
  }

  // 내정보 (엑셀 체크리스트) 백업 · 불러오기 — el-v14. JSON 문구 없이 xlsx 파일 하나로 오간다.
  function initInfoBackupTool() {
    const ex = $('#backupExport');
    if (ex) ex.addEventListener('click', () => collExportXlsx());
    const bf = $('#backupFile');
    if (bf) bf.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      e.target.value = '';
      collImportFile(f).then(() => { if (state.tab === 'tools') collRenderMsg(); });
    });
  }
  function hydrateFromStorage() {
    state.theme = store.get(K.theme, state.theme) === 'dark' ? 'dark' : 'light';
    applyTheme();
    state.questDone = new Set(store.json(K.quests, []));
    state.qextDone = new Set(store.json(K.qextDone, []));
    loadCodexDone();
    tsimReload();
    state.bosses = store.json(K.bosses, {}) || {};
    state.daily.store = store.json(K.daily, null);
    normalizeDaily(); saveDaily();
    loadTodo(); normalizeTodo();
    renderTodo();
    state.server = store.get(K.server, '') || '';
    state.notify = store.get(K.notify, '0') === '1';
    state.quiz.picks = store.json(K.quiz, [null, null, null]);
    if (!Array.isArray(state.quiz.picks) || state.quiz.picks.length !== 3) state.quiz.picks = [null, null, null];
    renderHomeServers();
    renderQuests();
    renderQuestOverall();
    if (qextRows) renderQext();
    if (state.tab === 'codex') codexShown(); else updateCodexProgress(cx.tab);
    renderChecklist();
    renderBossTracker();
    renderNotifyUI();
    renderQuiz();
    loadCompareFromStorage();
    updateCompare(false);
    updateSoya(); updateBundle();
    if (window.EL_SIM && window.EL_SIM.refresh) window.EL_SIM.refresh();
    mapHydrate();
    renderHomeServers();
    updateTickers();
  }

  // ════════════════════ el-v27: 실측 사냥터 A vs B & 24시간 물약값 계산기 (도구 → 계산기) ════════════════════
  const HUNT_AB_KEY = 'el_m_hunt_ab';
  // 기본 물약 단가 — 힐링 포션 3ml 실측 구매 385,764 G ÷ 4,538병 ≈ 85.01 G/병 (2027-01-02 인게임 실측)
  const HUNT_AB_EXAMPLE = {
    a: { name: '북서 대고원', min: 30, exp: 3536747, gald: 3022, pot: 61, price: 85 },
    b: { name: '중앙 웅덩이 지대', min: 15.83, exp: 2230668, gald: 1377, pot: 159, price: 85 },
    own: 6665
  };
  const HUNT_AB_IDS = {
    a: { name: 'habAName', min: 'habAMin', exp: 'habAExp', gald: 'habAGald', pot: 'habAPot', price: 'habAPrice' },
    b: { name: 'habBName', min: 'habBMin', exp: 'habBExp', gald: 'habBGald', pot: 'habBPot', price: 'habBPrice' }
  };
  const HUNT_AB_MAX = { min: 100000, int: 9999999999 };
  function huntAbMin(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.min(HUNT_AB_MAX.min, Math.round(n * 100) / 100);
  }
  function huntAbInt(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.min(HUNT_AB_MAX.int, Math.round(n));
  }
  function huntAbExample() {
    return { a: Object.assign({}, HUNT_AB_EXAMPLE.a), b: Object.assign({}, HUNT_AB_EXAMPLE.b), own: HUNT_AB_EXAMPLE.own };
  }
  function huntAbEmpty() {
    const side = () => ({ name: '', min: null, exp: null, gald: null, pot: null, price: null });
    return { a: side(), b: side(), own: null };
  }
  function huntAbSideFromRaw(raw, def) {
    const o = Object.assign({}, def);
    if (!raw || typeof raw !== 'object') return o;
    if (typeof raw.name === 'string') o.name = raw.name.slice(0, 24);
    if (Object.prototype.hasOwnProperty.call(raw, 'min')) o.min = huntAbMin(raw.min);
    ['exp', 'gald', 'pot', 'price'].forEach((k) => { if (Object.prototype.hasOwnProperty.call(raw, k)) o[k] = huntAbInt(raw[k]); });
    return o;
  }
  function readHuntAb() {
    const raw = store.json(HUNT_AB_KEY, null);
    if (!raw || typeof raw !== 'object' || !raw.a || !raw.b) return huntAbExample();
    return {
      a: huntAbSideFromRaw(raw.a, HUNT_AB_EXAMPLE.a),
      b: huntAbSideFromRaw(raw.b, HUNT_AB_EXAMPLE.b),
      own: Object.prototype.hasOwnProperty.call(raw, 'own') ? huntAbInt(raw.own) : null
    };
  }
  function huntAbFromDom() {
    const side = (key) => {
      const ids = HUNT_AB_IDS[key];
      const el = (id) => document.getElementById(id);
      const val = (id) => { const e = el(id); return e ? e.value : ''; };
      return {
        name: String(val(ids.name)).slice(0, 24),
        min: huntAbMin(val(ids.min)), exp: huntAbInt(val(ids.exp)), gald: huntAbInt(val(ids.gald)),
        pot: huntAbInt(val(ids.pot)), price: huntAbInt(val(ids.price))
      };
    };
    const ownEl = document.getElementById('habOwn');
    return { a: side('a'), b: side('b'), own: ownEl ? huntAbInt(ownEl.value) : null };
  }
  function huntAbSyncInputs() {
    const st = state.huntAb; if (!st) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v == null ? '' : String(v); };
    ['a', 'b'].forEach((key) => {
      const ids = HUNT_AB_IDS[key];
      set(ids.name, st[key].name || '');
      set(ids.min, st[key].min); set(ids.exp, st[key].exp); set(ids.gald, st[key].gald);
      set(ids.pot, st[key].pot); set(ids.price, st[key].price);
    });
    set('habOwn', st.own);
  }
  function huntAbCalcSide(side) {
    const min = side.min;
    if (!(min > 0)) return null;
    const exp = side.exp == null ? 0 : side.exp;
    const gald = side.gald == null ? 0 : side.gald;
    const pot = side.pot == null ? 0 : side.pot;
    const price = side.price == null ? 0 : side.price;
    const perMin = { exp: exp / min, gald: gald / min, pot: pot / min };
    const perHour = { exp: perMin.exp * 60, gald: perMin.gald * 60, pot: perMin.pot * 60 };
    const secPerPot = pot > 0 ? (min * 60) / pot : null;
    const potionCostHour = perHour.pot * price;
    const netHour = perHour.gald - potionCostHour;
    return {
      min, exp, gald, pot, price, perMin, perHour, secPerPot, potionCostHour, netHour,
      h24: { pot: perHour.pot * 24, cost: potionCostHour * 24, gald: perHour.gald * 24, net: netHour * 24 },
      h48: { pot: perHour.pot * 48, cost: potionCostHour * 48, gald: perHour.gald * 48, net: netHour * 48 }
    };
  }
  function updateHuntAb(save) {
    const st = state.huntAb;
    const box = $('#toolHuntAb'); if (!box || !st) return;
    if (save) store.set(HUNT_AB_KEY, JSON.stringify(st));
    const A = huntAbCalcSide(st.a), Bc = huntAbCalcSide(st.b);
    const nameA = String(st.a.name || '').trim();
    const nameB = String(st.b.name || '').trim();
    // el-v28: 이름을 비워 fallback 이름을 쓸 때 「사냥터 A · 사냥터 A」로 겹치지 않게
    const labelA = nameA ? `사냥터 A · ${nameA}` : '사냥터 A';
    const labelB = nameB ? `사냥터 B · ${nameB}` : '사냥터 B';
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    setTxt('habHeadA', labelA);
    setTxt('habHeadB', labelB);
    const body = $('#habTableBody'), winners = $('#habWinners'), msg = $('#habMsg'), wrap = $('#habTableWrap');
    if (!A || !Bc) {
      if (winners) winners.innerHTML = '';
      if (body) body.innerHTML = '';
      if (wrap) wrap.hidden = true;
      if (msg) { msg.hidden = false; msg.textContent = '사냥터 A · B의 측정 시간(분)을 0보다 크게 입력하면 시간당 효율과 24시간 · 48시간 물약값을 비교해 드려요.'; }
      return;
    }
    if (msg) { msg.hidden = true; msg.textContent = ''; }
    if (wrap) wrap.hidden = false;
    const f0 = (v) => fmtNum(Math.round(v));
    const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
    const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
    const g = (v) => `${fmtNum(Math.round(v))} G`;
    const EPS = 1e-9;
    const cmpHigh = (x, y) => (Math.abs(x - y) <= EPS ? 0 : (x > y ? 1 : -1));
    const wExp = cmpHigh(A.perHour.exp, Bc.perHour.exp);
    const effA = A.pot <= 0 ? Infinity : A.secPerPot;
    const effB = Bc.pot <= 0 ? Infinity : Bc.secPerPot;
    const wPot = (effA === effB) ? 0 : (effA > effB ? 1 : -1);
    const wNet = cmpHigh(A.h24.net, Bc.h24.net);
    const winName = (w) => (w > 0 ? labelA : (w < 0 ? labelB : '무승부'));
    const edge = (w) => (w > 0 ? '<span class="hab-edge is-a">A 우세</span>' : (w < 0 ? '<span class="hab-edge is-b">B 우세</span>' : '<span class="hab-edge is-tie">무승부</span>'));
    const secTxt = (c) => (c.secPerPot == null ? '—' : `${f1(c.secPerPot)}초`);
    const own = st.own;
    const ownTxt = (c) => {
      if (own == null) return '—';
      if (c.perHour.pot <= 0) return '물약 소모 없음';
      const h = own / c.perHour.pot;
      return `${f1(h)}시간 (약 ${f1(h / 24)}일)`;
    };
    if (winners) {
      winners.innerHTML = `
        <div class="hab-win" data-hab-win="exp"><span class="hab-win-k">시간당 경험치 우세</span><b class="hab-win-v">${esc(winName(wExp))}</b><small>${f0(A.perHour.exp)} vs ${f0(Bc.perHour.exp)} /시간</small></div>
        <div class="hab-win" data-hab-win="pot"><span class="hab-win-k">물약 효율 우세 (1병당 평균 초)</span><b class="hab-win-v">${esc(winName(wPot))}</b><small>${secTxt(A)} vs ${secTxt(Bc)} · 시간당 ${f0(A.perHour.pot)}병 vs ${f0(Bc.perHour.pot)}병</small></div>
        <div class="hab-win" data-hab-win="net"><span class="hab-win-k">24시간 순수익 우세</span><b class="hab-win-v">${esc(winName(wNet))}</b><small>${g(A.h24.net)} vs ${g(Bc.h24.net)}</small></div>`;
    }
    const rows = [
      { k: 'exp', l: '시간당 경험치', a: f0(A.perHour.exp), b: f0(Bc.perHour.exp), e: edge(wExp) },
      { k: 'gald', l: '시간당 갈리드', a: g(A.perHour.gald), b: g(Bc.perHour.gald), e: '' },
      { k: 'potmin', l: '분당 물약', a: `${f2(A.perMin.pot)}병`, b: `${f2(Bc.perMin.pot)}병`, e: '' },
      { k: 'pothour', l: '시간당 물약', a: `${f0(A.perHour.pot)}병`, b: `${f0(Bc.perHour.pot)}병`, e: edge(wPot) },
      { k: 'potsec', l: '1병당 평균 초 (간격)', a: secTxt(A), b: secTxt(Bc), e: '' },
      { k: 'own', l: `보유 물약${own == null ? '' : ` (${fmtNum(own)}개)`} 지속 가능 시간`, a: ownTxt(A), b: ownTxt(Bc), e: '' },
      { k: 'h24pot', l: '24시간 예상 물약', a: `${f0(A.h24.pot)}병`, b: `${f0(Bc.h24.pot)}병`, e: '' },
      { k: 'h24cost', l: '24시간 물약값', a: g(A.h24.cost), b: g(Bc.h24.cost), e: '' },
      { k: 'h24gald', l: '24시간 예상 획득 갈리드', a: g(A.h24.gald), b: g(Bc.h24.gald), e: '' },
      { k: 'h24net', l: '24시간 순수익 (획득 − 물약값)', a: g(A.h24.net), b: g(Bc.h24.net), e: edge(wNet) },
      { k: 'h48pot', l: '48시간 예상 물약', a: `${f0(A.h48.pot)}병`, b: `${f0(Bc.h48.pot)}병`, e: '' },
      { k: 'h48cost', l: '48시간 물약값', a: g(A.h48.cost), b: g(Bc.h48.cost), e: '' },
      { k: 'h48gald', l: '48시간 예상 획득 갈리드', a: g(A.h48.gald), b: g(Bc.h48.gald), e: '' },
      { k: 'h48net', l: '48시간 순수익 (획득 − 물약값)', a: g(A.h48.net), b: g(Bc.h48.net), e: '' }
    ];
    if (body) {
      body.innerHTML = rows.map((r) => `<tr data-hab-row="${r.k}"><td class="hab-rowlab">${r.l}</td><td class="hab-val is-a">${r.a}</td><td class="hab-val is-b">${r.b}</td><td class="hab-edge-cell">${r.e || '<span class="hab-edge is-none">—</span>'}</td></tr>`).join('');
    }
  }
  function initHuntAb() {
    const box = $('#toolHuntAb'); if (!box) return;
    if (!state.huntAb) state.huntAb = readHuntAb();
    huntAbSyncInputs();
    updateHuntAb(true);
    box.addEventListener('input', (e) => {
      const t = e.target; if (!t || !t.id || t.id === 'habExample' || t.id === 'habReset') return;
      state.huntAb = huntAbFromDom();
      updateHuntAb(true);
    });
    box.addEventListener('click', (e) => {
      if (e.target.closest('#habExample')) {
        state.huntAb = huntAbExample();
        huntAbSyncInputs();
        updateHuntAb(true);
        toast('📋 오늘 실측 예시(북서 대고원 · 중앙 웅덩이 지대)를 채웠어요');
        return;
      }
      if (e.target.closest('#habReset')) {
        state.huntAb = huntAbEmpty();
        huntAbSyncInputs();
        updateHuntAb(true);
      }
    });
  }

  // 도구 초기화
  function initTools() {
    updateSoya(); updateBundle(); loadCompareFromStorage(); updateCompare(false);
    ['soyaPrice', 'soyaQty', 'soyaGoal'].forEach((id) => $('#' + id).addEventListener('input', updateSoya));
    ['bunAPrice', 'bunACount', 'bunBPrice', 'bunBCount'].forEach((id) => $('#' + id).addEventListener('input', updateBundle));
    ['cmpAName', 'cmpABase', 'cmpAStep', 'cmpAPer', 'cmpAExtra', 'cmpBName', 'cmpBBase', 'cmpBStep', 'cmpBPer', 'cmpBExtra'].forEach((id) => {
      $('#' + id).addEventListener('input', () => updateCompare(true));
    });
    $('#cmpImportBtn').addEventListener('click', () => applyCompareImport($('#cmpImport').value));
    renderJobs();
    state.quiz.picks = (() => { const p = store.json(K.quiz, [null, null, null]); return Array.isArray(p) && p.length === 3 ? p : [null, null, null]; })();
    renderQuiz();
    $('#classQuiz').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.quizQ != null) {
        state.quiz.picks[+b.dataset.quizQ] = +b.dataset.quizO;
        renderQuiz();
        return;
      }
      if (b.hasAttribute('data-quiz-goto-sim')) {
        const res = $('#quizResult .quiz-result b');
        const job = res ? res.textContent.trim() : '';
        switchTab('sim');
        if (job && window.EL_SIM) {
          const st = window.EL_SIM.getState();
          st.job = job;
          st.b = st.b || {};
          if (!st.b[job]) st.b[job] = Array(12).fill(0);
          window.EL_SIM.applyState(st);
        }
      }
    });
    $('#faqList').innerHTML = D.FAQ.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><div class="faq-a">${esc(f.a)}</div></details>`).join('');
    initInfoBackupTool();
    const tsub = $('#toolsSubtabs');
    if (tsub) tsub.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tools-pane]');
      if (b) showToolsPane(b.dataset.toolsPane);
    });
    initHuntAb();
  }

  // ════════════════════ 전역 이벤트 ════════════════════
  function initGlobal() {
    $('#themeToggle').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); });
    $$('#mainTabs .tab-btn, #bottomBar .bbtn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    // 복사 버튼 위임
    document.addEventListener('click', (e) => {
      const c = e.target.closest('[data-copy]');
      if (c) {
        const original = c.textContent;
        copyText(c.dataset.copy);
        if (c.classList.contains('btn')) {
          c.classList.add('copied'); c.textContent = '복사됨 ✓';
          setTimeout(() => { c.classList.remove('copied'); c.textContent = original; }, 1300);
        }
      }
    });
    // 홈 위젯 / 바로가기 위임
    $('#homeHero').addEventListener('click', () => {});
    document.addEventListener('click', (e) => {
      const tj = e.target.closest('[data-tips-jump]');
      if (tj) {
        const tid = tj.dataset.tipsJump;
        switchTab('tips');
        if (tid && window.EL_TIPS && window.EL_TIPS.open) window.EL_TIPS.open(tid);
        if (tid) setUrlHash('#tips=' + encodeURIComponent(tid)); else syncTabHash('tips');
        return;
      }
      const q = e.target.closest('[data-quick-tab]');
      if (q) {
        if (q.dataset.quickCodex) {
          cx.tab = q.dataset.quickCodex; cx.q = ''; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
          renderCodexSubtabs();
        }
        switchTab(q.dataset.quickTab);
        if (q.dataset.quickAnchor) {
          const el = document.getElementById(q.dataset.quickAnchor);
          if (el) {
            if (q.dataset.quickTab === 'tools') { const pn = toolsPaneOf(el); if (pn) showToolsPane(pn, true); }
            setUrlHash('#' + q.dataset.quickAnchor);
            if (el.scrollIntoView) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30);
          }
        }
        return;
      }
      const bj = e.target.closest('[data-boss-jump]');
      if (bj) {
        const b = D.BOSSES.find((x) => x.id === bj.dataset.bossJump);
        if (b) openMap(b.world, 'boss-' + b.id);
        return;
      }
      const nt = e.target.closest('[data-notice]');
      if (nt) {
        const item = nt.closest('.notice-item');
        const det = item ? item.querySelector('.notice-detail') : null;
        if (det) {
          const open = det.hidden;
          det.hidden = !open;
          nt.setAttribute('aria-expanded', open ? 'true' : 'false');
          item.classList.toggle('is-open', open);
        }
        return;
      }
      const bq = e.target.closest('[data-board-quest]');
      if (bq) { gotoQuestCard(bq.dataset.boardQuest); return; }
      const th = e.target.closest('[data-thumb-world]');
      if (th) { openMap(th.dataset.thumbWorld, null); return; }
    });
    $('#homeServers').addEventListener('change', (e) => {
      const sel = e.target.closest('#homeServer');
      if (!sel) return;
      state.server = sel.value || '';
      store.set(K.server, state.server);
      if (state.server) toast(`내 서버를 "${state.server}"서버로 저장했어요`);
    });
    // ── 탭 게시판 (퀘스트 | 쿠폰 | 공략) ──
    const boardTabs = $('#boardTabs');
    if (boardTabs) boardTabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bb]');
      if (!b) return;
      $$('#boardTabs .bb-tab').forEach((t) => { const on = t === b; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
      $$('[data-bb-pane]').forEach((pn) => { pn.hidden = pn.dataset.bbPane !== b.dataset.bb; });
    });
    // ── 홈 내 투력 입력 ↔ 지도(el_m_map.cp) 동기화 ──
    const homeCpEl = $('#homeCp');
    if (homeCpEl) {
      const readCp = () => { const raw = homeCpEl.value.trim(); return raw === '' ? null : Math.max(0, parseInt(raw, 10) || 0); };
      const applyHomeCp = (announce) => {
        state.map.cp = readCp();
        saveMapState();
        if (mapCpEl) mapCpEl.value = state.map.cp == null ? '' : state.map.cp;
        renderMapMarks(); renderMapList(); updateMapBest(); refreshMapCard();
        const st = $('#homeCpState');
        if (st) st.textContent = state.map.cp == null ? '아직 저장된 투력이 없어요.' : `저장된 내 투력: ${fmtNum(state.map.cp)} · 지도 사냥터에 권장 투력과 비교해 표시돼요.`;
        if (announce) toast(state.map.cp == null ? '내 투력을 비웠어요' : `💪 내 투력 ${fmtNum(state.map.cp)} · 지도 권장 투력 비교 표시를 저장했어요`);
      };
      homeCpEl.addEventListener('input', () => applyHomeCp(false));
      homeCpEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyHomeCp(true); } });
      const saveBtn = $('#homeCpSave');
      if (saveBtn) saveBtn.addEventListener('click', () => applyHomeCp(true));
    }
    // ── 통합 검색 박스 (퀘스트 | 아이템 | 공략) ──
    const hForm = $('#homeSearchForm');
    if (hForm) hForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#homeSearch');
      const q = inp ? inp.value.trim() : '';
      const checked = document.querySelector('input[name="sbTarget"]:checked');
      const target = checked ? checked.value : 'quests';
      if (target === 'quests') {
        switchTab('quests');
        const sEl = $('#questSearch');
        if (sEl) { sEl.value = q; sEl.dispatchEvent(new Event('input', { bubbles: true })); }
        toast(q ? `📜 퀘스트에서 "${q}" 검색 결과를 보여드려요` : '📜 퀘스트 검색기로 이동했어요');
      } else if (target === 'items') {
        cx.tab = 'items'; cx.q = q; cx.f1 = ''; cx.f2 = ''; cx.page = 0;
        renderCodexSubtabs();
        switchTab('codex');
        if (q) {
          const s = $('#codexSearch');
          if (s) { s.value = q; s.dispatchEvent(new Event('input', { bubbles: true })); }
          toast(`📚 도감 → 아이템에서 "${q}" 검색 결과를 보여드려요`);
        } else toast('📚 도감으로 이동했어요');
      } else {
        switchTab('tools');
        showToolsPane('guide', true);
        setTimeout(() => { const el = $('#toolFaq'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
        toast('📖 공식 가이드 · FAQ로 이동했어요');
      }
    });
    // 쿠폰 D-day 주기 갱신
    setInterval(() => {
      $$('[data-dday]').forEach((el) => {
        const dd = dday(el.dataset.dday);
        el.textContent = dd.text; el.classList.toggle('soon', dd.soon);
      });
    }, 60000);
  }

  // ════════════════════ 초기화 ════════════════════
  function init() {
    applyTheme();
    // el-v28: 해시 기반 진입은 init 끝에서 applyHash 가 처리
    renderHomeHero();
    renderNoticeBoard();
    renderHomeBoard();
    renderHomeBossMini();
    renderHomeCoupons();
    renderHomeServers();
    renderHomeQuick();
    renderRailOfficial();
    initMap();
    renderHomeCp();
    initQuests();
    initCodex();
    initGuildResearch();
    initDaily();
    initTools();
    initGlobal();
    updateTickers();
    setInterval(updateTickers, 1000);
    applyHash(location.hash || '');
    window.addEventListener('hashchange', () => {
      const h = location.hash || '';
      if (h.indexOf('#sim=') === 0) { switchTab('sim', { noScroll: true }); return; }
      applyHash(h);
    });
  }

  window.EL_APP = { toast, switchTab, openMap, copyText, openCodex, openTabletSim, openResearchSim, ensureTabletSim: () => { ensureTabletSim(false); }, ensureGuildSim: () => { ensureGuildSim(false); }, openTools, showToolsPane, syncTipsHash, setUrlHash };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 서비스 워커 (오프라인 캐시 · 실패해도 조용히)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
})();
