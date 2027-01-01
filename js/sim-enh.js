/* ELANCIA_M el-v13 — 강화 · 마법 부여 시뮬레이터 (대장간 강화 팝업 · 손맛 연출 · WebAudio 합성 효과음)
 * 확률표: data/rates.json (게임듀오 공식 확률 정보와 소수점까지 동일) · 강화 가능 장비: data/items.json (173종)
 * 시뮬레이터 탭의 하위 탭(직업 숙련 | 석판 축복 ↗ | 강화 | 마법 부여)을 맡는다. 데이터는 처음 열 때 지연 로드.
 * el-v13: 강화 목록에서 장비를 누르면 전용 대장간 강화 팝업(.esim-modal)이 열리고, 그 안의 스테이지(.esim-stage)에서
 * 차지 → 성공/대성공/고강/유지/파괴 연출(순수 CSS·DOM 파티클)과 오리지널 WebAudio 효과음이 터진다. 외부 이미지·사운드 파일 0.
 * el-v18: 마법 부여 전용 팝업(#ecsimModal — 장비 조합 카드를 누르면 열림) · 장신구 멀티강화 전용 팝업(#esimMultiModal —
 * 「멀티강화 열기」로 열림). 둘 다 .esim-modal 스타일과 하단 고정 실행 바(.esim-modal-foot)를 공유한다. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const fmtD = (n, d) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clampInt = (v, min, max, def) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };

  const paneJob = document.getElementById('simPaneJob');
  const paneTablet = document.getElementById('simPaneTablet'); // el-v14: 석판 축복 시뮬레이터 (도감 → 시뮬레이터 탭으로 통합)
  const paneResearch = document.getElementById('simPaneResearch'); // el-v15: 길드 연구 시뮬레이터
  const paneEnhance = document.getElementById('simPaneEnhance');
  const paneEnchant = document.getElementById('simPaneEnchant');
  const paneRes = document.getElementById('simPaneRes'); // el-v16: 공명 시뮬레이터 (js/sim-res.js)
  const paneWardrobe = document.getElementById('simPaneWardrobe'); // el-v19: 의상실 마일스톤 계산기 (js/sim-calc.js)
  const paneMana = document.getElementById('simPaneMana'); // el-v19: 마나회복 수급 체크·합계 계산기 (js/sim-calc.js)
  const subtabs = document.getElementById('simSubtabs');
  if (!subtabs || !paneEnhance || !paneEnchant) return;

  const MAX_LV = 12;
  const MAJORS = ['무기', '방어구', '장신구·의상'];
  const GRADES = ['일반', '고급', '희귀', '영웅', '전설'];

  // ════════════════════ el-v13: 손맛 연출 · 효과음 설정 ════════════════════
  const FX_KEYS = { fx: 'el_m_enh_fx', sfx: 'el_m_enh_sfx' };
  const FX = { fx: true, sfx: true, busy: false, chargeTimer: null, lastFocus: null, multiLastFocus: null, enchLastFocus: null, run: 0, seed: 20261231 };
  function readFlag(key, def) { try { const v = localStorage.getItem(key); if (v === '0') return false; if (v === '1') return true; } catch (e) {} return def; }
  function writeFlag(key, on) { try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) {} }
  FX.fx = readFlag(FX_KEYS.fx, true);
  FX.sfx = readFlag(FX_KEYS.sfx, true);
  const mqReduce = (typeof window.matchMedia === 'function') ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduceMotion() { return !!(mqReduce && mqReduce.matches); }
  if (mqReduce && mqReduce.addEventListener) mqReduce.addEventListener('change', () => { try { syncFxToggles(); } catch (e) {} });
  // 파티클 배치는 강화 확률(Math.random)과 완전히 분리된 자체 시드로 뽑는다
  function fxRand() { FX.seed = (FX.seed * 1103515245 + 12345) & 0x7fffffff; return FX.seed / 0x7fffffff; }

  // ── 오리지널 WebAudio 합성 효과음 (외부 파일 0 · 사용자 클릭 시점에만 AudioContext lazy init) ──
  let AC = null;
  function getAC() {
    if (AC) return AC;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try { AC = new Ctor(); } catch (e) { AC = null; }
    return AC;
  }
  function resumeAC(ctx) { try { if (ctx && ctx.state === 'suspended' && ctx.resume) { const pr = ctx.resume(); if (pr && pr.catch) pr.catch(() => {}); } } catch (e) {} }
  function sfxTone(ctx, t, freq, dur, o) {
    o = o || {};
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      const peak = o.gain == null ? 0.07 : o.gain;
      const atk = o.attack == null ? 0.012 : o.attack;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.min(atk, dur * 0.8));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function sfxNoise(ctx, t, dur, peak, hp) {
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (fxRand() * 2 - 1) * Math.pow(1 - i / len, 1.6);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.value = hp || 800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) {}
  }
  const SFX = {
    // 긴장감 상승 톤 — 0.65초 라이저
    charge(ctx, t) {
      sfxTone(ctx, t, 196, 0.64, { type: 'triangle', gain: 0.04, attack: 0.3, to: 660 });
      sfxTone(ctx, t, 294, 0.64, { type: 'sine', gain: 0.03, attack: 0.4, to: 1175 });
    },
    // +1 성공 — 밝은 아르페지오 차임 C5→E5→G5
    up1(ctx, t) {
      [523.25, 659.25, 783.99].forEach((f, i) => sfxTone(ctx, t + i * 0.075, f, 0.34, { type: 'triangle', gain: 0.085 }));
      sfxTone(ctx, t + 0.22, 1046.5, 0.32, { type: 'sine', gain: 0.035 });
    },
    // +2 대성공 — 화려한 상위 팡파르 C5→E5→G5→C6 + 반짝임 오버톤
    up2(ctx, t) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => sfxTone(ctx, t + i * 0.07, f, 0.42, { type: 'triangle', gain: 0.085 }));
      [1046.5, 1318.51, 1567.98, 2093].forEach((f) => sfxTone(ctx, t + 0.3, f, 0.6, { type: 'sine', gain: 0.045 }));
      sfxTone(ctx, t + 0.34, 2637, 0.45, { type: 'sine', gain: 0.022, to: 3520 });
    },
    // 고강(+7 이상) 보너스 — 반짝임
    high(ctx, t) {
      sfxTone(ctx, t + 0.08, 1567.98, 0.5, { type: 'sine', gain: 0.035, to: 3136 });
      sfxTone(ctx, t + 0.2, 2093, 0.5, { type: 'sine', gain: 0.028, to: 4186 });
    },
    // 유지 — 차분한 낮은 2음 (shield ping)
    keep(ctx, t) {
      sfxTone(ctx, t, 392, 0.16, { type: 'triangle', gain: 0.07 });
      sfxTone(ctx, t + 0.14, 329.63, 0.24, { type: 'triangle', gain: 0.055 });
    },
    // 파괴 — 묵직한 저역 쿵 + 짧은 노이즈 크래시
    destroy(ctx, t) {
      sfxTone(ctx, t, 130, 0.42, { type: 'sine', gain: 0.15, to: 40 });
      sfxTone(ctx, t, 196, 0.25, { type: 'square', gain: 0.03, to: 70 });
      sfxNoise(ctx, t, 0.3, 0.09, 900);
    }
  };
  function sfxKey(kind) { return kind === 'down' ? 'keep' : kind; }
  function playSfxKind(kind) {
    if (!FX.sfx) return;
    try {
      const ctx = getAC(); if (!ctx) return;
      resumeAC(ctx);
      (SFX[sfxKey(kind)] || SFX.keep)(ctx, ctx.currentTime + 0.01);
    } catch (e) {}
  }
  function playEventSfx(ev) {
    if (!FX.sfx || !ev) return;
    try {
      const ctx = getAC(); if (!ctx) return;
      resumeAC(ctx);
      const t = ctx.currentTime + 0.01;
      (SFX[sfxKey(ev.kind)] || SFX.keep)(ctx, t);
      if (ev.high && (ev.kind === 'up1' || ev.kind === 'up2')) SFX.high(ctx, t + 0.06);
    } catch (e) {}
  }
  function fxMode() { if (!FX.fx) return 'off'; return reduceMotion() ? 'reduced' : 'full'; }

  // 팝업 바깥(탭 이동)에서도 안전하게 닫히도록 — ESC · 시뮬레이터 탭 숨김 감지 (el-v18: 팝업 3종 공통)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (forgeOpen()) { e.preventDefault(); closeForge(); }
    else if (multiModalOpen()) { e.preventDefault(); closeMultiModal(); }
    else if (enchantModalOpen()) { e.preventDefault(); closeEnchantModal(); }
  });
  const tabSimWatch = document.getElementById('tab-sim');
  if (tabSimWatch && typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      if (!tabSimWatch.hidden) return;
      if (forgeOpen()) closeForge();
      if (multiModalOpen()) closeMultiModal();
      if (enchantModalOpen()) closeEnchantModal();
    }).observe(tabSimWatch, { attributes: true, attributeFilter: ['hidden'] });
  }

  // ════════════════════ 하위 탭 전환 ════════════════════
  function ensureTablet() {
    const app = window.EL_APP;
    if (app && app.ensureTabletSim) app.ensureTabletSim();
  }
  function ensureResearch() {
    const app = window.EL_APP;
    if (app && app.ensureGuildSim) app.ensureGuildSim();
  }
  function ensureRes() {
    // el-v16: 공명 시뮬레이터 — 처음 열 때 rates.json 의 공명 확률표를 지연 로드한다
    if (window.EL_RES && window.EL_RES.ensure) window.EL_RES.ensure();
  }
  function ensureCalc(name) {
    // el-v19: 의상실 마일스톤 계산기 · 마나회복 수급 계산기 — 처음 열 때 rates.json 의 의상실 표를 지연 로드한다
    if (window.EL_CALC && window.EL_CALC.ensure) window.EL_CALC.ensure(name);
  }

  function showPane(name) {
    if (name !== 'job' && name !== 'tablet' && name !== 'research' && name !== 'enhance' && name !== 'enchant' && name !== 'res' && name !== 'wardrobe' && name !== 'mana') return;
    $$('.sim-subtab[data-sim-pane]', subtabs).forEach((b) => {
      const on = b.dataset.simPane === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const panes = { job: paneJob, tablet: paneTablet, research: paneResearch, enhance: paneEnhance, enchant: paneEnchant, res: paneRes, wardrobe: paneWardrobe, mana: paneMana };
    Object.keys(panes).forEach((k) => { if (panes[k]) panes[k].hidden = k !== name; });
    if (name !== 'enhance') { closeForge(); closeMultiModal(); }
    if (name !== 'enchant') closeEnchantModal();
    if (name === 'tablet') ensureTablet();
    if (name === 'research') ensureResearch();
    if (name === 'enhance') ensureEnhance();
    if (name === 'enchant') ensureEnchant();
    if (name === 'res') ensureRes();
    if (name === 'wardrobe' || name === 'mana') ensureCalc(name);
  }

  subtabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sim-pane]');
    if (b) { e.preventDefault(); showPane(b.dataset.simPane); }
  });
  // 외부(도감 → 석판·길드의 '석판 시뮬레이터 열기')에서도 같은 하위 탭을 열 수 있게 노출
  window.EL_SIM_PANE = { showPane };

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
    level: 0, scrolls: 0, cost: 0, destroyed: 0, log: [], msg: '', last: null,
    target: 5, calcTarget: 5, calcFrom: '0',
    multi: { count: 10, items: [], round: 0, scrolls: 0, cost: 0, destroyed: 0, log: [], msg: '', goal: 5, last: null }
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

  // ── el-v13: 대장간 강화 팝업(.esim-modal) · 스테이지 연출 helpers ──
  const STAGE_CLASSES = ['is-up1', 'is-up2', 'is-keep', 'is-destroy', 'is-down', 'is-high'];

  function forgeOpen() { const m = $('#esimModal'); return !!m && !m.hidden; }
  function multiModalOpen() { const m = $('#esimMultiModal'); return !!m && !m.hidden; }
  function enchantModalOpen() { const m = $('#ecsimModal'); return !!m && !m.hidden; }
  function anyModalOpen() { return forgeOpen() || multiModalOpen() || enchantModalOpen(); }
  function syncBodyLock() { document.body.classList.toggle('esim-open', anyModalOpen()); }
  function clearChargeTimer() { if (FX.chargeTimer) { clearTimeout(FX.chargeTimer); FX.chargeTimer = null; } }
  function inModal(s) { return $(s, $('#esimModal') || document); }

  function setRollBusy(on) {
    FX.busy = on;
    const btn = $('#esimRoll'); if (!btn) return;
    btn.disabled = on;
    btn.textContent = on ? '강화 중...' : '1회 강화';
    btn.classList.toggle('is-busy', on);
    const st = $('#esimStage'); if (st) st.setAttribute('aria-busy', on ? 'true' : 'false');
  }

  function clearStageFx(which) {
    const st = which === 'multi' ? $('#esimMultiStage') : $('#esimStage');
    const fx = which === 'multi' ? $('#esimMultiFx') : $('#esimFx');
    if (st) STAGE_CLASSES.forEach((c) => st.classList.remove(c));
    if (fx) { fx.dataset.fxRun = ''; fx.innerHTML = ''; }
  }

  function resetStage(which) {
    clearStageFx(which);
    if (which === 'multi') { E.multi.last = null; renderMultiBanner('static'); }
    else { E.last = null; renderEnhBanner('static'); }
  }

  function openForge(name) {
    if (!E.items) return;
    const it = E.items.find((x) => x.name === name);
    if (!it) return;
    if (E.sel !== name) selectEnhItem(name);
    const modal = $('#esimModal'); if (!modal) return;
    if (multiModalOpen()) closeMultiModal();
    if (enchantModalOpen()) closeEnchantModal();
    FX.lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('esim-open');
    const title = $('#esimModalTitle'); if (title) title.textContent = `대장간 강화 — ${it.name}`;
    const st = $('#esimStage'); if (st) st.classList.remove('is-charging');
    syncFxToggles();
    renderEnhPicked();
    renderEnhScroll();
    renderEnhState();
    renderEnhBanner('static');
    renderEnhCalcMini();
    const body = $('#esimModalBody'); if (body) body.scrollTop = 0;
    const cb = $('#esimModalClose'); if (cb && cb.focus) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeForge() {
    const m = $('#esimModal'); if (!m || m.hidden) return;
    if (FX.busy) { clearChargeTimer(); endCharge(); E.msg = '강화를 취소했어요.'; renderEnhState(); }
    m.hidden = true;
    syncBodyLock();
    clearStageFx('single');
    const f = FX.lastFocus; FX.lastFocus = null;
    if (f && f.focus && document.contains(f)) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  // ── el-v18: 장신구 멀티강화 전용 팝업 ──
  function openMultiModal() {
    if (!E.items) return;
    const it = selItem(); if (!it) return;
    const modal = $('#esimMultiModal'); if (!modal) return;
    if (forgeOpen()) closeForge();
    if (enchantModalOpen()) closeEnchantModal();
    FX.multiLastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('esim-open');
    const title = $('#esimMultiModalTitle'); if (title) title.textContent = `장신구 멀티강화 — ${it.name}`;
    syncFxToggles();
    renderEnhMulti();
    renderMultiBanner('static');
    const body = $('#esimMultiModalBody'); if (body) body.scrollTop = 0;
    const cb = $('#esimMultiModalClose'); if (cb && cb.focus) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeMultiModal() {
    const modal = $('#esimMultiModal'); if (!modal || modal.hidden) return;
    modal.hidden = true;
    syncBodyLock();
    renderEnhMulti();
    const f = FX.multiLastFocus; FX.multiLastFocus = null;
    if (f && f.focus && document.contains(f)) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  function eventFromRoll(entry) {
    if (!entry) return null;
    const kind = (entry.out === 'up2' || entry.out === 'up1' || entry.out === 'destroy' || entry.out === 'down') ? entry.out : 'keep';
    return { kind: kind, from: entry.from, to: entry.to, high: (kind === 'up1' || kind === 'up2') && entry.to >= 7 };
  }

  function bannerFor(ev) {
    if (!ev) return { cls: 'is-idle', html: '강화 결과가 여기에 표시돼요' };
    let body;
    if (ev.kind === 'up2') body = `<b>+${ev.to} 대성공!!</b>`;
    else if (ev.kind === 'up1') body = `<b>+${ev.to} 성공!</b>`;
    else if (ev.kind === 'destroy') body = '<b>파괴...</b>';
    else if (ev.kind === 'down') body = `<b>-1단계 — +${ev.to}</b>`;
    else body = '<b>강화 유지</b>';
    if (ev.html) body = ev.html;
    const pre = ev.prefix ? `<span class="esim-banner-pre">${esc(ev.prefix)}</span> ` : '';
    const high = ev.high ? ' <em class="esim-banner-high">🔥 +7 이상 달성!</em>' : '';
    return { cls: 'is-' + ev.kind + (ev.high ? ' is-high' : ''), html: pre + body + high };
  }

  function renderEnhBanner(mode) {
    const el = $('#esimBanner'); if (!el) return;
    const info = bannerFor(E.last);
    el.className = 'esim-result-banner ' + info.cls + (mode === 'full' && E.last ? ' is-pop' : '');
    el.innerHTML = info.html;
  }

  function renderMultiBanner(mode) {
    const el = $('#esimMultiBanner'); if (!el) return;
    const info = bannerFor(E.multi.last);
    el.className = 'esim-result-banner ' + info.cls + (mode === 'full' && E.multi.last ? ' is-pop' : '');
    el.innerHTML = info.html;
  }

  // 결과 파티클 — 순수 DOM/CSS. 스테이지 중앙에서 사방으로 흩어진다
  function spawnStageFx(fx, ev) {
    const run = String(++FX.run);
    fx.dataset.fxRun = run;
    fx.innerHTML = '';
    const add = (el) => { fx.appendChild(el); return el; };
    const flash = document.createElement('span');
    flash.className = 'esim-flash is-' + ev.kind;
    add(flash);
    if (ev.kind === 'up1' || ev.kind === 'up2') {
      const big = ev.kind === 'up2';
      const high = !!ev.high;
      const n = big ? (high ? 44 : 30) : (high ? 28 : 16);
      for (let i = 0; i < n; i++) {
        const ang = fxRand() * Math.PI * 2;
        const dist = 26 + fxRand() * (big ? (high ? 132 : 104) : (high ? 96 : 70));
        const el = document.createElement('i');
        el.className = 'esim-pt esim-spark' + (big ? ' is-gold' : '');
        el.style.cssText = `--dx:${(Math.cos(ang) * dist).toFixed(1)}px;--dy:${(Math.sin(ang) * dist - 20 - fxRand() * 30).toFixed(1)}px;--s:${(3.5 + fxRand() * (big ? 7 : 5)).toFixed(1)}px;--dl:${Math.floor(fxRand() * 150)}ms;--d:${Math.floor(620 + fxRand() * 400)}ms`;
        add(el);
      }
      const rings = big ? 2 : 1;
      for (let i = 0; i < rings; i++) {
        const r = document.createElement('span');
        r.className = 'esim-ring is-' + ev.kind + (i ? ' is-second' : '');
        add(r);
      }
      if (high) { const rim = document.createElement('span'); rim.className = 'esim-rim'; add(rim); }
    } else if (ev.kind === 'keep' || ev.kind === 'down') {
      for (let i = 0; i < 2; i++) {
        const r = document.createElement('span');
        r.className = 'esim-ring is-keep' + (i ? ' is-second' : '');
        add(r);
      }
    } else if (ev.kind === 'destroy') {
      const n = ev.counts && ev.counts.destroy > 4 ? 24 : 18;
      for (let i = 0; i < n; i++) {
        const ang = fxRand() * Math.PI * 2;
        const dist = 44 + fxRand() * 100;
        const el = document.createElement('i');
        el.className = 'esim-shard';
        el.style.cssText = `--dx:${(Math.cos(ang) * dist).toFixed(1)}px;--dy:${(Math.sin(ang) * dist + 22 + fxRand() * 18).toFixed(1)}px;--rot:${Math.floor(fxRand() * 720 - 360)}deg;--s:${(4 + fxRand() * 5).toFixed(1)}px;--dl:${Math.floor(fxRand() * 110)}ms;--d:${Math.floor(540 + fxRand() * 360)}ms`;
        add(el);
      }
    }
    window.setTimeout(() => { if (fx.dataset.fxRun === run) fx.innerHTML = ''; }, 1800);
  }

  // which: 'single'(대장간 팝업 스테이지) | 'multi'(장신구 멀티강화 스테이지) · mode: 'full' | 'reduced' | 'off'
  function showStageFx(which, ev, mode) {
    const st = which === 'multi' ? $('#esimMultiStage') : $('#esimStage');
    const fx = which === 'multi' ? $('#esimMultiFx') : $('#esimFx');
    if (which === 'multi') E.multi.last = ev; else E.last = ev;
    if (which === 'multi') renderMultiBanner(mode); else renderEnhBanner(mode);
    if (!st) return;
    STAGE_CLASSES.forEach((c) => st.classList.remove(c));
    if (fx) { fx.dataset.fxRun = ''; fx.innerHTML = ''; }
    if (mode === 'off') return;
    void st.offsetWidth;
    st.classList.add('is-' + ev.kind);
    if (ev.high) st.classList.add('is-high');
    if (mode === 'full' && fx) spawnStageFx(fx, ev);
  }

  function startCharge() {
    const st = $('#esimStage'); if (!st) return;
    clearStageFx('single');
    void st.offsetWidth;
    st.classList.add('is-charging');
    setRollBusy(true);
  }
  function endCharge() {
    const st = $('#esimStage'); if (st) st.classList.remove('is-charging');
    setRollBusy(false);
  }

  function syncFxToggles() {
    const fb = $('#esimFxToggle'); const sb = $('#esimSfxToggle'); const modal = $('#esimModal');
    const mfb = $('#esimMultiFxToggle'); const msb = $('#esimMultiSfxToggle'); const mmodal = $('#esimMultiModal');
    const fbHtml = `연출 <b>${FX.fx ? 'ON' : 'OFF'}</b>`; const sbHtml = `효과음 <b>${FX.sfx ? 'ON' : 'OFF'}</b>`;
    [fb, mfb].forEach((b) => { if (!b) return; b.classList.toggle('is-on', FX.fx); b.setAttribute('aria-pressed', FX.fx ? 'true' : 'false'); b.innerHTML = fbHtml; });
    [sb, msb].forEach((b) => { if (!b) return; b.classList.toggle('is-on', FX.sfx); b.setAttribute('aria-pressed', FX.sfx ? 'true' : 'false'); b.innerHTML = sbHtml; });
    [modal, mmodal].forEach((m) => { if (!m) return; m.dataset.fx = FX.fx ? 'on' : 'off'; m.dataset.sfx = FX.sfx ? 'on' : 'off'; });
    const hintTxt = reduceMotion() ? 'OS 감소 모션 설정 — 연출은 색 배지로만 표시돼요' : (!FX.fx ? '연출 OFF — 결과만 즉시 표시' : '');
    const hint = $('#esimFxHint');
    if (hint) hint.textContent = hintTxt;
    const mhint = $('#esimMultiFxHint');
    if (mhint) mhint.textContent = hintTxt;
  }

  function toggleFx() {
    FX.fx = !FX.fx; writeFlag(FX_KEYS.fx, FX.fx);
    if (!FX.fx && FX.busy) { clearChargeTimer(); endCharge(); }
    if (!FX.fx) { clearStageFx('single'); clearStageFx('multi'); }
    syncFxToggles();
    E.msg = FX.fx ? '연출을 켰어요 — 「1회 강화」를 누르면 빛이 모였다가 결과가 터집니다.' : '연출을 껐어요 — 「1회 강화」는 대기 없이 결과만 바로 표시합니다.';
    renderEnhState();
    renderEnhMulti();
  }

  function toggleSfx() {
    FX.sfx = !FX.sfx; writeFlag(FX_KEYS.sfx, FX.sfx);
    syncFxToggles();
    if (FX.sfx) playSfxKind('keep');
  }

  function setEnhScroll(next) {
    if (next !== 'blessed' && next !== 'normal') return;
    if (next === E.scroll) return;
    E.scroll = next; E.msg = '';
    renderEnhScroll(); renderEnhState(); renderEnhCalc(); renderEnhRates(); renderEnhMulti();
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
        <p class="esim-hint">장비를 누르면 <b>대장간 강화</b> 창이 열려요 — 그 창에서 강화·연출·효과음이 모두 동작합니다. 아래 <b>멀티강화 열기</b>를 누르면 전용 창에서 여러 개를 한 라운드씩 같이 강화해요.</p>
      </section>

      <section class="esim-card esim-mcard">
        <div class="esim-cardhead">
          <h3 class="esim-h">장신구 멀티강화</h3>
          <span class="esim-note">여러 개를 한 라운드씩 같이 강화 — 전용 팝업에서 진행</span>
        </div>
        <p class="esim-mtarget" id="esimMultiPaneTarget">강화 대상 <b>—</b></p>
        <div class="esim-mpane">
          <p class="esim-mpane-info" id="esimMultiPaneInfo"></p>
          <button type="button" class="btn primary esim-mopen" id="esimMultiOpen">멀티강화 열기</button>
        </div>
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

      <details class="esim-rates" id="esimRates">
        <summary>공식 강화 확률표 (+0 ~ +11) 펼치기</summary>
        <div id="esimRatesBody"></div>
      </details>
      <p class="fine">확률은 공개된 공식 확률 정보(강화 주문서) 표를 그대로 옮겼어요. 단계 비용은 장비 강화 표의 '비용(갈리드)' 열 그대로예요(장신구·직업의상은 12단계 모두 10 갈리드). 파괴되면 같은 장비의 +0 새 장비로 처음부터 다시 도전한다고 계산합니다.</p>
    </div>

    <div id="esimModal" class="esim-modal" hidden role="dialog" aria-modal="true" aria-labelledby="esimModalTitle">
      <div class="esim-modal-backdrop" data-esim-close></div>
      <div class="esim-modal-panel" role="document">
        <div class="esim-modal-head">
          <h3 id="esimModalTitle">대장간 강화</h3>
          <button type="button" class="esim-modal-close" id="esimModalClose" data-esim-close aria-label="닫기">×</button>
        </div>
        <div class="esim-modal-body" id="esimModalBody">
          <div class="esim-stage" id="esimStage">
            <div class="esim-fx" id="esimFx" aria-hidden="true"></div>
            <div class="esim-charge" aria-hidden="true"><i></i></div>
            <div class="esim-picked" id="esimPicked"></div>
            <div class="esim-result-banner is-idle" id="esimBanner" role="status" aria-live="polite">강화 결과가 여기에 표시돼요</div>
          </div>
          <div class="esim-fxrow">
            <button type="button" class="esim-toggle is-on" id="esimFxToggle" aria-pressed="true">연출 <b>ON</b></button>
            <button type="button" class="esim-toggle is-on" id="esimSfxToggle" aria-pressed="true">효과음 <b>ON</b></button>
            <span class="esim-fxhint" id="esimFxHint"></span>
          </div>
          <div class="esim-scrollrow">
            <span class="esim-lbl">강화 주문서</span>
            <div class="esim-seg" id="esimScroll" role="group" aria-label="강화 주문서 종류">
              <button type="button" class="esim-segbtn is-active" data-esim-scroll="normal" aria-pressed="true">일반 강화 주문서</button>
              <button type="button" class="esim-segbtn" data-esim-scroll="blessed" aria-pressed="false">축복받은 강화 주문서</button>
            </div>
          </div>
          <div class="esim-statgrid" id="esimStatGrid"></div>
          <div class="esim-acts">
            <button type="button" class="btn primary esim-rollbtn" id="esimRoll">1회 강화</button>
            <label class="esim-inline">목표 <select id="esimTarget" aria-label="자동 도전 목표 단계"></select></label>
            <button type="button" class="btn" id="esimAuto">목표까지 자동 도전</button>
            <button type="button" class="btn ghost" id="esimReset">초기화</button>
          </div>
          <p class="esim-msg" id="esimMsg" aria-live="polite"></p>
          <h4 class="esim-sub">최근 강화 기록 <small>최신순 · 최대 20줄</small></h4>
          <ol class="esim-log esim-log-compact" id="esimLog"></ol>
          <details class="esim-rates esim-modal-calc" id="esimModalCalc">
            <summary>접이식 기대값 — 현재 단계 → 목표 +N</summary>
            <div id="esimMiniCalc" class="esim-mini-wrap"></div>
          </details>
        </div>
      </div>
    </div>

    <div id="esimMultiModal" class="esim-modal esim-mm-modal" hidden role="dialog" aria-modal="true" aria-labelledby="esimMultiModalTitle">
      <div class="esim-modal-backdrop" data-esim-multi-close></div>
      <div class="esim-modal-panel">
        <div class="esim-modal-head">
          <h3 id="esimMultiModalTitle">장신구 멀티강화</h3>
          <button type="button" class="esim-modal-close" id="esimMultiModalClose" data-esim-multi-close aria-label="닫기">×</button>
        </div>
        <div class="esim-modal-body" id="esimMultiModalBody">
          <p class="esim-mtarget">강화 대상 <b id="esimMultiItem">—</b> · <span id="esimMultiScroll">일반</span> 강화 주문서 확률</p>
          <div class="esim-stage esim-stage-multi" id="esimMultiStage">
            <div class="esim-fx" id="esimMultiFx" aria-hidden="true"></div>
            <div class="esim-result-banner is-idle" id="esimMultiBanner" role="status" aria-live="polite">라운드 결과가 여기에 표시돼요</div>
          </div>
          <div class="esim-fxrow">
            <button type="button" class="esim-toggle is-on" id="esimMultiFxToggle" aria-pressed="true">연출 <b>ON</b></button>
            <button type="button" class="esim-toggle is-on" id="esimMultiSfxToggle" aria-pressed="true">효과음 <b>ON</b></button>
            <span class="esim-fxhint" id="esimMultiFxHint"></span>
          </div>
          <div class="esim-acts esim-macts">
            <label class="esim-inline">개수 <input id="esimMultiCount" type="number" min="1" max="50" step="1" inputmode="numeric" value="10" aria-label="멀티강화 장비 개수"></label>
            <button type="button" class="btn small primary" id="esimMultiInit">시작</button>
            <label class="esim-inline">목표 <select id="esimMultiGoal" aria-label="멀티강화 목표 단계"></select></label>
          </div>
          <div class="esim-statgrid" id="esimMultiStats"></div>
          <div class="esim-mdist" id="esimMultiDist" aria-label="현재 단계 분포"></div>
          <p class="esim-msg" id="esimMultiMsg" aria-live="polite"></p>
          <h4 class="esim-sub">장비별 현재 단계 <small>초록 = 목표 달성 · 회색 점선 = 파괴</small></h4>
          <div class="esim-mgrid" id="esimMultiGrid"></div>
          <h4 class="esim-sub">라운드 기록 <small>최신순 · 최대 12줄</small></h4>
          <ol class="esim-mlog" id="esimMultiLog"></ol>
        </div>
        <div class="esim-modal-foot esim-mfoot">
          <button type="button" class="btn primary" id="esimMultiRound">1라운드</button>
          <button type="button" class="btn" id="esimMultiAuto">목표까지 자동</button>
          <button type="button" class="btn ghost" id="esimMultiReset">초기화</button>
        </div>
      </div>
    </div>`;

    const root = $('#esim', paneEnhance);
    root.addEventListener('click', (e) => {
      const maj = e.target.closest('[data-esim-major]');
      if (maj) { E.major = maj.dataset.esimMajor; renderEnhMajor(); renderEnhList(); return; }
      const row = e.target.closest('[data-esim-item]');
      if (row) { openForge(row.dataset.esimItem); return; }
      if (e.target.closest('#esimMultiOpen')) { openMultiModal(); return; }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'esimGrade') { E.grade = t.value; renderEnhList(); }
      else if (t.id === 'esimCalcFrom') { E.calcFrom = t.value === 'cur' ? 'cur' : '0'; renderEnhCalc(); renderEnhCalcMini(); }
      else if (t.id === 'esimCalcTarget') { E.calcTarget = clampInt(t.value, 1, MAX_LV, 5); renderEnhCalc(); renderEnhCalcMini(); }
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'esimQ') { E.q = e.target.value; renderEnhList(); }
    });

    const modal = $('#esimModal', paneEnhance);
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-esim-close]')) { closeForge(); return; }
      const sc = e.target.closest('[data-esim-scroll]');
      if (sc) { setEnhScroll(sc.dataset.esimScroll === 'blessed' ? 'blessed' : 'normal'); return; }
      if (e.target.closest('#esimRoll')) { enhRollOnce(); return; }
      if (e.target.closest('#esimAuto')) { enhAuto(); return; }
      if (e.target.closest('#esimReset')) { enhReset(); return; }
      if (e.target.closest('#esimFxToggle')) { toggleFx(); return; }
      if (e.target.closest('#esimSfxToggle')) { toggleSfx(); return; }
    });
    modal.addEventListener('change', (e) => {
      if (e.target.id === 'esimTarget') { E.target = clampInt(e.target.value, 1, MAX_LV, 5); renderEnhCalcMini(); }
    });

    const multiModal = $('#esimMultiModal', paneEnhance);
    multiModal.addEventListener('click', (e) => {
      if (e.target.closest('[data-esim-multi-close]')) { closeMultiModal(); return; }
      if (e.target.closest('#esimMultiInit')) { multiInit(); return; }
      if (e.target.closest('#esimMultiRound')) { multiRound(); return; }
      if (e.target.closest('#esimMultiAuto')) { multiAuto(); return; }
      if (e.target.closest('#esimMultiReset')) { multiReset(); return; }
      if (e.target.closest('#esimMultiFxToggle')) { toggleFx(); return; }
      if (e.target.closest('#esimMultiSfxToggle')) { toggleSfx(); return; }
    });
    multiModal.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'esimMultiGoal') { E.multi.goal = clampInt(t.value, 1, MAX_LV, 5); renderEnhMulti(); }
      else if (t.id === 'esimMultiCount') { E.multi.count = clampInt(t.value, 1, 50, 10); }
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
    syncFxToggles();
    renderEnhBanner('static');
    renderMultiBanner('static');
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
      <div class="esim-ico-wrap">
        ${iconHTML(it.img, it.name, 64)}
        <span class="esim-lvbadge" id="esimStageLv" aria-label="현재 강화 단계">+${lv}</span>
      </div>
      <div class="esim-picked-main">
        <div class="esim-picked-name"><b>${esc(it.name)}</b> <span class="esim-tag">${esc(it.grade)}</span> <span class="esim-tag">${esc(it.major)} · ${esc(it.sub)}</span></div>
        <div class="esim-picked-line"><span class="esim-k">기본 능력치</span> ${esc(it.stats || '—')}</div>
        <div class="esim-picked-line esim-cur"><span class="esim-k" id="esimCurLv">현재 +${lv}</span> <b id="esimNowStats">${esc(curAdd || '추가 능력치 없음')}</b></div>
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
    const curLv = $('#esimCurLv'); if (curLv) curLv.textContent = `현재 +${lv}`;
    const badge = $('#esimStageLv'); if (badge) badge.textContent = `+${lv}`;
    fillEnhNext();
    const grid = $('#esimStatGrid');
    if (grid) grid.innerHTML = `
      <div class="esim-stat esim-stat-lv"><span>현재 단계</span><b id="esimLevel">+${lv}</b></div>
      <div class="esim-stat"><span>누적 주문서</span><b id="esimScrolls">${fmt(E.scrolls)}장</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="esimCost">${fmt(E.cost)} G</b></div>
      <div class="esim-stat"><span>파괴</span><b id="esimDestroyed">${fmt(E.destroyed)}회</b></div>`;
    const msg = $('#esimMsg');
    if (msg) msg.textContent = E.msg || `「1회 강화」나 「목표까지 자동 도전」을 눌러 보세요. (${E.scroll === 'blessed' ? '축복받은' : '일반'} 강화 주문서 확률 적용 중)`;
    const log = $('#esimLog');
    if (log) log.innerHTML = E.log.length ? E.log.slice(0, 20).map(enhLogRow).join('') : '<li class="esim-logempty">아직 강화 기록이 없어요.</li>';
    renderEnhCalcMini();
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

  // 강화 1회를 실제로 굴리고 상태·기록을 반영 (연출은 호출한 쪽에서)
  function settleEnhRoll(it) {
    const from = E.level;
    const entry = doRoll(it);
    if (!entry) return null;
    const tag = entry.out === 'destroy' ? `파괴! ${it.name}이(가) 부서졌어요 — 새 장비 +0으로 리셋 (파괴 ${fmt(E.destroyed)}회)` :
      entry.out === 'up1' ? `성공! +${from} → +${entry.to} (+1단계)` :
      entry.out === 'up2' ? `대성공! +${from} → +${entry.to} (+2단계)` :
      entry.out === 'keep' ? `유지 — +${from} 그대로 (주문서만 소모)` :
      entry.out === 'down' ? `-1단계 — +${from} → +${entry.to}` : `+${from} → +${entry.to}`;
    E.msg = `${tag} · 방금 ${fmt(it.enh[from][2] || 0)} G · 누적 주문서 ${fmt(E.scrolls)}장 · ${fmt(E.cost)} G`;
    renderEnhState();
    renderEnhCalc();
    return eventFromRoll(entry);
  }

  function enhRollOnce() {
    const it = selItem(); if (!it) return;
    if (FX.busy) return;
    syncFxToggles();
    if (E.level >= MAX_LV) { E.msg = '이미 최대(+12)예요 — 초기화하거나 다른 장비를 고르세요.'; renderEnhState(); return; }
    const mode = fxMode();
    if (mode !== 'full') {
      // 연출 OFF 또는 OS 감소 모션 — 대기 없이 즉시 결과 반영
      const ev = settleEnhRoll(it);
      if (!ev) return;
      showStageFx('single', ev, mode);
      playEventSfx(ev);
      return;
    }
    // 긴장감 차지: 빛이 모이고 아이콘이 떨리는 0.65~0.85초 뒤 결과가 터진다
    clearChargeTimer();
    startCharge();
    playSfxKind('charge');
    const ms = 650 + Math.floor(fxRand() * 200);
    FX.chargeTimer = setTimeout(() => {
      FX.chargeTimer = null;
      const ev = settleEnhRoll(it);
      endCharge();
      if (!ev) return;
      showStageFx('single', ev, 'full');
      playEventSfx(ev);
    }, ms);
  }

  function enhAuto() {
    const it = selItem(); if (!it) return;
    if (FX.busy) return;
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
    // 빠른 자동 도전은 매 틱 연출 없이 최종 결과에만 1회 재생
    const ev = eventFromRoll(E.log[0]);
    if (ev) {
      if (E.level >= target) ev.prefix = `목표 +${target} 도달 ·`;
      showStageFx('single', ev, fxMode());
      playEventSfx(ev);
    }
    renderEnhState();
    renderEnhCalc();
  }

  function enhReset() {
    if (FX.busy) return;
    E.level = 0; E.scrolls = 0; E.cost = 0; E.destroyed = 0; E.log = [];
    E.msg = '초기화했어요 — +0부터 다시 시작합니다.';
    resetStage('single');
    renderEnhState();
    renderEnhCalc();
  }

  function selectEnhItem(name) {
    if (E.sel === name) return;
    E.sel = name;
    E.level = 0; E.scrolls = 0; E.cost = 0; E.destroyed = 0; E.log = [];
    E.msg = '';
    resetStage('single');
    renderEnhList();
    renderEnhPicked();
    renderEnhState();
    renderEnhCalc();
    renderEnhMulti();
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

  function calcTableHTML(from, target, rn, rb) {
    const row = (label, fn) => `<tr><td>${label}</td>${[rn, rb].map((r) => `<td class="rt-num esim-calc-num">${r ? fn(r) : '—'}</td>`).join('')}</tr>`;
    return `<thead><tr><th>기대값 (+${from} → +${target})</th><th>일반 강화 주문서</th><th>축복받은 강화 주문서</th></tr></thead><tbody>
      ${row('예상 주문서', (r) => `${fmtD(r.scrolls, 1)}장`)}
      ${row('예상 갈리드', (r) => `${fmt(Math.round(r.cost))} G`)}
      ${row('예상 파괴 장비', (r) => `${fmtD(r.destroyed, 2)}개`)}
      ${row('무파괴 성공 확률', (r) => fmtProb(r.p))}
    </tbody>`;
  }

  function renderEnhCalc() {
    const tEl = $('#esimCalcTable'); const it = selItem(); if (!tEl || !it) return;
    const target = E.calcTarget;
    const from = E.calcFrom === 'cur' ? E.level : 0;
    const costs = it.enh.map((x) => x[2] || 0);
    const rn = enhExpect(R.enh.normal, from, target, costs);
    const rb = enhExpect(R.enh.blessed, from, target, costs);
    tEl.innerHTML = calcTableHTML(from, target, rn, rb);
    const hint = $('#esimCalcHint');
    if (hint) hint.textContent = from >= target ? `이미 +${from}은(는) 목표 +${target} 이상이에요 — 출발/목표를 바꿔 보세요.` :
      `${it.name}의 단계 비용(갈리드) 표 기준 · 출발 +${from} → 목표 +${target} · 파괴되면 +0 새 장비로 다시 도전한다고 가정합니다. 축복받은 주문서는 +1·+2단계 동시 상승과 '유지'가 있어 기대값이 훨씬 낮아요.`;
  }

  // 대장간 팝업 안 접이식 기대값 — 지금 현재 단계 → 목표(+N)
  function renderEnhCalcMini() {
    const box = $('#esimMiniCalc'); const it = selItem(); if (!box || !it || !R.enh) return;
    const from = E.level, target = E.target;
    const sum = box.closest('details'); const sm = sum && sum.querySelector('summary');
    if (sm) sm.textContent = `접이식 기대값 — 현재 +${from} → 목표 +${target}`;
    if (from >= target) { box.innerHTML = `<p class="esim-hint">이미 +${from}은(는) 목표 +${target} 이상이에요 — 목표를 올리거나 초기화하세요.</p>`; return; }
    const costs = it.enh.map((x) => x[2] || 0);
    const rn = enhExpect(R.enh.normal, from, target, costs);
    const rb = enhExpect(R.enh.blessed, from, target, costs);
    box.innerHTML = `<div class="table-scroll"><table class="esim-table esim-calc-table esim-mini-table">${calcTableHTML(from, target, rn, rb)}</table></div>
      <p class="esim-hint">${esc(it.name)}의 단계 비용 기준 · 출발 +${from} → 목표 +${target} · 파괴되면 +0 새 장비로 다시 도전한다고 가정합니다.</p>`;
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
    resetStage('multi');
    renderEnhMulti();
  }

  function multiRoundCore(it) {
    const m = E.multi;
    const table = enhTable();
    let aliveBefore = 0, destroyedN = 0, scrollsN = 0, costN = 0;
    const counts = { up1: 0, up2: 0, keep: 0, down: 0, destroy: 0, high: 0, bestTo: 0 };
    m.items = m.items.map((lv) => {
      if (lv < 0) return lv;
      aliveBefore++;
      if (lv >= MAX_LV) return lv;
      const out = drawOutcome(table[lv]);
      m.scrolls++; scrollsN++;
      const c = it.enh[lv] && it.enh[lv][2] != null ? it.enh[lv][2] : 0;
      m.cost += c; costN += c;
      if (out === 'destroy') { m.destroyed++; destroyedN++; counts.destroy++; return -1; }
      if (out === 'down') { counts.down++; return Math.max(0, lv - 1); }
      if (out === 'up1') { const nl = Math.min(MAX_LV, lv + 1); counts.up1++; if (nl >= 7) counts.high++; if (nl > counts.bestTo) counts.bestTo = nl; return nl; }
      if (out === 'up2') { const nl = Math.min(MAX_LV, lv + 2); counts.up2++; if (nl >= 7) counts.high++; if (nl > counts.bestTo) counts.bestTo = nl; return nl; }
      counts.keep++;
      return lv;
    });
    m.round++;
    const aliveAfter = m.items.filter((v) => v >= 0).length;
    m.log.unshift({ r: m.round, aliveBefore: aliveBefore, aliveAfter: aliveAfter, destroyed: destroyedN, scrolls: scrollsN, cost: costN });
    if (m.log.length > 30) m.log.length = 30;
    return { aliveBefore: aliveBefore, aliveAfter: aliveAfter, destroyedN: destroyedN, scrollsN: scrollsN, costN: costN, counts: counts };
  }

  // 라운드 요약에서 가장 높은 이벤트 하나만 고른다: 대성공 > 고강 성공(+7↑) > 성공 > 파괴 > 유지
  function multiEvent(counts, round) {
    const high = counts.high > 0;
    let kind;
    if (counts.up2 > 0) kind = 'up2';
    else if (high) kind = 'up1';
    else if (counts.up1 > 0) kind = 'up1';
    else if (counts.destroy > 0) kind = 'destroy';
    else if (counts.down > 0) kind = 'down';
    else kind = 'keep';
    let html;
    if (kind === 'up2') html = `<b>대성공 ×${fmt(counts.up2)}</b>`;
    else if (kind === 'up1') html = `<b>성공 ×${fmt(counts.up1)}</b>`;
    else if (kind === 'destroy') html = `<b>파괴 ×${fmt(counts.destroy)}...</b>`;
    else if (kind === 'down') html = `<b>-1단계 ×${fmt(counts.down)}</b>`;
    else html = `<b>유지 ×${fmt(counts.keep)}</b>`;
    return { kind: kind, high: high, to: counts.bestTo || 0, html: html, prefix: `라운드 ${round} ·`, counts: counts };
  }

  function multiRound() {
    const it = selItem(); if (!it) return;
    const m = E.multi;
    if (!m.items.length) { m.msg = '먼저 개수를 정하고 「시작」을 눌러 주세요.'; renderEnhMulti(); return; }
    if (!m.items.some((v) => v >= 0)) { m.msg = '살아있는 장비가 없어요 — 「초기화」 후 다시 「시작」하세요.'; renderEnhMulti(); return; }
    if (!m.items.some((v) => v >= 0 && v < MAX_LV)) { m.msg = '모든 장비가 이미 +12예요.'; renderEnhMulti(); return; }
    const r = multiRoundCore(it);
    m.msg = `라운드 ${m.round} — 생존 ${r.aliveAfter} / ${m.count} · 이번 라운드 파괴 ${r.destroyedN}개 · 주문서 ${fmt(r.scrollsN)}장 · ${fmt(r.costN)} G · 누적 ${fmt(m.scrolls)}장 / ${fmt(m.cost)} G`;
    const ev = multiEvent(r.counts, m.round);
    showStageFx('multi', ev, fxMode());
    playEventSfx(ev);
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
    let lastCounts = null;
    while (guard < 100) {
      const alive = m.items.filter((v) => v >= 0);
      if (!alive.length) break;
      if (!alive.some((v) => v < goal)) break;
      const before = m.scrolls;
      const r = multiRoundCore(it);
      lastCounts = r.counts;
      guard++;
      if (m.scrolls === before) break;
    }
    const alive = m.items.filter((v) => v >= 0);
    if (!alive.length) m.msg = `전멸! ${m.round}라운드 · 주문서 ${fmt(m.scrolls)}장 · ${fmt(m.cost)} G · 파괴 ${fmt(m.destroyed)}개`;
    else if (alive.every((v) => v >= goal)) m.msg = `🎯 목표 +${goal} 달성! 생존 ${alive.length} / ${m.count} · ${m.round}라운드 · 주문서 ${fmt(m.scrolls)}장 · ${fmt(m.cost)} G · 파괴 ${fmt(m.destroyed)}개`;
    else m.msg = `${m.round}라운드까지 진행 — 생존 ${alive.length} / ${m.count} · 목표 미달. 다시 누르면 이어서 진행합니다.`;
    // 빠른 자동 도전은 마지막 라운드 결과에만 1회 재생
    if (lastCounts) {
      const ev = multiEvent(lastCounts, m.round);
      showStageFx('multi', ev, fxMode());
      playEventSfx(ev);
    }
    renderEnhMulti();
  }

  function multiReset() {
    const m = E.multi;
    m.items = []; m.round = 0; m.scrolls = 0; m.cost = 0; m.destroyed = 0; m.log = [];
    m.msg = '멀티강화를 초기화했어요.';
    resetStage('multi');
    renderEnhMulti();
  }

  function renderEnhMulti() {
    const grid = $('#esimMultiStats'); if (!grid) return;
    const m = E.multi;
    const itName = (selItem() || {}).name || '—';
    const scrollLabel = E.scroll === 'blessed' ? '축복받은' : '일반';
    const mi = $('#esimMultiItem'); if (mi) mi.textContent = itName;
    const ms = $('#esimMultiScroll'); if (ms) ms.textContent = scrollLabel;
    const pt = $('#esimMultiPaneTarget'); if (pt) pt.innerHTML = `강화 대상 <b>${esc(itName)}</b> · ${esc(scrollLabel)} 강화 주문서 확률`;
    const mt = $('#esimMultiModalTitle'); if (mt) mt.textContent = `장신구 멀티강화 — ${itName}`;
    const alive = m.items.filter((v) => v >= 0).length;
    const pi = $('#esimMultiPaneInfo');
    if (pi) pi.textContent = m.items.length
      ? `${m.count}개 · 생존 ${alive} · ${m.round}라운드 · 누적 ${fmt(m.scrolls)}장 · ${fmt(m.cost)} G · 파괴 ${fmt(m.destroyed)}개`
      : '아직 시작 전이에요 — 「멀티강화 열기」를 눌러 개수(1~50)를 정하고 시작하세요.';
    grid.innerHTML = `
      <div class="esim-stat esim-stat-lv"><span>생존</span><b id="esimMultiAlive">${alive} / ${m.items.length || m.count}</b></div>
      <div class="esim-stat"><span>라운드</span><b id="esimMultiRoundNo">${m.round}</b></div>
      <div class="esim-stat"><span>누적 주문서</span><b id="esimMultiScrolls">${fmt(m.scrolls)}장</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="esimMultiCost">${fmt(m.cost)} G</b></div>
      <div class="esim-stat"><span>파괴</span><b id="esimMultiDestroyed">${fmt(m.destroyed)}개</b></div>`;
    // el-v18: 현재 단계 분포 — 살아있는 장비를 단계별로 묶고 파괴는 따로 센다
    const distBox = $('#esimMultiDist');
    if (distBox) {
      if (!m.items.length) distBox.innerHTML = '';
      else {
        const dist = new Map(); let dead = 0;
        m.items.forEach((v) => { if (v < 0) dead++; else dist.set(v, (dist.get(v) || 0) + 1); });
        const chips = [...dist.keys()].sort((a, b) => a - b).map((lv) => `<span class="esim-mdist-chip${lv >= m.goal ? ' is-goal' : ''}">+${lv} <b>×${dist.get(lv)}</b></span>`);
        if (dead) chips.push(`<span class="esim-mdist-chip is-dead">파괴 <b>×${dead}</b></span>`);
        distBox.innerHTML = `<span class="esim-mdist-label">단계 분포</span>${chips.join('')}`;
      }
    }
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
          <h3 class="esim-h">마법 부여할 장비 고르기</h3>
          <span class="esim-note">공식 9종 조합 · 카드를 누르면 마법 부여 창이 열려요</span>
        </div>
        <div class="ench-presets" id="enchPresets" role="group" aria-label="장비 종류 · 등급 조합"></div>
        <p class="esim-hint">장비 종류와 등급 카드를 누르면 <b>마법 부여 창</b>이 열려요 — 그 창에서 <b>1회 부여</b>·<b>10회 부여</b>·<b>목표 옵션 자동 돌리기</b>와 연출을 모두 실행하고, 슬롯별 결과·누적 갈리드·확률표를 확인할 수 있어요.</p>
        <p class="esim-hint" id="enchArmorStoneNote"><b>갑옷 마법 부여석</b>은 공식 확률표상 <b>장신구 마법 부여석</b> 표와 동일합니다 — 부여 1회 22,000 G.</p>
      </section>

      <section class="esim-card" id="enchPaneSummaryCard">
        <div class="esim-cardhead">
          <h3 class="esim-h">최근 부여 현황</h3>
          <span class="esim-note" id="enchPaneMeta"></span>
        </div>
        <p class="ench-pane-info" id="enchPaneInfo"></p>
        <div class="ench-now" id="enchPaneNow"></div>
      </section>
      <p class="fine">확률은 게임듀오 공식 확률 정보(마법 부여 장비) 표를 그대로 옮겼어요. 1회 부여마다 각 슬롯이 독립적으로 확률을 굴립니다. 「최고 수치」 표시는 그 슬롯에서 해당 능력치가 가질 수 있는 가장 높은 수치(수치가 여러 개인 능력치만)를 뽑았을 때 나타나요.</p>
    </div>

    <div id="ecsimModal" class="esim-modal ecsim-modal" hidden role="dialog" aria-modal="true" aria-labelledby="ecsimModalTitle">
      <div class="esim-modal-backdrop" data-ecsim-close></div>
      <div class="esim-modal-panel">
        <div class="esim-modal-head">
          <h3 id="ecsimModalTitle">마법 부여</h3>
          <button type="button" class="esim-modal-close" id="ecsimModalClose" data-ecsim-close aria-label="닫기">×</button>
        </div>
        <div class="esim-modal-body" id="ecsimModalBody">
          <div class="ecsim-presetrow">
            <label class="esim-inline">장비 조합 <select id="enchPresetSel" aria-label="장비 종류 · 등급 조합"></select></label>
            <span class="esim-note" id="enchModalNote">부여할 때마다 슬롯이 독립적으로 굴러가요</span>
          </div>
          <div class="esim-scrollrow">
            <span class="esim-lbl">부여석</span>
            <div class="esim-seg" id="enchStone" role="group" aria-label="마법 부여석 종류">
              <button type="button" class="esim-segbtn is-active" data-ench-stone="normal" aria-pressed="true">일반 마법 부여석</button>
              <button type="button" class="esim-segbtn" data-ench-stone="blessed" aria-pressed="false">축복받은 마법 부여석</button>
            </div>
          </div>
          <p class="esim-hint" id="enchArmorStoneNoteModal"><b>갑옷 마법 부여석</b>은 공식 확률표상 <b>장신구 마법 부여석</b> 표와 동일합니다 — 부여 1회 22,000 G.</p>
          <p class="ench-meta" id="enchMeta"></p>
          <div class="esim-statgrid" id="enchStats"></div>
          <div class="ench-target">
            <label class="esim-inline">목표 능력치 <select id="enchTargetStat" aria-label="목표 능력치"></select></label>
            <label class="esim-inline">최소 수치 <select id="enchTargetMin" aria-label="목표 최소 수치"></select></label>
            <button type="button" class="btn" id="enchTargetGo">목표 옵션 자동 돌리기</button>
          </div>
          <p class="esim-hint" id="enchTargetOdds"></p>
          <p class="esim-msg" id="enchMsg" aria-live="polite"></p>
          <h4 class="esim-sub">현재 결과 <small id="enchNowMeta"></small></h4>
          <div class="ench-now" id="enchNow"></div>
          <h4 class="esim-sub">최근 결과 비교 <small>최신 5회 나란히 비교 · 초록 테두리 = 그 능력치의 최고 수치</small></h4>
          <div class="ench-recent" id="enchRecent"></div>
          <details class="esim-rates" id="enchRates">
            <summary>전체 슬롯 공식 확률표 펼치기</summary>
            <div id="enchRatesBody"></div>
          </details>
          <p class="fine">확률은 게임듀오 공식 확률 정보(마법 부여 장비) 표를 그대로 옮겼어요. 1회 부여마다 각 슬롯이 독립적으로 확률을 굴립니다.</p>
        </div>
        <div class="esim-modal-foot ecsim-foot">
          <button type="button" class="btn primary" id="enchRoll1">1회 부여</button>
          <button type="button" class="btn" id="enchRoll10">10회 부여</button>
          <button type="button" class="btn ghost" id="enchReset">초기화</button>
        </div>
      </div>
    </div>`;

    const root = $('#ench', paneEnchant);
    root.addEventListener('click', (e) => {
      const pb = e.target.closest('[data-ench-preset]');
      if (pb) { selectPreset(pb.dataset.enchPreset); openEnchantModal(); return; }
    });

    const em = $('#ecsimModal', paneEnchant);
    em.addEventListener('click', (e) => {
      if (e.target.closest('[data-ecsim-close]')) { closeEnchantModal(); return; }
      const sb = e.target.closest('[data-ench-stone]');
      if (sb) {
        const st = sb.dataset.enchStone === 'blessed' ? 'blessed' : 'normal';
        if (st !== C.stone) {
          C.stone = st;
          renderEnchStone(); renderEnchMeta(); renderEnchTargetOdds(); renderEnchRates(); renderEnchStats(); renderEnchNow(); renderEnchRecent(); renderEnchPaneSummary();
        }
        return;
      }
      if (e.target.closest('#enchRoll1')) { enchRoll(1); return; }
      if (e.target.closest('#enchRoll10')) { enchRoll(10); return; }
      if (e.target.closest('#enchReset')) { enchReset(); return; }
      if (e.target.closest('#enchTargetGo')) { enchAuto(); return; }
    });
    em.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'enchTargetStat') { C.targetStat = t.value; fillEnchMin(true); renderEnchTargetOdds(); }
      else if (t.id === 'enchTargetMin') { C.targetMin = t.value; renderEnchTargetOdds(); }
      else if (t.id === 'enchPresetSel') { selectPreset(t.value); }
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
    renderEnchPaneSummary();
  }

  // ── el-v18: 마법 부여 전용 팝업 열기 · 닫기 + 목록 요약 ──
  function openEnchantModal() {
    const p = curPreset(); if (!p) return;
    const m = $('#ecsimModal'); if (!m) return;
    if (forgeOpen()) closeForge();
    if (multiModalOpen()) closeMultiModal();
    FX.enchLastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add('esim-open');
    renderEnchModalTitle();
    renderEnchPresets();
    renderEnchStone();
    renderEnchMeta();
    renderEnchStats();
    renderEnchNow();
    renderEnchRecent();
    renderEnchRates();
    renderEnchMsg();
    renderEnchPaneSummary();
    const body = $('#ecsimModalBody'); if (body) body.scrollTop = 0;
    const cb = $('#ecsimModalClose'); if (cb && cb.focus) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeEnchantModal() {
    const m = $('#ecsimModal'); if (!m || m.hidden) return;
    m.hidden = true;
    syncBodyLock();
    renderEnchPaneSummary();
    const f = FX.enchLastFocus; FX.enchLastFocus = null;
    if (f && f.focus && document.contains(f)) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  function renderEnchModalTitle() {
    const p = curPreset(); const el = $('#ecsimModalTitle');
    if (el && p) el.textContent = `마법 부여 — ${p.kind} · ${p.grade}`;
  }

  function renderEnchPaneSummary() {
    const p = curPreset(); if (!p) return;
    const metaEl = $('#enchPaneMeta');
    if (metaEl) metaEl.textContent = `${p.kind} · ${p.grade} · ${p.slots.length}슬롯 · 1회 ${fmt(p.cost)} G`;
    const info = $('#enchPaneInfo');
    if (info) info.textContent = C.attempts ? `누적 ${fmt(C.attempts)}회 · 부여석 ${fmt(C.stones)}개 · ${fmt(C.gal)} G` : '아직 부여 기록이 없어요 — 장비 카드를 눌러 마법 부여 창을 열어 보세요.';
    const box = $('#enchPaneNow'); if (!box) return;
    if (!C.now) { box.innerHTML = '<p class="esim-empty">마지막 부여 결과가 여기에 표시돼요.</p>'; return; }
    box.innerHTML = C.now.cells.map(slotCardHTML).join('');
  }

  function renderEnchPresets() {
    const box = $('#enchPresets'); if (!box) return;
    box.innerHTML = C.presets.map((p) => `<button type="button" class="ench-preset${p.key === C.key ? ' is-active' : ''}" data-ench-preset="${esc(p.key)}" aria-pressed="${p.key === C.key}" title="${esc(p.kind)} · ${esc(p.grade)} 마법 부여 창 열기"><b>${esc(p.kind)} · ${esc(p.grade)}</b><small>${p.slots.length}슬롯 · ${fmt(p.cost)} G</small></button>`).join('');
    const sel = $('#enchPresetSel');
    if (sel) {
      sel.innerHTML = C.presets.map((p) => `<option value="${esc(p.key)}">${esc(p.kind)} · ${esc(p.grade)} (${p.slots.length}슬롯 · ${fmt(p.cost)} G)</option>`).join('');
      sel.value = C.key;
    }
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
    renderEnchModalTitle();
    const stoneName = p.stoneNames[C.stone === 'blessed' ? 1 : 0] || (C.stone === 'blessed' ? '축복받은 마법 부여석' : '마법 부여석');
    el.innerHTML = `<b>${esc(p.kind)} · ${esc(p.grade)} 장비</b> · 슬롯 <b>${p.slots.length}개</b> · 1회 <b>${fmt(p.cost)} G</b> · 사용 부여석: ${esc(stoneName)}`;
  }

  function renderEnchStats() {
    const box = $('#enchStats'); if (!box) return;
    box.innerHTML = `
      <div class="esim-stat"><span>누적 부여</span><b id="enchAttempts">${fmt(C.attempts)}회</b></div>
      <div class="esim-stat"><span>누적 부여석</span><b id="enchStones">${fmt(C.stones)}개</b></div>
      <div class="esim-stat esim-stat-gal"><span>누적 갈리드</span><b id="enchGal">${fmt(C.gal)} G</b></div>`;
    renderEnchPaneSummary();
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
    renderEnchPaneSummary();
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
    renderEnchPaneSummary();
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
    getFxState: () => ({ fx: FX.fx, sfx: FX.sfx, busy: FX.busy, reduce: reduceMotion(), charging: !!($('#esimStage') && $('#esimStage').classList.contains('is-charging')), modalOpen: forgeOpen(), multiModalOpen: multiModalOpen(), enchantModalOpen: enchantModalOpen(), last: E.last ? { kind: E.last.kind, to: E.last.to, high: !!E.last.high } : null, multiLast: E.multi.last ? { kind: E.multi.last.kind, high: !!E.multi.last.high } : null }),
    openForge, closeForge, openMultiModal, closeMultiModal, openEnchantModal, closeEnchantModal,
    showPane
  };
})();
