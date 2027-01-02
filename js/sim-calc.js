/* ELANCIA_M el-v19 → el-v28 — 시뮬레이터 탭의 계산기
 *  · el-v28: 자동 추천 가정 명시(리메듐을 쿨타임마다 사용한다고 가정 — 여유 사냥터·AI 모드에선 실제 마나 여유가 더 클 수 있어요) ·
 *      ❌ OFF 이유 문구 완화(24시간 무중단·리메듐 상시 발동 가정 시 초과) · 순수지 라벨 기준 구분(✅ 유지 = 이 스킬 반영 후 남는 예산 +X/초 · ⚠️/❌ = 남은 예산 대비 −X/초) ·
 *      ⚠️ 고민 1개일 때 「하나만 선택 권장」 숨김(2개 이상만) · 사용자 화면 내부 localStorage 키 제거 · 계산기 바로가기 버튼 2개 역할별 라벨 구분.
 *  · el-v27 (#mbRecSummary · #mbPlanApply): 7직업 스킬 자동 추천 — 마나회복(초당) · 최대마나 · 단계(I/II/III) · 리메듐 · 더블어택 기준 24시간 예산으로
 *      ✅ 유지 / ⚠️ 고민 / ❌ OFF 분류 배지 + 스킬별 초당 MP · 순수지 · 추천 이유 한 줄 · 원클릭 「추천 조합 적용」 · 24시간 예산 그리디를 mbPlan24 와 공유.
 *      마나 · 전투력 화면에서 도구 → 계산기 「실측 사냥터 A vs B & 24시간 물약값」으로 가는 계산기 바로가기 버튼.
 *  · el-v26 (#mbHpCard): 최대 HP · 힐링 포션 AI 물약 % 실전 보정 — 체력회복(초당)(#mbHpRegen · el_m_mana_build.hpRegen) ·
 *      리메듐 회복(15 + 최대 MP × 15% ÷ 8/7/6초, II/III는 I과 같은 값으로 보수 적용) → 보조 회복 보정(최대 +15%p) ·
 *      0~100% HP 게이지 바(평소·빡센 마커) · 1~7ml 한눈에 비교 표(행 클릭 즉시 ml 변경 · 8~15% 구간 추천 ml 배지) ·
 *      화면에 렌더링되는 문구에서 내부 파일명 제거(주석·fetch 경로만 유지).
 *  · el-v25 (#simPaneMana · #manaBuild · el_m_mana_build): 「내 마나회복 세팅기 — 인게임 값 직접 입력」
 *      기본 화면: 내 직업(7직업) · 최대마나 · 마나회복(초당) · 전투력 · 최대 HP · 힐링 포션 ml(1~7ml) ·
 *      리메듐(미사용/I/II/III) · 더블어택 + data/growth.json 액티브 스킬 MP ÷ 쿨타임.
 *      스킬마다 I / II / III 단계(1단계 확정 · II/III 쿨 -1/-2초 추정 · 최소 1초) · 「1분 동안 스킬이 나가는 모습」 0~60초 타임라인 ·
 *      「마나가 얼마나 버티나」 순 소모 속도로 버티는 시간 · 1시간/24시간 필요 마나회복 비교 · 24시간 원클릭 추천 [이 구성으로 보기] ·
 *      최대 HP + 힐링 포션 ml → 포션 1병 회복률 · AI 물약 사용 % 추천 · 전투 설정 팁.
 *      「솔플 쾌적 사냥터 자동 추천」: data/hunting.json 24시간 필드(권장 전투력 70~93% TOP 3 · 93~108% TOP 2).
 *      기존 수급처 계산기(#mcalc)는 <details> 접이식(기본 닫힘) — 「이 값을 위 입력칸에 적용」.
 *  · 의상실 마일스톤 계산기 (#simPaneWardrobe · el_m_wardrobe_sim)
 *      data/rates.json growth 의상실 마일스톤 표 2개(120단계 부위별 30단계 · 완성 합계 25종)를 그대로 사용.
 *      부위(상의·하의·투구·신발)별 보유 의상 0~30종 → 현재 받는 능력치 합계 · 다음 마일스톤 · 남은 개수 ·
 *      마나회복 +0.1 도달선(신발 8 · 하의 12 · 상의 16 · 투구 20) 강조.
 *  · 마나회복 수급 체크 · 합계 계산기 (#mcalc · el_m_mana_sim) — 7대 수급처
 *      장신구 마법부여(목걸이·반지 3슬롯) · 방어구(갑옷) 마법부여(투구·상의·하의·신발 3번 슬롯 — 영웅 최대 +0.3 / 전설 최대 +0.5) ·
 *      의상실(el_m_wardrobe_sim 자동) · 수집품도감 마나회복 36건(el_m_coll_done 자동 · 최대 +3.6) · 공명 땅(6점 +0.1 / 12점 +0.2) ·
 *      길드 연구 마나 순환(el_m_guild_sim 자동 — 직접 고른 값은 el_m_mana_sim.guildOverride 로 영구 보존 · Lv.0 자동 덮어쓰기 금지) ·
 *      악사 패시브 영감(+0.3). 합계 · 가장 쉬운 다음 +0.1 힌트 · 주간 부여석 한도(장신구 13개 = 보석 상점 25,000G×3 + 길드 상인 2,500코인×10 ·
 *      방어구 13개 = 보석 상점 5,000G×3 + 길드 상인 — 장신구·방어구 각각 별도).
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
  // el-v25: 방어구(갑옷) 마법부여 3번 슬롯 — 일랜시아 모바일 방어구 4부위(투구 · 상의(갑옷) · 하의 · 신발)
  const ARMOR_SLOTS = [
    { key: 'armorHelmet', label: '투구', input: 'manaArmorHelmet' },
    { key: 'armorTop', label: '상의(갑옷)', input: 'manaArmorTop' },
    { key: 'armorBottom', label: '하의', input: 'manaArmorBottom' },
    { key: 'armorShoes', label: '신발', input: 'manaArmorShoes' }
  ];

  // ── el-v24/v25: 내 직업 · 마나회복 세팅기 · 1분 타임라인 · 버티는 시간 · AI 물약 % · 솔플 쾌적 사냥터 자동 추천 ──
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
  // el-v25: 스킬 I/II/III 단계 — 1단계(growth.json 재사용·MP)는 확정, II/III 쿨 감소는 추정(-1초/-2초) · 최소 쿨 1초
  const MB_STAGE_CUT = { 1: 0, 2: 1, 3: 2 };
  const MB_MIN_CD = 1;
  // 공개 확인된 단계별 쿨타임(리메듐 II 7초 · III 6초) — 여기 없는 스킬의 II/III 는 추정치
  const MB_KNOWN_STAGE_CD = { '리메듐': { 1: 8, 2: 7, 3: 6 } };
  const MB_STAGE_NOTE = '※ 1단계 확정 · II/III 쿨 감소는 추정(-1/-2초) · 인게임 확인 권장 (최소 쿨 1초)';
  // data/items.json 「힐링 포션 (Nml)」 HP 회복 +heal · 쿨타임 1초 — 1~7ml 모두 확인값 (미확인 ml 없음)
  const MB_POTIONS = [
    { ml: 1, heal: 15 }, { ml: 2, heal: 40 }, { ml: 3, heal: 80 }, { ml: 4, heal: 150 },
    { ml: 5, heal: 215 }, { ml: 6, heal: 290 }, { ml: 7, heal: 375 }
  ];
  const MB_POTION_CD = 1;
  // el-v26: 리메듐 1회 즉시 회복량 — growth.json 원문 「체력 즉시 회복 (15 + 최대 MP의 15%)」
  //  II/III 회복량은 공개 수치가 없어 I 과 같은 값으로 보수 적용(쿨타임만 7초 · 6초로 짧아짐)
  const MB_REMEDU_HEAL_BASE = 15;
  const MB_REMEDU_HEAL_MP_PCT = 0.15;
  // el-v26: 보조 회복(체력회복/초 + 리메듐/초)이 클수록 물약 컷을 안전하게 낮춰 주는 보정 — 최대 15%p
  const MB_AUX_OFFSET_MAX = 15;
  const MB_POT_REC_BAND = [8, 15]; // 1병 회복률 추천 구간 8~15%
  const MB_GRADE_RANK = { '일반': 1, '희귀': 2, '영웅': 3, '전설': 4 };
  const MB_GRADE_ORDER = ['일반', '희귀', '영웅', '전설'];
  const MB_MSG_COMBAT = '설정 → 전투 → 회복·버프 스킬 마나 무시 = 사용 · 스킬 사용 마나(이상) = 10~40%';
  // el-v27: 7직업 스킬 자동 추천 — ✅ 유지 / ⚠️ 고민 / ❌ OFF
  const MB_REC_LABEL = { keep: '✅ 유지', think: '⚠️ 고민', off: '❌ OFF', none: '마나회복 입력 전' };
  const MB_REC_THINK_MIN = 0.10;   // ⚠️ 고민 경계 — 24시간 예산 부족분이 이 값 이하이면 경계 스킬
  const MB_REC_THINK_RATIO = 0.12; // 마나회복의 12% 까지 ⚠️ 고민으로 분류
  // el-v28: 자동 추천 계산 가정 — 24시간 예산은 리메듐을 쿨타임마다 계속 쓴다는 전제
  const MB_REC_ASSUME = '리메듐을 쿨타임마다 사용한다고 가정(여유 사냥터·AI 모드에선 덜 돌아 실제 마나 여유가 더 클 수 있어요)';
  const B = { built: false, st: null, renderedJob: null, rec24: null };
  const MB_FALLBACK_GRADE = '고급';
  let MB_SKILLS = [];
  let MB_GROUNDS = [];
  let MB_DATA_LOADED = false;
  let growthPromise = null;
  let huntPromise = null;

  // 수집품도감에서 마나회복 +0.1을 주는 36건 (data/collection.json 의 '분류|이름' 키 · 최대 +3.6)
  const COLL_MANA_KEYS = ['장비|명장의 투혼 II', '장비|강철의 한계점 I', '장비|강철의 한계점 II', '장비|강철의 한계점 V', '장비|강철의 한계점 VII', '장비|심연에서 건져낸 유산 VIII', '장비|심연에서 건져낸 유산 IX', '장비|심연에서 건져낸 유산 X', '장비|밤을 지배하는 자 V', '장비|밤을 지배하는 자 VI', '장비|영웅의 낡은 군상 XV', '아이템|로랜시아의 문제 해결사 V', '아이템|에필로리아 명예 시민 XIX', '아이템|남문 햇보리 IV', '아이템|돌틈 바위솔 II', '낚시|황금잉어 수집 III', '낚시|돌돔 수집 II', '낚시|철갑상어 수집 III', '낚시|잔잔한 호숫가 탐방 I', '낚시|잔잔한 호숫가 탐방 II', '낚시|숨겨진 바다 탐방 I', '낚시|숨겨진 바다 탐방 II', '수집품|코인 수집: 울보요정', '수집품|코인 수집: 유익인', '수집품|코인 수집: 오크 주술사', '수집품|코인 수집: 오크 경비병', '수집품|세계의 진실 I', '펫 수집|해를 삼킨 날개', '탈것 수집|다라이 한 쌍', '탈것 수집|파란 눈길', '탈것 수집|한겨울의 추격', '몬스터 코인|코인 수집: 울보요정', '몬스터 코인|코인 수집: 유익인', '몬스터 코인|코인 수집: 오크 주술사', '몬스터 코인|코인 수집: 오크 경비병', '몬스터 코인|세계의 진실 I'];

  const W = { built: false, lv: { top: 0, bottom: 0, helmet: 0, shoes: 0 }, data: null };
  const M = { built: false, st: null };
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
    return {
      neck: 0, ring1: 0, ring2: 0,
      armorHelmet: 0, armorTop: 0, armorBottom: 0, armorShoes: 0,
      res6: false, res12: false, guild: 0, guildOverride: false, bard: false
    };
  }
  function readMana() {
    const raw = store.json(K_MANA, null);
    const out = defaultMana();
    if (raw && typeof raw === 'object') {
      ['neck', 'ring1', 'ring2'].forEach((k) => {
        const n = Math.round(Number(raw[k]) * 10);
        out[k] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) / 10 : 0;
      });
      ['armorHelmet', 'armorTop', 'armorBottom', 'armorShoes'].forEach((k) => {
        const n = Math.round(Number(raw[k]) * 10);
        out[k] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) / 10 : 0;
      });
      out.res6 = !!raw.res6; out.res12 = !!raw.res12;
      out.guild = clampInt(raw.guild, 0, 3, 0);
      // el-v25: 사용자가 직접 고른 마나 순환 레벨은 guildOverride 로 영구 저장 — 길드 시뮬 Lv.0 자동 저장에 덮이지 않음
      out.guildOverride = raw.guildOverride === true;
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
          <span class="esim-note" id="wardSaveNote">이 기기에 자동 저장</span>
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

  // ── 마나회복 계산 (el-v25: 7대 수급처 — 방어구(갑옷) 마법부여 추가 · 길드 연구 수동 선택 guildOverride 영구 보존) ──
  function manaState() {
    const st = M.st;
    const lv = readWardrobe();
    const wardN = readWardrobeMana(lv);
    const collN = readCollManaCount();
    const guildFromSim = readGuildLevel();
    // 길드 연구 마나 순환: 직접 고른 값(guildOverride)이 있으면 절대 건드리지 않고,
    // 없을 때만 시뮬레이터 값이 1 이상일 때 반영한다 — 시뮬을 열기만 해서 생긴 Lv.0 자동 저장은 무시.
    const guild = st.guildOverride ? st.guild : ((guildFromSim != null && guildFromSim > 0) ? guildFromSim : st.guild);
    const enchT = ['neck', 'ring1', 'ring2'].reduce((a, k) => a + Math.round(st[k] * 10), 0);
    const armorT = ARMOR_SLOTS.reduce((a, sl) => a + Math.round(st[sl.key] * 10), 0);
    const resT = (st.res6 ? 1 : 0) + (st.res12 ? 2 : 0);
    const guildT = guild;
    const bardT = st.bard ? 3 : 0;
    const wardT = wardN;
    const collT = collN;
    const totalT = enchT + armorT + wardT + collT + resT + guildT + bardT;
    return { lv, wardN, collN, guild, guildFromSim, guildOverride: !!st.guildOverride, enchT, armorT, wardT, collT, resT, guildT, bardT, totalT };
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
    ARMOR_SLOTS.forEach((as, i) => {
      if (st[as.key] < ENCH_MAX) cands.push({ need: 1, gain: 0.1, order: 17 + i, text: `${as.label} 3번 슬롯 마법부여 +0.1 — 마나회복 +0.1` });
    });
    if (s.collN < COLL_MANA_KEYS.length) cands.push({ need: COLL_MANA_KEYS.length - s.collN, gain: 0.1, order: 21, text: `수집품도감 마나회복 ${COLL_MANA_KEYS.length - s.collN}건 더 등록 — 마나회복 +0.1` });
    const plusOne = cands.filter((c) => c.gain === 0.1).sort((a, b) => a.need - b.need || a.order - b.order);
    if (plusOne.length) return `가장 쉬운 다음 +0.1 — ${plusOne[0].text}`;
    if (!st.bard) return '가장 쉬운 다음 — 악사 패시브 영감(+0.3)을 습득하면 마나회복 +0.3';
    return '모든 +0.1 수급처에 도달했어요 — 남은 건 악사 영감(+0.3)까지 모두 확보한 상태예요.';
  }

  function buildManaUI() {
    const box = $('#simPaneMana'); if (!box) return;
    const opts = ['0', '0.1', '0.2', '0.3', '0.4', '0.5'].map((v) => { const f = Number(v).toFixed(1); return `<option value="${f}">+${f}</option>`; }).join('');
    const armorOpts = ARMOR_SLOTS.map((as) => `<label class="esim-inline">${as.label} <select id="${as.input}" aria-label="${as.label} 마법부여 마나회복">${opts}</select></label>`).join('');
    box.innerHTML = `<div class="mbuild" id="manaBuild"></div>
      <details class="mcalc-details" id="mcalcDetails">
        <summary class="mcalc-summary">내 마나회복 수급처 계산기로 확인하기 (선택)</summary>
        <div class="mcalc" id="mcalc">
          <section class="esim-card">
            <div class="esim-cardhead">
              <h3 class="esim-h">마나회복 수급 체크 · 합계 계산기</h3>
              <span class="esim-note">7대 수급처 — 의상실 · 수집품도감 · 길드 연구는 저장된 체크를 자동으로 불러와요</span>
            </div>
            <div class="esim-statgrid">
              <div class="esim-stat esim-stat-lv"><span>현재 마나회복 합계</span><b id="manaTotal">+0.0</b></div>
              <div class="esim-stat"><span>확보 항목</span><b id="manaReached">0 / 7</b></div>
              <div class="esim-stat"><span>의상실</span><b id="manaWardQuick">+0.0</b></div>
              <div class="esim-stat"><span>수집품도감</span><b id="manaCollQuick">+0.0</b></div>
            </div>
            <p class="mcalc-hint" id="manaHint"></p>
            <p class="mcalc-linkrow"><button type="button" class="btn small primary" id="mbImport">이 값을 위 입력칸에 적용</button> <span class="esim-hint" id="mbImportNote"></span></p>
          </section>

          <section class="esim-card" data-mana-src="enchant">
            <div class="esim-cardhead"><h4 class="esim-sub">1. 장신구 마법부여 <small>3번 슬롯 마나회복 +0.1~+0.5 (장신구 영웅·전설 장비 — 영웅 최대 +0.3 / 전설 최대 +0.5)</small></h4><b class="mcalc-val" id="manaEnchVal">+0.0</b></div>
            <div class="mcalc-selects">
              <label class="esim-inline">목걸이 <select id="manaNeck" aria-label="목걸이 마법부여 마나회복">${opts}</select></label>
              <label class="esim-inline">반지 1 <select id="manaRing1" aria-label="반지 1 마법부여 마나회복">${opts}</select></label>
              <label class="esim-inline">반지 2 <select id="manaRing2" aria-label="반지 2 마법부여 마나회복">${opts}</select></label>
            </div>
            <p class="esim-hint" id="manaWeeklyNote">주간 부여석 한도 — 장신구 마법부여석 13개(보석 상점 25,000G×3 + 길드 상인 2,500코인×10) · 방어구(갑옷) 마법부여석 13개(보석 상점 5,000G×3 + 길드 상인) — 장신구·방어구 각각 별도 한도</p>
          </section>

          <section class="esim-card" data-mana-src="armor">
            <div class="esim-cardhead"><h4 class="esim-sub">2. 방어구(갑옷) 마법부여 <small>3번 슬롯 마나회복 +0.1~+0.5 — 방어구 영웅 최대 +0.3(확률 합 16%) / 전설 최대 +0.5(확률 합 16%)</small></h4><b class="mcalc-val" id="manaArmorVal">+0.0</b></div>
            <div class="mcalc-selects">
              ${armorOpts}
            </div>
            <p class="esim-hint" id="manaArmorNote">영웅 방어구(1회 30,000G) — +0.1 12.48% · +0.2 3.2% · +0.3 0.32% · 전설 방어구(1회 60,000G) — +0.2 9.6% · +0.3 4.48% · +0.4 1.6% · +0.5 0.32% (공식 확률표 기준) · 희귀 방어구에는 마나회복 없음 · 주간 방어구 부여석 13개는 장신구 한도와 별도</p>
          </section>

          <section class="esim-card" data-mana-src="wardrobe">
            <div class="esim-cardhead"><h4 class="esim-sub">3. 의상실 마일스톤 <small>신발 8 · 하의 12 · 상의 16 · 투구 20종 (+0.1씩)</small></h4><b class="mcalc-val" id="manaWardVal">+0.0</b></div>
            <p class="esim-hint" id="manaWardNote"></p>
            <p class="mcalc-linkrow"><button type="button" class="btn small" data-mana-open="wardrobe">의상실 마일스톤 계산기 열기</button></p>
          </section>

          <section class="esim-card" data-mana-src="collection">
            <div class="esim-cardhead"><h4 class="esim-sub">4. 수집품도감 마나회복 36건 <small>건당 +0.1 · 최대 +3.6</small></h4><b class="mcalc-val" id="manaCollVal">+0.0</b></div>
            <p class="esim-hint" id="manaCollNote"></p>
          </section>

          <section class="esim-card" data-mana-src="res">
            <div class="esim-cardhead"><h4 class="esim-sub">5. 공명 땅 <small>속성별 공명 효과 26단계 표 — 6점 +0.1 · 12점 +0.2</small></h4><b class="mcalc-val" id="manaResVal">+0.0</b></div>
            <div class="mcalc-checks">
              <label class="switch-row"><input type="checkbox" id="manaRes6"> 땅 6점 도달 (+0.1)</label>
              <label class="switch-row"><input type="checkbox" id="manaRes12"> 땅 12점 도달 (+0.2)</label>
            </div>
          </section>

          <section class="esim-card" data-mana-src="guild">
            <div class="esim-cardhead"><h4 class="esim-sub">6. 길드 연구 마나 순환 <small>Lv.1 +0.1 · Lv.2 +0.2 · Lv.3 +0.3</small></h4><b class="mcalc-val" id="manaGuildVal">+0.0</b></div>
            <div class="mcalc-selects">
              <label class="esim-inline">마나 순환 <select id="manaGuild" aria-label="길드 연구 마나 순환 레벨"><option value="0">Lv.0 (없음)</option><option value="1">Lv.1 (+0.1)</option><option value="2">Lv.2 (+0.2)</option><option value="3">Lv.3 (+0.3)</option></select></label>
              <button type="button" class="btn small ghost" id="manaGuildLoad">길드 시뮬 값 불러오기</button>
            </div>
            <p class="esim-hint" id="manaGuildNote"></p>
          </section>

          <section class="esim-card" data-mana-src="bard">
            <div class="esim-cardhead"><h4 class="esim-sub">7. 악사 패시브 영감 <small>하프 패시브(일반) — MP 회복 +0.3</small></h4><b class="mcalc-val" id="manaBardVal">+0.0</b></div>
            <div class="mcalc-checks"><label class="switch-row"><input type="checkbox" id="manaBard"> 악사 · 영감 습득 (+0.3)</label></div>
          </section>
        </div>
      </details>`;
  }

  function renderMana() {
    if (!M.built || !M.st) return;
    const st = M.st;
    // el-v25: 길드 시뮬레이터 값은 1 이상일 때만 자동 반영하고, 직접 고른 값(guildOverride)은 그대로 둔다.
    if (!st.guildOverride) {
      const g = readGuildLevel();
      if (g != null && g > 0 && st.guild !== g) { st.guild = g; saveMana(); }
    }
    const s = manaState();
    const setSel = (id, v) => { const el = document.getElementById(id); if (el) el.value = Number(v).toFixed(1); };
    setSel('manaNeck', st.neck); setSel('manaRing1', st.ring1); setSel('manaRing2', st.ring2);
    ARMOR_SLOTS.forEach((as) => setSel(as.input, st[as.key]));
    const gsel = $('#manaGuild'); if (gsel) gsel.value = String(s.guild);
    const gl = $('#manaGuildLoad'); if (gl) { gl.disabled = s.guildFromSim == null; gl.title = s.guildFromSim == null ? '저장된 길드 연구 기록이 없어요' : `길드 연구 시뮬레이터의 마나 순환 Lv.${s.guildFromSim} 을 그대로 불러옵니다`; }
    const r6 = $('#manaRes6'); if (r6) r6.checked = !!st.res6;
    const r12 = $('#manaRes12'); if (r12) r12.checked = !!st.res12;
    const bd = $('#manaBard'); if (bd) bd.checked = !!st.bard;

    const total = $('#manaTotal'); if (total) total.textContent = fmtManaTenths(s.totalT);
    const reached = $('#manaReached');
    if (reached) {
      const n = [s.enchT > 0, s.armorT > 0, s.wardT > 0, s.collT > 0, s.resT > 0, s.guildT > 0, s.bardT > 0].filter(Boolean).length;
      reached.textContent = `${n} / 7`;
    }
    const wq = $('#manaWardQuick'); if (wq) wq.textContent = fmtManaTenths(s.wardT);
    const cq = $('#manaCollQuick'); if (cq) cq.textContent = fmtManaTenths(s.collT);
    const ev = $('#manaEnchVal'); if (ev) ev.textContent = fmtManaTenths(s.enchT);
    const av = $('#manaArmorVal'); if (av) av.textContent = fmtManaTenths(s.armorT);
    const wv = $('#manaWardVal'); if (wv) wv.textContent = fmtManaTenths(s.wardT);
    const cv = $('#manaCollVal'); if (cv) cv.textContent = fmtManaTenths(s.collT);
    const rv = $('#manaResVal'); if (rv) rv.textContent = fmtManaTenths(s.resT);
    const gv = $('#manaGuildVal'); if (gv) gv.textContent = fmtManaTenths(s.guildT);
    const bv = $('#manaBardVal'); if (bv) bv.textContent = fmtManaTenths(s.bardT);
    const hint = $('#manaHint'); if (hint) hint.textContent = manaHint(s);

    const wn = $('#manaWardNote');
    if (wn) {
      const parts = MANA_LINE_ORDER.map((k) => { const sl = SLOT_BY_KEY[k]; const ok = s.lv[k] >= sl.manaAt; return `${sl.label} ${s.lv[k]}/${sl.manaAt}${ok ? ' ✓' : ''}`; });
      wn.textContent = (s.wardN ? '의상실 계산기에서 자동 반영 — ' : '저장된 의상실 기록 없음 — ') + parts.join(' · ');
    }
    const cn = $('#manaCollNote');
    if (cn) cn.textContent = `체크 ${s.collN} / ${COLL_MANA_KEYS.length}건 → ${fmtManaTenths(s.collT)} · 최대 +3.6 (수집품도감에서 체크한 마나회복 항목 자동 반영)`;
    const gn = $('#manaGuildNote');
    if (gn) {
      if (s.guildOverride) {
        gn.textContent = `직접 고른 Lv.${s.guild} 적용 중 — 수동 선택은 저장돼 새로고침·재방문에도 Lv.0으로 덮이지 않아요 (길드 연구 시뮬레이터 기록: ${s.guildFromSim == null ? '없음' : 'Lv.' + s.guildFromSim}). 「길드 시뮬 값 불러오기」로 다시 맞출 수 있어요`;
      } else if (s.guildFromSim != null) {
        gn.textContent = s.guildFromSim > 0
          ? `길드 연구 시뮬레이터에서 마나 순환 Lv.${s.guildFromSim} 불러옴`
          : `길드 연구 시뮬레이터 기록이 Lv.0 이라 자동 반영하지 않음 — 저장된 Lv.${s.guild} 적용 중 (Lv.0 자동 저장으로 덮지 않아요)`;
      } else {
        gn.textContent = '저장된 길드 연구 기록이 없어 아래 레벨을 직접 고릅니다';
      }
    }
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
      saveMana(); renderMana();
    } else if (ARMOR_SLOTS.some((as) => as.input === id)) {
      const as = ARMOR_SLOTS.find((x) => x.input === id);
      const n = Math.round(parseFloat(t.value) * 10);
      M.st[as.key] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) / 10 : 0;
      saveMana(); renderMana();
    } else if (id === 'manaRes6') { M.st.res6 = t.checked; saveMana(); renderMana(); }
    else if (id === 'manaRes12') { M.st.res12 = t.checked; saveMana(); renderMana(); }
    else if (id === 'manaBard') { M.st.bard = t.checked; saveMana(); renderMana(); }
    else if (id === 'manaGuild') { M.st.guild = clampInt(t.value, 0, 3, 0); M.st.guildOverride = true; saveMana(); renderMana(); }
  }

  // ═══════════ el-v24 → el-v25: 내 마나회복 세팅기 (인게임 값 직접 입력 · 스킬 I/II/III · 1분 타임라인 · 버티는 시간 · AI 물약 %) + 솔플 쾌적 사냥터 추천 ═══════════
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

  function defaultBuild() {
    return { job: '투사', maxMana: null, mana: null, power: null, maxHp: null, hpRegen: null, potionMl: 5, remedu: 'none', dbl: false, sel: [], stages: {} };
  }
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
  function normMaxMana(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.min(999999, Math.round(n));
  }
  function normMaxHp(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.min(999999, Math.round(n));
  }
  // el-v26: 체력회복(초당) — 0 이상 30 이하, 소수 둘째 자리까지
  function normHpRegen(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.min(30, Math.round(n * 100) / 100);
  }
  function readBuild() {
    const raw = store.json(K_BUILD, null);
    const out = defaultBuild();
    if (raw && typeof raw === 'object') {
      if (MB_JOBS.indexOf(raw.job) >= 0) out.job = raw.job;
      out.maxMana = normMaxMana(raw.maxMana);
      out.mana = normManaValue(raw.mana);
      if (MB_REMEDU_ORDER.indexOf(raw.remedu) >= 0) out.remedu = raw.remedu;
      out.dbl = !!raw.dbl;
      out.sel = Array.isArray(raw.sel) ? raw.sel.map(String) : [];
      out.power = normPowerValue(raw.power);
      out.maxHp = normMaxHp(raw.maxHp);
      out.hpRegen = normHpRegen(raw.hpRegen);
      out.potionMl = MB_POTIONS.some((p) => p.ml === Number(raw.potionMl)) ? Number(raw.potionMl) : 5;
      out.stages = {};
      if (raw.stages && typeof raw.stages === 'object') {
        Object.keys(raw.stages).forEach((k) => { const v = Number(raw.stages[k]); if (v === 2 || v === 3) out.stages[k] = v; });
      }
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
  function mbNumStr(n) { return String(Math.round(n * 100) / 100); }
  function mbStageOf(st, name) {
    const v = st && st.stages ? st.stages[name] : 1;
    return (v === 2 || v === 3) ? v : 1;
  }
  // 스킬 단계별 쿨타임 — 공개 확인된 값(리메듐 II 7초 · III 6초)이 있으면 그 값, 없으면 추정(-1초 / -2초), 최소 1초
  function mbStageInfo(s, stage) {
    const k = (stage === 2 || stage === 3) ? stage : 1;
    const known = MB_KNOWN_STAGE_CD[s.name] && MB_KNOWN_STAGE_CD[s.name][k];
    const cd = known != null ? known : Math.max(MB_MIN_CD, s.cd - MB_STAGE_CUT[k]);
    const est = k > 1 && known == null;
    const perSec = cd > 0 ? s.mp / cd : 0;
    return { stage: k, cd, perSec, est, known: known != null };
  }

  function mbCompute() {
    const st = B.st; if (!st) return null;
    const rm = MB_REMEDU[st.remedu] || MB_REMEDU.none;
    const dbl = st.dbl ? MB_DBL_PER : 0;
    const fixed = rm.perSec + dbl;
    const list = mbSkillsFor(st.job);
    const picked = [];
    list.forEach((s) => {
      if (st.sel.indexOf(s.name) < 0) return;
      const info = mbStageInfo(s, mbStageOf(st, s.name));
      picked.push({ name: s.name, grade: s.grade, mp: s.mp, cd: info.cd, baseCd: s.cd, stage: info.stage, est: info.est, perSec: info.perSec, effect: s.effect, order: s.order, job: s.job });
    });
    picked.sort(mbSortCmp);
    const skillSum = picked.reduce((a, s) => a + s.perSec, 0);
    const total = fixed + skillSum;
    const hasRegen = st.mana != null;
    const hasMax = st.maxMana != null;
    const regen = hasRegen ? st.mana : 0;
    const maxMana = hasMax ? st.maxMana : 0;
    const net = total - regen; // 양수 = 초당 소모가 더 커서 줄어드는 속도
    const need1h = Math.max(0, total - maxMana / 3600);
    const need24h = Math.max(0, total - maxMana / 86400);
    const ok24 = hasRegen && (net <= 1e-9 || (hasMax && net * 86400 <= maxMana + 1e-9));
    const seconds = (hasRegen && hasMax && net > 1e-9) ? maxMana / net : null;
    const spare = regen - total;
    return {
      rm, dbl, fixed, list, picked, skillSum, total,
      hasRegen, hasMax, regen, maxMana, net, need1h, need24h, ok24, seconds,
      spare, minutes: seconds != null ? seconds / 60 : null,
      diff1h: regen - need1h, diff24h: regen - need24h
    };
  }

  // el-v27: 7직업 스킬 자동 추천 — 24시간 예산(마나회복 + 최대마나/86400 − 리메듐·더블어택) 안에서
  // 우선순(버프·회복 → 저소모 기본 공격기 → 희귀 → 영웅 → 전설, 같으면 초당 소모가 작은 순)으로 켜는 스킬 = ✅ 유지
  // 남은 예산으로는 못 켜지만 부족분이 작은(최대 0.10/초 또는 마나회복의 12%) 경계 스킬 = ⚠️ 고민 · 나머지 = ❌ OFF
  function mbRecommend(c) {
    const st = B.st; if (!st || !c || !c.hasRegen) return null;
    const budget = c.regen + c.maxMana / 86400 - c.fixed;
    const list = mbSortedSkills(st.job);
    const slack = Math.max(MB_REC_THINK_MIN, c.regen * MB_REC_THINK_RATIO);
    const map = {};
    const counts = { keep: 0, think: 0, off: 0 };
    if (budget < -1e-9) {
      list.forEach((s) => {
        const info = mbStageInfo(s, mbStageOf(st, s.name));
        const net = budget - info.perSec;
        map[s.name] = { cls: 'off', perSec: info.perSec, net, deficit: -net, stage: info.stage, cd: info.cd, est: info.est, role: mbRoleLabel(s) };
        counts.off++;
      });
      return { impossible: true, budget, slack, sel: [], map, counts };
    }
    let remain = budget;
    const sel = [];
    list.forEach((s) => {
      const info = mbStageInfo(s, mbStageOf(st, s.name));
      const net = remain - info.perSec;
      let cls;
      if (net >= -1e-9) { cls = 'keep'; sel.push(s.name); remain = net; }
      else cls = (-net <= slack + 1e-9) ? 'think' : 'off';
      counts[cls]++;
      map[s.name] = { cls, perSec: info.perSec, net, deficit: net < 0 ? -net : 0, stage: info.stage, cd: info.cd, est: info.est, role: mbRoleLabel(s) };
    });
    return { impossible: false, budget, slack, sel, map, counts };
  }
  function mbRecWhy(s, r) {
    if (r.cls === 'keep') {
      if (r.role === '버프·회복') return '핵심 버프·회복 우선 — 24시간 예산에 들어와요';
      if (r.role === '기본 공격') return '저소모 기본 공격기 — 켜도 24시간 예산에 들어와요';
      return '주력기지만 24시간 예산에 들어와요';
    }
    if (r.cls === 'think') return `켜면 24시간 기준 ${mbFmt2(r.deficit)}/초 부족 — 마나 바닥·스킬 밀림, 딜·효율 보고 ON/OFF 결정`;
    return `24시간 무중단·리메듐 상시 발동 가정 시 ${mbFmt2(r.deficit)}/초 초과 — 여유 사냥터·AI 모드에선 실제 마나 여유가 더 클 수 있어요`;
  }

  // 24시간 밀리지 않는 선(예산 = 마나회복 + 최대마나/86400 − 리메듐·더블어택)에서
  // 우선순위대로 채우는 최선 조합 — el-v27 부터 스킬 추천 배지(✅ 유지)와 같은 규칙을 쓴다
  function mbPlan24(c) {
    const rec = mbRecommend(c);
    if (!rec) return null;
    return { impossible: rec.impossible, sel: rec.sel.slice(), budget: rec.budget };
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

  function mbPotion(st) {
    return MB_POTIONS.find((p) => p.ml === st.potionMl) || MB_POTIONS[4];
  }

  function buildBuildUI() {
    const box = $('#manaBuild'); if (!box) return;
    const jobOpts = MB_JOBS.map((j) => `<option value="${j}">${j}</option>`).join('');
    const potOpts = MB_POTIONS.map((p) => `<option value="${p.ml}">${p.ml}ml (HP +${p.heal})</option>`).join('');
    box.innerHTML = `<section class="esim-card" id="mbCard">
        <div class="esim-cardhead">
          <h3 class="esim-h">내 마나회복 세팅기 — 인게임 값 직접 입력</h3>
          <span class="esim-note">인게임 화면의 수치를 그대로 넣으면 스킬 소모·버티는 시간을 계산해요</span>
        </div>
        <div class="mb-grid">
          <label class="esim-inline"><span class="mb-lbl">내 직업</span><select id="mbJob" aria-label="내 직업">${jobOpts}</select></label>
          <label class="esim-inline"><span class="mb-lbl">최대마나</span><input type="number" id="mbMaxMana" min="0" max="999999" step="10" inputmode="numeric" placeholder="예: 370" aria-label="최대마나"></label>
          <label class="esim-inline"><span class="mb-lbl">마나회복 <small>초당</small></span><input type="number" id="mbMana" min="0" max="30" step="0.1" inputmode="decimal" placeholder="예: 1.2" aria-label="마나회복 초당"></label>
          <label class="esim-inline"><span class="mb-lbl">전투력</span><input type="number" id="mbPower" min="0" max="999999" step="100" inputmode="numeric" placeholder="예: 5400" aria-label="내 전투력"></label>
          <label class="esim-inline"><span class="mb-lbl">최대 HP</span><input type="number" id="mbMaxHp" min="0" max="999999" step="50" inputmode="numeric" placeholder="예: 2400" aria-label="최대 HP"></label>
          <label class="esim-inline"><span class="mb-lbl">체력회복 <small>초당</small></span><input type="number" id="mbHpRegen" min="0" max="30" step="0.1" inputmode="decimal" placeholder="예: 2.3" aria-label="체력회복 초당"></label>
          <label class="esim-inline"><span class="mb-lbl">힐링 포션</span><select id="mbPotion" aria-label="힐링 포션 ml">${potOpts}</select></label>
          <label class="esim-inline"><span class="mb-lbl">리메듐</span><select id="mbRemedu" aria-label="리메듐 단계">
            <option value="none">미사용</option>
            <option value="I">I (6/8s = 0.75/초)</option>
            <option value="II">II (6/7s ≈ 0.86/초)</option>
            <option value="III">III (6/6s = 1.00/초)</option>
          </select></label>
          <label class="switch-row mb-dbl"><input type="checkbox" id="mbDbl"> 더블어택 (10/180s = 0.06/초)</label>
        </div>
        <p class="esim-hint" id="mbRemeduNote">리메듐 II 7초 · III 6초는 공개 확인 기준(인게임 확인 권장) — I 8초는 1단계 확정(MP 6 · 재사용 8초)</p>
        <p class="esim-hint" id="mbPotionNote">힐링 포션 회복량은 아이템 정보 확인값 — 1~7ml 모두 확인됨 · 쿨타임 1초 · 선택한 포션을 위 「최대 HP」와 함께 AI 물약 % 추천에 사용</p>
      </section>
      <section class="esim-card" id="mbSkillCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">내 직업 액티브 스킬 <small id="mbJobNote">우선순: 버프·회복 → 저소모 기본 공격기 → 희귀 → 영웅 → 전설 · 행마다 I / II / III 단계 선택</small></h4>
          <b class="mcalc-val" id="mbSkillCount">0 / 0</b>
        </div>
        <p class="esim-hint" id="mbStageNote">${MB_STAGE_NOTE}</p>
        <p class="mb-rec-sum is-empty" id="mbRecSummary">마나회복(초당)을 입력하면 이 직업 스킬을 ✅ 유지 / ⚠️ 고민 / ❌ OFF 로 자동 분류해요.</p>
        <div class="mb-skills" id="mbSkills"></div>
        <div class="mb-acts">
          <button type="button" class="btn small primary" id="mbPlanApply" disabled>추천 조합 적용</button>
          <button type="button" class="btn small ghost" id="mbClear">체크 해제</button>
          <span class="esim-hint" id="mbStageTip">단계를 올리면 쿨타임이 짧아져 초당 마나 소모가 커집니다 — 리메듐 II 7초 · III 6초 외에는 추정치예요.</span>
        </div>
        <p class="esim-hint" id="mbRecLegend">자동 추천 규칙 (7직업 공통) — 24시간 예산 = 마나회복 + 최대마나 ÷ 86,400 − 리메듐 · 더블어택 · ✅ 유지 = 예산 안에서 우선 켜는 스킬 (버프·회복 → 저소모 기본 공격기 → 희귀 → 영웅 → 전설 순) · ⚠️ 고민 = 켜면 24시간은 밀리지만 부족분이 작아 딜·효율을 보고 정할 경계 스킬 · ❌ OFF = 소모가 커서 24시간 사냥에서는 빼는 스킬 · 스킬 I/II/III 단계를 바꾸면 소모가 달라져 추천도 다시 바뀝니다 · 리메듐을 쿨타임마다 사용한다고 가정(여유 사냥터·AI 모드에선 덜 돌아 실제 마나 여유가 더 클 수 있어요).</p>
      </section>
      <section class="esim-card" id="mbTimelineCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">1분 동안 스킬이 나가는 모습 <small>0초 ~ 60초 · 체크한 스킬을 0초부터 쿨타임마다 사용할 때</small></h4>
        </div>
        <div class="mb-timeline" id="mbTimeline"></div>
        <p class="esim-hint" id="mbTimelineNote">시전 시점 = 0초 + 쿨타임 × k · 옅은 막대 = 쿨타임 구간 · 아이콘은 등급 색 이니셜 배지(일반 회색 · 희귀 파랑 · 영웅 보라 · 전설 금)</p>
      </section>
      <section class="esim-card" id="mbSustainCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">마나가 얼마나 버티나 <small>최대마나에서 출발해 (총 스킬 소모 − 마나회복) 순 소모 속도로 계산</small></h4>
        </div>
        <p class="mb-sus-head" id="mbSustainHead">최대마나 · 마나회복(초당)을 입력하면 버티는 시간을 알려드려요</p>
        <p class="mb-sus-sub" id="mbSustainSub"></p>
        <div class="mb-cmp" id="mbCompare">
          <div class="mb-cmp-row mb-cmp-h"><span>스킬을 계속 쓰려면</span><span>필요한 마나회복</span><span id="mbCompareMine">지금 —</span></div>
          <div class="mb-cmp-row"><b>1시간</b><span id="mbNeed1h">—</span><span id="mbDiff1h">—</span></div>
          <div class="mb-cmp-row"><b>24시간</b><span id="mbNeed24h">—</span><span id="mbDiff24h">—</span></div>
        </div>
        <div class="mb-recbanner" id="mbRecBanner" hidden>
          <p class="mb-rectext" id="mbRecText"></p>
          <p class="mb-recsub" id="mbRecSub"></p>
          <button type="button" class="btn small primary" id="mbRecApply">이 구성으로 보기</button>
        </div>
        <p class="mb-combat-tip" id="mbCombatTip">전투 설정 팁 — <b>설정 → 전투</b> → 회복·버프 스킬 마나 무시 = 사용 · 스킬 사용 마나(이상) = 10~40%</p>
        <p class="esim-hint" id="mbSustainNote">마나회복은 1초마다 차는 양 기준 · 마나 물약·전투 회복 제외 · 스킬 1단계 확정 / II·III 쿨 감소는 추정치</p>
        <p class="mb-calc-link"><button type="button" class="btn small ghost" id="mbSustainAbOpen" data-open-tools="huntAb">계산기 바로가기 — 사냥터 물약값 · 24시간 비용</button></p>
      </section>
      <section class="esim-card" id="mbHpCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">최대 HP · 힐링 포션 → AI 물약 사용 % 추천 <small>힐링 포션 회복량 기준 · 포션 쿨타임 1초</small></h4>
        </div>
        <p class="esim-hint" id="mbHpEmpty">최대 HP를 입력하면 포션 1병 회복률과 AI 물약 사용 % 기준을 알려드려요. 체력회복(초당)·리메듐을 넣으면 보조 회복까지 반영해요.</p>
        <div id="mbHpOut" hidden>
          <div class="esim-statgrid">
            <div class="esim-stat esim-stat-lv"><span>포션 1병 회복률</span><b id="mbPotPct">—</b></div>
            <div class="esim-stat"><span>평소 쾌적 사냥</span><b id="mbPotComfy">—</b></div>
            <div class="esim-stat esim-stat-gal"><span>빡센 사냥 · 몰림</span><b id="mbPotHard">—</b></div>
            <div class="esim-stat"><span>포션 1병 회복</span><b id="mbPotHeal">—</b></div>
          </div>
          <div class="mb-hp-gauge" id="mbHpGauge" aria-label="AI 물약 사용 % 권장 위치">
            <div class="mb-hp-track">
              <span class="mb-hp-fill" id="mbHpFill"></span>
              <span class="mb-hp-tick" style="left:0%"></span>
              <span class="mb-hp-tick" style="left:25%"></span>
              <span class="mb-hp-tick" style="left:50%"></span>
              <span class="mb-hp-tick" style="left:75%"></span>
              <span class="mb-hp-tick" style="left:100%"></span>
              <span class="mb-hp-pin is-comfy" id="mbGaugeComfy"><b>평소 —%</b></span>
              <span class="mb-hp-pin is-hard" id="mbGaugeHard"><b>빡센 —%</b></span>
            </div>
            <div class="mb-hp-scale" aria-hidden="true"><span style="left:0%">0%</span><span style="left:25%">25%</span><span style="left:50%">50%</span><span style="left:75%">75%</span><span style="left:100%">100%</span></div>
          </div>
          <div class="mb-pot-table-wrap">
            <table class="mb-pot-table" id="mbPotTable">
              <thead><tr><th>포션</th><th>1병 회복</th><th>회복률</th><th>평소 %</th><th>빡센 %</th><th>구분</th></tr></thead>
              <tbody id="mbPotTableBody"></tbody>
            </table>
          </div>
          <p class="esim-hint" id="mbPotLine"></p>
          <p class="esim-hint" id="mbPotTip"></p>
          <p class="esim-hint mb-pot-formula" id="mbPotFormula">산식 — 1병 회복률 p = 포션 회복 ÷ 최대 HP × 100 · 보조 회복/초 = 체력회복(초당) + 리메듐 회복량 ÷ 쿨타임(리메듐 회복 15 + 최대 MP × 15%, I 8초 · II 7초 · III 6초) · 보조 보정 aux = clamp(round((보조 회복/초 ÷ 최대 HP) × 100 × 15), 0, 15) · 평소 = clamp(round(100 − 2p − aux), 35, 80) · 빡센 = clamp(round(100 − p − round(aux × 0.5)), 45, 85) · p < 5%면 평소 65~75% 선 · 리메듐 II·III 회복량은 I 과 같은 값으로 보수 적용</p>
        </div>
      </section>
      <section class="esim-card" id="mbHuntCard">
        <div class="esim-cardhead">
          <h4 class="esim-sub">솔플 쾌적 사냥터 자동 추천 <small>권장 전투력 구간 기준으로 뽑아요</small></h4>
        </div>
        <p class="esim-hint" id="mbHuntPowerNote">위 「전투력」 입력칸 값을 그대로 씁니다.</p>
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
        <p class="mb-calc-link"><button type="button" class="btn small ghost" id="mbHuntAbOpen" data-open-tools="huntAb">계산기 바로가기 — 사냥터 A vs B 실측 비교</button></p>
      </section>`;
  }

  function mbGradeCls(grade) {
    const gi = MB_GRADE_ORDER.indexOf(grade);
    return gi >= 0 ? 'mb-g-' + gi : 'mb-g-1';
  }

  function renderBuildSkills() {
    const box = $('#mbSkills'); if (!box || !B.st) return;
    const list = mbSortedSkills(B.st.job);
    box.innerHTML = list.length
      ? list.map((s, idx) => {
        const gi = MB_GRADE_ORDER.indexOf(s.grade);
        const cbId = 'mbSk' + idx;
        return `<div class="mb-skill" data-mb-row="${s.name}" data-mb-stage="1" data-mb-rec="none">
          <input type="checkbox" id="${cbId}" data-mb-skill="${s.name}">
          <div class="mb-skill-main">
            <label class="mb-skill-label" for="${cbId}">
              <span class="mb-skill-top"><span class="esim-tag mb-grade mb-g-${gi >= 0 ? gi : 'x'}">${s.grade}</span>
              <span class="mb-skill-name">${s.name} <small class="mb-role">${mbRoleLabel(s)}</small></span></span>
              <span class="mb-skill-calc"></span>
              <span class="mb-skill-eff">${s.effect}</span>
            </label>
            <span class="mb-rec" data-mb-rec-row>
              <span class="mb-rec-badge is-none" data-mb-rec-badge>${MB_REC_LABEL.none}</span>
              <span class="mb-rec-net" data-mb-rec-net></span>
              <span class="mb-rec-why" data-mb-rec-why>마나회복(초당)을 입력하면 추천을 계산해요</span>
            </span>
          </div>
          <span class="mb-stage" role="group" aria-label="${s.name} 스킬 단계">
            <button type="button" class="mb-stage-btn" data-mb-stage-set="1" data-mb-stage-for="${s.name}" aria-pressed="false">I</button>
            <button type="button" class="mb-stage-btn" data-mb-stage-set="2" data-mb-stage-for="${s.name}" aria-pressed="false">II</button>
            <button type="button" class="mb-stage-btn" data-mb-stage-set="3" data-mb-stage-for="${s.name}" aria-pressed="false">III</button>
          </span>
        </div>`;
      }).join('')
      : '<p class="esim-empty">이 직업의 액티브 스킬 정보를 찾지 못했어요.</p>';
    B.renderedJob = B.st.job;
  }

  function mbDurText(sec) {
    if (!(sec > 0)) return '';
    if (sec < 60) return `약 ${Math.max(1, Math.round(sec))}초`;
    const m = sec / 60;
    if (m < 10) return `약 ${(Math.round(m * 10) / 10).toFixed(1).replace(/\.0$/, '')}분`;
    if (m < 600) return `약 ${Math.round(m)}분`;
    return `약 ${(Math.round(m / 60 * 10) / 10).toFixed(1).replace(/\.0$/, '')}시간`;
  }

  function renderTimeline(c) {
    const box = $('#mbTimeline'); if (!box || !B.st) return;
    const st = B.st;
    const tracks = [];
    c.picked.forEach((s) => tracks.push({ name: s.name, short: s.name.slice(0, 1), grade: s.grade, cd: s.cd, est: s.est, kind: 'skill' }));
    if (st.remedu !== 'none') { const rm = MB_REMEDU[st.remedu]; tracks.push({ name: '리메듐 ' + rm.label, short: '리', grade: '고급', cd: rm.cd, est: false, kind: 'remedu' }); }
    if (st.dbl) tracks.push({ name: '더블어택', short: '더', grade: '고급', cd: MB_DBL_CD, est: false, kind: 'dbl' });
    if (!tracks.length) {
      box.innerHTML = '<p class="esim-empty">스킬을 체크하면 0초~60초 가로 타임라인이 그려져요.</p>';
      return;
    }
    const rows = tracks.map((t) => {
      const casts = [];
      for (let k = 0; k < 400; k++) { const tt = k * t.cd; if (tt > 60 + 1e-9) break; casts.push(tt); }
      const times = casts.join(',');
      const marks = casts.map((tt) => {
        const left = (tt / 60) * 100;
        const barW = Math.max(0, Math.min(t.cd, 60 - tt)) / 60 * 100;
        return `<span class="tl-cd" style="left:${left.toFixed(3)}%;width:${barW.toFixed(3)}%"></span>` +
          `<span class="tl-cast" data-tl-t="${tt}" style="left:${left.toFixed(3)}%"><span class="tl-ico ${mbGradeCls(t.grade)}">${t.short}</span></span>`;
      }).join('');
      return `<div class="tl-track" data-tl-track="${t.name}" data-tl-kind="${t.kind}" data-tl-cd="${t.cd}" data-tl-casts="${casts.length}" data-tl-times="${times}">
          <span class="tl-name">${t.name}</span>
          <span class="tl-lane">${marks}</span>
        </div>`;
    }).join('');
    const axis = `<div class="tl-axis" aria-hidden="true"><span class="tl-name"></span><span class="tl-axis-inner">${[0, 10, 20, 30, 40, 50, 60].map((s) => `<span style="left:${(s / 60 * 100).toFixed(3)}%">${s}초</span>`).join('')}</span></div>`;
    box.innerHTML = rows + axis;
  }

  function renderSustain(c) {
    const st = B.st;
    const head = $('#mbSustainHead'); const sub = $('#mbSustainSub');
    const mineEl = $('#mbCompareMine'); const n1 = $('#mbNeed1h'); const d1 = $('#mbDiff1h'); const n24 = $('#mbNeed24h'); const d24 = $('#mbDiff24h');
    const banner = $('#mbRecBanner'); const rtext = $('#mbRecText'); const rsub = $('#mbRecSub'); const rbtn = $('#mbRecApply'); const tip = $('#mbCombatTip');
    B.rec24 = null;
    if (head) {
      head.className = 'mb-sus-head';
      if (!c.hasRegen) {
        head.classList.add('is-empty');
        head.textContent = '마나회복(초당)을 입력하면 버티는 시간을 알려드려요';
      } else if (c.ok24) {
        head.classList.add('is-ok');
        if (c.net <= 1e-9) head.textContent = `24시간 이상 밀리지 않습니다 (여유 +${mbFmt2(c.spare)}/초)`;
        else head.textContent = `24시간 이상 밀리지 않습니다 (24시간 뒤 마나 +${fmt(Math.max(0, Math.round(c.maxMana - c.net * 86400)))} 남음)`;
      } else if (!c.hasMax) {
        head.classList.add('is-empty');
        head.textContent = `지금은 순 소모 ${mbFmt2(c.net)}/초 — 최대마나를 입력하면 몇 분 버티는지 알려드려요`;
      } else {
        head.classList.add('is-bad');
        head.textContent = `${mbDurText(c.seconds)} 뒤부터 스킬이 밀립니다`;
      }
    }
    if (sub) {
      if (!c.hasRegen) sub.textContent = `총 스킬 소모 ${mbFmt2(c.total)}/초 (리메듐 ${mbFmt2(c.rm.perSec)} + 더블어택 ${mbFmt2(c.dbl)} + 직업 스킬 ${c.picked.length}개 ${mbFmt2(c.skillSum)})`;
      else if (c.hasMax) sub.textContent = `최대마나 ${fmt(c.maxMana)}을 가득 채우고 마나회복 ${mbNumStr(c.regen)}로 쉬지 않고 사냥할 때 · 순 소모 ${mbFmt2(c.net > 0 ? c.net : 0)}/초 (총 스킬 소모 ${mbFmt2(c.total)}/초 − 마나회복 ${mbNumStr(c.regen)}/초)`;
      else sub.textContent = `총 스킬 소모 ${mbFmt2(c.total)}/초 − 마나회복 ${mbNumStr(c.regen)}/초 = 순 소모 ${mbFmt2(c.net > 0 ? c.net : 0)}/초 · 최대마나를 넣으면 그만큼 더 버팁니다`;
    }
    if (mineEl) mineEl.textContent = c.hasRegen ? `지금 ${mbNumStr(c.regen)}` : '지금 —';
    const diffHtml = (diff) => {
      if (!c.hasRegen) return '—';
      const dR = Math.round(diff * 100) / 100;
      if (dR >= 0) return `<span class="mb-diff is-ok">여유 +${dR.toFixed(2)}</span>`;
      return `<span class="mb-diff is-bad">${Math.abs(dR).toFixed(2)} 부족</span>`;
    };
    if (n1) n1.textContent = c.hasRegen ? mbFmt2(c.need1h) : '—';
    if (d1) d1.innerHTML = diffHtml(c.diff1h);
    if (n24) n24.textContent = c.hasRegen ? mbFmt2(c.need24h) : '—';
    if (d24) d24.innerHTML = diffHtml(c.diff24h);

    const short24 = c.hasRegen && !c.ok24;
    const showBanner = short24 && c.hasMax;
    if (tip) tip.classList.toggle('is-alert', !!short24);
    if (banner) {
      if (!showBanner) { banner.hidden = true; if (rtext) rtext.textContent = ''; if (rsub) rsub.textContent = ''; }
      else {
        const plan = mbPlan24(c);
        banner.hidden = false;
        if (plan && plan.impossible) {
          if (rtext) rtext.textContent = '리메듐 · 더블어택만으로도 24시간이 부족합니다 — 리메듐 단계를 낮추거나 전투 설정에서 회복·버프 스킬 마나 무시를 켜 보세요.';
          if (rsub) rsub.textContent = MB_MSG_COMBAT;
          if (rbtn) rbtn.hidden = true;
        } else if (plan) {
          B.rec24 = plan.sel.slice();
          const names = plan.sel;
          if (rtext) rtext.textContent = names.length ? `${names.join(', ')}만 켜면 24시간 밀리지 않습니다.` : '직업 스킬을 모두 끄면 24시간 밀리지 않습니다.';
          const dropped = c.picked.filter((s) => names.indexOf(s.name) < 0).length;
          const added = names.filter((nm) => c.picked.every((s) => s.name !== nm)).length;
          const parts = [];
          if (dropped) parts.push(`지금 켠 스킬 ${c.picked.length}개 중 ${dropped}개를 내려서 맞춘 구성`);
          if (added) parts.push(`새로 ${added}개 추가`);
          parts.push(`24시간 필요 마나회복 ${mbFmt2(c.need24h)}/초`);
          if (rsub) rsub.textContent = parts.join(' · ');
          if (rbtn) rbtn.hidden = false;
        }
      }
    }
  }

  // el-v26: 최대 HP · 힐링 포션 · 체력회복(초당) · 리메듐 → AI 물약 사용 % 실전 보정
  function mbPotionCalc(st) {
    const pot = mbPotion(st);
    const maxHp = st.maxHp;
    const hpRegen = st.hpRegen != null ? st.hpRegen : 0;
    const rm = MB_REMEDU[st.remedu] || MB_REMEDU.none;
    const hasRem = st.remedu !== 'none' && rm.cd > 0;
    // 리메듐 1회 회복량 = 15 + 최대 MP × 15% (growth.json 원문) · II/III 는 같은 회복량으로 보수 적용
    const remedyHeal = hasRem ? (MB_REMEDU_HEAL_BASE + (st.maxMana != null ? st.maxMana : 0) * MB_REMEDU_HEAL_MP_PCT) : 0;
    const remedyPerSec = hasRem ? remedyHeal / rm.cd : 0;
    const auxPerSec = hpRegen + remedyPerSec;
    const pct = pot.heal / maxHp * 100; // 1병 회복률 p(%)
    const auxOffset = Math.max(0, Math.min(MB_AUX_OFFSET_MAX, Math.round((auxPerSec / maxHp) * 100 * MB_AUX_OFFSET_MAX)));
    const lowP = pct < 5;
    const comfyRaw = Math.round(100 - 2 * pct - auxOffset);
    const comfy = lowP ? Math.max(65, Math.min(75, comfyRaw)) : Math.max(35, Math.min(80, comfyRaw));
    const hard = Math.max(45, Math.min(85, Math.round(100 - pct - Math.round(auxOffset * 0.5))));
    return { pot, maxHp, hpRegen, rm, hasRem, remedyHeal, remedyPerSec, auxPerSec, pct, auxOffset, lowP, comfy, hard };
  }

  // el-v26: 1~7ml 한눈에 비교 표 + 추천 ml (1병 회복률 8~15% 구간의 가장 작은 ml · 없으면 가장 가까운 ml)
  function mbPotionTableRows(st) {
    const lo = MB_POT_REC_BAND[0]; const hi = MB_POT_REC_BAND[1];
    const rows = MB_POTIONS.map((p) => {
      const c = mbPotionCalc(Object.assign({}, st, { potionMl: p.ml }));
      const dist = c.pct < lo ? lo - c.pct : (c.pct > hi ? c.pct - hi : 0);
      return { ml: p.ml, heal: p.heal, pct: c.pct, comfy: c.comfy, hard: c.hard, dist, inBand: dist === 0 };
    });
    const inBand = rows.filter((r) => r.inBand);
    const rec = inBand.length
      ? inBand[0].ml
      : rows.reduce((best, r) => (r.dist < best.dist - 1e-9 ? r : best), rows[0]).ml;
    return { rows, rec };
  }

  function renderHp(c) {
    const st = B.st;
    const empty = $('#mbHpEmpty'); const out = $('#mbHpOut');
    if (st.maxHp == null) {
      if (empty) empty.hidden = false;
      if (out) out.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (out) out.hidden = false;
    const pc = mbPotionCalc(st);
    const pot = pc.pot;
    const pct = pc.pct;
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    setTxt('mbPotPct', `${pct.toFixed(1)}%`);
    setTxt('mbPotComfy', `${pc.comfy}%`);
    setTxt('mbPotHard', `${pc.hard}%`);
    setTxt('mbPotHeal', `+${fmt(pot.heal)}`);
    // 0~100% HP 게이지 바 — 평소(녹색/금색) · 빡센(주황/빨강) 마커
    const fill = $('#mbHpFill'); if (fill) fill.style.width = `${pc.comfy}%`;
    const pinC = $('#mbGaugeComfy');
    if (pinC) { pinC.style.left = `${pc.comfy}%`; const b = pinC.querySelector('b'); if (b) b.textContent = `평소 ${pc.comfy}%`; }
    const pinH = $('#mbGaugeHard');
    if (pinH) { pinH.style.left = `${pc.hard}%`; const b = pinH.querySelector('b'); if (b) b.textContent = `빡센 ${pc.hard}%`; }
    const gauge = $('#mbHpGauge');
    if (gauge) gauge.setAttribute('aria-label', `AI 물약 사용 % 권장 위치 — 평소 ${pc.comfy}% · 빡센 ${pc.hard}%`);
    // 1~7ml 한눈에 비교 표 — 행을 클릭하면 위 힐링 포션 ml 가 즉시 바뀜
    // (입력칸 blur 로 change → renderBuild 가 먼저 돌아도 클릭이 먹히도록 행은 새로 만들지 않고 제자리에서 갱신)
    const tbody = $('#mbPotTableBody');
    if (tbody) {
      const tb = mbPotionTableRows(st);
      const existing = tbody.querySelectorAll('tr.mb-pot-row');
      const labelOf = (ml) => `힐링 포션 ${ml}ml 선택`;
      if (existing.length === tb.rows.length) {
        tb.rows.forEach((r, i) => {
          const tr = existing[i];
          const cur = r.ml === pot.ml;
          const rec = r.ml === tb.rec;
          tr.className = 'mb-pot-row' + (cur ? ' is-cur' : '') + (rec ? ' is-rec' : '');
          tr.dataset.mbPotMl = String(r.ml);
          tr.dataset.mbPotRec = rec ? '1' : '0';
          tr.setAttribute('aria-pressed', cur ? 'true' : 'false');
          tr.setAttribute('aria-label', labelOf(r.ml));
          const tds = tr.children;
          if (tds[0]) tds[0].innerHTML = `<b>${r.ml}ml</b>`;
          if (tds[1]) tds[1].textContent = `+${fmt(r.heal)}`;
          if (tds[2]) tds[2].textContent = `${r.pct.toFixed(1)}%`;
          if (tds[3]) tds[3].textContent = `${r.comfy}%`;
          if (tds[4]) tds[4].textContent = `${r.hard}%`;
          if (tds[5]) {
            const badges = (cur ? '<span class="mb-pot-badge is-cur">현재 선택</span>' : '') + (rec ? '<span class="mb-pot-badge is-rec">추천</span>' : '');
            tds[5].innerHTML = badges || '<span class="mb-pot-none">—</span>';
          }
        });
      } else {
        tbody.innerHTML = tb.rows.map((r) => {
          const cur = r.ml === pot.ml;
          const rec = r.ml === tb.rec;
          const badges = (cur ? '<span class="mb-pot-badge is-cur">현재 선택</span>' : '') + (rec ? '<span class="mb-pot-badge is-rec">추천</span>' : '');
          const cls = 'mb-pot-row' + (cur ? ' is-cur' : '') + (rec ? ' is-rec' : '');
          return `<tr class="${cls}" data-mb-pot-ml="${r.ml}" data-mb-pot-rec="${rec ? '1' : '0'}" tabindex="0" role="button" aria-pressed="${cur ? 'true' : 'false'}" aria-label="${labelOf(r.ml)}">
            <td class="mb-pot-ml"><b>${r.ml}ml</b></td>
            <td class="mb-pot-num">+${fmt(r.heal)}</td>
            <td class="mb-pot-num">${r.pct.toFixed(1)}%</td>
            <td class="mb-pot-num">${r.comfy}%</td>
            <td class="mb-pot-num">${r.hard}%</td>
            <td class="mb-pot-flag">${badges || '<span class="mb-pot-none">—</span>'}</td>
          </tr>`;
        }).join('');
      }
    }
    const lowCap = pc.lowP ? ' · 회복률 5% 미만이라 평소 65~75% 선에서 안내 — 더 큰 ml 포션을 권장' : '';
    const auxTxt = pc.auxPerSec > 0
      ? ` · 보조 회복 ${mbFmt2(pc.auxPerSec)}/초 (체력회복 ${mbNumStr(pc.hpRegen)}${pc.hasRem ? ` + 리메듐 ${pc.rm.label} ${mbFmt2(pc.remedyPerSec)}` : ''}) → 보정 +${pc.auxOffset}%p`
      : ' · 보조 회복 0/초 → 보정 +0%p';
    setTxt('mbPotLine', `힐링 포션 ${pot.ml}ml = HP +${fmt(pot.heal)} (쿨타임 1초) → 최대 HP ${fmt(st.maxHp)}의 ${pct.toFixed(1)}%${auxTxt} · 평소 ${pc.comfy}% · 빡센 ${pc.hard}%${lowCap}`);
    const tipTxt = pc.hasRem && st.maxMana == null
      ? '리메듐 회복량은 최대 MP의 15%를 포함해 계산해요 — 위 「최대마나」를 넣으면 더 정확해집니다. 재생 패시브(투사 체력회복 +0.3/초)처럼 1초마다 차는 체력회복을 「체력회복(초당)」 칸에 넣어 주세요.'
      : '재생 패시브(투사 체력회복 +0.3/초)·장비 능력치처럼 1초마다 차는 체력회복을 합쳐 「체력회복(초당)」 칸에 넣어 주세요. 리메듐 II·III 회복량은 공개 수치가 없어 I 과 같은 값(15 + 최대 MP × 15%)으로 보수 적용합니다.';
    setTxt('mbPotTip', tipTxt);
  }

  function renderHunt(c) {
    const st = B.st;
    const empty = $('#mbHuntEmpty'); const comfy = $('#mbHuntComfy'); const chal = $('#mbHuntChal');
    const msg = $('#mbHuntMsg'); const tip = $('#mbHuntManaTip'); const pnote = $('#mbHuntPowerNote');
    const cList = $('#mbHuntComfyList'); const hList = $('#mbHuntChalList'); const note = $('#mbHuntNote');
    if (note) note.textContent = '정렬: 밀집도 내림차순 → 마리수 내림차순 · 200마리 이상은 「몰림 주의」 · ' + (MB_GROUNDS.length ? `24시간 필드 ${MB_GROUNDS.length}곳` : '24시간 필드') + '(던전·광산·수련장·길드던전 제외) 기준';
    if (pnote) pnote.textContent = st.power != null ? `위 「전투력」 입력칸의 ${fmt(st.power)} 기준 — 권장 전투력 70~93% / 93~108%` : '위 「전투력」 입력칸에 내 전투력을 넣으면 여기에 추천이 나와요.';
    const deficit = !!(c && c.hasRegen && !c.ok24);
    if (tip) tip.hidden = !(deficit && st.power != null);
    const dataMissing = MB_GROUNDS.length === 0;
    if (st.power == null || dataMissing) {
      if (empty) {
        empty.hidden = false;
        empty.textContent = dataMissing ? '사냥터 정보를 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '내 전투력을 입력하면 솔플 쾌적 사냥터(70~93%)와 동급·도전 사냥터(93~108%)를 추천해요.';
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

  function renderRecSummary(rec, c, st) {
    const sum = $('#mbRecSummary'); const btn = $('#mbPlanApply');
    if (btn) btn.disabled = !rec;
    if (!sum) return;
    if (!rec) {
      sum.className = 'mb-rec-sum is-empty';
      sum.textContent = `마나회복(초당)을 입력하면 ${st.job} 스킬을 ✅ 유지 / ⚠️ 고민 / ❌ OFF 로 자동 분류해요.`;
      return;
    }
    sum.className = 'mb-rec-sum';
    if (rec.impossible) {
      sum.textContent = `24시간 예산 ${mbFmt2(rec.budget)}/초 — 리메듐·더블어택만으로도 24시간이 부족해요. ${st.job} 스킬 ${rec.counts.off}개 모두 ❌ OFF 권장 (리메듐 단계를 낮추거나 전투 설정에서 회복·버프 스킬 마나 무시를 켜 보세요) · ${MB_REC_ASSUME}`;
      return;
    }
    const parts = [`자동 추천 (${st.job}) — ✅ 유지 ${rec.counts.keep}${rec.sel.length ? ` (${rec.sel.join(', ')})` : ''}`, `⚠️ 고민 ${rec.counts.think}`, `❌ OFF ${rec.counts.off}`, `24시간 예산 ${mbFmt2(rec.budget)}/초`];
    // el-v28: 「하나만 선택 권장」은 ⚠️ 고민이 2개 이상일 때만 — 1개면 요약만으로 충분
    if (rec.counts.think >= 2) parts.push('⚠️ 고민 스킬은 따로 켜면 24시간이 밀려요 — 하나만 선택 권장');
    parts.push(MB_REC_ASSUME);
    sum.textContent = parts.join(' · ');
  }

  function renderBuild() {
    if (!B.built || !B.st) return;
    const st = B.st;
    const jobSel = $('#mbJob'); if (jobSel) jobSel.value = st.job;
    const remSel = $('#mbRemedu'); if (remSel) remSel.value = st.remedu;
    const dblIn = $('#mbDbl'); if (dblIn) dblIn.checked = !!st.dbl;
    const potSel = $('#mbPotion'); if (potSel) potSel.value = String(st.potionMl);
    const setNum = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v == null ? '' : String(v); };
    setNum('mbMana', st.mana); setNum('mbPower', st.power); setNum('mbMaxMana', st.maxMana); setNum('mbMaxHp', st.maxHp); setNum('mbHpRegen', st.hpRegen);
    if (B.renderedJob !== st.job) renderBuildSkills();
    const c = mbCompute();
    if (!c) return;
    const rec = mbRecommend(c);
    const list = mbSkillsFor(st.job);
    const byName = {};
    list.forEach((s) => { byName[s.name] = s; });
    $$('#mbSkills .mb-skill').forEach((row) => {
      const name = row.dataset.mbRow;
      const s = byName[name]; if (!s) return;
      const checked = st.sel.indexOf(name) >= 0;
      const cb = row.querySelector('input[data-mb-skill]'); if (cb) cb.checked = checked;
      const stage = mbStageOf(st, name);
      const info = mbStageInfo(s, stage);
      row.dataset.mbStage = String(stage);
      const calc = row.querySelector('.mb-skill-calc');
      if (calc) {
        calc.innerHTML = stage === 1
          ? `MP ${s.mp} / ${s.cd}초 → <b>${mbFmt2(info.perSec)}/초</b>`
          : `MP ${s.mp} / ${info.cd}초${info.est ? ` (추정 −${stage - 1}초)` : ''} → <b>${mbFmt2(info.perSec)}/초</b>`;
      }
      row.querySelectorAll('.mb-stage-btn').forEach((b) => {
        const k = Number(b.dataset.mbStageSet);
        const on = k === stage;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      // el-v27: ✅ 유지 / ⚠️ 고민 / ❌ OFF 추천 배지 · 순수지 · 추천 이유
      const r = rec ? rec.map[name] : null;
      const badge = row.querySelector('[data-mb-rec-badge]');
      const netEl = row.querySelector('[data-mb-rec-net]');
      const whyEl = row.querySelector('[data-mb-rec-why]');
      if (r) {
        row.dataset.mbRec = r.cls;
        if (badge) { badge.textContent = MB_REC_LABEL[r.cls]; badge.className = `mb-rec-badge is-${r.cls}`; }
        if (netEl) {
          // el-v28: 기준 라벨 구분 — ✅ 유지 = 이 스킬 반영 후 남는 예산 · ⚠️ 고민/❌ OFF = 남은 예산 대비 부족분
          const plus = r.cls === 'keep';
          netEl.textContent = plus ? `이 스킬 반영 후 남는 예산 +${mbFmt2(Math.max(0, r.net))}/초` : `남은 예산 대비 −${mbFmt2(r.deficit)}/초`;
          netEl.className = `mb-rec-net ${plus ? 'is-plus' : 'is-minus'}`;
        }
        if (whyEl) whyEl.textContent = mbRecWhy(s, r);
      } else {
        row.dataset.mbRec = 'none';
        if (badge) { badge.textContent = MB_REC_LABEL.none; badge.className = 'mb-rec-badge is-none'; }
        if (netEl) { netEl.textContent = ''; netEl.className = 'mb-rec-net'; }
        if (whyEl) whyEl.textContent = '마나회복(초당)을 입력하면 추천을 계산해요';
      }
    });
    renderRecSummary(rec, c, st);
    const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    setTxt('mbSkillCount', `${c.picked.length} / ${c.list.length}`);
    renderTimeline(c);
    renderSustain(c);
    renderHp(c);
    renderHunt(c);
  }

  function clearBuildMsg() {
    const n = $('#mbImportNote'); if (n) n.textContent = '';
  }

  function bindBuild() {
    const box = $('#manaBuild'); if (!box || box.dataset.bound === '1') return;
    box.dataset.bound = '1';
    box.addEventListener('input', (e) => {
      const t = e.target; if (!t || !B.st) return;
      if (t.id === 'mbMana') { B.st.mana = normManaValue(t.value); clearBuildMsg(); saveBuild(); renderBuild(); }
      else if (t.id === 'mbPower') { B.st.power = normPowerValue(t.value); saveBuild(); renderBuild(); }
      else if (t.id === 'mbMaxMana') { B.st.maxMana = normMaxMana(t.value); saveBuild(); renderBuild(); }
      else if (t.id === 'mbMaxHp') { B.st.maxHp = normMaxHp(t.value); saveBuild(); renderBuild(); }
      else if (t.id === 'mbHpRegen') { B.st.hpRegen = normHpRegen(t.value); saveBuild(); renderBuild(); }
    });
    box.addEventListener('change', (e) => {
      const t = e.target; if (!t || !B.st) return;
      if (t.dataset && t.dataset.mbSkill) {
        const name = t.dataset.mbSkill;
        const cur = Array.isArray(B.st.sel) ? B.st.sel.slice() : [];
        const i = cur.indexOf(name);
        if (t.checked) { if (i < 0) cur.push(name); } else if (i >= 0) cur.splice(i, 1);
        B.st.sel = cur; saveBuild(); renderBuild();
      } else if (t.id === 'mbJob') {
        if (MB_JOBS.indexOf(t.value) >= 0) { B.st.job = t.value; B.st.sel = []; B.st.stages = {}; saveBuild(); renderBuild(); }
      } else if (t.id === 'mbRemedu') {
        if (MB_REMEDU_ORDER.indexOf(t.value) >= 0) { B.st.remedu = t.value; saveBuild(); renderBuild(); }
      } else if (t.id === 'mbDbl') {
        B.st.dbl = !!t.checked; saveBuild(); renderBuild();
      } else if (t.id === 'mbPotion') {
        const ml = Number(t.value);
        if (MB_POTIONS.some((p) => p.ml === ml)) { B.st.potionMl = ml; saveBuild(); renderBuild(); }
      } else if (t.id === 'mbMana') {
        B.st.mana = normManaValue(t.value); saveBuild(); renderBuild();
      } else if (t.id === 'mbPower') {
        B.st.power = normPowerValue(t.value); saveBuild(); renderBuild();
      } else if (t.id === 'mbMaxMana') {
        B.st.maxMana = normMaxMana(t.value); saveBuild(); renderBuild();
      } else if (t.id === 'mbMaxHp') {
        B.st.maxHp = normMaxHp(t.value); saveBuild(); renderBuild();
      } else if (t.id === 'mbHpRegen') {
        B.st.hpRegen = normHpRegen(t.value); saveBuild(); renderBuild();
      }
    });
    box.addEventListener('click', (e) => {
      const t = e.target; if (!t || !t.closest || !B.st) return;
      const ot = t.closest('[data-open-tools]');
      if (ot) {
        if (window.EL_APP && window.EL_APP.openTools) window.EL_APP.openTools(ot.dataset.openTools);
        return;
      }
      if (t.closest('#mbPlanApply')) {
        const rec = mbRecommend(mbCompute());
        if (rec) { B.st.sel = rec.sel.slice(); saveBuild(); renderBuild(); }
        return;
      }
      const potRow = t.closest('[data-mb-pot-ml]');
      if (potRow) {
        const ml = Number(potRow.dataset.mbPotMl);
        if (MB_POTIONS.some((p) => p.ml === ml)) { B.st.potionMl = ml; saveBuild(); renderBuild(); }
        return;
      }
      const stb = t.closest('[data-mb-stage-set]');
      if (stb) {
        const name = stb.dataset.mbStageFor; const k = Number(stb.dataset.mbStageSet);
        if (name && (k === 1 || k === 2 || k === 3) && mbSkillsFor(B.st.job).some((s) => s.name === name)) {
          if (!B.st.stages || typeof B.st.stages !== 'object') B.st.stages = {};
          if (k === 1) delete B.st.stages[name]; else B.st.stages[name] = k;
          saveBuild(); renderBuild();
        }
        return;
      }
      if (t.closest('#mbRecApply')) {
        if (B.rec24) { B.st.sel = B.rec24.slice(); saveBuild(); renderBuild(); }
        return;
      }
      if (t.closest('#mbClear')) { B.st.sel = []; saveBuild(); renderBuild(); }
    });
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const t = e.target; if (!t || !t.closest || !B.st) return;
      const potRow = t.closest('[data-mb-pot-ml]');
      if (!potRow) return;
      e.preventDefault();
      const ml = Number(potRow.dataset.mbPotMl);
      if (MB_POTIONS.some((p) => p.ml === ml)) { B.st.potionMl = ml; saveBuild(); renderBuild(); const again = document.querySelector('#mbPotTableBody [data-mb-pot-ml="' + ml + '"]'); if (again) again.focus(); }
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
        if (b) { if (window.EL_SIM_PANE && window.EL_SIM_PANE.showPane) window.EL_SIM_PANE.showPane(b.dataset.manaOpen); return; }
        if (e.target.closest('#mbImport')) {
          if (!M.st) M.st = readMana();
          if (!B.st) B.st = readBuild();
          const s = manaState();
          const v = Math.round(s.totalT) / 10;
          B.st.mana = normManaValue(v);
          saveBuild(); renderBuild();
          const n = $('#mbImportNote');
          if (n) n.textContent = `수급 계산기 현재 합계 ${fmtManaTenths(s.totalT)} → 내 마나회복 ${v.toFixed(1)} 칸에 적용했어요`;
          return;
        }
        if (e.target.closest('#manaGuildLoad')) {
          if (!M.st) M.st = readMana();
          const g = readGuildLevel();
          if (g != null) {
            M.st.guild = g;
            M.st.guildOverride = false;
            saveMana(); renderMana();
          }
          return;
        }
      });
    }
    window.addEventListener('el-wardrobe-updated', () => { if (M.built) renderMana(); });
    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (e.key === K_WARD || e.key === 'el_m_coll_done' || e.key === 'el_m_guild_sim' || e.key === K_MANA) {
        if (W.built && W.data) { W.lv = readWardrobe(); renderWardrobe(); }
        if (M.built && M.st) { if (e.key === K_MANA) M.st = readMana(); renderMana(); }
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
      else { renderMana(); openBuild(); }
      return;
    }
    loadRates().then((json) => {
      W.data = parseWardrobeRates(json);
      W.lv = readWardrobe();
      if (!W.built) buildWardrobeUI();
      W.built = true;
      M.st = readMana();
      if (!M.built) buildManaUI();
      M.built = true;
      bindOnce();
      if (name === 'wardrobe') renderWardrobe();
      else { renderMana(); openBuild(); }
    }).catch(() => {
      const msg = '<div class="esim-card"><p class="esim-empty">확률표를 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p></div>';
      if (pane) pane.innerHTML = msg;
    });
  }

  window.EL_CALC = {
    ensure,
    // 테스트 · 다른 화면에서 읽는용
    getWardrobe: () => ({ lv: Object.assign({}, W.lv), steps: wardTotalSteps(W.lv), manaTenths: wardManaTenths(W.lv) }),
    getMana: () => { if (!M.st) M.st = readMana(); return manaState(); },
    readWardrobe, readCollManaCount, readGuildLevel, readMana,
    collManaKeys: COLL_MANA_KEYS,
    slots: SLOTS, armorSlots: ARMOR_SLOTS,
    // el-v25 세팅기
    getBuild: () => { if (!B.st) B.st = readBuild(); return { st: Object.assign({}, B.st), calc: mbCompute(), potionCalc: B.st.maxHp != null ? mbPotionCalc(B.st) : null, potionTable: B.st.maxHp != null ? mbPotionTableRows(B.st) : null, skills: MB_SKILLS.length, grounds: MB_GROUNDS.length, rec24: B.rec24 ? B.rec24.slice() : null, recommend: mbRecommend(mbCompute()) }; },
    recommend: () => mbRecommend(mbCompute()),
    readBuild, buildKey: K_BUILD, potions: MB_POTIONS
  };
})();
