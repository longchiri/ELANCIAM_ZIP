/* ELANCIA_M el-v19 — 꿀팁 게시판 (window.EL_TIPS)
 * 한국 서버(2026-12-01 정식 오픈 이후 · v1.2.6) 확인 데이터만으로 정리한 오리지널 게시판.
 * 목록(분류 칩 필터 + 행) → 글 클릭 → 본문 보기(← 목록으로).
 * 데이터는 이 파일(arr categories · articles)에 정적으로 둔다. 외부 요청·외부 라이브러리 없음. */
(function () {
  'use strict';

  const CATS = [
    { key: 'all', label: '전체' },
    { key: 'spend', label: '과금별 로드맵' },
    { key: 'job', label: '직업 세팅' },
    { key: 'growth', label: '육성/내실' },
    { key: 'hunt', label: '사냥/설정' },
    { key: 'event', label: '이벤트/출석' }
  ];
  const CAT_LABEL = {};
  CATS.forEach((c) => { CAT_LABEL[c.key] = c.label; });

  const NOTE_BALANCE = '<p class="tp-note">공개 기준 — 밸런스 패치에 따라 달라질 수 있음</p>';
  const NOTE_VER = '<p class="tp-note">공개 기준 — v1.2.6(2026-12-29) · 확인 2027-01-01</p>';

  const ARTICLES = [
    {
      id: 'spending-roadmap',
      cat: 'spend',
      title: '무과금 · 소과금 · 중과금 · 핵과금 단계별 육성 로드맵',
      summary: '멤버십·스타터 패키지·패스 구조와 주간 한도를 먼저 나누고, 과금 규모별 AI 모드·시간제·수집 동선을 짭니다.',
      body: `
        <p class="tp-p">결제 전에 무엇이 계정에 영구히 남고, 무엇이 매주 반복되는지부터 나눠야 합니다. 한국 서버 v1.2.6 기준 확인 내용만 정리했습니다.</p>
        <h4 class="tp-h">확인된 상품 구조</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>상품</th><th>가격 · 기간</th><th>내용</th></tr></thead>
          <tbody>
            <tr><td>월간 멤버십</td><td>9,900원 / 28일</td><td>AI 모드 24시간 · 개인 거래 · 소야 고용 계약서</td></tr>
            <tr><td>스타터 패키지</td><td>5,500원</td><td>캐릭터당 1회 구매</td></tr>
            <tr><td>토벌 패스 · 강화 패스 · 소환 패스</td><td>가격 미확인</td><td>시즌 패스 구조만 확인됐습니다. 판매 가격·보상은 업데이트마다 달라질 수 있어 단정하지 않습니다 — 인게임 상점에서 확인하세요.</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">매주 반복되는 한도 (갈리드)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>항목</th><th>주간 한도</th><th>비용</th></tr></thead>
          <tbody>
            <tr><td>공명석</td><td>200개</td><td>개당 5,000G × 200 = <b>1,000,000G</b></td></tr>
            <tr><td>장신구 마법부여석</td><td>13개</td><td>보석 상점 25,000G×3 + 길드 상인 2,500코인×10</td></tr>
            <tr><td>보석 상점 마법 부여석 3종</td><td>각 3개</td><td>무기 10,000G×3 · 방어구 5,000G×3 · 장신구 25,000G×3 = <b>120,000G</b></td></tr>
            <tr><td>주간 상점 갈리드 합계</td><td>—</td><td>공명석 1,000,000G + 부여석 120,000G + 라스의 깃 10,000G = <b>1,130,000G</b></td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">이 합계는 <b>하루 숙제 → 전체 숙제</b>의 주간 그룹에 표시되는 주간 상점 예상 갈리드와 같은 숫자입니다. 갈리드가 부족하면 공명석·부여석·라스의 깃 순서로 우선순위를 정하세요.</p>
        <h4 class="tp-h">우선 투자 순서</h4>
        <ol class="tp-list">
          <li><b>명중 · 내실</b> — 수집품도감(마나회복 36건 +3.6 · 명중 150건 +83), 의상실 120단계, 석판 저비용 구간처럼 계정에 영구히 남는 것을 먼저.</li>
          <li><b>공명 · 의상실 마일스톤 · 석판</b> — 주간 한도가 정해진 공명석(주 200개)과 마법부여석(주 13개)을 꾸준히 소진.</li>
          <li><b>강화 · 뽑기</b> — 강화는 +2까지 파괴가 없고 +2→+3부터 파괴 34% · 성공 66%입니다. 뽑기(펫·탈것)는 수집 도감과 함께 천천히.</li>
        </ol>
        <h4 class="tp-h">과금 규모별 동선</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구분</th><th>핵심 선택</th><th>AI 모드 · 시간제 운영</th><th>수집 동선</th></tr></thead>
          <tbody>
            <tr><td>무과금</td><td>결제 없음</td><td>AI 모드 8시간(오프라인) · 유료 복구 한도 09:00 초기화 · 시간제 던전은 일 1시간 그룹부터</td><td>매일 05:00·09:00 숙제 → 수집품도감 → 의상실 → 석판 → 공명</td></tr>
            <tr><td>소과금</td><td>월간 멤버십(9,900원 / 28일) 우선</td><td>AI 모드 24시간 + 개인 거래 + 소야 고용 계약서 · 시간제 던전 소진</td><td>멤버십의 24시간 AI로 수집·도감을 먼저 완성</td></tr>
            <tr><td>중과금</td><td>멤버십 + 스타터 패키지(5,500원 · 캐릭터당 1회) + 패스</td><td>시간제 던전(일 1h · 주 7h) 소진 + 유료 복구 활용</td><td>명중·마나회복을 확보한 뒤 강화 +5 구간과 공명 조율</td></tr>
            <tr><td>핵과금</td><td>멤버십 + 모든 패스 + 주간 한도 전부</td><td>공명석 200개·마법부여석 13개를 매주 소진 · 유료 복구로 사냥 시간 극대화</td><td>의상실 120단계 · 강화 · 펫·탈것 수집까지 한 번에</td></tr>
          </tbody>
        </table></div>
        <p class="tp-note">공개 기준 — 상품 구성과 가격은 업데이트·상점에 따라 달라질 수 있음</p>`
    },
    {
      id: 'job-settings',
      cat: 'job',
      title: '7직업별 핵심 세팅 가이드',
      summary: '무도가·투사·검객·자객·궁사·검사·악사 — 1·2순위 스탯과 획득처, 실측 스킬 수치, 추천 공명, 어빌리티 15/35/55 마일스톤.',
      body: `
        <p class="tp-p">1·2순위 스탯은 공개된 직업별 우선 능력치 기준이고, 스킬 수치는 <b>도감 성장 데이터의 실측값</b>만 옮겼습니다.</p>
        <h4 class="tp-h">직업별 1·2순위 스탯 · 추천 공명 · 대표 스킬</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>직업(무기)</th><th>1순위 스탯 (획득처)</th><th>2순위 스탯 (획득처)</th><th>추천 공명</th><th>대표 스킬 (실측 수치)</th></tr></thead>
          <tbody>
            <tr><td><b>무도가</b> (격투)</td><td>공격속도 (반지 강화 · 직업 숙련)</td><td>일반 공격력 (펫 · 탈것 · 수집)</td><td>불 기본 · 명중 부족 시 공진 명중</td><td>선풍각 — 5초간 0.25초마다 공격력 22% / 생기 흡수 — 공격력 105% · 피해의 35% 회복 / 돌려차기 — 100% · 2초 기절 / 몸통 지르기 — 85% 접근</td></tr>
            <tr><td><b>투사</b> (창)</td><td>방어관통 (숙련 · 수집)</td><td>스킬 공격력 (수집)</td><td>불 기본 · PK는 물</td><td>심판의 창 — 돌진 135% · 5초 속박 / 대지 파쇄 — 160% / 나선격 — 80%×2 · 3초 속박 / 질풍격 — 140%</td></tr>
            <tr><td><b>검객</b> (도)</td><td>상태이상적중 (패시브 · 땅 공명)</td><td>스킬 공격력 (숙련 · 석판)</td><td>땅 (기절 연계)</td><td>단죄의 검 — 돌진 175% · 3초 기절 / 단절의 칼날 — 160% · 3초 기절 / 절명참 — 160% · 기절 대상 추가타 / 전투 회복 — 20 + 최대 HP 6%</td></tr>
            <tr><td><b>자객</b> (단검)</td><td>치명피해 (숙련 · 수집)</td><td>치명타 (패시브 · 수집)</td><td>PK는 물 · 사냥은 불</td><td>암흑의 낙인 — 50%×4 · 이동 불가 / 은신 — 15초 은신 후 10초 치명타 +5 / 침묵의 칼날 — 치명타 +10 · 150% · 5초 침묵 / 암습 — 150%</td></tr>
            <tr><td><b>궁사</b> (활)</td><td>공격속도 (반지 강화 · 숙련)</td><td>무기공격력 (숙련 · 공명)</td><td>불 기본 · 명중 부족 시 공진 명중</td><td>선고 — 145% · 버프 제거 · 2초 속박 / 이연사 — 70%×2 / 집중 공격 — 120% / 제련 — 600초 무기 피해 +1 / 냉철한 조준 — 공격 4회마다 공격력 15% 추가 피해</td></tr>
            <tr><td><b>검사</b> (검)</td><td>최대체력 (수집 · 탈것)</td><td>방어력 (수집 · 숙련)</td><td>물 (PK 생존)</td><td>철옹성 — 15초 상태이상 저항 +7 · 방어 +7 / 가호의 방패 — 8초 보호막 20 + 최대체력 12% / 응전 — 125% · 3초 방어 +5 / 강타 — 130%</td></tr>
            <tr><td><b>악사</b> (하프)</td><td>최대마나 (숙련 · 수집)</td><td>치유량 (패시브 · 숙련)</td><td>불 기본 · PK는 물</td><td>치유의 찬가 — 145 + 최대 MP 40% / 생명의 울림 — 62 + 최대 MP 6% / 치유의 손길 — 35 + 최대 MP 19% / 축복의 선율 — 300초 기본피해 +3 / 영감 — MP 회복 +0.3</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">공용 스킬 (실측 수치)</h4>
        <ul class="tp-list">
          <li><b>더블어택</b> (고급 · 재사용 180초 · MP 10) — 300초 동안 추가타 확률 +5</li>
          <li><b>리메듐</b> (고급 · 재사용 8초 · MP 6) — 체력 즉시 회복 (15 + 최대 MP의 15%)</li>
          <li><b>정밀 감각</b> (일반 패시브) — 명중 +1 · <b>신체 단련</b> (일반 패시브) — 방어 +1</li>
          <li><b>궤적 간파</b> (고급 패시브) — 치명타 +2 · <b>생명 증폭</b> (영웅 패시브) — 최대체력 +100 · <b>강철 수호</b> (영웅 패시브) — 방어 +3</li>
        </ul>
        <h4 class="tp-h">어빌리티 15 / 35 / 55 마일스톤</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>어빌리티</th><th>내용</th><th>운영</th></tr></thead>
          <tbody>
            <tr><td><b>15</b></td><td>전직 — 전직 전까지는 경험치 손실</td><td>모든 무기를 15까지 올려 전직하고 업적 보상·업적 코인을 챙깁니다.</td></tr>
            <tr><td><b>35</b></td><td>스킬북 업적 보상 구간</td><td>주력 무기 35를 먼저. 궁사는 35에서 이연사 스킬북을 받습니다.</td></tr>
            <tr><td><b>55</b></td><td>핵심 패시브·영웅 스킬북 구간</td><td>주력 무기 55를 목표로, 나머지 무기는 15 전직까지.</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>추천 공명 방향</b> — 불 기본, 명중이 부족하면 공진 명중, 검객은 기절 연계 땅, PK는 물.</p>
        ${NOTE_BALANCE}`
    },
    {
      id: 'luka-trial',
      cat: 'growth',
      title: '루카의 사냥 시험 1~10단계 돌파 가이드',
      summary: '루카(로랜시아 아쳐 길드 1476, 1079) 사냥 시험의 단계별 해금 레벨·선행·보상과 이용자 통과 사례, 준비물.',
      body: `
        <p class="tp-p">루카는 로랜시아 아쳐 길드(1476, 1079)에 있습니다. 모든 단계는 <b>제한 시간 안에 시험장의 몬스터를 모두 처치</b>하고 루카에게 보고하는 방식입니다.</p>
        <p class="tp-p"><button type="button" class="btn small primary" data-tips-map="lorancia|Rn루카">지도에서 루카 보기</button></p>
        <h4 class="tp-h">1~10단계 해금 레벨 · 선행 · 보상</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>해금 Lv</th><th>선행 메인 퀘스트</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>1단계</td><td>Lv.13</td><td>키큰숲 목초지</td><td>루카의 증표 · 로랜시아 공헌 주화 ×10</td></tr>
            <tr><td>2단계</td><td>Lv.18</td><td>루카의 호출</td><td>루카의 증표 · 로랜시아 공헌 주화 ×10</td></tr>
            <tr><td>3단계</td><td>Lv.23</td><td>루카의 호출</td><td>루카의 증표 · 로랜시아 공헌 주화 ×10</td></tr>
            <tr><td>4단계</td><td>Lv.34</td><td>물안개 외딴섬</td><td>루카의 증표 · 로랜시아 공헌 주화 ×15</td></tr>
            <tr><td>5단계</td><td>Lv.36</td><td>마을 동쪽 들판</td><td>루카의 증표 · 로랜시아 공헌 주화 ×15</td></tr>
            <tr><td>6단계</td><td>Lv.40</td><td>서북 구릉지</td><td>루카의 증표 · 로랜시아 공헌 주화 ×15</td></tr>
            <tr><td>7단계</td><td>Lv.48</td><td>남부 평원</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>8단계</td><td>Lv.61</td><td>중앙 웅덩이 지대</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>9단계</td><td>Lv.76</td><td>동부 벼랑 지대</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>10단계</td><td>Lv.88</td><td>북동 고원</td><td>루카의 증표 · 로랜시아 공헌 주화 ×30</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">수집 보상 — <b>루카의 증표 외 10종</b>을 도감에 등록하면 명중 +0.5 · 최대체력 +10 · 방어력 +0.5가 오릅니다.</p>
        <h4 class="tp-h">이용자 통과 사례 — 전투력 기준 (참고용)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>이용자 통과 사례</th></tr></thead>
          <tbody>
            <tr><td>1단계</td><td>약 900</td></tr>
            <tr><td>2단계</td><td>1,300~1,400</td></tr>
            <tr><td>3단계</td><td>1,750~1,800</td></tr>
            <tr><td>4단계</td><td>2,600~2,900</td></tr>
            <tr><td>5단계</td><td>3,500~3,800</td></tr>
            <tr><td>6~7단계</td><td>4,300~4,600</td></tr>
            <tr><td>8단계</td><td>5,312 성공 · 5,091 실패 사례</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>이용자 통과 사례</b>는 공개 커뮤니티에 올라온 개인 기록이며 직업·어빌리티·장비에 따라 달라집니다. 9~10단계는 공개 사례가 아직 적어 표에 넣지 않았습니다.</p>
        <h4 class="tp-h">돌파 준비물</h4>
        <ul class="tp-list">
          <li><b>스피드 포션</b> — 돌파 직전 공격속도 보조</li>
          <li><b>가드 포션</b> — 방어 보조</li>
          <li><b>바람의 축복 선택 상자</b> — 돌파 직전에 사용</li>
          <li>자동 전투보다 직접 조작으로, 남은 시간이 넉넉할 때 도전하세요.</li>
        </ul>
        ${NOTE_BALANCE}`
    },
    {
      id: 'ai-mode-pk',
      cat: 'hunt',
      title: 'AI 모드 & PK 탐색 추천 세팅',
      summary: '탐색 20m · 회복 스킬 HP 65~70% · 스킬 마나 30~40% · 회복·버프 마나 무시 ON · 사냥터 기준 · PK 탐색 필터를 한 번에.',
      body: `
        <h4 class="tp-h">사냥 · AI 모드 설정</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>항목</th><th>권장값</th><th>메모</th></tr></thead>
          <tbody>
            <tr><td>탐색 범위</td><td>20m</td><td>가까운 몬스터 위주로 둘러봅니다.</td></tr>
            <tr><td>회복 스킬 HP 기준</td><td>65~70%</td><td>2계정(듀얼) 동시 진행이면 50%</td></tr>
            <tr><td>스킬 사용 마나 기준</td><td>30~40%</td><td>액티브 남발 방지</td></tr>
            <tr><td>회복 · 버프 마나 무시</td><td>ON</td><td>v1.2.3~ 회복 스킬에도 마나 기준이 적용돼 반드시 켭니다.</td></tr>
            <tr><td>사냥터 기준</td><td>내 투력 -300~400</td><td>포션 소모를 줄이는 권장 구간</td></tr>
            <tr><td>유료 복구 한도</td><td>09:00 초기화</td><td>유료 복구 허용 계정은 하루 한도 무제한(기본 10회) — 설정에서 변경</td></tr>
            <tr><td>가방 · 물약</td><td>물약 1,000~2,000개 · 빈칸 확보</td><td>AI 모드 중 자동 구매는 없습니다.</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">PK 탐색 필터</h4>
        <ol class="tp-list">
          <li>화면 우측 상단 <b>주변 탐색</b> 설정을 엽니다.</li>
          <li>갱신 주기 <b>3초</b>로 조정합니다.</li>
          <li><b>파티원 · 길드 · 기타</b> 체크를 해제합니다.</li>
          <li>적대 길드 · 표시한 적만 붉게 표시됩니다.</li>
        </ol>
        <h4 class="tp-h">알아 둘 점</h4>
        <ul class="tp-list">
          <li>AI 모드는 몬스터를 찾아 이동하며 사냥합니다 — 제자리 사냥은 되지 않고 파티 사냥도 불가합니다.</li>
          <li>PK 지역(로랜시아 하수도 등)은 AI 모드 중에도 위험합니다. 채광은 에필로리아 광산을 권장합니다.</li>
          <li>일정(던전 · 낚시 · 채광)은 시간이 소진된 던전을 자동으로 건너뛰고, 마지막에는 필드 사냥터를 등록합니다. 낚시는 미끼를 미리 채워야 합니다.</li>
        </ul>
        ${NOTE_VER}`
    },
    {
      id: 'reset-mistakes',
      cat: 'growth',
      title: '초기화 시각 & 놓치기 쉬운 실수 모음',
      summary: '매일 05:00 · 09:00 · 월요일 05:00 초기화와 초반에 자주 놓치는 함정 6가지.',
      body: `
        <h4 class="tp-h">초기화 시각 (한국 시간)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>시각</th><th>초기화 대상</th></tr></thead>
          <tbody>
            <tr><td><b>매일 05:00</b></td><td>길드 출석 · 기부, 일일 상점, 일일 시간제 던전(각 1시간), 설산 파티 던전, 인연 우편</td></tr>
            <tr><td><b>매일 09:00</b></td><td>일일 의뢰판 3회(무료 갱신 2회), AI 유료 복구 한도</td></tr>
            <tr><td><b>매주 월요일 05:00</b></td><td>광산 · 해저/비밀 동굴 7시간, 주간 상점(공명석 · 마법 부여석 등), 길드 던전 뒤틀린 맹약의 미궁</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">놓치기 쉬운 실수</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>실수</th><th>내용</th></tr></thead>
          <tbody>
            <tr><td>어빌리티 15 전직 누락</td><td>무기 어빌리티 15에서 전직하지 않으면 그 뒤 구간 경험치가 손실됩니다. 업적 보상·업적 코인도 놓칩니다.</td></tr>
            <tr><td>거래 가능 별가루로 마나 포션 제작</td><td>별가루는 거래 시 2,000~3,000G로 마나 포션보다 비쌉니다. 그대로 제작하면 역손해 — 마나 포션은 상점에 없고 연금술로만 만듭니다.</td></tr>
            <tr><td>소야 철거 후 재구매</td><td>소야를 철거하면 마틸다 NPC에게서 소야 고용 계약서를 <b>50,000G</b>에 다시 사야 합니다. v1.2.6부터는 철거 7일 전에 계약을 연장할 수 있습니다.</td></tr>
            <tr><td>강화 무리</td><td>+0→+1, +1→+2는 100% 성공(파괴 없음). +2→+3부터 파괴 34% · 성공 66% — 안전 강화(+2)에서 멈추고 내실에 투자하세요.</td></tr>
            <tr><td>히든 퀘스트 고유 보상 판매</td><td>도감 등록·수집 능력치로 이어지는 고유 보상은 팔지 말고 도감에 먼저 등록합니다.</td></tr>
            <tr><td>수집 재료 전부 소진</td><td>마을 퀘스트 재료로 쓰이는 수집 아이템은 2~3개씩 남겨 두고, 남는 재료만 판매합니다.</td></tr>
          </tbody>
        </table></div>
        ${NOTE_BALANCE}`
    },
    {
      id: 'accuracy-mana',
      cat: 'growth',
      title: '명중 & 마나회복 우선 확보 가이드',
      summary: '마나회복 6대 수급처와 명중을 올리는 순서. 마나회복 계산기로 내 합계를 바로 확인하세요.',
      body: `
        <h4 class="tp-h">마나회복 6대 수급처</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>수급처</th><th>수치</th><th>조건 · 메모</th></tr></thead>
          <tbody>
            <tr><td>장신구 마법부여</td><td>슬롯 최대 +0.5</td><td>3번 슬롯 마나회복 +0.1~+0.5 (장신구 영웅·전설) · 주간 부여석 13개 한도</td></tr>
            <tr><td>의상실</td><td>각 +0.1 (합 +0.4)</td><td>👢 신발 8종 · 👖 하의 12종 · 👕 상의 16종 · 🪖 투구 20종</td></tr>
            <tr><td>수집품도감</td><td>36건 × +0.1 = 최대 +3.6</td><td>도감에서 체크한 마나회복 항목만 합산</td></tr>
            <tr><td>공명 땅</td><td>6점 +0.1 · 12점 +0.2</td><td>속성별 공명 효과 26단계 표 기준</td></tr>
            <tr><td>길드 연구 마나 순환</td><td>Lv.1 +0.1 · Lv.2 +0.2 · Lv.3 +0.3</td><td>길드 연구 29종 중 하나</td></tr>
            <tr><td>악사 패시브 영감</td><td>+0.3</td><td>하프 패시브(일반) — 악사 전용</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><button type="button" class="btn small primary" data-tips-sim="mana">마나회복 수급 계산기 열기</button> <button type="button" class="btn small" data-tips-sim="wardrobe">의상실 마일스톤 계산기 열기</button></p>
        <h4 class="tp-h">명중 수급 순서</h4>
        <ol class="tp-list">
          <li><b>공용 패시브 정밀 감각</b> — 명중 +1. 스킬 선택 상자에서 우선으로 챙깁니다.</li>
          <li><b>장비</b> — 신발·투구의 명중 옵션을 먼저, 그다음 무기·장신구 순서.</li>
          <li><b>수집품도감</b> — 명중 항목 150건, 전체 합계 +83 (2,081건 도감 기준).</li>
          <li><b>의상실</b> — 하의 4 · 상의 8 · 투구 12 · 신발 20 (+0.5씩, 합 +2).</li>
          <li><b>공명</b> — 공기(공진 명중 계열)로 보완. 불 기본 빌드에서 명중이 부족하면 공진 명중으로 전환합니다.</li>
          <li><b>별자리(명중 계열) · 석판</b> — PvE 명중을 우선으로 올립니다.</li>
        </ol>
        <p class="tp-p">권장 투력이 맞아도 명중이 부족하면 사냥 속도가 떨어집니다. 명중이 모자라면 공격력보다 명중을 먼저 올리세요.</p>
        ${NOTE_BALANCE}`
    },
    {
      id: 'hub-attendance',
      cat: 'event',
      title: '공식 게임 허브 14일 웹 출석 보상표 & 쿠폰 정리',
      summary: 'hub.el.gameduo.net/ko의 1~14일차 웹 출석 보상 전부와 지금 쓸 수 있는 쿠폰 2종.',
      body: `
        <p class="tp-p">공식 게임 허브(<b>hub.el.gameduo.net/ko</b>)에 매일 접속해 해당 일차 보상을 받으면 게임 내 우편함으로 지급됩니다. (공식 확인 2027-01-01)</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>일차</th><th>보상</th><th>일차</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>1일차</td><td>별의 영혼 ×1</td><td>8일차</td><td>갈리드 ×5,000</td></tr>
            <tr><td>2일차</td><td>갈리드 ×5,000</td><td>9일차</td><td>소박한 펫 소환권 ×3</td></tr>
            <tr><td>3일차</td><td>소박한 펫 소환권 ×2</td><td>10일차</td><td>오란의 깃 ×10</td></tr>
            <tr><td>4일차</td><td>방어구 강화 주문서 ×2</td><td>11일차</td><td>소박한 탈것 소환권 ×3</td></tr>
            <tr><td>5일차</td><td>소박한 탈것 소환권 ×2</td><td>12일차</td><td>갈리드 ×10,000</td></tr>
            <tr><td>6일차</td><td>무기 강화 주문서 ×2</td><td>13일차</td><td>갑옷 강화 주문서 ×2</td></tr>
            <tr><td>7일차</td><td>은은한 펫 소환권 ×3</td><td>14일차</td><td>은은한 탈것 소환권 ×3</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">지금 쓸 수 있는 쿠폰</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>코드</th><th>내용</th><th>사용 기한</th></tr></thead>
          <tbody>
            <tr><td><b>ELNO1THANKS</b></td><td>애플 앱스토어 매출 1위 기념 — 공명석 30 · 소박한 펫 소환권 10 · 소박한 탈것 소환권 10</td><td>~2027-01-11</td></tr>
            <tr><td><b>ELPCLAUNCH</b></td><td>PC 런처 출시 기념 쿠폰 보상 (게임 내 우편함)</td><td>공식 공지 종료 시까지</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">공식 게임 허브 → <b>코드 교환</b>에서 입력하고 받을 서버·캐릭터를 정확히 고르세요. 기한이 지났거나 출처가 불분명한 코드는 넣지 않습니다.</p>
        <p class="tp-note">공식 게임 허브 기준 확인 2027-01-01 — 이벤트 종료·보상 변경 가능</p>`
    },
    {
      id: 'sernica-126',
      cat: 'hunt',
      title: '세르니카 진입 & v1.2.6 핵심 체크',
      summary: '진입 퀘스트 2단계, 사냥터 12곳 Lv.94~138, 로웰의 시험 1~6, 공명 6~8단계, 소원등 사용 기한.',
      body: `
        <h4 class="tp-h">진입 퀘스트</h4>
        <ol class="tp-list">
          <li>로랜시아 마을 <b>하딘</b> — <b>사람을 찾는 편지</b> (Lv.80 · 보상: 바람의 축복 선택 상자)</li>
          <li>세르니카 입구 다리 <b>경비병</b> — <b>해가 지면 닫히는 문</b> (Lv.94 · 보상: 별의 영혼)</li>
          <li>세르니카 마을 도착 — 우체국 <b>울드</b>의 <b>장부의 빈 줄 아홉</b>(Lv.94)부터 메인 퀘스트가 이어집니다.</li>
        </ol>
        <h4 class="tp-h">세르니카 필드 사냥터 12곳</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>사냥터</th><th>Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>남문 호숫가</td><td>Lv.94</td><td>8,000</td></tr>
            <tr><td>남쪽 풀밭</td><td>Lv.98</td><td>8,850</td></tr>
            <tr><td>세르니카 공동묘지</td><td>Lv.102</td><td>9,700</td></tr>
            <tr><td>남서쪽 숲길</td><td>Lv.106</td><td>10,550</td></tr>
            <tr><td>서쪽 다리길</td><td>Lv.110</td><td>11,400</td></tr>
            <tr><td>서부 붉은 들판</td><td>Lv.114</td><td>12,250</td></tr>
            <tr><td>북서쪽 들판</td><td>Lv.118</td><td>13,100</td></tr>
            <tr><td>북쪽 광산길</td><td>Lv.122</td><td>13,950</td></tr>
            <tr><td>동쪽 고목 지대</td><td>Lv.126</td><td>14,800</td></tr>
            <tr><td>드라큐라 저택 앞길</td><td>Lv.130</td><td>15,650</td></tr>
            <tr><td>북동쪽 오우거 언덕</td><td>Lv.134</td><td>16,500</td></tr>
            <tr><td>남동쪽 동굴길</td><td>Lv.138</td><td>17,350</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">로웰의 시험 1~6</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>시험</th><th>Lv</th><th>공헌 주화</th></tr></thead>
          <tbody>
            <tr><td>1 · 어둠 속의 눈</td><td>Lv.106</td><td>세르니카 공헌 주화 ×20</td></tr>
            <tr><td>2 · 더 깊은 곳의 눈</td><td>Lv.118</td><td>×20</td></tr>
            <tr><td>3 · 날개를 펴기 전에</td><td>Lv.126</td><td>×20</td></tr>
            <tr><td>4 · 날개를 편 눈</td><td>Lv.134</td><td>×50</td></tr>
            <tr><td>5 · 쏟아지는 깃털</td><td>Lv.138</td><td>×50</td></tr>
            <tr><td>6 · 마지막 눈</td><td>Lv.142</td><td>×60</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">로웰은 세르니카 바드 길드(1359, 1217)에 있습니다. 1~4단계는 메인 퀘스트, 5~6단계는 히든 퀘스트로 수락합니다.</p>
        <h4 class="tp-h">공명 6~8단계 — 개화 · 승화 · 초월</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>자리</th><th>계열</th><th>등급 확률 (영웅 · 희귀 · 고급 · 일반)</th></tr></thead>
          <tbody>
            <tr><td>6. 개화</td><td>공격 계열</td><td>4% · 8.5% · 22.5% · 65%</td></tr>
            <tr><td>7. 승화</td><td>방어 계열</td><td>7% · 13% · 25% · 55%</td></tr>
            <tr><td>8. 초월</td><td>관통 · 획득 계열</td><td>6% · 10% · 24% · 60%</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">소원등 사용 기한</h4>
        <p class="tp-p">새해맞이 축제 소원등 교환소에서 받은 <b>소원등 재화는 2027-01-07 09:00</b>까지 사용할 수 있습니다. 기한이 지나면 자동 소멸되니 한복 4부위 · 새해 풍등 6종을 미리 교환하세요.</p>
        ${NOTE_VER}`
    }
  ];

  let built = false;
  let curCat = 'all';
  let curId = null;

  function $(s, r = document) { return r.querySelector(s); }
  function $$(s, r = document) { return [...r.querySelectorAll(s)]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function articleById(id) { return ARTICLES.find((a) => a.id === id) || null; }
  function catLabel(key) { return CAT_LABEL[key] || key; }

  function renderChips() {
    const box = $('#tipsCats'); if (!box) return;
    box.innerHTML = CATS.map((c) => {
      const n = c.key === 'all' ? ARTICLES.length : ARTICLES.filter((a) => a.cat === c.key).length;
      return `<button type="button" class="chip${curCat === c.key ? ' is-active' : ''}" data-tips-cat="${esc(c.key)}" aria-pressed="${curCat === c.key}">${esc(c.label)} <small>${n}</small></button>`;
    }).join('');
  }

  function renderList() {
    renderChips();
    const list = $('#tipsList'); if (!list) return;
    const items = ARTICLES.filter((a) => curCat === 'all' || a.cat === curCat);
    const cnt = $('#tipsCount'); if (cnt) cnt.textContent = `글 ${items.length}편`;
    list.innerHTML = items.length ? items.map((a, i) => `<button type="button" class="tips-row" data-tips-id="${esc(a.id)}">
        <span class="tips-row-no">${String(i + 1).padStart(2, '0')}</span>
        <span class="tips-cat tips-cat-${esc(a.cat)}">${esc(catLabel(a.cat))}</span>
        <span class="tips-row-main"><b class="tips-row-title">${esc(a.title)}</b><small class="tips-row-sum">${esc(a.summary)}</small></span>
        <span class="tips-row-arrow" aria-hidden="true">›</span>
      </button>`).join('') : '<p class="tips-empty">이 분류에는 아직 글이 없어요.</p>';
  }

  function renderArticle(id) {
    const a = articleById(id); if (!a) return;
    const box = $('#tipsArticleView'); if (!box) return;
    box.innerHTML = `<article class="tips-article" data-tips-article="${esc(a.id)}">
        <div class="tips-art-top">
          <button type="button" class="btn small ghost tips-back" data-tips-back>← 목록으로</button>
          <span class="tips-cat tips-cat-${esc(a.cat)}">${esc(catLabel(a.cat))}</span>
        </div>
        <h3 class="tips-art-title">${esc(a.title)}</h3>
        <p class="tips-art-sum">${esc(a.summary)}</p>
        <div class="tips-art-body">${a.body}</div>
      </article>`;
  }

  function setView() {
    const lv = $('#tipsListView'), av = $('#tipsArticleView');
    if (!lv || !av) return;
    if (curId && articleById(curId)) { renderArticle(curId); lv.hidden = true; av.hidden = false; }
    else { curId = null; renderList(); lv.hidden = false; av.hidden = true; av.innerHTML = ''; }
  }

  function show() {
    ensureBuilt();
    setView();
  }

  function openArticle(id) {
    if (!articleById(id)) return false;
    curId = id;
    ensureBuilt();
    setView();
    const board = $('#tipsBoard');
    if (board && board.scrollIntoView) board.scrollIntoView({ block: 'start', behavior: 'auto' });
    return true;
  }

  function closeArticle() {
    curId = null;
    ensureBuilt();
    setView();
    const board = $('#tipsBoard');
    if (board && board.scrollIntoView) board.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function filterCat(key) {
    if (!CAT_LABEL[key]) key = 'all';
    curCat = key;
    curId = null;
    ensureBuilt();
    setView();
  }

  function onBoardClick(e) {
    const cat = e.target.closest('[data-tips-cat]');
    if (cat) { filterCat(cat.dataset.tipsCat); return; }
    const back = e.target.closest('[data-tips-back]');
    if (back) { e.preventDefault(); closeArticle(); return; }
    const row = e.target.closest('[data-tips-id]');
    if (row) { e.preventDefault(); openArticle(row.dataset.tipsId); return; }
    const mapBtn = e.target.closest('[data-tips-map]');
    if (mapBtn) {
      e.preventDefault();
      const parts = String(mapBtn.dataset.tipsMap || '').split('|');
      if (parts[0] && window.EL_APP && window.EL_APP.openMap) window.EL_APP.openMap(parts[0], parts[1] || null);
      return;
    }
    const simBtn = e.target.closest('[data-tips-sim]');
    if (simBtn) {
      e.preventDefault();
      const pane = simBtn.dataset.tipsSim;
      if (window.EL_APP && window.EL_APP.switchTab) window.EL_APP.switchTab('sim');
      if (window.EL_SIM_PANE && window.EL_SIM_PANE.showPane) window.EL_SIM_PANE.showPane(pane);
      return;
    }
  }

  function ensureBuilt() {
    if (built) return;
    const board = $('#tipsBoard'); if (!board) return;
    board.addEventListener('click', onBoardClick);
    built = true;
    renderChips();
  }

  window.EL_TIPS = {
    cats: CATS,
    articles: ARTICLES,
    show,
    open: openArticle,
    back: closeArticle,
    filter: filterCat,
    state: () => ({ cat: curCat, id: curId }),
    count: () => ARTICLES.length
  };
})();
