/* ELANCIA_M 직업 숙련(JP) 시뮬레이터 — 7전투직업 × 숙련 12종 + 공유 링크 + 다중 저장 슬롯 */
(function () {
  'use strict';

  const root = document.getElementById('simRoot');
  if (!root) return;

  root.innerHTML = `
  <div class="sim-top">
    <p>숙련을 하나씩 찍어보고, 추천 순서나 전부 올렸을 때와 비교해 보세요. 직업과 용도별 추천 배분을 레벨별로 모아 불러올 수도 있어요.</p>
    <div id="sim-jobs" class="sim-jobs" role="group" aria-label="직업 선택"></div>
  </div>
  <div class="sim-bar"><div class="sim-set">
    <label>직업레벨<input id="sim-lv" class="sim-lv" type="number" min="1" max="100" inputmode="numeric"></label>
    <label>보유 JP<input id="sim-jp" class="sim-jp" type="number" min="0" max="400" inputmode="numeric"></label>
    <label>용도<select id="sim-mode"></select></label>
    <div class="sim-left"><span class="muted" id="sim-used"></span><br><b id="sim-rest"></b></div>
  </div><div class="sim-meter"><i id="sim-fill"></i></div></div>
  <div class="sim-acts">
    <button type="button" id="sim-auto" class="sim-primary">추천대로 채우기</button>
    <button type="button" id="sim-mine">내 투사 세팅</button>
    <button type="button" id="sim-cap">100레벨 추천</button>
    <button type="button" id="sim-s3">전부 3단계</button>
    <button type="button" id="sim-s5">전부 5단계</button>
    <button type="button" id="sim-undo">되돌리기</button>
    <button type="button" id="sim-reset">초기화</button>
    <button type="button" id="sim-share">🔗 세팅 공유 링크 복사</button>
  </div>
  <div class="sim-slots" id="sim-slotBox">
    <h3>💾 내 빌드 저장 슬롯</h3>
    <div class="sim-slot-form">
      <input id="sim-slotName" type="text" maxlength="24" placeholder="슬롯 이름 (예: 내 투사, 부캐 악사, PvP용)" aria-label="저장 슬롯 이름">
      <button type="button" id="sim-slotSave">현재 세팅 저장</button>
    </div>
    <div class="sim-slot-list" id="sim-slotList"></div>
  </div>
  <div class="sim-cols">
    <div id="sim-nodes"></div>
    <aside class="sim-side">
      <section><h3>능력치 합계</h3><div id="sim-sum" class="sim-sum"></div><p class="muted" style="margin-top:6px">오른쪽 작은 숫자는 5단계까지 올렸을 때예요.</p></section>
      <section><h3>추천 순서로 한 칸씩</h3>
      <p class="muted">보유 JP 안에서 찍는 순서예요. 줄을 누르면 거기까지 찍힌 상태가 돼요.</p>
      <div class="sim-walk"><button type="button" id="sim-prev">이전 칸</button><button type="button" id="sim-nxt">다음 칸</button></div>
      <ol id="sim-route" class="sim-route"></ol></section>
    </aside>
  </div>
  <div class="sim-lvs" id="sim-lvs" role="group" aria-label="직업레벨"></div>
  <div id="sim-pres" class="sim-pres"></div>
  <section class="sim-all"><h3>전부 올리려면 몇 JP?</h3>
    <p>위 막대는 12종 전부 3단계, 아래 막대는 전부 5단계예요. 레벨당 1JP면 100레벨에 100JP라, 전부 3단계에 거의 닿는 정도예요.</p>
    <div id="sim-all"></div>
  </section>
  <p class="fine">기준: 수치와 비용은 공개 팬 자료(일랜m툴) 기반. 패치로 바뀔 수 있으니 게임 화면과 다르면 게임이 맞아요. 비용은 그 단계까지의 총 JP, JP는 레벨당 1개로 계산해요(직업레벨 35에 35JP였던 실제 화면 기준). 생활 직업 8종은 직업 숙련 자료가 없어 넣지 않았어요.</p>
  `;

  const $ = (id) => document.getElementById('sim-' + id);

  // 이름|능력치|단위|1~5단계 수치|1~5단계 총 JP
  const N = (s) => s.trim().split('\n').map((l, i) => {
    const [n, st, u, v, c] = l.trim().split('|');
    return { n, s: st, u, v: v.split(',').map(Number), c: c.split(',').map(Number), lv: i < 8 ? 1 : [55, 65, 75, 85][i - 8] };
  });
  const R = (s) => s.split(',').map(Number);
  const J = {
    무도가: { m: { 사냥: R('1,0,1,0,1,0,2,2,2,3,3,3,1,4,4,4,5,5,1,2,0,0,8,8,8,3,3,2,10,10,10,8,6'), 버티기: R('1,0,1,0,1,0,4,4,4,6,6,6,5,5,5,4,2,4,1,5,7,7,7,8,8,8,9,9,9,9,11,11,11') }, d: N(`권격 단련|공격력||2,3,5,7,9|1,2,4,8,13
연속 타격|일반 공격력||3,7,10,12,14|1,3,6,10,15
쌍격|추가타|%|1,2,3,4,5|1,3,6,10,15
빠른 공방|공격속도|%|0.01,0.03,0.04,0.05,0.06|1,3,6,10,15
단단한 육체|최대체력||20,30,50,60,70|1,3,6,10,15
내공 회복|체력회복||0.2,0.3,0.5,0.7,0.9|1,3,6,10,15
호신술|일반 방어력||1,2,3,4,5|2,5,8,17,30
흔들리지 않는 자세|상태이상저항|%|3,7,10,13,16|2,5,8,13,20
강철 주먹|추가대미지||1,2,3,4,5|2,5,10,16,25
철포삼|대미지감소||1,2,3,4,5|2,6,12,19,30
급소 지르기|치명타|%|2,5,7,9,11|3,8,15,24,38
명경지수|약화효과저항|%|3,7,10,14,18|3,8,15,24,38`) },
    투사: { m: { 사냥: R('2,0,2,0,2,0,5,5,5,3,3,3,5,0,1,1,6,1,0,5,4,4,8,8,8,9,9,9,2,2,11,11,11'), 보스: R('2,0,2,0,2,0,6,6,6,1,1,1,6,0,3,3,4,4,0,6,3,4,8,8,8,9,9,9,2,2,11,11,11') }, d: N(`창날 연마|무기공격력||3,7,10,12,14|1,3,6,10,15
관통 훈련|방어관통||1,2,3,4,5|1,3,6,17,30
묵직한 찌르기|공격력||3,7,10,12,14|1,2,4,11,17
간격 유지|공격범위||0.1,0.2,0.3,0.4,0.5|1,3,6,10,15
전열 체력|최대체력||20,30,50,60,70|1,2,4,6,10
무리 돌파|일반몬스터 공격력||3,7,10,12,14|2,5,8,10,15
거수 공략|보스몬스터 공격력||3,7,10,12,14|2,5,8,10,15
전열 유지|상태이상저항|%|3,7,10,13,16|2,5,8,13,20
연속 찌르기|추가타|%|2,4,6,8,10|3,8,15,24,38
창끝 집중|추가대미지||1,2,3,4,5|2,6,12,19,30
방진|방어력||1,3,4,4.5,5|3,8,15,24,38
철갑 꿰뚫기|대미지감소무시||1,2,3,4,5|2,5,10,16,25`) },
    검객: { m: { 사냥: R('0,2,0,2,0,2,3,3,3,1,1,1,0,2,4,4,5,2,0,1,1,4,5,3,3,8,8,8,10,10,10,7,7,7'), 보스: R('0,2,0,2,0,2,5,5,3,3,3,1,1,1,5,5,2,4,2,5,0,0,4,4,1,1,3,3,10,10,10,7,7,8,6') }, d: N(`칼날 단련|무기공격력||3,7,10,12,14|1,3,6,10,15
극의|극대화|%|3,5,8,11,14|1,3,6,10,15
절기 연마|스킬 공격력||2,5,7,9,11|1,2,4,7,11
깊은 베기|스킬 추가대미지||3,6,9,11,13|2,5,8,13,20
방어 돌파|방어관통||1,2,3,4,5|1,3,6,17,30
거수 일격|보스몬스터 공격력||3,6,9,11,13|1,2,4,7,11
기력 비축|최대마나||20,30,50,55,60|2,5,8,10,15
버티는 결의|최대체력||20,30,50,65,80|2,5,8,10,15
굳은 자세|대미지감소||1,2,3,4,5|2,5,10,16,25
칼 막기|방어력||1,2,3,4,5|3,8,15,24,38
간파|치명타|%|2,5,7,9,11|3,7,13,21,33
흘려 받기|추가타저항|%|3,6,9,13,16|3,8,15,24,38`) },
    자객: { m: { 사냥: R('0,1,0,1,0,1,2,2,2,4,4,4,5,5,5,2,4,3,2,4,1,0,1,0,9,9,9,9,3,3,7'), PvP: R('0,1,0,1,0,1,6,6,6,3,3,3,6,2,2,2,5,6,2,2,5,5,1,8,8,8,0,10,10,10,4,4,4,4,7') }, d: N(`급소 포착|치명타|%|1,2,3,4,5|1,3,6,13,20
급소 파괴|치명피해|%|2,5,7,10,13|1,3,6,12,20
예리한 단검|무기공격력||1,2,3,4,5|1,2,4,7,11
그림자 발놀림|회피||1,2,3,4,5|2,5,8,17,30
쌍격|추가타|%|1,2,3,4,5|1,3,6,10,16
약점 노출|약화효과적중|%|1,2,3,4,6|1,2,4,7,11
대인 급습|PvP 공격력||3,5,8,11,14|2,5,8,10,15
교란 대응|상태이상저항|%|1,2,3,4,6|2,5,8,10,15
교란술|상태이상적중|%|3,7,10,13,16|3,8,15,24,38
독 바른 칼날|추가대미지||1,2,3,4,5|2,6,12,19,30
급소 감추기|극대화저항|%|2,4,6,10,13|2,5,10,16,25
그림자 갑옷|방어력||1,2,3,4,5|3,8,15,24,38`) },
    궁사: { m: { 사냥: R('0,6,0,6,0,6,2,2,2,4,4,4,6,2,0,3,3,1,7,6,2,0,1,1,3,5,5,5,8,8,8,3,3,9,9,9'), 보스: R('0,7,0,7,0,7,2,2,2,4,4,4,7,2,0,3,3,1,6,7,2,0,1,1,3,5,5,5,8,8,8,3,3,9,9,9') }, d: N(`활시위 단련|무기공격력||3,7,10,12,14|1,3,6,10,15
급소 사격|치명타|%|2,5,7,9,11|1,3,6,17,30
연속 사격|일반 공격력||3,7,10,12,14|1,3,6,7,11
속사|공격속도|%|0.02,0.03,0.05,0.07,0.09|1,3,6,13,20
이중 시위|추가타|%|3,6,9,10,12|1,3,6,17,30
거리 유지|공격범위||0.1,0.2,0.3,0.4,0.5|2,5,8,13,20
사냥꾼의 화살|일반몬스터 공격력||3,7,10,12,14|1,3,6,7,11
거수 추적|보스몬스터 공격력||3,7,10,12,14|1,3,6,7,11
엄폐 사격|대미지감소||1,2,3,4,5|2,5,10,16,25
단련된 몸|최대체력||20,30,50,65,80|2,6,12,19,30
몸 낮추기|방어력||1,2,3,4,5|3,7,13,21,33
숨 고르기|체력회복||0.2,0.4,0.6,0.8,1|3,8,15,24,38`) },
    검사: { m: { '보스 탱커': R('1,2,1,2,1,2,6,6,6,7,7,7,6,2,0,0,2,4,6,3,3,4,0,7,9,9,9,9,10,10,10,11,11,11'), PvP: R('1,2,1,2,1,2,5,5,5,3,3,4,4,7,7,7,2,2,3,4,5,3,5,9,9,9,9,11,11,11,0,6,6'), '혼자 사냥': R('0,0,1,1,1,2,2,2,0,7,7,7,2,0,3,3,2,0,8,8,8,8,8,9,9,9,10,10,11,11,4') }, d: N(`검술 기본|공격력||2,4,6,8,10|2,5,8,13,20
수비 검술|방어력||1,2,3,4,5|1,3,6,17,30
든든한 전열|최대체력||10,20,30,40,50|1,2,4,7,11
치명 대응|치명저항|%|2,5,7,9,11|2,5,8,13,20
연타 대응|추가타저항|%|3,6,9,12,15|2,5,8,13,20
대인 방어|PvP 방어력||1,2,3,4,5|2,5,8,13,20
거수 방어|보스몬스터 방어력||1,2,3,4,5|1,2,4,7,11
치유 친화|받는치유량|%|1,3,4,5,6|1,2,4,7,11
무리 베기|일반몬스터 공격력||3,7,10,13,16|2,5,10,16,25
철벽 수비|대미지감소||1,3,4,5,7|2,6,12,19,30
거수 베기|보스몬스터 공격력||3,7,10,14,18|3,7,13,21,33
불굴|상태이상저항|%|3,7,10,13,16|3,8,15,24,38`) },
    악사: { m: { '파티 힐러': R('0,1,0,1,0,1,2,2,2,3,3,3,0,1,7,7,4,6,0,1,3,3,2,6,6,9,9,9,9,4,4,7,8,8,5'), '혼자 사냥': R('7,1,7,1,7,1,2,2,2,3,3,3,7,1,7,5,1,3,3,2,5,8,8,8,8,10,10,10,9,9,9,6') }, d: N(`치유 선율|치유량|%|3,7,10,13,16|1,3,6,10,15
풍부한 마나|최대마나||10,30,40,50,60|1,2,4,8,13
고른 호흡|마나회복||0.1,0.2,0.3,0.4,0.5|1,3,6,13,20
안정된 연주|최대체력||10,20,30,40,50|1,2,4,7,11
흔들림 없는 연주|상태이상저항|%|3,7,10,13,16|2,5,8,13,20
자기 돌봄|받는치유량|%|3,7,10,13,16|2,5,8,13,20
연주자의 수비|방어력||1,2,3,4,5|2,5,8,17,30
공격 선율|스킬 공격력||3,7,10,12,14|1,3,6,10,15
사냥의 선율|일반몬스터 공격력||3,7,10,13,16|2,5,10,16,25
보호의 화음|대미지감소||1,2,3,4,5|2,6,12,19,30
날선 현|추가대미지||1,2,3,4,5|3,7,13,21,33
흔들림 없는 선율|PvP 치명저항|%|2,5,7,11,14|3,8,15,24,38`) }
  };

  // 무기 도트 (9x9)
  const G = { 무도가: '..#####..|.#######.|.#######.|.#######.|.######..|..#####..|..ooooo..|..ooooo..|.........', 투사: '.......##|......###|.....###.|....o#...|...o.....|..o......|.o.......|o........|.........', 검객: '.......##|......##.|.....##..|....##...|.o.##....|..oo.....|..oo.....|.o..o....|o........', 자객: '.........|......##.|.....###.|....###..|.o.##....|..oo.....|..oo.....|.o..o....|.........', 궁사: '.oo......|o..oo....|o...o#...|o....o...|########.|o....o...|o...o#...|o..oo....|.oo......', 검사: '....#....|....#....|....#....|....#....|....#....|....#....|..ooooo..|....o....|....o....', 악사: 'ooooooo..|o.#.#.o..|o.#.#..o.|o.#.#..o.|o.#.#.o..|o.#.#o...|o.#oo....|ooo......|.........' };
  const glyph = (j) => `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${G[j].split('|').map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${c === '#' ? 'currentColor' : '#ff7a59'}"/>`).join('')).join('')}</svg>`;

  const zero = () => Array(12).fill(0);
  const names = Object.keys(J);
  const MY = [4, 0, 3, 3, 0, 3, 2, 0, 0, 0, 0, 0];
  const KEY = 'el_m_sim';
  const SLOT_KEY = 'el_m_sim_slots';

  let S = { job: '투사', jp: 35, lv: 35, v: 2, mode: {}, b: { 투사: [...MY] } };
  let hist = [];
  let PL = 100;

  const D = () => J[S.job].d;
  const B = () => S.b[S.job] || (S.b[S.job] = zero());
  const M = () => J[S.job].m[S.mode[S.job]] ? S.mode[S.job] : Object.keys(J[S.job].m)[0];
  const at = (n, l) => l ? n.c[l - 1] : 0;
  const val = (n, l) => l ? n.v[l - 1] : 0;
  const cost = (b, d = D()) => d.reduce((a, n, i) => a + at(n, b[i]), 0);
  const f = (x) => String(+(+x).toFixed(2));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function full(j, m, lv) {
    const d = J[j].d, l = zero(), out = [];
    for (const i of J[j].m[m]) out.push([i, ++l[i]]);
    const core = l.map((x, i) => x >= 3 || i > 7 ? 2 : 1);
    for (;;) {
      let k = -1, s = 1e9;
      d.forEach((n, i) => {
        if (l[i] < 5 && n.lv <= lv) {
          const w = (at(n, l[i] + 1) - at(n, l[i])) / core[i];
          if (w < s) { s = w; k = i; }
        }
      });
      if (k < 0) break;
      out.push([k, ++l[k]]);
    }
    return out;
  }

  function route(j = S.job, m = M(), lv = S.lv, jp = S.jp) {
    const d = J[j].d, l = zero();
    let u = 0;
    const r = [];
    for (const [i, s] of full(j, m, lv)) {
      const c = at(d[i], s) - at(d[i], s - 1);
      if (d[i].lv <= lv && l[i] === s - 1 && u + c <= jp) {
        l[i] = s; u += c; r.push({ i, s, c, u, b: [...l] });
      }
    }
    return r;
  }

  const same = (a, b) => a.every((x, i) => x == b[i]);
  function pos(r) {
    const b = B();
    if (b.every((x) => !x)) return 0;
    const k = r.findIndex((x) => same(x.b, b));
    return k < 0 ? -1 : k + 1;
  }
  const push = () => { hist.push(JSON.stringify(S)); if (hist.length > 80) hist.shift(); };
  const act = (fn) => { push(); fn(); draw(); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const toast = (msg) => { if (window.EL_APP && window.EL_APP.toast) window.EL_APP.toast(msg); };

  function draw() {
    const d = D(), b = B(), u = cost(b), rest = S.jp - u, r = route(), p = pos(r);
    $('jobs').innerHTML = names.map((j) => `<button type="button" data-j="${j}" aria-pressed="${j === S.job}">${glyph(j)}${j}</button>`).join('');
    if (document.activeElement !== $('jp')) $('jp').value = S.jp;
    if (document.activeElement !== $('lv')) $('lv').value = S.lv;
    $('mode').innerHTML = Object.keys(J[S.job].m).map((m) => `<option${m === M() ? ' selected' : ''}>${m}</option>`).join('');
    $('used').textContent = `${u} / ${S.jp} 사용`;
    $('rest').textContent = rest < 0 ? `${-rest} 부족` : `${rest} 남음`;
    $('rest').style.color = rest < 0 ? 'var(--hot)' : '';
    $('fill').style.width = Math.min(100, S.jp ? u / S.jp * 100 : u ? 100 : 0) + '%';
    $('fill').style.background = rest < 0 ? 'var(--hot)' : '';
    $('nodes').innerHTML = d.map((n, i) => {
      const l = b[i], lock = n.lv > S.lv, c = l < 5 ? n.c[l] - at(n, l) : 0;
      const msg = lock ? `직업레벨 ${n.lv}에 열려요` : l === 5 ? '최대 단계예요' : `다음: +${f(n.v[l])}${n.u}, ${c}JP 더 필요${c > rest ? ` (${c - Math.max(rest, 0)} 모자람)` : ''}`;
      return `<div class="sim-node${l ? ' on' : ''}${lock ? ' lock' : ''}"><div><span class="sim-nname">${n.n}</span><br>${n.s} <span class="sim-eff">${l ? '+' + f(n.v[l - 1]) + n.u : '없음'}</span></div>
      <div class="sim-pm"><button type="button" id="sim-m${i}" data-i="${i}" data-s="-1" aria-label="${n.n} 내리기"${l ? '' : ' disabled'}>−</button><button type="button" id="sim-p${i}" data-i="${i}" data-s="1" aria-label="${n.n} 올리기"${lock || l === 5 || c > rest ? ' disabled' : ''}>+</button></div>
      <div class="sim-next"><div class="sim-pips" title="각 단계까지의 총 JP">${n.c.map((x, k) => `<i class="${k < l ? 'f' : ''}">${x}</i>`).join('')}</div><div style="margin-top:4px">${msg}</div></div></div>`;
    }).join('');
    const s = {};
    d.forEach((n, i) => { const o = s[n.s] || (s[n.s] = { u: n.u, a: 0, m: 0 }); o.a += val(n, b[i]); o.m += n.v[4]; });
    $('sum').innerHTML = Object.entries(s).sort((x, y) => (y[1].a > 0) - (x[1].a > 0)).map(([k, o]) => `<div${o.a ? '' : ' class="muted"'}><span>${k}</span><b>+${f(o.a)}${o.u} <small>/ ${f(o.m)}${o.u}</small></b></div>`).join('');
    $('route').innerHTML = r.map((x, k) => `<li><button type="button" data-k="${k}" class="${k + 1 === p ? 'cur' : k < p ? 'done' : ''}"><span>${k + 1}</span><span>${d[x.i].n} ${x.s}단계</span><span>+${x.c} → ${x.u}</span></button></li>`).join('') || '<li style="padding:10px;color:var(--ink-soft)">JP를 1 이상 넣어주세요.</li>';
    const cur = $('route').querySelector('.cur');
    if (cur) $('route').scrollTop = cur.parentNode.offsetTop - $('route').offsetTop - 120;
    $('prev').disabled = p === 0;
    $('nxt').disabled = !r.length || p === r.length;
    $('nxt').textContent = p < 0 ? '처음부터 시작' : '다음 칸';
    $('undo').disabled = !hist.length;
    save();
  }

  const go = (r, k) => { S.b[S.job] = k > 0 ? [...r[k - 1].b] : zero(); };

  function trim() {
    for (const j of names) if (S.b[j]) S.b[j] = S.b[j].map((l, i) => J[j].d[i].lv > S.lv ? 0 : l);
  }

  function pres() {
    $('lvs').innerHTML = [35, 55, 65, 75, 85, 100].map((l) => `<button type="button" data-pl="${l}" aria-pressed="${l === PL}">${l}레벨</button>`).join('');
    $('pres').innerHTML = names.flatMap((j) => Object.keys(J[j].m).map((m) => {
      const r = route(j, m, PL, PL), b = r.length ? r[r.length - 1].b : zero();
      return `<div class="sim-pre"><div><span class="sim-pjob">${j}</span><br><span class="muted">${m}, ${cost(b, J[j].d)}JP</span></div><div class="sim-chips">${b.map((l, i) => [l, i]).filter((q) => q[0]).sort((a, c) => c[0] - a[0]).map(([l, i]) => `<span${l === 5 ? ' class="x"' : ''}>${J[j].d[i].n} ${l}</span>`).join('')}</div><button type="button" data-load="${j}|${m}" aria-label="${j} ${m} 불러오기">불러오기</button></div>`;
    })).join('');
  }

  function renderAllBars() {
    const T = names.map((j) => [j, cost(Array(12).fill(3), J[j].d), cost(Array(12).fill(5), J[j].d)]);
    const mx = Math.max(...T.map((t) => t[2]));
    $('all').innerHTML = T.map(([j, a, c]) => `<div class="sim-rowj"><b class="sim-pjob">${j}</b><div><div class="sim-b" style="width:${a / mx * 100}%">${a}JP</div><div class="sim-b t" style="width:${c / mx * 100}%">${c}JP</div></div></div>`).join('');
  }

  function readSlots() {
    try { return JSON.parse(localStorage.getItem(SLOT_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeSlots(slots) {
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(slots)); } catch (e) {}
  }
  function renderSlots() {
    const slots = readSlots();
    const keys = Object.keys(slots);
    const el = $('slotList');
    if (!keys.length) {
      el.innerHTML = '<p class="muted">저장된 슬롯이 없어요. 위에 이름을 적고 “현재 세팅 저장”을 눌러 보세요.</p>';
      return;
    }
    el.innerHTML = keys.map((name) => {
      const s = slots[name];
      const job = s && J[s.job] ? s.job : '-';
      const used = s && J[s.job] ? cost(s.b[s.job] || zero(), J[s.job].d) : 0;
      return `<div class="sim-slot-item"><b>${esc(name)}</b><span class="sim-slot-meta">${job} · Lv.${s.lv} · JP ${s.jp} · ${used}JP 사용</span><button type="button" data-slot-load="${esc(name)}">불러오기</button><button type="button" class="danger" data-slot-del="${esc(name)}">삭제</button></div>`;
    }).join('');
  }

  function encodeShare() {
    const payload = { job: S.job, lv: S.lv, jp: S.jp, mode: M(), build: [...B()] };
    const json = JSON.stringify(payload);
    return btoa(unescape(encodeURIComponent(json))).replace(/=+$/, '');
  }
  function decodeShare(str) {
    try {
      let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const json = decodeURIComponent(escape(atob(b64)));
      const p = JSON.parse(json);
      if (!p || !J[p.job] || !Array.isArray(p.build) || p.build.length !== 12) return null;
      if (!p.build.every((x) => Number.isInteger(x) && x >= 0 && x <= 5)) return null;
      const lv = Math.max(1, Math.min(100, parseInt(p.lv, 10) || 35));
      const jp = Math.max(0, Math.min(400, parseInt(p.jp, 10) || 35));
      return { job: p.job, lv, jp, v: 2, mode: { [p.job]: J[p.job].m[p.mode] ? p.mode : Object.keys(J[p.job].m)[0] }, b: { [p.job]: p.build } };
    } catch (e) { return null; }
  }
  function applyState(ns) {
    if (!ns || !J[ns.job]) return false;
    S = clone(ns);
    if (!S.mode) S.mode = {};
    if (!S.b) S.b = {};
    if (!S.b[S.job]) S.b[S.job] = zero();
    S.v = 2;
    hist = [];
    draw();
    return true;
  }
  function loadFromHash() {
    const h = location.hash || '';
    if (!h.startsWith('#sim=')) return false;
    const st = decodeShare(h.slice(5));
    if (!st) return false;
    applyState(st);
    save();
    return true;
  }

  // ── 이벤트 ──
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const x = t.dataset;
    if (x.slotLoad) {
      const slots = readSlots();
      if (slots[x.slotLoad] && applyState(slots[x.slotLoad])) { hist = []; toast(`💾 "${x.slotLoad}" 빌드를 불러왔어요`); }
      return;
    }
    if (x.slotDel) {
      const slots = readSlots();
      delete slots[x.slotDel];
      writeSlots(slots);
      renderSlots();
      toast(`🗑️ "${x.slotDel}" 슬롯을 삭제했어요`);
      return;
    }
    if (x.pl) { PL = +x.pl; pres(); return; }
    if (x.load) {
      const [j, m] = x.load.split('|');
      act(() => { S.job = j; S.mode[j] = m; S.lv = S.jp = PL; trim(); const r = route(); go(r, r.length); });
      const jobsEl = $('jobs'); if (jobsEl && jobsEl.scrollIntoView) jobsEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (x.j) { S.job = x.j; draw(); return; }
    if (x.s) { act(() => { B()[+x.i] += +x.s; }); return; }
    if (x.k) { e.preventDefault(); const r = route(); act(() => go(r, +x.k + 1)); return; }
  });

  $('slotSave').addEventListener('click', () => {
    const input = $('slotName');
    const name = (input.value || '').trim() || `${S.job} Lv.${S.lv} 세팅`;
    const slots = readSlots();
    slots[name] = clone(S);
    writeSlots(slots);
    input.value = '';
    renderSlots();
    toast(`💾 "${name}" 슬롯에 저장했어요`);
  });

  $('share').addEventListener('click', () => {
    const token = encodeShare();
    const url = location.origin + location.pathname + location.search + '#sim=' + token;
    try { history.replaceState(null, '', '#sim=' + token); } catch (e) { location.hash = 'sim=' + token; }
    const done = () => toast('🔗 공유 링크를 복사했어요 — 열면 이 세팅이 그대로 복원돼요');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => { window.prompt('아래 링크를 복사하세요', url); });
    } else {
      const ta = document.createElement('textarea');
      ta.value = url; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.prompt('아래 링크를 복사하세요', url); }
      ta.remove();
    }
  });

  $('jp').addEventListener('input', (e) => { S.jp = Math.max(0, Math.min(400, parseInt(e.target.value, 10) || 0)); draw(); });
  $('jp').addEventListener('blur', () => draw());
  $('lv').addEventListener('focus', push);
  $('lv').addEventListener('input', (e) => { S.lv = S.jp = Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 1)); draw(); });
  $('lv').addEventListener('blur', () => { trim(); draw(); });
  $('cap').addEventListener('click', () => act(() => { S.lv = S.jp = 100; const r = route(); go(r, r.length); }));
  $('mode').addEventListener('change', (e) => act(() => { S.mode[S.job] = e.target.value; }));
  $('auto').addEventListener('click', () => { const r = route(); act(() => go(r, r.length)); });
  $('mine').addEventListener('click', () => act(() => { S.job = '투사'; S.jp = 35; S.lv = 35; S.b.투사 = [...MY]; }));
  const all = (n) => act(() => { S.lv = 100; S.b[S.job] = Array(12).fill(n); S.jp = cost(B()); });
  $('s3').addEventListener('click', () => all(3));
  $('s5').addEventListener('click', () => all(5));
  $('undo').addEventListener('click', () => { if (hist.length) { S = JSON.parse(hist.pop()); draw(); } });
  $('reset').addEventListener('click', () => act(() => { S.b[S.job] = zero(); }));
  $('prev').addEventListener('click', () => { const r = route(), p = pos(r); act(() => go(r, p < 0 ? r.length : p - 1)); });
  $('nxt').addEventListener('click', () => { const r = route(), p = pos(r); act(() => go(r, p < 0 ? 1 : p + 1)); });

  window.addEventListener('hashchange', () => {
    if (loadFromHash() && window.EL_APP && window.EL_APP.switchTab) window.EL_APP.switchTab('sim');
  });

  // ── 초기화 ──
  const ok = (s) => s && J[s.job] && s.b && s.mode;
  function start() {
    if (loadFromHash()) return;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (ok(s)) S = s;
    if (!S.v) { S.v = 2; S.lv = Math.max(1, Math.min(100, S.jp)); }
    draw();
  }

  pres();
  renderAllBars();
  renderSlots();
  start();

  // 내부 테스트·백업용 핸들
  window.EL_SIM = {
    getState: () => clone(S),
    applyState: (s) => { const r = applyState(s); save(); return r; },
    refresh: () => { draw(); renderSlots(); },
    J, cost, route, MY
  };
})();
