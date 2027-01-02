/* ELANCIA_M el-v19 → el-v24 — 시뮬레이터 탭의 두 계산기
 *  · el-v24 (#simPaneMana 바로 아래 #manaBuild · el_m_mana_build): 내 직업 · 마나회복 맞춤 스킬 세팅기 —
 *      내 직업(7직업) · 내 마나회복 · 리메듐 단계 · 더블어택 + data/growth.json 액티브 스킬의 MP ÷ 쿨타임.
 *      「내 마나에 딱 맞추기」 추천(버프·회복 → 저소모 기본 공격기 → 희귀 → 영웅 → 전설) · 전투 설정 팁.
 *      「솔플 쾌적 사냥터 자동 추천」: data/hunting.json 24시간 필드(권장 전투력 70~93% TOP 3 · 93~108% TOP 2).
 *  · 의상실 마일스톤 계산기 (#simPaneWardrobe · el_m_wardrobe_sim)
 *      data/rates.json growth 의상실 마일스톤 표 2개(120단계 부위별 30단계 · 완성 합계 25종)를 그대로 사용.
 *      부위(상의·하의·투구·신발)별 보유 의상 0~30종 → 현재 받는 능력치 합계 · 다음 마일스톤 · 남은 개수 ·
 *      마나회복 +0.1 도달선(신발 8 · 하의 12 · 상의 16 · 투구 20) 강조.
 *  · 마나회복 수급 체크 · 합계 계산기 (#simPaneMana · el_m_mana_sim)
 *      6대 수급처: 장신구 마법부여(목걸이·반지 슬롯) · 의상실(el_m_wardrobe_sim 자동) ·
 *      수집품도감 마나회복 36건(el_m_coll_done 자동 · 최대 +3.6) · 공명 땅(6점 +0.1 / 12점 +0.2) ·
 *      길드 연구 마나 순환(el_m_guild_sim 자동 또는 Lv.0~3) · 악사 패시브 영감(+0.3).
 *      합계 · 가장 쉬운 다음 +0.1 힌트 · 주간 마법부여석 한도(보석 상점 25,000G×3 + 길드 상인 2,500코인×10 = 주 13개).
 * 데이터는 이 두 하위 탭을 처음 열 때만 data/rates.json 을 지연 로드한다. 외부 요청 없음. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    json(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  };

  const K_WARD = 'el_m_wardrobe_sim';
  const K_MANA = 'el_m_mana_sim';
  const MAX_PER_SLOT = 30;
  const MAX_STEPS = 120;

  // 부위 순서 = rates.json 의상실 표 열 순서 (👕 상의 · 👖 하의 · 🪖 투구 · 👢 신발)
  const SLOTS = [
    { key: 'top', col: 1, label: '상의', ico: '👕', input: 'wardTop', manaAt: 16 },
    { key: 'bottom', col: 2, label: '하의', ico: '👖', input: 'wardBottom', manaAt: 12 },
    { key: 'helmet', col: 3, label: '투구', ico: '🪖', input: 'wardHelmet', manaAt: 20 },
    { key: 'shoes', col: 4, label: '신발', ico: '👢', input: 'wardShoes', manaAt: 8 }
  ];
  const SLOT_BY_KEY = {};
  SLOTS.forEach((s) => { SLOT_BY_KEY[s.key] = s; });
  // 마나회복 +0.1 도달선 강조 순서: 신발 8 · 하의 12 · 상의 16 · 투구 20
  const MANA_LINE_ORDER = ['shoes', 'bottom', 'top', 'helmet'];
  const ENCH_SLOTS = [
    { key: 'neck', label: '목걸이' },
    { key: 'ring1', label: '반지 1' },
    { key: 'ring2', label: '반지 2' }
  ];
  const ENCH_MAX = 0.5;

  // ── el-v24: 내 직업 · 마나회복 맞춤 스킬 세팅기 · 솔플 쾌적 사냥터 자동 추천 ──
  const K_BUILD = 'el_m_mana_build';
  const MB_JOBS = ['무도가', '투사', '검사', '검객', '자객', '궁사', '악사'];
  const MB_REMEDU_ORDER = ['none', 'I', 'II', 'III'];
  // 리메듐: MP 6 · 재사용 8초(I) — II 7초 · III 6초는 공개 검산 기준(인게임 확인 권장)
  const MB_REMEDU = {
    none: { key: 'none', label: '미사용', mp: 0, cd: 0, perSec: 0 },
    I: { key: 'I', label: 'I', mp: 6, cd: 8, perSec: 6 / 8 },
    II: { key: 'II', label: 'II', mp: 6, cd: 7, perSec: 6 / 7 },
    III: { key: 'III', label: 'III', mp: 6, cd: 6, perSec: 6 / 6 }
  };
  const MB_DBL_MP = 10;
  const MB_DBL_CD = 180;
  const MB_DBL_PER = MB_DBL_MP / MB_DBL_CD; // 10/180 = 0.0556/초 (화면 표시 0.06)
  const MB_GRADE_RANK = { '일반': 1, '희귀': 2, '영웅': 3, '전설': 4 };
  const MB_GRADE_ORDER = ['일반', '희귀', '영웅', '전설'];
  const MB_MSG_COMBAT = '설정 → 전투 → 회복·버프 스킬 마나 무시 = 사용 · 스킬 사용 마나(이상) = 10~40%';
  const B = { built: false, st: null, renderedJob: null };
  let MB_SKILLS = [];
  let MB_GROUNDS = [];
  let MB_DATA_LOADED = false;
  let growthPromise = null;
  let huntPromise = null;

  // 수집품도감에서 마나회복 +0.1을 주는 36건 (data/collection.json 의 '분류|이름' 키 · 최대 +3.6)
  const COLL_MANA_KEYS = ['장비|명장의 투혼 II', '장비|강철의 한계점 I', '장비|강철의 한계점 II', '장비|강철의 한계점 V', '장비|강철의 한계점 VII', '장비|심연에서 건져낸 유산 VIII', '장비|심연에서 건져낸 유산 IX', '장비|심연에서 건져낸 유산 X', '장비|밤을 지배하는 자 V', '장비|밤을 지배하는 자 VI', '장비|영웅의 낡은 군상 XV', '아이템|로랜시아의 문제 해결사 V', '아이템|에필로리아 명예 시민 XIX', '아이템|남문 햇보리 IV', '아이템|돌틈 바위솔 II', '낚시|황금잉어 수집 III', '낚시|돌돔 수집 II', '낚시|철갑상어 수집 III', '낚시|잔잔한 호숫가 탐방 I', '낚시|잔잔한 호숫가 탐방 II', '낚시|숨겨진 바다 탐방 I', '낚시|숨겨진 바다 탐방 II', '수집품|코인 수집: 울보요정', '수집품|코인 수집: 유익인', '수집품|코인 수집: 오크 주술사', '수집품|코인 수집: 오크 경비병', '수집품|세계의 진실 I', '펫 수집|해를 삼킨 날개', '탈것 수집|다라이 한 쌍', '탈것 수집|파란 눈길', '탈것 수집|한겨울의 추격', '몬스터 코인|코인 수집: 울보요정', '몬스터 코인|코인 수집: 유익인', '몬스터 코인|코인 수집: 오크 주술사', '몬스터 코인|코인 수집: 오크 경비병', '몬스터 코인|세계의 진실 I'];

  const W = { built: false, lv: { top: 0, bottom: 0, helmet: 0, shoes: 0 }, data: null };
  const M = { built: false, st: null, guildOverride: false };
  let ratesPromise = null;
  let listenersBound = false;

  // ── 저장값 ──
  function clampInt(v, min, max, def) { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; }
  function readWardrobe() {
    const raw = store.json(K_WARD, null);
    const out = { top: 0, bottom: 0, helmet: 0, shoes: 0 };
    if (raw && typeof raw === 'object') SLOTS.forEach((s) => { out[s.key] = clampInt(raw[s.key], 0, MAX_PER_SLOT, 0); });
    return out;
  }
  function saveWardrobe() {
    store.set(K_WARD, JSON.stringify(W.lv));
    try { window.dispatchEvent(new CustomEvent('el-wardrobe-updated')); } catch (e) {}
  }
  function defaultMana() {
    return { neck: 0, ring1: 0, ring2: 0, res6: false, res12: false, guild: 0, bard: false };
  }
  function readMana() {
    const raw = store.json(K_MANA, null);
    const out = defaultMana();
    if (raw && typeof raw === 'object') {
      ['neck', 'ring1', 'ring2'].forEach((k) => {
        const n = Math.round(Number(raw[k]) * 10);
        out[k] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) / 10 : 0;
      });
      out.res6 = !!raw.res6; out.res12 = !!raw.res12;
      out.guild = clampInt(raw.guild, 0, 3, 0);
      out.bard = !!raw.bard;
    }
    return out;
  }
  function saveMana() { store.set(K_MANA, JSON.stringify(M.st)); }

  function readGuildLevel() {
    const raw = store.json('el_m_guild_sim', null);
    if (raw && raw.cur && raw.cur['마나 순환'] != null) return clampInt(raw.cur['마나 순환'], 0, 3, 0);
    return null;
  }
  function readWardrobeMana() {
    const lv = readWardrobe();
    let n = 0;
    SLOTS.forEach((s) => { if (lv[s.key] >= s.manaAt) n++; });
    return n;
  }
  function readCollManaCount() {
    const done = store.json('el_m_coll_done', []);
    if (!Array.isArray(done)) return 0;
    const set = new Set(done.map(String));
    let n = 0;
    COLL_MANA_KEYS.forEach((k) => { if (set.has(k)) n++; });
    return n;
  }

  // ── 의상실 표 파싱 ──
  function parseStatText(t) {
    const m = /^(.*?)\s*\+([0-9.]+)\s*(%?)$/.exec(String(t == null ? '' : t).trim());
    if (!m) return null;
    return { name: m[1].trim(), v10: Math.round(parseFloat(m[2]) * 10), pct: m[3] === '%' };
  }
  function fmtTenths(v10) { return (v10 / 10).toFixed(1).replace(/\.0$/, ''); }
  function fmtManaTenths(t) { return '+' + (t / 10).toFixed(1); }
  function parseWardrobeRates(json) {
    const secs = (json && json.growth && json.growth.sections) || [];
    const stepsSec = secs.find((s) => s && typeof s.t === 'string' && s.t.indexOf('[의상실 마일스톤]') >= 0 && s.t.indexOf('부위별') >= 0);
    const sumSec = secs.find((s) => s && typeof s.t === 'string' && s.t.indexOf('[의상실 마일스톤]') >= 0 && s.t.indexOf('완성 합계') >= 0);
    if (!stepsSec || !Array.isArray(stepsSec.r) || stepsSec.r.length < MAX_PER_SLOT) throw new Error('의상실 마일스톤 표를 찾지 못했어요');
    const rows = [];
    for (let i = 0; i < MAX_PER_SLOT; i++) {
      const r = stepsSec.r[i] || [];
      const row = {};
      SLOTS.forEach((s) => { row[s.key] = parseStatText(r[s.col]); });
      rows.push(row);
    }
    return {
      rows,
      head: stepsSec.h || [],
      totalRows: (sumSec && Array.isArray(sumSec.r)) ? sumSec.r.length : 25,
      totalHead: (sumSec && sumSec.h) || []
    };
  }

  function wardStats(lv) {
    const map = new Map();
    SLOTS.forEach((s) => {
      for (let i = 0; i < lv[s.key]; i++) {
        const st = W.data && W.data.rows[i] && W.data.rows[i][s.key];
        if (!st) continue;
        const k = st.name + (st.pct ? '%' : '');
        const cur = map.get(k) || { name: st.name, pct: st.pct, v10: 0 };
        cur.v10 += st.v10; map.set(k, cur);
      }
    });
    return [...map.values()].sort((a, b) => Math.abs(b.v10) - Math.abs(a.v10) || a.name.localeCompare(b.name, 'ko'));
  }
  function wardTotalSteps(lv) { return SLOTS.reduce((a, s) => a + lv[s.key], 0); }
  function wardManaTenths(lv) {
    let t = 0;
    SLOTS.forEach((s) => { if (lv[s.key] >= s.manaAt) t += 1; });
    return t;
  }

  // ── 의상실 화면 ──
  function buildWardrobeUI() {
    const box = $('#simPaneWardrobe'); if (!box) return;
    box.innerHTML = `<div class="wcalc" id="wcalc">
      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">의상실 마일스톤 계산기</h3>
          <span class="esim-note">공식 확률표 성장·생활 표 그대로 — 상의·하의·투구·신발 각 30종 = 120단계</span>
        </div>
        <div class="wcalc-slots" id="wardSlots"></div>
        <div class="wcalc-acts">
          <button type="button" class="btn small ghost" id="wardReset">전체 초기화</button>
          <span class="esim-note" id="wardSaveNote">이 기기에 자동 저장 (el_m_wardrobe_sim)</span>
        </div>
      </section>
      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">현재 받는 능력치 · 다음 마일스톤</h3>
          <span class="esim-note" id="wardTotal">0 / 120단계</span>
        </div>
        <div class="esim-statgrid">
          <div class="esim-stat esim-stat-lv"><span>합산 단계</span><b id="wardTotalBig">0 / 120</b></div>
          <div class="esim-stat"><span>남은 의상</span><b id="wardRemain">120벌</b></div>
          <div class="esim-stat esim-stat-gal"><span>마나회복</span><b id="wardMana">+0.0</b></div>
          <div class="esim-stat"><span>능력치 종류</span><b id="wardStatKinds">0종</b></div>
        </div>
        <p class="ward-mana-line" id="wardManaLine"></p>
        <div class="ward-stats" id="wardStats"></div>
      </section>
    </div>`;
    const slotsBox = $('#wardSlots');
    slotsBox.innerHTML = SLOTS.map((s) => `<div class="ward-slot" data-ward-slot="${s.key}">
        <div class="ward-slot-head"><span class="ward-slot-name">${s.ico} ${s.label}</span><span class="ward-slot-of"><b id="wardVal-${s.key}">0</b> / 30종</span></div>
        <div class="ward-slot-ctl">
          <button type="button" class="ward-pm" data-ward-dec="${s.key}" aria-label="${s.label} 1종 빼기">−</button>
          <input type="number" id="${s.input}" class="ward-num" min="0" max="30" step="1" inputmode="numeric" value="0" aria-label="${s.label} 보유 의상 수">
          <button type="button" class="ward-pm" data-ward-inc="${s.key}" aria-label="${s.label} 1종 더하기">+</button>
        </div>
        <input type="range" id="${s.input}Range" class="ward-range" min="0" max="30" step="1" value="0" aria-label="${s.label} 보유 의상 수 슬라이더">
        <div class="ward-next" id="wardNext-${s.key}"></div>
        <div class="ward-mana" id="wardMana-${s.key}"></div>
      </div>`).join('');
  }

  function syncWardrobeInputs() {
    SLOTS.forEach((s) => {
      const n = document.getElementById(s.input);
      const r = document.getElementById(s.input + 'Range');
      if (n) n.value = W.lv[s.key];
      if (r) r.value = W.lv[s.key];
    });
  }

  function renderWardrobe() {
    if (!W.built || !W.data) return;
    const lv = W.lv;
    const total = wardTotalSteps(lv);
    const remain = MAX_STEPS - total;
    const manaT = wardManaTenths(lv);
    const stats = wardStats(lv);
    SLOTS.forEach((s) => {
      const cur = lv[s.key];
      const val = $('#wardVal-' + s.key); if (val) val.textContent = String(cur);
      const nx = $('#wardNext-' + s.key);
      if (nx) {
        if (cur >= MAX_PER_SLOT) nx.innerHTML = '<b>30종 완성</b> — 이 부위 마일스톤을 모두 받았어요';
        else {
          const st = W.data.rows[cur] && W.data.rows[cur][s.key];
          nx.innerHTML = `다음 <b>${cur + 1}종</b> → ${st ? st.name + ' +' + fmtTenths(st.v10) + (st.pct ? '%' : '') : '-'}`;
        }
      }
      const mEl = $('#wardMana-' + s.key);
      if (mEl) {
        const reached = cur >= s.manaAt;
        const left = Math.max(0, s.manaAt - cur);
        mEl.className = 'ward-mana' + (reached ? ' is-on' : '');
        mEl.textContent = reached ? `마나회복 +0.1 · ${s.manaAt}종 도달 ✓` : `마나회복 +0.1 · ${s.manaAt}종까지 ${left}종 남음`;
      }
    });
    const tt = $('#wardTotal'); if (tt) tt.textContent = `${total} / ${MAX_STEPS}단계`;
    const tb = $('#wardTotalBig'); if (tb) tb.textContent = `${total} / ${MAX_STEPS}`;
    const rm = $('#wardRemain'); if (rm) rm.textContent = `${remain}벌`;
    const mm = $('#wardMana'); if (mm) mm.textContent = fmtManaTenths(manaT);
    const sk = $('#wardStatKinds'); if (sk) sk.textContent = `${stats.length}종`;
    const line = $('#wardManaLine');
    if (line) {
      line.innerHTML = '<b>마나회복 +0.1 도달선</b> — ' + MANA_LINE_ORDER.map((k) => {
        const s = SLOT_BY_KEY[k]; const cur = lv[k]; const ok = cur >= s.manaAt;
        return `<span class="ward-mline${ok ? ' is-on' : ''}">${s.ico} ${s.label} ${s.manaAt}종 ${ok ? '✓' : '(' + Math.max(0, s.manaAt - cur) + '종 남음)'}</span>`;
      }).join(' · ');
    }
    const sb = $('#wardStats');
    if (sb) {
      sb.innerHTML = stats.length
        ? stats.map((s) => `<span class="ward-stat">${s.name} <b>+${fmtTenths(s.v10)}${s.pct ? '%' : ''}</b></span>`).join('')
        : '<span class="tsim-empty">아직 보유 의상이 없어요 — 부위별 보유 의상을 올리면 받는 능력치가 여기서 합산돼요.</span>';
    }
    syncWardrobeInputs();
  }

  function setWardrobe(key, v, silent) {
    if (!SLOT_BY_KEY[key]) return;
    const n = clampInt(v, 0, MAX_PER_SLOT, 0);
    if (W.lv[key] === n) { syncWardrobeInputs(); return; }
    W.lv[key] = n;
    saveWardrobe();
    renderWardrobe();
    if (!silent) { /* no toast: 계산기는 즉시 반영 */ }
  }

  // ── 마나회복 계산 ──
  function manaState() {
    const st = M.st;
    const lv = readWardrobe();
    const wardN = readWardrobeMana(lv);
    const collN = readCollManaCount();
    const guildFromSim = readGuildLevel();
    const guild = (!M.guildOverride && guildFromSim != null) ? guildFromSim : st.guild;
    const enchT = ['neck', 'ring1', 'ring2'].reduce((a, k) => a + Math.round(st[k] * 10), 0);
    const resT = (st.res6 ? 1 : 0) + (st.res12 ? 2 : 0);
    const guildT = guild;
    const bardT = st.bard ? 3 : 0;
    const wardT = wardN;
    const collT = collN;
    const totalT = enchT + wardT + collT + resT + guildT + bardT;
    return { lv, wardN, collN, guild, guildFromSim, enchT, wardT, collT, resT, guildT, bardT, totalT };
  }

  function manaHint(s) {
    const st = M.st;
    const cands = [];
    SLOTS.forEach((slot, i) => {
      const cur = s.lv[slot.key];
      if (cur < slot.manaAt) cands.push({ need: slot.manaAt - cur, gain: 0.1, order: i, text: `${slot.ico} ${slot.label} ${slot.manaAt}종까지 ${slot.manaAt - cur}종 — 마나회복 +0.1` });
    });
    if (!st.res6) cands.push({ need: 6, gain: 0.1, order: 10, text: '공명 땅 6점 도달 — 마나회복 +0.1' });
    else if (!st.res12) cands.push({ need: 6, gain: 0.2, order: 11, text: '공명 땅 12점 도달 — 마나회복 +0.2' });
    if (s.guild < 3) cands.push({ need: 1, gain: 0.1, order: 12, text: `길드 연구 마나 순환 Lv.${s.guild + 1} — 마나회복 +0.1` });
    ENCH_SLOTS.forEach((es, i) => {
      if (st[es.key] < ENCH_MAX) cands.push({ need: 1, gain: 0.1, order: 13 + i, text: `${es.label} 3번 슬롯 마법부여 +0.1 — 마나회복 +0.1` });
    });
    if (s.collN < COLL_MANA_KEYS.length) cands.push({ need: COLL_MANA_KEYS.length - s.collN, gain: 0.1, order: 16, text: `수집품도감 마나회복 ${COLL_MANA_KEYS.length - s.collN}건 더 등록 — 마나회복 +0.1` });
    const plusOne = cands.filter((c) => c.gain === 0.1).sort((a, b) => a.need - b.need || a.order - b.order);
    if (plusOne.length) return `가장 쉬운 다음 +0.1 — ${plusOne[0].text}`;
    if (!st.bard) return '가장 쉬운 다음 — 악사 패시브 영감(+0.3)을 습득하면 마나회복 +0.3';
    return '모든 +0.1 수급처에 도달했어요 — 남은 건 악사 영감(+0.3)까지 모두 확보한 상태예요.';
  }

  function buildManaUI() {
    const box = $('#simPaneMana'); if (!box) return;
    const opts = ['0', '0.1', '0.2', '0.3', '0.4', '0.5'].map((v) => { const f = Number(v).toFixed(1); return `<option value="${f}">+${f}</option>`; }).join('');
    box.innerHTML = `<div class="mcalc" id="mcalc">
      <section class="esim-card">
        <div class="esim-cardhead">
          <h3 class="esim-h">마나회복 수급 체크 · 합계 계산기</h3>
          <span class="esim-note">6대 수급처 — 의상실 · 수집품도감 · 길드 연구는 저장된 체크를 자동으로 불러와요</span>
        </div>
        <div class="esim-statgrid">
          <div class="esim-stat esim-stat-lv"><span>현재 마나회복 합계</span><b id="manaTotal">+0.0</b></div>
          <div class="esim-stat"><span>확보 항목</span><b id="manaReached">0 / 6</b></div>
          <div class="esim-stat"><span>의상실</span><b id="manaWardQuick">+0.0</b></div>
          <div class="esim-stat"><span>수집품도감</span><b id="manaCollQuick">+0.0</b></div>
        </div>
        <p class="mcalc-hint" id="manaHint"></p>
      </section>

      <section class="esim-card" data-mana-src="enchant">
        <div class="esim-cardhead"><h4 class="esim-sub">1. 장신구 마법부여 <small>3번 슬롯 마나회복 +0.1~+0.5 (장신구 영웅·전설 장비)</small></h4><b class="mcalc-val" id="manaEnchVal">+0.0</b></div>
        <div class="mcalc-selects">
          <label class="esim-inline">목걸이 <select id="manaNeck" aria-label="목걸이 마법부여 마나회복">${opts}</select></label>
          <label class="esim-inline">반지 1 <select id="manaRing1" aria-label="반지 1 마법부여 마나회복">${opts}</select></label>
          <label class="esim-inline">반지 2 <select id="manaRing2" aria-label="반지 2 마법부여 마나회복">${opts}</select></label>
        </div>
        <p class="esim-hint" id="manaWeeklyNote">주간 장신구 마법부여석 한도 13개 — 보석 상점 25,000G×3 + 길드 상인 2,500코인×10</p>
      </section>

      <section class="esim-card" data-mana-src="wardrobe">
        <div class="esim-cardhead"><h4 class="esim-sub">2. 의상실 마일스톤 <small>신발 8 · 하의 12 · 상의 16 · 투구 20종 (+0.1씩)</small></h4><b class="mcalc-val" id="manaWardVal">+0.0</b></div>
        <p class="esim-hint" id="manaWardNote"></p>
        <p class="mcalc-linkrow"><button type="button" class="btn small" data-mana-open="wardrobe">의상실 마일스톤 계산기 열기</button></p>
      </section>

      <section class="esim-card" data-mana-src="collection">
        <div class="esim-cardhead"><h4 class="esim-sub">3. 수집품도감 마나회복 36건 <small>건당 +0.1 · 최대 +3.6</small></h4><b class="mcalc-val" id="manaCollVal">+0.0</b></div>
        <p class="esim-hint" id="manaCollNote"></p>
      </section>

      <section class="esim-card" data-mana-src="res">
        <div class="esim-cardhead"><h4 class="esim-sub">4. 공명 땅 <small>속성별 공명 효과 26단계 표 — 6점 +0.1 · 12점 +0.2</small></h4><b class="mcalc-val" id="manaResVal">+0.0</b></div>
        <div class="mcalc-checks">
          <label class="switch-row"><input type="checkbox" id="manaRes6"> 땅 6점 도달 (+0.1)</label>
          <label class="switch-row"><input type="checkbox" id="manaRes12"> 땅 12점 도달 (+0.2)</label>
        </div>
      </section>

      <section class="esim-card" data-mana-src="guild">
        <div class="esim-cardhead"><h4 class="esim-sub">5. 길드 연구 마나 순환 <small>Lv.1 +0.1 · Lv.2 +0.2 · Lv.3 +0.3</small></h4><b class="mcalc-val" id="manaGuildVal">+0.0</b></div>
        <label class="esim-inline">마나 순환 <select id="manaGuild" aria-label="길드 연구 마나 순환 레벨"><option value="0">Lv.0 (없음)</option><option value="1">Lv.1 (+0.1)</option><option value="2">Lv.2 (+0.2)</option><option value="3">Lv.3 (+0.3)</option></select></label>
        <p class="esim-hint" id="manaGuildNote"></p>
      </section>

      <section class="esim-card" data-mana-src="bard">
        <div class="esim-cardhead"><h4 class="esim-sub">6. 악사 패시브 영감 <small>하프 패시브(일반) — MP 회복 +0.3</small></h4><b class="mcalc-val" id="manaBardVal">+0.0</b></div>
        <div class="mcalc-checks"><label class="switch-row"><input type="checkbox" id="manaBard"> 악사 · 영감 습득 (+0.3)</label></div>
      </section>
    </div>
    <div class="mbuild" id="manaBuild"></div>`;
  }

  function renderMana(opts) {
    if (!M.built || !M.st) return;
    if ((!opts || opts.syncGuild !== false) && !M.guildOverride) {
      const g = readGuildLevel();
      if (g != null) M.st.guild = g;
    }
    const s = manaState();
    const st = M.st;
    const setSel = (id, v) => { const el = document.getElementById(id); if (el) el.value = Number(v).toFixed(1); };
    setSel('manaNeck', st.neck); setSel('manaRing1', st.ring1); setSel('manaRing2', st.ring2);
    const gsel = $('#manaGuild'); if (gsel) gsel.value = String(s.guild);
    const r6 = $('#manaRes6'); if (r6) r6.checked = !!st.res6;
    const r12 = $('#manaRes12'); if (r12) r12.checked = !!st.res12;
    const bd = $('#manaBard'); if (bd) bd.checked = !!st.bard;

    const total = $('#manaTotal'); if (total) total.textContent = fmtManaTenths(s.totalT);
    const reached = $('#manaReached');
    if (reached) {
      const n = [s.enchT > 0, s.wardT > 0, s.collT > 0, s.resT > 0, s.guildT > 0, s.bardT > 0].filter(Boolean).length;
      reached.textContent = `${n} / 6`;
    }
    const wq = $('#manaWardQuick'); if (wq) wq.textContent = fmtManaTenths(s.wardT);
    const cq = $('#manaCollQuick'); if (cq) cq.textContent = fmtManaTenths(s.collT);
    const ev = $('#manaEnchVal'); if (ev) ev.textContent = fmtManaTenths(s.enchT);
    const wv = $('#manaWardVal'); if (wv) wv.textContent = fmtManaTenths(s.wardT);
    const cv = $('#manaCollVal'); if (cv) cv.textContent = fmtManaTenths(s.collT);
    const rv = $('#manaResVal'); if (rv) rv.textContent = fmtManaTenths(s.resT);
    const gv = $('#manaGuildVal'); if (gv) gv.textContent = fmtManaTenths(s.guildT);
    const bv = $('#manaBardVal'); if (bv) bv.textContent = fmtManaTenths(s.bardT);
    const hint = $('#manaHint'); if (hint) hint.textContent = manaHint(s);

    const wn = $('#manaWardNote');
    if (wn) {
      const parts = MANA_LINE_ORDER.map((k) => { const sl = SLOT_BY_KEY[k]; const ok = s.lv[k] >= sl.manaAt; return `${sl.label} ${s.lv[k]}/${sl.manaAt}${ok ? ' ✓' : ''}`; });
      wn.textContent = (s.wardN ? '의상실 계산기(el_m_wardrobe_sim)에서 자동 반영 — ' : '저장된 의상실 기록 없음(el_m_wardrobe_sim) — ') + parts.join(' · ');
    }
    const cn = $('#manaCollNote');
    if (cn) cn.textContent = `체크 ${s.collN} / ${COLL_MANA_KEYS.length}건 → ${fmtManaTenths(s.collT)} · 최대 +3.6 (수집품도감에서 체크한 마나회복 항목 자동 반영)`;
    const gn = $('#manaGuildNote');
    if (gn) gn.textContent = (s.guildFromSim != null && !M.guildOverride)
      ? `길드 연구 시뮬레이터(el_m_guild_sim)에서 마나 순환 Lv.${s.guildFromSim} 불러옴`
      : (s.guildFromSim != null
        ? `길드 연구 시뮬레이터(el_m_guild_sim)는 Lv.${s.guildFromSim} — 아래에서 직접 고른 Lv.${s.guild} 적용 중`
        : '저장된 길드 연구 기록이 없어 아래 레벨을 직접 고릅니다 (el_m_guild_sim)');
  }

  function onManaChange(e) {
    if (!M.st) return;
    const t = e.target;
    if (!t || !t.id) return;
    const id = t.id;
    if (id === 'manaNeck' || id === 'manaRing1' || id === 'manaRing2') {
      const k = id === 'manaNeck' ? 'neck' : id === 'manaRing1' ? 'ring1' : 'ring2';
      const n = Math.round(parseFloat(t.value) * 10);
      M.st[k] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) / 10 : 0;
      saveMana(); renderMana({ syncGuild: false });
    } else if (id === 'manaRes6') { M.st.res6 = t.checked; saveMana(); renderMana({ syncGuild: false }); }
    else if (id === 'manaRes12') { M.st.res12 = t.checked; saveMana(); renderMana({ syncGuild: false }); }
    else if (id === 'manaBard') { M.st.bard = t.checked; saveMana(); renderMana({ syncGuild: false }); }
    else if (id === 'manaGuild') { M.st.guild = clampInt(t.value, 0, 3, 0); M.guildOverride = true; saveMana(); renderMana({ syncGuild: false }); }
  }

  // ═══════════ el-v24: 내 직업 · 마나회복 맞춤 스킬 세팅기 (+ 솔플 쾌적 사냥터 추천) ═══════════
  function loadGrowth() {
    if (!growthPromise) {
      growthPromise = fetch('./data/growth.json').then((r) => { if (!r.ok) throw new Error('growth ' + r.status); return r.json(); })
        .catch((err) => { growthPromise = null; throw err; });
    }
    return growthPromise;
  }
  function loadHunting() {
    if (!huntPromise) {
      huntPromise = fetch('./data/hunting.json').then((r) => { if (!r.ok) throw new Error('hunting ' + r.status); return r.json(); })
        .catch((err) => { huntPromise = null; throw err; });
    }
    return huntPromise;
  }

  function defaultBuild() { return { job: '투사', mana: null, remedu: 'none', dbl: false, sel: [], power: null }; }
  function normManaValue(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.min(30, Math.round(n * 100) / 100);
  }
  function normPowerValue(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.min(999999, Math.round(n));
  }
  function readBuild() {
    const raw = store.json(K_BUILD, null);
    const out = defaultBuild();
    if (raw && typeof raw === 'object') {
      if (MB_JOBS.indexOf(raw.job) >= 0) out.job = raw.job;
      out.mana = normManaValue(raw.mana);
      if (MB_REMEDU_ORDER.indexOf(raw.remedu) >= 0) out.remedu = raw.remedu;
      out.dbl = !!raw.dbl;
      out.sel = Array.isArray(raw.sel) ? raw.sel.map(String) : [];
      out.power = normPowerValue(raw.power);
    }
    return out;
  }
  function saveBuild() { if (B.st) store.set(K_BUILD, JSON.stringify(B.st)); }

  // data/growth.json skills — 해당 직업 kind === '액티브' 스킬만 MP ÷ 쿨타임으로 계산
  function parseActiveSkills(json) {
    const sk = json && json.skills;
    if (!sk || !Array.isArray(sk.cols) || !Array.isArray(sk.rows)) return null;
    const I = {};
    sk.cols.forEach((c, i) => { I[c] = i; });
    const out = [];
    sk.rows.forEach((r, idx) => {
      if (!Array.isArray(r) || r[I.kind] !== '액티브') return;
      const job = String(r[I.job] || '');
      if (MB_JOBS.indexOf(job) < 0) return;
      const m = /재사용\s*([\d.]+)\s*초\s*·\s*MP\s*([\d.]+)/.exec(String(r[I.reuse] || ''));
      if (!m) return;
      const cd = parseFloat(m[1]); const mp = parseFloat(m[2]);
      if (!(cd > 0) || !(mp >= 0)) return;
      out.push({ job, name: String(r[I.name] || ''), grade: String(r[I.grade] || ''), mp, cd, perSec: mp / cd, effect: String(r[I.effect] || ''), order: idx });
    });
    return out;
  }
  function mbIsAttack(effect) { return /공격력\s*[\d.]+%/.test(effect); }
  function mbIsSupport(s) {
    return !mbIsAttack(s.effect) && (/초(?:간| 동안)/.test(s.effect) || /회복|치유|소환/.test(s.effect));
  }
  function mbTier(s) {
    if (mbIsSupport(s)) return 0;
    return MB_GRADE_RANK[s.grade] || 5;
  }
  function mbSortCmp(a, b) { return (mbTier(a) - mbTier(b)) || (a.perSec - b.perSec) || (a.order - b.order); }
  function mbSkillsFor(job) { return MB_SKILLS.filter((s) => s.job === job); }
  function mbSortedSkills(job) { return mbSkillsFor(job).slice().sort(mbSortCmp); }
  function mbRoleLabel(s) {
    if (mbIsSupport(s)) return '버프·회복';
    return s.grade === '일반' ? '기본 공격' : '공격';
  }
  function mbFmt2(n) { return (Math.round(n * 100) / 100).toFixed(2); }

  function mbCompute() {
    const st = B.st; if (!st) return null;
    const rm = MB_REMEDU[st.remedu] || MB_REMEDU.none;
    const dbl = st.dbl ? MB_DBL_PER : 0;
    const base = rm.perSec + dbl;
    const list = mbSkillsFor(st.job);
    const picked = list.filter((s) => st.sel.indexOf(s.name) >= 0);
    const skillSum = picked.reduce((a, s) => a + s.perSec, 0);
    const need = base + skillSum;
    const hasMana = st.mana != null;
    const mine = hasMana ? st.mana : 0;
    const diff = mine - need;
    const dR = Math.round(diff * 100) / 100;
    let status = 'empty';
    if (hasMana) status = dR === 0 ? 'exact' : (dR > 0 ? 'ok' : (dR >= -0.3 ? 'warn' : 'bad'));
    return { rm, base, dbl, skillSum, need, mine, hasMana, dR, status, list, picked };
  }

  // data/hunting.json grounds — 24시간 사냥 가능한 필드만(던전·광산·수련장·길드던전 제외)
  function parseHunting(json) {
    if (!json || !Array.isArray(json.groundCols) || !Array.isArray(json.grounds)) return null;
    const I = {};
    json.groundCols.forEach((c, i) => { I[c] = i; });
    const out = [];
    json.grounds.forEach((r, idx) => {
      if (!Array.isArray(r)) return;
      const region = String(r[I.region] || '');
      if (region !== '로랜시아' && !/필드$/.test(region)) return;
      const cp = Number(r[I.cp]); const count = Number(r[I.count]); const density = Number(r[I.density]);
      if (!Number.isFinite(cp) || cp <= 0) return;
      out.push({
        name: String(r[I.name] || ''), region, lv: String(r[I.lv] || ''), cp,
        count: Number.isFinite(count) ? count : 0, density: Number.isFinite(density) ? density : 0,
        rank: Number(r[I.rank]) || idx
      });
    });
    return out;
  }
  function mbFmtDensity(d) { return Number(d).toLocaleString('ko-KR', { maximumFractionDigits: 2 }); }
  function huntReco(power) {
    const sorted = MB_GROUNDS.slice().sort((a, b) => (b.density - a.density) || (b.count - a.count) || (a.rank - b.rank));
    const comfy = []; const chal = [];
    sorted.forEach((g) => {
      const p100 = g.cp * 100;
      if (p100 >= power * 70 && p100 <= power * 93) comfy.push(g);
      else if (p100 > power * 93 && p100 <= power * 108) chal.push(g);
    });
    return { comfy: comfy.slice(0, 3), chal: chal.slice(0, 2) };
  }

  function buildBuildUI() {
    const box = $('#manaBuild'); if (!box) return;
    const jobOpts = MB_JOBS.map((j) => `<option value="${j}">${j}</option>`).join('');
    box.innerHTML = `<section class="esim-card" id="mbCard">
        <div class="esim-cardhead">
          <h3 class="esim-h">내 직업 · 마나회복 맞춤 스킬 세팅기</h3>
          <span class="esim-note">data/growth.json 액티브 스킬을 그대로 불러와 MP ÷ 쿨타임으로 계산</span>
        </div>
        <div class="mb-inputs">
          <label class="esim-inline">내 직업 <select id="mbJob" aria-label="내 직업">${jobOpts}</select></label>
          <label class="esim-inline">내 마나회복 <input type="number" id="mbMana" min="0" max="30" step="0.1" inputmode="decimal" placeholder="예: 1.2" aria-label="내 마나회복 수치"></label>
          <button type="button" class="btn small" id="mbImport">수급 계산기 값 가져오기</button>
        </div>
        <p class="esim-hint" id="mbImportNote"></p>
        <div class="mb-inputs">
          <label class="esim-inline">리메듐 <select id="mbRemedu" aria-label="리메듐 단계">
            <option value="none">미사용</option>
            <option value="I">I (6/8s = 0.75/초)</option>
            <option value="II">II (6/7s ≈ 0.86/초)</option>
            <option value="III">III (6/6s = 1.00/초)</option>
          </select></label>
          <label class="switch-row"><input type="checkbox" id="mbDbl"> 더블어택 (10/180s = 0.06/초)</label>
        </div>
        <p class="esim-hint" id="mbRemeduNote">리메듐 II 7초 · III 6초는 공개 검산 기준(인게임 확인 권장)</p>
        <div class="esim-statgrid">
          <div class="esim-stat esim-stat-lv"><span>선택 스킬 총 필요</span><b id="mbNeed">0.00/초</b></div>
          <div class="esim-stat"><span>내 마나회복</span><b id="mbMineOut">—</b></div>
          <div class="esim-stat"><span>리메듐</span><b id="mbRemOut">0.00</b></div>
          <div class="esim-stat"><span>더블어택</span><b id="mbDblOut">0.00</b></div>
          <div class="esim-stat"><span>직업 스킬</span><b id="mbSkillOut">0.00</b></div>
        </div>
        <p class="mb-verdict" id="mbVerdict">내 마나회복을 입력하면 여유·부족을 바로 알려드려요</p>
        <p class="mb-verdict-sub" id="mbVerdictSub"></p>
        <div class="mb-acts">
          <button type="button" class="btn small primary" id="mbRecommend">내 마나에 딱 맞추기</button>
          <button type="button" class="btn small ghost" id="mbClear">체크 해제</button>
        </div>
        <p class="mb-recmsg" id="mbRecMsg" hidden></p>
        <p class="mb-combat-tip" id="mbCombatTip">전투 설정 팁 — <b>설정 → 전투</b> → 회복·버프 스킬 마나 무시 = 사용 · 스킬 사용 마나(이상) = 10~40%</p>
        <p class="esim-hint" id="mbNote">스킬 1단계·쿨마다 사용 기준 (스킬 단계 상승 시 쿨 감소로 필요 수치 상승 가능, MP 포션·인게임 틱 차이 참고)</p>
      </section>
      <section class="esim-card" id="mbSkillCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">내 직업 액티브 스킬 <small id="mbJobNote">추천 우선순 버프·회복 → 저소모 기본 공격기 → 희귀 → 영웅 → 전설</small></h4>
          <b class="mcalc-val" id="mbSkillCount">0 / 0</b>
        </div>
        <div class="mb-skills" id="mbSkills"></div>
      </section>
      <section class="esim-card" id="mbHuntCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">솔플 쾌적 사냥터 자동 추천 <small>data/hunting.json 권장 전투력 구간으로 뽑아요</small></h4>
        </div>
        <div class="mb-inputs">
          <label class="esim-inline">내 전투력 <input type="number" id="mbPower" min="0" max="999999" step="100" inputmode="numeric" placeholder="예: 5400" aria-label="내 전투력"></label>
        </div>
        <p class="esim-hint" id="mbHuntEmpty">내 전투력을 입력하면 솔플 쾌적 사냥터(70~93%)와 동급·도전 사냥터(93~108%)를 추천해요.</p>
        <div class="mb-hunt-group" id="mbHuntComfy" hidden>
          <div class="mb-hunt-head"><b>솔플 쾌적 사냥터 TOP 3</b><small>권장 전투력 70~93% — 빠르고 덜 아픈 24시간 AI 최적화 구간</small></div>
          <ul class="mb-hunt-list" id="mbHuntComfyList"></ul>
        </div>
        <div class="mb-hunt-group" id="mbHuntChal" hidden>
          <div class="mb-hunt-head"><b>동급 · 도전 사냥터 TOP 2</b><small>권장 전투력 93~108% — 조금 더 빡센 도전 구간</small></div>
          <ul class="mb-hunt-list" id="mbHuntChalList"></ul>
        </div>
        <p class="mb-hunt-msg" id="mbHuntMsg" hidden></p>
        <p class="mb-hunt-mana" id="mbHuntManaTip" hidden>현재 마나 부족 — 솔플 시 1~2단계 낮은 쾌적 사냥터 권장 + 리메듐 마나 무시 설정</p>
        <p class="esim-hint" id="mbHuntNote">정렬: 밀집도 내림차순 → 마리수 내림차순 · 200마리 이상은 「몰림 주의」 · 던전·광산·수련장·길드던전 제외한 24시간 필드 기준</p>
      </section>`;
  }

  function renderBuildSkills() {
    const box = $('#mbSkills'); if (!box || !B.st) return;
    const list = mbSortedSkills(B.st.job);
    box.innerHTML = list.length
      ? list.map((s) => {
        const gi = MB_GRADE_ORDER.indexOf(s.grade);
        return `<label class="mb-skill" data-mb-row="${s.name}">
          <input type="checkbox" data-mb-skill="${s.name}">
          <span class="esim-tag mb-grade mb-g-${gi >= 0 ? gi : 'x'}">${s.grade}</span>
          <span class="mb-skill-main">
            <span class="mb-skill-name">${s.name} <small class="mb-role">${mbRoleLabel(s)}</small></span>
            <span class="mb-skill-calc">MP ${s.mp} / ${s.cd}초 → <b>${mbFmt2(s.perSec)}/초</b></span>
            <span class="mb-skill-eff">${s.effect}</span>
          </span>
        </label>`;
      }).join('')
      : '<p class="esim-empty">이 직업의 액티브 스킬을 growth.json에서 찾지 못했어요.</p>';
    B.renderedJob = B.st.job;
  }

  function renderHunt(c) {
    const st = B.st;
    const empty = $('#mbHuntEmpty'); const comfy = $('#mbHuntComfy'); const chal = $('#mbHuntChal');
    const msg = $('#mbHuntMsg'); const tip = $('#mbHuntManaTip');
    const cList = $('#mbHuntComfyList'); const hList = $('#mbHuntChalList'); const note = $('#mbHuntNote');
    if (note) note.textContent = '정렬: 밀집도 내림차순 → 마리수 내림차순 · 200마리 이상은 「몰림 주의」 · ' + (MB_GROUNDS.length ? `24시간 필드 ${MB_GROUNDS.length}곳` : '24시간 필드') + '(던전·광산·수련장·길드던전 제외) 기준';
    const deficit = !!(c && c.hasMana && (c.status === 'warn' || c.status === 'bad'));
    if (tip) tip.hidden = !(deficit && st.power != null);
    const dataMissing = MB_GROUNDS.length === 0;
    if (st.power == null || dataMissing) {
      if (empty) {
        empty.hidden = false;
        empty.textContent = dataMissing ? '사냥터 데이터(data/hunting.json)를 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '내 전투력을 입력하면 솔플 쾌적 사냥터(70~93%)와 동급·도전 사냥터(93~108%)를 추천해요.';
      }
      if (comfy) comfy.hidden = true; if (chal) chal.hidden = true; if (msg) msg.hidden = true;
      if (cList) cList.innerHTML = ''; if (hList) hList.innerHTML = '';
      return;
    }
    if (empty) empty.hidden = true;
    const rec = huntReco(st.power);
    const draw = (listEl, groupEl, arr, noneText) => {
      if (!listEl || !groupEl) return;
      groupEl.hidden = false;
      if (!arr.length) { listEl.innerHTML = `<li class="mb-hunt-none">${noneText}</li>`; return; }
      listEl.innerHTML = arr.map((g) => {
        const ratio = Math.round(g.cp / st.power * 100);
        const warn = g.count >= 200 ? '<span class="mb-hunt-warn">몰림 주의</span>' : '';
        return `<li class="mb-hunt-row" data-hunt-name="${g.name}">
          <div class="mb-hunt-top"><b class="mb-hunt-name">${g.name}</b>${warn}<span class="mb-hunt-ratio">권장 ${ratio}%</span></div>
          <div class="mb-hunt-meta"><span class="esim-tag">${g.region}</span><span class="esim-tag">${g.lv}</span><span class="mb-hunt-stat">권장 전투력 <b>${fmt(g.cp)}</b></span><span class="mb-hunt-stat">${fmt(g.count)}마리</span><span class="mb-hunt-stat">밀집도 ${mbFmtDensity(g.density)}</span></div>
        </li>`;
      }).join('');
    };
    draw(cList, comfy, rec.comfy, '이 구간(70~93%)에 맞는 필드 사냥터가 없어요.');
    draw(hList, chal, rec.chal, '이 구간(93~108%)에 맞는 필드 사냥터가 없어요.');
    if (msg) {
      msg.hidden = (rec.comfy.length + rec.chal.length) > 0;
      msg.textContent = '이 전투력에 맞는 구간(70~108%)의 필드 사냥터가 없어요 — 내 전투력을 다시 확인해 주세요.';
    }
  }

  function renderBuild() {
    if (!B.built || !B.st) return;
    const st = B.st;
    const jobSel = $('#mbJob'); if (jobSel) jobSel.value = st.job;
    const remSel = $('#mbRemedu'); if (remSel) remSel.value = st.remedu;
    const dblIn = $('#mbDbl'); if (dblIn) dblIn.checked = !!st.dbl;
    const manaIn = $('#mbMana'); if (manaIn && document.activeElement !== manaIn) manaIn.value = st.mana == null ? '' : String(st.mana);
    const powIn = $('#mbPower'); if (powIn && document.activeElement !== powIn) powIn.value = st.power == null ? '' : String(st.power);
    if (B.renderedJob !== st.job) renderBuildSkills();
    $$('#mbSkills input[data-mb-skill]').forEach((el) => { el.checked = st.sel.indexOf(el.dataset.mbSkill) >= 0; });
    const c = mbCompute();
    if (!c) return;
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    setTxt('mbNeed', mbFmt2(c.need) + '/초');
    setTxt('mbMineOut', c.hasMana ? mbFmt2(c.mine) + '/초' : '—');
    setTxt('mbRemOut', mbFmt2(c.rm.perSec));
    setTxt('mbDblOut', mbFmt2(c.dbl));
    setTxt('mbSkillOut', mbFmt2(c.skillSum));
    setTxt('mbSkillCount', `${c.picked.length} / ${c.list.length}`);
    const v = $('#mbVerdict');
    if (v) {
      v.className = 'mb-verdict';
      if (!c.hasMana) { v.classList.add('is-empty'); v.textContent = '내 마나회복을 입력하면 여유·부족을 바로 알려드려요'; }
      else if (c.status === 'exact') { v.classList.add('is-exact'); v.textContent = '딱 맞음'; }
      else if (c.status === 'ok') { v.classList.add('is-ok'); v.textContent = `여유 +${c.dR.toFixed(2)}`; }
      else { v.classList.add(c.status === 'bad' ? 'is-bad' : 'is-warn'); v.textContent = `부족 -${Math.abs(c.dR).toFixed(2)}`; }
    }
    const sub = $('#mbVerdictSub');
    if (sub) sub.textContent = c.hasMana
      ? `필요 ${mbFmt2(c.need)}/초 · 내 마나회복 ${mbFmt2(c.mine)}/초 (리메듐 ${mbFmt2(c.rm.perSec)} + 더블어택 ${mbFmt2(c.dbl)} + 선택 스킬 ${c.picked.length}개 ${mbFmt2(c.skillSum)})`
      : '';
    const tip = $('#mbCombatTip');
    if (tip) tip.classList.toggle('is-alert', !!(c.hasMana && (c.status === 'warn' || c.status === 'bad')));
    renderHunt(c);
  }

  function clearBuildMsg() {
    const m = $('#mbRecMsg'); if (m) { m.hidden = true; m.textContent = ''; }
    const n = $('#mbImportNote'); if (n) n.textContent = '';
  }

  function recommendBuild() {
    const st = B.st; if (!st) return;
    const msg = $('#mbRecMsg');
    const show = (t) => { if (msg) { msg.hidden = false; msg.textContent = t; } };
    if (st.mana == null) { show('내 마나회복을 먼저 입력해 주세요 — 숫자를 넣으면 그 수치에 딱 맞게 스킬을 자동으로 체크해요.'); return; }
    const rm = MB_REMEDU[st.remedu] || MB_REMEDU.none;
    const dbl = st.dbl ? MB_DBL_PER : 0;
    const mine = st.mana;
    const base = rm.perSec + dbl;
    if (base > mine + 1e-9) {
      st.sel = [];
      saveBuild();
      if (rm.perSec > mine + 1e-9) show('리메듐 단계만으로도 내 수치를 넘습니다 — 리메듐을 낮추거나 ' + MB_MSG_COMBAT + ' 로 조절해 보세요.');
      else show('리메듐 + 더블어택만으로도 내 수치를 넘습니다 — 더블어택을 끄거나 리메듐을 낮추고 ' + MB_MSG_COMBAT + ' 로 조절해 보세요.');
      renderBuild();
      return;
    }
    const sel = []; let cur = base;
    mbSortedSkills(st.job).forEach((s) => { if (cur + s.perSec <= mine + 1e-9) { sel.push(s.name); cur += s.perSec; } });
    st.sel = sel;
    saveBuild();
    const dR = Math.round((mine - cur) * 100) / 100;
    const verdict = dR === 0 ? '딱 맞음' : dR > 0 ? `여유 +${dR.toFixed(2)}` : `부족 -${Math.abs(dR).toFixed(2)}`;
    if (!sel.length) show(`추천 완료 — 더 켤 수 있는 직업 스킬 없음 (총 필요 ${mbFmt2(cur)}/초 · ${verdict})`);
    else show(`추천 완료 — ${sel.join(' · ')} (총 필요 ${mbFmt2(cur)}/초 · ${verdict})`);
    renderBuild();
  }

  function bindBuild() {
    const box = $('#manaBuild'); if (!box || box.dataset.bound === '1') return;
    box.dataset.bound = '1';
    box.addEventListener('input', (e) => {
      const t = e.target; if (!t || !B.st) return;
      if (t.id === 'mbMana') { B.st.mana = normManaValue(t.value); clearBuildMsg(); saveBuild(); renderBuild(); }
      else if (t.id === 'mbPower') { B.st.power = normPowerValue(t.value); saveBuild(); renderBuild(); }
    });
    box.addEventListener('change', (e) => {
      const t = e.target; if (!t || !B.st) return;
      if (t.dataset && t.dataset.mbSkill) {
        const name = t.dataset.mbSkill;
        const cur = Array.isArray(B.st.sel) ? B.st.sel.slice() : [];
        const i = cur.indexOf(name);
        if (t.checked) { if (i < 0) cur.push(name); } else if (i >= 0) cur.splice(i, 1);
        B.st.sel = cur; clearBuildMsg(); saveBuild(); renderBuild();
      } else if (t.id === 'mbJob') {
        if (MB_JOBS.indexOf(t.value) >= 0) { B.st.job = t.value; B.st.sel = []; clearBuildMsg(); saveBuild(); renderBuild(); }
      } else if (t.id === 'mbRemedu') {
        if (MB_REMEDU_ORDER.indexOf(t.value) >= 0) { B.st.remedu = t.value; clearBuildMsg(); saveBuild(); renderBuild(); }
      } else if (t.id === 'mbDbl') {
        B.st.dbl = !!t.checked; clearBuildMsg(); saveBuild(); renderBuild();
      } else if (t.id === 'mbMana') {
        B.st.mana = normManaValue(t.value); clearBuildMsg(); saveBuild(); renderBuild();
      } else if (t.id === 'mbPower') {
        B.st.power = normPowerValue(t.value); saveBuild(); renderBuild();
      }
    });
    box.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.closest || !B.st) return;
      if (t.closest('#mbImport')) {
        if (!M.st) M.st = readMana();
        const s = manaState();
        const v = Math.round(s.totalT) / 10;
        B.st.mana = normManaValue(v);
        saveBuild(); renderBuild();
        const n = $('#mbImportNote');
        if (n) n.textContent = `수급 계산기 현재 합계 ${fmtManaTenths(s.totalT)} → 내 마나회복 ${v.toFixed(1)} 칸에 넣었어요`;
        return;
      }
      if (t.closest('#mbRecommend')) { recommendBuild(); return; }
      if (t.closest('#mbClear')) { B.st.sel = []; clearBuildMsg(); saveBuild(); renderBuild(); }
    });
  }

  function openBuild() {
    if (!B.st) B.st = readBuild();
    if (!$('#manaBuild')) return;
    if (!B.built) {
      if (!$('#mbCard')) buildBuildUI();
      B.built = true;
      B.renderedJob = null;
      bindBuild();
    }
    if (!MB_DATA_LOADED) {
      Promise.all([loadGrowth().catch(() => null), loadHunting().catch(() => null)]).then((res) => {
        const g = res[0]; const h = res[1];
        if (g) { const ps = parseActiveSkills(g); if (ps) MB_SKILLS = ps; }
        if (h) { const pg = parseHunting(h); if (pg) MB_GROUNDS = pg; }
        if (g && h) MB_DATA_LOADED = true;
        B.renderedJob = null;
        if (B.built && B.st) renderBuild();
      });
    }
    renderBuild();
  }

  // ── 이벤트 ──
  function bindOnce() {
    if (listenersBound) return;
    listenersBound = true;
    const wp = $('#simPaneWardrobe');
    if (wp) {
      wp.addEventListener('click', (e) => {
        const dec = e.target.closest('[data-ward-dec]');
        if (dec) { setWardrobe(dec.dataset.wardDec, W.lv[dec.dataset.wardDec] - 1); return; }
        const inc = e.target.closest('[data-ward-inc]');
        if (inc) { setWardrobe(inc.dataset.wardInc, W.lv[inc.dataset.wardInc] + 1); return; }
        if (e.target.closest('#wardReset')) {
          SLOTS.forEach((s) => { W.lv[s.key] = 0; });
          saveWardrobe(); renderWardrobe();
          return;
        }
      });
      wp.addEventListener('input', (e) => {
        const t = e.target;
        if (!t || !t.id) return;
        const isRange = /Range$/.test(t.id);
        let key = null;
        SLOTS.forEach((s) => { if (t.id === s.input || t.id === s.input + 'Range') key = s.key; });
        if (!key) return;
        if (isRange) setWardrobe(key, t.value);
      });
      wp.addEventListener('change', (e) => {
        const t = e.target;
        if (!t || !t.id || /Range$/.test(t.id)) return;
        let key = null;
        SLOTS.forEach((s) => { if (t.id === s.input) key = s.key; });
        if (key) setWardrobe(key, t.value);
      });
    }
    const mp = $('#simPaneMana');
    if (mp) {
      mp.addEventListener('change', onManaChange);
      mp.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mana-open]');
        if (!b) return;
        if (window.EL_SIM_PANE && window.EL_SIM_PANE.showPane) window.EL_SIM_PANE.showPane(b.dataset.manaOpen);
      });
    }
    window.addEventListener('el-wardrobe-updated', () => { if (M.built) renderMana({ syncGuild: false }); });
    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (e.key === K_WARD || e.key === 'el_m_coll_done' || e.key === 'el_m_guild_sim' || e.key === K_MANA) {
        if (W.built && W.data) { W.lv = readWardrobe(); renderWardrobe(); }
        if (M.built && M.st) { if (e.key === K_MANA) M.st = readMana(); renderMana({ syncGuild: true }); }
      }
    });
  }

  // ── 지연 로드 · 진입점 ──
  function loadRates() {
    if (!ratesPromise) {
      ratesPromise = fetch('./data/rates.json').then((r) => { if (!r.ok) throw new Error('rates ' + r.status); return r.json(); })
        .catch((err) => { ratesPromise = null; throw err; });
    }
    return ratesPromise;
  }

  function ensure(name) {
    const pane = name === 'wardrobe' ? $('#simPaneWardrobe') : name === 'mana' ? $('#simPaneMana') : null;
    if (!pane) return;
    if (W.built && M.built) {
      if (name === 'wardrobe') { W.lv = readWardrobe(); renderWardrobe(); }
      else { renderMana({ syncGuild: true }); openBuild(); }
      return;
    }
    loadRates().then((json) => {
      W.data = parseWardrobeRates(json);
      W.lv = readWardrobe();
      if (!W.built) buildWardrobeUI();
      W.built = true;
      M.st = readMana();
      M.guildOverride = false;
      if (!M.built) buildManaUI();
      M.built = true;
      bindOnce();
      if (name === 'wardrobe') renderWardrobe();
      else { renderMana({ syncGuild: true }); openBuild(); }
    }).catch(() => {
      const msg = '<div class="esim-card"><p class="esim-empty">확률표(data/rates.json)를 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p></div>';
      if (pane) pane.innerHTML = msg;
    });
  }

  window.EL_CALC = {
    ensure,
    // 테스트 · 다른 화면에서 읽는용
    getWardrobe: () => ({ lv: Object.assign({}, W.lv), steps: wardTotalSteps(W.lv), manaTenths: wardManaTenths(W.lv) }),
    getMana: () => { if (!M.st) M.st = readMana(); return manaState(); },
    readWardrobe, readCollManaCount, readGuildLevel,
    collManaKeys: COLL_MANA_KEYS,
    slots: SLOTS,
    // el-v24 세팅기
    getBuild: () => { if (!B.st) B.st = readBuild(); return { st: Object.assign({}, B.st), calc: mbCompute(), skills: MB_SKILLS.length, grounds: MB_GROUNDS.length }; },
    readBuild, buildKey: K_BUILD
  };
})();
