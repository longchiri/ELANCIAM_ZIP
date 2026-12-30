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
    map: 'el_m_map', mapDone: 'el_m_mapdone'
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
    quests: { filter: 'all', query: '' },
    questDone: new Set(store.json(K.quests, [])),
    map: { view: 'world', cp: null, pins: [], off: [], selected: null },
    mapDone: new Set(store.json(K.mapDone, [])),
    daily: { coreOnly: false, store: store.json(K.daily, null) },
    bosses: store.json(K.bosses, {}) || {},
    server: store.get(K.server, '') || '',
    notify: store.get(K.notify, '0') === '1',
    quiz: { picks: [null, null, null] }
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
      btn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', state.theme === 'dark' ? '라이트(양피지) 모드로 전환' : '다크(밤) 모드로 전환');
      btn.title = state.theme === 'dark' ? '양피지 테마로' : '밤 테마로';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#141c10' : '#1d1f18');
    store.set(K.theme, state.theme);
  }

  // ── 탭 라우팅 ──
  function switchTab(tab, opts = {}) {
    const valid = ['home', 'map', 'quests', 'daily', 'sim', 'tools'];
    if (!valid.includes(tab)) tab = 'home';
    state.tab = tab;
    $$('.tab-panel').forEach((p) => { const on = p.id === 'tab-' + tab; p.hidden = !on; p.classList.toggle('is-active', on); });
    $$('#mainTabs .tab-btn, #bottomBar .bbtn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    if (tab === 'map') mapShown();
    if (!opts.noScroll) window.scrollTo({ top: 0, behavior: 'auto' });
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

  // ── 히어로 배너 (햇살 가득한 숲 그라데이션 · 100% 자작 SVG) ──
  function renderHomeHero() {
    const hero = $('#homeHero');
    if (!hero) return;
    hero.innerHTML = `
    <div class="hero-banner">
      <div class="hero-bg" aria-hidden="true">
        <svg viewBox="0 0 1180 270" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#e8f690"/><stop offset=".22" stop-color="#a9da50"/>
              <stop offset=".48" stop-color="#6eb42d"/><stop offset=".78" stop-color="#4a8522"/><stop offset="1" stop-color="#2d5816"/>
            </linearGradient>
            <radialGradient id="hSun" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="#fffde2" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe98f" stop-opacity=".72"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="hShade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#15360a" stop-opacity=".74"/><stop offset=".42" stop-color="#1c4510" stop-opacity=".32"/><stop offset=".74" stop-color="#1c4510" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="hHill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd044"/><stop offset="1" stop-color="#5aa52a"/></linearGradient>
            <linearGradient id="hHill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ea82c"/><stop offset="1" stop-color="#2f6518"/></linearGradient>
            <linearGradient id="hGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5a15"/><stop offset="1" stop-color="#1b3d0c"/></linearGradient>
            <g id="hTree"><path d="M0 -44 L13 -22 L7 -22 L18 -2 L8 -2 L20 18 L-20 18 L-8 -2 L-18 -2 L-7 -22 L-13 -22 Z"/></g>
            <g id="hLeaf"><path d="M0 0 C14 -18 34 -18 46 0 C34 18 14 18 0 0 Z"/></g>
          </defs>
          <rect width="1180" height="270" fill="url(#hSky)"/>
          <circle cx="892" cy="58" r="172" fill="url(#hSun)"/>
          <circle cx="892" cy="58" r="32" fill="#fffbe2" opacity=".95"/>
          <g fill="#fffde0" opacity=".15">
            <path d="M892 58 L560 270 L668 270 Z"/><path d="M892 58 L716 270 L786 270 Z"/><path d="M892 58 L1010 270 L1070 270 Z"/>
          </g>
          <path d="M0 176 L110 122 L205 166 L320 104 L432 170 L540 118 L654 172 L770 110 L886 168 L992 124 L1094 166 L1180 132 V270 H0 Z" fill="#9ad553" opacity=".45"/>
          <path d="M0 206 Q130 158 290 198 T588 196 T880 190 T1180 202 V270 H0 Z" fill="url(#hHill1)" opacity=".8"/>
          <g fill="#3c7a1f">
            <use href="#hTree" transform="translate(26 216) scale(1.15)"/><use href="#hTree" transform="translate(62 224) scale(.9)"/>
            <use href="#hTree" transform="translate(108 214) scale(1.05)"/><use href="#hTree" transform="translate(168 226) scale(.8)"/>
            <use href="#hTree" transform="translate(236 220) scale(1)"/><use href="#hTree" transform="translate(300 226) scale(.85)"/>
            <use href="#hTree" transform="translate(372 216) scale(1.1)"/><use href="#hTree" transform="translate(452 224) scale(.9)"/>
            <use href="#hTree" transform="translate(530 218) scale(1)"/><use href="#hTree" transform="translate(604 226) scale(.8)"/>
            <use href="#hTree" transform="translate(690 216) scale(1.05)"/><use href="#hTree" transform="translate(762 224) scale(.9)"/>
            <use href="#hTree" transform="translate(838 220) scale(.95)"/><use href="#hTree" transform="translate(1108 218) scale(1.05)"/>
            <use href="#hTree" transform="translate(1160 224) scale(.9)"/>
          </g>
          <g fill="#2c6116">
            <use href="#hTree" transform="translate(10 232) scale(1)"/><use href="#hTree" transform="translate(88 236) scale(.8)"/>
            <use href="#hTree" transform="translate(140 232) scale(1.05)"/><use href="#hTree" transform="translate(212 238) scale(.85)"/>
            <use href="#hTree" transform="translate(280 234) scale(1)"/><use href="#hTree" transform="translate(346 238) scale(.8)"/>
            <use href="#hTree" transform="translate(420 234) scale(1)"/><use href="#hTree" transform="translate(496 238) scale(.85)"/>
            <use href="#hTree" transform="translate(574 234) scale(1)"/><use href="#hTree" transform="translate(650 238) scale(.8)"/>
            <use href="#hTree" transform="translate(730 234) scale(1)"/><use href="#hTree" transform="translate(806 238) scale(.8)"/>
            <use href="#hTree" transform="translate(1038 236) scale(.85)"/><use href="#hTree" transform="translate(1130 234) scale(1)"/>
          </g>
          <g transform="translate(930 108)">
            <path d="M-150 90 Q-60 40 40 52 Q130 62 190 90 Z" fill="#3c7a1f"/>
            <path d="M-22 88 V44 h20 v-8 h14 v8 h20 v-10 h14 v10 h20 v-8 h14 v8 h20 V88 Z" fill="#ece4bd"/>
            <path d="M-22 88 V44 h20 v-8 h14 v8 h20 v-10 h14 v10 h20 v-8 h14 v8 h20 V88" fill="none" stroke="#8f7a42" stroke-width="1.6"/>
            <rect x="-52" y="30" width="26" height="58" fill="#e3d9ab" stroke="#8f7a42" stroke-width="1.6"/>
            <path d="M-58 30 L-39 6 L-20 30 Z" fill="#b4482b"/>
            <line x1="-39" y1="6" x2="-39" y2="-12" stroke="#6b4a1c" stroke-width="2"/><path d="M-39 -12 L-22 -7 L-39 -2 Z" fill="#ffd35c"/>
            <rect x="28" y="18" width="30" height="70" fill="#e3d9ab" stroke="#8f7a42" stroke-width="1.6"/>
            <path d="M21 18 L43 -10 L65 18 Z" fill="#b4482b"/>
            <line x1="43" y1="-10" x2="43" y2="-28" stroke="#6b4a1c" stroke-width="2"/><path d="M43 -28 L60 -23 L43 -18 Z" fill="#ffd35c"/>
            <rect x="-6" y="8" width="16" height="34" fill="#efe7c4" stroke="#8f7a42" stroke-width="1.4"/>
            <path d="M-11 8 L2 -16 L15 8 Z" fill="#c2552f"/>
            <line x1="2" y1="-16" x2="2" y2="-32" stroke="#6b4a1c" stroke-width="2"/><path d="M2 -32 L17 -27 L2 -22 Z" fill="#ffd35c"/>
            <g fill="#6b5a2a"><rect x="-46" y="44" width="6" height="12" rx="3"/><rect x="-33" y="44" width="6" height="12" rx="3"/><rect x="36" y="34" width="6" height="12" rx="3"/><rect x="46" y="34" width="6" height="12" rx="3"/><rect x="-2" y="56" width="8" height="14" rx="4"/></g>
          </g>
          <path d="M0 232 Q150 216 300 230 T600 228 T900 226 T1180 232 V270 H0 Z" fill="url(#hHill2)"/>
          <path d="M0 270 L0 260 L11 266 L11 257 L25 266 L25 263 L42 266 L42 256 L53 266 L53 262 L67 266 L67 251 L84 266 L84 261 L95 266 L95 254 L109 266 L109 260 L126 266 L126 253 L137 266 L137 255 L151 266 L151 252 L168 266 L168 258 L179 266 L179 264 L193 266 L193 257 L210 266 L210 259 L221 266 L221 256 L235 266 L235 262 L252 266 L252 255 L263 266 L263 261 L277 266 L277 250 L294 266 L294 260 L305 266 L305 253 L319 266 L319 259 L336 266 L336 252 L347 266 L347 254 L361 266 L361 264 L378 266 L378 257 L389 266 L389 263 L403 266 L403 256 L420 266 L420 258 L431 266 L431 255 L445 266 L445 261 L462 266 L462 254 L473 266 L473 260 L487 266 L487 249 L504 266 L504 259 L515 266 L515 252 L529 266 L529 258 L546 266 L546 264 L557 266 L557 253 L571 266 L571 263 L588 266 L588 256 L599 266 L599 262 L613 266 L613 255 L630 266 L630 257 L641 266 L641 254 L655 266 L655 260 L672 266 L672 253 L683 266 L683 259 L697 266 L697 248 L714 266 L714 258 L725 266 L725 264 L739 266 L739 257 L756 266 L756 263 L767 266 L767 252 L781 266 L781 262 L798 266 L798 255 L809 266 L809 261 L823 266 L823 254 L840 266 L840 256 L851 266 L851 253 L865 266 L865 259 L882 266 L882 252 L893 266 L893 258 L907 266 L907 260 L924 266 L924 257 L935 266 L935 263 L949 266 L949 256 L966 266 L966 262 L977 266 L977 251 L991 266 L991 261 L1008 266 L1008 254 L1019 266 L1019 260 L1033 266 L1033 253 L1050 266 L1050 255 L1061 266 L1061 252 L1075 266 L1075 258 L1092 266 L1092 264 L1103 266 L1103 257 L1117 266 L1117 259 L1134 266 L1134 256 L1145 266 L1145 262 L1159 266 L1159 255 L1176 266 L1176 261 L1187 266 L1180 268 L1180 270 Z" fill="url(#hGrass)"/>
          <g fill="#2f6a18" opacity=".9">
            <use href="#hLeaf" transform="translate(-20 -8) rotate(32) scale(3.2)"/><use href="#hLeaf" transform="translate(60 -30) rotate(58) scale(2.4)"/>
            <use href="#hLeaf" transform="translate(150 -44) rotate(36) scale(1.9)"/><use href="#hLeaf" transform="translate(1180 -10) rotate(148) scale(3.2)"/>
            <use href="#hLeaf" transform="translate(1110 -34) rotate(122) scale(2.3)"/><use href="#hLeaf" transform="translate(1030 -46) rotate(146) scale(1.8)"/>
          </g>
          <g fill="#8fd63f" opacity=".55"><use href="#hLeaf" transform="translate(20 8) rotate(24) scale(1.6)"/><use href="#hLeaf" transform="translate(1150 10) rotate(154) scale(1.6)"/></g>
          <g fill="#fffbd0" opacity=".55"><circle cx="236" cy="58" r="2"/><circle cx="410" cy="36" r="1.5"/><circle cx="706" cy="50" r="2"/><circle cx="622" cy="96" r="1.3"/><circle cx="1012" cy="78" r="1.7"/><circle cx="520" cy="70" r="1.2"/></g>
          <rect width="1180" height="270" fill="url(#hShade)"/>
        </svg>
      </div>
      <div class="hero-content">
        <div class="hero-start-box">
          <button type="button" class="hero-start" data-quick-tab="sim" aria-label="숙련 시뮬레이터 시작하기 — START">
            <span class="hs-ring"><span class="hs-core">START<small>시작하기</small></span></span>
          </button>
          <span class="hs-cap">시뮬 열기</span>
        </div>
        <div class="hero-copy">
          <p class="hero-kicker">CLASSIC FANTASY PORTAL · UNOFFICIAL FAN GUIDE</p>
          <h2 class="hero-title">동서양이 만난 판타지 월드<br><span>· 일랜시아</span> 모바일</h2>
          <p class="hero-sub">v1.2.6 — 세 번째 대륙 <b>세르니카</b> 오픈. 3대륙 실제 지도, 히든·쪽지 39건, 직업 숙련 시뮬레이터, 하루 숙제와 소야 계산기까지 한곳에.</p>
          <div class="hero-badges">
            <span class="hero-badge gold">v1.2.6 · 2026-12-29 세르니카</span>
            <span class="hero-badge">필드 보스 10종</span>
            <span class="hero-badge">숨은 퀘스트 39건</span>
            <span class="hero-badge">6월드 24서버</span>
          </div>
        </div>
      </div>
      <div class="hero-ribbon"><span>🏰 CLASSIC PORTAL · OFFLINE-FIRST · ZERO LOGIN</span><span>기준 v1.2.6 · 최종 확인 2026-12-30</span></div>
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
      { t: '소야 5% 수수료 계산 — 실수령액 · 등록가 역산', s: '도구·계산기', tab: 'tools', anchor: 'toolSoya' },
      { t: '묶음 상품 개당 단가 A vs B 비교', s: '도구·계산기', tab: 'tools', anchor: 'toolBundle' },
      { t: '채광 광맥 6곳 · 낚시터 22곳 정리', s: '도구·계산기', tab: 'tools', anchor: 'toolGather' },
      { t: '전투 7직업 · 생활 8직업 도감 + 성향별 직업 찾기', s: '도구·계산기', tab: 'tools', anchor: 'toolJobs' },
      { t: '초보 FAQ — 막타 · 생제 · 루카 · AI 모드 · 인연 · 그레이드', s: '공식 가이드', tab: 'tools', anchor: 'toolFaq' }
    ];
    gBox.innerHTML = guides.map((g) => `<button type="button" class="bb-row" data-quick-tab="${g.tab}" data-quick-anchor="${g.anchor}"><span class="bb-dot"></span><span class="bb-text">${esc(g.t)}<small>${esc(g.s)}</small></span><span class="bb-meta">열기 ›</span></button>`).join('');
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
        <button type="button" class="btn primary" data-copy="${esc(c.code)}">📋 코드 복사</button>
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
      <h3>🎟️ 유효 쿠폰</h3>
      <span class="paper-badge">확인 2026-12-30</span>
    </div>
    <div class="coupon-stack">${D.COUPONS.map((c) => couponHTML(c, false)).join('')}</div>
    <p class="coupon-warn">⚠️ 출처 불명 블로그 코드와 기한이 지난 출시 쿠폰은 모두 제외했어요. 공식 게임 허브(<a href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener">hub.el.gameduo.net/ko</a>)의 <b>코드 교환</b>에 입력하고, 받을 서버·캐릭터를 정확히 고르세요.</p>`;
  }

  // ── 왼쪽 레일: 내 서버(6월드 × 4서버 = 24칩) ──
  function renderHomeServers() {
    const el = $('#homeServers');
    if (!el) return;
    el.innerHTML = `<div class="srv-mini" role="group" aria-label="내 서버 선택 — 6월드 × 4서버">
      ${D.WORLDS.map((w) => `
        <div class="srv-world" data-world-box="${esc(w.id)}">
          <div class="srv-world-name"><b>${esc(w.name)}</b>${w.id === 'ktuga' ? '<span class="world-tag-new">NEW</span>' : `<small>${esc(w.note)}</small>`}</div>
          <div class="server-chips">
            ${[1, 2, 3, 4].map((n) => { const id = `${w.name} ${n}`; return `<button type="button" class="server-chip${state.server === id ? ' mine' : ''}" data-server="${esc(id)}" title="${esc(id)} 서버">${esc(w.name)} ${n}</button>`; }).join('')}
          </div>
        </div>`).join('')}
    </div>
    <p class="paper-foot">6월드 × 4서버 = 24개 · <b>크투가</b>는 12/8 오픈 신규 월드. 점검·혼잡도는 공식 카카오 채널·게임 허브 공지가 우선이에요. 생성 제한(생제)은 서버 단위로 걸려요.</p>`;
  }

  function renderHomeQuick() {
    const el = $('#homeQuick');
    if (!el) return;
    const tiles = [
      { ico: '🗺️', label: '3대륙 실제 지도', sub: '사냥터 · 보스 · 퀘스트 핀', tab: 'map' },
      { ico: '📜', label: '퀘스트 검색기', sub: '쪽지·히든·시간·해금', tab: 'quests' },
      { ico: '📋', label: '하루 숙제 체크', sub: '초기화 카운트다운', tab: 'daily' },
      { ico: '⚔️', label: '숙련 시뮬레이터', sub: '7직업 × 12숙련', tab: 'sim' },
      { ico: '💰', label: '소야 수수료 계산', sub: '5% · 묶음 단가', tab: 'tools', anchor: 'toolSoya' },
      { ico: '⛏️', label: '채광 · 낚시 가이드', sub: '광맥 6 · 낚시터 22', tab: 'tools', anchor: 'toolGather' },
      { ico: '🛡️', label: '직업 도감 · 성향 퀴즈', sub: '전투 7 · 생활 8', tab: 'tools', anchor: 'toolJobs' },
      { ico: '💾', label: '백업 · 복원', sub: 'PC↔모바일 JSON', tab: 'tools', anchor: 'toolBackup' }
    ];
    el.innerHTML = `<div class="card quick-card"><h3 class="card-title">⚡ 바로가기</h3><div class="quick-grid">${tiles.map((t) => `<button type="button" class="quick-tile" data-quick-tab="${t.tab}"${t.anchor ? ` data-quick-anchor="${t.anchor}"` : ''}><span class="qi">${t.ico}</span><span>${t.label}<small>${t.sub}</small></span></button>`).join('')}</div></div>`;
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

  function renderTickerBossQuick() {
    const el = $('#bossQuick');
    if (!el) return;
    el.innerHTML = D.BOSSES.map((b) => `<button type="button" class="ticker-boss-chip${b.cycleH ? '' : ' new'}" data-boss-jump="${esc(b.id)}" title="${esc(WORLD_NAME[b.world])} · ${esc(b.zone)} · ${esc(b.schedule)}">${esc(b.name)}</button>`).join('');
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
      mapBest.textContent = '💪 내 투력을 입력하면 맞는 사냥터를 알려드려요';
      return;
    }
    const hunts = basePins().filter((p) => p.k === 'h' && p.v != null);
    const fit = hunts.filter((p) => p.v <= state.map.cp).sort((a, b) => b.v - a.v);
    if (fit.length) {
      const b = fit[0];
      mapBest.innerHTML = `🎯 맞는 곳: <b>${esc(b.n)}</b> <small>(${esc(CNAME[b.c])} · 권장 투력 ${fmtNum(b.v)})</small>`;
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
      mapList.innerHTML = '<p class="map-list-empty">🔎 맞는 항목이 없어요. 다른 말로 찾아보거나 위 종류 버튼을 켜 보세요.</p>';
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
      else if (isHi(p)) parts.push(`<p class="cp-warn">⚠️ 권장 투력 ${fmtNum(p.v)} — 내 투력보다 ${fmtNum(p.v - state.map.cp)} 높아요.</p>`);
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
    } else if (p.k === 'i') {
      if (p.h) parts.push(`<p>${esc(p.h)}</p>`);
      if (p.note) parts.push(`<p class="muted">${esc(p.note)}</p>`);
    } else if (p.k === 'p') {
      parts.push('<p class="muted">내가 지도에 남긴 핀 · 이 기기에만 저장되고 백업 JSON에도 함께 담겨요.</p>');
    }
    const acts = [];
    if (p.k === 'q' || p.k === 'n' || p.k === 'b') {
      acts.push(`<button type="button" class="btn small${done ? '' : ' primary'}" data-map-done="${esc(p.id)}" aria-pressed="${done}">${done ? '✔ 완료함 (해제)' : '✔ 완료 체크'}</button>`);
    }
    if (p.g) acts.push(`<button type="button" class="btn small" data-copy="${esc(p.g)}">📋 좌표 복사</button>`);
    if (p.qid) acts.push(`<button type="button" class="btn small ghost" data-goto-quest="${esc(p.qid)}">📜 퀘스트 카드로</button>`);
    if (p.k === 'b' && p.bossId) acts.push(`<button type="button" class="btn small ghost" data-boss-goto="${esc(p.bossId)}">⏱️ 숙제 탭 보스 타이머</button>`);
    if (p.k === 'p') acts.push(`<button type="button" class="btn small danger" data-pin-del="${esc(p.id)}">🗑️ 핀 지우기</button>`);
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
      <h3 class="card-title">🏛️ 실내 · 동굴 메아리돌 입구 요약 <span class="badge">로랜시아 6곳 · 에필로리아 3곳</span></h3>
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
  function saveQuestDone() { store.set(K.quests, JSON.stringify([...state.questDone])); }
  function updateQuestProgress() {
    const el = $('#questProgress');
    if (el) el.textContent = `완료 ${state.questDone.size} / ${D.QUESTS.length}`;
  }
  function toggleQuestDone(id) {
    if (state.questDone.has(id)) state.questDone.delete(id); else state.questDone.add(id);
    saveQuestDone();
    updateQuestProgress();
    renderQuests();
    renderPins();
    const q = D.QUESTS.find((x) => x.id === id);
    toast(state.questDone.has(id) ? `✔ 완료: ${q.title}` : `↩ 완료 해제: ${q.title}`);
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
    if (!items.length) {
      list.innerHTML = '<div class="quest-empty">🔎 조건에 맞는 퀘스트가 없어요. 검색어나 필터를 바꿔 보세요.</div>';
      return;
    }
    list.innerHTML = items.map((q) => {
      const done = state.questDone.has(q.id);
      return `<article class="quest-card${done ? ' is-done' : ''}" id="quest-card-${esc(q.id)}" data-quest="${esc(q.id)}" data-cat="${esc(q.cat)}">
        <div class="quest-top">
          <input type="checkbox" class="quest-check" data-qcheck="${esc(q.id)}" ${done ? 'checked' : ''} aria-label="${esc(q.title)} 완료 체크">
          <div class="quest-main">
            <div class="quest-title-line"><span class="quest-title">${esc(q.title)}</span>${catBadge(q.cat)}<span class="quest-step">${esc(q.step)} · Lv.${q.lv}</span></div>
            <div class="quest-meta"><span>📍 ${esc(q.place)} (${q.x}, ${q.y})</span><span>🌍 ${esc(WORLD_NAME[q.world])}</span></div>
            <div class="quest-body">
              <div><b>단서</b> · ${esc(q.clue)}</div>
              <div><b>정답</b> · <span class="ans">${esc(q.answer)}</span></div>
              <div><b>선행</b> · ${esc(q.prereq)}</div>
              <div><b>보상</b> · ${esc(q.reward)}</div>
            </div>
            <div class="quest-actions">
              <button type="button" class="btn small primary" data-quest-map="${esc(q.id)}">🗺️ 지도에서 보기</button>
              <button type="button" class="btn small ghost" data-copy="${q.x}, ${q.y}">📋 좌표 복사</button>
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
      const c = e.target.closest('[data-copy]');
      if (c) copyText(c.dataset.copy);
    });
    renderQuests();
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

  function renderResetCards() {
    $('#resetGrid').innerHTML = `
      <div class="reset-card"><h3>📅 매일 05:00 초기화</h3><div class="cd" id="cd-d05">--:--:--</div><div class="cd-next">길드·일일 시간제(각 1h)·설산 던전·일일 상점·AI 복구(09시)</div></div>
      <div class="reset-card"><h3>📜 매일 09:00 의뢰판</h3><div class="cd" id="cd-d09">--:--:--</div><div class="cd-next">일일 의뢰판 3회 · 무료 갱신 2회 · AI 유료 복구 한도</div></div>
      <div class="reset-card"><h3>🗓️ 매주 월 05:00 주간</h3><div class="cd" id="cd-w">--:--:--</div><div class="cd-next">광산·동굴 7h·주간 상점 4종·길드 미궁</div></div>`;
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
      return `<section class="group-card" data-period="${g.period}">
        <div class="group-head"><span>${g.title}</span><small>${doneCount} / ${list.length} 완료 · ${g.sub}</small></div>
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
          <div class="boss-name-line"><span class="boss-name">👹 ${esc(b.name)}</span>${b.cycleH == null ? '<span class="badge" style="background:#6d3f8c;color:#fff">세르니카 NEW</span>' : ''}<span class="badge">${esc(WORLD_NAME[b.world])} · ${esc(b.zone)}</span></div>
          <div class="boss-sub">${esc(b.schedule)}${cyc ? ` · ${cyc}시간 주기` : ''}${rec ? ` · 마지막 처치 ${fmtKST(rec.t)}` : ''}</div>
          <div class="boss-next${unknown ? ' unknown' : ''}" data-boss-next="${esc(b.id)}">${nextText}</div>
        </div>
        <div class="boss-actions">
          ${b.cycleH == null ? `<input type="number" class="boss-cycle-input" min="1" max="336" step="1" inputmode="numeric" placeholder="주기(h)" data-boss-cycle-input="${esc(b.id)}" value="${rec && rec.cycle != null ? rec.cycle : ''}" aria-label="${esc(b.name)} 주기 시간 입력"><button type="button" class="btn small ghost" data-boss-cycle-save="${esc(b.id)}">주기 저장</button>` : ''}
          <button type="button" class="btn small primary" data-boss-record="${esc(b.id)}">👹 처치 기록(방금 잡음)</button>
          ${rec ? `<button type="button" class="btn small ghost" data-boss-clear="${esc(b.id)}">기록 지우기</button>` : ''}
          <button type="button" class="btn small ghost" data-boss-map="${esc(b.id)}">🗺️ 지도</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderNotifyUI() {
    $$('.js-notify').forEach((b) => {
      b.setAttribute('aria-pressed', String(state.notify));
      b.textContent = `🔔 5분 전 알림 ${state.notify ? '켜짐' : '꺼짐'}`;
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
    renderChecklist();
    renderBossTracker();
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
    if (!t) { toast('불러올 JSON 또는 CSV를 입력해 주세요'); return; }
    let arr = null;
    if (t.startsWith('{') || t.startsWith('[')) {
      try {
        const j = JSON.parse(t);
        if (Array.isArray(j)) arr = j.slice(0, 2);
        else if (j.a && j.b) arr = [j.a, j.b];
        else if (j.items && Array.isArray(j.items)) arr = j.items.slice(0, 2);
      } catch (e) { toast('JSON 형식을 확인해 주세요'); return; }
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

  // 채광 · 낚시 렌더
  function renderGather() {
    const M = D.MINING;
    $('#miningBox').innerHTML = `
      <h4 class="tool-subhead">⛏️ 광산 · 광맥 6종 (주간 7시간 공유 · 매주 월 05:00)</h4>
      <p class="card-desc">로랜시아 광산과 에필로리아 광산은 주간 7시간을 공유해요. 픽액스를 무기 칸에 장착해야 발굴이 열려요.</p>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>광산</th><th>광맥</th><th>HP</th><th>발굴 EXP</th><th>드롭</th></tr></thead><tbody>
        ${M.veins.map((v) => `<tr><td>${esc(v.mine)}</td><td><b>${esc(v.name)}</b></td><td>${v.hp}</td><td>+${v.exp}</td><td>${esc(v.drop)}</td></tr>`).join('')}
      </tbody></table></div>
      <h4 class="tool-subhead">⛏️ 곡괭이(픽액스) 4종</h4>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>곡괭이</th><th>등급</th><th>광물 추가대미지</th><th>획득처 · 제작</th></tr></thead><tbody>
        ${M.picks.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.grade)}</td><td>+${p.dmg}</td><td>${esc(p.how)}</td></tr>`).join('')}
      </tbody></table></div>
      <ul class="fine" style="padding-left:18px;margin-top:8px">${M.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <h4 class="tool-subhead">🎣 낚시터 22곳 (로랜시아 · 에필로리아 13곳 + 세르니카 9곳)</h4>
      <p class="card-desc">요구 낚시 레벨과 대표 어종이에요. 자연인 전직은 낚시 Lv.5. 어종 도감 293건(+v1.2.6 174건 확장)으로 영구 스탯을 올리고, 고급 이상 어종은 어부의 증표로 교환해 구름돌 상인에게 쓰세요.</p>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>낚시터</th><th>대륙</th><th>요구 Lv</th><th>구분</th><th>대표 어종 · 메모</th></tr></thead><tbody>
        ${D.FISHING.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td>${esc(f.world)}</td><td>Lv.${f.lv}</td><td>${esc(f.type)}</td><td>${esc(f.note)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="fine">심층 도감(어종 역검색 · 467건)은 <a href="https://elantool.com/craft/#tab=fishing" target="_blank" rel="noopener">일랜m툴 낚시터 도감</a>에서 확인하세요.</p>`;
  }

  // 직업 도감 + 퀴즈
  function renderJobs() {
    $('#jobCodex').innerHTML = `
      <h4 class="tool-subhead">⚔️ 전투 직업 7종 (무기 어빌리티 Lv.15 전직 · 전용 스킬 15종 · 숙련 12종)</h4>
      <div class="job-grid">${D.JOBS.map((j) => `<article class="job-card"><h4>${esc(j.name)}<span class="job-role">${esc(j.range)} · ${esc(j.role)}</span></h4><div class="job-tag">${esc(j.weapon)} · 어빌리티 "${esc(j.mana)}" · ${esc(j.tag)}</div><p>${esc(j.desc)}</p></article>`).join('')}</div>
      <h4 class="tool-subhead">🌿 생활 직업 8종 (전투 직업과 별개로 함께 육성)</h4>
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
    box.innerHTML = `<h4>🔮 성향별 직업 찾기 퀴즈 (3문항)</h4>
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

  // 백업
  function collectBackup() {
    const data = {};
    ['el_m_theme', 'el_m_quests', 'el_m_daily', 'el_m_bosses', 'el_m_server', 'el_m_notify', 'el_m_cmp', 'el_m_sim', 'el_m_sim_slots'].forEach((k) => {
      try { const v = localStorage.getItem(k); if (v !== null) data[k] = v; } catch (e) {}
    });
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('el_m_')) data[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    // 현재 메모리 상태도 항상 포함
    data['el_m_theme'] = state.theme;
    data['el_m_quests'] = JSON.stringify([...state.questDone]);
    data['el_m_bosses'] = JSON.stringify(state.bosses);
    data['el_m_daily'] = JSON.stringify(state.daily.store);
    data['el_m_quiz'] = JSON.stringify(state.quiz.picks);
    data[K.map] = JSON.stringify({ cp: state.map.cp == null ? '' : state.map.cp, pins: state.map.pins, off: state.map.off });
    data[K.mapDone] = JSON.stringify([...state.mapDone]);
    return { app: 'ELANCIA_M', version: 2, exportedAt: new Date().toISOString(), data };
  }
  function exportBackup() {
    const obj = collectBackup();
    const txt = JSON.stringify(obj, null, 2);
    $('#backupJson').value = txt;
    try {
      const blob = new Blob([txt], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date(Date.now() + 9 * 3600000);
      a.href = url;
      a.download = `ELANCIA_M_backup_${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}_${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (e) {}
    toast('📤 백업 JSON을 내보냈어요 (파일 다운로드 + 아래 텍스트)');
  }
  function importBackup(textObj) {
    let obj;
    try { obj = typeof textObj === 'string' ? JSON.parse(textObj) : textObj; } catch (e) { toast('❌ JSON을 읽지 못했어요. 형식을 확인해 주세요'); return false; }
    const data = obj && obj.data && typeof obj.data === 'object' ? obj.data : obj;
    if (!data || typeof data !== 'object') { toast('❌ 백업 데이터가 없어요'); return false; }
    let count = 0;
    Object.keys(data).forEach((k) => {
      if (!k.startsWith('el_m_')) return;
      const v = typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k]);
      store.set(k, v);
      count++;
    });
    if (!count) { toast('❌ 이 사이트의 백업 데이터가 아니에요'); return false; }
    hydrateFromStorage();
    toast(`📥 복원 완료 — ${count}개 항목을 불러왔어요`);
    return true;
  }
  function hydrateFromStorage() {
    state.theme = store.get(K.theme, state.theme) === 'dark' ? 'dark' : 'light';
    applyTheme();
    state.questDone = new Set(store.json(K.quests, []));
    state.bosses = store.json(K.bosses, {}) || {};
    state.daily.store = store.json(K.daily, null);
    normalizeDaily(); saveDaily();
    state.server = store.get(K.server, '') || '';
    state.notify = store.get(K.notify, '0') === '1';
    state.quiz.picks = store.json(K.quiz, [null, null, null]);
    if (!Array.isArray(state.quiz.picks) || state.quiz.picks.length !== 3) state.quiz.picks = [null, null, null];
    renderHomeServers();
    renderQuests();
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

  // 도구 초기화
  function initTools() {
    updateSoya(); updateBundle(); loadCompareFromStorage(); updateCompare(false);
    ['soyaPrice', 'soyaQty', 'soyaGoal'].forEach((id) => $('#' + id).addEventListener('input', updateSoya));
    ['bunAPrice', 'bunACount', 'bunBPrice', 'bunBCount'].forEach((id) => $('#' + id).addEventListener('input', updateBundle));
    ['cmpAName', 'cmpABase', 'cmpAStep', 'cmpAPer', 'cmpAExtra', 'cmpBName', 'cmpBBase', 'cmpBStep', 'cmpBPer', 'cmpBExtra'].forEach((id) => {
      $('#' + id).addEventListener('input', () => updateCompare(true));
    });
    $('#cmpImportBtn').addEventListener('click', () => applyCompareImport($('#cmpImport').value));
    renderGather();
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
    $('#backupExport').addEventListener('click', exportBackup);
    $('#backupImportBtn').addEventListener('click', () => importBackup($('#backupJson').value));
    $('#backupFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { $('#backupJson').value = String(rd.result || ''); importBackup(String(rd.result || '')); };
      rd.readAsText(f);
    });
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
      const q = e.target.closest('[data-quick-tab]');
      if (q) {
        switchTab(q.dataset.quickTab);
        if (q.dataset.quickAnchor) {
          const el = document.getElementById(q.dataset.quickAnchor);
          if (el && el.scrollIntoView) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30);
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
    $('#homeServers').addEventListener('click', (e) => {
      const sv = e.target.closest('[data-server]');
      if (!sv) return;
      state.server = state.server === sv.dataset.server ? '' : sv.dataset.server;
      store.set(K.server, state.server);
      $$('.server-chip').forEach((c) => c.classList.toggle('mine', c.dataset.server === state.server));
      if (state.server) toast(`🌐 내 서버를 "${state.server}"(으)로 표시했어요`);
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
        switchTab('tools');
        setTimeout(() => { const el = $('#toolCompare'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
        toast(q ? `🛡️ 아이템 비교 도구로 이동 — "${q}" 수치는 인게임 툴팁에서 확인해 직접 입력하세요` : '🛡️ 아이템 비교 도구로 이동했어요');
      } else {
        switchTab('tools');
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
    renderHomeHero();
    renderNoticeBoard();
    renderHomeBoard();
    renderHomeBossMini();
    renderHomeCoupons();
    renderHomeServers();
    renderHomeQuick();
    renderRailOfficial();
    renderTickerBossQuick();
    initMap();
    renderHomeCp();
    initQuests();
    initDaily();
    initTools();
    initGlobal();
    updateTickers();
    setInterval(updateTickers, 1000);
    if (location.hash && location.hash.startsWith('#sim=')) switchTab('sim', { noScroll: true });
    else switchTab('home', { noScroll: true });
  }

  window.EL_APP = { toast, switchTab, openMap, copyText };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 서비스 워커 (오프라인 캐시 · 실패해도 조용히)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
})();
