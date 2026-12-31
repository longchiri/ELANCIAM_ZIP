/* ELANCIA_M el-v17 — 공명 시뮬레이터 + 등급별 잠금 손익(마르코프 체인 총 기대 비용) · 목표 조건 자동 잠금 + 8자리 · 26단계 정령 효과 계산기 + 검증 기반 추천 가이드
 * 확률 데이터: data/rates.json 의 '[성장 확률] 공명 성장 > ...' 25섹션(속성 4 · 자리 8 × [조율 비용 · 등급 확률 · 문양 확률])을
 * 그대로 파싱해서 사용한다 — 소스에 임의의 확률을 하드코딩하지 않는다(등급 누적 확률 · 조율 비용 · 문양 확률 모두 동적).
 * 26단계 정령 효과표는 rates.json '[공명] 속성별 공명 효과 26단계' 와 같은 상수(SPIRIT)로 수록하고,
 * 모든 합계(공격력 +19 · 방어관통 +9.5 …)는 SPIRIT 배열 원소에서 자동 합산한다.
 * 저장: localStorage 'el_m_res_sim' (자리 8 · 잠금 · 목표 · 프리셋 · 누적 통계) */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('ko-KR');
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const fmtVal = (v) => String(r3(Number(v)));
  const fmtPct = (x) => `${Number(Number(x).toFixed(4))}%`;
  const toast = (msg) => { if (window.EL_APP && window.EL_APP.toast) window.EL_APP.toast(msg); };

  const STORE = 'el_m_res_sim';
  const BUY_PRICE = 5000;   // 상점 공명석 1개 구매비 (갈리드) — 조율비 500 과 합쳐 공명석당 5,500 기준
  const WEEK_LIMIT = 200;   // 주당 공명석 200개 제한
  const AUTO_CAP = 1000;    // 자동 조율 안전 상한
  const MAX_LOCK = 2;       // 잠금은 최대 2칸

  const ATTRS = [
    { key: 'fire', name: '불', ico: '🔥', col: '불의 정령' },
    { key: 'water', name: '물', ico: '💧', col: '물의 정령' },
    { key: 'air', name: '공기', ico: '🌪', col: '공기의 정령' },
    { key: 'earth', name: '땅', ico: '🪨', col: '땅의 정령' }
  ];
  const attrByKey = (k) => ATTRS.find((a) => a.key === k) || null;
  const attrByName = (n) => ATTRS.find((a) => a.name === n) || null;

  const GRADE_RANK = { '일반': 1, '고급': 2, '희귀': 3, '영웅': 4 };
  const gradeCls = (g) => `res-g${GRADE_RANK[g] || 1}`;

  // 8자리 — 레벨 · 역할 · 최대 등급/점수
  const SEATS = [
    { name: '미동', lv: 22, role: '공격 계열', maxGrade: '고급', maxScore: 2 },
    { name: '맥동', lv: 36, role: '방어 계열', maxGrade: '고급', maxScore: 2 },
    { name: '공진', lv: 48, role: '명중 계열', maxGrade: '희귀', maxScore: 3 },
    { name: '합일', lv: 64, role: '회피 계열', maxGrade: '희귀', maxScore: 3 },
    { name: '근원', lv: 80, role: '치명·추가타·공격속도 계열', maxGrade: '영웅', maxScore: 4 },
    { name: '개화', lv: 102, role: '공격 계열', maxGrade: '영웅', maxScore: 4 },
    { name: '승화', lv: 114, role: '방어 계열', maxGrade: '영웅', maxScore: 4 },
    { name: '초월', lv: 138, role: '관통·획득 계열', maxGrade: '영웅', maxScore: 4 }
  ];
  const seatByName = (n) => SEATS.find((s) => s.name === n) || null;

  // 26단계 정령 효과 (1~26점, 누적 적용) — rates.json growth '[공명] 속성별 공명 효과 26단계' 와 동일한 상수
  const SPIRIT = {
    fire: [['공격력', 2], ['방어관통', 1], ['무기공격력', 4], ['스킬 공격력', 2], ['공격력', 2], ['방어관통', 1], ['무기공격력', 4], ['스킬 공격력', 2], ['공격력', 3], ['방어관통', 1.5], ['무기공격력', 6], ['스킬 공격력', 3], ['공격력', 3], ['방어관통', 1.5], ['무기공격력', 6], ['스킬 공격력', 3], ['공격력', 3], ['방어관통', 1.5], ['무기공격력', 6], ['스킬 공격력', 3], ['공격력', 3], ['방어관통', 1.5], ['무기공격력', 6], ['스킬 공격력', 3], ['공격력', 3], ['방어관통', 1.5]],
    water: [['방어력', 1], ['치명저항', 3], ['극대화저항', 3], ['추가타저항', 3], ['방어력', 1], ['치명저항', 3], ['극대화저항', 3], ['추가타저항', 3], ['방어력', 1.5], ['치명저항', 4], ['극대화저항', 4], ['추가타저항', 4], ['방어력', 1.5], ['치명저항', 4], ['극대화저항', 4], ['추가타저항', 4], ['방어력', 1.5], ['치명저항', 4], ['극대화저항', 4], ['추가타저항', 4], ['방어력', 1.5], ['치명저항', 4], ['극대화저항', 4], ['추가타저항', 4], ['방어력', 1.5], ['치명저항', 4]],
    air: [['명중', 0.5], ['회피', 0.5], ['명중', 0.5], ['회피', 0.5], ['명중', 0.5], ['회피', 0.5], ['명중', 0.5], ['회피', 0.5], ['명중', 1], ['회피', 1], ['명중', 1], ['회피', 1], ['명중', 1], ['회피', 1], ['치명타', 2], ['추가타', 2], ['명중', 1], ['회피', 1], ['치명타', 2], ['추가타', 2], ['명중', 1], ['회피', 1], ['치명타', 2], ['추가타', 2], ['명중', 1], ['회피', 1]],
    earth: [['상태이상적중', 4], ['상태이상저항', 4], ['약화효과적중', 4], ['약화효과저항', 4], ['체력회복', 0.2], ['마나회복', 0.1], ['상태이상적중', 8], ['상태이상저항', 8], ['약화효과적중', 8], ['약화효과저항', 8], ['체력회복', 0.4], ['마나회복', 0.2], ['상태이상적중', 8], ['상태이상저항', 8], ['최대체력', 50], ['최대마나', 50], ['체력회복', 0.4], ['받는치유량', 4], ['최대체력', 50], ['최대마나', 50], ['체력회복', 0.4], ['받는치유량', 4], ['최대체력', 50], ['최대마나', 50], ['체력회복', 0.4], ['받는치유량', 4]]
  };
  // 누적 합산 — 1점부터 upTo 점까지의 SPIRIT 원소를 그대로 더한다 (합계 하드코딩 없음)
  function spiritCum(attrKey, upTo) {
    const arr = SPIRIT[attrKey] || [];
    const n = Math.max(0, Math.min(arr.length, upTo | 0));
    const map = new Map();
    for (let i = 0; i < n; i++) {
      const st = arr[i][0], v = arr[i][1];
      map.set(st, r3((map.get(st) || 0) + v));
    }
    return [...map.entries()].map(([stat, val]) => [stat, val]);
  }
  function spiritFullTotals(attrKey) { return spiritCum(attrKey, 26); }
  function spiritTotalsText(attrKey) {
    return spiritFullTotals(attrKey).map(([st, v]) => `${st} +${fmtVal(v)}`).join(' · ');
  }

  // 빌드 추천 프리셋 3종 — 각 속성 26점 만점 기준 합계는 SPIRIT 에서 자동 계산
  const PRESETS = [
    {
      key: 'fire', ico: '🔥', name: '사냥·성장 고정 (불 올인 추천)', attr: 'fire',
      desc: '공격력 · 방어관통 · 무기공격력 · 스킬 공격력 — 사냥과 성장에 가장 직접적인 피해량 상승.',
      order: ['미동', '공진', '근원', '합일', '맥동', '개화', '초월', '승화']
    },
    {
      key: 'air', ico: '🎯', name: '명중 보완 (공기 올인)', attr: 'air',
      desc: '고레벨 빗나감이 심할 때만 추천 — 단, 명중은 불 속성 유지 + 공진 문양으로 먼저 채우는 것이 장기적으로 유리.',
      order: ['공진', '합일', '근원', '미동', '맥동', '개화', '승화', '초월']
    },
    {
      key: 'water', ico: '🛡', name: 'PK 버티기 (물 올인)', attr: 'water',
      desc: '방어력 · 치명저항 · 극대화저항 · 추가타저항 위주 — PvP에서 오래 버티는 데 초점.',
      order: ['맥동', '승화', '합일', '공진', '근원', '개화', '미동', '초월']
    }
  ];

  // 자리별 종결 옵션 TOP — [등급, 문양 이름, 수치, 한 줄 메모] · 확률(%)은 rates.json 에서 그대로 읽는다
  const RECS = {
    '미동': [
      ['고급', '공격력', '+2', '가장 범용적인 공격력'],
      ['고급', 'PvE 공격력', '+2', '사냥 피해량'],
      ['고급', '무기공격력', '+2', ''],
      ['고급', '스킬 공격력', '+2', ''],
      ['고급', '일반 공격력', '+2', '']
    ],
    '맥동': [
      ['고급', 'PvE 방어력', '+2', '사냥 생존'],
      ['고급', 'PvP 방어력', '+2', ''],
      ['고급', '방어력', '+2', ''],
      ['고급', '치명피해저항', '+1', ''],
      ['고급', '약화효과저항', '+1', '']
    ],
    '공진': [
      ['희귀', 'PvE 명중', '+2', '사냥 명중 보완 1순위'],
      ['희귀', 'PvP 명중', '+2', ''],
      ['희귀', '일반 명중', '+2', ''],
      ['희귀', '스킬 명중', '+2', ''],
      ['희귀', '명중', '+2', '']
    ],
    '합일': [
      ['희귀', 'PvE 회피', '+2', '사냥 회피 1순위'],
      ['희귀', 'PvP 회피', '+2', ''],
      ['희귀', '일반 회피', '+2', ''],
      ['희귀', '스킬 회피', '+2', ''],
      ['희귀', '회피', '+2', '']
    ],
    '근원': [
      ['영웅', '공격속도', '+0.06x', '뜨면 즉시 잠금 추천!'],
      ['영웅', '추가타', '+2', ''],
      ['영웅', '치명타', '+2', ''],
      ['영웅', '치명피해', '+2', ''],
      ['영웅', '극대화', '+2', '']
    ],
    '개화': [
      ['영웅', '무기공격력', '+6', ''],
      ['영웅', 'PvE 공격력', '+6', ''],
      ['영웅', '스킬 공격력', '+6', ''],
      ['영웅', '일반 공격력', '+6', ''],
      ['영웅', '공격력', '+6', '']
    ],
    '승화': [
      ['영웅', 'PvE 방어력', '+3', ''],
      ['영웅', 'PvP 방어력', '+3', ''],
      ['영웅', '일반 방어력', '+3', ''],
      ['영웅', '스킬 방어력', '+3', ''],
      ['영웅', '방어력', '+3', '']
    ],
    '초월': [
      ['영웅', 'PvE 방어관통', '+3', 'PvE 관통 1순위'],
      ['영웅', 'PvP 방어관통', '+3', ''],
      ['영웅', '갈리드획득', '+5', '갈리드 수급'],
      ['영웅', '경험치획득', '+5', ''],
      ['영웅', '방어관통', '+3', '']
    ]
  };
  const recKey = (g, n, v) => `${g}|${n}|${v}`;
  const REC_SETS = {};
  Object.keys(RECS).forEach((seat) => { REC_SETS[seat] = new Set(RECS[seat].map((r) => recKey(r[0], r[1], r[2]))); });
  function isRecommended(seatName, slot) {
    if (!slot) return false;
    return !!(REC_SETS[seatName] && REC_SETS[seatName].has(recKey(slot.grade, slot.name, slot.val)));
  }

  // ════════════════════ rates.json 파싱 (지연 로드) ════════════════════
  const R = { attrs: [], seats: {}, loaded: false };
  function parsePct(s) {
    if (s == null) return 0;
    const t = String(s).replace(/[%,\s]/g, '');
    if (!t || t === '-') return 0;
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : 0;
  }
  function parseRates(json) {
    const secs = (json && json.prob && json.prob.sections) || [];
    const res = secs.filter((s) => s && typeof s.t === 'string' && s.t.indexOf('[성장 확률] 공명 성장 > ') === 0);
    if (!res.length) throw new Error('공명 확률표를 찾지 못했어요');
    const PREFIX = '[성장 확률] 공명 성장 > ';
    const find = (suffix) => res.find((s) => s.t === PREFIX + suffix);

    const attrSec = find('속성 확률 (칸당)');
    if (!attrSec) throw new Error('공명 속성 확률표를 찾지 못했어요');
    const attrs = attrSec.r.map((row) => {
      const nm = String(row[0]).trim();
      const def = attrByName(nm);
      return { name: nm, key: def ? def.key : nm, pct: parsePct(row[1]) };
    }).filter((a) => a.pct > 0);
    if (!attrs.length) throw new Error('공명 속성 확률표가 비어 있어요');
    R.attrs = attrs;

    const seats = {};
    SEATS.forEach((seat) => {
      const cSec = find(seat.name + ' > 조율 비용');
      const gSec = find(seat.name + ' > 등급 확률 (칸당)');
      const pSec = find(seat.name + ' > 문양 확률 (칸당)');
      if (!cSec || !gSec || !pSec) throw new Error(seat.name + ' 공명 확률표를 찾지 못했어요');
      const costs = [];
      cSec.r.forEach((row) => {
        const n = parseInt(String(row[0]).replace(/[^0-9]/g, ''), 10);
        if (Number.isFinite(n)) costs[n] = { locked: n, stones: Number(row[1]) || 0, gali: Number(row[2]) || 0 };
      });
      for (let i = 0; i <= MAX_LOCK; i++) if (!costs[i]) throw new Error(seat.name + ' 조율 비용표가 올바르지 않아요');
      const grades = gSec.r.map((row) => ({ grade: String(row[0]).trim(), pct: parsePct(row[1]) })).filter((g) => g.pct > 0);
      const patterns = pSec.r.map((row) => {
        const m = /^\[(.+?)\]\s*(.*)$/.exec(String(row[0]));
        const grade = m ? m[1].trim() : '일반';
        const name = m ? m[2].trim() : String(row[0]).trim();
        return { grade: grade, name: name, val: String(row[1]).trim(), pct: parsePct(row[2]) };
      }).filter((p) => p.pct > 0 && GRADE_RANK[p.grade]);
      if (!grades.length || !patterns.length) throw new Error(seat.name + ' 문양 확률표가 올바르지 않아요');
      seats[seat.name] = { costs: costs.slice(0, MAX_LOCK + 1), grades: grades, patterns: patterns };
    });
    R.seats = seats;
    R.loaded = true;
    return R;
  }

  // 가중치 추출 — Math.random() 이 0 이면 항상 첫 항목
  function pickWeighted(list, wkey) {
    let total = 0;
    for (const it of list) total += it[wkey];
    if (!(total > 0)) return list[0];
    const r = Math.random() * total;
    let acc = 0;
    for (const it of list) { acc += it[wkey]; if (r < acc) return it; }
    return list[list.length - 1];
  }

  function rollSlot(seatName) {
    const sd = R.seats[seatName];
    const attr = pickWeighted(R.attrs, 'pct');
    const g = pickWeighted(sd.grades, 'pct');
    const pool = sd.patterns.filter((p) => p.grade === g.grade);
    const pat = pickWeighted(pool.length ? pool : sd.patterns, 'pct');
    return { attr: attr.name, attrKey: attr.key, grade: pat.grade, name: pat.name, val: pat.val, pct: pat.pct };
  }

  // ════════════════════ 상태 (localStorage el_m_res_sim) ════════════════════
  let S = null;
  const ui = { tableOpen: false, calcOpen: false };
  let built = false;
  let loadingPromise = null;
  let boundBox = null;

  function defaultState() {
    const seats = {}, targets = {};
    SEATS.forEach((s) => {
      seats[s.name] = { confirmed: false, attr: null, score: 0, slots: [null, null, null], locked: [false, false, false] };
      const gOpts = (R.seats && R.seats[s.name]) ? gradeOptions(s.name) : [];
      const calcGrade = gOpts.some((g) => g.grade === '고급') ? '고급' : (gOpts.length ? gOpts[0].grade : '고급');
      // autoLock: 목표 등급이 '일반'이 아닐 때 안전 기본값 ON (사용자가 직접 끄고 켤 수 있음)
      targets[s.name] = { attr: 'fire', grade: '일반', autoLock: false, autoLockTouched: false, calcGrade: calcGrade };
    });
    return { seat: '미동', preset: null, targets: targets, seats: seats, stats: { stones: 0, gali: 0, rolls: 0 } };
  }

  function sanitizeSlot(seatName, x) {
    if (!x || typeof x !== 'object') return null;
    const sd = R.seats[seatName];
    const attr = attrByName(String(x.attr || ''));
    if (!attr) return null;
    const pat = sd.patterns.find((p) => p.grade === x.grade && p.name === x.name && p.val === x.val);
    if (!pat) return null;
    return { attr: attr.name, attrKey: attr.key, grade: pat.grade, name: pat.name, val: pat.val, pct: pat.pct };
  }

  function slotsSameAttr(st) {
    return !!(st && st.slots && st.slots.every((sl) => sl) && st.slots[0].attr === st.slots[1].attr && st.slots[1].attr === st.slots[2].attr);
  }
  function minGradeScore(st) {
    return Math.min(...st.slots.map((sl) => GRADE_RANK[sl.grade] || 1));
  }
  function canConfirm(seatName) {
    const st = S.seats[seatName];
    return !st.confirmed && slotsSameAttr(st);
  }

  function loadState() {
    const base = defaultState();
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return base;
    if (seatByName(raw.seat)) base.seat = raw.seat;
    if (PRESETS.some((p) => p.key === raw.preset)) base.preset = raw.preset;
    SEATS.forEach((s) => {
      const rt = raw.targets && raw.targets[s.name];
      if (rt && typeof rt === 'object') {
        if (attrByKey(rt.attr)) base.targets[s.name].attr = rt.attr;
        if (R.seats[s.name].grades.some((g) => g.grade === rt.grade)) base.targets[s.name].grade = rt.grade;
        if (typeof rt.autoLock === 'boolean') base.targets[s.name].autoLock = rt.autoLock;
        if (typeof rt.autoLockTouched === 'boolean') base.targets[s.name].autoLockTouched = rt.autoLockTouched;
        if (R.seats[s.name].grades.some((g) => g.grade === rt.calcGrade)) base.targets[s.name].calcGrade = rt.calcGrade;
      }
      if (!base.targets[s.name].autoLockTouched) base.targets[s.name].autoLock = base.targets[s.name].grade !== '일반';
      const rs = raw.seats && raw.seats[s.name];
      if (!rs || typeof rs !== 'object') return;
      const st = base.seats[s.name];
      const slotsIn = Array.isArray(rs.slots) ? rs.slots.slice(0, 3) : [];
      st.slots = [0, 1, 2].map((i) => sanitizeSlot(s.name, slotsIn[i]));
      st.locked = [0, 1, 2].map((i) => !!(Array.isArray(rs.locked) && rs.locked[i]) && !!st.slots[i]);
      // 잠금은 최대 2칸 — 저장값이 3칸이면 뒤에서부터 해제
      let over = st.locked.filter(Boolean).length - MAX_LOCK;
      for (let i = 2; i >= 0 && over > 0; i--) { if (st.locked[i]) { st.locked[i] = false; over--; } }
      if (rs.confirmed && slotsSameAttr(st)) {
        st.confirmed = true;
        st.attr = st.slots[0].attr;
        st.score = minGradeScore(st);
        st.locked = [false, false, false];
      }
    });
    const rs = raw.stats;
    if (rs && typeof rs === 'object') {
      base.stats.stones = Math.max(0, parseInt(rs.stones, 10) || 0);
      base.stats.gali = Math.max(0, parseInt(rs.gali, 10) || 0);
      base.stats.rolls = Math.max(0, parseInt(rs.rolls, 10) || 0);
    }
    return base;
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }

  // ════════════════════ 계산: 점수 · 정령 효과 · 문양 합산 · 잠금 손익 ════════════════════
  function confirmedScores() {
    const sc = { fire: 0, water: 0, air: 0, earth: 0 };
    SEATS.forEach((s) => {
      const st = S.seats[s.name];
      if (!st.confirmed || !st.attr) return;
      const a = attrByName(st.attr);
      if (a) sc[a.key] = r3(sc[a.key] + (st.score || 0));
    });
    return sc;
  }
  function confirmedCount() { return SEATS.filter((s) => S.seats[s.name].confirmed).length; }

  function parseStatVal(v) {
    const m = /^([+-]?[0-9]*\.?[0-9]+)\s*(.*)$/.exec(String(v).trim());
    if (!m) return null;
    return { num: parseFloat(m[1]), suffix: m[2] || '' };
  }
  function confirmedPatternStats() {
    const map = new Map();
    SEATS.forEach((s) => {
      const st = S.seats[s.name];
      if (!st.confirmed) return;
      st.slots.forEach((sl) => {
        if (!sl) return;
        const pv = parseStatVal(sl.val);
        if (!pv) return;
        const cur = map.get(sl.name) || { num: 0, suffix: pv.suffix };
        cur.num = r3(cur.num + pv.num);
        map.set(sl.name, cur);
      });
    });
    return [...map.entries()].map(([name, o]) => ({ name: name, text: `+${fmtVal(o.num)}${o.suffix}` }));
  }

  // ── 등급 누적 확률 — rates.json 등급 확률(칸당)에서 'g 이상' 합을 퍼센트로 계산 ──
  function gradeProbAbove(sd, grade) {
    const rk = GRADE_RANK[grade] || 1;
    return sd.grades.reduce((sum, g) => sum + (((GRADE_RANK[g.grade] || 0) >= rk) ? g.pct : 0), 0);
  }
  // 자리에서 실제로 나오는 등급 목록 (낮은 등급 → 높은 등급) + 누적 확률
  function gradeOptions(seatName) {
    const sd = R.seats[seatName];
    const ranks = [...new Set(sd.grades.map((g) => g.grade).filter((g) => GRADE_RANK[g]))]
      .sort((a, b) => GRADE_RANK[a] - GRADE_RANK[b]);
    return ranks.map((g) => ({ grade: g, pct: gradeProbAbove(sd, g) }));
  }
  function comb(n, k) {
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
  }
  // 뜨면 자동 잠금(0→1→2→3칸 순차 잠금) 마르코프 연립 기댓값 — E[3] = 0 에서 k = MAX_LOCK..0 역산
  function markovLock(costs, p) {
    const E = [null, null, null, { rolls: 0, stones: 0, gali: 0 }];
    for (let k = MAX_LOCK; k >= 0; k--) {
      const m = 3 - k;
      const stay = Math.pow(1 - p, m);
      const denom = 1 - stay;
      let rolls = 1, stones = costs[k].stones, gali = costs[k].gali;
      for (let j = 1; j <= m; j++) {
        const pj = comb(m, j) * Math.pow(p, j) * Math.pow(1 - p, m - j);
        rolls += pj * E[k + j].rolls;
        stones += pj * E[k + j].stones;
        gali += pj * E[k + j].gali;
      }
      E[k] = { rolls: rolls / denom, stones: stones / denom, gali: gali / denom };
    }
    return E;
  }
  // 목표 등급(minGrade 이상) 기준 — 잠금 없이 3칸 동시(A) vs 뜨면 자동 잠금 0→3칸(B) 총 기대 비용
  function calcPlan(seatName, grade) {
    const sd = R.seats[seatName];
    const costs = sd.costs;
    const gOpts = gradeOptions(seatName);
    const gOpt = gOpts.find((o) => o.grade === grade) || gOpts.find((o) => o.grade === '고급') || gOpts[0];
    const gName = gOpt ? gOpt.grade : grade;
    const gradePct = gOpt ? gOpt.pct : gradeProbAbove(sd, gName);
    const attrAvg = R.attrs.length ? R.attrs.reduce((s, a) => s + a.pct, 0) / R.attrs.length : 25;
    const p = (gradePct / 100) * (attrAvg / 100); // 칸당 '목표 속성 && 등급 이상' 확률
    const c = costs;
    const pack = (tries, stones, gali) => {
      const s = Math.round(stones), g = Math.round(gali);
      return { tries: Math.round(tries), stones: s, gali: g, total: s * BUY_PRICE + g, weeks: s / WEEK_LIMIT };
    };
    const nlTries = 1 / Math.pow(p, 3);
    const noLock = pack(nlTries, nlTries * c[0].stones, nlTries * c[0].gali);
    const E = markovLock(c, p);
    const lock = pack(E[0].rolls, E[0].stones, E[0].gali);
    const anyProb = R.attrs.reduce((s, a) => s + Math.pow(a.pct / 100, 3), 0);
    const anyTries = 1 / anyProb;
    const any = pack(anyTries, anyTries * c[0].stones, anyTries * c[0].gali);
    const rawNo = nlTries * c[0].stones, rawLock = E[0].stones;
    const lockCheaper = rawLock < rawNo;
    const ratioRaw = lockCheaper ? rawNo / rawLock : rawLock / rawNo;
    return {
      seat: seatName, grade: gName, grades: gOpts, gradePct: gradePct, p: p, pPct: p * 100,
      costs: c, mult1: Number((c[1].stones / c[0].stones).toFixed(2)), mult2: Number((c[2].stones / c[0].stones).toFixed(2)),
      any: any, noLock: noLock, lock: lock, lockCheaper: lockCheaper,
      ratio: Number(ratioRaw.toFixed(1)), ratioRaw: ratioRaw,
      E: E, stage1Stones: Math.round(c[1].stones / (p * p)), stage2Stones: Math.round(c[2].stones / p)
    };
  }
  function calcRows(seatName, grade) {
    const plan = calcPlan(seatName, grade);
    const anyNote = `참고: 속성 무관 · 등급 무관 — 3칸 아무 같은 속성 = 평균 ${fmt(plan.any.tries)}회`;
    const nlNote = `${plan.grade} 이상 · 칸당 ${fmtPct(plan.pPct)} → 1/p³ = ${fmt(plan.noLock.tries)}회`;
    const lkNote = `뜨는 대로 잠금 · 0→3칸 마르코프 총 기댓값 = ${fmt(plan.lock.tries)}회`;
    return [
      { key: 'any', label: '잠금 없이 아무 속성', note: anyNote, tries: plan.any.tries, stones: plan.any.stones, gali: plan.any.gali, total: plan.any.total, weeks: plan.any.weeks, best: false, ref: true },
      { key: 'nolock', label: '잠금 없이 (3칸 동시)', note: nlNote, tries: plan.noLock.tries, stones: plan.noLock.stones, gali: plan.noLock.gali, total: plan.noLock.total, weeks: plan.noLock.weeks, best: !plan.lockCheaper, ref: false },
      { key: 'autolock', label: '뜨면 자동 잠금 (처음부터 완성까지)', note: lkNote, tries: plan.lock.tries, stones: plan.lock.stones, gali: plan.lock.gali, total: plan.lock.total, weeks: plan.lock.weeks, best: plan.lockCheaper, ref: false }
    ];
  }
  function fmtWeeks(stones) {
    const w = stones / WEEK_LIMIT;
    return `${Number(w.toFixed(2))}주`;
  }
  function calcConclusion(plan) {
    const nl = plan.noLock, lk = plan.lock;
    if (plan.lockCheaper) {
      return `1회당 공명석은 ×${plan.mult1}/×${plan.mult2}배 올라도 총 공명석·갈리드는 뜨는 대로 잠그는 게 약 ${plan.ratio}배 덜 듦! (${plan.grade} 이상 · 잠금 없이 공명석 ${fmt(nl.stones)}개·갈리드 ${fmt(nl.gali)} G → 자동 잠금 공명석 ${fmt(lk.stones)}개·갈리드 ${fmt(lk.gali)} G)`;
    }
    return `속성만 볼 땐 잠금 없이 돌리는 게 더 쌈! (${plan.grade} 이상 · 잠금 없이 공명석 ${fmt(nl.stones)}개 vs 자동 잠금 ${fmt(lk.stones)}개 — 자동 잠금이 약 ${plan.ratio}배 비쌈)`;
  }
  function calcBasis(plan) {
    const c = plan.costs;
    return `${plan.seat} 1회 조율 비용 — 잠금 0칸 공명석 ${fmt(c[0].stones)} · 갈리드 ${fmt(c[0].gali)} G / 1칸 ${fmt(c[1].stones)} · ${fmt(c[1].gali)} G (×${plan.mult1}) / 2칸 ${fmt(c[2].stones)} · ${fmt(c[2].gali)} G (×${plan.mult2}). 이미 목표 칸을 잠근 뒤 남은 칸만 기준: 1칸 잠금 = 공명석 ${fmt(c[1].stones)}개 ÷ p² ≈ ${fmt(plan.stage1Stones)}개 (평균 ${fmt(Math.round(1 / (plan.p * plan.p)))}회) · 2칸 잠금 = 공명석 ${fmt(c[2].stones)}개 ÷ p ≈ ${fmt(plan.stage2Stones)}개 (평균 ${fmt(Math.round(1 / plan.p))}회). 칸당 목표 확률 p = ${plan.grade} 이상 ${fmtPct(plan.gradePct)} ÷ ${R.attrs.length}속성 = ${fmtPct(plan.pPct)}. 공명석 조달: 상점 구매 시 개당 ${fmt(BUY_PRICE)} G 가산(구매 포함 총액) — 이미 보유·드롭한 공명석만 쓰면 조율 갈리드만 부담(0칸 기준 ${fmt(c[0].gali)} G/회).`;
  }

  function recItems(seatName) {
    const sd = R.seats[seatName];
    return (RECS[seatName] || []).map((r) => {
      const p = sd.patterns.find((x) => x.grade === r[0] && x.name === r[1] && x.val === r[2]);
      return { grade: r[0], name: r[1], val: r[2], note: r[3] || '', pct: p ? p.pct : null };
    });
  }

  // ════════════════════ 렌더 ════════════════════
  function render() {
    const box = document.getElementById('simPaneRes');
    if (!box || !S || !R.loaded) return;
    const seatName = S.seat;
    const seat = seatByName(seatName);
    const st = S.seats[seatName];
    const sd = R.seats[seatName];
    const scores = confirmedScores();
    const totalScore = r3(scores.fire + scores.water + scores.air + scores.earth);
    const lockedCount = st.locked.filter(Boolean).length;
    const curCost = sd.costs[lockedCount];
    const ready = canConfirm(seatName);
    const statSum = confirmedPatternStats();
    const stats = S.stats;
    const statsTotal = stats.gali + stats.stones * BUY_PRICE;

    // ── 상단: 속성 막대 ──
    const barsHTML = ATTRS.map((a) => {
      const n = scores[a.key] || 0;
      const w = Math.min(100, (n / 26) * 100);
      return `<div class="res-abar" data-res-attr="${a.key}">
        <span class="res-abar-name">${a.ico} ${a.name}</span>
        <span class="res-abar-track"><span class="res-abar-fill" style="width:${w.toFixed(2)}%"></span></span>
        <b class="res-abar-score" id="resScore-${a.key}">${fmtVal(n)} / 26단계</b>
      </div>`;
    }).join('');

    // ── 상단: 지금 받는 정령 효과 ──
    let spiritHTML = '';
    ATTRS.forEach((a) => {
      const n = scores[a.key] || 0;
      if (!n) return;
      const cum = spiritCum(a.key, n);
      spiritHTML += `<div class="res-spirit-group" data-res-spirit-attr="${a.key}">
        <span class="res-spirit-tag">${a.ico} ${a.name} ${fmtVal(n)}점</span>
        ${cum.map(([sn, sv]) => `<span class="res-chip">${esc(sn)} <b>+${fmtVal(sv)}</b></span>`).join('')}
      </div>`;
    });
    if (!spiritHTML) spiritHTML = '<span class="res-empty">아직 확정한 자리가 없어요 — 8자리 중 한 자리를 확정하면 정령 효과가 여기에 바로 합산돼요.</span>';

    const patHTML = statSum.length
      ? statSum.map((p) => `<span class="res-chip res-pat-chip">${esc(p.name)} <b>${esc(p.text)}</b></span>`).join('')
      : '<span class="res-empty">확정한 자리의 문양 능력치가 여기에 합산돼요.</span>';

    // ── 상단: 26단계 전체 효과표 ──
    let tableRows = '';
    for (let i = 0; i < 26; i++) {
      const cells = ATTRS.map((a) => {
        const row = SPIRIT[a.key][i];
        const open = (i + 1) <= (scores[a.key] || 0);
        return `<td class="res-gcell${open ? ' is-open' : ''}" data-res-cell-attr="${a.key}" data-res-step="${i + 1}">${esc(row[0])} +${fmtVal(row[1])}</td>`;
      }).join('');
      tableRows += `<tr><td class="res-step">${i + 1}점+</td>${cells}</tr>`;
    }

    // ── 추천 가이드: 프리셋 3종 ──
    const presetsHTML = PRESETS.map((p) => {
      const a = attrByKey(p.attr);
      const applied = S.preset === p.key;
      const orderChips = p.order.map((n, i) => `<span class="res-order-chip${S.seats[n].confirmed ? ' is-done' : ''}">${i + 1}. ${esc(n)}</span>`).join('');
      return `<article class="res-preset${applied ? ' is-applied' : ''}" data-res-preset-card="${p.key}">
        <div class="res-preset-head"><b>${p.ico} ${esc(p.name)}</b><span class="res-preset-attr">${a.name} 속성</span></div>
        <p class="res-preset-desc">${esc(p.desc)}</p>
        <p class="res-preset-eff"><b>${a.name} 26점 기준</b> ${esc(spiritTotalsText(p.attr))}</p>
        <div class="res-preset-order"><span>확정 순서</span> ${orderChips}</div>
        <button type="button" class="btn res-preset-btn" data-res-act="preset" data-res-preset="${p.key}">${applied ? '적용됨 ✓ 다시 미리 적용' : '미리 적용'}</button>
      </article>`;
    }).join('');
    let appliedHTML = '';
    if (S.preset) {
      const p = PRESETS.find((x) => x.key === S.preset);
      const a = attrByKey(p.attr);
      appliedHTML = `<div class="res-preset-applied" id="resPresetApplied">미리 적용 중 — ${p.ico} ${esc(p.name)} · 8자리 목표 속성 <b>${a.name}</b> · 확정 순서 ${p.order.map(esc).join(' → ')} · 완성 시 ${a.name} 26점: ${esc(spiritTotalsText(p.attr))}</div>`;
    }

    // ── 자리별 추천 옵션 TOP ──
    const recs = recItems(seatName);
    const recHTML = recs.map((r, i) => `<li class="res-rec-item" data-res-rec-item="${esc(seatName)}:${i}">
      <span class="res-rec-main"><span class="res-grade ${gradeCls(r.grade)}">[${esc(r.grade)}]</span> <b class="res-rec-name">${esc(r.name)}</b> <span class="res-rec-val">${esc(r.val)}</span> <span class="res-rec-pct">(${r.pct == null ? '—' : fmtPct(r.pct)})</span></span>
      ${r.note ? `<span class="res-rec-note">— ${esc(r.note)}</span>` : ''}
    </li>`).join('');

    // ── 잠금 손익 계산 (등급별 마르코프 체인) ──
    const calcPlanNow = calcPlan(seatName, S.targets[seatName].calcGrade);
    const calc = calcRows(seatName, calcPlanNow.grade);
    const calcHTML = calc.map((c) => `<div class="res-calc-row${c.best ? ' is-best' : ''}${c.ref ? ' is-ref' : ''}" data-res-calc="${c.key}">
      <span class="res-calc-name"><b>${esc(c.label)}</b><small>${esc(c.note)}</small></span>
      <span class="res-calc-cell"><small>평균 횟수</small><b data-res-calc-field="tries">${fmt(c.tries)}회</b></span>
      <span class="res-calc-cell"><small>공명석</small><b data-res-calc-field="stones">${fmt(c.stones)}개</b></span>
      <span class="res-calc-cell"><small>조율 갈리드</small><b data-res-calc-field="gali">${fmt(c.gali)} G</b></span>
      <span class="res-calc-cell"><small>구매 포함 총액</small><b data-res-calc-field="total">${fmt(c.total)} G</b></span>
      <span class="res-calc-cell"><small>주당 200개 기준</small><b data-res-calc-field="weeks">${fmtWeeks(c.stones)}</b></span>
    </div>`).join('');
    const calcGradeOpts = calcPlanNow.grades.map((g) => `<option value="${esc(g.grade)}"${g.grade === calcPlanNow.grade ? ' selected' : ''}>${esc(g.grade)} 이상 (${fmtPct(g.pct)})</option>`).join('');
    const calcProb = `칸당 목표 확률 ${fmtPct(calcPlanNow.pPct)} — ${calcPlanNow.grade} 이상 ${fmtPct(calcPlanNow.gradePct)} ÷ ${R.attrs.length}속성`;
    const calcConcl = calcConclusion(calcPlanNow);
    const calcNote = calcBasis(calcPlanNow);
    const lockMult = (n) => { const base = sd.costs[0].stones || 1; return Number((sd.costs[n].stones / base).toFixed(2)); };

    // ── 자리 탭 8개 ──
    const seatTabsHTML = SEATS.map((s) => {
      const x = S.seats[s.name];
      const active = s.name === seatName;
      const rdy = canConfirm(s.name);
      let badge = '미확정', badgeCls = '';
      if (x.confirmed) { badge = `${x.attr} ${x.score}점`; badgeCls = 'is-confirmed'; }
      else if (rdy) { badge = '확정 가능'; badgeCls = 'is-ready'; }
      else if (x.slots.some((sl) => sl)) { badge = '조율 중'; }
      return `<button type="button" role="tab" aria-selected="${active}" class="res-seat${active ? ' is-active' : ''}${badgeCls ? ' ' + badgeCls : ''}" data-res-seat="${esc(s.name)}">
        <b>${esc(s.name)}</b><small>Lv.${s.lv}</small><span class="res-seat-badge" data-res-seat-badge="${esc(s.name)}">${esc(badge)}</span>
      </button>`;
    }).join('');

    // ── 문양 3칸 카드 ──
    const slotsHTML = [0, 1, 2].map((i) => {
      const sl = st.slots[i];
      const locked = !!st.locked[i];
      const rec = isRecommended(seatName, sl);
      const a = sl ? attrByKey(sl.attrKey) : null;
      const lockDisabled = !sl || st.confirmed;
      return `<div class="res-slot${sl ? '' : ' is-empty'}${locked ? ' is-locked' : ''}${rec ? ' is-rec' : ''}" data-res-slot="${i}">
        ${rec ? '<span class="res-rec-badge" data-res-rec-badge>★ 추천</span>' : ''}
        <div class="res-slot-head">
          <span class="res-slot-no">${i + 1}번 칸</span>
          <button type="button" class="res-lockbtn${locked ? ' is-on' : ''}" data-res-lock="${i}" aria-pressed="${locked ? 'true' : 'false'}"${lockDisabled ? ' disabled' : ''}>${locked ? '🔒 잠김' : '🔓 잠금'}</button>
        </div>
        <div class="res-slot-attr">${sl ? `<span class="res-attr-tag attr-${sl.attrKey}">${a.ico} ${esc(sl.attr)}</span>` : '<span class="res-empty-slot">아직 조율 전</span>'}</div>
        <div class="res-slot-pat">${sl ? `<span class="res-grade ${gradeCls(sl.grade)}">${esc(sl.grade)}</span> <b class="res-pat-name">${esc(sl.name)}</b> <span class="res-pat-val">${esc(sl.val)}</span> <small class="res-pat-pct">${fmtPct(sl.pct)}</small>` : ''}</div>
      </div>`;
    }).join('');

    // ── 자동 조율 목표 select ──
    const tgt = S.targets[seatName];
    const attrOpts = ATTRS.map((a) => `<option value="${a.key}"${tgt.attr === a.key ? ' selected' : ''}>${a.ico} ${a.name}</option>`).join('');
    const gradeOpts = sd.grades.slice().sort((x, y) => GRADE_RANK[x.grade] - GRADE_RANK[y.grade]).map((g) => `<option value="${esc(g.grade)}"${tgt.grade === g.grade ? ' selected' : ''}>${esc(g.grade)} 이상</option>`).join('');

    const stateText = st.confirmed
      ? `확정됨 — ${st.attr} ${st.score}점 (정령 ${st.attr} ${st.score}단계 반영)`
      : ready ? '3칸 같은 속성! [확정]을 눌러 자리를 고정하세요' : '미확정 — 3칸이 같은 속성이면 확정할 수 있어요';

    box.innerHTML = `<div class="res" id="resSim">
      <section class="res-card res-top" id="resTop">
        <div class="res-tophead">
          <h3 class="res-h">공명 — 내 정령 점수 · 26단계 누적 효과</h3>
          <span class="res-note">확정한 자리의 속성 점수 합산 · 총 <b id="resTotalScore">${fmtVal(totalScore)}</b> / 26점 · 확정 <b id="resConfirmedCount">${confirmedCount()}</b> / 8자리</span>
        </div>
        <div class="res-attrbars" id="resAttrBars">${barsHTML}</div>
        <div class="res-summary">
          <div class="res-sum-box" id="resSpiritBox">
            <h4>지금 받는 정령 효과</h4>
            <div class="res-chips" id="resSpiritEffects">${spiritHTML}</div>
          </div>
          <div class="res-sum-box" id="resPatternBox">
            <h4>확정 자리 문양 능력치 합산</h4>
            <div class="res-chips" id="resPatternStats">${patHTML}</div>
          </div>
        </div>
        <details class="res-details" id="resTableDetails"${ui.tableOpen ? ' open' : ''}>
          <summary>26단계 전체 효과표 <small>현재 열린 단계 초록 강조 · 1~26점 누적</small></summary>
          <div class="res-table-wrap">
            <table class="res-table" id="resStepTable">
              <thead><tr><th>점수</th><th>🔥 불의 정령</th><th>💧 물의 정령</th><th>🌪 공기의 정령</th><th>🪨 땅의 정령</th></tr></thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </details>
      </section>

      <section class="res-card res-guide" id="resGuide">
        <div class="res-tophead">
          <h3 class="res-h">추천 가이드 — 빌드 프리셋 · 자리별 종결 옵션 · 잠금 손익 계산</h3>
          <span class="res-note">확률은 rates.json 공식 확률표 그대로</span>
        </div>
        <div class="res-presets" id="resPresets">${presetsHTML}</div>
        ${appliedHTML}
        <div class="res-guide-grid">
          <div class="res-subcard" id="resRecBox">
            <h4>자리별 종결 옵션 TOP — <span id="resRecSeat">${esc(seatName)}</span></h4>
            <ol class="res-rec-list" id="resRecList">${recHTML}</ol>
          </div>
          <div class="res-subcard" id="resCalcBox">
            <h4>잠금 손익 계산 — <span id="resCalcSeat">${esc(seatName)}</span></h4>
            <div class="res-calc-tools">
              <label class="res-calc-gradelabel" for="resCalcGrade">목표 등급 <select id="resCalcGrade">${calcGradeOpts}</select></label>
              <span class="res-calc-prob" id="resCalcProb">${esc(calcProb)}</span>
            </div>
            <div class="res-calc-head"><span>방식</span><span>평균 횟수</span><span>공명석</span><span>조율 갈리드</span><span>구매 포함 총액</span><span>주당 200개 기준</span></div>
            <div class="res-calc-rows" id="resCalcRows">${calcHTML}</div>
            <p class="res-calc-concl${calcPlanNow.lockCheaper ? ' is-lock' : ' is-nolock'}" id="resCalcConclusion" data-res-concl="${calcPlanNow.lockCheaper ? 'lock' : 'nolock'}">${esc(calcConcl)}</p>
            <details class="res-calc-details" id="resCalcDetails"${ui.calcOpen ? ' open' : ''}>
              <summary>계산 기준 · 이미 잠근 뒤 남은 칸 · 공명석 조달</summary>
              <p class="res-costline" id="resCalcNote">${esc(calcNote)}</p>
            </details>
          </div>
        </div>
      </section>

      <section class="res-card res-simbox" id="resSimBox">
        <div class="res-tophead">
          <h3 class="res-h">8자리 조율 시뮬레이터</h3>
          <span class="res-note">확정은 3칸이 같은 속성일 때만 · 초기화는 무료</span>
        </div>
        <div class="res-seat-tabs" id="resSeatTabs" role="tablist" aria-label="공명 자리 8개">${seatTabsHTML}</div>
        <div class="res-board" id="resBoard" data-res-seat-active="${esc(seatName)}">
          <div class="res-board-head">
            <b class="res-seat-title">${esc(seatName)} <small>Lv.${seat.lv} · ${esc(seat.role)} · 최대 ${seat.maxGrade} ${seat.maxScore}점</small></b>
            <span class="res-board-state" id="resBoardState">${esc(stateText)}</span>
          </div>
          <div class="res-slots" id="resSlots">${slotsHTML}</div>
          <div class="res-actions">
            <button type="button" class="btn primary" id="resRollBtn" data-res-act="roll"${st.confirmed ? ' disabled' : ''}>1회 조율 <small>공명석 ${fmt(curCost.stones)} · 갈리드 ${fmt(curCost.gali)}</small></button>
            <button type="button" class="btn" id="resConfirmBtn" data-res-act="confirm"${ready ? '' : ' disabled'}>확정</button>
            <button type="button" class="btn ghost" id="resResetSeat" data-res-act="reset-seat">초기화 (무료)</button>
          </div>
          <div class="res-auto">
            <label>목표 속성 <select id="resAutoAttr">${attrOpts}</select></label>
            <label>최소 등급 <select id="resAutoGrade">${gradeOpts}</select></label>
            <label class="res-autolock${tgt.autoLock ? ' is-on' : ''}"><input type="checkbox" id="resAutoLock"${tgt.autoLock ? ' checked' : ''}><span>목표 조건 뜬 칸 자동 잠금</span></label>
            <button type="button" class="btn" id="resAutoBtn" data-res-act="auto"${st.confirmed ? ' disabled' : ''}>자동 조율 <small>최대 ${fmt(AUTO_CAP)}회</small></button>
          </div>
          <p class="res-costline" id="resCostLine">현재 잠금 <b>${lockedCount}칸</b> → 1회 조율 비용 <b>공명석 ${fmt(curCost.stones)}개 · 갈리드 ${fmt(curCost.gali)} G</b> (잠금 ${lockedCount}칸 = ×${lockedCount === 0 ? 1 : lockMult(lockedCount)})</p>
        </div>
        <div class="res-stats" id="resStats">
          <div class="res-stat"><span>누적 공명석</span><b id="resStones">${fmt(stats.stones)}개</b></div>
          <div class="res-stat"><span>조율 갈리드</span><b id="resGali">${fmt(stats.gali)} G</b></div>
          <div class="res-stat res-stat-total"><span>상점 구매 포함 총액</span><b id="resTotal">${fmt(statsTotal)} G</b><small>공명석 1개 = ${fmt(BUY_PRICE)} G 구매비 포함</small></div>
          <div class="res-stat"><span>조율 횟수</span><b id="resRolls">${fmt(stats.rolls)}회</b></div>
          <button type="button" class="btn ghost res-resetstats" id="resResetStats" data-res-act="reset-stats">통계 초기화</button>
        </div>
      </section>
    </div>`;
  }

  // ════════════════════ 동작 ════════════════════
  function doRoll() {
    const seatName = S.seat, st = S.seats[seatName];
    if (st.confirmed) return;
    const lockedCount = st.locked.filter(Boolean).length;
    const cost = R.seats[seatName].costs[lockedCount];
    for (let i = 0; i < 3; i++) {
      if (st.locked[i] && st.slots[i]) continue;
      st.slots[i] = rollSlot(seatName);
    }
    S.stats.stones += cost.stones;
    S.stats.gali += cost.gali;
    S.stats.rolls += 1;
    save(); render();
  }

  function targetOk(slot, tgt) {
    if (!slot) return false;
    const a = attrByKey(tgt.attr);
    return !!a && slot.attr === a.name && (GRADE_RANK[slot.grade] || 0) >= (GRADE_RANK[tgt.grade] || 1);
  }

  function doAuto() {
    const seatName = S.seat, st = S.seats[seatName];
    if (st.confirmed || !R.loaded) return;
    const tgt = S.targets[seatName];
    for (let i = 0; i < 3; i++) {
      if (st.locked[i] && st.slots[i] && !targetOk(st.slots[i], tgt)) {
        toast('잠긴 칸이 목표 속성·등급과 달라 자동 조율로 맞출 수 없어요 — 잠금을 풀거나 목표를 바꿔주세요');
        return;
      }
    }
    const autoLock = !!tgt.autoLock;
    const costs = R.seats[seatName].costs;
    let tries = 0, success = false, stones = 0, gali = 0, autoLocked = 0;
    for (let n = 0; n < AUTO_CAP; n++) {
      const lockedCount = st.locked.filter(Boolean).length;
      const cost = costs[lockedCount];
      stones += cost.stones;
      gali += cost.gali;
      for (let i = 0; i < 3; i++) {
        if (st.locked[i] && st.slots[i]) continue;
        st.slots[i] = rollSlot(seatName);
      }
      tries++;
      if (autoLock) {
        let locksNow = st.locked.filter(Boolean).length;
        for (let i = 0; i < 3 && locksNow < MAX_LOCK; i++) {
          if (st.locked[i] || !st.slots[i]) continue;
          if (targetOk(st.slots[i], tgt)) { st.locked[i] = true; locksNow++; autoLocked++; }
        }
      }
      if (st.slots.every((sl) => targetOk(sl, tgt))) { success = true; break; }
    }
    S.stats.stones += stones;
    S.stats.gali += gali;
    S.stats.rolls += tries;
    save(); render();
    const a = attrByKey(tgt.attr);
    if (success) {
      const tail = autoLock
        ? `${a.name} · ${tgt.grade} 이상 · 자동 잠금 ON · ${autoLocked}칸 자동 잠금`
        : `${a.name} · ${tgt.grade} 이상`;
      toast(`자동 조율 완료 — ${fmt(tries)}회 · 공명석 ${fmt(stones)}개 · 조율 갈리드 ${fmt(gali)} G (${tail})`);
    } else {
      toast(`${fmt(AUTO_CAP)}회 안에 목표(${a.name} · ${tgt.grade} 이상)에 도달하지 못했어요${autoLock ? ' — 자동 잠금 ON' : ''}`);
    }
  }

  function doConfirm() {
    const seatName = S.seat, st = S.seats[seatName];
    if (!canConfirm(seatName)) { toast('3칸이 같은 속성일 때만 확정할 수 있어요'); return; }
    st.confirmed = true;
    st.attr = st.slots[0].attr;
    st.score = minGradeScore(st);
    st.locked = [false, false, false];
    save(); render();
    toast(`✅ ${seatName} 확정 — ${st.attr} 속성 · ${st.score}점`);
  }

  function doResetSeat() {
    const seatName = S.seat;
    S.seats[seatName] = { confirmed: false, attr: null, score: 0, slots: [null, null, null], locked: [false, false, false] };
    save(); render();
    toast(`${seatName} 초기화 (무료) — 능력치·점수에서 제외했어요`);
  }

  function doResetStats() {
    S.stats = { stones: 0, gali: 0, rolls: 0 };
    save(); render();
    toast('조율 통계를 초기화했어요');
  }

  function applyPreset(key) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    S.preset = key;
    SEATS.forEach((s) => { S.targets[s.name].attr = p.attr; });
    save(); render();
    const a = attrByKey(p.attr);
    toast(`미리 적용 — 8자리 목표 속성을 ${a.name} 속성으로 설정했어요 (자동 조율 목표)`);
  }

  function toggleLock(i) {
    const st = S.seats[S.seat];
    if (st.confirmed) return;
    if (!st.slots[i]) return;
    if (st.locked[i]) { st.locked[i] = false; save(); render(); return; }
    if (st.locked.filter(Boolean).length >= MAX_LOCK) {
      toast(`잠금은 최대 ${MAX_LOCK}칸까지예요`);
      return;
    }
    st.locked[i] = true;
    save(); render();
  }

  function onClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const seatBtn = t.closest('[data-res-seat]');
    if (seatBtn) { S.seat = seatBtn.dataset.resSeat; save(); render(); return; }
    const lockBtn = t.closest('[data-res-lock]');
    if (lockBtn) { toggleLock(+lockBtn.dataset.resLock); return; }
    const actBtn = t.closest('[data-res-act]');
    if (actBtn) {
      const act = actBtn.dataset.resAct;
      if (act === 'roll') doRoll();
      else if (act === 'auto') doAuto();
      else if (act === 'confirm') doConfirm();
      else if (act === 'reset-seat') doResetSeat();
      else if (act === 'reset-stats') doResetStats();
      else if (act === 'preset') applyPreset(actBtn.dataset.resPreset);
    }
  }

  function onChange(e) {
    const t = e.target;
    if (!t || !t.id) return;
    const tgt = S.targets[S.seat];
    if (t.id === 'resAutoAttr') { tgt.attr = attrByKey(t.value) ? t.value : tgt.attr; save(); render(); }
    else if (t.id === 'resAutoGrade') {
      if (R.seats[S.seat].grades.some((g) => g.grade === t.value)) {
        tgt.grade = t.value;
        // 안전 기본값: 최소 등급을 일반에서 고급/희귀/영웅으로 올리면 자동 잠금 ON (사용자가 직접 끄고 켜면 그 선택 유지)
        if (!tgt.autoLockTouched) tgt.autoLock = (t.value !== '일반');
        save(); render();
      }
    } else if (t.id === 'resAutoLock') {
      tgt.autoLock = !!t.checked;
      tgt.autoLockTouched = true;
      save(); render();
    } else if (t.id === 'resCalcGrade') {
      if (R.seats[S.seat].grades.some((g) => g.grade === t.value)) { tgt.calcGrade = t.value; save(); render(); }
    }
  }

  function onToggle(e) {
    if (!e.target) return;
    if (e.target.id === 'resTableDetails') ui.tableOpen = !!e.target.open;
    else if (e.target.id === 'resCalcDetails') ui.calcOpen = !!e.target.open;
  }

  function bind(box) {
    if (boundBox === box) return;
    boundBox = box;
    box.addEventListener('click', onClick);
    box.addEventListener('change', onChange);
    box.addEventListener('toggle', onToggle, true);
  }

  // ════════════════════ 진입점 ════════════════════
  function ensure() {
    const box = document.getElementById('simPaneRes');
    if (!box) return Promise.resolve(false);
    if (built) return Promise.resolve(true);
    if (loadingPromise) return loadingPromise;
    box.innerHTML = '<div class="res res-loading">공명 확률표를 불러오는 중…</div>';
    loadingPromise = fetch('./data/rates.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((json) => {
        parseRates(json);
        S = loadState();
        bind(box);
        built = true;
        render();
        return true;
      })
      .catch(() => {
        loadingPromise = null;
        box.innerHTML = '<div class="res res-error">공명 확률표를 불러오지 못했어요 — 잠시 뒤 다시 열어 주세요.</div>';
        return false;
      });
    return loadingPromise;
  }

  window.EL_RES = {
    ensure: ensure,
    isRecommended: isRecommended,
    spiritCum: spiritCum,
    spiritFullTotals: spiritFullTotals,
    spiritTotalsText: spiritTotalsText,
    parseRates: parseRates,
    recItems: recItems,
    calcRows: calcRows,
    calcPlan: calcPlan,
    markovLock: markovLock,
    gradeOptions: gradeOptions,
    gradeProbAbove: gradeProbAbove,
    calcConclusion: calcConclusion,
    state: () => S,
    rates: () => R,
    seats: SEATS,
    attrs: ATTRS,
    presets: PRESETS,
    spirit: SPIRIT,
    constants: { BUY_PRICE: BUY_PRICE, WEEK_LIMIT: WEEK_LIMIT, AUTO_CAP: AUTO_CAP, MAX_LOCK: MAX_LOCK }
  };
})();
