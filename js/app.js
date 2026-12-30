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
    server: 'el_m_server', notify: 'el_m_notify', cmp: 'el_m_cmp', quiz: 'el_m_quiz'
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
    map: { world: 'lorancia', k: 1, tx: 0, ty: 0, selected: null, layers: { boss: true, quest: true, timed: true, unlock: true, indoor: true } },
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
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#071920' : '#0b262d');
    store.set(K.theme, state.theme);
  }

  // ── 탭 라우팅 ──
  function switchTab(tab, opts = {}) {
    const valid = ['home', 'map', 'quests', 'daily', 'sim', 'tools'];
    if (!valid.includes(tab)) tab = 'home';
    state.tab = tab;
    $$('.tab-panel').forEach((p) => { const on = p.id === 'tab-' + tab; p.hidden = !on; p.classList.toggle('is-active', on); });
    $$('#mainTabs .tab-btn, #bottomBar .bbtn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    if (tab === 'map') renderPins();
    if (!opts.noScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ════════════════════ 홈 ════════════════════
  function dday(expiry) {
    const target = new Date(expiry + 'T23:59:59+09:00').getTime();
    const diff = target - Date.now();
    if (diff <= 0) return { text: '기간 만료', soon: true, days: 0 };
    const days = Math.ceil(diff / 86400000);
    return { text: `D-${days}`, soon: days <= 3, days };
  }

  function renderHomeHero() {
    const hero = $('#homeHero');
    hero.innerHTML = `
    <div class="hero-banner">
      <div class="hero-copy">
        <p class="hero-kicker">CLASSIC FANTASY PORTAL · UNOFFICIAL FAN GUIDE</p>
        <h2 class="hero-title">동서양이 만난<br><span>판타지 월드</span>, 일랜시아</h2>
        <p class="hero-sub">일랜시아 모바일 v1.2.6 — 세 번째 대륙 <b>세르니카</b> 오픈. 3대륙 좌표 지도, 히든·쪽지 39건, 직업 숙련 시뮬레이터, 하루 숙제와 소야 계산기까지 한곳에.</p>
        <div class="hero-badges">
          <span class="hero-badge gold">v1.2.6 · 2026-12-29 세르니카</span>
          <span class="hero-badge">필드 보스 10종</span>
          <span class="hero-badge">숨은 퀘스트 39건</span>
          <span class="hero-badge">6월드 24서버</span>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <svg viewBox="0 0 420 240" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e4b6"/><stop offset=".6" stop-color="#efc27b"/><stop offset="1" stop-color="#d89555"/></linearGradient>
            <linearGradient id="hHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d6646"/><stop offset="1" stop-color="#4f3f2c"/></linearGradient>
          </defs>
          <rect width="420" height="240" fill="url(#hSky)"/>
          <circle cx="322" cy="66" r="34" fill="#ffe6a8" opacity=".9"/>
          <circle cx="322" cy="66" r="46" fill="#ffe6a8" opacity=".22"/>
          <path d="M0 176 L70 98 L128 150 L190 78 L262 152 L322 112 L420 176 V240 H0 Z" fill="#b58e5c" opacity=".75"/>
          <path d="M0 196 L84 132 L150 180 L228 118 L300 176 L366 140 L420 184 V240 H0 Z" fill="url(#hHill)"/>
          <g fill="#2f2519">
            <rect x="118" y="112" width="26" height="92"/>
            <path d="M110 112 L131 88 L152 112 Z"/>
            <rect x="146" y="128" width="58" height="76"/>
            <path d="M140 128 L175 100 L210 128 Z"/>
            <rect x="206" y="118" width="24" height="86"/>
            <path d="M200 118 L218 94 L236 118 Z"/>
            <rect x="164" y="154" width="20" height="50" fill="#1a140d"/>
            <rect x="128" y="132" width="7" height="12" fill="#ffd35c"/>
            <rect x="214" y="136" width="7" height="12" fill="#ffd35c"/>
          </g>
          <g stroke="#7a2a1a" stroke-width="2"><line x1="131" y1="88" x2="131" y2="66"/><line x1="218" y1="94" x2="218" y2="72"/></g>
          <path d="M131 66 L150 72 L131 78 Z" fill="#b9351a"/><path d="M218 72 L236 78 L218 84 Z" fill="#b9351a"/>
          <g fill="#3a2c1c" opacity=".85">
            <circle cx="60" cy="188" r="16"/><circle cx="78" cy="178" r="13"/><circle cx="42" cy="196" r="13"/>
            <circle cx="318" cy="188" r="15"/><circle cx="337" cy="180" r="13"/><circle cx="298" cy="196" r="12"/>
            <circle cx="386" cy="190" r="15"/>
          </g>
          <g stroke="#4a3a24" stroke-width="2" fill="none" opacity=".7"><path d="M256 52 q8 -8 16 0 q8 -8 16 0"/><path d="M286 36 q6 -6 12 0 q6 -6 12 0"/></g>
          <path d="M0 222 Q100 206 210 220 T420 218 V240 H0 Z" fill="#3a2d1d"/>
          <g fill="#d9a43a" opacity=".9"><circle cx="24" cy="228" r="2"/><circle cx="70" cy="232" r="2"/><circle cx="164" cy="228" r="2"/><circle cx="250" cy="232" r="2"/><circle cx="360" cy="228" r="2"/></g>
        </svg>
      </div>
    </div>
    <div class="hero-ribbon"><span>🏰 CLASSIC PORTAL · OFFLINE-FIRST · ZERO LOGIN</span><span>기준 v1.2.6 · 최종 확인 2026-12-30</span></div>`;
  }

  function renderHomeNews() {
    const el = $('#homeNews');
    el.innerHTML = `
    <div class="card news-card">
      <h3 class="card-title">📰 최신 소식 · 패치 보드</h3>
      ${D.NEWS.map((n) => `
        <article style="margin-bottom:14px">
          <div class="news-meta"><span class="news-ver">${esc(n.version)}</span><span>${esc(n.date)}</span></div>
          <h4 class="news-title">${esc(n.title)}</h4>
          <ul class="news-list">${n.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
          ${n.links && n.links.length ? `<div class="news-links">${n.links.map((l) => `<a class="pill-link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>` : ''}
        </article>`).join('')}
      <p class="fine">공식 링크: ${D.META.official.slice(0, 5).map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)}</a>`).join(' · ')}</p>
    </div>`;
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
    el.innerHTML = `
    <div class="card">
      <h3 class="card-title">🎟️ 공식 사용 가능 쿠폰 <span class="badge">확인 2026-12-30</span></h3>
      <div class="stack" style="display:flex;flex-direction:column;gap:9px">
        ${D.COUPONS.map((c) => couponHTML(c, false)).join('')}
      </div>
      <p class="coupon-warn" style="margin-top:10px">⚠️ 출처 불명 블로그 코드와 기한이 지난 출시 쿠폰은 목록에서 모두 제외했어요. 공식 게임 허브(<a href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener">hub.el.gameduo.net/ko</a>)의 <b>코드 교환</b>에 입력하고, 받을 서버·캐릭터를 정확히 고르세요.</p>
    </div>`;
  }

  function orcWidgetHTML() {
    return `
    <div class="card" id="orcWidget">
      <h3 class="card-title">⏰ 실시간 이벤트 · 변이된 오크 습격</h3>
      <div class="orc-widget">
        <div class="orc-clock" id="orcClock">--:--:--</div>
        <div>
          <b>매시 정각 출현</b> · <b>:55</b> 예고 알림
          <p class="fine" style="margin-top:2px">정각 전 지도에서 보라색 표시 사냥터를 확인해 미리 자리를 잡으세요. 변이된 피 400개 → 마을 하딘에게 직업복 교환.</p>
        </div>
      </div>
      <div style="margin-top:10px">
        <div class="switch-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
          <span><b>👹 필드 보스 10종 바로가기</b></span>
          <button type="button" class="btn small js-notify" aria-pressed="${state.notify}">🔔 5분 전 알림 ${state.notify ? '켜짐' : '꺼짐'}</button>
        </div>
        <div class="quick-boss-grid" id="homeBossQuick">
          ${D.BOSSES.map((b) => `<button type="button" class="quick-boss-btn" data-boss-jump="${esc(b.id)}">${esc(b.name)}${b.cycleH ? '' : ' 🆕'}</button>`).join('')}
        </div>
        <p class="fine">버튼을 누르면 지도 탭에서 해당 보스 좌표로 바로 이동해요. 세르니카 3종은 v1.2.6 신규.</p>
      </div>
    </div>`;
  }

  function renderHomeTickerWidget() {
    $('#homeTickerWidget').innerHTML = orcWidgetHTML();
  }

  function renderHomeServers() {
    const el = $('#homeServers');
    const total = D.WORLDS.length * 4;
    el.innerHTML = `
    <div class="card" id="serverCard">
      <h3 class="card-title">🌐 24서버 현황 가이드 <span class="badge">6월드 × 4서버 = ${total}개</span></h3>
      <p class="card-desc">엘 · 테스 · 슈브 · 다뉴 · 브라키 · <b>크투가</b> — 각 월드에 1~4서버가 있어요. 내 서버를 눌러 표시해 두면 백업에도 함께 저장됩니다.</p>
      <div class="server-worlds">
        ${D.WORLDS.map((w) => `
          <div class="server-world" data-world-box="${esc(w.id)}">
            <div class="server-world-name"><span>${esc(w.name)} ${w.id === 'ktuga' ? '<span class="world-tag-new">NEW</span>' : ''}</span><small>${esc(w.note)}</small></div>
            <div class="server-chips">
              ${[1, 2, 3, 4].map((n) => { const id = `${w.name} ${n}`; return `<button type="button" class="server-chip${state.server === id ? ' mine' : ''}" data-server="${esc(id)}"><span class="dot"></span>${esc(w.name)} ${n}</button>`; }).join('')}
            </div>
          </div>`).join('')}
      </div>
      <p class="fine">점검·혼잡도 같은 실시간 서버 상태는 공식 카카오 채널·게임 허브 공지가 우선이에요. 신규 월드 크투가는 12월 8일 오픈했어요. 생성 제한(생제)은 서버 단위로 걸리며 앱 재설치로 풀리지 않습니다.</p>
    </div>`;
  }

  function renderHomeQuick() {
    const el = $('#homeQuick');
    const tiles = [
      { ico: '🗺️', label: '3대륙 좌표 지도', sub: '보스 10 · 퀘스트 39', tab: 'map' },
      { ico: '📜', label: '퀘스트 검색기', sub: '쪽지·히든·시간·해금', tab: 'quests' },
      { ico: '📋', label: '하루 숙제 체크', sub: '초기화 카운트다운', tab: 'daily' },
      { ico: '⚔️', label: '숙련 시뮬레이터', sub: '7직업 × 12숙련', tab: 'sim' },
      { ico: '💰', label: '소야 수수료 계산', sub: '5% · 묶음 단가', tab: 'tools', anchor: 'toolSoya' },
      { ico: '⛏️', label: '채광 · 낚시 가이드', sub: '광맥 6 · 낚시터 22', tab: 'tools', anchor: 'toolGather' },
      { ico: '🛡️', label: '직업 도감 · 성향 퀴즈', sub: '전투 7 · 생활 8', tab: 'tools', anchor: 'toolJobs' },
      { ico: '💾', label: '백업 · 복원', sub: 'PC↔모바일 JSON', tab: 'tools', anchor: 'toolBackup' }
    ];
    el.innerHTML = `<div class="card"><h3 class="card-title">⚡ 바로가기</h3><div class="quick-grid">${tiles.map((t) => `<button type="button" class="quick-tile" data-quick-tab="${t.tab}"${t.anchor ? ` data-quick-anchor="${t.anchor}"` : ''}><span class="qi">${t.ico}</span><span>${t.label}<small>${t.sub}</small></span></button>`).join('')}</div></div>`;
  }

  function renderTickerBossQuick() {
    const el = $('#bossQuick');
    if (!el) return;
    el.innerHTML = D.BOSSES.map((b) => `<button type="button" class="ticker-boss-chip${b.cycleH ? '' : ' new'}" data-boss-jump="${esc(b.id)}" title="${esc(WORLD_NAME[b.world])} · ${esc(b.zone)} (${b.x}, ${b.y})">${esc(b.name)}</button>`).join('');
  }

  function renderSidebar() {
    $('#sideCoupons').innerHTML = `<h3>🎟️ 사용 가능 쿠폰</h3>${D.COUPONS.map((c) => couponHTML(c, true)).join('')}<p class="side-note">만료·미확인 쿠폰은 표시하지 않아요. 코드 교환: <a href="${esc(D.META.hubUrl)}" target="_blank" rel="noopener" style="color:var(--gold-bright)">hub.el.gameduo.net/ko</a></p>`;
    $('#sideBosses').innerHTML = `<h3>👹 필드 보스 10종</h3>${D.BOSSES.map((b) => `<div class="side-boss"><div><b>${esc(b.name)}</b><small>${WORLD_NAME[b.world]} · ${esc(b.zone)}</small></div><span class="sb-cycle">${b.cycleH ? b.cycleH + 'h' : '확인 중'}</span></div>`).join('')}<p class="side-note">보스를 누르면 지도 좌표로 이동해요.</p>`;
    $$('#sideBosses .side-boss').forEach((row) => { row.style.cursor = 'pointer'; row.setAttribute('role', 'button'); row.setAttribute('tabindex', '0'); });
    $('#sideLinks').innerHTML = `<h3>🔗 공식 · 참고 링크</h3><div class="side-links">${D.META.official.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)} ↗</a>`).join('')}<a href="https://elantool.com/map/" target="_blank" rel="noopener">일랜m툴 월드 지도 (832핀) ↗</a><a href="https://molancia.co.kr/codex/quests/hidden" target="_blank" rel="noopener">모랜시아 퀘스트 도감 ↗</a></div><p class="side-note">비공식 팬 가이드 · 기준 v1.2.6 · 최종 확인 2026-12-30. 스팀 <b>일랜시아 리플레이 온라인(PARPLE)</b>은 별개 게임.</p>`;
  }

  // ════════════════════ 지도 ════════════════════
  const mapSvg = $('#mapSvg');
  const mapViewport = $('#mapViewport');
  const mapTerrain = $('#mapTerrain');
  const mapGrid = $('#mapGrid');
  const mapPins = $('#mapPins');
  const mapSea = $('#mapSea');
  const mapDetail = $('#mapDetail');
  let drag = null;

  function pinsForWorld(world) {
    const arr = [];
    D.BOSSES.filter((b) => b.world === world).forEach((b) => arr.push({ id: 'boss-' + b.id, layer: 'boss', cat: 'boss', ch: '보', x: b.x, y: b.y, title: b.name, kind: 'boss', ref: b }));
    D.QUESTS.filter((q) => q.world === world).forEach((q) => {
      const layer = (q.cat === 'note' || q.cat === 'hidden') ? 'quest' : q.cat;
      const ch = q.cat === 'note' ? '쪽' : q.cat === 'hidden' ? '숨' : q.cat === 'timed' ? '시' : '해';
      arr.push({ id: 'q-' + q.id, layer, cat: q.cat, ch, x: q.x, y: q.y, title: q.title, kind: 'quest', ref: q });
    });
    D.INDOOR.filter((i) => i.world === world).forEach((i) => arr.push({ id: 'in-' + i.id, layer: 'indoor', cat: 'indoor', ch: '입', x: i.x, y: i.y, title: i.name, kind: 'indoor', ref: i }));
    return arr;
  }
  function allPins() { return ['lorancia', 'epiloria', 'sernica'].flatMap((w) => pinsForWorld(w)); }

  function renderWorldTabs() {
    $('#worldTabs').innerHTML = D.WORLDS_MAP.map((w) => `<button type="button" class="world-tab${state.map.world === w.id ? ' is-active' : ''}" role="tab" aria-selected="${state.map.world === w.id}" data-world="${w.id}">${esc(w.name)}<small>${esc(w.sub)}</small></button>`).join('');
  }
  function renderLayerToggles() {
    $('#mapLayers').innerHTML = LAYER_DEF.map((l) => `<label class="layer-toggle"><input type="checkbox" data-layer="${l.id}" ${state.map.layers[l.id] ? 'checked' : ''}><span class="layer-dot" style="background:${l.color}"></span>${esc(l.label)}</label>`).join('');
    $('#mapLegend').innerHTML = LAYER_DEF.map((l) => `<div class="legend-row"><span class="layer-dot" style="background:${l.color}"></span>${esc(l.label)}</div>`).join('') + '<div class="legend-row"><span class="layer-dot" style="background:#8a641c"></span>숨 = 히든</div>';
  }

  function buildTerrain(world) {
    const W = D.MAPS[world];
    mapSvg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
    mapSea.setAttribute('x', 0); mapSea.setAttribute('y', 0); mapSea.setAttribute('width', W.width); mapSea.setAttribute('height', W.height);
    let s = `<path class="map-land" d="${W.land}"/>`;
    s += `<path class="map-land-inner" d="${W.land}" transform="translate(${W.width * 0.05} ${W.height * 0.05}) scale(0.9)" opacity=".35"/>`;
    (W.rivers || []).forEach((r) => { s += `<path class="map-river" d="${r}"/>`; });
    (W.mountains || []).forEach(([x, y]) => { s += `<path class="map-mountain" d="M${x - 30} ${y + 24} L${x} ${y - 26} L${x + 30} ${y + 24} Z"/><path class="map-mountain" d="M${x - 10} ${y - 4} L${x} ${y - 26} L${x + 10} ${y - 4} Z" opacity=".35"/>`; });
    (W.forests || []).forEach(([x, y]) => { s += `<circle class="map-forest" cx="${x}" cy="${y}" r="28"/><circle class="map-forest" cx="${x + 24}" cy="${y + 12}" r="20"/>`; });
    (W.zones || []).forEach(([name, x, y]) => {
      const anchor = x > W.width * 0.72 ? 'end' : 'start';
      const dx = anchor === 'end' ? -16 : 16;
      s += `<text class="map-zone" x="${x + dx}" y="${y - 22}" text-anchor="${anchor}">${esc(name)}</text>`;
    });
    const cx = W.width - 110, cy = 110;
    s += `<g class="map-compass" transform="translate(${cx} ${cy})"><circle r="42" fill="none" stroke="currentColor" stroke-width="4" opacity=".6"/><path d="M0 -34 L10 0 L0 34 L-10 0 Z" fill="currentColor"/><path d="M-34 0 L0 -10 L34 0 L0 10 Z" fill="currentColor" opacity=".45"/><text x="0" y="-48" text-anchor="middle" font-size="24" font-family="Galmuri11" fill="currentColor">N</text></g>`;
    mapTerrain.innerHTML = s;

    let g = '';
    for (let x = 0; x <= W.width; x += 200) g += `<line class="map-grid-line" x1="${x}" y1="0" x2="${x}" y2="${W.height}"/>`;
    for (let y = 0; y <= W.height; y += 200) g += `<line class="map-grid-line" x1="0" y1="${y}" x2="${W.width}" y2="${y}"/>`;
    for (let x = 0; x <= W.width; x += 400) g += `<text class="map-grid-label" x="${x + 10}" y="${W.height - 16}">${x}</text>`;
    for (let y = 400; y <= W.height; y += 400) g += `<text class="map-grid-label" x="14" y="${y - 10}">${y}</text>`;
    mapGrid.innerHTML = g;
  }

  function applyViewTransform() {
    mapViewport.setAttribute('transform', `translate(${state.map.tx} ${state.map.ty}) scale(${state.map.k})`);
  }
  function clampView() {
    const W = D.MAPS[state.map.world], st = state.map;
    if (st.k <= 1.001) { st.k = 1; st.tx = 0; st.ty = 0; return; }
    const minX = -(st.k - 1) * W.width, minY = -(st.k - 1) * W.height;
    st.tx = Math.max(minX, Math.min(0, st.tx));
    st.ty = Math.max(minY, Math.min(0, st.ty));
  }
  function zoomBy(factor) {
    const W = D.MAPS[state.map.world], st = state.map;
    const cx = W.width / 2, cy = W.height / 2;
    const k2 = Math.max(1, Math.min(5, st.k * factor));
    if (Math.abs(k2 - st.k) < 0.0001) return;
    st.tx = cx - (cx - st.tx) * (k2 / st.k);
    st.ty = cy - (cy - st.ty) * (k2 / st.k);
    st.k = k2;
    clampView();
    applyViewTransform();
    renderPins();
  }

  function renderPins() {
    const st = state.map;
    const W = D.MAPS[st.world];
    const rect = mapSvg.getBoundingClientRect();
    const cw = rect.width > 0 ? rect.width : 900;
    const ch = rect.height > 0 ? rect.height : 600;
    const inv = Math.max(W.width / cw, W.height / ch); // 화면 픽셀 기준 일정한 핀 크기
    const pins = pinsForWorld(st.world).filter((p) => st.layers[p.layer]);
    mapPins.innerHTML = pins.map((p) => {
      const done = p.kind === 'quest' && state.questDone.has(p.ref.id);
      const color = p.cat === 'boss' ? PIN_COLOR.boss : PIN_COLOR[p.cat] || '#555';
      return `<g class="map-pin${st.selected === p.id ? ' is-selected' : ''}${done ? ' done' : ''}" data-pin="${esc(p.id)}" data-layerpin="${p.layer}" transform="translate(${p.x} ${p.y}) scale(${inv})" tabindex="0" role="button" aria-label="${esc(p.title)} (${p.x}, ${p.y})">
        <circle class="pin-ring" cx="0" cy="0" r="17"></circle>
        <circle class="pin-bg" cx="0" cy="0" r="12" fill="${color}"></circle>
        <text x="0" y="0">${p.ch}</text>
      </g>`;
    }).join('');
  }

  function renderIndoorList() {
    $('#mapIndoor').innerHTML = `
    <div class="card">
      <h3 class="card-title">🏛️ 실내 · 동굴 메아리돌 입구 요약 <span class="badge">로랜시아 6곳 · 에필로리아 3곳</span></h3>
      <p class="card-desc">야외만 돌고 9개가 모자라면 건물·지하 통로·동굴 안을 확인하세요. 실내 메아리돌은 로랜시아 6곳(서쪽 지하 통로 2 · 해저 동굴 1 · 공용 스킬북 상점 1 · 신전 1 · 은행 1), 에필로리아 3곳(여관 · 보석+잡화 상점 · 요새 본부)이에요.</p>
      <div class="indoor-list">
        ${D.INDOOR.map((i) => `<button type="button" class="indoor-item" data-indoor-pin="in-${esc(i.id)}"><span>${esc(i.name)}<small>${esc(i.count)} · ${esc(i.note)}</small></span><span class="badge">${esc(WORLD_NAME[i.world])} ↗</span></button>`).join('')}
      </div>
    </div>`;
  }

  function loadWorld(world, keepView) {
    state.map.world = world;
    if (!keepView) { state.map.k = 1; state.map.tx = 0; state.map.ty = 0; state.map.selected = null; hideDetail(); }
    renderWorldTabs();
    buildTerrain(world);
    applyViewTransform();
    renderPins();
    renderIndoorList();
  }

  function catBadge(cat) { return `<span class="badge ${cat}">${CAT_LABEL[cat] || cat}</span>`; }

  function showDetail(p) {
    const r = p.ref;
    let html = '';
    if (p.kind === 'boss') {
      html = `<div class="map-detail-head"><div><div class="map-detail-title">👹 ${esc(r.name)}</div><div class="map-detail-badges"><span class="badge boss">필드 보스</span><span class="badge">${esc(WORLD_NAME[r.world])}</span><span class="badge">${r.cycleH ? r.cycleH + '시간 주기' : '주기 확인 중'}</span></div></div><button type="button" class="map-detail-close" data-detail-close aria-label="닫기">×</button></div>
      <dl><dt>위치</dt><dd>${esc(r.zone)} (${r.x}, ${r.y})</dd><dt>출현</dt><dd>${esc(r.schedule)}</dd>${r.hp ? `<dt>능력치</dt><dd>HP ${fmtNum(r.hp)} · 공격 ${r.atk} · 방어 ${r.def}</dd>` : ''}<dt>주요 보상</dt><dd>${esc(r.drops)}</dd></dl>
      <div class="map-detail-actions"><button type="button" class="btn small" data-copy="${r.x}, ${r.y}">📋 좌표 복사</button><button type="button" class="btn small ghost" data-boss-goto="${esc(r.id)}">⏱️ 숙제 탭 보스 타이머</button><a class="btn small ghost" href="https://elantool.com/monsters/bosses/" target="_blank" rel="noopener">보스 정보 ↗</a></div>`;
    } else if (p.kind === 'quest') {
      const done = state.questDone.has(r.id);
      html = `<div class="map-detail-head"><div><div class="map-detail-title">📜 ${esc(r.title)}</div><div class="map-detail-badges">${catBadge(r.cat)}<span class="badge">${esc(WORLD_NAME[r.world])}</span><span class="badge">Lv.${r.lv}</span><span class="badge">${esc(r.step)}</span></div></div><button type="button" class="map-detail-close" data-detail-close aria-label="닫기">×</button></div>
      <dl><dt>위치</dt><dd>${esc(r.place)} (${r.x}, ${r.y})</dd><dt>단서</dt><dd>${esc(r.clue)}</dd><dt>정답</dt><dd><b>${esc(r.answer)}</b></dd><dt>선행</dt><dd>${esc(r.prereq)}</dd><dt>보상</dt><dd>${esc(r.reward)}</dd></dl>
      <div class="map-detail-actions"><button type="button" class="btn small${done ? '' : ' primary'}" data-detail-done="${esc(r.id)}">${done ? '✔ 완료됨 (해제)' : '✔ 완료 체크'}</button><button type="button" class="btn small" data-copy="${r.x}, ${r.y}">📋 좌표 복사</button><button type="button" class="btn small ghost" data-goto-quest="${esc(r.id)}">📜 퀘스트 카드로</button></div>`;
    } else {
      html = `<div class="map-detail-head"><div><div class="map-detail-title">🏛️ ${esc(r.name)}</div><div class="map-detail-badges"><span class="badge indoor">실내 메아리돌 입구</span><span class="badge">${esc(WORLD_NAME[r.world])}</span></div></div><button type="button" class="map-detail-close" data-detail-close aria-label="닫기">×</button></div>
      <dl><dt>입구 좌표</dt><dd>(${r.x}, ${r.y})</dd><dt>내용</dt><dd>${esc(r.count)}</dd><dt>메모</dt><dd>${esc(r.note)}</dd></dl>
      <div class="map-detail-actions"><button type="button" class="btn small" data-copy="${r.x}, ${r.y}">📋 좌표 복사</button></div>`;
    }
    mapDetail.innerHTML = html;
    mapDetail.hidden = false;
  }
  function hideDetail() { mapDetail.hidden = true; mapDetail.innerHTML = ''; }

  function selectPin(id, opts = {}) {
    const p = allPins().find((x) => x.id === id);
    if (!p) return;
    if (p.ref.world !== state.map.world) {
      state.map.world = p.ref.world;
      renderWorldTabs();
      buildTerrain(state.map.world);
      renderIndoorList();
    }
    state.map.selected = id;
    if (opts.focus) {
      const W = D.MAPS[state.map.world], st = state.map;
      st.k = Math.max(st.k, 2.1);
      st.tx = W.width / 2 - p.x * st.k;
      st.ty = W.height / 2 - p.y * st.k;
      clampView();
      applyViewTransform();
    }
    renderPins();
    showDetail(p);
  }

  function openMap(world, pinId) {
    switchTab('map', { noScroll: true });
    if (world !== state.map.world) loadWorld(world, true);
    if (pinId) selectPin(pinId, { focus: true });
    const mv = $('#mapWrap');
    if (mv && mv.scrollIntoView) mv.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function initMap() {
    renderLayerToggles();
    loadWorld('lorancia', false);
    $('#worldTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-world]');
      if (b) loadWorld(b.dataset.world, false);
    });
    $('#mapLayers').addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-layer]');
      if (!cb) return;
      state.map.layers[cb.dataset.layer] = cb.checked;
      renderPins();
    });
    $('#mapZoomIn').addEventListener('click', () => zoomBy(1.3));
    $('#mapZoomOut').addEventListener('click', () => zoomBy(1 / 1.3));
    $('#mapReset').addEventListener('click', () => { state.map.k = 1; state.map.tx = 0; state.map.ty = 0; state.map.selected = null; applyViewTransform(); renderPins(); hideDetail(); });
    mapSvg.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    window.addEventListener('resize', () => { if (state.tab === 'map') renderPins(); });
    mapSvg.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, tx: state.map.tx, ty: state.map.ty, moved: false };
      mapSvg.classList.add('dragging');
      try { mapSvg.setPointerCapture(e.pointerId); } catch (err) {}
    });
    mapSvg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true;
      if (!drag.moved) return;
      const W = D.MAPS[state.map.world], rect = mapSvg.getBoundingClientRect();
      const upp = Math.max(W.width / Math.max(rect.width, 1), W.height / Math.max(rect.height, 1));
      state.map.tx = drag.tx - dx * upp;
      state.map.ty = drag.ty - dy * upp;
      clampView();
      applyViewTransform();
    });
    const endDrag = (e) => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      mapSvg.classList.remove('dragging');
      if (!moved) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const pin = el && el.closest ? el.closest('.map-pin') : null;
        if (pin) selectPin(pin.dataset.pin);
      }
    };
    mapSvg.addEventListener('pointerup', endDrag);
    mapSvg.addEventListener('pointercancel', () => { drag = null; mapSvg.classList.remove('dragging'); });
    mapPins.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const pin = e.target.closest('.map-pin');
      if (pin) { e.preventDefault(); selectPin(pin.dataset.pin); }
    });
    mapDetail.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-detail-close')) { state.map.selected = null; hideDetail(); renderPins(); return; }
      if (b.dataset.copy) { copyText(b.dataset.copy); return; }
      if (b.dataset.detailDone) {
        toggleQuestDone(b.dataset.detailDone);
        const p = allPins().find((x) => x.id === 'q-' + b.dataset.detailDone);
        if (p) showDetail(p);
        return;
      }
      if (b.dataset.gotoQuest) { gotoQuestCard(b.dataset.gotoQuest); return; }
      if (b.dataset.bossGoto) {
        switchTab('daily', { noScroll: true });
        const row = document.querySelector(`[data-boss-row="${b.dataset.bossGoto}"]`);
        if (row && row.scrollIntoView) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
    });
    $('#mapIndoor').addEventListener('click', (e) => {
      const b = e.target.closest('[data-indoor-pin]');
      if (b) openMap(state.map.world, b.dataset.indoorPin);
    });
  }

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
      const next = bossNext(b);
      const soon = next && next > now && next - now <= 5 * 60000;
      let nextText;
      if (b.cycleH == null && cyc == null) nextText = '<span class="muted">주기 확인 중 — 인게임 보스현황에서 확인한 주기를 오른쪽에 입력해 주세요.</span>';
      else if (!rec) nextText = `기록 없음 · 처치 후 자동 계산 (${cyc ? cyc + '시간 주기' : b.schedule})`;
      else if (next <= now) nextText = `예정 시각(${fmtKST(next)})이 지났어요 · 처치 기록을 다시 남겨 주세요`;
      else nextText = `다음 출현: <b>${fmtKST(next)}</b> · <span data-boss-cd="${esc(b.id)}">${fmtHMS(next - now)}</span> 남음`;
      return `<div class="boss-row${soon ? ' soon' : ''}" data-boss-row="${esc(b.id)}">
        <div>
          <div class="boss-name-line"><span class="boss-name">👹 ${esc(b.name)}</span>${b.cycleH == null ? '<span class="badge" style="background:#6d3f8c;color:#fff">세르니카 NEW</span>' : ''}<span class="badge">${esc(WORLD_NAME[b.world])} · ${esc(b.zone)}</span></div>
          <div class="boss-sub">${esc(b.schedule)}${cyc ? ` · ${cyc}시간 주기` : ''}${rec ? ` · 마지막 처치 ${fmtKST(rec.t)}` : ''}</div>
          <div class="boss-next${b.cycleH == null && cyc == null ? ' unknown' : ''}" data-boss-next="${esc(b.id)}">${nextText}</div>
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
        const cyc = bossCycle(boss);
        toast(cyc ? `👹 ${boss.name} 처치 기록 — 다음 출현 ${fmtKST(bossNext(boss))}` : `👹 ${boss.name} 처치 기록 — 주기를 입력하면 다음 출현을 계산해요`);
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
    const clock = $('#orcClock');
    if (clock) { clock.textContent = fmtHMS(diff); clock.classList.toggle('warn', warn); }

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

    // 보스 타이머 카운트다운
    D.BOSSES.forEach((b) => {
      const next = bossNext(b);
      const row = document.querySelector(`[data-boss-row="${b.id}"]`);
      if (!row) return;
      const soon = next && next > now && next - now <= 5 * 60000;
      row.classList.toggle('soon', !!soon);
      if (next && next > now) {
        const cdEl = row.querySelector(`[data-boss-cd="${b.id}"]`);
        if (cdEl) cdEl.textContent = fmtHMS(next - now);
      }
    });

    // 브라우저 알림 (선택 · 기본 꺼짐)
    if (state.notify && 'Notification' in window && Notification.permission === 'granted') {
      const minuteKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}T${d.getHours()}:${mins}`;
      if (mins === 55 && !notified.has('orc-' + minuteKey)) {
        notified.add('orc-' + minuteKey);
        try { new Notification('⚔️ 변이된 오크 습격 5분 전', { body: '매시 정각 변이된 오크가 출현합니다. 지도에서 보라색 사냥터를 확인하세요.' }); } catch (e) {}
      }
      D.BOSSES.forEach((b) => {
        const next = bossNext(b);
        if (!next) return;
        const left = next - now;
        if (left > 0 && left <= 5 * 60000) {
          const key = 'boss-' + b.id + '-' + next;
          if (!notified.has(key)) {
            notified.add(key);
            try { new Notification(`👹 ${b.name} 5분 전`, { body: `${WORLD_NAME[b.world]} · ${b.zone} (${b.x}, ${b.y})` }); } catch (e) {}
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
    return { app: 'ELANCIA_M', version: 1, exportedAt: new Date().toISOString(), data };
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
    renderPins();
    renderSidebar();
    setupSideBossClicks();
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
  function setupSideBossClicks() {
    $$('#sideBosses .side-boss').forEach((row, i) => {
      row.onclick = () => openMap(D.BOSSES[i].world, 'boss-' + D.BOSSES[i].id);
      row.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.onclick(); } };
    });
  }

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
    });
    $('#homeServers').addEventListener('click', (e) => {
      const sv = e.target.closest('[data-server]');
      if (!sv) return;
      state.server = state.server === sv.dataset.server ? '' : sv.dataset.server;
      store.set(K.server, state.server);
      $$('.server-chip').forEach((c) => c.classList.toggle('mine', c.dataset.server === state.server));
      if (state.server) toast(`🌐 내 서버를 "${state.server}"(으)로 표시했어요`);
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
    renderHomeNews();
    renderHomeCoupons();
    renderHomeTickerWidget();
    renderHomeServers();
    renderHomeQuick();
    renderSidebar();
    renderTickerBossQuick();
    initMap();
    initQuests();
    initDaily();
    initTools();
    initGlobal();
    setupSideBossClicks();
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
