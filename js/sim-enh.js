/* ELANCIA_M el-v12 — 강화 · 마법 부여 시뮬레이터
 * 확률표: data/rates.json (게임듀오 공식 확률 정보와 소수점까지 동일) · 강화 가능 장비: data/items.json (173종)
 * 시뮬레이터 탭의 하위 탭(직업 숙련 | 석판 축복 ↗ | 강화 | 마법 부여)을 맡는다. 데이터는 처음 열 때 지연 로드. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const fmtD = (n, d) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clampInt = (v, min, max, def) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };

  const paneJob = document.getElementById('simPaneJob');
  const paneEnhance = document.getElementById('simPaneEnhance');
  const paneEnchant = document.getElementById('simPaneEnchant');
  const subtabs = document.getElementById('simSubtabs');
  if (!subtabs || !paneEnhance || !paneEnchant) return;

  const MAX_LV = 12;
  const MAJORS = ['무기', '방어구', '장신구·의상'];
  const GRADES = ['일반', '고급', '희귀', '영웅', '전설'];

  // ════════════════════ 하위 탭 전환 ════════════════════
  function showPane(name) {
    if (name !== 'job' && name !== 'enhance' && name !== 'enchant') return;
    $$('.sim-subtab[data-sim-pane]', subtabs).forEach((b) => {
      const on = b.dataset.simPane === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const panes = { job: paneJob, enhance: paneEnhance, enchant: paneEnchant };
    Object.keys(panes).forEach((k) => { if (panes[k]) panes[k].hidden = k !== name; });
    if (name === 'enhance') ensureEnhance();
    if (name === 'enchant') ensureEnchant();
  }

  subtabs.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-sim-jump]');
    if (jump) {
      e.preventDefault();
      e.stopPropagation();
      const app = window.EL_APP;
      if (app && app.openCodex) app.openCodex('guild');
      if (app && app.switchTab) app.switchTab('codex');
      return;
    }
    const b = e.target.closest('[data-sim-pane]');
    if (b) showPane(b.dataset.simPane);
  });

  // ════════════════════ 공용 데이터 로드 · 파싱 ════════════════════
  const R = { enh: null, ench: null }; // R.enh = { normal:[12], blessed:[12] } · R.ench = 9 presets
  let ratesPromise = null;
  let itemsPromise = null;

  function parsePct(s) {
    if (s == null) return 0;
    const t = String(s).replace(/[%,\s]/g, '');
    if (!t || t === '-') return 0;
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : 0;
  }
  function fmtPct(x) { return `${Number(x.toFixed(4))}%`; }
  function fmtOdds(w) { return `${Number(Number(w).toFixed(4))}%`; }

  function parseRates(json) {
    const secs = (json && json.prob && json.prob.sections) || [];
    const enhSecs = secs.filter((s) => s && typeof s.t === 'string' && s.t.indexOf('강화 장비 >') >= 0 && Array.isArray(s.r) && Array.isArray(s.h) && s.h.indexOf('+1단계') >= 0);
    const parseEnhTable = (sec) => {
      const rows = [];
      sec.r.forEach((row) => {
        const lv = parseInt(String(row[0]).replace(/[^0-9]/g, ''), 10);
        if (!Number.isFinite(lv)) return;
        rows[lv] = { lv: lv, destroy: parsePct(row[1]), down: parsePct(row[2]), keep: parsePct(row[3]), up1: parsePct(row[4]), up2: parsePct(row[5]) };
      });
      for (let i = 0; i < MAX_LV; i++) if (!rows[i]) rows[i] = { lv: i, destroy: 0, down: 0, keep: 0, up1: 0, up2: 0 };
      return rows.slice(0, MAX_LV);
    };
    const normalSec = enhSecs.find((s) => s.t.indexOf('축복받은') < 0);
    const blessedSec = enhSecs.find((s) => s.t.indexOf('축복받은') >= 0);
    if (!normalSec || !blessedSec) throw new Error('강화 확률표를 찾지 못했어요');
    R.enh = { normal: parseEnhTable(normalSec), blessed: parseEnhTable(blessedSec) };

    const kindOrder = { '무기': 0, '방어구': 1, '장신구': 2 };
    const gradeOrder = { '희귀': 0, '영웅': 1, '전설': 2 };
    const presets = [];
    secs.forEach((sec) => {
      if (!sec || typeof sec.t !== 'string' || sec.t.indexOf('마법 부여 장비 >') < 0) return;
      const parts = sec.t.split('>');
      const mid = parts[1] || '';
      const tail = parts[2] || '';
      const mm = /(무기|방어구|장신구)\s*·\s*(희귀|영웅|전설)/.exec(mid);
      const cm = /갈리드\s*([\d,]+)/.exec(tail);
      if (!mm || !cm) return;
      const cost = parseInt(cm[1].replace(/,/g, ''), 10) || 0;
      const slots = [];
      const slotIdx = {};
      sec.r.forEach((row) => {
        const sname = row[0];
        if (!(sname in slotIdx)) { slotIdx[sname] = slots.length; slots.push({ name: sname, rows: [], valsByStat: {} }); }
        const sl = slots[slotIdx[sname]];
        const valRaw = String(row[2] || '');
        const num = parseFloat(valRaw.replace(/[^0-9.\-]/g, '')) || 0;
        sl.rows.push({ stat: row[1], val: valRaw, num: num, normal: parsePct(row[3]), blessed: parsePct(row[4]) });
      });
      slots.forEach((sl) => {
        const map = {};
        sl.rows.forEach((r) => { (map[r.stat] = map[r.stat] || []).push(r.num); });
        Object.keys(map).forEach((k) => { map[k] = [...new Set(map[k])].sort((a, b) => a - b); });
        sl.valsByStat = map;
      });
      presets.push({
        key: `${mm[1]}|${mm[2]}`, kind: mm[1], grade: mm[2], cost: cost, slots: slots,
        stoneNames: [sec.h[3] || '', sec.h[4] || ''], headers: sec.h
      });
    });
    presets.sort((a, b) => (kindOrder[a.kind] - kindOrder[b.kind]) || (gradeOrder[a.grade] - gradeOrder[b.grade]));
    if (!presets.length) throw new Error('마법 부여 확률표를 찾지 못했어요');
    R.ench = presets;
  }

  function loadRates() {
    if (ratesPromise) return ratesPromise;
    ratesPromise = fetch('./data/rates.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => { parseRates(j); return R; });
    ratesPromise.catch(() => { ratesPromise = null; });
    return ratesPromise;
  }

  function loadItems() {
    if (itemsPromise) return itemsPromise;
    itemsPromise = fetch('./data/items.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
      const cols = j.cols || [];
      const ix = {}; cols.forEach((c, k) => { ix[c] = k; });
      const out = [];
      (j.items || []).forEach((row) => {
        const enh = row[ix.enh];
        if (!Array.isArray(enh) || !enh.length) return;
        out.push({
          name: row[ix.name], grade: row[ix.grade] || '', major: row[ix.major] || '', sub: row[ix.sub] || '',
          abil: row[ix.abil] || '', price: row[ix.price], stats: row[ix.stats] || '', enh: enh, img: row[ix.img] || ''
        });
      });
      return out;
    });
    itemsPromise.catch(() => { itemsPromise = null; });
    return itemsPromise;
  }

  function iconHTML(img, name, size) {
    if (!img) return `<span class="esim-ico esim-ico-ph" style="width:${size}px;height:${size}px">${esc(String(name || '?').trim().slice(0, 1))}</span>`;
    return `<span class="esim-ico" style="width:${size}px;height:${size}px"><img src="${esc(img)}" alt="" width="${size}" height="${size}"></span>`;
  }

  // 목록 아이콘은 화면에 들어올 때만 하나씩 불러온다 (173장을 한꺼번에 요청하지 않게)
  let enhIconIO = null;
  function loadRowIcon(el) {
    const src = el.dataset.esimIco; if (!src || el.dataset.loaded) return;
    el.dataset.loaded = '1';
    const img = document.createElement('img');
    img.alt = ''; img.width = 32; img.height = 32; img.src = src;
    el.textContent = ''; el.appendChild(img);
  }
  function watchEnhIcons(box) {
    const targets = $$('[data-esim-ico]', box);
    if (typeof IntersectionObserver !== 'function') { targets.forEach(loadRowIcon); return; }
    if (enhIconIO) enhIconIO.disconnect();
    enhIconIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { loadRowIcon(en.target); enhIconIO.unobserve(en.target); } });
    }, { root: box, rootMargin: '120px 0px' });
    targets.forEach((el) => enhIconIO.observe(el));
  }
  function rowIconHTML(it) {
    if (!it.img) return `<span class="esim-ico esim-ico-ph" style="width:32px;height:32px">${esc(String(it.name || '?').trim().slice(0, 1))}</span>`;
    return `<span class="esim-ico esim-ico-load" data-esim-ico="${esc(it.img)}" style="width:32px;height:32px"></span>`;
  }

  // ════════════════════════════════════════════════════════════════════
  //  강화 시뮬레이터
  // ════════════════════════════════════════════════════════════════════
  const E = {
    items: null, loading: false,
    major: '', grade: '', q: '', sel: null,
    scroll: 'normal',
    level: 0, scrolls: 0, cost: 0, destroyed: 0, log: [], msg: '',
    target: 5, calcTarget: 5, calcFrom: '0',
    multi: { count: 10, items: [], round: 0, scrolls: 0, cost: 0, destroyed: 0, log: [], msg: '', goal: 5 }
  };

  function ensureEnhance() {
    if (E.items || E.loading) return;
    E.loading = true;
    paneEnhance.innerHTML = '<div class="esim"><p class="esim-msg">강화 데이터를 불러오는 중…</p></div>';
    Promise.all([loadItems(), loadRates()]).then(([items]) => {
      E.loading = false;
      E.items = items;
      if (!E.sel || !E.items.some((x) => x.name === E.sel)) {
        const def = E.items.find((x) => x.name === '보급용 튜닉') || E.items[0];
        E.sel = def ? def.name : null;
      }
      buildEnhanceUI();
    }).catch(() => {
      E.loading = false;
      paneEnhance.innerHTML = '<div class="esim"><p class="esim-msg">강화 시뮬레이터 데이터를 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p></div>';
    });
  }

  function selItem() { return E.items ? E.items.find((x) => x.name === E.sel) || null : null; }
  function enhTable(kind) { return R.enh[kind || E.scroll]; }

  function filteredItems() {
    const q = E.q.trim().toLowerCase();
    return E.items.filter((it) => (!E.major || it.major === E.major) && (!E.grade || it.grade === E.grade) && (!q || it.name.toLowerCase().indexOf(q) >= 0));
  }

  function buildEnhanceUI() {
    paneEnhance.innerHTML = `
    <div class="esim" id="esim">
      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">강화할 장비 고르기</h3>
          <span class="esim-note" id="esimCount"></span>
        </div>
        <div class="esim-filters">
          <div class="filter-chips" id="esimMajor" role="group" aria-label="분류 필터"></div>
          <div class="esim-frow">
            <select id="esimGrade" class="codex-select" aria-label="등급 필터"></select>
            <input id="esimQ" class="esim-search" type="search" placeholder="장비 이름 검색" aria-label="장비 이름 검색" autocomplete="off">
          </div>
        </div>
        <div class="esim-list" id="esimList" role="listbox" aria-label="강화 가능 장비 목록"></div>
      </section>

      <section class="esim-card">
        <div class="esim-picked" id="esimPicked"></div>
        <div class="esim-scrollrow">
          <span class="esim-lbl">강화 주문서</span>
          <div class="esim-seg" id="esimScroll" role="group" aria-label="강화 주문서 종류">
            <button type="button" class="esim-segbtn is-active" data-esim-scroll="normal" aria-pressed="true">일반 강화 주문서</button>
            <button type="button" class="esim-segbtn" data-esim-scroll="blessed" aria-pressed="false">축복받은 강화 주문서</button>
          </div>
        </div>
        <div class="esim-statgrid" id="esimStatGrid"></div>
        <div class="esim-acts">
          <button type="button" class="btn primary" id="esimRoll">1회 강화</button>
          <label class="esim-inline">목표 <select id="esimTarget" aria-label="자동 도전 목표 단계"></select></label>
          <button type="button" class="btn" id="esimAuto">목표까지 자동 도전</button>
          <button type="button" class="btn ghost" id="esimReset">초기화</button>
        </div>
        <p class="esim-msg" id="esimMsg" aria-live="polite"></p>
        <h4 class="esim-sub">최근 강화 기록 <small>최신순 · 최대 20줄</small></h4>
        <ol class="esim-log" id="esimLog"></ol>
      </section>

      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">기대값 계산기</h3>
          <span class="esim-note">파괴 시 +0 새 장비로 다시 도전한다고 가정한 정확 계산</span>
        </div>
        <div class="esim-calcrow">
          <label class="esim-inline">출발 <select id="esimCalcFrom" aria-label="기대값 출발 단계"></select></label>
          <label class="esim-inline">목표 <select id="esimCalcTarget" aria-label="기대값 목표 단계"></select></label>
        </div>
        <div class="table-scroll"><table class="esim-table esim-calc-table" id="esimCalcTable"></table></div>
        <p class="esim-hint" id="esimCalcHint"></p>
      </section>

      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">장신구 멀티강화</h3>
          <span class="esim-note">여러 개를 한 라운드씩 같이 강화 — 라운드별 생존·파괴 수</span>
        </div>
        <div class="esim-acts esim-macts">
          <label class="esim-inline">개수 <input id="esimMultiCount" type="number" min="1" max="50" step="1" inputmode="numeric" value="10" aria-label="멀티강화 장비 개수"></label>
          <button type="button" class="btn small primary" id="esimMultiInit">시작</button>
          <label class="esim-inline">목표 <select id="esimMultiGoal" aria-label="멀티강화 목표 단계"></select></label>
          <button type="button" class="btn small" id="esimMultiRound">1라운드</button>
          <button type="button" class="btn small" id="esimMultiAuto">목표까지 자동</button>
          <button type="button" class="btn small ghost" id="esimMultiReset">초기화</button>
        </div>
        <div class="esim-statgrid" id="esimMultiStats"></div>
        <p class="esim-msg" id="esimMultiMsg" aria-live="polite"></p>
        <div class="esim-mgrid" id="esimMultiGrid"></div>
        <ol class="esim-mlog" id="esimMultiLog"></ol>
      </section>

      <details class="esim-rates" id="esimRates">
        <summary>공식 강화 확률표 (+0 ~ +11) 펼치기</summary>
        <div id="esimRatesBody"></div>
      </details>
      <p class="fine">확률은 공개된 공식 확률 정보(강화 주문서) 표를 그대로 옮겼어요. 단계 비용은 장비 강화 표의 '비용(갈리드)' 열 그대로예요(장신구·직업의상은 12단계 모두 10 갈리드). 파괴되면 같은 장비의 +0 새 장비로 처음부터 다시 도전한다고 계산합니다.</p>
    </div>`;

    const root = $('#esim', paneEnhance);
    root.addEventListener('click', (e) => {
      const maj = e.target.closest('[data-esim-major]');
      if (maj) { E.major = maj.dataset.esimMajor; renderEnhMajor(); renderEnhList(); return; }
      const row = e.target.closest('[data-esim-item]');
      if (row) { selectEnhItem(row.dataset.esimItem); return; }
      const sc = e.target.closest('[data-esim-scroll]');
      if (sc) {
        const next = sc.dataset.esimScroll === 'blessed' ? 'blessed' : 'normal';
        if (next !== E.scroll) { E.scroll = next; E.msg = ''; renderEnhScroll(); renderEnhState(); renderEnhCalc(); renderEnhRates(); }
        return;
      }
      if (e.target.closest('#esimRoll')) { enhRollOnce(); return; }
      if (e.target.closest('#esimAuto')) { enhAuto(); return; }
      if (e.target.closest('#esimReset')) { enhReset(); return; }
      if (e.target.closest('#esimMultiInit')) { multiInit(); return; }
      if (e.target.closest('#esimMultiRound')) { multiRound(); return; }
      if (e.target.closest('#esimMultiAuto')) { multiAuto(); return; }
      if (e.target.closest('#esimMultiReset')) { multiReset(); return; }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'esimGrade') { E.grade = t.value; renderEnhList(); }
      else if (t.id === 'esimTarget') { E.target = clampInt(t.value, 1, MAX_LV, 5); }
      else if (t.id === 'esimCalcFrom') { E.calcFrom = t.value === 'cur' ? 'cur' : '0'; renderEnhCalc(); }
      else if (t.id === 'esimCalcTarget') { E.calcTarget = clampInt(t.value, 1, MAX_LV, 5); renderEnhCalc(); }
      else if (t.id === 'esimMultiGoal') { E.multi.goal = clampInt(t.value, 1, MAX_LV, 5); renderEnhMulti(); }
      else if (t.id === 'esimMultiCount') { E.multi.count = clampInt(t.value, 1, 50, 10); }
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'esimQ') { E.q = e.target.value; renderEnhList(); }
    });

    // 필터 · 셀렉트 초기화
    $('#esimGrade').innerHTML = '<option value="">전체 등급</option>' + GRADES.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
    const opts = (sel, val) => { sel.innerHTML = Array.from({ length: MAX_LV }, (_, i) => `<option value="${i + 1}">+${i + 1}</option>`).join(''); sel.value = String(val); };
    opts($('#esimTarget'), E.target);
    opts($('#esimCalcTarget'), E.calcTarget);
    opts($('#esimMultiGoal'), E.multi.goal);
    const cf = $('#esimCalcFrom');
    cf.innerHTML = `<option value="0">+0부터</option><option value="cur">현재 단계부터</option>`;
    cf.value = E.calcFrom;

    renderEnhMajor();
    renderEnhScroll();
    renderEnhList();
    scrollEnhSelIntoView();
    renderEnhPicked();
    renderEnhState();
    renderEnhCalc();
    renderEnhRates();
    renderEnhMulti();
  }

  function scrollEnhSelIntoView() {
    const box = $('#esimList'); if (!box) return;
    const sel = box.querySelector('.esim-row.is-sel'); if (!sel) return;
    const r = sel.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (!r.height || !b.height) return;
    if (r.top < b.top) box.scrollTop -= (b.top - r.top) + 4;
    else if (r.bottom > b.bottom) box.scrollTop += (r.bottom - b.bottom) + 4;
  }

  function renderEnhMajor() {
    const box = $('#esimMajor'); if (!box) return;
    const counts = {};
    E.items.forEach((it) => { counts[it.major] = (counts[it.major] || 0) + 1; });
    const list = [['', '전체', E.items.length]].concat(MAJORS.map((m) => [m, m, counts[m] || 0]));
    box.innerHTML = list.map(([v, l, n]) => `<button type="button" class="chip${E.major === v ? ' is-active' : ''}" data-esim-major="${esc(v)}" aria-pressed="${E.major === v}">${esc(l)} <small>${n}</small></button>`).join('');
  }

  function renderEnhScroll() {
    $$('#esimScroll [data-esim-scroll]').forEach((b) => {
      const on = b.dataset.esimScroll === E.scroll;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderEnhList() {
    const box = $('#esimList'); if (!box) return;
    const list = filteredItems();
    const cnt = $('#esimCount'); if (cnt) cnt.textContent = `${list.length}종 / 전체 ${E.items.length}종`;
    if (!list.length) { box.innerHTML = '<p class="esim-empty">조건에 맞는 장비가 없어요 — 필터나 검색어를 바꿔 보세요.</p>'; return; }
    box.innerHTML = list.map((it) => `
      <button type="button" class="esim-row${it.name === E.sel ? ' is-sel' : ''}" role="option" aria-selected="${it.name === E.sel}" data-esim-item="${esc(it.name)}">
        ${rowIconHTML(it)}
        <span class="esim-row-main">
          <span class="esim-row-name">${esc(it.name)}</span>
          <span class="esim-row-meta"><span class="esim-tag">${esc(it.grade)}</span><span class="esim-tag">${esc(it.major)} · ${esc(it.sub)}</span></span>
        </span>
      </button>`).join('');
    watchEnhIcons(box);
  }

  function renderEnhPicked() {
    const box = $('#esimPicked'); const it = selItem(); if (!box || !it) return;
    const lv = E.level;
    const curAdd = lv > 0 ? it.enh[lv - 1][1] : '';
    box.innerHTML = `
      ${iconHTML(it.img, it.name, 48)}
      <div class="esim-picked-main">
        <div class="esim-picked-name"><b>${esc(it.name)}</b> <span class="esim-tag">${esc(it.grade)}</span> <span class="esim-tag">${esc(it.major)} · ${esc(it.sub)}</span></div>
        <div class="esim-picked-line"><span class="esim-k">기본 능력치</span> ${esc(it.stats || '—')}</div>
        <div class="esim-picked-line esim-cur"><span class="esim-k">현재 +${lv}</span> <b id="esimNowStats">${esc(curAdd || '추가 능력치 없음')}</b></div>
        <div class="esim-picked-line esim-next" id="esimNextLine"></div>
      </div>`;
    fillEnhNext();
  }

  function fillEnhNext() {
    const el = $('#esimNextLine'); const it = selItem(); if (!el || !it) return;
    const lv = E.level;
    if (lv >= MAX_LV) { el.innerHTML = '<span class="esim-k">최대</span> +12 도달 — 더 강화할 수 없어요'; return; }
    const nx = it.enh[lv];
    el.innerHTML = `<span class="esim-k">다음 +${lv + 1}</span> ${esc(nx[1] || '—')} <span class="esim-next-cost">· ${fmt(nx[2] || 0)} G</span>`;
  }

  function enhLogRow(x) {
    const tag = x.out === 'destroy' ? '파괴' : x.out === 'up2' ? '+2단계' : x.out === 'up1' ? '+1단계' : x.out === 'keep' ? '유지' : x.out === 'down' ? '-1단계' : x.out;
    const to = x.out === 'destroy' ? '파괴' : `+${x.to}`;
    return `<li class="esim-logrow out-${esc(x.out)}"><span class="esim-log-go">+${x.from} → ${to}</span><span class="esim-log-tag">${esc(tag)}</span><span class="esim-log-n">${fmt(x.n)}번째 · ${x.scroll === 'blessed' ? '축복' : '일반'}</span></li>`;
  }

  function renderEnhState() {
    const it = selItem(); if (!it) return;
    const lv = E.level;
    const curAdd = lv > 0 ? it.enh[lv - 1][1] : '';
    const now = $('#esimNowStats'); if (now) now.textContent = curAdd || '추가 능력치 없음';
    fillEnhNext();
    const grid = $('#esimStatGrid');
    if (grid) grid.innerHTML = `
      <div class="esim-stat esim-stat-lv"><span>현재 단계</span><b id="esimLevel">+${lv}</b></div>
      <div class="esim-stat"><span>누적 주문서</span><b id="esimScrolls">${fmt(E.scrolls)}장</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="esimCost">${fmt(E.cost)} G</b></div>
      <div class="esim-stat"><span>파괴</span><b id="esimDestroyed">${fmt(E.destroyed)}회</b></div>`;
    const msg = $('#esimMsg');
    if (msg) msg.textContent = E.msg || `장비와 주문서를 고른 뒤 「1회 강화」나 「목표까지 자동 도전」을 눌러 보세요. (${E.scroll === 'blessed' ? '축복받은' : '일반'} 강화 주문서 확률 적용 중)`;
    const log = $('#esimLog');
    if (log) log.innerHTML = E.log.length ? E.log.slice(0, 20).map(enhLogRow).join('') : '<li class="esim-logempty">아직 강화 기록이 없어요.</li>';
  }

  function drawOutcome(row) {
    const parts = [['destroy', row.destroy], ['down', row.down], ['keep', row.keep], ['up1', row.up1], ['up2', row.up2]];
    let total = 0;
    parts.forEach((p) => { total += p[1]; });
    if (!(total > 0)) return 'keep';
    let x = Math.random() * total;
    for (let i = 0; i < parts.length; i++) { x -= parts[i][1]; if (x < 0) return parts[i][0]; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i][1] > 0) return parts[i][0];
    return 'keep';
  }

  function doRoll(it) {
    const lv = E.level;
    if (lv >= MAX_LV) return null;
    const row = enhTable()[lv];
    const out = drawOutcome(row);
    E.scrolls += 1;
    const stepCost = it.enh[lv] && it.enh[lv][2] != null ? it.enh[lv][2] : 0;
    E.cost += stepCost;
    let to = lv;
    if (out === 'destroy') { to = 0; E.destroyed += 1; }
    else if (out === 'down') to = Math.max(0, lv - 1);
    else if (out === 'up1') to = Math.min(MAX_LV, lv + 1);
    else if (out === 'up2') to = Math.min(MAX_LV, lv + 2);
    const entry = { out: out, from: lv, to: to, n: E.scrolls, scroll: E.scroll };
    E.level = to;
    E.log.unshift(entry);
    if (E.log.length > 40) E.log.length = 40;
    return entry;
  }

  function enhRollOnce() {
    const it = selItem(); if (!it) return;
    if (E.level >= MAX_LV) { E.msg = '이미 최대(+12)예요 — 초기화하거나 다른 장비를 고르세요.'; renderEnhState(); return; }
    const from = E.level;
    const entry = doRoll(it);
    if (!entry) return;
    const tag = entry.out === 'destroy' ? `파괴! ${it.name}이(가) 부서졌어요 — 새 장비 +0으로 리셋 (파괴 ${fmt(E.destroyed)}회)` :
      entry.out === 'up1' ? `성공! +${from} → +${entry.to} (+1단계)` :
      entry.out === 'up2' ? `대성공! +${from} → +${entry.to} (+2단계)` :
      entry.out === 'keep' ? `유지 — +${from} 그대로 (주문서만 소모)` :
      entry.out === 'down' ? `-1단계 — +${from} → +${entry.to}` : `+${from} → +${entry.to}`;
    E.msg = `${tag} · 방금 ${fmt(it.enh[from][2] || 0)} G · 누적 주문서 ${fmt(E.scrolls)}장 · ${fmt(E.cost)} G`;
    renderEnhState();
    renderEnhCalc();
  }

  function enhAuto() {
    const it = selItem(); if (!it) return;
    const target = E.target;
    if (E.level >= target) {
      E.msg = `이미 목표 +${target} 이상(+${E.level})이에요 — 목표를 올리거나 초기화하세요.`;
      renderEnhState(); return;
    }
    const cap = 1000;
    let tries = 0;
    const cost0 = E.cost, dest0 = E.destroyed;
    while (tries < cap && E.level < target) { doRoll(it); tries++; }
    if (E.level >= target) {
      E.msg = `🎯 목표 +${target} 도달! ${fmt(tries)}회 시도 · 주문서 ${fmt(tries)}장 · ${fmt(E.cost - cost0)} G 소모 · 파괴 ${fmt(E.destroyed - dest0)}회 (누적 주문서 ${fmt(E.scrolls)}장 · ${fmt(E.cost)} G · 파괴 ${fmt(E.destroyed)}회)`;
    } else {
      E.msg = `${fmt(cap)}회 시도 — 아직 목표 +${target} 미도달 (현재 +${E.level}) · 이번에 파괴 ${fmt(E.destroyed - dest0)}회. 다시 누르면 이어서 도전합니다.`;
    }
    renderEnhState();
    renderEnhCalc();
  }

  function enhReset() {
    E.level = 0; E.scrolls = 0; E.cost = 0; E.destroyed = 0; E.log = [];
    E.msg = '초기화했어요 — +0부터 다시 시작합니다.';
    renderEnhState();
    renderEnhCalc();
  }

  function selectEnhItem(name) {
    if (E.sel === name) return;
    E.sel = name;
    E.level = 0; E.scrolls = 0; E.cost = 0; E.destroyed = 0; E.log = [];
    E.msg = '';
    renderEnhList();
    renderEnhPicked();
    renderEnhState();
    renderEnhCalc();
  }

  // ── 기대값: 정확 선형연립방정식 풀이 (상태 0..target-1, target 이상은 도달) ──
  function solveLinear(A, B) {
    const n = A.length; const k = B[0].length;
    const a = A.map((r) => r.slice()); const b = B.map((r) => r.slice());
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
      if (Math.abs(a[piv][c]) < 1e-12) return null;
      if (piv !== c) { const ta = a[piv]; a[piv] = a[c]; a[c] = ta; const tb = b[piv]; b[piv] = b[c]; b[c] = tb; }
      const d = a[c][c];
      for (let j = c; j < n; j++) a[c][j] /= d;
      for (let j = 0; j < k; j++) b[c][j] /= d;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = a[r][c]; if (!f) continue;
        for (let j = c; j < n; j++) a[r][j] -= f * a[c][j];
        for (let j = 0; j < k; j++) b[r][j] -= f * b[c][j];
      }
    }
    return b;
  }

  function enhExpect(table, from, target, costs) {
    if (from >= target) return { scrolls: 0, cost: 0, destroyed: 0, p: 1 };
    const n = target;
    const M = [], B = [], Mp = [], bp = [];
    for (let lv = 0; lv < n; lv++) {
      const row = table[lv] || { destroy: 0, down: 0, keep: 0, up1: 0, up2: 0 };
      const tot = (row.destroy + row.down + row.keep + row.up1 + row.up2) || 1;
      const p = { destroy: row.destroy / tot, down: row.down / tot, keep: row.keep / tot, up1: row.up1 / tot, up2: row.up2 / tot };
      const m = new Array(n).fill(0), mp = new Array(n).fill(0);
      m[lv] += 1; mp[lv] += 1;
      bp[lv] = 0;
      const trans = [['destroy', 0], ['down', Math.max(0, lv - 1)], ['keep', lv], ['up1', lv + 1], ['up2', lv + 2]];
      trans.forEach(([key, tgt]) => {
        if (tgt < n) { m[tgt] -= p[key]; if (key !== 'destroy') mp[tgt] -= p[key]; }
        else if (key !== 'destroy') bp[lv] += p[key];
      });
      M.push(m); Mp.push(mp);
      B.push([1, costs[lv] || 0, p.destroy]);
    }
    const X = solveLinear(M, B);
    const P = solveLinear(Mp, bp.map((v) => [v]));
    if (!X || !P) return null;
    return { scrolls: X[from][0], cost: X[from][1], destroyed: X[from][2], p: P[from][0] };
  }

  function fmtProb(p) {
    const pc = p * 100;
    if (pc <= 0) return '0%';
    if (pc < 0.01) return '<0.01%';
    return `${fmtD(pc, 2)}%`;
  }

  function renderEnhCalc() {
    const tEl = $('#esimCalcTable'); const it = selItem(); if (!tEl || !it) return;
    const target = E.calcTarget;
    const from = E.calcFrom === 'cur' ? E.level : 0;
    const costs = it.enh.map((x) => x[2] || 0);
    const rn = enhExpect(R.enh.normal, from, target, costs);
    const rb = enhExpect(R.enh.blessed, from, target, costs);
    const row = (label, fn, cls) => `<tr><td>${label}</td>${[rn, rb].map((r) => `<td class="rt-num esim-calc-num${cls ? ' ' + cls : ''}">${r ? fn(r) : '—'}</td>`).join('')}</tr>`;
    tEl.innerHTML = `<thead><tr><th>기대값 (+${from} → +${target})</th><th>일반 강화 주문서</th><th>축복받은 강화 주문서</th></tr></thead><tbody>
      ${row('예상 주문서', (r) => `${fmtD(r.scrolls, 1)}장`)}
      ${row('예상 갈리드', (r) => `${fmt(Math.round(r.cost))} G`)}
      ${row('예상 파괴 장비', (r) => `${fmtD(r.destroyed, 2)}개`)}
      ${row('무파괴 성공 확률', (r) => fmtProb(r.p))}
    </tbody>`;
    const hint = $('#esimCalcHint');
    if (hint) hint.textContent = from >= target ? `이미 +${from}은(는) 목표 +${target} 이상이에요 — 출발/목표를 바꿔 보세요.` :
      `${it.name}의 단계 비용(갈리드) 표 기준 · 출발 +${from} → 목표 +${target} · 파괴되면 +0 새 장비로 다시 도전한다고 가정합니다. 축복받은 주문서는 +1·+2단계 동시 상승과 '유지'가 있어 기대값이 훨씬 낮아요.`;
  }

  function renderEnhRates() {
    const box = $('#esimRatesBody'); if (!box || !R.enh) return;
    const mk = (label, key) => {
      const rows = R.enh[key];
      return `<div class="esim-rt${E.scroll === key ? ' is-on' : ''}">
        <div class="esim-rt-head">${label}</div>
        <div class="table-scroll"><table class="esim-table esim-rtable">
          <thead><tr><th>현재 단계</th><th>파괴</th><th>-1단계</th><th>유지</th><th>+1단계</th><th>+2단계</th></tr></thead>
          <tbody>${rows.map((r) => `<tr><td>+${r.lv}</td>${['destroy', 'down', 'keep', 'up1', 'up2'].map((k) => `<td class="rt-num${r[k] ? '' : ' rt-dash'}">${r[k] ? fmtPct(r[k]) : '-'}</td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>
      </div>`;
    };
    box.innerHTML = mk('일반 강화 주문서', 'normal') + mk('축복받은 강화 주문서', 'blessed') +
      `<p class="esim-hint">굵은 테두리 표가 지금 선택한 주문서 확률이에요 (+0 → +1, +1 → +2 순서).</p>`;
  }

  // ── 장신구 멀티강화 ──
  function multiInit() {
    const inp = $('#esimMultiCount');
    const n = clampInt(inp ? inp.value : 10, 1, 50, 10);
    if (inp) inp.value = n;
    const m = E.multi;
    m.count = n;
    m.items = []; for (let i = 0; i < n; i++) m.items.push(0);
    m.round = 0; m.scrolls = 0; m.cost = 0; m.destroyed = 0; m.log = [];
    m.msg = `${n}개 장비를 +0으로 준비했어요. 「1라운드」를 누르면 살아있는 장비가 모두 한 번씩 강화에 도전합니다.`;
    renderEnhMulti();
  }

  function multiRoundCore(it) {
    const m = E.multi;
    const table = enhTable();
    let aliveBefore = 0, destroyedN = 0, scrollsN = 0, costN = 0;
    m.items = m.items.map((lv) => {
      if (lv < 0) return lv;
      aliveBefore++;
      if (lv >= MAX_LV) return lv;
      const out = drawOutcome(table[lv]);
      m.scrolls++; scrollsN++;
      const c = it.enh[lv] && it.enh[lv][2] != null ? it.enh[lv][2] : 0;
      m.cost += c; costN += c;
      if (out === 'destroy') { m.destroyed++; destroyedN++; return -1; }
      if (out === 'down') return Math.max(0, lv - 1);
      if (out === 'up1') return Math.min(MAX_LV, lv + 1);
      if (out === 'up2') return Math.min(MAX_LV, lv + 2);
      return lv;
    });
    m.round++;
    const aliveAfter = m.items.filter((v) => v >= 0).length;
    m.log.unshift({ r: m.round, aliveBefore: aliveBefore, aliveAfter: aliveAfter, destroyed: destroyedN, scrolls: scrollsN, cost: costN });
    if (m.log.length > 30) m.log.length = 30;
    return { aliveBefore: aliveBefore, aliveAfter: aliveAfter, destroyedN: destroyedN, scrollsN: scrollsN, costN: costN };
  }

  function multiRound() {
    const it = selItem(); if (!it) return;
    const m = E.multi;
    if (!m.items.length) { m.msg = '먼저 개수를 정하고 「시작」을 눌러 주세요.'; renderEnhMulti(); return; }
    if (!m.items.some((v) => v >= 0)) { m.msg = '살아있는 장비가 없어요 — 「초기화」 후 다시 「시작」하세요.'; renderEnhMulti(); return; }
    if (!m.items.some((v) => v >= 0 && v < MAX_LV)) { m.msg = '모든 장비가 이미 +12예요.'; renderEnhMulti(); return; }
    const r = multiRoundCore(it);
    m.msg = `라운드 ${m.round} — 생존 ${r.aliveAfter} / ${m.count} · 이번 라운드 파괴 ${r.destroyedN}개 · 주문서 ${fmt(r.scrollsN)}장 · ${fmt(r.costN)} G · 누적 ${fmt(m.scrolls)}장 / ${fmt(m.cost)} G`;
    renderEnhMulti();
  }

  function multiAuto() {
    const it = selItem(); if (!it) return;
    const m = E.multi;
    if (!m.items.length) {
      const inp = $('#esimMultiCount');
      const n = clampInt(inp ? inp.value : 10, 1, 50, 10);
      if (inp) inp.value = n;
      m.count = n; m.items = []; for (let i = 0; i < n; i++) m.items.push(0);
      m.round = 0; m.scrolls = 0; m.cost = 0; m.destroyed = 0; m.log = [];
    }
    const goal = m.goal;
    let guard = 0;
    while (guard < 100) {
      const alive = m.items.filter((v) => v >= 0);
      if (!alive.length) break;
      if (!alive.some((v) => v < goal)) break;
      const before = m.scrolls;
      multiRoundCore(it);
      guard++;
      if (m.scrolls === before) break;
    }
    const alive = m.items.filter((v) => v >= 0);
    if (!alive.length) m.msg = `전멸! ${m.round}라운드 · 주문서 ${fmt(m.scrolls)}장 · ${fmt(m.cost)} G · 파괴 ${fmt(m.destroyed)}개`;
    else if (alive.every((v) => v >= goal)) m.msg = `🎯 목표 +${goal} 달성! 생존 ${alive.length} / ${m.count} · ${m.round}라운드 · 주문서 ${fmt(m.scrolls)}장 · ${fmt(m.cost)} G · 파괴 ${fmt(m.destroyed)}개`;
    else m.msg = `${m.round}라운드까지 진행 — 생존 ${alive.length} / ${m.count} · 목표 미달. 다시 누르면 이어서 진행합니다.`;
    renderEnhMulti();
  }

  function multiReset() {
    const m = E.multi;
    m.items = []; m.round = 0; m.scrolls = 0; m.cost = 0; m.destroyed = 0; m.log = [];
    m.msg = '멀티강화를 초기화했어요.';
    renderEnhMulti();
  }

  function renderEnhMulti() {
    const grid = $('#esimMultiStats'); if (!grid) return;
    const m = E.multi;
    const alive = m.items.filter((v) => v >= 0).length;
    grid.innerHTML = `
      <div class="esim-stat esim-stat-lv"><span>생존</span><b id="esimMultiAlive">${alive} / ${m.items.length || m.count}</b></div>
      <div class="esim-stat"><span>라운드</span><b id="esimMultiRoundNo">${m.round}</b></div>
      <div class="esim-stat"><span>누적 주문서</span><b id="esimMultiScrolls">${fmt(m.scrolls)}장</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="esimMultiCost">${fmt(m.cost)} G</b></div>
      <div class="esim-stat"><span>파괴</span><b id="esimMultiDestroyed">${fmt(m.destroyed)}개</b></div>`;
    const mg = $('#esimMultiGrid');
    if (mg) mg.innerHTML = m.items.length ? m.items.map((lv, i) => lv < 0 ? `<span class="esim-mitem is-dead">${i + 1}<small>파괴</small></span>` : `<span class="esim-mitem${lv >= m.goal ? ' is-goal' : ''}">${i + 1}<small>+${lv}</small></span>`).join('')
      : '<span class="esim-empty">아직 시작 전이에요 — 개수를 정하고 「시작」을 누르세요.</span>';
    const ml = $('#esimMultiLog');
    if (ml) ml.innerHTML = m.log.length ? m.log.slice(0, 12).map((x) => `<li class="esim-mlogrow"><b>라운드 ${x.r}</b><span>생존 ${x.aliveAfter} / ${x.aliveBefore}</span><span>파괴 −${x.destroyed}</span><span>주문서 ${x.scrolls}장 · ${fmt(x.cost)} G</span></li>`).join('') : '<li class="esim-logempty">라운드 기록이 여기 쌓여요.</li>';
    const msg = $('#esimMultiMsg');
    if (msg) msg.textContent = m.msg || '개수를 정하고 「시작」을 누른 뒤 「1라운드」나 「목표까지 자동」을 눌러 보세요.';
  }

  // ════════════════════════════════════════════════════════════════════
  //  마법 부여 시뮬레이터
  // ════════════════════════════════════════════════════════════════════
  const C = {
    loading: false, presets: null,
    key: null, stone: 'normal',
    attempts: 0, gal: 0, stones: 0,
    now: null, recent: [], msg: '',
    targetStat: '', targetMin: ''
  };

  function ensureEnchant() {
    if (C.presets || C.loading) return;
    C.loading = true;
    paneEnchant.innerHTML = '<div class="ench"><p class="esim-msg">마법 부여 데이터를 불러오는 중…</p></div>';
    loadRates().then(() => {
      C.loading = false;
      C.presets = R.ench;
      if (!C.key || !C.presets.some((p) => p.key === C.key)) C.key = C.presets[0].key;
      buildEnchantUI();
    }).catch(() => {
      C.loading = false;
      paneEnchant.innerHTML = '<div class="ench"><p class="esim-msg">마법 부여 시뮬레이터 데이터를 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p></div>';
    });
  }

  function curPreset() { return C.presets ? C.presets.find((p) => p.key === C.key) || C.presets[0] : null; }

  function buildEnchantUI() {
    paneEnchant.innerHTML = `
    <div class="ench" id="ench">
      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">마법 부여 시뮬레이터</h3>
          <span class="esim-note">공식 9종 조합 · 슬롯별 독립 확률</span>
        </div>
        <div class="ench-presets" id="enchPresets" role="group" aria-label="장비 종류 · 등급 조합"></div>
        <div class="esim-scrollrow">
          <span class="esim-lbl">부여석</span>
          <div class="esim-seg" id="enchStone" role="group" aria-label="마법 부여석 종류">
            <button type="button" class="esim-segbtn is-active" data-ench-stone="normal" aria-pressed="true">일반 마법 부여석</button>
            <button type="button" class="esim-segbtn" data-ench-stone="blessed" aria-pressed="false">축복받은 마법 부여석</button>
          </div>
        </div>
        <p class="ench-meta" id="enchMeta"></p>
        <div class="esim-statgrid" id="enchStats"></div>
        <div class="esim-acts">
          <button type="button" class="btn primary" id="enchRoll1">1회 부여</button>
          <button type="button" class="btn" id="enchRoll10">10회 부여</button>
          <button type="button" class="btn ghost" id="enchReset">초기화</button>
        </div>
        <div class="ench-target">
          <label class="esim-inline">목표 능력치 <select id="enchTargetStat" aria-label="목표 능력치"></select></label>
          <label class="esim-inline">최소 수치 <select id="enchTargetMin" aria-label="목표 최소 수치"></select></label>
          <button type="button" class="btn" id="enchTargetGo">목표 옵션 자동 돌리기</button>
        </div>
        <p class="esim-hint" id="enchTargetOdds"></p>
        <p class="esim-msg" id="enchMsg" aria-live="polite"></p>
      </section>

      <section class="esim-card">
        <div class="esim-cardhead"><h3 class="esim-h">현재 결과</h3><span class="esim-note" id="enchNowMeta"></span></div>
        <div class="ench-now" id="enchNow"></div>
      </section>

      <section class="esim-card">
        <div class="esim-cardhead"><h3 class="esim-h">최근 결과 비교</h3><span class="esim-note">최신 5회 나란히 비교 · 초록 테두리 = 그 능력치의 최고 수치</span></div>
        <div class="ench-recent" id="enchRecent"></div>
      </section>

      <details class="esim-rates" id="enchRates">
        <summary>전체 슬롯 공식 확률표 펼치기</summary>
        <div id="enchRatesBody"></div>
      </details>
      <p class="fine">확률은 게임듀오 공식 확률 정보(마법 부여 장비) 표를 그대로 옮겼어요. 1회 부여마다 각 슬롯이 독립적으로 확률을 굴립니다. 「최고 수치」 표시는 그 슬롯에서 해당 능력치가 가질 수 있는 가장 높은 수치(수치가 여러 개인 능력치만)를 뽑았을 때 나타나요.</p>
    </div>`;

    const root = $('#ench', paneEnchant);
    root.addEventListener('click', (e) => {
      const pb = e.target.closest('[data-ench-preset]');
      if (pb) { selectPreset(pb.dataset.enchPreset); return; }
      const sb = e.target.closest('[data-ench-stone]');
      if (sb) { const st = sb.dataset.enchStone === 'blessed' ? 'blessed' : 'normal'; if (st !== C.stone) { C.stone = st; renderEnchStone(); renderEnchMeta(); renderEnchTargetOdds(); renderEnchRates(); renderEnchStats(); renderEnchNow(); renderEnchRecent(); } return; }
      if (e.target.closest('#enchRoll1')) { enchRoll(1); return; }
      if (e.target.closest('#enchRoll10')) { enchRoll(10); return; }
      if (e.target.closest('#enchReset')) { enchReset(); return; }
      if (e.target.closest('#enchTargetGo')) { enchAuto(); return; }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'enchTargetStat') { C.targetStat = t.value; fillEnchMin(true); renderEnchTargetOdds(); }
      else if (t.id === 'enchTargetMin') { C.targetMin = t.value; renderEnchTargetOdds(); }
    });

    renderEnchPresets();
    renderEnchStone();
    renderEnchTarget();
    renderEnchMeta();
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchRates();
    renderEnchMsg();
  }

  function renderEnchPresets() {
    const box = $('#enchPresets'); if (!box) return;
    box.innerHTML = C.presets.map((p) => `<button type="button" class="ench-preset${p.key === C.key ? ' is-active' : ''}" data-ench-preset="${esc(p.key)}" aria-pressed="${p.key === C.key}"><b>${esc(p.kind)} · ${esc(p.grade)}</b><small>${p.slots.length}슬롯 · ${fmt(p.cost)} G</small></button>`).join('');
  }

  function renderEnchStone() {
    $$('#enchStone [data-ench-stone]').forEach((b) => {
      const on = b.dataset.enchStone === C.stone;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderEnchMeta() {
    const el = $('#enchMeta'); const p = curPreset(); if (!el || !p) return;
    const stoneName = p.stoneNames[C.stone === 'blessed' ? 1 : 0] || (C.stone === 'blessed' ? '축복받은 마법 부여석' : '마법 부여석');
    el.innerHTML = `<b>${esc(p.kind)} · ${esc(p.grade)} 장비</b> · 슬롯 <b>${p.slots.length}개</b> · 1회 <b>${fmt(p.cost)} G</b> · 사용 부여석: ${esc(stoneName)}`;
  }

  function renderEnchStats() {
    const box = $('#enchStats'); if (!box) return;
    box.innerHTML = `
      <div class="esim-stat"><span>누적 부여</span><b id="enchAttempts">${fmt(C.attempts)}회</b></div>
      <div class="esim-stat"><span>누적 부여석</span><b id="enchStones">${fmt(C.stones)}개</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="enchGal">${fmt(C.gal)} G</b></div>`;
  }

  function presetStatsMap(p) {
    const map = new Map();
    p.slots.forEach((sl) => sl.rows.forEach((r) => { if (!map.has(r.stat)) map.set(r.stat, new Set()); map.get(r.stat).add(r.num); }));
    return map;
  }

  function renderEnchTarget() {
    const p = curPreset(); if (!p) return;
    const map = presetStatsMap(p);
    const stats = [...map.keys()];
    if (stats.indexOf(C.targetStat) < 0) C.targetStat = stats[0] || '';
    const sEl = $('#enchTargetStat');
    if (!sEl) return;
    sEl.innerHTML = stats.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    sEl.value = C.targetStat;
    fillEnchMin(false);
    renderEnchTargetOdds();
  }

  function fillEnchMin(keepIfValid) {
    const p = curPreset(); if (!p) return;
    const map = presetStatsMap(p);
    const vals = [...(map.get(C.targetStat) || [])].sort((a, b) => a - b);
    const mEl = $('#enchTargetMin'); if (!mEl) return;
    mEl.innerHTML = vals.map((v) => `<option value="${v}">+${v} 이상</option>`).join('');
    if (!keepIfValid || vals.indexOf(+C.targetMin) < 0) C.targetMin = vals.length ? String(vals[0]) : '';
    mEl.value = C.targetMin;
  }

  function enchTargetProb(p, stat, min) {
    let survive = 1;
    const key = C.stone === 'blessed' ? 'blessed' : 'normal';
    p.slots.forEach((sl) => {
      let tot = 0, hit = 0;
      sl.rows.forEach((r) => { tot += r[key]; if (r.stat === stat && r.num >= min) hit += r[key]; });
      if (tot > 0) survive *= (1 - hit / tot);
    });
    return 1 - survive;
  }

  function renderEnchTargetOdds() {
    const el = $('#enchTargetOdds'); const p = curPreset(); if (!el || !p || !C.targetStat || C.targetMin === '') return;
    const min = +C.targetMin;
    const pr = enchTargetProb(p, C.targetStat, min);
    el.textContent = pr > 0 ? `1회 부여에서 「${C.targetStat} +${min} 이상」이(가) 아무 슬롯에나 나올 확률 약 ${fmtProb(pr)} · 평균 ${pr >= 1 ? '1' : fmtD(1 / pr, 1)}회마다 1번` : `이 조합에서는 「${C.targetStat} +${min} 이상」이 나오지 않아요.`;
  }

  function rollEnchant(p, stone) {
    const key = stone === 'blessed' ? 'blessed' : 'normal';
    return p.slots.map((sl) => {
      let total = 0;
      for (let i = 0; i < sl.rows.length; i++) total += sl.rows[i][key];
      let x = Math.random() * total;
      let pick = sl.rows[sl.rows.length - 1];
      for (let i = 0; i < sl.rows.length; i++) { x -= sl.rows[i][key]; if (x < 0) { pick = sl.rows[i]; break; } }
      const w = pick[key];
      const vals = sl.valsByStat[pick.stat] || [];
      const isMax = vals.length > 1 && pick.num === vals[vals.length - 1];
      return { slot: sl.name, stat: pick.stat, val: pick.val, num: pick.num, w: w, odds: fmtOdds(w), isMax: isMax };
    });
  }

  function slotCardHTML(c) {
    return `<div class="ench-slot${c.isMax ? ' is-max' : ''}">
      <span class="ench-slot-no">${esc(c.slot)}</span>
      <b class="ench-slot-stat">${esc(c.stat)} <span class="ench-slot-val">${esc(c.val)}</span></b>
      ${c.isMax ? '<span class="ench-badge">최고 수치</span>' : ''}
      <small class="ench-slot-odds">확률 ${esc(c.odds)}</small>
    </div>`;
  }

  function revSlotHTML(c) {
    return `<li class="ench-rev-slot${c.isMax ? ' is-max' : ''}"><span class="ench-rev-no">${esc(String(c.slot).replace(/\s*슬롯$/, ''))}</span><span class="ench-rev-stat">${esc(c.stat)}</span><b>${esc(c.val)}</b>${c.isMax ? '<em class="ench-maxmark">최고</em>' : ''}</li>`;
  }

  function renderEnchNow() {
    const box = $('#enchNow'); if (!box) return;
    const meta = $('#enchNowMeta');
    if (!C.now) {
      box.innerHTML = '<p class="esim-empty">「1회 부여」를 누르면 슬롯별 결과가 여기에 나와요.</p>';
      if (meta) meta.textContent = '';
      return;
    }
    if (meta) meta.textContent = `${fmt(C.now.n)}회차 · ${C.now.stone === 'blessed' ? '축복받은' : '일반'} 부여석`;
    box.innerHTML = C.now.cells.map(slotCardHTML).join('');
  }

  function renderEnchRecent() {
    const box = $('#enchRecent'); if (!box) return;
    if (!C.recent.length) { box.innerHTML = '<p class="esim-empty">최근 5회 결과가 여기에 나란히 쌓여 비교할 수 있어요.</p>'; return; }
    box.innerHTML = C.recent.map((r, i) => {
      const maxN = r.cells.filter((c) => c.isMax).length;
      return `<article class="ench-rev${i === 0 ? ' is-latest' : ''}" data-ench-rev="${r.n}">
        <header><b>${fmt(r.n)}회차</b>${i === 0 ? '<span class="ench-rev-new">방금</span>' : ''}${r.stone === 'blessed' ? '<span class="ench-rev-stone">축복</span>' : ''}<span class="ench-rev-max">최고 ${maxN}</span></header>
        <ul>${r.cells.map(revSlotHTML).join('')}</ul>
      </article>`;
    }).join('');
  }

  function renderEnchMsg() {
    const el = $('#enchMsg'); if (!el) return;
    el.textContent = C.msg || '「1회 부여」·「10회 부여」로 슬롯별 결과를 굴려 보세요.';
  }

  function renderEnchRates() {
    const box = $('#enchRatesBody'); const p = curPreset(); if (!box || !p) return;
    const sum = box.closest('details');
    const sm = sum && sum.querySelector('summary');
    if (sm) sm.textContent = `전체 슬롯 공식 확률표 펼치기 — ${p.kind} · ${p.grade} (${p.slots.length}슬롯 · ${fmt(p.cost)} G)`;
    const head = p.headers || [];
    const rows = [];
    p.slots.forEach((sl) => sl.rows.forEach((r) => {
      rows.push(`<tr><td>${esc(sl.name)}</td><td>${esc(r.stat)}</td><td>${esc(r.val)}</td><td class="rt-num${C.stone === 'normal' ? ' ench-col-on' : ''}">${fmtOdds(r.normal)}</td><td class="rt-num${C.stone === 'blessed' ? ' ench-col-on' : ''}">${fmtOdds(r.blessed)}</td></tr>`);
    }));
    const totalRows = p.slots.reduce((a, sl) => a + sl.rows.length, 0);
    box.innerHTML = `<div class="table-scroll"><table class="esim-table esim-rtable ench-rtable">
      <thead><tr><th>슬롯</th><th>능력치</th><th>수치</th><th title="${esc(head[3] || '')}">일반 마법 부여석</th><th title="${esc(head[4] || '')}">축복받은 마법 부여석</th></tr></thead>
      <tbody>${rows.join('')}</tbody></table></div>
      <p class="esim-hint">공식 확률표 그대로 ${totalRows}행이에요. 지금 고른 부여석(${C.stone === 'blessed' ? '축복받은' : '일반'}) 열을 진하게 표시했어요 — 사용 부여석: ${esc(head[C.stone === 'blessed' ? 4 : 3] || '')}.</p>`;
  }

  function selectPreset(key) {
    if (C.key === key) return;
    const p = C.presets.find((x) => x.key === key);
    if (!p) return;
    C.key = key;
    C.attempts = 0; C.gal = 0; C.stones = 0;
    C.now = null; C.recent = []; C.msg = '';
    C.targetStat = '';
    renderEnchPresets();
    renderEnchTarget();
    renderEnchMeta();
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchRates();
    renderEnchMsg();
  }

  function enchRoll(times) {
    const p = curPreset(); if (!p) return;
    let maxRounds = 0;
    for (let k = 0; k < times; k++) {
      const cells = rollEnchant(p, C.stone);
      C.attempts++; C.gal += p.cost; C.stones++;
      const rec = { n: C.attempts, cells: cells, stone: C.stone };
      C.now = rec;
      if (cells.some((c) => c.isMax)) maxRounds++;
      C.recent.unshift(rec);
    }
    if (C.recent.length > 5) C.recent.length = 5;
    const last = C.now;
    const lastMax = last.cells.filter((c) => c.isMax).length;
    if (times === 1) {
      C.msg = `부여 완료 — ${last.cells.map((c) => `${c.stat} ${c.val}`).join(' · ')}${lastMax ? ` (최고 수치 ${lastMax}개!)` : ''}`;
    } else {
      C.msg = `${times}회 부여 완료 — 최고 수치가 나온 회차 ${maxRounds}번 / ${times}회 · 누적 ${fmt(C.attempts)}회 · ${fmt(C.gal)} G`;
    }
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchMsg();
  }

  function enchAuto() {
    const p = curPreset(); if (!p) return;
    if (!C.targetStat || C.targetMin === '') { C.msg = '먼저 목표 능력치와 최소 수치를 골라 주세요.'; renderEnchMsg(); return; }
    const stat = C.targetStat, min = +C.targetMin;
    const cap = 1000;
    let tries = 0, found = false;
    for (let k = 0; k < cap; k++) {
      const cells = rollEnchant(p, C.stone);
      C.attempts++; C.gal += p.cost; C.stones++;
      tries++;
      const rec = { n: C.attempts, cells: cells, stone: C.stone };
      C.now = rec;
      C.recent.unshift(rec);
      if (cells.some((c) => c.stat === stat && c.num >= min)) { found = true; break; }
    }
    if (C.recent.length > 5) C.recent.length = 5;
    if (found) C.msg = `🎯 목표 옵션 발견! ${fmt(tries)}회 만에 「${stat} +${min} 이상」 등장 (누적 ${fmt(C.attempts)}회 · ${fmt(C.gal)} G)`;
    else C.msg = `${fmt(cap)}회 도전 — 아직 「${stat} +${min} 이상」이 안 나왔어요. 다시 누르면 이어서 도전합니다 (누적 ${fmt(C.attempts)}회 · ${fmt(C.gal)} G).`;
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchMsg();
  }

  function enchReset() {
    C.attempts = 0; C.gal = 0; C.stones = 0; C.now = null; C.recent = []; C.msg = '초기화했어요.';
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchMsg();
  }

  // 테스트·디버그용 핸들 (앱 내부 상태 읽기 전용 노출)
  window.EL_FORGE = {
    getEnhState: () => ({ sel: E.sel, scroll: E.scroll, level: E.level, scrolls: E.scrolls, cost: E.cost, destroyed: E.destroyed, log: E.log.length, target: E.target, calcTarget: E.calcTarget, calcFrom: E.calcFrom, multi: { count: E.multi.count, items: E.multi.items.slice(), round: E.multi.round, scrolls: E.multi.scrolls, cost: E.multi.cost, destroyed: E.multi.destroyed, goal: E.multi.goal } }),
    getEnchState: () => ({ key: C.key, stone: C.stone, attempts: C.attempts, gal: C.gal, stones: C.stones, now: C.now ? C.now.cells : null, recent: C.recent.length, targetStat: C.targetStat, targetMin: C.targetMin }),
    showPane
  };
})();
