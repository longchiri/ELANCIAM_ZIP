/* ELANCIA_M el-v29 — 꿀팁 게시판 (window.EL_TIPS) · 글 28편 · 지식·생명의 결정 드랍처 · 도감 방어력·방어관통 초간단 수급처 · 무기 어빌 수련 업적 보상표 & 신체 단련 I~III · 전설 펫 비교표 · 루카 시험 8단계 선행·m132~m144 보상 · 별자리 신화와 창조 12~19단계 · 전 직업 스킬북 총정리 · 재료별 파밍 도트 압정 핀 미니 지도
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
          <li><b>명중 · 내실</b> — 수집품도감(마나회복 36건 +3.6 · 명중 150건 +83), 의상실 120단계(+ v1.2.6 등장식 10단계 추가, 확률표 미반영), 석판 저비용 구간처럼 계정에 영구히 남는 것을 먼저.</li>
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
            <tr><td>핵과금</td><td>멤버십 + 모든 패스 + 주간 한도 전부</td><td>공명석 200개·마법부여석 13개를 매주 소진 · 유료 복구로 사냥 시간 극대화</td><td>의상실 120단계(+ v1.2.6 등장식 10단계 추가, 확률표 미반영) · 강화 · 펫·탈것 수집까지 한 번에</td></tr>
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
      summary: '루카(로랜시아 아쳐 길드 1476, 1079) 사냥 시험의 단계별 해금 레벨·선행·보상(8단계는 북쪽 호수 기슭 → m143 → m144)과 m132~m144 보상 합계, 이용자 통과 사례, 준비물.',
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
            <tr><td>7단계</td><td>Lv.48</td><td>남부 평원 → 루카의 호출(m122) → m123</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>8단계</td><td>Lv.64</td><td>북쪽 호수 기슭(m139~142) → 루카의 호출(m143) → m144</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>9단계</td><td>Lv.76</td><td>동부 벼랑 지대</td><td>루카의 증표 · 로랜시아 공헌 주화 ×20</td></tr>
            <tr><td>10단계</td><td>Lv.88</td><td>북동 고원</td><td>루카의 증표 · 로랜시아 공헌 주화 ×30</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>해금 메인 퀘스트 번호</b> — 7단계는 <b>m122 루카의 호출 → m123 루카의 사냥 시험 · 7단계(Lv.48)</b>, 8단계는 <b>m143 루카의 호출 → m144 루카의 사냥 시험 · 8단계(Lv.64)</b>입니다. 8단계 선행 메인 퀘스트는 중앙 웅덩이 지대가 아니라 <b>북쪽 호수 기슭(m139~142, Lv.64)</b> 뒤에 오는 루카의 호출(m143)입니다.</p>
        <p class="tp-p">로랜시아 공헌 주화는 1~10단계 합계 <b>165개</b>(10 · 10 · 10 · 15 · 15 · 15 · 20 · 20 · 20 · 30)입니다.</p>
        <p class="tp-note">시험 퀘스트 데이터(h107)에는 8단계가 Lv.61 · 선행 「중앙 웅덩이 지대」로 적혀 있어 메인 퀘스트 번호 흐름(m139~142 → m143 → m144)과 다릅니다 — 표는 메인 퀘스트 기준으로 고쳤습니다(인게임 확인 권장).</p>
        <h4 class="tp-h">수집 보상 — 루카의 증표 10세트 총합</h4>
        <p class="tp-p">루카의 사냥 시험 1~10단계를 마치면 <b>루카의 증표</b> 10종을 도감에 등록하게 됩니다. 세트마다 능력치가 다르고, 10세트를 모두 모으면 아래 수치가 합산됩니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>세트</th><th>능력치</th><th>세트</th><th>능력치</th></tr></thead>
          <tbody>
            <tr><td>I</td><td>명중 +0.5 · 최대체력 +10</td><td>VI</td><td>방어력 +0.5 · 추가타 +1%</td></tr>
            <tr><td>II</td><td>방어력 +0.5 · 치명타 +1%</td><td>VII</td><td>회피 +0.5 · 최대마나 +10</td></tr>
            <tr><td>III</td><td>회피 +0.5 · 공격력 +1</td><td>VIII</td><td>방어관통 +0.5 · 치명타 +1%</td></tr>
            <tr><td>IV</td><td>방어관통 +0.5 · 추가타 +1%</td><td>IX</td><td>명중 +0.5 · 공격력 +1</td></tr>
            <tr><td>V</td><td>명중 +0.5 · 체력회복 +0.1</td><td>X</td><td>회피 +0.5 · 최대체력 +10</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>10세트 총합</b> — 명중 +1.5 · 공격력 +2 · 치명타 +2% · 방어력 +1 · 회피 +1.5 · 방어관통 +1 · 추가타 +2% · 최대체력 +20 · 체력회복 +0.1 · 최대마나 +10</p>
        <p class="tp-p"><b>남은 증표와 등록 순서</b> — 수집품도감의 각 증표는 「루카의 증표 1개」만 요구해 데이터상 선행 제약이 없습니다. VIII(방어관통 +0.5 · 치명타 +1%) · X(회피 +0.5 · 최대체력 +10) · VII(회피 +0.5 · 최대마나 +10)를 바꿔 넣어도 데이터상 막는 조건은 없지만, 순서와 무관하게 등록되는지는 인게임 확인을 권장합니다.</p>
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
        <h4 class="tp-h">8단계 구간 메인 퀘스트 보상 — m132~m144 (13개)</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="luka-m132-m144">
          <thead><tr><th>퀘스트</th><th>내용</th><th>주요 보상 (오란의 깃 · 힐링 포션 제외)</th></tr></thead>
          <tbody>
            <tr><td>m132 중동부 초원</td><td>중동부 고블린 정찰병 처치 ×92</td><td>경험치 180,000 · 무기 강화 주문서 1 · 갈리드 10,000</td></tr>
            <tr><td>m133 얼음만 보고 알 수 없는 것</td><td>누아와 대화하기</td><td>갈리드 3,000</td></tr>
            <tr><td>m134 중앙 웅덩이 지대</td><td>웅덩이 아이스푸푸 처치 ×100</td><td>경험치 290,000 · 테스시온(원석) 4 · 갈리드 1,800</td></tr>
            <tr><td>m135 중앙 웅덩이 지대</td><td>웅덩이 싸비 처치 ×100</td><td>경험치 290,000 · 별가루 20</td></tr>
            <tr><td>m136 중앙 웅덩이 지대</td><td>웅덩이 싸비안 처치 ×100</td><td>경험치 290,000 · 방어구 강화 주문서 1 · 갈리드 7,500</td></tr>
            <tr><td>m137 중앙 웅덩이 지대</td><td>웅덩이 아이스고렘 처치 ×100</td><td>경험치 290,000 · 방어구 마법 부여석 1 · 별의 영혼 1 · 갈리드 15,000</td></tr>
            <tr><td>m138 호수 너머를 기다리는 사람</td><td>미스토와 대화하기</td><td>바람의 축복 선택 상자 1</td></tr>
            <tr><td>m139 북쪽 호수 기슭</td><td>호수 기슭 아이스푸푸 처치 ×108</td><td>경험치 460,000 · 엘리시온(원석) 4 · 갈리드 1,800</td></tr>
            <tr><td>m140 북쪽 호수 기슭</td><td>호수 기슭 싸비 처치 ×108</td><td>경험치 460,000 · 별가루 20</td></tr>
            <tr><td>m141 북쪽 호수 기슭</td><td>호수 기슭 싸비안 처치 ×108</td><td>경험치 460,000 · 방어구 강화 주문서 1 · 갈리드 7,500</td></tr>
            <tr><td>m142 북쪽 호수 기슭</td><td>호수 기슭 아이스고렘 처치 ×108</td><td>경험치 460,000 · 희귀 방어구 선택상자 (T2) 1 · 방어구 강화 주문서 2 · 갈리드 12,500</td></tr>
            <tr><td>m143 루카의 호출</td><td>루카와 대화하기</td><td>— (오란의 깃 · 힐링 포션)</td></tr>
            <tr><td>m144 루카의 사냥 시험 · 8단계</td><td>루카의 사냥 시험 8단계 통과하기</td><td>— (완료 시 루카의 증표 1 · 로랜시아 공헌 주화 20)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>m132~m144 합계 (13개)</b> — 경험치 <b>3,180,000</b> · 갈리드 <b>59,100</b> · 방어구 강화 주문서 4 · 무기 강화 주문서 1 · 별가루 40 · 별의 영혼 1 · 방어구 마법 부여석 1 · 테스시온(원석) 4 · 엘리시온(원석) 4 · 희귀 방어구 선택상자(T2) 1 · 바람의 축복 선택 상자 1.</p>
        <p class="tp-p">구간별로는 중앙 웅덩이 지대 m134~137이 갈리드 24,300 · 테스시온(원석) 4 · 방어구 강화 주문서 1 · 방어구 마법 부여석 1 · 별의 영혼 1 · 별가루 20, 북쪽 호수 기슭 m139~142가 갈리드 21,800 · 방어구 강화 주문서 3 · 별가루 20 · 엘리시온(원석) 4 · 희귀 방어구 선택상자(T2) 1입니다. m132~m144는 13개(132 포함)이고 m132를 이미 끝냈다면 남은 12개입니다.</p>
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
        <p class="tp-note">설산 파티 던전 초기화 주기는 자료에 따라 다르게 전해지는 제보가 있어 — 위 표는 기존 정리 기준입니다. 인게임 확인을 권장합니다.</p>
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
            <tr><td>방어구 · 장신구(갑옷) 마법부여</td><td>3번 슬롯 최대 +0.5</td><td>방어구 영웅 최대 +0.3(16%) / 전설 최대 +0.5(16%) · 장신구/갑옷 영웅 최대 +0.3(14%) / 전설 최대 +0.5(14%) — 괄호는 3번 슬롯 마나회복 확률 합 · 무기·희귀 없음 · 주간 부여석 13개 한도</td></tr>
            <tr><td>의상실</td><td>각 +0.1 (합 +0.4)</td><td>👢 신발 8종 · 👖 하의 12종 · 👕 상의 16종 · 🪖 투구 20종 <small>(+ v1.2.6 등장식 10단계 추가, 확률표 미반영)</small></td></tr>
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
            <tr><td><b>ELPCLAUNCH</b></td><td>PC 런처 출시 기념 — <b>스피드 포션(1ml)×20 · 가드 포션(1ml)×20 · 일반 미끼 100×2(귀속)</b> <small>(이용자 수령 화면 기준)</small></td><td>공식 공지 종료 시까지</td></tr>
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
        <h4 class="tp-h">세르니카 숨은 콘텐츠 한 줄 체크</h4>
        <ul class="tp-list">
          <li><b>쪽지 연쇄 9단계 (Lv.138)</b> — 에필로리아 쪽지 9단계와 메인 <b>네 번째 종</b> 완료 후 세르니카 마을의 <b>바랜 쪽지</b>에서 시작. 첫 단계 '또 그려진 별'(1143, 1116) → 마지막 '별을 덮은 천' (갈리드 1,000 + 세르니카 공헌 주화 200).</li>
          <li><b>땅 속의 보물</b> — Lv.94 · 세르니카 마을 <b>952, 1099</b> · 갈리드 1,000 + 세르니카 공헌 주화 50.</li>
          <li><b>현상 수배 12종</b> — 세르니카 No.26~37 (Lv.94~138) · 보고 포츠(세르니카 은행 1242, 1139) · 세르니카 공헌 주화 50~200.</li>
        </ul>
        ${NOTE_VER}`
    },
    {
      id: 'newyear-festival',
      cat: 'event',
      title: '새해맞이 축제 & 복주머니·풍등 확률 총정리',
      summary: '행복·황금 복주머니 확률과 기대 소환권 수, 풍등 상자 6종 균등 확률, 소원등 한복 8종·선택상자 4종·복돼지 가면, 행복한 출석.',
      body: `
        <p class="tp-p">2027-01-01 새해맞이 축제 기준입니다. 복주머니·풍등 상자 확률은 공식 확률 정보(hub.el.gameduo.net/ko/probability-info)의 랜덤 상자 표와 같습니다.</p>
        <h4 class="tp-h">행복 복주머니 — 고급 · 랜덤 상자 (획득: 이벤트)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구성품</th><th>1장</th><th>×2</th><th>×5</th><th>×10</th></tr></thead>
          <tbody>
            <tr><td>소박한 펫 소환권</td><td>45%</td><td>4.5%</td><td>0.4%</td><td>0.1%</td></tr>
            <tr><td>소박한 탈것 소환권</td><td>45%</td><td>4.5%</td><td>0.4%</td><td>0.1%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>1개 기대값</b> — 소박한 펫 0.57장 + 소박한 탈것 0.57장 = <b>소박한 소환권 1.14장</b></p>
        <h4 class="tp-h">황금 복주머니 — 고급 · 랜덤 상자</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구성품</th><th>1장</th><th>×10</th><th>×40</th><th>×100</th></tr></thead>
          <tbody>
            <tr><td>찬란한 펫 소환권</td><td>45%</td><td>4.5%</td><td>0.4%</td><td>0.1%</td></tr>
            <tr><td>찬란한 탈것 소환권</td><td>45%</td><td>4.5%</td><td>0.4%</td><td>0.1%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>1개 기대값</b> — 찬란한 펫 1.16장 + 찬란한 탈것 1.16장 = <b>찬란한 소환권 2.32장</b></p>
        <h4 class="tp-h">풍등 상자 — 일반 · 랜덤 상자</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구성품</th><th>확률</th><th>구성품</th><th>확률</th></tr></thead>
          <tbody>
            <tr><td>옥빛 새해 풍등</td><td>16.6667%</td><td>쪽빛 새해 풍등</td><td>16.6667%</td></tr>
            <tr><td>보라 새해 풍등</td><td>16.6667%</td><td>진분홍 새해 풍등</td><td>16.6667%</td></tr>
            <tr><td>풀빛 새해 풍등</td><td>16.6667%</td><td>다홍 새해 풍등</td><td>16.6667%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">6종이 같은 확률(균등 1/6)이라 원하는 색을 노리기보다는 풍등 수집용으로 보는 편이 낫습니다.</p>
        <h4 class="tp-h">축제 아이템</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>아이템</th><th>분류</th><th>내용</th></tr></thead>
          <tbody>
            <tr><td>복돼지 가면</td><td>고급 · 방어구 · 투구</td><td>머리(투구) 부위 1종</td></tr>
            <tr><td>소원등 한복 8종</td><td>일반 · 방어구</td><td>모자: 배씨 머리띠 · 갓 / 상의: 노랑 저고리 · 쪽빛 배자 / 하의: 치마 · 바지 / 신발: 꽃신 · 검정 단화</td></tr>
            <tr><td>소원등 한복 선택상자 4종</td><td>고급 · 선택 상자</td><td>모자 · 상의 · 하의 · 신발 부위별 선택상자</td></tr>
            <tr><td>새해 풍등 6종</td><td>일반 · 소모품 · 축제 소품</td><td>옥빛 · 쪽빛 · 보라 · 진분홍 · 풀빛 · 다홍</td></tr>
            <tr><td>행복 복주머니 · 풍등 상자</td><td>상자 · 랜덤 상자</td><td>획득: 기타 · 이벤트</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">행복한 출석 이벤트</h4>
        <p class="tp-p"><b>2027-01-01 시작</b> — 시작일과 보상에 <b>복돼지 가면</b>이 포함된 점은 이용자 커뮤니티 2곳에서 확인됩니다. 유료 패스 구성·가격과 종료일은 공식 문서가 없어 단정하지 않습니다 — 인게임 이벤트 화면에서 확인하세요.</p>
        <p class="tp-p">소원등 교환소 재화는 <b>2027-01-07 09:00</b>까지입니다. 기한이 지나면 소멸되니 한복·풍등 교환을 먼저 챙기세요.</p>
        <p class="tp-note">공식 확률표 · 게임 아이템 데이터 기준 확인 2027-01-01 — 이벤트 기간·판매 구성은 인게임 이벤트 화면에서 확인</p>`
    },
    {
      id: 'enhance-rates',
      cat: 'growth',
      title: '강화 확률 전체표(+0~+11) & 축복 주문서 비교',
      summary: '일반·축복받은 강화 주문서의 +0~+11 단계별 파괴·유지·성공 확률 전체표와 +2→+3, +9 이상 구간 차이.',
      body: `
        <p class="tp-p">공식 확률 정보의 강화 장비 표 그대로입니다. 무기 · 방어구 · 장신구 · 얼굴장식 · 등장식 · 갑옷 강화 주문서 6종이 같은 확률표를 씁니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>현재</th><th>일반 파괴</th><th>일반 +1</th><th>축복 파괴</th><th>축복 유지</th><th>축복 +1</th><th>축복 +2</th></tr></thead>
          <tbody>
            <tr><td>+0</td><td>–</td><td>100%</td><td>–</td><td>–</td><td>67%</td><td>33%</td></tr>
            <tr><td>+1</td><td>–</td><td>100%</td><td>–</td><td>–</td><td>67%</td><td>33%</td></tr>
            <tr><td>+2</td><td>34%</td><td>66%</td><td>29%</td><td>5%</td><td>44.2%</td><td>21.8%</td></tr>
            <tr><td>+3</td><td>50%</td><td>50%</td><td>45%</td><td>5%</td><td>33.5%</td><td>16.5%</td></tr>
            <tr><td>+4</td><td>60%</td><td>40%</td><td>55%</td><td>5%</td><td>26.8%</td><td>13.2%</td></tr>
            <tr><td>+5</td><td>67%</td><td>33%</td><td>62%</td><td>5%</td><td>22.1%</td><td>10.9%</td></tr>
            <tr><td>+6</td><td>70%</td><td>30%</td><td>65%</td><td>5%</td><td>20.1%</td><td>9.9%</td></tr>
            <tr><td>+7</td><td>70%</td><td>30%</td><td>65%</td><td>5%</td><td>20.1%</td><td>9.9%</td></tr>
            <tr><td>+8</td><td>75%</td><td>25%</td><td>70%</td><td>5%</td><td>16.7%</td><td>8.3%</td></tr>
            <tr><td>+9</td><td>85%</td><td>15%</td><td>80%</td><td>5%</td><td>15%</td><td>–</td></tr>
            <tr><td>+10</td><td>85%</td><td>15%</td><td>80%</td><td>5%</td><td>15%</td><td>–</td></tr>
            <tr><td>+11</td><td>90%</td><td>10%</td><td>85%</td><td>5%</td><td>10%</td><td>–</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">단계 하락(-1단계) 확률은 일반·축복 모두 전 단계 <b>–</b>(없음)입니다.</p>
        <h4 class="tp-h">일반 vs 축복 — 구간별 차이</h4>
        <ul class="tp-list">
          <li><b>일반 주문서</b> — +0·+1은 100% 성공(파괴 없음). +2→+3부터 파괴 34% · 성공 66%가 붙고, <b>+3→+4부터 파괴율이 50%로 올라가 위험이 커지기 시작합니다</b>(+4→+5 60% · +5→+6 67% · +6→+7 70% · +8→+9 75%). +9·+10은 85% / 15%, <b>+11은 파괴 90% / 성공 10%까지 상승</b>합니다.</li>
          <li><b>축복 주문서</b> — +0·+1에서도 67% +1 · <b>33% +2 도약</b>. +2→+3은 파괴 29%로 일반(34%)보다 5%p 낮지만 <b>유지 5%</b>가 붙고, +2가 21.8%로 두 단계 오르기도 합니다.</li>
          <li><b>+9 이상</b> — 축복 주문서도 +2 확률이 사라집니다(+9·+10 15%, +11 10%). 대신 파괴율이 일반보다 5%p 낮습니다.</li>
          <li><b>안전 구간</b> — 일반 기준 +2까지는 파괴가 없습니다. +3부터 노릴 때는 축복 주문서의 파괴 5%p 절감과 +2 도약을 함께 계산하세요.</li>
        </ul>
        <p class="tp-p">시뮬레이터 탭의 강화 시뮬레이터에서 같은 확률표로 단계별 기대 주문서·갈리드·파괴 장비 수를 계산할 수 있습니다.</p>
        ${NOTE_VER}`
    },
    {
      id: 'star-dust-constellation',
      cat: 'growth',
      title: '분해·별가루·별자리 내실 가이드',
      summary: '등급별 분해 추가 보상과 기대 별가루, 별가루→별의 영혼→별의 정수 제작, 별자리 3계열 필요 포인트·성공 확률·공격 계열 18~25단계·방어 계열 12~19단계.',
      body: `
        <h4 class="tp-h">분해 추가 획득 확률 — 장비 1개당</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>장비 등급</th><th>추가 보상 (확률)</th><th>기대 별가루</th></tr></thead>
          <tbody>
            <tr><td>일반</td><td>별가루 ×2 60% · 별의 영혼 0.5%</td><td>1.2개</td></tr>
            <tr><td>고급</td><td>별가루 ×4 80% · 별의 영혼 2%</td><td>3.2개</td></tr>
            <tr><td>희귀</td><td>별가루 ×10 80% · 별의 영혼 8% · 별의 정수 0.2%</td><td>8.0개</td></tr>
            <tr><td>영웅</td><td>별가루 ×20 80% · 별의 영혼 25% · 별의 정수 1%</td><td>16.0개</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">기대 별가루는 추가 획득 확률 × 수량으로 계산한 값입니다. 분해는 되돌릴 수 없으니 <b>수집품도감 등록을 먼저</b> 확인하세요.</p>
        <h4 class="tp-h">별가루 → 별의 영혼 → 별의 정수</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>재료</th><th>별자리 포인트</th><th>제작 재료</th><th>연금술</th><th>성공 · 대성공 · 실패</th></tr></thead>
          <tbody>
            <tr><td>별가루</td><td>1</td><td>—</td><td>—</td><td>—</td></tr>
            <tr><td>별의 영혼</td><td>50</td><td>별가루 ×10 + 1,000 갈리드</td><td>Lv.10</td><td>15% · 5%(2개) · 80%</td></tr>
            <tr><td>별의 정수</td><td>1,000</td><td>별의 영혼 ×10 + 10,000 갈리드</td><td>Lv.20</td><td>15% · 5%(2개) · 80%</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">별자리 3계열 — 필요 포인트</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>계열</th><th>단계 수</th><th>주 능력치</th><th>1단계</th><th>10단계</th><th>16단계</th><th>21단계</th><th>24단계</th><th>마지막 단계</th></tr></thead>
          <tbody>
            <tr><td>신화와 창조</td><td>34단계</td><td>방어·생존</td><td>17</td><td>73</td><td>233</td><td>622</td><td>1,121</td><td>34단계 4,433</td></tr>
            <tr><td>차원과 이주</td><td>35단계</td><td>명중</td><td>17</td><td>73</td><td>233</td><td>622</td><td>1,121</td><td>35단계 5,395</td></tr>
            <tr><td>수련과 성장</td><td>33단계</td><td>공격</td><td>17</td><td>73</td><td>233</td><td>622</td><td>1,121</td><td>33단계 3,642</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">세 계열 모두 30단계 2,501pt까지 같은 곡선을 씁니다. 31단계부터는 별의 영혼을 쓸 수 없어 별의 정수(1개 1,000pt)만 들어갑니다.</p>
        <h4 class="tp-h">성공 확률 = 넣은 포인트 ÷ 필요 포인트</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>넣는 재료</th><th>포인트</th><th>대상 단계</th><th>필요 포인트</th><th>성공 확률</th></tr></thead>
          <tbody>
            <tr><td>별의 영혼 1개</td><td>50</td><td>16단계</td><td>233</td><td>21.46%</td></tr>
            <tr><td>별의 영혼 5개</td><td>250</td><td>21단계</td><td>622</td><td>40.19%</td></tr>
            <tr><td>별의 영혼 5개</td><td>250</td><td>22단계</td><td>757</td><td>33.03%</td></tr>
            <tr><td>별의 영혼 1개</td><td>50</td><td>24단계</td><td>1,121</td><td>4.46%</td></tr>
            <tr><td>별의 정수 1개</td><td>1,000</td><td>24단계</td><td>1,121</td><td>89.21%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">공식 표는 재료 1개당 확률만 싣기 때문에 5개·250pt 확률은 같은 공식으로 계산한 값입니다.</p>
        <h4 class="tp-h">공격 계열(수련과 성장) 18~25단계</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>능력치</th><th>필요 포인트</th><th>단계</th><th>능력치</th><th>필요 포인트</th></tr></thead>
          <tbody>
            <tr><td>18</td><td>무기공격력 +1</td><td>345</td><td>22</td><td>일반몬스터 공격력 +3</td><td>757</td></tr>
            <tr><td>19</td><td>방어관통 +0.5</td><td>420</td><td>23</td><td>보스몬스터 공격력 +4</td><td>921</td></tr>
            <tr><td>20</td><td>치명타 +2%</td><td>511</td><td>24</td><td>PvE 추가대미지 +3</td><td>1,121</td></tr>
            <tr><td>21</td><td>극대화 +2%</td><td>622</td><td>25</td><td>PvP 추가대미지 +3</td><td>1,365</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">명중이 부족하면 <b>차원과 이주(명중) 21단계 PvE 명중 +1(622pt)</b>을 먼저 노려 보세요.</p>
        <h4 class="tp-h">방어 계열(신화와 창조) 12~19단계</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="myth-defense-12-19">
          <thead><tr><th>단계</th><th>능력치</th><th>필요 포인트</th><th>누적</th></tr></thead>
          <tbody>
            <tr><td>12</td><td>PvE 방어력 +0.5</td><td>106</td><td>606</td></tr>
            <tr><td>13</td><td>PvP 방어력 +1</td><td>129</td><td>735</td></tr>
            <tr><td>14</td><td>대미지감소 +1</td><td>157</td><td>892</td></tr>
            <tr><td>15</td><td>스킬 방어력 +1</td><td>191</td><td>1,083</td></tr>
            <tr><td>16</td><td>스킬 대미지감소 +1</td><td>233</td><td>1,316</td></tr>
            <tr><td>17</td><td>일반 방어력 +0.5</td><td>283</td><td>1,599</td></tr>
            <tr><td>18</td><td>일반 대미지감소 +1</td><td>345</td><td>1,944</td></tr>
            <tr><td>19</td><td>방어력 +0.5</td><td>420</td><td>2,364</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">12~14단계까지 392pt(106+129+157), 15단계 도전은 191pt, 19단계까지 누적 2,364pt입니다. 17단계의 <b>일반 방어력 +0.5</b>(평타 방어)와 19단계의 <b>방어력 +0.5</b>는 서로 다른 스탯입니다.</p>
        <p class="tp-note">확률표는 별가루를 11단계부터 「사용 불가」(10단계까지), 별의 영혼을 31단계부터 「사용 불가」로 적고 있습니다. 다만 11~14단계에서 별가루가 실제로 소모된 인게임 화면이 확인돼 데이터와 다릅니다 — 재료 사용 가능 단계는 인게임에서 확인하세요.</p>
        ${NOTE_VER}`
    },
    {
      id: 'hunting-density',
      cat: 'hunt',
      title: '사냥터 몬스터 수·밀집도 순위 (세르니카 12곳 포함)',
      summary: '사냥터 129곳 데이터 기준 세르니카 필드 12곳 전체와 시간제 던전 8곳의 몬스터 수·밀집도, 전체 1위 로랜시아 해저 동굴 586마리.',
      body: `
        <p class="tp-p">사냥터 데이터 129곳의 몬스터 수·밀집도 기준입니다. 세르니카 필드 12곳은 전부 <b>순간이동 가능</b>입니다.</p>
        <h4 class="tp-h">세르니카 필드 12곳 — 몬스터 수 순</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>사냥터</th><th>Lv</th><th>권장 전투력</th><th>몬스터 수</th><th>밀집도</th></tr></thead>
          <tbody>
            <tr><td>북서쪽 들판</td><td>Lv.118</td><td>13,100</td><td>444</td><td>8.5</td></tr>
            <tr><td>동쪽 고목 지대</td><td>Lv.126</td><td>14,800</td><td>414</td><td>12.1</td></tr>
            <tr><td>북동쪽 오우거 언덕</td><td>Lv.134</td><td>16,500</td><td>393</td><td>8.1</td></tr>
            <tr><td>남동쪽 동굴길</td><td>Lv.138</td><td>17,350</td><td>368</td><td>8.7</td></tr>
            <tr><td>북쪽 광산길</td><td>Lv.122</td><td>13,950</td><td>368</td><td>11.7</td></tr>
            <tr><td>서쪽 다리길</td><td>Lv.110</td><td>11,400</td><td>364</td><td>10.5</td></tr>
            <tr><td>서부 붉은 들판</td><td>Lv.114</td><td>12,250</td><td>308</td><td>10.9</td></tr>
            <tr><td>남쪽 풀밭</td><td>Lv.98</td><td>8,850</td><td>300</td><td>11.3</td></tr>
            <tr><td>드라큐라 저택 앞길</td><td>Lv.130</td><td>15,650</td><td>229</td><td>8.6</td></tr>
            <tr><td>남서쪽 숲길</td><td>Lv.106</td><td>10,550</td><td>216</td><td>7.2</td></tr>
            <tr><td>세르니카 공동묘지</td><td>Lv.102</td><td>9,700</td><td>136</td><td>12.3</td></tr>
            <tr><td>남문 호숫가</td><td>Lv.94</td><td>8,000</td><td>107</td><td>11.8</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>실전 포인트</b> — Lv.94 입구 남문 호숫가(107마리)가 세르니카에서 가장 한산합니다. Lv.98 남쪽 풀밭(300) · Lv.102 공동묘지(136) · Lv.118 북서쪽 들판(444) 사이 몬스터 수 차이가 커서, 같은 레벨대라도 사냥터 선택에 따라 소모 시간이 달라집니다.</p>
        <h4 class="tp-h">세르니카 시간제 던전 8곳 — 밀집도 순</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>던전</th><th>몬스터 수</th><th>밀집도</th><th>Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>세르니카 신전 지하실 3</td><td>54</td><td>26.4</td><td>Lv.134~142</td><td>16,500</td></tr>
            <tr><td>세르니카 지하 동굴 2</td><td>54</td><td>25.3</td><td>Lv.122~126</td><td>13,950</td></tr>
            <tr><td>세르니카 신전 지하실 2</td><td>48</td><td>22</td><td>Lv.118~122</td><td>13,100</td></tr>
            <tr><td>세르니카 신전 지하실 1</td><td>42</td><td>21.1</td><td>Lv.102~106</td><td>9,700</td></tr>
            <tr><td>세르니카 지하 동굴 2-3</td><td>54</td><td>18.3</td><td>Lv.122</td><td>13,950</td></tr>
            <tr><td>세르니카 지하 동굴 2-1</td><td>42</td><td>17.5</td><td>Lv.114</td><td>12,250</td></tr>
            <tr><td>세르니카 지하 동굴 2-2</td><td>48</td><td>15.4</td><td>Lv.118</td><td>13,100</td></tr>
            <tr><td>세르니카 지하 동굴 1</td><td>126</td><td>6.5</td><td>Lv.118</td><td>13,100</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">전체 129곳 몬스터 수 TOP 10</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>순위</th><th>사냥터</th><th>Lv</th><th>권장 전투력</th><th>몬스터 수</th><th>밀집도</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>로랜시아 해저 동굴</td><td>Lv.18~27</td><td>1,350</td><td>586</td><td>14.5</td></tr>
            <tr><td>2</td><td>북서쪽 들판</td><td>Lv.118</td><td>13,100</td><td>444</td><td>8.5</td></tr>
            <tr><td>3</td><td>동쪽 고목 지대</td><td>Lv.126</td><td>14,800</td><td>414</td><td>12.1</td></tr>
            <tr><td>4</td><td>북동쪽 오우거 언덕</td><td>Lv.134</td><td>16,500</td><td>393</td><td>8.1</td></tr>
            <tr><td>5</td><td>긴바위 벌판</td><td>Lv.4</td><td>250</td><td>372</td><td>20.1</td></tr>
            <tr><td>6</td><td>북쪽 광산길</td><td>Lv.122</td><td>13,950</td><td>368</td><td>11.7</td></tr>
            <tr><td>7</td><td>남동쪽 동굴길</td><td>Lv.138</td><td>17,350</td><td>368</td><td>8.7</td></tr>
            <tr><td>8</td><td>베르나 깊은숲</td><td>Lv.8</td><td>450</td><td>364</td><td>22.2</td></tr>
            <tr><td>9</td><td>서쪽 다리길</td><td>Lv.110</td><td>11,400</td><td>364</td><td>10.5</td></tr>
            <tr><td>10</td><td>서부 붉은 들판</td><td>Lv.114</td><td>12,250</td><td>308</td><td>10.9</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">초반·중반 필드 몬스터 수 상위</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>사냥터</th><th>Lv</th><th>마리 수</th><th>사냥터</th><th>Lv</th><th>마리 수</th></tr></thead>
          <tbody>
            <tr><td>긴바위 벌판</td><td>Lv.4</td><td>372</td><td>북동 고원</td><td>Lv.80</td><td>200</td></tr>
            <tr><td>베르나 깊은숲</td><td>Lv.8</td><td>364</td><td>쇠락한 공터</td><td>Lv.16</td><td>196</td></tr>
            <tr><td>광부의 능선</td><td>Lv.28</td><td>244</td><td>남문 들판</td><td>—</td><td>192</td></tr>
            <tr><td>북쪽 호수 기슭</td><td>Lv.64</td><td>227</td><td>마을 동쪽 들판</td><td>Lv.36</td><td>184</td></tr>
            <tr><td>신성한 나무숲</td><td>Lv.25</td><td>212</td><td>북서 대고원</td><td>Lv.52</td><td>176</td></tr>
            <tr><td>붉은흙 고갯길</td><td>Lv.2</td><td>210</td><td>남부 평원</td><td>Lv.48</td><td>148</td></tr>
            <tr><td>모래 구덩이 언덕</td><td>Lv.19</td><td>204</td><td>—</td><td>—</td><td>—</td></tr>
          </tbody>
        </table></div>
        <p class="tp-note">세르니카 몬스터는 데이터에 EXP·갈리드·드롭이 비어 있어 시간당 경험치 효율은 이 표에서 다루지 않습니다. 몬스터 수·밀집도·Lv·권장 전투력은 사냥터 데이터 기준입니다.</p>`
    },
    {
      id: 'hidden-quests',
      cat: 'growth',
      title: '숨은 퀘스트·쪽지 연쇄 총정리 (세르니카 9단계 포함)',
      summary: '히든 115개 중 쪽지 연쇄 29단계(로랜시아 11·에필로리아 9·세르니카 9), 현상 수배 37, 그레파 7정답, 시간 한정 3종, 해금 퀘스트 보상.',
      body: `
        <h4 class="tp-h">히든 퀘스트 115개 구성</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>종류</th><th>개수</th><th>메모</th></tr></thead>
          <tbody>
            <tr><td>쪽지 연쇄</td><td>29</td><td>로랜시아 11 + 에필로리아 9 + 세르니카 9</td></tr>
            <tr><td>현상 수배</td><td>37</td><td>로랜시아 13 + 에필로리아 12 + 세르니카 12</td></tr>
            <tr><td>루카의 사냥 시험</td><td>10</td><td>Lv.13~88</td></tr>
            <tr><td>로웰의 시험</td><td>6</td><td>Lv.106~142</td></tr>
            <tr><td>그레파 수수께끼</td><td>7</td><td>정답 아이템 제출</td></tr>
            <tr><td>시간 한정</td><td>3</td><td>새벽 반죽 · 야간 순찰 · 잠들지 않는 여관</td></tr>
            <tr><td>기타</td><td>23</td><td>해금 · 수집 · 연쇄</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">쪽지 연쇄 29단계 — 로랜시아 11 · 에필로리아 9 · 세르니카 9</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구간</th><th>단계</th><th>시작 Lv</th><th>시작 · 선행</th><th>마지막 단계 보상</th></tr></thead>
          <tbody>
            <tr><td>로랜시아 낡은 게시판</td><td>11단계</td><td>Lv.4</td><td>낡은 게시판 1262, 816 · 선행 메인 '정식 용병 훈련'</td><td>별이 그려진 쪽지(로랜시아 성 1310, 2066) — 갈리드 1,000 + 로랜시아 공헌 주화 200</td></tr>
            <tr><td>에필로리아 쪽지</td><td>9단계</td><td>Lv.36</td><td>선행 '별이 그려진 쪽지'</td><td>별이 멈춘 곳(동부 벼랑 지대 1794, 958) — 갈리드 1,000 + 에필로리아 공헌 주화 200</td></tr>
            <tr><td>세르니카 쪽지</td><td>9단계</td><td>Lv.138</td><td>시작 '또 그려진 별'(세르니카 마을 1143, 1116) · 선행 에필로리아 9단계 + 메인 '네 번째 종'</td><td>별을 덮은 천 — 갈리드 1,000 + 세르니카 공헌 주화 200</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">로랜시아는 1~10단계, 에필로리아·세르니카는 1~8단계가 각 갈리드 100이고 마지막 단계만 갈리드 1,000 + 공헌 주화 200입니다. 세르니카 2~8단계(좌표 비공개 구간)는 데이터에 좌표가 비어 있어 인게임 퀘스트 표시를 확인하세요.</p>
        <h4 class="tp-h">세르니카 숨은 퀘스트</h4>
        <ul class="tp-list">
          <li><b>땅 속의 보물</b> — Lv.94 · 세르니카 마을 <b>952, 1099</b> · 갈리드 1,000 + 세르니카 공헌 주화 50.</li>
          <li><b>세르니카 현상 수배 12종</b> — No.26~37 (Lv.94~138) · 보고 포츠(세르니카 은행 1242, 1139) · 세르니카 공헌 주화 50~200.</li>
        </ul>
        <h4 class="tp-h">떠다니는 상자 3단 체인 — 공헌 주화 70</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>퀘스트</th><th>수락 → 목표</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>떠다니는 상자</td><td>오드리 → 모르겐 (로랜시아 목공소 1509, 1025)</td><td>로랜시아 공헌 주화 10</td></tr>
            <tr><td>2</td><td>또 다른 목격자</td><td>모르겐 → 가토고 (1282, 1137)</td><td>로랜시아 공헌 주화 10</td></tr>
            <tr><td>3</td><td>물결만 남은 자리</td><td>가토고 → 로랜시아 낚시터 (1282, 1137)</td><td>로랜시아 공헌 주화 50</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">시작 조건은 메인 <b>베르나 깊은숲</b> 완료입니다. 세 단계를 모두 마치면 로랜시아 공헌 주화 70을 받습니다.</p>
        <h4 class="tp-h">그레파 수수께끼 7단계 — 정답 아이템</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>정답 아이템</th><th>얻는 곳</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>프랑크 소시지</td><td>동문 미믹 · 오크</td></tr>
            <tr><td>2</td><td>와사비</td><td>절벽 길목 스톤고렘 · 실버고렘</td></tr>
            <tr><td>3</td><td>오블로의 지팡이</td><td>오크 전사 · 오크 왕</td></tr>
            <tr><td>4</td><td>반죽 그릇</td><td>공터 실버고렘</td></tr>
            <tr><td>5</td><td>곤들매기</td><td>얼어붙은 호수 낚시 (낚시 Lv.3)</td></tr>
            <tr><td>6</td><td>유로</td><td>구덩이 언덕 스톤고렘 · 구덩이 언덕 실버고렘</td></tr>
            <tr><td>7</td><td>황다랑어</td><td>외딴섬 유익인 · 외딴섬 유익인 이글</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">수락은 로랜시아 여관 그레파(1362, 1025). 마지막 7단계는 대화 + 로랜시아 공헌 주화 20 보상입니다.</p>
        <h4 class="tp-h">시간 한정 3종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>퀘스트</th><th>시간</th><th>수락 · 장소</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>새벽 반죽</td><td>04:00~07:00</td><td>로사 · 로랜시아 빵가게 1296, 905</td><td>갈리드 5,000 + 로랜시아 공헌 주화 10</td></tr>
            <tr><td>야간 순찰</td><td>21:00~24:00</td><td>하딘 · 밤길 정리 ×10</td><td>갈리드 100 + 로랜시아 공헌 주화 10 외</td></tr>
            <tr><td>잠들지 않는 여관</td><td>19:00~05:00</td><td>티포네 · 저주인형 3개 전달</td><td>갈리드 100 + 로랜시아 공헌 주화 10 외</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">해금 · 고유 보상 퀘스트</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>퀘스트</th><th>조건 · 장소</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>다리가 저리구먼</td><td>가토고에게 붕어 1마리 (낚시 Lv.1 · 선행 '첫 손맛')</td><td>앉기 스킬북</td></tr>
            <tr><td>가토고의 낚싯대</td><td>낚시 1,000회</td><td>가토고의 낚싯대</td></tr>
            <tr><td>광부의 자격</td><td>발굴 Lv.25</td><td>미너스의 픽액스 (광물 피해 3)</td></tr>
            <tr><td>알 수 없는 포털</td><td>Lv.4 · 에이본의 게이트 1918, 1507 → 로랜시아 여관 티포네 1362, 1025</td><td>세계의 진실 I (최대체력 +10 · 마나회복 +0.1)</td></tr>
            <tr><td>작은 보답</td><td>울보요정 · 딱딱한 감자 확정 루트</td><td>로랜시아의 영웅 외 13종 (방어관통 +0.5 · 방어력 +0.5 · 약화효과저항 +1%)</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">현상 수배 37종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>권역</th><th>종수</th><th>번호</th><th>공헌 주화</th></tr></thead>
          <tbody>
            <tr><td>로랜시아</td><td>13종</td><td>No.1~13 (Lv.2~31)</td><td>50 → 200 (No.13 200)</td></tr>
            <tr><td>에필로리아</td><td>12종</td><td>No.14~25 (Lv.36~80)</td><td>50 → 200 (No.25 200)</td></tr>
            <tr><td>세르니카</td><td>12종</td><td>No.26~37 (Lv.94~138) · 보고 포츠(1242, 1139)</td><td>50 → 200 (No.37 200)</td></tr>
          </tbody>
        </table></div>
        ${NOTE_VER}`
    },
    {
      id: 'craft-126',
      cat: 'growth',
      title: 'v1.2.6 신규 제작 장비·스킬북 가이드',
      summary: '미스트·아이스·스켈레톤의 신규 무기 21종과 방어구, 대성공 시 한 등급 위 완성품, 스킬북 186종 성공률 분포와 영웅 III 기대 재료, 확정 전환 3종.',
      body: `
        <h4 class="tp-h">신규 무기 21종 — 미스트 → 아이스 → 스켈레톤의</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>등급</th><th>무기</th><th>종류</th><th>성공률 (대성공)</th><th>대성공 보상</th><th>제작 수수료</th></tr></thead>
          <tbody>
            <tr><td>일반</td><td>미스트 7종</td><td>7직업 무기</td><td>100%</td><td>—</td><td>5,000G</td></tr>
            <tr><td>고급</td><td>아이스 7종</td><td>7직업 무기</td><td>97.5% (2.5%)</td><td>세드 무기</td><td>60,000G</td></tr>
            <tr><td>희귀</td><td>스켈레톤의 7종</td><td>7직업 무기</td><td>97.5% (2.5%)</td><td>데브 무기</td><td>750,000G</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">미스트는 가죽·주괴·천·목재 같은 저단계 재료로 만들고, 스켈레톤의 무기는 고급 가죽·가공 주괴·비단 등 <b>45~75개</b> + 비급·악보·도안 <b>10개</b> + 750,000 갈리드가 들어 재료 부담이 큽니다.</p>
        <h4 class="tp-h">신규 방어구</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>라인</th><th>부위</th><th>등급 · 확률</th><th>대성공 보상</th><th>수수료</th></tr></thead>
          <tbody>
            <tr><td>아이스 (군청)</td><td>터번 · 튜닉 · 반바지 · 슈즈 · 실드 5부위</td><td>고급 · 97.5% (대성공 2.5%)</td><td>깃털 투구(군청) · 가니쉬(군청) · 밑단 칠부바지(군청) · 밤슈즈(군청) · 고블린의 실드</td><td>12,000G</td></tr>
            <tr><td>스켈레톤의 (자월)</td><td>투구 · 조끼 · 바지 · 부츠 · 실드 5부위</td><td>희귀 · 97.5% (대성공 2.5%)</td><td>깃털 투구(자월) · 가니쉬(자월) · 밑단 칠부바지(자월) · 밤슈즈(자월) · 비스컬의 실드</td><td>120,000G</td></tr>
            <tr><td>가니쉬 (상의)</td><td>군청 · 연청 · 자월 (꾸밈 포함 6종)</td><td>군청 희귀 100%(대성공 없음) · 연청 희귀 99% (대성공 1%) · 자월 영웅 100%(대성공 없음)</td><td>가니쉬 (연청) → 가니쉬 (자월) (대성공 1%일 때만 — 군청·자월은 100% 확정이라 대성공 없음)</td><td>30,000 / 60,000 / 250,000G</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>대성공 = 한 등급 위 완성품</b> — 오스 계열 99% / 대성공 1% → 데브, 티아 계열 99% / 1% → 세드처럼 한 번에 위 등급이 나옵니다. 가니쉬 라인에서 대성공 → <b>가니쉬 (자월)</b>이 나오는 경우는 <b>가니쉬 (연청)(99% · 대성공 1%)을 만들 때</b>와 스켈레톤의 세트(자월 · 97.5% · 대성공 2.5%)의 해당 부위(스켈레톤의 조끼 → 가니쉬 (자월))뿐입니다 — 가니쉬 (군청)·가니쉬 (자월)은 100% 확정 제작이라 대성공이 없습니다.</p>
        <h4 class="tp-h">스킬북 186종 — 성공률 분포</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>성공률</th><th>종수</th><th>구간</th><th>예시 재료 · 수수료</th></tr></thead>
          <tbody>
            <tr><td>100%</td><td>82종</td><td>일반 · 기초</td><td>신체 단련 II — 생명의 결정 10 + 지식의 결정 2 + 5,000G</td></tr>
            <tr><td>33%</td><td>30종</td><td>희귀 II</td><td>생명의 결정 30 + 지식의 결정 10 + 30,000G</td></tr>
            <tr><td>15%</td><td>30종</td><td>희귀 III</td><td>생명의 결정 60 + 지식의 결정 20 + 50,000G</td></tr>
            <tr><td>10%</td><td>22종</td><td>영웅 II</td><td>생명의 결정 50 + 지식의 결정 20 + 50,000G</td></tr>
            <tr><td>5%</td><td>22종</td><td>영웅 III</td><td>생명의 결정 100 + 지식의 결정 40 + 100,000G</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">스킬북 186종은 대성공 구분이 없고, <b>실패 누적 보상도 전 종목 없음(–)</b>입니다. v1.2.6 악사 스킬북 <b>보호의 파동 II는 10%</b>(영웅 II 구간), <b>보호의 파동 III는 5%</b>(영웅 III 구간)에 들어갑니다.</p>
        <h4 class="tp-h">영웅 III 1권 기대 재료 (성공률 5%)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구분</th><th>시도 횟수</th><th>생명의 결정</th><th>지식의 결정</th><th>갈리드</th></tr></thead>
          <tbody>
            <tr><td>기대값</td><td>20회</td><td>2,000</td><td>800</td><td>2,000,000G</td></tr>
            <tr><td>95% 확률로 성공</td><td>59회</td><td>5,900</td><td>2,360</td><td>5,900,000G</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">기대 시도 횟수 = 1 ÷ 0.05 = 20회, 95% 확률 확보 = 1 − 0.95ⁿ ≥ 0.95를 만족하는 59회입니다.</p>
        <h4 class="tp-h">직업별 스킬북 제작 수수료 합계</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구분</th><th>종수</th><th>수수료 합계</th></tr></thead>
          <tbody>
            <tr><td>악사</td><td>26종</td><td>1,045,000G</td></tr>
            <tr><td>나머지 6직업 (무도가 · 투사 · 검객 · 자객 · 궁사 · 검사)</td><td>각 24종</td><td>895,000G</td></tr>
            <tr><td>공용</td><td>16종</td><td>350,000G</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">확정 전환 3종 — 성공 10% · 실패 10회 누적 보장</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>결과</th><th>재료</th><th>성공률</th><th>실패 처리</th></tr></thead>
          <tbody>
            <tr><td>지식의 결정</td><td>생명의 결정 ×10</td><td>10%</td><td>실패 10회 누적 시 지식의 결정 지급</td></tr>
            <tr><td>정령의 보석</td><td>행운의 보석 ×10</td><td>10%</td><td>실패 10회 누적 시 정령의 보석 지급</td></tr>
            <tr><td>축복받은 장신구 강화 주문서</td><td>장신구 강화 주문서 ×100</td><td>10%</td><td>실패 10회 누적 시 축복받은 장신구 강화 주문서 지급</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">실패가 10회 쌓이면 성공 아이템이 확정 지급되는 구조라, 최악 10회 시도면 1개를 확보합니다. 지식의 결정 기준 최악 생명의 결정 100개입니다.</p>
        ${NOTE_VER}`
    },
    {
      id: 'box-rates',
      cat: 'growth',
      title: '상자 확률 & 기대값 정리',
      summary: '별가루·원석·갈리드·강화 장신구·길드 코인·브라키시온·낚시 보물상자·수련 강화서 상자의 확률과 1개당 기대값.',
      body: `
        <p class="tp-p">공식 확률 정보의 랜덤 상자 표를 1개당 기대값으로 정리했습니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>상자</th><th>구성품 (확률)</th><th>1개 기대값</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>별가루 상자 1</td><td>10(75%) · 20(20%) · 50(4%) · 100(1%)</td><td>별가루 14.5개</td><td>오크 토벌 보급품</td></tr>
            <tr><td>마흐시온 원석 상자</td><td>10(74%) · 20(20%) · 50(5%) · 100(1%)</td><td>원석 14.9개</td><td>길드 코인 상점</td></tr>
            <tr><td>다니시온 원석 상자</td><td>10(74%) · 20(20%) · 50(5%) · 100(1%)</td><td>원석 14.9개</td><td>—</td></tr>
            <tr><td>갈리드 상자</td><td>1,000(75%) · 5,000(20%) · 25,000(4.5%) · 100,000(0.5%)</td><td>3,375G</td><td>오크 토벌 보급품</td></tr>
            <tr><td>강화 장신구 상자</td><td>+3(65%) +4(20%) +5(8%) +6(5.6%) +7(0.8%) +8(0.4%) +9(0.2%)</td><td>평균 +3.59 · +7 이상 1.4%</td><td>—</td></tr>
            <tr><td>길드 코인 상자</td><td>100(50%) · 200(30%) · 300(15%) · 1,000(4%) · 5,000(1%)</td><td>245 코인</td><td>—</td></tr>
            <tr><td>길드 던전 코인 상자</td><td>50(20%) · 80(30%) · 100(25%) · 140(15%) · 200(10%)</td><td>100 코인</td><td>길드 던전</td></tr>
            <tr><td>브라키시온 상자</td><td>1(60%) · 2(30%) · 3(10%)</td><td>1.5개</td><td>—</td></tr>
            <tr><td>낚시 보물상자</td><td>골드바 100%</td><td>—</td><td>—</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">강화서 상자 확률</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>상자</th><th>구성품 (확률)</th></tr></thead>
          <tbody>
            <tr><td>무기강화서 상자</td><td>무기 강화 주문서 90% · 축복받은 무기 강화 주문서 10%</td></tr>
            <tr><td>방어구강화서 상자</td><td>방어구 강화 주문서 90% · 축복받은 방어구 강화 주문서 10%</td></tr>
            <tr><td>수련 강화서 상자</td><td>얼굴장식 강화 주문서 50% · 갑옷 강화 주문서 50%</td></tr>
            <tr><td>빛나는 수련 강화서 상자</td><td>얼굴장식 45% · 갑옷 45% · 축복받은 얼굴장식 5% · 축복받은 갑옷 5%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">길드 코인 상자(245코인)와 길드 던전 코인 상자(100코인)처럼 평균보다 큰 보상이 낮은 확률로 섞여 있어, 기대값만큼 꾸준히 모으는 쪽이 안정적입니다.</p>
        <p class="tp-note">공식 확률표 기준 확인 2027-01-01 — 기대값은 확률 × 수량 합산 계산값</p>`
    },
    {
      id: 'gathering-fishing',
      cat: 'hunt',
      title: '채광·낚시 생활 효율표',
      summary: '광맥 6종 체력·발굴 경험치, 곡괭이 4종과 제작, 발굴 레벨 보너스, 낚싯대 3종·배 2종·어부의 증표 값, 낚시터 22곳(로랜시아·에필로리아·세르니카) 요구 Lv·대표 어종.',
      body: `
        <h4 class="tp-h">광맥 6종 — 체력 · 발굴 경험치</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>광산</th><th>광맥</th><th>체력</th><th>발굴 경험치</th><th>나오는 것</th></tr></thead>
          <tbody>
            <tr><td>로랜시아 광산</td><td>거친 광맥</td><td>30</td><td>45</td><td>테스시온(원석) · 다이아</td></tr>
            <tr><td>로랜시아 광산</td><td>단단한 광맥</td><td>60</td><td>100</td><td>테스시온(원석) · 다이아</td></tr>
            <tr><td>로랜시아 광산</td><td>반짝이는 광맥</td><td>120</td><td>210</td><td>테스시온(원석) · 다이아</td></tr>
            <tr><td>에필로리아 광산</td><td>거친 광맥</td><td>80</td><td>120</td><td>엘리시온(원석) · 다이아</td></tr>
            <tr><td>에필로리아 광산</td><td>단단한 광맥</td><td>160</td><td>267</td><td>엘리시온(원석) · 다이아</td></tr>
            <tr><td>에필로리아 광산</td><td>반짝이는 광맥</td><td>320</td><td>560</td><td>엘리시온(원석) · 다이아</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">곡괭이 4종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>곡괭이</th><th>광물 피해</th><th>얻는 곳 · 제작</th></tr></thead>
          <tbody>
            <tr><td>픽액스</td><td>2</td><td>상점 (픽액스)</td></tr>
            <tr><td>미너스의 픽액스</td><td>3</td><td>퀘스트 '광부의 자격' (발굴 Lv.25)</td></tr>
            <tr><td>트리픽액스</td><td>5</td><td>스미스 Lv.10 · 픽액스 1 + 가공 주괴 10 + 테스시온(원석) 10 + 50,000G · 성공 5%</td></tr>
            <tr><td>세드픽액스</td><td>9</td><td>스미스 Lv.20 · 트리픽액스 1 + 가공 주괴 20 + 엘리시온(원석) 10 + 100,000G · 성공 5%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>발굴 레벨 보너스</b> — Lv.1 +1 · Lv.10 +3 · Lv.20 +5 · Lv.30 +7 · Lv.40 +9 · Lv.50 +12 · Lv.60 +14 · Lv.70 +16 · Lv.80 +19 · Lv.90 +21 · <b>Lv.99 +23</b></p>
        <h4 class="tp-h">원석 → 보석 → 최상급 보석</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>원석</th><th>보석</th><th>최상급 보석</th><th>얻는 곳</th></tr></thead>
          <tbody>
            <tr><td>테스시온(원석)</td><td>테스시온</td><td>테사리온</td><td>로랜시아 광산 채광</td></tr>
            <tr><td>엘리시온(원석)</td><td>엘리시온</td><td>엘사리온</td><td>에필로리아 광산 채광</td></tr>
            <tr><td>브리시온(원석)</td><td>브리시온</td><td>브리디온</td><td>사냥 · 상자 (제작 시 귀속)</td></tr>
            <tr><td>브라키시온(원석)</td><td>브라키시온</td><td>브라키디온</td><td>설산 파티 던전 · 사냥 (제작 시 귀속)</td></tr>
            <tr><td>마흐시온(원석)</td><td>마흐시온</td><td>마하디온</td><td>길드 코인 상점 · 사냥 (제작 시 귀속)</td></tr>
            <tr><td>다니시온(원석)</td><td>다니시온</td><td>다니온</td><td>상위 사냥터 · 보스 (제작 시 귀속)</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">낚싯대 3종 · 배 2종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>낚싯대</th><th>미끼 절약</th><th>더블캐치</th><th>얻는 곳</th></tr></thead>
          <tbody>
            <tr><td>낚싯대</td><td>0%</td><td>0%</td><td>상점 (낚시터 상인)</td></tr>
            <tr><td>가토고의 낚싯대</td><td>1%</td><td>0%</td><td>퀘스트 '가토고의 낚싯대' (낚시 1,000회)</td></tr>
            <tr><td>트리낚싯대</td><td>2%</td><td>1%</td><td>목공 Lv.10 · 낚싯대 1 + 가공목 10 + 100,000G · 성공 5%</td></tr>
          </tbody>
        </table></div>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>배</th><th>자리</th><th>바다 속도</th><th>내구도</th><th>버티는 시간</th></tr></thead>
          <tbody>
            <tr><td>뗏목</td><td>1명</td><td>12</td><td>1,400</td><td>약 93분</td></tr>
            <tr><td>나무 보트</td><td>2명</td><td>18</td><td>5,600</td><td>약 373분</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>미끼</b> — 일반(낚시터 상인) · 황금(낚시터 상인 · 일일 의뢰) · 외딴섬 특수(외딴섬 여울 전용, 낚시터 상인).</p>
        <p class="tp-p"><b>낚시 레벨 보너스</b> — Lv.1 미끼 절약 +0.1% · 더블캐치 +0.05% → Lv.50 +2% · +1% → Lv.99 +4% · +2%</p>
        <h4 class="tp-h">물고기 팔기 — 어부의 증표 값</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>등급</th><th>한 마리 값</th></tr></thead>
          <tbody>
            <tr><td>일반</td><td>갈리드 10</td></tr>
            <tr><td>고급</td><td>어부의 증표 1개</td></tr>
            <tr><td>희귀</td><td>어부의 증표 3개</td></tr>
            <tr><td>영웅</td><td>어부의 증표 8개</td></tr>
            <tr><td>전설</td><td>어부의 증표 25개</td></tr>
            <tr><td>신화</td><td>어부의 증표 50개</td></tr>
          </tbody>
        </table></div>
        <p class="tp-note">세르니카 광산 1층은 데이터에 광맥(거친 12 · 단단한 20 · 반짝이는 28)만 있고 체력·경험치·드롭이 비어 있어 수치를 적지 않았습니다.</p>
        <h4 class="tp-h">낚시터 22곳 — 대륙 · 요구 Lv · 구분 · 대표 어종</h4>
        <p class="tp-p">로랜시아 · 에필로리아 13곳 + 세르니카 9곳. 자연인 전직은 낚시 Lv.5이고, 어종 도감 293건(+v1.2.6 174건 확장)으로 영구 스탯을 올려요. 고급 이상 어종은 어부의 증표로 바꿔 구름돌 상인에게 쓰세요.</p>
        <div class="table-scroll"><table class="tp-table" data-tp-table="fishing-spots">
          <thead><tr><th>#</th><th>낚시터</th><th>대륙</th><th>요구 Lv</th><th>구분</th><th>대표 어종 · 메모</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>잔잔한 호숫가</td><td>로랜시아</td><td>Lv.0</td><td>민물</td><td>치어·붕어·피라미·잉어·메기</td></tr>
            <tr><td>2</td><td>고요한 내해</td><td>로랜시아</td><td>Lv.0</td><td>선상</td><td>조개·갈치·갯장어·복어·가래상어 (배 필요)</td></tr>
            <tr><td>3</td><td>성곽 절벽 해안</td><td>로랜시아</td><td>Lv.2</td><td>해안</td><td>실치·전갱이·전어·보리멸·홍합</td></tr>
            <tr><td>4</td><td>얼어붙은 호수</td><td>에필로리아</td><td>Lv.3</td><td>민물</td><td>빙어·버들치·자치·둑중개·곤들매기 (그레파 5단계)</td></tr>
            <tr><td>5</td><td>잊혀진 바다</td><td>로랜시아</td><td>Lv.5</td><td>해안</td><td>실치·전갱이·고등어·학꽁치·오징어</td></tr>
            <tr><td>6</td><td>외딴 섬 해안</td><td>로랜시아</td><td>Lv.10</td><td>해안</td><td>실치·전갱이·서대·광어·한치</td></tr>
            <tr><td>7</td><td>숨겨진 바다</td><td>로랜시아</td><td>Lv.20</td><td>해안</td><td>실치·전갱이·문어·청어·대구</td></tr>
            <tr><td>8</td><td>눈보라 빙호</td><td>에필로리아</td><td>Lv.25</td><td>민물</td><td>빙어·버들치·열목어·서릿돔·빙하연어</td></tr>
            <tr><td>9</td><td>모래턱 해안</td><td>로랜시아</td><td>Lv.10</td><td>해안</td><td>참서대·성게·까나리 · 황금: 홍어</td></tr>
            <tr><td>10</td><td>서쪽 바위여울</td><td>로랜시아</td><td>Lv.15</td><td>해안</td><td>별돔·까치복·꼴뚜기 · 황금: 전구어</td></tr>
            <tr><td>11</td><td>물안개 먼바다</td><td>로랜시아</td><td>Lv.20</td><td>선상</td><td>갈치·삼치·쥐치 · 황금: 괭이상어 (배 필요)</td></tr>
            <tr><td>12</td><td>외딴섬 여울</td><td>로랜시아</td><td>Lv.30</td><td>특수 미끼</td><td>신화 산갈치 · 황금오징어 · 유물 링 3종</td></tr>
            <tr><td>13</td><td>서리벼랑 물가</td><td>에필로리아</td><td>Lv.15</td><td>민물</td><td>금강모치·어름치·점농어 · 황금: 연어</td></tr>
            <tr><td>14</td><td>잿빛 호숫가</td><td>세르니카</td><td>Lv.5</td><td>민물</td><td>뱀장어 · 은어</td></tr>
            <tr><td>15</td><td>잿빛 호수 서안</td><td>세르니카</td><td>Lv.10</td><td>민물</td><td>검은 비단잉어 · 달빛금붕어</td></tr>
            <tr><td>16</td><td>붉은 들판 해안</td><td>세르니카</td><td>Lv.20</td><td>해안</td><td>쏠배감펭 · 불꽃가오리</td></tr>
            <tr><td>17</td><td>남녘 모래톱</td><td>세르니카</td><td>Lv.25</td><td>해안</td><td>양태 · 황금투구게</td></tr>
            <tr><td>18</td><td>동굴길 물가</td><td>세르니카</td><td>Lv.25</td><td>민물</td><td>끄리 · 황쏘가리</td></tr>
            <tr><td>19</td><td>저택 그늘못</td><td>세르니카</td><td>Lv.30</td><td>민물</td><td>자라 · 칠성장어</td></tr>
            <tr><td>20</td><td>북서쪽 먼바다</td><td>세르니카</td><td>Lv.30</td><td>선상</td><td>개복치 · 고래상어 (배 장착 필수)</td></tr>
            <tr><td>21</td><td>북풍 여울</td><td>세르니카</td><td>Lv.35</td><td>해안</td><td>늑대고기 · 북풍돛새치</td></tr>
            <tr><td>22</td><td>오우거 곶</td><td>세르니카</td><td>Lv.40</td><td>해안</td><td>혹돔 · 오우거곰치</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">발굴 · 광산 운영 메모</h4>
        <ul class="tp-list">
          <li>광산 입구 NPC 도르만에게서 기본 픽액스(10,000G)를 사서 무기 칸에 장착하면 발굴이 열린다. 발굴 Lv.5에 광부 전직.</li>
          <li>로랜시아 광산(1~4층)과 에필로리아 광산(1~4층)은 주간 7시간을 공유하며 매주 월 05:00 초기화.</li>
          <li>광산 이용권으로 30분씩 최대 3시간 추가 충전(초기화 후에도 보관).</li>
          <li>테스시온·엘리시온 원석은 10개 → 세공 Lv.0으로 1개, 다시 세공 Lv.20으로 테사리온·엘사리온.</li>
        </ul>
`
    },
    {
      id: 'mana-potion-cooking',
      cat: 'growth',
      title: '마나 포션·요리 제작·버프 표',
      summary: '마나 포션 1→6ml 제작 사슬(6ml = 별가루 64 + 26,400G)과 요리 6종의 회복·10분 버프 효과.',
      body: `
        <h4 class="tp-h">마나 포션 제작 사슬 — 전 단계 성공 100%</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>단계</th><th>재료</th><th>수수료</th><th>연금술</th><th>성공률</th></tr></thead>
          <tbody>
            <tr><td>1ml</td><td>별가루 ×2</td><td>200G</td><td>—</td><td>100%</td></tr>
            <tr><td>2ml</td><td>1ml ×2</td><td>250G</td><td>—</td><td>100%</td></tr>
            <tr><td>3ml</td><td>2ml ×2</td><td>500G</td><td>Lv.10</td><td>100%</td></tr>
            <tr><td>4ml</td><td>3ml ×2</td><td>1,000G</td><td>Lv.10</td><td>100%</td></tr>
            <tr><td>5ml</td><td>4ml ×2</td><td>2,000G</td><td>Lv.20</td><td>100%</td></tr>
            <tr><td>6ml</td><td>5ml ×2</td><td>4,000G</td><td>Lv.20</td><td>100%</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>마나 포션 6ml 1개 = 별가루 64개 + 갈리드 26,400</b>(수수료 합계). 마나 포션은 상점에 없고 연금술로만 만들며, 거래 가능한 별가루를 그대로 넣으면 손해이니 귀속 별가루부터 쓰세요.</p>
        <h4 class="tp-h">요리 6종 — 어종 ×3 + 소금 ×1 + 후추 ×1, 성공 100%</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>요리</th><th>주재료</th><th>분류</th><th>효과</th><th>요리 숙련</th></tr></thead>
          <tbody>
            <tr><td>클램차우더</td><td>조개 ×3</td><td>회복</td><td>HP 회복 +80 · 쿨타임 1초</td><td>요리 Lv.0</td></tr>
            <tr><td>생선구이</td><td>붕어 · 치어 · 실치 · 빙어 ×3</td><td>회복</td><td>HP 회복 +80 · 쿨타임 1초</td><td>요리 Lv.0</td></tr>
            <tr><td>홍합탕</td><td>홍합 ×3</td><td>버프 10분</td><td>치명타 +3% · 공격속도 +0.03%</td><td>요리 Lv.20</td></tr>
            <tr><td>오징어구이</td><td>오징어 ×3</td><td>버프 10분</td><td>공격력 +1 · 방어력 +1 · 명중 +0.5</td><td>요리 Lv.20</td></tr>
            <tr><td>한치구이</td><td>한치 ×3</td><td>버프 10분</td><td>PvE 공격력 +3 · PvE 방어력 +2 · PvE 명중 +1 · PvE 회피 +1</td><td>요리 Lv.20</td></tr>
            <tr><td>문어숙회</td><td>문어 ×3</td><td>버프 10분</td><td>보스몬스터 공격력 +3 · 보스몬스터 방어력 +2 · PvE 명중 +1</td><td>요리 Lv.20</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">사냥 전에는 <b>한치구이</b>(PvE 4종), 보스전에는 <b>문어숙회</b>(보스 공격력 +3 · 방어력 +2 · PvE 명중 +1)가 맞습니다. 버프는 10분 지속이니 사냥터 이동 전에 미리 먹지 말고 도착해서 드세요.</p>
        ${NOTE_VER}`
    },
    {
      id: 'guild-research-ach',
      cat: 'growth',
      title: '길드 연구 29종 비용·시간 & 업적 코인',
      summary: '길드 연구 29종 기부금·연구 시간 전체 순위와 업적 35종, 반복 강화 실패 업적, 일일 매일 할 일 5종, 개인방 3종.',
      body: `
        <p class="tp-p">길드 연구 29종의 <b>총 기부금 · 총 연구 시간</b>을 기부금 오름차순으로 정리했습니다. 최저는 치유의 손길(288,000G · 60h), 최고는 관통 강화(4,425,000G · 192h)입니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>길드 연구</th><th>단계별 수치</th><th>기부금 합계</th><th>연구 시간</th></tr></thead>
          <tbody>
            <tr><td>치유의 손길 3단계</td><td>1 → 2 → 3</td><td>288,000G</td><td>60시간</td></tr>
            <tr><td>강철 체력 5단계</td><td>10 → 20 → 30 → 40 → 50</td><td>468,000G</td><td>96시간</td></tr>
            <tr><td>마나의 샘 5단계</td><td>10 → 20 → 30 → 40 → 50</td><td>468,000G</td><td>96시간</td></tr>
            <tr><td>마나 순환 3단계</td><td>0.1 → 0.2 → 0.3</td><td>495,000G</td><td>40시간</td></tr>
            <tr><td>결전 의지 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>585,000G</td><td>108시간</td></tr>
            <tr><td>결전 수호 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>585,000G</td><td>108시간</td></tr>
            <tr><td>숙련 채굴 3단계</td><td>1 → 2 → 3</td><td>594,000G</td><td>60시간</td></tr>
            <tr><td>가호 3단계</td><td>1 → 2 → 3</td><td>742,500G</td><td>68시간</td></tr>
            <tr><td>전투 훈련 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>780,000G</td><td>138시간</td></tr>
            <tr><td>후원 장려 5단계</td><td>0.05 → 0.1 → 0.15 → 0.2 → 0.25</td><td>780,000G</td><td>138시간</td></tr>
            <tr><td>결전 일격 3단계</td><td>1 → 2 → 3</td><td>990,000G</td><td>84시간</td></tr>
            <tr><td>결전 방벽 3단계</td><td>1 → 2 → 3</td><td>990,000G</td><td>84시간</td></tr>
            <tr><td>생명 순환 5단계</td><td>0.2 → 0.4 → 0.6 → 0.8 → 1</td><td>1,215,000G</td><td>108시간</td></tr>
            <tr><td>급소 방어 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,215,000G</td><td>108시간</td></tr>
            <tr><td>결전 급소 방어 3단계</td><td>1 → 2 → 3</td><td>1,327,500G</td><td>68시간</td></tr>
            <tr><td>사냥꾼의 감각 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,620,000G</td><td>138시간</td></tr>
            <tr><td>사냥 정찰 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,620,000G</td><td>138시간</td></tr>
            <tr><td>사냥 방호 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,620,000G</td><td>138시간</td></tr>
            <tr><td>급소 공략 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,620,000G</td><td>138시간</td></tr>
            <tr><td>맹수 사냥꾼 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>맹수 방벽 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>치명 강화 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>비기 연마 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>검술 연마 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>결전 급소 3단계</td><td>1 → 2 → 3</td><td>1,770,000G</td><td>84시간</td></tr>
            <tr><td>방어 훈련 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,950,000G</td><td>300시간</td></tr>
            <tr><td>정밀 사격 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>1,950,000G</td><td>300시간</td></tr>
            <tr><td>회피 기동 5단계</td><td>1 → 2 → 3 → 4 → 5</td><td>4,050,000G</td><td>300시간</td></tr>
            <tr><td>관통 강화 3단계</td><td>1 → 2 → 3</td><td>4,425,000G</td><td>192시간</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">연구 시간이 가장 긴 항목은 300시간(방어 훈련 · 정밀 사격 · 회피 기동)이고, 가장 짧은 항목은 마나 순환 40시간입니다.</p>
        <h4 class="tp-h">단계별 수치가 중요한 연구</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>마나 순환</th><th>수치</th><th>기부금</th><th>시간</th><th>후원 장려</th><th>수치</th><th>기부금</th><th>시간</th></tr></thead>
          <tbody>
            <tr><td>Lv.1</td><td>+0.1</td><td>112,500G</td><td>8시간</td><td>Lv.1</td><td>0.05</td><td>60,000G</td><td>12시간</td></tr>
            <tr><td>Lv.2</td><td>+0.2</td><td>157,500G</td><td>12시간</td><td>Lv.2</td><td>0.10</td><td>90,000G</td><td>18시간</td></tr>
            <tr><td>Lv.3</td><td>+0.3</td><td>225,000G</td><td>20시간</td><td>Lv.3</td><td>0.15</td><td>150,000G</td><td>24시간</td></tr>
            <tr><td>—</td><td>—</td><td>—</td><td>—</td><td>Lv.4</td><td>0.20</td><td>210,000G</td><td>36시간</td></tr>
            <tr><td>—</td><td>—</td><td>—</td><td>—</td><td>Lv.5</td><td>0.25</td><td>270,000G</td><td>48시간</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">업적 35종 — 업적코인</h4>
        <p class="tp-p">업적 35종은 전투력 1 · 어빌리티 수련 7 · 전직 10 · 갈리드 수집가 · 메인 퀘스트 · 강화 도전·성공·대성공 3 · 제작 도전 · 부위별 강화 9 · 길드 출석 · 길드 연구로 구성되고, 각 단계 보상에 <b>업적코인</b>이 들어 있습니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>업적</th><th>단계</th><th>목표</th><th>주요 보상</th></tr></thead>
          <tbody>
            <tr><td>길드 출석</td><td>12단계</td><td>1 · 5 · 10 · 15 · 20 · 30 · 50 · 100 · 200 · 300 · 400 · 500회</td><td>길드 코인 ×15,000 · 업적코인</td></tr>
            <tr><td>길드 연구</td><td>12단계</td><td>5 · 10 · 20 · 50 · 100 · 200 · 300 · 500 · 1,000 · 2,000 · 3,000 · 5,000회</td><td>길드 코인 ×15,000 · 업적코인</td></tr>
            <tr><td>전투력 달성</td><td>12단계</td><td>500 ~ 10,000</td><td>무기·방어구 강화 주문서 ×40 · 업적코인</td></tr>
            <tr><td>메인 퀘스트 완수</td><td>9단계</td><td>5 · 10 · 20 · 30 · 50 · 75 · 100 · 120 · 140개</td><td>갈리드 ×50,000 · 생명의 결정 ×10 · 지식의 결정 ×2 · 업적코인</td></tr>
            <tr><td>제작 도전</td><td>7단계</td><td>10 · 30 · 100 · 300 · 1,000 · 3,000 · 10,000회</td><td>비단 · 고급 가죽 · 가공 주괴 · 가공목 각 100개 · 업적코인</td></tr>
            <tr><td>강화 도전 · 성공 · 대성공</td><td>7 · 7 · 6단계</td><td>도전 10~10,000회 · 성공 5~3,000회 · 대성공 1~300회</td><td>무기·방어구 강화 주문서 ×30 · 업적코인</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">반복 업적 12종 — 강화 실패 횟수마다</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>강화 실패</th><th>실패 횟수마다</th><th>대상 장신구</th></tr></thead>
          <tbody>
            <tr><td>+6 강화 실패</td><td>7회</td><td>다니움 링 · 루비 네클리스</td></tr>
            <tr><td>+7 강화 실패</td><td>7회</td><td>다니움 링 · 루비 네클리스</td></tr>
            <tr><td>+8 강화 실패</td><td>8회</td><td>다니움 링 · 루비 네클리스</td></tr>
            <tr><td>+9 강화 실패</td><td>10회</td><td>다니움 링 · 루비 네클리스</td></tr>
            <tr><td>+10 강화 실패</td><td>11회</td><td>다니움 링 · 루비 네클리스</td></tr>
            <tr><td>+11 강화 실패</td><td>12회</td><td>다니움 링 · 루비 네클리스</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">일일 '매일 할 일' 5종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>할 일</th><th>내용</th><th>보상</th></tr></thead>
          <tbody>
            <tr><td>게임 접속</td><td>오늘 게임에 접속</td><td>갈리드 ×50 · 탈것 ×10</td></tr>
            <tr><td>몬스터 처치</td><td>몬스터 50마리 처치</td><td>갈리드 ×1,000 · 경험치 ×300</td></tr>
            <tr><td>광물 채집</td><td>광물 10개 채집</td><td>갈리드 ×1,000 · 경험치 ×300</td></tr>
            <tr><td>낚시</td><td>낚시 10회</td><td>갈리드 ×1,000</td></tr>
            <tr><td>길드 연구 기부</td><td>길드 연구에 3회 기부</td><td>갈리드 ×1,000</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">개인방 3종</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>방</th><th>사는 값</th><th>되파는 값</th><th>최대 인원</th><th>바닥 크기</th></tr></thead>
          <tbody>
            <tr><td>작은 방</td><td>10,000G</td><td>1,000G</td><td>4명</td><td>10 × 10칸</td></tr>
            <tr><td>중간 방</td><td>1,000,000G</td><td>100,000G</td><td>10명</td><td>16 × 10칸</td></tr>
            <tr><td>큰 방</td><td>10,000,000G</td><td>1,000,000G</td><td>20명</td><td>22 × 10칸</td></tr>
          </tbody>
        </table></div>
        ${NOTE_VER}`
    },
    {
      id: 'passive-special-skills',
      cat: 'job',
      title: '패시브·특수 스킬 효과 도감',
      summary: '스킬 119행 실측 데이터에서 뽑은 공용·직업별 패시브와 특수 효과 — 굳은 결의, 명궁의 경지(공격속도 +15%), 수정의 장막(0.5초 무적), 구원의 부름, 침묵의 그림자 등.',
      body: `
        <p class="tp-p">도감 성장 데이터의 스킬 119행에서 <b>패시브와 특수 효과</b>를 직업별로 추렸습니다. 액티브 피해 수치는 7직업별 핵심 세팅 가이드에 정리했습니다.</p>
        <h4 class="tp-h">직업별 패시브 · 특수 스킬</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>직업</th><th>스킬 (등급)</th><th>효과</th></tr></thead>
          <tbody>
            <tr><td>공용</td><td>굳은 결의 (전설 패시브)</td><td>명중 +3 · 방어관통 +2</td></tr>
            <tr><td>공용</td><td>불침의 가호 (전설 패시브)</td><td>최대체력 +50 · 방어 +2 · 회피 +2</td></tr>
            <tr><td>공용</td><td>생명 증폭 (영웅 패시브)</td><td>최대체력 +100</td></tr>
            <tr><td>공용</td><td>강철 수호 (영웅 패시브)</td><td>방어 +3</td></tr>
            <tr><td>공용</td><td>궤적 간파 (고급 패시브)</td><td>치명타 +2</td></tr>
            <tr><td>공용</td><td>끈질긴 의지 (희귀 패시브)</td><td>방어무시 +2</td></tr>
            <tr><td>공용</td><td>압도 (희귀 패시브)</td><td>상태이상적중 +2</td></tr>
            <tr><td>공용</td><td>정밀 감각 (일반 패시브)</td><td>명중 +1</td></tr>
            <tr><td>공용</td><td>신체 단련 (일반 패시브)</td><td>방어 +1</td></tr>
            <tr><td>공용</td><td>시선 흘리기 (고급 패시브)</td><td>회피 +1</td></tr>
            <tr><td>공용</td><td>앉기 · 대화 (액티브)</td><td>앉기: 그 자리에 앉는다 · 대화: 재사용 60초</td></tr>
            <tr><td>궁사</td><td>명궁의 경지 (전설 패시브)</td><td>명중 +2 · 약화효과 적중 +5 · 공격속도 +15%</td></tr>
            <tr><td>궁사</td><td>급소 간파 (영웅 패시브)</td><td>치명피해 +4 · 방어관통 +2</td></tr>
            <tr><td>궁사</td><td>냉철한 조준 (영웅 패시브)</td><td>공격 4회마다 공격력 15% 추가 피해</td></tr>
            <tr><td>궁사</td><td>질풍의 시위 (희귀 패시브)</td><td>추가타 +3</td></tr>
            <tr><td>궁사</td><td>가벼운 발걸음 (희귀 패시브)</td><td>이동속도 +30%</td></tr>
            <tr><td>무도가</td><td>날랜 몸놀림 (영웅 패시브)</td><td>공격속도 +10% · 이동속도 +50%</td></tr>
            <tr><td>무도가</td><td>내공 각성 (전설 패시브)</td><td>명중 +2 · 방어무시 +2 · 치명 +4</td></tr>
            <tr><td>무도가</td><td>파쇄권 (영웅 액티브)</td><td>공격력 110% 피해 · 높은 확률로 보호막 삭제</td></tr>
            <tr><td>무도가</td><td>수비 자세 (영웅 패시브)</td><td>방어력 +2 · 최대체력 +75</td></tr>
            <tr><td>투사</td><td>태풍의 눈 (전설 패시브)</td><td>방어력 +5 · 최대체력 +75</td></tr>
            <tr><td>투사</td><td>비천의 창 (영웅 패시브)</td><td>공격범위 +1</td></tr>
            <tr><td>투사</td><td>전장 장악 (영웅 패시브)</td><td>상태이상적중 +3 · 명중 +1</td></tr>
            <tr><td>검객</td><td>검성의 경지 (전설 패시브)</td><td>명중 +2 · 방어력 +3 · 상태이상 적중 +5</td></tr>
            <tr><td>검객</td><td>불굴의 투혼 (영웅 패시브)</td><td>체력회복 +1 · 방어력 +2</td></tr>
            <tr><td>자객</td><td>침묵의 그림자 (전설 패시브)</td><td>공격 적중 시 일정 확률로 대상 MP 5% 제거 · 1초 침묵</td></tr>
            <tr><td>자객</td><td>치명상 (영웅 패시브)</td><td>중독 상태 대상에게 주는 치명 피해 +4</td></tr>
            <tr><td>자객</td><td>빈틈 탐색 (일반 액티브)</td><td>600초 동안 치명타 70% 증가</td></tr>
            <tr><td>검사</td><td>불굴의 신념 (전설 패시브 · 재사용 40초)</td><td>상태이상에 걸리면 3초간 최대 체력 20%만큼 보호막</td></tr>
            <tr><td>검사</td><td>철괴 (일반 액티브)</td><td>600초간 받는 피해 감소 +1</td></tr>
            <tr><td>악사</td><td>조화의 경지 (전설 패시브)</td><td>최대체력 +150 · 방어력 +4</td></tr>
            <tr><td>악사</td><td>수정의 장막 (희귀 패시브 · 재사용 300초)</td><td>생명력이 0.1 이하가 되면 0.5초간 무적</td></tr>
            <tr><td>악사</td><td>구원의 부름 (영웅 액티브 · 재사용 180초 · MP 10)</td><td>파티원을 자신의 위치로 소환</td></tr>
            <tr><td>악사</td><td>진실의 공명 (영웅 액티브 · 재사용 30초 · MP 9)</td><td>20초간 자신과 파티원 치명저항 +5 · 은신감지</td></tr>
            <tr><td>악사</td><td>영감 (일반 패시브)</td><td>MP 회복 +0.3</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>눈에 띄는 특수 효과</b> — 궁사 명궁의 경지(공격속도 +15%), 무도가 날랜 몸놀림(공속 +10% · 이속 +50%), 자객 침묵의 그림자(적중 시 MP 5% 제거 · 1초 침묵), 검사 불굴의 신념(상태이상 시 3초 보호막), 악사 수정의 장막(치명타 방지 0.5초 무적), 악사 구원의 부름(파티원 소환).</p>
        ${NOTE_VER}`
    },
    {
      id: 'token-sets',
      cat: 'growth',
      title: '루카·로웰 증표 & 필드 보스 토벌 증표 세트',
      summary: '루카의 증표 10세트·로웰의 증표 6세트 총합과 세르니카 신규 필드 보스 3종(마의정령 군주·천년 나무귀신·다크오우거 대장) 1/3/5/10개 교환 증표 효과표.',
      body: `
        <h4 class="tp-h">루카의 증표 10세트 — 각 1개, 총합</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>세트</th><th>능력치</th><th>세트</th><th>능력치</th></tr></thead>
          <tbody>
            <tr><td>루카의 증표 I</td><td>명중 +0.5 · 최대체력 +10</td><td>VI</td><td>방어력 +0.5 · 추가타 +1%</td></tr>
            <tr><td>II</td><td>방어력 +0.5 · 치명타 +1%</td><td>VII</td><td>회피 +0.5 · 최대마나 +10</td></tr>
            <tr><td>III</td><td>회피 +0.5 · 공격력 +1</td><td>VIII</td><td>방어관통 +0.5 · 치명타 +1%</td></tr>
            <tr><td>IV</td><td>방어관통 +0.5 · 추가타 +1%</td><td>IX</td><td>명중 +0.5 · 공격력 +1</td></tr>
            <tr><td>V</td><td>명중 +0.5 · 체력회복 +0.1</td><td>X</td><td>회피 +0.5 · 최대체력 +10</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>10세트 총합</b> — 명중 +1.5 · 공격력 +2 · 치명타 +2% · 방어력 +1 · 회피 +1.5 · 방어관통 +1 · 추가타 +2% · 최대체력 +20 · 체력회복 +0.1 · 최대마나 +10</p>
        <h4 class="tp-h">로웰의 증표 6세트 — 각 1개, 총합</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>세트</th><th>능력치</th></tr></thead>
          <tbody>
            <tr><td>로웰의 증표 I</td><td>PvP 명중 +0.5 · 최대체력 +10</td></tr>
            <tr><td>II</td><td>스킬 방어력 +1 · PvE 치명타 +1%</td></tr>
            <tr><td>III</td><td>PvP 회피 +0.5 · 일반몬스터 공격력 +1</td></tr>
            <tr><td>IV</td><td>PvP 방어관통 +0.5 · PvP 공격력 +1</td></tr>
            <tr><td>V</td><td>일반 명중 +0.5 · 체력회복 +0.1</td></tr>
            <tr><td>VI</td><td>일반몬스터 방어력 +0.5 · 보스몬스터 공격력 +1</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>6세트 총합</b> — PvP 명중 +0.5 · 최대체력 +10 · 스킬 방어력 +1 · PvE 치명타 +1% · PvP 회피 +0.5 · 일반몬스터 공격력 +1 · PvP 방어관통 +0.5 · PvP 공격력 +1 · 일반 명중 +0.5 · 체력회복 +0.1 · 일반몬스터 방어력 +0.5 · 보스몬스터 공격력 +1</p>
        <h4 class="tp-h">세르니카 신규 필드 보스 토벌 증표 — 1 / 3 / 5 / 10개 교환</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>보스</th><th>I (1개)</th><th>II (3개)</th><th>III (5개)</th><th>IV (10개)</th></tr></thead>
          <tbody>
            <tr><td>마의정령 군주</td><td>스킬 대미지감소 +1</td><td>스킬 대미지감소무시 +1</td><td>대미지감소무시 +0.5</td><td>PvE 방어력 +0.5</td></tr>
            <tr><td>천년 나무귀신</td><td>치명피해저항 +1</td><td>추가타저항 +1</td><td>PvE 치명저항 +1</td><td>스킬 방어력 +1</td></tr>
            <tr><td>다크오우거 대장</td><td>일반 대미지감소무시 +1</td><td>일반 추가대미지 +1</td><td>일반 대미지감소 +1</td><td>PvE 명중 +0.5</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">다크오우거 대장의 증표는 몬스터 이름 <b>다크오우거 근위대장</b>을 쓰는 보스와 같은 세트입니다. 세르니카 신규 3종은 몬스터 데이터 기준 <b>재등장 60분</b>이며, 체력·공격력 수치는 데이터가 임시값으로 보여 적지 않았습니다.</p>
        <h4 class="tp-h">기존 필드 보스 토벌 증표 — 같은 1 / 3 / 5 / 10개 구조</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>보스</th><th>I (1개)</th><th>II (3개)</th><th>III (5개)</th><th>IV (10개)</th></tr></thead>
          <tbody>
            <tr><td>고렘 대장</td><td>최대체력 +10</td><td>방어력 +0.5</td><td>최대체력 +10</td><td>최대체력 +10</td></tr>
            <tr><td>유익인 대장</td><td>최대마나 +10</td><td>명중 +0.5</td><td>최대마나 +10</td><td>회피 +0.5</td></tr>
            <tr><td>오크 대장</td><td>최대체력 +10</td><td>최대마나 +10</td><td>명중 +0.5</td><td>공격력 +1</td></tr>
            <tr><td>페페 대장</td><td>최대체력 +15</td><td>최대마나 +15</td><td>회피 +0.5</td><td>공격력 +1</td></tr>
            <tr><td>고대 아이스고렘</td><td>최대체력 +20</td><td>최대마나 +20</td><td>방어력 +0.5</td><td>공격력 +1 · 명중 +0.5</td></tr>
            <tr><td>고블린왕</td><td>치명피해저항 +1</td><td>치명저항 +1</td><td>보스몬스터 방어력 +1</td><td>PvE 방어관통 +0.5</td></tr>
            <tr><td>지배자 리모하즈</td><td>극대화저항 +1</td><td>PvE 대미지감소무시 +1</td><td>보스몬스터 방어력 +1</td><td>PvE 방어관통 +0.5</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">증표 세트는 수집품도감 '아이템' 분류에 들어 있어, 한 세트의 I~IV를 모두 모으면 표의 능력치가 도감에 등록됩니다.</p>
        ${NOTE_VER}`
    },
    {
      id: 'farming-spots-map',
      cat: 'hunt',
      title: '재료별 파밍 꿀자리 · 밀집도 & 미니 지도',
      summary: '목재·천·가죽·주괴 재료별 파밍 꿀자리 TOP과 에필로리아·로랜시아·세르니카 밀집도 순위를 도트 압정 핀 미니 지도에서 바로 확인합니다.',
      body: `
        <p class="tp-p">목재 · 천 · 가죽 · 주괴 네 재료를 가장 많이 주는 사냥터와 대륙별 밀집도 순위를 정리했습니다. 미니 지도에서 대륙과 재료를 고르고 <b>도트 압정 핀</b>을 누르면 사냥터 요약과 <b>지도에서 크게 보기 →</b>가 열립니다.</p>
        <div data-tp-farmmap></div>
        <p class="tp-note">수치 기준 — 사냥터 129곳 데이터(마리수 · 밀집도 · 권장 Lv · 권장 전투력)와 몬스터 580종 드롭 데이터 · 몬스터 리젠 3초 기준 · 밀집도 = 마리수 ÷ 면적 × 10,000</p>
        <h4 class="tp-h">재료별 파밍 꿀자리 TOP</h4>
        <p class="tp-p">몬스터 데이터의 첫 드롭이 목재 · 천 · 가죽 · 주괴인 사냥터를 재료별로 모아 <b>마리수 순</b>으로 정렬했습니다. 권장 전투력이 내 전투력보다 높으면 사냥이 느려지니 한 단계 아래 사냥터부터 도세요.</p>
        <div class="table-scroll"><table class="tp-table" data-tp-table="farm-mat">
          <thead><tr><th>재료</th><th>사냥터</th><th>마리수</th><th>밀집도</th><th>권장 Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td rowspan="6" class="tp-matcell mat-wood">목재</td><td>광부의 능선</td><td>244마리</td><td>14.9</td><td>Lv.28</td><td>2,250</td></tr>
            <tr><td>쇠락한 공터</td><td>196마리</td><td>15.7</td><td>Lv.16</td><td>1,150</td></tr>
            <tr><td>북서 대고원</td><td>176마리</td><td>13</td><td>Lv.52</td><td>4,300</td></tr>
            <tr><td>동문 들판</td><td>148마리</td><td>12.2</td><td>Lv.6</td><td>350</td></tr>
            <tr><td>중동부 초원</td><td>148마리</td><td>12.6</td><td>Lv.56</td><td>4,600</td></tr>
            <tr><td>동부 벼랑 지대</td><td>116마리</td><td>11.5</td><td>Lv.76</td><td>6,350</td></tr>
            <tr><td rowspan="5" class="tp-matcell mat-cloth">천</td><td>베르나 깊은숲</td><td>364마리</td><td>22.2</td><td>Lv.8</td><td>450</td></tr>
            <tr><td>모래 구덩이 언덕</td><td>204마리</td><td>17</td><td>Lv.19</td><td>1,450</td></tr>
            <tr><td>마을 동쪽 들판</td><td>184마리</td><td>12.6</td><td>Lv.36</td><td>2,950</td></tr>
            <tr><td>남동 끝자락</td><td>135마리</td><td>11.7</td><td>Lv.68</td><td>5,650</td></tr>
            <tr><td>서북 구릉지</td><td>131마리</td><td>12.3</td><td>Lv.40</td><td>3,250</td></tr>
            <tr><td rowspan="6" class="tp-matcell mat-leather">가죽</td><td>북쪽 호수 기슭</td><td>227마리</td><td>12.9</td><td>Lv.64</td><td>5,300</td></tr>
            <tr><td>붉은흙 고갯길</td><td>210마리</td><td>18.5</td><td>Lv.2</td><td>150</td></tr>
            <tr><td>남부 평원</td><td>148마리</td><td>13</td><td>Lv.48</td><td>3,950</td></tr>
            <tr><td>잊혀진 초지</td><td>144마리</td><td>15.1</td><td>Lv.22</td><td>1,700</td></tr>
            <tr><td>바위절벽 길목</td><td>128마리</td><td>9.4</td><td>Lv.10</td><td>650</td></tr>
            <tr><td>중앙 웅덩이 지대</td><td>100마리</td><td>12.8</td><td>Lv.60</td><td>4,950</td></tr>
            <tr><td rowspan="7" class="tp-matcell mat-ore">주괴</td><td>긴바위 벌판</td><td>372마리</td><td>20.1</td><td>Lv.4</td><td>250</td></tr>
            <tr><td>신성한 나무숲</td><td>212마리</td><td>14.7</td><td>Lv.25</td><td>2,050</td></tr>
            <tr><td>북동 고원</td><td>200마리</td><td>11.2</td><td>Lv.80</td><td>6,700</td></tr>
            <tr><td>협곡 남쪽 들판</td><td>119마리</td><td>12.5</td><td>Lv.44</td><td>3,600</td></tr>
            <tr><td>키큰숲 목초지</td><td>84마리</td><td>6.4</td><td>Lv.13</td><td>850</td></tr>
            <tr><td>물안개 외딴섬</td><td>72마리</td><td>20.9</td><td>Lv.31</td><td>2,500</td></tr>
            <tr><td>동부 평원</td><td>64마리</td><td>11.5</td><td>Lv.72</td><td>6,000</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">에필로리아 일반 필드 12곳 — 몬스터 수 · 밀집도 순위</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="epil-field">
          <thead><tr><th>순위</th><th>사냥터</th><th>드롭 재료</th><th>마리수</th><th>밀집도</th><th>권장 Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>북쪽 호수 기슭</td><td><span class="tp-mat mat-leather">가죽</span></td><td>227마리</td><td>12.9</td><td>Lv.64</td><td>5,300</td></tr>
            <tr><td>2</td><td>북동 고원</td><td><span class="tp-mat mat-ore">주괴</span></td><td>200마리</td><td>11.2</td><td>Lv.80</td><td>6,700</td></tr>
            <tr><td>3</td><td>마을 동쪽 들판</td><td><span class="tp-mat mat-cloth">천</span></td><td>184마리</td><td>12.6</td><td>Lv.36</td><td>2,950</td></tr>
            <tr><td>4</td><td>북서 대고원</td><td><span class="tp-mat mat-wood">목재</span></td><td>176마리</td><td>13</td><td>Lv.52</td><td>4,300</td></tr>
            <tr><td>5</td><td>남부 평원</td><td><span class="tp-mat mat-leather">가죽</span></td><td>148마리</td><td>13</td><td>Lv.48</td><td>3,950</td></tr>
            <tr><td>6</td><td>중동부 초원</td><td><span class="tp-mat mat-wood">목재</span></td><td>148마리</td><td>12.6</td><td>Lv.56</td><td>4,600</td></tr>
            <tr><td>7</td><td>남동 끝자락</td><td><span class="tp-mat mat-cloth">천</span></td><td>135마리</td><td>11.7</td><td>Lv.68</td><td>5,650</td></tr>
            <tr><td>8</td><td>서북 구릉지</td><td><span class="tp-mat mat-cloth">천</span></td><td>131마리</td><td>12.3</td><td>Lv.40</td><td>3,250</td></tr>
            <tr><td>9</td><td>협곡 남쪽 들판</td><td><span class="tp-mat mat-ore">주괴</span></td><td>119마리</td><td>12.5</td><td>Lv.44</td><td>3,600</td></tr>
            <tr><td>10</td><td>동부 벼랑 지대</td><td><span class="tp-mat mat-wood">목재</span></td><td>116마리</td><td>11.5</td><td>Lv.76</td><td>6,350</td></tr>
            <tr><td>11</td><td>중앙 웅덩이 지대</td><td><span class="tp-mat mat-leather">가죽</span></td><td>100마리</td><td>12.8</td><td>Lv.60</td><td>4,950</td></tr>
            <tr><td>12</td><td>동부 평원</td><td><span class="tp-mat mat-ore">주괴</span></td><td>64마리</td><td>11.5</td><td>Lv.72</td><td>6,000</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">레벨대별로 보면 Lv.36 마을 동쪽 들판(184마리 · 천) → Lv.48 남부 평원(148 · 가죽) → Lv.64 북쪽 호수 기슭(227 · 가죽) → Lv.80 북동 고원(200 · 주괴) 순으로 이어집니다.</p>
        <h4 class="tp-h">에필로리아 시간제 · 던전 — 밀집도 순</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="epil-dungeon">
          <thead><tr><th>순위</th><th>던전</th><th>마리수</th><th>밀집도</th><th>권장 Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>에필로리아 북동쪽 동굴 4층</td><td>142마리</td><td>34.6</td><td>Lv.88~93</td><td>7,450</td></tr>
            <tr><td>2</td><td>에필로리아 비밀 동굴 1</td><td>76마리</td><td>29.7</td><td>Lv.61~67</td><td>5,050</td></tr>
            <tr><td>3</td><td>에필로리아 비밀 동굴 2</td><td>98마리</td><td>28.4</td><td>Lv.75~80</td><td>—</td></tr>
            <tr><td>4</td><td>에필로리아 비밀 동굴 3</td><td>60마리</td><td>25.2</td><td>Lv.88</td><td>—</td></tr>
            <tr><td>5</td><td>에필로리아 두더지 굴</td><td>114마리</td><td>21.4</td><td>Lv.40~59</td><td>3,250</td></tr>
            <tr><td>6</td><td>에필로리아 북동쪽 동굴 2층</td><td>142마리</td><td>14.4</td><td>Lv.61~67</td><td>5,050</td></tr>
            <tr><td>7</td><td>에필로리아 북동쪽 동굴 3층</td><td>136마리</td><td>13.5</td><td>Lv.75~80</td><td>6,250</td></tr>
            <tr><td>8</td><td>에필로리아 북동쪽 동굴 1층</td><td>124마리</td><td>9.8</td><td>Lv.48~56</td><td>3,950</td></tr>
          </tbody>
        </table></div>
        <p class="tp-note">비밀 동굴 2 · 3은 권장 전투력이 데이터에 비어 있어 —로 표시했습니다. 에필로리아 광산 1~4층은 몬스터가 아닌 광맥(채광)이라 제외했습니다.</p>
        <h4 class="tp-h">로랜시아 &amp; 세르니카 밀집도 TOP 10</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="rs-density">
          <thead><tr><th>순위</th><th>사냥터</th><th>지역</th><th>마리수</th><th>밀집도</th><th>권장 Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>동쪽 지하 통로</td><td>로랜시아</td><td>54마리</td><td>49.1</td><td>Lv.16~23</td><td>1,150</td></tr>
            <tr><td>2</td><td>로랜시아 하수도 3층</td><td>로랜시아</td><td>54마리</td><td>40.4</td><td>Lv.28~35</td><td>2,250</td></tr>
            <tr><td>3</td><td>로랜시아 숲 3</td><td>로랜시아</td><td>120마리</td><td>32.9</td><td>Lv.34~43</td><td>2,750</td></tr>
            <tr><td>4</td><td>로랜시아 숲 1</td><td>로랜시아</td><td>142마리</td><td>32</td><td>Lv.13~17</td><td>850</td></tr>
            <tr><td>5</td><td>로랜시아 숲 2</td><td>로랜시아</td><td>126마리</td><td>31</td><td>Lv.23~27</td><td>1,800</td></tr>
            <tr><td>6</td><td>서쪽 지하 통로</td><td>로랜시아</td><td>92마리</td><td>28.3</td><td>Lv.16~23</td><td>1,150</td></tr>
            <tr><td>7</td><td>세르니카 신전 지하실 3</td><td>세르니카</td><td>54마리</td><td>26.4</td><td>Lv.134~142</td><td>16,500</td></tr>
            <tr><td>8</td><td>세르니카 지하 동굴 2</td><td>세르니카</td><td>54마리</td><td>25.3</td><td>Lv.122~126</td><td>13,950</td></tr>
            <tr><td>9</td><td>하수도 2층</td><td>로랜시아</td><td>122마리</td><td>22.3</td><td>Lv.22~24</td><td>1,700</td></tr>
            <tr><td>10</td><td>베르나 깊은숲</td><td>로랜시아</td><td>364마리</td><td>22.2</td><td>Lv.8</td><td>450</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">좁은 통로 · 숲에 몬스터가 몰린 곳이 밀집도 상위입니다. 동쪽 지하 통로(49.1)와 하수도 3층(40.4) · 로랜시아 숲 3/1/2(32.9 · 32 · 31)가 로랜시아의 대표 밀집 사냥터이고, 세르니카는 신전 지하실 3(26.4) · 지하 동굴 2(25.3)가 가장 촘촘합니다.</p>
        <p class="tp-note">기준 — 로랜시아 광산 1~4층 제외 (채광 지역 · 권장 Lv 확인 전이라 몬스터 사냥터 순위에서 뺐습니다). 마리수가 같으면 밀집도가 높은 곳을 앞에 둡니다.</p>
        <h4 class="tp-h">로랜시아 &amp; 세르니카 마리수 TOP 10</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="rs-count">
          <thead><tr><th>순위</th><th>사냥터</th><th>지역</th><th>마리수</th><th>밀집도</th><th>권장 Lv</th><th>권장 전투력</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>로랜시아 해저 동굴</td><td>로랜시아</td><td>586마리</td><td>14.5</td><td>Lv.18~27</td><td>1,350</td></tr>
            <tr><td>2</td><td>북서쪽 들판</td><td>세르니카</td><td>444마리</td><td>8.5</td><td>Lv.118</td><td>13,100</td></tr>
            <tr><td>3</td><td>동쪽 고목 지대</td><td>세르니카</td><td>414마리</td><td>12.1</td><td>Lv.126</td><td>14,800</td></tr>
            <tr><td>4</td><td>북동쪽 오우거 언덕</td><td>세르니카</td><td>393마리</td><td>8.1</td><td>Lv.134</td><td>16,500</td></tr>
            <tr><td>5</td><td>긴바위 벌판</td><td>로랜시아</td><td>372마리</td><td>20.1</td><td>Lv.4</td><td>250</td></tr>
            <tr><td>6</td><td>북쪽 광산길</td><td>세르니카</td><td>368마리</td><td>11.7</td><td>Lv.122</td><td>13,950</td></tr>
            <tr><td>7</td><td>남동쪽 동굴길</td><td>세르니카</td><td>368마리</td><td>8.7</td><td>Lv.138</td><td>17,350</td></tr>
            <tr><td>8</td><td>베르나 깊은숲</td><td>로랜시아</td><td>364마리</td><td>22.2</td><td>Lv.8</td><td>450</td></tr>
            <tr><td>9</td><td>서쪽 다리길</td><td>세르니카</td><td>364마리</td><td>10.5</td><td>Lv.110</td><td>11,400</td></tr>
            <tr><td>10</td><td>서부 붉은 들판</td><td>세르니카</td><td>308마리</td><td>10.9</td><td>Lv.114</td><td>12,250</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">마리수 절대량은 <b>동쪽 고목 지대 414</b> · <b>북서쪽 들판 444</b>(세르니카)와 <b>로랜시아 해저 동굴 586</b>(전체 1위)이 압도합니다. 넓은 필드는 밀집도가 낮아 이동 시간이 길어지니, 밀집도(마리수 ÷ 면적)와 마리수를 함께 보고 고르세요.</p>
        <p class="tp-note">공개 기준 — 드롭 재료는 몬스터 데이터의 첫 드롭 기준 · 세르니카 몬스터 드롭은 아직 데이터에 없음 · 개별 몬스터 낱개 젠 좌표는 공개 데이터 미제공 — 사냥터 구역 핀 기준 · v1.2.6(2026-12-29) · 확인 2027-01-02</p>`
    },
    {
      id: 'weekend-beta-channel',
      cat: 'event',
      title: '주말 베타 채널 총정리 — 토 09:00~월 09:00, 경험치 +30%·갈리드 +100%',
      summary: '매주 토요일 09:00 ~ 월요일 09:00 개방(이번 주말 1/2 09:00 ~ 1/4 09:00). 로랜시아 여관 티포네로 입장, 갈리드 획득 +100%·경험치 획득 +30%, 마을 밖 전 지역 PK.',
      body: `
        <p class="tp-note">다출처 인게임 안내 정리·2027-01-02 개방 목격 기준(공식 공지 원문·로컬 데이터 미확인)</p>
        <p class="tp-p">주말마다 열리는 <b>주말 베타 채널</b>(주말 PK 특수 채널)입니다. 2027-01-02(토) 09:00 개방이 커뮤니티에서 목격됐고, 인게임 안내를 정리한 여러 출처의 내용이 서로 일치합니다. 공식 공지 원문과 로컬 데이터에는 채널 정보가 없어 <b>인게임 안내 기준</b>으로만 적습니다.</p>
        <h4 class="tp-h">운영 시간 (한국 시간)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구분</th><th>시간</th></tr></thead>
          <tbody>
            <tr><td>매주</td><td><b>토요일 09:00 ~ 월요일 09:00</b></td></tr>
            <tr><td>이번 주말</td><td><b>1/2(토) 09:00 ~ 1/4(월) 09:00</b></td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">혜택</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>항목</th><th>효과</th></tr></thead>
          <tbody>
            <tr><td>갈리드 획득</td><td><b>+100%</b></td></tr>
            <tr><td>경험치 획득</td><td><b>+30%</b></td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">입장 방법</h4>
        <ul class="tp-list">
          <li><b>로랜시아 여관</b> 순간이동 관리인 <b>티포네</b> — 베타 채널로 입장</li>
          <li><b>에필로리아 여관</b> <b>스타시</b> — 채널 변경으로 입장 가능</li>
          <li>입장료 없음</li>
        </ul>
        <h4 class="tp-h">채널 규칙</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>구분</th><th>내용</th></tr></thead>
          <tbody>
            <tr><td>전투 지역</td><td>마을 밖 <b>전 지역 전투 지역(PK)</b></td></tr>
            <tr><td>거래 · 상점</td><td>거래 · 상점 설치 불가 <b>(파티는 가능)</b></td></tr>
            <tr><td>매칭</td><td>같은 서버군끼리 매칭 (예: 엘1 · 엘2)</td></tr>
            <tr><td>사망</td><td><b>장비 파손</b></td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">사냥 효율만 보고 들어가기보다 <b>사망 시 장비 파손</b>과 <b>마을 밖 전 지역 PK</b>를 먼저 생각하세요. 거래와 상점 설치는 막혀 있어 포션·정비는 채널에 들어가기 전에 마쳐야 합니다.</p>
        <p class="tp-note">시간 · 혜택 · 규칙은 인게임 안내 정리 기준 · 공식 공지 원문·로컬 데이터 미확인 — 변경 가능</p>`
    },
    {
      id: 'guild-cape-wardrobe-bid',
      cat: 'growth',
      title: '길드 망토·의상실 등장식 & 길드집 입찰',
      summary: 'v1.2.6 길드 망토(등장식)와 의상실 등장식 10단계(총 130단계) 커뮤니티·인게임 목격, 데이터로 확인된 길드 상점 갑옷 마법 부여석, 길드집 월간 입찰.',
      body: `
        <p class="tp-p">v1.2.6(2026-12-29) 길드 관련 변경을 <b>로컬 데이터로 확인된 사실</b>과 <b>커뮤니티·인게임 목격(확률표 미반영)</b>으로 나눠 정리했습니다.</p>
        <h4 class="tp-h">데이터로 확인된 것 — 아이템 데이터</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>아이템</th><th>등급 · 분류</th><th>확인 내용</th></tr></thead>
          <tbody>
            <tr><td><b>길드망토</b></td><td>고급 · 장신구·의상 &gt; 망토 · 날개</td><td>분류 <b>등장식</b></td></tr>
            <tr><td><b>길드망토 선택상자</b></td><td>고급 · 상자 &gt; 선택 상자</td><td>선택 상자 분류로 등록</td></tr>
            <tr><td><b>갑옷 마법 부여석</b></td><td>일반 · 소모품 &gt; 마법 부여석 · 100G</td><td>판매처에 <b>길드 상인</b> 포함 (보석 상인 · 일일 의뢰도)</td></tr>
            <tr><td><b>축복받은 갑옷 마법 부여석</b></td><td>소모품 &gt; 마법 부여석</td><td>판매처에 <b>길드 상인</b> 포함</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">커뮤니티 · 인게임 목격 — 확률표 미반영</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>항목</th><th>전해지는 내용</th><th>데이터 대조</th></tr></thead>
          <tbody>
            <tr><td>길드 망토 10종</td><td>v1.2.6에서 길드 망토 10종(등장식)이 추가되고 색상별 망토가 실제 지급됨 — 2027-01-02 오전 인게임 목격</td><td>아이템 데이터에는 <b>길드망토</b> 1종과 <b>길드망토 선택상자</b>만 기록 — 10종 개별 이름·색상·획득처는 <b>미확인</b></td></tr>
            <tr><td>의상실 등장식 10단계</td><td>의상실에 등장식 수집 항목 10단계가 추가돼 기존 120단계에서 <b>총 130단계</b>가 됐다는 언급</td><td>로컬 확률표에는 상의·하의·투구·신발 4부위 × 30단계 = <b>120단계</b>만 반영 — 등장식 10단계의 <b>세부 보상 수치는 미확인</b></td></tr>
            <tr><td>길드집 월간 입찰</td><td>로랜시아 길드집에 월간 입찰이 있고, 입찰금은 <b>길드 보관함의 갈리드</b>로 지불하며 더 높은 입찰가가 나오면 기존 입찰금이 <b>보관함으로 자동 반환</b>된다고 알려짐</td><td>로컬 데이터에 길드집 항목 없음 — 수치·규칙 원문 <b>미확인(참고)</b></td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">등장식 10단계는 의상실 마일스톤 계산기와 성장 표가 아직 <b>120단계 기준</b>이므로, 등장식 보상 수치는 인게임 의상실 화면에서 직접 확인하세요.</p>
        <h4 class="tp-h">미확인 — 단정하지 않는 항목</h4>
        <ul class="tp-list">
          <li><b>길드 던전 코인 상자 100개 단위</b> — 확률표의 길드 던전 코인 상자는 50(20%) · 80(30%) · 100(25%) · 140(15%) · 200(10%)만 있어 <b>100개 고정 상자는 확인되지 않음</b></li>
          <li><b>신규 가입 길드원 24시간 보관함 제한</b> — 로컬 데이터에 없어 <b>미확인</b></li>
        </ul>
        <p class="tp-note">확인 2027-01-02 — 로컬 아이템·확률표 데이터 기준 · 등장식 보상 수치와 길드집 입찰 세부 규칙은 확률표 갱신 후 재확인 예정</p>`
    },
    {
      id: 'skillbook-guide',
      cat: 'job',
      title: '전 직업 스킬북 총정리 — 공용 기본 → 중·후반 스킬 & 획득·구매처',
      summary: '스킬 119종 · 제작 186종 · 스킬북 출처 123행을 데이터 그대로 대조 — I→II→III 순서와 어빌 15·35·55 무료 3권, 등급별 제작 성공률·재료, 공용 14종 우선순위, 길드 코인 상점 11종과 보스 드롭, 7직업 전체 스킬.',
      body: `
        <p class="tp-p">로컬 도감 데이터의 <b>스킬 119종</b>(공용 14 · 7직업 각 15), <b>스킬북 제작 186종</b>, <b>스킬북 아이템 출처 123행</b>을 프로그램으로 대조해 정리했습니다. 스킬 효과·제작 성공률·재료·판매처·드롭은 데이터 그대로이고, 데이터에 없는 업적 보상과 상점 가격은 그 사실을 표시했습니다.</p>
        <h4 class="tp-h">1. 기본 원칙 — I → II → III, 업적 3권 먼저</h4>
        <ul class="tp-list">
          <li><b>I → II → III 순서로만 습득</b> — 앞 단계를 배우지 않으면 다음 단계로 넘어갈 수 없습니다. I은 상점 · 업적 · 보스/던전 드롭, II·III은 제작으로 올립니다.</li>
          <li><b>어빌 15 · 35 · 55 업적 보상 3권은 무료</b> — 주력 무기 어빌리티를 올리면 주는 스킬북이라 <b>절대 먼저 사지 마세요</b>. 직업별 보상은 5번 표에 정리했습니다.</li>
          <li><b>제작한 스킬북은 귀속</b> — 거래·상점 판매가 불가합니다. 필요한 만큼만 만드세요.</li>
          <li><b>제작법은 II·III만 존재</b> — 스킬북 제작법 186종은 93종 스킬 × II·III 2단계입니다. 대성공 구분 없음, 실패 누적 보상 없음.</li>
          <li><b>상점 규칙(이용자 제보)</b> — 스킬북 상점은 한 번에 1권씩 구매·제작되고, 이미 배웠거나 가방에 있으면 사거나 만들 수 없습니다.</li>
        </ul>
        <p class="tp-note">업적 15·35·55 보상 스킬북(1단계 여부 포함)과 상점 가격은 이용자 제보 기준(인게임 재확인 권장)입니다. 그 밖의 수치·판매처·드롭은 게임 내 성장·제작·아이템 정보 기준.</p>

        <h4 class="tp-h">2. 제작 등급별 성공률 · 기대 시도 · 1회 재료 (제작법 186행)</h4>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>등급 · 단계</th><th>종수</th><th>성공률</th><th>기대 시도</th><th>1회 재료</th><th>1권 기대 소모</th></tr></thead>
          <tbody>
            <tr><td>일반 II</td><td>23종</td><td>100%</td><td>1회</td><td>생명의 결정 10 / 지식의 결정 2 / 5,000G</td><td>생명의 결정 10 / 지식의 결정 2 / 5,000G</td></tr>
            <tr><td>일반 III</td><td>23종</td><td>100%</td><td>1회</td><td>생명의 결정 20 / 지식의 결정 5 / 10,000G</td><td>생명의 결정 20 / 지식의 결정 5 / 10,000G</td></tr>
            <tr><td>고급 II</td><td>18종</td><td>100%</td><td>1회</td><td>생명의 결정 20 / 지식의 결정 5 / 10,000G</td><td>생명의 결정 20 / 지식의 결정 5 / 10,000G</td></tr>
            <tr><td>고급 III</td><td>18종</td><td>100%</td><td>1회</td><td>생명의 결정 40 / 지식의 결정 10 / 30,000G</td><td>생명의 결정 40 / 지식의 결정 10 / 30,000G</td></tr>
            <tr><td>희귀 II</td><td>30종</td><td>33% (실패 67%)</td><td>약 3.0회</td><td>생명의 결정 30 / 지식의 결정 10 / 30,000G</td><td>생명의 결정 약 91 / 지식의 결정 약 30 / 약 90,909G</td></tr>
            <tr><td>희귀 III</td><td>30종</td><td>15% (실패 85%)</td><td>약 6.7회</td><td>생명의 결정 60 / 지식의 결정 20 / 50,000G</td><td>생명의 결정 약 400 / 지식의 결정 약 133 / 약 333,333G</td></tr>
            <tr><td>영웅 II</td><td>22종</td><td>10% (실패 90%)</td><td>10회</td><td>생명의 결정 50 / 지식의 결정 20 / 50,000G</td><td>생명의 결정 약 500 / 지식의 결정 약 200 / 약 500,000G</td></tr>
            <tr><td>영웅 III</td><td>22종</td><td>5% (실패 95%)</td><td>20회</td><td>생명의 결정 100 / 지식의 결정 40 / 100,000G</td><td>생명의 결정 약 2,000 / 지식의 결정 약 800 / 약 2,000,000G</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>기대 시도 = 1 ÷ 성공률</b> — 희귀 II 1÷0.33 ≈ 3.0회, 희귀 III 1÷0.15 ≈ 6.7회, 영웅 II 10회, 영웅 III 20회. <b>1권 기대 소모 = 1회 재료 × 기대 시도</b>(반올림)라 실제 소모는 운에 따라 달라집니다. 영웅 III을 95% 확률로 확보하려면 59회(생명의 결정 5,900 · 지식의 결정 2,360 · 5,900,000G)가 필요합니다.</p>
        <p class="tp-p">제작법 186종이 있는 스킬은 93종(일반 23 · 고급 18 · 희귀 30 · 영웅 22, 악사 v1.2.6 「보호의 파동」 II·III 포함)입니다. <b>제작법이 없는 스킬은 27종</b> — 공용 6종(앉기 · 대화 · 생명 증폭 · 강철 수호 · 굳은 결의 · 불침의 가호)과 직업별 3종(전설 액티브 · 전설 패시브 · 길드 코인 영웅 액티브, 7직업 21종)입니다. 일반·고급은 100% 확정이라 주력 스킬부터 끝내고, 희귀·영웅은 결정이 모일 때 만드는 편이 안전합니다.</p>

        <h4 class="tp-h">3. 공용 스킬 14종 — 기본 → 중·후반 (전 직업 유지)</h4>
        <p class="tp-p">공용 스킬은 <b>직업을 바꿔도 그대로 남습니다</b>. 빗나가면 <b>정밀 감각</b>(명중), 맞아서 아프면 <b>신체 단련</b>(방어)과 <b>리메듐</b>(회복), 안정되면 <b>궤적 간파</b>(치명타) · <b>더블어택</b>(추가타) · <b>시선 흘리기</b>(회피) 순으로 올리고, 중·후반에는 <b>끈질긴 의지</b> · <b>압도</b> → <b>생명 증폭</b> · <b>강철 수호</b> → <b>굳은 결의</b> · <b>불침의 가호</b> 순으로 챙기세요. 리메듐은 상점에 없어 <b>제작으로만</b> 만들 수 있습니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>정밀 감각</td><td>일반 · 패시브</td><td>명중 +1</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>신체 단련</td><td>일반 · 패시브</td><td>방어 +1</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>궤적 간파</td><td>고급 · 패시브</td><td>치명타 +2</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>더블어택</td><td>고급 · 액티브</td><td>300초 동안 추가타 확률 +5 (재사용 180초 · MP 10)</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>리메듐</td><td>고급 · 액티브</td><td>체력 즉시 회복 (15 + 최대 MP의 15%) (재사용 8초 · MP 6)</td><td>제작 II·III</td></tr>
            <tr><td>시선 흘리기</td><td>고급 · 패시브</td><td>회피 +1</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>끈질긴 의지</td><td>희귀 · 패시브</td><td>방어무시 +2</td><td>공용 스킬북 상점 · 제작 II·III · 길드 던전 드롭</td></tr>
            <tr><td>압도</td><td>희귀 · 패시브</td><td>상태이상적중 +2</td><td>공용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>생명 증폭</td><td>영웅 · 패시브</td><td>최대체력 +100</td><td>길드 코인 상점</td></tr>
            <tr><td>강철 수호</td><td>영웅 · 패시브</td><td>방어 +3</td><td>길드 코인 상점</td></tr>
            <tr><td>굳은 결의</td><td>전설 · 패시브</td><td>명중 +3, 방어관통 +2</td><td>길드 코인 상점</td></tr>
            <tr><td>불침의 가호</td><td>전설 · 패시브</td><td>최대체력 +50, 방어 +2, 회피 +2</td><td>길드 코인 상점</td></tr>
            <tr><td>앉기</td><td>고급 · 액티브</td><td>그 자리에 앉는다 (다시 사용하거나 움직이면 일어남)</td><td>숨은 퀘스트 「다리가 저리구먼」 보상 (붕어 1마리)</td></tr>
            <tr><td>대화</td><td>고급 · 액티브</td><td>주변 사람들에게 명언을 들려준다 (재사용 60초)</td><td>획득처 데이터 없음 (비전투)</td></tr>
          </tbody>
        </table></div>

        <h4 class="tp-h">4. 구매처 · 보스 드롭 총정리 (아이템 스킬북 123행)</h4>
        <p class="tp-p"><b>길드 코인 상점</b> 스킬북은 <b>11종</b>뿐입니다. 공용 영웅·전설 4종은 길드 코인 상점 <b>단독 판매</b>이고, 직업 영웅 액티브 7종은 제작법이 없어 <b>길드 코인 상점(코인) 또는 직업 스킬북 상점(갈리드)</b>에서 사야 합니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>직업</th><th>등급</th><th>길드 코인 상점</th><th>다른 획득처</th><th>효과</th></tr></thead>
          <tbody>
            <tr><td>생명 증폭</td><td>공용</td><td>영웅</td><td>단독 판매</td><td>— (상점·제작 없음)</td><td>최대체력 +100</td></tr>
            <tr><td>강철 수호</td><td>공용</td><td>영웅</td><td>단독 판매</td><td>— (상점·제작 없음)</td><td>방어 +3</td></tr>
            <tr><td>굳은 결의</td><td>공용</td><td>전설</td><td>단독 판매</td><td>— (상점·제작 없음)</td><td>명중 +3, 방어관통 +2</td></tr>
            <tr><td>불침의 가호</td><td>공용</td><td>전설</td><td>단독 판매</td><td>— (상점·제작 없음)</td><td>최대체력 +50, 방어 +2, 회피 +2</td></tr>
            <tr><td>파쇄권</td><td>무도가</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점</td><td>공격력 110% 피해, 높은 확률로 보호막 삭제 (재사용 14초 · MP 13)</td></tr>
            <tr><td>나선격</td><td>투사</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점</td><td>공격력 80% 피해 2회, 높은 확률로 3초 속박 (재사용 16초 · MP 13)</td></tr>
            <tr><td>결박의 사슬</td><td>검사</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점</td><td>공격력 120% 피해, 일정 확률로 대상을 당김 (재사용 16초 · MP 13)</td></tr>
            <tr><td>단절의 칼날</td><td>검객</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점</td><td>공격력 160% 피해, 높은 확률로 3초 기절 (재사용 19초 · MP 13)</td></tr>
            <tr><td>은신</td><td>자객</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점</td><td>15초간 은신. 은신이 풀리면 10초간 치명타 +5 (재사용 30초 · MP 18)</td></tr>
            <tr><td>결박 화살</td><td>궁사</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점 · 드롭: [보스] 유익인 대장(유익인 대장섬)</td><td>공격력 125% 피해, 일정 확률로 2초 속박 (재사용 14초 · MP 13)</td></tr>
            <tr><td>구원의 부름</td><td>악사</td><td>영웅</td><td>추천 구매</td><td>직업 스킬북 상점 · 드롭: [보스] 유익인 대장(유익인 대장섬)</td><td>파티원을 자신의 위치로 소환 (재사용 180초 · MP 10)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-note">가격 참고 — <b>이용자 제보 기준(인게임 재확인 권장)</b>: 길드 코인 상점 영웅 액티브 I 49만 · II 58만 코인(주 1권), 공용 영웅 「생명 증폭」 55만 코인, 직업 스킬북 상점 I 2,200만G, 전설 패시브 1억G. 로컬 데이터에 가격은 기재되어 있지 않습니다.</p>

        <p class="tp-p"><b>전설 액티브 7종 — 보스 드롭 전용</b> (제작법·상점 판매 없음)</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>직업</th><th>드롭 몬스터(지역)</th></tr></thead>
          <tbody>
            <tr><td>선풍각</td><td>무도가</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>심판의 창</td><td>투사</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>철옹성</td><td>검사</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>단죄의 검</td><td>검객</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>암흑의 낙인</td><td>자객</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>선고</td><td>궁사</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 유익인 대장(유익인 대장섬)</td></tr>
            <tr><td>치유의 찬가</td><td>악사</td><td>고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 유익인 대장(유익인 대장섬)</td></tr>
          </tbody>
        </table></div>

        <p class="tp-p"><b>전설 패시브 7종 — 보스 드롭 + 직업 스킬북 상점</b> (제작법 없음, 길드 코인 상점에는 없음)</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>직업</th><th>드롭 몬스터(지역)</th><th>판매처</th></tr></thead>
          <tbody>
            <tr><td>내공 각성</td><td>무도가</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
            <tr><td>태풍의 눈</td><td>투사</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
            <tr><td>불굴의 신념</td><td>검사</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
            <tr><td>검성의 경지</td><td>검객</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
            <tr><td>침묵의 그림자</td><td>자객</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
            <tr><td>명궁의 경지</td><td>궁사</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역)</td><td>직업 스킬북 상점</td></tr>
            <tr><td>조화의 경지</td><td>악사</td><td>오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역)</td><td>직업 스킬북 상점 · 전용 스킬북 상점</td></tr>
          </tbody>
        </table></div>

        <p class="tp-p"><b>길드 던전 드롭 5종</b> — 길드 던전 6종(탑의 돌 수문장 · 탑의 은빛 수문장 · 동맹의 해골 병사 · 동맹의 원혼 · 동맹의 리프 · 동맹의 엔트)이 공통으로 떨어뜨립니다.</p>
        <ul class="tp-list">
          <li><b>희귀</b> — 끈질긴 의지(공용) · 가호의 방패(검사) · 균열의 일격(검사)</li>
          <li><b>영웅</b> — 출혈 화살(궁사) · 신성한 울림(악사)</li>
        </ul>
        <p class="tp-p"><b>공용 스킬북 상점</b> 판매 7종: 신체 단련 · 정밀 감각 · 궤적 간파 · 더블어택 · 시선 흘리기 · 끈질긴 의지 · 압도. 나머지는 직업 스킬북 상점(전 직업 공통)과 6직업 전용 스킬북 상점(무도가 · 투사 · 검사 · 검객 · 자객 · 악사)에서 팝니다 — 궁사 전용 상점은 데이터에 없습니다.</p>

        <h4 class="tp-h">5. 7직업 업적 무료 3권 vs 따로 구할 3권</h4>
        <p class="tp-p">어빌리티 <b>15 · 35 · 55</b>를 달성하면 주력 무기의 업적 보상으로 스킬북을 <b>1권씩 무료</b>로 받습니다. 업적에 없는 <b>메인 액티브 3종</b>(희귀 1 · 영웅 1 · 전설 1)은 직접 구해야 합니다.</p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>직업</th><th>어빌 15 (무료)</th><th>어빌 35 (무료)</th><th>어빌 55 (무료)</th><th>업적에 없어 따로 구할 3종</th></tr></thead>
          <tbody>
            <tr><td><b>무도가</b> (격투)</td><td>몸통 지르기</td><td>돌려차기</td><td>생기 흡수</td><td>용의 포효(희귀) · 파쇄권(영웅) · 선풍각(전설)</td></tr>
            <tr><td><b>투사</b> (창)</td><td>질풍격</td><td>섬멸격</td><td>대지 파쇄</td><td>구속의 창(희귀) · 나선격(영웅) · 심판의 창(전설)</td></tr>
            <tr><td><b>검사</b> (검)</td><td>강타</td><td>가호의 방패</td><td>권위</td><td>응전(희귀) · 결박의 사슬(영웅) · 철옹성(전설)</td></tr>
            <tr><td><b>검객</b> (도)</td><td>질풍참</td><td>올려베기</td><td>열상참</td><td>절명참(희귀) · 단절의 칼날(영웅) · 단죄의 검(전설)</td></tr>
            <tr><td><b>자객</b> (단검)</td><td>암습</td><td>상처 헤집기</td><td>침묵의 칼날</td><td>숨통 끊기(희귀) · 은신(영웅) · 암흑의 낙인(전설)</td></tr>
            <tr><td><b>궁사</b> (활)</td><td>집중 공격</td><td>이연사</td><td>출혈 화살</td><td>교란 화살(희귀) · 결박 화살(영웅) · 선고(전설)</td></tr>
            <tr><td><b>악사</b> (하프)</td><td>축복의 선율</td><td>생명의 울림</td><td>진실의 공명</td><td>치유의 손길(희귀) · 구원의 부름(영웅) · 치유의 찬가(전설)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>따로 구할 3종의 획득처</b> — 희귀는 직업(전용) 스킬북 상점 + 제작 II·III, 영웅은 길드 코인 상점 + 직업 스킬북 상점(궁사 결박 화살 · 악사 구원의 부름은 [보스] 유익인 대장 드롭도), 전설은 보스 드롭 전용입니다. 전설 패시브까지 합치면 전설 14종은 모두 제작·길드 코인 상점에 없습니다.</p>
        <p class="tp-note">어빌 15·35·55 보상 스킬북 3권은 공개 업적표 기준 — 인게임 업적 보상 창에서 한 번 더 확인하세요. 받는 책이 I단계인지는 아직 확인되지 않았습니다.</p>

        <h4 class="tp-h">6. 7직업 전체 스킬 — 초반 → 희귀 · 영웅 · 전설 (105종)</h4>
        <p class="tp-p">스킬 데이터 105행(7직업 × 15종)을 등급 순으로 빠짐없이 옮겼습니다. <b>전용 스킬북 상점</b>은 그 직업 전용 상점, <b>직업 스킬북 상점</b>은 전 직업 공용 상점입니다.</p>
        <p class="tp-p"><b>무도가 · 격투 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>몸통 지르기</td><td>일반 · 액티브</td><td>원거리 대상에게 순식간에 접근해 공격력 85% 피해 (재사용 10초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>주먹 단련</td><td>일반 · 액티브</td><td>600초 동안 평타 공격력 +1 (재사용 60초 · MP 5)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>우렁찬 기합</td><td>일반 · 패시브</td><td>최대체력 +25</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>정신 집중</td><td>고급 · 패시브</td><td>명중 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>유연한 보법</td><td>고급 · 패시브</td><td>회피 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>돌려차기</td><td>희귀 · 액티브</td><td>공격력 100% 피해, 2초 기절 (재사용 12초 · MP 8)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>용의 포효</td><td>희귀 · 액티브</td><td>원거리 대상에게 공격력 55% 피해 2회, 일정 확률로 5초간 이동속도 50% 감소 (재사용 12초 · MP 8)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>개전의 기세</td><td>희귀 · 패시브</td><td>치명 +2, 치명피해 +2</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>격투 본능</td><td>희귀 · 패시브</td><td>기본피해 +2, 무기피해 +4</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>생기 흡수</td><td>영웅 · 액티브</td><td>공격력 105% 피해, 피해의 35%만큼 체력 회복 (재사용 14초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>파쇄권</td><td>영웅 · 액티브</td><td>공격력 110% 피해, 높은 확률로 보호막 삭제 (재사용 14초 · MP 13)</td><td>직업 스킬북 상점 · 길드 코인 상점</td></tr>
            <tr><td>날랜 몸놀림</td><td>영웅 · 패시브</td><td>공격속도 +10%, 이동속도 +50%</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>수비 자세</td><td>영웅 · 패시브</td><td>방어력 +2, 최대체력 +75</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>선풍각</td><td>전설 · 액티브</td><td>5초 동안 0.25초마다 주변 적에게 공격력 22% 피해 (재사용 18초 · MP 23)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>내공 각성</td><td>전설 · 패시브</td><td>명중 +2, 방어무시 +2, 치명 +4</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>투사 · 창 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>질풍격</td><td>일반 · 액티브</td><td>공격력 140% 피해 (재사용 12초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>결의</td><td>일반 · 액티브</td><td>600초 동안 스킬 공격력 +1 (재사용 60초 · MP 5)</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>재생</td><td>일반 · 패시브</td><td>체력회복 +0.3</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>격파</td><td>고급 · 패시브</td><td>방어관통 +2</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>절제된 힘</td><td>고급 · 패시브</td><td>상태이상적중 +2, 최대체력 +105</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>섬멸격</td><td>희귀 · 액티브</td><td>범위 내 적에게 공격력 125% 피해, 일정 확률로 밀쳐냄 (재사용 14초 · MP 10)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>구속의 창</td><td>희귀 · 액티브</td><td>공격력 140% 피해, 높은 확률로 3초 속박 (재사용 14초 · MP 10)</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>연속 타격</td><td>희귀 · 패시브</td><td>추가타 +3</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>갑주 분쇄</td><td>희귀 · 패시브</td><td>방어관통 +2</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>대지 파쇄</td><td>영웅 · 액티브</td><td>공격력 160% 피해 (재사용 16초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>나선격</td><td>영웅 · 액티브</td><td>공격력 80% 피해 2회, 높은 확률로 3초 속박 (재사용 16초 · MP 13)</td><td>직업 스킬북 상점 · 길드 코인 상점</td></tr>
            <tr><td>비천의 창</td><td>영웅 · 패시브</td><td>공격범위 +1</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>전장 장악</td><td>영웅 · 패시브</td><td>상태이상적중 +3, 명중 +1</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>심판의 창</td><td>전설 · 액티브</td><td>돌진해 범위 내 적에게 공격력 135% 피해, 대상 외 적은 높은 확률로 밀쳐내고 5초 속박 (재사용 20초 · MP 18)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>태풍의 눈</td><td>전설 · 패시브</td><td>방어력 +5, 최대체력 +75</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>검사 · 검 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>강타</td><td>일반 · 액티브</td><td>공격력 130% 피해 (재사용 12초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>철괴</td><td>일반 · 액티브</td><td>600초간 받는 피해 감소 +1 (재사용 60초 · MP 5)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>견고한 자세</td><td>일반 · 패시브</td><td>방어 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>고통 인내</td><td>고급 · 패시브</td><td>방어 +1, 최대 체력 +40</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>감각 개방</td><td>고급 · 패시브</td><td>회피 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>가호의 방패</td><td>희귀 · 액티브</td><td>자신과 파티원에게 8초간 보호막 (20 + 시전자 최대 체력의 12%) (재사용 18초 · MP 10)</td><td>업적 35 보상(무료) · 제작 II·III · 길드 던전 드롭</td></tr>
            <tr><td>응전</td><td>희귀 · 액티브</td><td>공격력 125% 피해, 3초간 방어 +5 (재사용 14초 · MP 8)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>균열의 일격</td><td>희귀 · 패시브</td><td>일반 공격 적중 시 확률로 5초간 대상의 기본 피해 -3</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III · 길드 던전 드롭</td></tr>
            <tr><td>강인한 체력</td><td>희귀 · 패시브</td><td>최대 체력 +80, 방어 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>결박의 사슬</td><td>영웅 · 액티브</td><td>공격력 120% 피해, 일정 확률로 대상을 당김 (재사용 16초 · MP 13)</td><td>직업 스킬북 상점 · 길드 코인 상점</td></tr>
            <tr><td>권위</td><td>영웅 · 액티브</td><td>범위 내 적에게 공격력 75% 피해 2회, 높은 확률로 5초간 이동속도 -3 (재사용 16초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>강철 방벽</td><td>영웅 · 패시브</td><td>방어 +3</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>굳건한 의지</td><td>영웅 · 패시브</td><td>상태이상 저항 +3, 방어 +2, 최대 체력 +75</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>철옹성</td><td>전설 · 액티브</td><td>15초간 상태이상 저항 +7, 방어 +7 (재사용 60초 · MP 30)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>불굴의 신념</td><td>전설 · 패시브</td><td>상태이상에 걸리면 3초간 최대 체력 20%만큼 보호막 (재사용 40초)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>검객 · 도 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>질풍참</td><td>일반 · 액티브</td><td>공격력 160% 피해 (재사용 15초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>전투 회복</td><td>일반 · 액티브</td><td>체력 즉시 회복 (20 + 최대 HP의 0.06배) (재사용 25초 · MP 10)</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>진격</td><td>일반 · 패시브</td><td>이동속도 +20%</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>굳센 투지</td><td>고급 · 패시브</td><td>방어력 +1, 최대 체력 +40</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>불퇴의 의지</td><td>고급 · 패시브</td><td>상태이상 적중 +2, 최대 체력 +105</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>올려베기</td><td>희귀 · 액티브</td><td>공격력 135% 피해, 높은 확률로 2초 기절 (재사용 17초 · MP 10)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>절명참</td><td>희귀 · 액티브</td><td>공격력 160% 피해, 대상이 기절 상태면 추가 피해 1회 (재사용 17초 · MP 10)</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>무자비</td><td>희귀 · 패시브</td><td>극대화 +2, 방어관통 +2</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>노련함</td><td>희귀 · 패시브</td><td>상태이상 적중 +2, 방어력 +2</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>단절의 칼날</td><td>영웅 · 액티브</td><td>공격력 160% 피해, 높은 확률로 3초 기절 (재사용 19초 · MP 13)</td><td>직업 스킬북 상점 · 길드 코인 상점</td></tr>
            <tr><td>열상참</td><td>영웅 · 액티브</td><td>공격력 95% 피해 2회, 높은 확률로 5초간 출혈·느려짐 (재사용 19초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>불굴의 투혼</td><td>영웅 · 패시브</td><td>체력 회복 +1, 방어력 +2</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>검의 기도</td><td>영웅 · 패시브</td><td>상태이상 적중 +3, 명중 +1</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>단죄의 검</td><td>전설 · 액티브</td><td>돌진해 공격력 175% 피해, 범위 내 적을 높은 확률로 3초 기절 (재사용 23초 · MP 18)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>검성의 경지</td><td>전설 · 패시브</td><td>명중 +2, 방어력 +3, 상태이상 적중 +5</td><td>직업 스킬북 상점 · 전용 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>자객 · 단검 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>암습</td><td>일반 · 액티브</td><td>공격력 150% 피해 (재사용 15초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>빈틈 탐색</td><td>일반 · 액티브</td><td>600초 동안 치명타 70% 증가 (재사용 60초 · MP 5)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>표적 포착</td><td>일반 · 패시브</td><td>치명타 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>허점 공략</td><td>고급 · 패시브</td><td>방어관통 +1, 치명타 +2</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>야수의 감각</td><td>고급 · 패시브</td><td>약화효과적중 +2, 명중 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>상처 헤집기</td><td>희귀 · 액티브</td><td>공격력 80% 피해 2회, 일정 확률로 5초 중독 (재사용 17초 · MP 8)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>숨통 끊기</td><td>희귀 · 액티브</td><td>치명타 +5 상태로 공격력 160% 피해 (재사용 17초 · MP 8)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>비열함</td><td>희귀 · 패시브</td><td>치명타 +2, 회피 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>예리한 칼날</td><td>희귀 · 패시브</td><td>치명 피해 +2, 방어관통 +2</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>침묵의 칼날</td><td>영웅 · 액티브</td><td>치명타 +10 상태로 공격력 150% 피해, 일정 확률로 5초 침묵 (재사용 19초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>은신</td><td>영웅 · 액티브</td><td>15초간 은신. 은신이 풀리면 10초간 치명타 +5 (재사용 30초 · MP 18)</td><td>직업 스킬북 상점 · 길드 코인 상점</td></tr>
            <tr><td>치명상</td><td>영웅 · 패시브</td><td>중독 상태 대상에게 주는 치명 피해 +4</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>칼날 난무</td><td>영웅 · 패시브</td><td>추가타 +3, 방어관통 +2</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>암흑의 낙인</td><td>전설 · 액티브</td><td>공격력 50% 피해 4회, 일정 확률로 5초 이동 불가. 대상의 치명타 저항·치명 피해 저항 각 -10, 회피 -5 (재사용 23초 · MP 30)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 오크 대장(왕의 영토)</td></tr>
            <tr><td>침묵의 그림자</td><td>전설 · 패시브</td><td>공격 적중 시 일정 확률로 대상 MP 5% 제거, 1초 침묵</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역) · [보스] 오크 대장(왕의 영토)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>궁사 · 활 — 15종</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>집중 공격</td><td>일반 · 액티브</td><td>공격력 120% 피해 (재사용 10초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>제련</td><td>일반 · 액티브</td><td>600초간 무기 피해 +1 (재사용 60초 · MP 5)</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>사수의 마음</td><td>일반 · 패시브</td><td>치명타 +1</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>궁수의 가호</td><td>고급 · 패시브</td><td>무기 피해 +3</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>갑주 관통</td><td>고급 · 패시브</td><td>방어관통 +1</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>이연사</td><td>희귀 · 액티브</td><td>화살 2회 발사, 각각 공격력 70% 피해 (재사용 12초 · MP 8)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>교란 화살</td><td>희귀 · 액티브</td><td>공격력 125% 피해, 일정 확률로 5초간 방어 -2, PVP 방어 -3 (재사용 12초 · MP 8)</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>질풍의 시위</td><td>희귀 · 패시브</td><td>추가타 +3</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>가벼운 발걸음</td><td>희귀 · 패시브</td><td>이동속도 +30%</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>결박 화살</td><td>영웅 · 액티브</td><td>공격력 125% 피해, 일정 확률로 2초 속박 (재사용 14초 · MP 13)</td><td>직업 스킬북 상점 · 길드 코인 상점 · 드롭: [보스] 유익인 대장(유익인 대장섬)</td></tr>
            <tr><td>출혈 화살</td><td>영웅 · 액티브</td><td>공격력 135% 피해, 일정 확률로 5초 출혈 (재사용 14초 · MP 13)</td><td>업적 55 보상(무료) · 제작 II·III · 길드 던전 드롭</td></tr>
            <tr><td>급소 간파</td><td>영웅 · 패시브</td><td>치명피해 +4, 방어관통 +2</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>냉철한 조준</td><td>영웅 · 패시브</td><td>공격 4회마다 공격력 15% 추가 피해</td><td>직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>선고</td><td>전설 · 액티브</td><td>공격력 145% 피해, 대상의 일부 버프 제거, 일정 확률로 2초 속박 (재사용 18초 · MP 20)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 유익인 대장(유익인 대장섬)</td></tr>
            <tr><td>명궁의 경지</td><td>전설 · 패시브</td><td>명중 +2, 약화효과 적중 +5, 공격속도 +15%</td><td>직업 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역)</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>악사 · 하프 — 15종 (+ v1.2.6 보호의 파동)</b></p>
        <div class="table-scroll"><table class="tp-table">
          <thead><tr><th>스킬</th><th>등급 · 종류</th><th>효과</th><th>획득처</th></tr></thead>
          <tbody>
            <tr><td>축복의 선율</td><td>일반 · 액티브</td><td>300초간 자신과 파티원 기본피해 +3 (재사용 180초 · MP 3)</td><td>업적 15 보상(무료) · 제작 II·III</td></tr>
            <tr><td>불협화음</td><td>일반 · 액티브</td><td>공격력 120% + 시전자 최대 MP의 1.5% 피해 (재사용 10초 · MP 2)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>영감</td><td>일반 · 패시브</td><td>MP 회복 +0.3</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>상쇄의 화음</td><td>고급 · 패시브</td><td>치명저항 +1, 추가타저항 +1, 회피 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>흐름 읽기</td><td>고급 · 패시브</td><td>공격력 +2, 명중 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>생명의 울림</td><td>희귀 · 액티브</td><td>자신과 파티원 체력 즉시 회복 (62 + 시전자 최대 MP의 6%) (재사용 13초 · MP 10)</td><td>업적 35 보상(무료) · 제작 II·III</td></tr>
            <tr><td>치유의 손길</td><td>희귀 · 액티브</td><td>자신 또는 선택한 파티원 체력 즉시 회복 (35 + 시전자 최대 MP의 19%) (재사용 6초 · MP 8)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>치유의 권능</td><td>희귀 · 패시브</td><td>치유량 +2, 방어력 +2</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>수정의 장막</td><td>희귀 · 패시브</td><td>생명력이 0.1 이하가 되면 0.5초간 무적 (재사용 300초)</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>구원의 부름</td><td>영웅 · 액티브</td><td>파티원을 자신의 위치로 소환 (재사용 180초 · MP 10)</td><td>직업 스킬북 상점 · 길드 코인 상점 · 드롭: [보스] 유익인 대장(유익인 대장섬)</td></tr>
            <tr><td>진실의 공명</td><td>영웅 · 액티브</td><td>20초간 자신과 파티원 치명저항 +5, 은신감지 부여 (재사용 30초 · MP 9)</td><td>업적 55 보상(무료) · 제작 II·III</td></tr>
            <tr><td>신성한 울림</td><td>영웅 · 패시브</td><td>치유량 +5, 방어력 +3</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III · 길드 던전 드롭</td></tr>
            <tr><td>고요한 선율</td><td>영웅 · 패시브</td><td>약화효과저항 +3, 회피 +1</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 제작 II·III</td></tr>
            <tr><td>치유의 찬가</td><td>전설 · 액티브</td><td>자신과 파티원 체력 즉시 회복 (145 + 시전자 최대 MP의 40%) (재사용 30초 · MP 30)</td><td>드롭: 고블린왕(북동 고원) · 지배자 리모하즈(비룡의 둥지) · [보스] 유익인 대장(유익인 대장섬)</td></tr>
            <tr><td>조화의 경지</td><td>전설 · 패시브</td><td>최대체력 +150, 방어력 +4</td><td>전용 스킬북 상점 · 직업 스킬북 상점 · 드롭: 오크 대장(왕의 영토) · 페페 대장(페페 대장의 영토) · 고대 아이스고렘(아이스고렘 봉인 구역)</td></tr>
            <tr><td>보호의 파동</td><td>영웅 · 액티브</td><td>효과 수치 로컬 데이터 미수록 (v1.2.6 신규)</td><td>제작 II·III</td></tr>
          </tbody>
        </table></div>

        <p class="tp-note">확인 2027-01-02 — 성장 스킬 119행 · 제작 스킬북 186행 · 아이템 스킬북 123행 기준. 업적 보상·상점 가격은 이용자 제보 기준(인게임 재확인 권장).</p>`
    },
    // ══════════ el-v29: 신규 4편 (지식·생명의 결정 드랍처 · 도감 방어력·방어관통 초간단 수급처 · 무기 어빌 수련 업적 보상표 · 전설 펫 비교표) ══════════
    {
      id: 'essence-drops',
      cat: 'growth',
      title: '지식의 결정 · 생명의 결정 드랍처 총정리 (지식 27종 · 생명 38종)',
      summary: '도감 몬스터 580종 데이터 전수 — 로랜시아 숲 1~3층 · 에필로리아 북동쪽 동굴 1~4층 · 길드던전 1~5단계 탑 5층 보스방(지식만) · 탑 1~4층 잡몹 13종(생명만) · 필드 보스 3종.',
      body: `
        <p class="tp-p">도감 몬스터 데이터 580종에서 <b>지식의 결정</b>과 <b>생명의 결정</b>을 떨어뜨리는 몬스터를 전수로 추렸습니다. <b>지식의 결정 27종 · 생명의 결정 38종</b>이며, 대부분은 두 결정을 함께 떨어뜨립니다.</p>
        <h4 class="tp-h">한눈에 보기 — 구역별 드랍 몬스터</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="essence-zones">
          <thead><tr><th>구역</th><th>몬스터 (Lv)</th><th>지식의 결정</th><th>생명의 결정</th></tr></thead>
          <tbody>
            <tr><td>로랜시아 숲 1층</td><td>비 Lv.13 · 비비 Lv.15 · 비크 Lv.17</td><td>3종</td><td>3종</td></tr>
            <tr><td>로랜시아 숲 2층</td><td>리프 Lv.23 · 리프토 Lv.25 · 리핀 Lv.27</td><td>3종</td><td>3종</td></tr>
            <tr><td>로랜시아 숲 3층</td><td>머쉬토 Lv.34 · 머쉬토리 Lv.37 · 머쉬삐 Lv.40 · 머쉬삔 Lv.43</td><td>4종</td><td>4종</td></tr>
            <tr><td>에필로리아 북동쪽 동굴 1층</td><td>해골 Lv.48 · 해골 경비병 Lv.51 · 해골 기사 Lv.53 · 해골 전사 Lv.56</td><td>4종</td><td>4종</td></tr>
            <tr><td>에필로리아 북동쪽 동굴 2층</td><td>해골(나이트메어) Lv.61 · 황금해골 Lv.64 · 황금해골 경비병 Lv.67</td><td>3종</td><td>3종</td></tr>
            <tr><td>에필로리아 북동쪽 동굴 3층</td><td>황금해골 기사 Lv.75 · 황금해골 전사 Lv.77 · 황금해골(나이트메어) Lv.80</td><td>3종</td><td>3종</td></tr>
            <tr><td>에필로리아 북동쪽 동굴 4층</td><td>리모하즈 Lv.88 · 리모하즈 여왕 Lv.91 · 리모하즈 왕 Lv.93</td><td>3종</td><td>3종</td></tr>
            <tr><td>길드던전 1~5단계 · 탑 5층 보스방</td><td>길드던전 맹약의 수호자</td><td>✓</td><td>—</td></tr>
            <tr><td>길드던전 1~5단계 · 탑 1~4층 잡몹</td><td>13종 (아래 목록)</td><td>—</td><td>✓</td></tr>
            <tr><td>필드 보스</td><td>고렘 대장 · 유익인 대장</td><td>✓</td><td>✓</td></tr>
            <tr><td>필드 보스</td><td>오크 대장</td><td>✓</td><td>—</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>두 결정을 함께 주는 곳</b> — 로랜시아 숲 1~3층 10종 + 에필로리아 북동쪽 동굴 1~4층 13종 + 필드 보스 고렘 대장 · 유익인 대장 = 25종. 여기에 <b>지식만 추가</b>되는 길드던전 맹약의 수호자 · 오크 대장(합 27종), <b>생명만 추가</b>되는 길드던전 탑 1~4층 잡몹 13종(합 38종)이 붙습니다.</p>
        <h4 class="tp-h">길드던전 1~5단계 — 생명의 결정만 주는 탑 1~4층 잡몹 13종</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="essence-guild">
          <thead><tr><th>층</th><th>몬스터</th></tr></thead>
          <tbody>
            <tr><td>탑 1층 입구</td><td>탑의 은빛 수문장</td></tr>
            <tr><td>탑 2층</td><td>동맹의 허니비 기사 (동쪽) · 동맹의 원혼 (서쪽) · 동맹의 엔트 (중앙)</td></tr>
            <tr><td>탑 3층</td><td>고대의 화염 정령 (동쪽) · 고대의 미라 (서쪽) · 고대의 은빛 파수꾼 (중앙)</td></tr>
            <tr><td>탑 4층</td><td>맹세의 악몽 해골 (동쪽) · 맹세의 잿빛 망자 (동쪽) · 맹세의 빙결 골렘 (서쪽) · 맹세의 아이스픽 (서쪽) · 맹세의 암흑 주교 (중앙) · 맹세의 암흑 사제 (중앙)</td></tr>
            <tr><td>탑 5층 보스방</td><td>길드던전 맹약의 수호자 — 지식의 결정만</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">데이터의 길드던전 위치는 <b>1~5단계가 한 묶음</b>으로 기록돼 있어 어느 단계든 같은 몬스터 구성입니다.</p>
        <h4 class="tp-h">시간제 던전 · 초기화</h4>
        <ul class="tp-list">
          <li><b>로랜시아 숲 1~3층 · 에필로리아 북동쪽 동굴 1~4층</b>은 시간제 던전입니다 — 매일 <b>05:00</b> 초기화, 기본 <b>1시간</b>(+1시간 충전) 이용 (공개 던전 안내 기준).</li>
          <li>필드 보스 <b>고렘 대장 · 유익인 대장 · 오크 대장</b>에게서도 지식의 결정(고렘 · 유익인은 생명도)을 얻습니다.</li>
        </ul>
        <p class="tp-note">아이템 도감의 「떨어뜨리는 몬스터」 칸에는 비 · 비비 · 비크 · 리프 · 리프토 · 리핀 6종만 표시돼 있어 몬스터 도감 전수(27종 · 38종)와 다릅니다 — 두 화면의 기준이 다른 것으로 보입니다.</p>
        <p class="tp-note">확인 2027-01-02 — 도감 몬스터 580종 데이터 기준 · 시간제 초기화·이용 시간은 공개 던전 안내 기준(인게임 확인 권장)</p>`
    },
    {
      id: 'defense-pen-collection',
      cat: 'growth',
      title: '도감 방어력 · 방어관통 초간단 수급처 (낚시 편)',
      summary: '몬스터 코인을 뺀 방어력 계열 213건 · 방어관통 125건 중 가장 적은 재료로 도감 능력치를 얻는 항목 — 낡은골드링 I · 산갈치 I · 빙하아귀 I~III · 달빛금붕어 II·III 등.',
      body: `
        <p class="tp-p">수집품도감 2,081건 중 <b>몬스터 코인을 뺀</b> 방어력 계열은 213건(방어력 183 + 일반 방어력 30), 방어관통은 125건입니다. 그중 재료가 가장 적게 드는 <b>낚시</b> 항목만 추렸습니다. 고른 항목 모두 몬스터 코인 도감과 이름이 겹치지 않습니다.</p>
        <h4 class="tp-h">방어력 — 재료 적은 순</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="easy-defense">
          <thead><tr><th>도감 항목</th><th>능력치</th><th>재료</th></tr></thead>
          <tbody>
            <tr><td><b>낡은골드링 수집 I</b></td><td>방어력 +0.5 · 공격력 +1 · PvP 회피 +1</td><td>낡은골드링 ×1</td></tr>
            <tr><td><b>갈치 수집 I</b></td><td>방어력 +0.5</td><td>갈치 ×3</td></tr>
            <tr><td><b>둑중개 수집 I</b></td><td>방어력 +0.5</td><td>둑중개 ×3</td></tr>
            <tr><td><b>달빛금붕어 수집 II</b></td><td>방어력 +0.5 · 상태이상적중 +1.5</td><td>달빛금붕어 ×2</td></tr>
            <tr><td><b>달빛금붕어 수집 III</b></td><td>방어력 +0.5 · 치명타 +1</td><td>달빛금붕어 ×3</td></tr>
          </tbody>
        </table></div>
        <h4 class="tp-h">방어관통 — 재료 적은 순</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="easy-penetration">
          <thead><tr><th>도감 항목</th><th>능력치</th><th>재료</th></tr></thead>
          <tbody>
            <tr><td><b>산갈치 수집 I</b></td><td>치명타 +1 · <b>방어관통 +1</b> · 공격력 +1</td><td>산갈치 ×1</td></tr>
            <tr><td><b>빙하아귀 수집 I</b></td><td>방어관통 +0.5</td><td>빙하아귀 ×1</td></tr>
            <tr><td><b>빙하아귀 수집 II</b></td><td>방어관통 +0.5</td><td>빙하아귀 ×2</td></tr>
            <tr><td><b>빙하아귀 수집 III</b></td><td>방어관통 +0.5</td><td>빙하아귀 ×3</td></tr>
            <tr><td><b>가자미 수집 I</b></td><td>방어관통 +0.5</td><td>가자미 ×2</td></tr>
            <tr><td><b>버들치 수집 I</b></td><td>방어관통 +0.5</td><td>버들치 ×3</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>한 줄 정리</b> — 방어력은 <b>낡은골드링 수집 I</b>(×1, 방어 +0.5에 공격 +1 · PvP 회피 +1까지), 방어관통은 <b>산갈치 수집 I</b>(×1, 방어관통 +1)이 가장 빠릅니다. 빙하아귀는 I~III을 다 넣으면 재료 6마리로 방어관통 +1.5, 갈치 · 둑중개 · 버들치 · 달빛금붕어 III는 ×3(달빛금붕어 II는 ×2)으로 +0.5씩입니다.</p>
        <ul class="tp-list">
          <li><b>달빛금붕어 수집 I</b>은 PvE 방어관통 +0.5라 위의 일반 방어관통 목록에서 뺐습니다 — 방어력은 II·III만 줍니다.</li>
          <li>같은 1개 조건은 여럿 더 있습니다 — 볼락 수집 I · 초롱아귀 수집 I · 참돔 수집 I(방어관통 +0.5) 등과 수집품 분류의 루카의 증표 II·VI(방어력 +0.5) · IV·VIII(방어관통 +0.5).</li>
          <li>전부 <b>낚시</b> 분류이며, 도감에서 항목을 눌러 필요한 물고기 수량을 확인하고 넣으면 됩니다.</li>
        </ul>
        <p class="tp-note">확인 2027-01-02 — 수집품도감 데이터 2,081건 기준(몬스터 코인 도감 제외)</p>`
    },
    {
      id: 'ability-training-achievement',
      cat: 'growth',
      title: '무기 어빌 수련 업적 보상표 & 신체 단련 I~III · 방어 스탯 구분',
      summary: '격투·단검·검·도·활·현금·창 7종 수련 업적 5~100단계 보상(지식의 결정은 30부터, 50부터 2개씩), 신체 단련 I~III 효과·재료, 방어력 접두별 적용 대상.',
      body: `
        <p class="tp-p">도감 업적 데이터에 있는 <b>무기 어빌리티 수련 업적</b>은 7종(격투 · 단검 · 검 · 도 · 활 · 현금 · 창)이며, 각 <b>20단계</b>(목표 5 · 10 · 15 … 100)로 보상이 나뉩니다. 생활 어빌리티(낚시 · 발굴 · 요리 · 스미스 · 재단 · 세공 · 목공 · 연금술 · 미용)에는 수련 업적이 데이터에 <b>없습니다</b>.</p>
        <p class="tp-p">업적 데이터의 보상 칸은 마지막 단계 기준값 <b>생명의 결정 ×9 · 지식의 결정 ×5 · 갈리드 ×59,000 · 업적코인</b>입니다. 갈리드 59,000과 지식의 결정 5는 아래 단계표의 100레벨 행과 일치합니다.</p>
        <h4 class="tp-h">어빌 레벨별 업적 보상 (무기 7종 공통)</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="ability-ach-rewards">
          <thead><tr><th>어빌 레벨</th><th>생명의 결정</th><th>지식의 결정</th><th>갈리드</th><th>스킬북</th></tr></thead>
          <tbody>
            <tr><td>5</td><td>1</td><td>—</td><td>500</td><td>—</td></tr>
            <tr><td>10</td><td>2</td><td>—</td><td>2,000</td><td>—</td></tr>
            <tr><td>15</td><td>2</td><td>—</td><td>3,500</td><td>일반</td></tr>
            <tr><td>20</td><td>2</td><td>—</td><td>5,000</td><td>—</td></tr>
            <tr><td>25</td><td>3</td><td>—</td><td>7,500</td><td>—</td></tr>
            <tr><td>30</td><td>3</td><td>1</td><td>9,500</td><td>—</td></tr>
            <tr><td>35</td><td>4</td><td>1</td><td>12,000</td><td>희귀</td></tr>
            <tr><td>40</td><td>4</td><td>1</td><td>15,000</td><td>—</td></tr>
            <tr><td>45</td><td>4</td><td>1</td><td>17,500</td><td>—</td></tr>
            <tr><td>50</td><td>5</td><td>2</td><td>21,000</td><td>—</td></tr>
            <tr><td>55</td><td>5</td><td>2</td><td>24,000</td><td>영웅</td></tr>
            <tr><td>60</td><td>6</td><td>2</td><td>27,500</td><td>—</td></tr>
            <tr><td>65</td><td>6</td><td>3</td><td>31,000</td><td>—</td></tr>
            <tr><td>70</td><td>6</td><td>3</td><td>34,500</td><td>—</td></tr>
            <tr><td>75</td><td>7</td><td>3</td><td>38,000</td><td>—</td></tr>
            <tr><td>80</td><td>7</td><td>3</td><td>42,000</td><td>—</td></tr>
            <tr><td>85</td><td>8</td><td>4</td><td>46,000</td><td>—</td></tr>
            <tr><td>90</td><td>8</td><td>4</td><td>50,000</td><td>—</td></tr>
            <tr><td>95</td><td>8</td><td>5</td><td>54,500</td><td>—</td></tr>
            <tr><td>100</td><td>8</td><td>5</td><td>59,000</td><td>—</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>읽는 법</b> — <b>지식의 결정은 어빌 30부터</b> 나옵니다. 30 · 35 · 40 · 45는 1개, <b>50부터는 2개씩</b>(50 · 55 · 60), 65~80은 3개, 85 · 90은 4개, 95 · 100은 5개입니다. 스킬북 보상은 어빌 15(일반) · 35(희귀) · 55(영웅) 3권이며 전 직업 스킬북 총정리 글의 표와 같습니다.</p>
        <div class="table-scroll"><table class="tp-table" data-tp-table="ability-ach-cumulative">
          <thead><tr><th>구간</th><th>누적 생명의 결정</th><th>누적 지식의 결정</th><th>누적 갈리드</th></tr></thead>
          <tbody>
            <tr><td>35까지</td><td>17</td><td>2</td><td>40,000</td></tr>
            <tr><td>50까지</td><td>30</td><td>6</td><td>93,500</td></tr>
            <tr><td>60까지</td><td>41</td><td>10</td><td>145,000</td></tr>
            <tr><td>100까지</td><td>99</td><td>40</td><td>500,000</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">부무기 6종을 35까지 올리면 생명의 결정 102 · 지식의 결정 12 · 갈리드 240,000이 모입니다(35까지 누적 × 6).</p>
        <p class="tp-note">단계별 표는 공개 커뮤니티 정리 기준(인게임 재확인 권장)입니다. 업적 데이터의 100레벨 생명의 결정은 ×9로 적혀 있지만 공개표는 8 — 1개 차이가 있어 인게임 확인이 필요합니다. 공개 업적 목록(47그룹)에서도 어빌 수련은 무기 7종뿐이고, 그레이드 단계 보상은 데이터에 없습니다.</p>
        <h4 class="tp-h">신체 단련 I~III — 공용 일반 패시브</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="body-training">
          <thead><tr><th>단계</th><th>효과</th><th>재료</th><th>성공률</th><th>출처</th></tr></thead>
          <tbody>
            <tr><td><b>신체 단련 I</b></td><td>방어 +1</td><td>—</td><td>—</td><td>공용 스킬북 상점 · 스킬북 제작</td></tr>
            <tr><td><b>신체 단련 II</b></td><td>방어 +2</td><td>생명의 결정 ×10 + 지식의 결정 ×2 + 5,000 갈리드</td><td>100%</td><td>스킬북 제작</td></tr>
            <tr><td><b>신체 단련 III</b></td><td>방어 +3</td><td>생명의 결정 ×20 + 지식의 결정 ×5 + 10,000 갈리드</td><td>100%</td><td>스킬북 제작</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p">재료와 성공률 100%는 도감 제작 데이터 그대로입니다. I의 효과(방어 +1)는 도감 성장 데이터의 신체 단련 행과 일치하고, II(+2) · III(+3) 효과는 공개 자료 기준(단계마다 +1)입니다. III까지 올리면 지식의 결정이 7개(2+5) 들어갑니다.</p>
        <h4 class="tp-h">방어 스탯 접두 구분 — 「방어력」과 「일반 방어력」은 다른 스탯</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="defense-stat-prefix">
          <thead><tr><th>표기</th><th>적용 대상</th><th>도감 데이터 예시</th></tr></thead>
          <tbody>
            <tr><td><b>방어력 · 대미지감소</b> (접두 없음)</td><td>기본 방어 스탯</td><td>별자리 신화와 창조 19단계 방어력 +0.5 · 14단계 대미지감소 +1</td></tr>
            <tr><td><b>일반 방어력 · 일반 대미지감소</b></td><td>일반 공격(평타) 방어</td><td>별자리 17단계 일반 방어력 +0.5 · 드라큘라 펫 일반 방어력 +5.5</td></tr>
            <tr><td><b>스킬 방어력 · 스킬 대미지감소</b></td><td>스킬 공격 방어</td><td>별자리 15단계 스킬 방어력 +1 · 드라큘라 펫 스킬 방어력 +16</td></tr>
            <tr><td><b>PvE 방어력 · 일반몬스터 방어력 · 보스몬스터 방어력</b></td><td>몬스터전(PvE)</td><td>별자리 12단계 PvE 방어력 +0.5 · 아이스버스트 펫 보스몬스터 방어력 +9</td></tr>
            <tr><td><b>PvP 방어력</b></td><td>유저전(PvP)</td><td>별자리 13단계 PvP 방어력 +1 · 카오스 펫 PvP 방어력 +8</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>「일반 방어력」은 「방어력」의 다른 이름이 아닙니다</b> — 일반 방어력은 평타(일반 공격) 방어, 스킬 방어력은 스킬 방어로 짝을 이루는 별개 스탯입니다. 별자리 신화와 창조 17단계(일반 방어력 +0.5)와 19단계(방어력 +0.5)가 별개 행으로 있는 것이 근거입니다.</p>
        <p class="tp-note">접두 없는 방어력 · 대미지감소가 사냥과 PvP 양쪽에 모두 적용되는지는 명시한 자료를 확인하지 못했습니다 — 단정하지 않습니다(인게임 확인 권장).</p>
        <p class="tp-note">확인 2027-01-02 — 도감 업적 35종 · 제작 · 성장 데이터 기준. 어빌 단계별 지급량과 신체 단련 II·III 효과는 공개 커뮤니티 정리 기준(인게임 재확인 권장)</p>`
    },
    {
      id: 'legend-pets',
      cat: 'growth',
      title: '전설 펫 6종 비교표 (+신화 레드드라곤) — 용도별 고유 능력치',
      summary: '도감 성장 데이터 펫 51종(신화 1 · 전설 6) 기준 — 공통 경험치 +30%·명중 +8·회피 +7을 빼고 사신·드라큘라·이프리트·아누비스·카오스·아이스버스트·레드드라곤의 고유 능력치와 용도.',
      body: `
        <p class="tp-p">도감 성장 데이터의 펫 51종(신화 1 · 전설 6 · 영웅 12 · 희귀 16 · 고급 8 · 일반 8)에서 <b>전설 6종</b>과 <b>신화 1종</b>의 능력치를 그대로 옮겼습니다. 전설 펫 공통 능력치 <b>경험치획득 +30% · 명중 +8 · 회피 +7</b>은 표에서 빼고 고유 능력치만 적었습니다.</p>
        <h4 class="tp-h">전설 펫 6종 · 신화 레드드라곤 — 고유 능력치와 용도</h4>
        <div class="table-scroll"><table class="tp-table" data-tp-table="legend-pets">
          <thead><tr><th>펫</th><th>등급</th><th>고유 능력치 (공통 제외)</th><th>용도</th></tr></thead>
          <tbody>
            <tr><td><b>레드드라곤</b></td><td>신화</td><td>경험치획득 +45% · 치명타 +12% · 추가타 +10% · 극대화 +8% · 방어관통 +6 · 명중 +10 · 회피 +9</td><td>최상위 종합</td></tr>
            <tr><td><b>사신</b></td><td>전설</td><td>보스몬스터 공격력 +14.5 · PvE 방어관통 +7 · PvE 치명타 +11%</td><td>사냥 · 보스 딜</td></tr>
            <tr><td><b>드라큘라</b></td><td>전설</td><td>일반 방어력 +5.5 · 스킬 방어력 +16 · 치명저항 +9%</td><td>탱킹 · 물약 절약</td></tr>
            <tr><td><b>이프리트</b></td><td>전설</td><td>방어관통 +4 · 치명타 +8% · 추가타 +6%</td><td>범용 딜</td></tr>
            <tr><td><b>아누비스</b></td><td>전설</td><td>PvP 방어관통 +10 · PvP 치명타 +19% · 상태이상적중 +2%</td><td>PvP 딜</td></tr>
            <tr><td><b>카오스</b></td><td>전설</td><td>PvP 방어력 +8 · PvP 대미지감소 +6 · PvP 치명저항 +9%</td><td>PvP 탱</td></tr>
            <tr><td><b>아이스버스트</b></td><td>전설</td><td>보스몬스터 방어력 +9 · PvE 치명저항 +6% · PvE 대미지감소 +4</td><td>보스전 · PvE 생존</td></tr>
          </tbody>
        </table></div>
        <p class="tp-p"><b>전설 공통</b> — 경험치획득 +30% · 명중 +8 · 회피 +7. <b>레드드라곤</b>은 경험치 +45% · 명중 +10 · 회피 +9로 공통 수치보다 높습니다.</p>
        <h4 class="tp-h">용도별 한 줄 선택</h4>
        <ul class="tp-list">
          <li><b>사냥 · 보스 딜</b> → 사신 (보스몬스터 공격력 +14.5 · PvE 방어관통 +7 · PvE 치명타 +11%)</li>
          <li><b>PvP 딜</b> → 아누비스 (PvP 방어관통 +10 · PvP 치명타 +19%)</li>
          <li><b>PvP 탱</b> → 카오스 (PvP 방어력 +8 · PvP 대미지감소 +6 · PvP 치명저항 +9%)</li>
          <li><b>탱킹 · 물약 절약</b> → 드라큘라 (일반 방어력 +5.5 · 스킬 방어력 +16 · 치명저항 +9%)</li>
          <li><b>보스전 · PvE 생존</b> → 아이스버스트 (보스몬스터 방어력 +9 · PvE 치명저항 +6% · PvE 대미지감소 +4)</li>
          <li><b>범용 딜</b> → 이프리트 (방어관통 +4 · 치명타 +8% · 추가타 +6%)</li>
        </ul>
        <p class="tp-note">이프리트의 방어관통 · 치명타 · 추가타는 접두가 없는 스탯이라 사냥과 PvP 양쪽에 적용되는 것으로 추정합니다 — 명시한 자료는 확인하지 못했습니다.</p>
        <p class="tp-note">우리 펫 데이터는 51종이며 v1.2.6 공개 자료에는 전설에 해츨링 · 데빌이 더해 전설 8종(펫 53종)으로 소개되기도 합니다 — 이 데이터에는 아직 없어 표에서 뺐습니다.</p>
        <p class="tp-note">확인 2027-01-02 — 도감 성장 데이터 펫 51종 기준</p>`
    }
  ];

  // ══════════ el-v21: 재료별 파밍 미니 지도 (도트 압정 핀) ══════════
  // 사냥터 구역 핀 37곳 — 좌표는 js/mapdata.js 의 k==='h' 핀 그대로, 수치는 data/hunting.json · monsters.json 검증값.
  // [대륙, 핀 id, 사냥터, 마리수, 밀집도, 권장 Lv, 권장 전투력, 드롭 재료(목재/천/가죽/주괴), 주요 몬스터]
  const FARM = [
    ["R", "Rh남문 들판", "남문 들판", 192, 21.4, "확인 전", 100, null, ""],
    ["R", "Rh붉은흙 고갯길", "붉은흙 고갯길", 210, 18.5, "Lv.2", 150, "가죽", "푸푸 ×60 · 돼지 ×54 · 성난 닭 ×51 · 싸움닭 ×45"],
    ["R", "Rh긴바위 벌판", "긴바위 벌판", 372, 20.1, "Lv.4", 250, "주괴", "사슴 ×93 · 미믹 ×93 · 스톤고렘 ×93 · 벌판 돼지 ×93"],
    ["R", "Rh동문 들판", "동문 들판", 148, 12.2, "Lv.6", 350, "목재", "오크 ×38 · 동문 미믹 ×38 · 동문 푸푸 ×36 · 동문 사슴 ×36"],
    ["R", "Rh베르나 깊은숲", "베르나 깊은숲", 364, 22.2, "Lv.8", 450, "천", "오크 원주민 ×92 · 오크 주술사 ×92 · 오크 척후병 ×90 · 오크 경비병 ×90"],
    ["R", "Rh바위절벽 길목", "바위절벽 길목", 128, 9.4, "Lv.10", 650, "가죽", "절벽 길목 푸푸 ×34 · 실버고렘 ×32 · 절벽 길목 사슴 ×32 · 절벽 길목 스톤고렘 ×30"],
    ["R", "Rh키큰숲 목초지", "키큰숲 목초지", 84, 6.4, "Lv.13", 850, "주괴", "오크 왕 ×22 · 오크 기사 ×22 · 오크 전사 ×20 · 목초지 오크 ×20"],
    ["R", "Rh쇠락한 공터", "쇠락한 공터", 196, 15.7, "Lv.16", 1150, "목재", "숲의 정령 ×50 · 공터 실버고렘 ×50 · 숲의 인도자 ×48 · 타락한 숲의 정령 ×48"],
    ["R", "Rh모래 구덩이 언덕", "모래 구덩이 언덕", 204, 17, "Lv.19", 1450, "천", "구덩이 언덕 사슴 ×52 · 구덩이 언덕 스톤고렘 ×52 · 구덩이 언덕 미믹 ×50 · 구덩이 언덕 실버고렘 ×50"],
    ["R", "Rh잊혀진 초지", "잊혀진 초지", 144, 15.1, "Lv.22", 1700, "가죽", "초지의 정령 ×36 · 초지의 인도자 ×36 · 타락한 초지의 정령 ×36 · 초지 돼지 ×36"],
    ["R", "Rh신성한 나무숲", "신성한 나무숲", 212, 14.7, "Lv.25", 2050, "주괴", "나무숲 유익인 ×72 · 불닭 ×70 · 나무숲 유익인 이글 ×70"],
    ["R", "Rh광부의 능선", "광부의 능선", 244, 14.9, "Lv.28", 2250, "목재", "능선 미믹 ×62 · 능선 사슴 ×62 · 능선 스톤고렘 ×60 · 능선 실버고렘 ×60"],
    ["R", "Rh물안개 외딴섬", "물안개 외딴섬", 72, 20.9, "Lv.31", 2500, "주괴", "외딴섬 숲의 인도자 ×18 · 외딴섬의 타락한 정령 ×18 · 외딴섬 유익인 ×18 · 외딴섬 유익인 이글 ×18"],
    ["E", "Eh마을 동쪽 들판", "마을 동쪽 들판", 184, 12.6, "Lv.36", 2950, "천", "마을 동쪽 페페 ×92 · 마을 동쪽 아이스푸푸 ×48 · 마을 동쪽 고블린 ×44"],
    ["E", "Eh서북 구릉지", "서북 구릉지", 131, 12.3, "Lv.40", 3250, "천", "서북 구릉지 순록 ×33 · 서북 구릉지 싸비 ×33 · 서북 구릉지 싸비안 ×33 · 서북 구릉지 설인 ×32"],
    ["E", "Eh협곡 남쪽 들판", "협곡 남쪽 들판", 119, 12.5, "Lv.44", 3600, "주괴", "협곡 고블린 ×30 · 협곡 고블린(잭) ×30 · 협곡 고블린 경비병 ×30 · 협곡 고블린 정찰병 ×29"],
    ["E", "Eh남부 평원", "남부 평원", 148, 13, "Lv.48", 3950, "가죽", "남부 평원 순록 ×74 · 남부 평원 아이스푸푸 ×38 · 남부 평원 페페 ×36"],
    ["E", "Eh북서 대고원", "북서 대고원", 176, 13, "Lv.52", 4300, "목재", "북서 대고원 설인 ×88 · 북서 대고원 순록 ×44 · 북서 대고원 아이스고렘 ×44"],
    ["E", "Eh중동부 초원", "중동부 초원", 148, 12.6, "Lv.56", 4600, "목재", "중동부 고블린 ×38 · 중동부 고블린 정찰병 ×38 · 중동부 순록 ×36 · 중동부 고블린(잭) ×36"],
    ["E", "Eh중앙 웅덩이 지대", "중앙 웅덩이 지대", 100, 12.8, "Lv.60", 4950, "가죽", "웅덩이 싸비 ×26 · 웅덩이 싸비안 ×26 · 웅덩이 아이스푸푸 ×24 · 웅덩이 아이스고렘 ×24"],
    ["E", "Eh북쪽 호수 기슭", "북쪽 호수 기슭", 227, 12.9, "Lv.64", 5300, "가죽", "호수 기슭 싸비 ×57 · 호수 기슭 싸비안 ×57 · 호수 기슭 아이스고렘 ×57 · 호수 기슭 아이스푸푸 ×56"],
    ["E", "Eh남동 끝자락", "남동 끝자락", 135, 11.7, "Lv.68", 5650, "천", "끝자락 아이스푸푸 ×36 · 끝자락 싸비안 ×36 · 끝자락 싸비 ×32 · 끝자락 페페 ×31"],
    ["E", "Eh동부 평원", "동부 평원", 64, 11.5, "Lv.72", 6000, "주괴", "동부 평원 고블린 ×16 · 동부 평원 고블린(잭) ×16 · 동부 평원 고블린 정찰병 ×16 · 동부 평원 고블린 경비병 ×16"],
    ["E", "Eh동부 벼랑 지대", "동부 벼랑 지대", 116, 11.5, "Lv.76", 6350, "목재", "벼랑 고블린 경비병 ×58 · 벼랑 고블린 정찰병 ×30 · 벼랑 아이스고렘 ×28"],
    ["E", "Eh북동 고원", "북동 고원", 200, 11.2, "Lv.80", 6700, "주괴", "북동 고원 설인 ×100 · 북동 고원 아이스고렘 ×51 · 북동 고원 순록 ×49"],
    ["S", "Sh남문 호숫가", "남문 호숫가", 107, 11.8, "Lv.94", 8000, null, "호숫가 오리 ×68 · 갈대오리 ×34 · 호숫가 고양이 ×4 · 호숫가 분홍오리 ×1"],
    ["S", "Sh남쪽 풀밭", "남쪽 풀밭", 300, 11.3, "Lv.98", 8850, null, "풀밭 허더비 ×137 · 풀밭 고양이 ×97 · 풀밭 오리 ×37 · 풀밭 검은고양이 ×29"],
    ["S", "Sh세르니카 공동묘지", "세르니카 공동묘지", 136, 12.3, "Lv.102", 9700, null, "묘지 저주인형 ×65 · 해진 저주인형 ×34 · 곡하는 저주인형 ×33 · 묘지 사신 ×4"],
    ["S", "Sh남서쪽 숲길", "남서쪽 숲길", 216, 7.2, "Lv.106", 10550, null, "숲길 허더비 ×72 · 숲길 고양이 ×60 · 숲길 저주인형 ×48 · 솔숲 허더비 ×36"],
    ["S", "Sh서쪽 다리길", "서쪽 다리길", 364, 10.5, "Lv.110", 11400, null, "다리길 펌프킨 ×187 · 덩굴 펌프킨 ×95 · 다리길 마의정령 ×41 · 다리길 언데드 ×41"],
    ["S", "Sh서부 붉은 들판", "서부 붉은 들판", 308, 10.9, "Lv.114", 12250, null, "붉은 들판 펌프킨 ×253 · 붉은 들판 언데드 ×24 · 붉은 들판 마의정령 ×20 · 떠도는 마의정령 ×11"],
    ["S", "Sh북서쪽 들판", "북서쪽 들판", 444, 8.5, "Lv.118", 13100, null, "북서 들판 고양이 ×168 · 북서 들판 허더비 ×168 · 북서 들판 오리 ×54 · 북서 들판 나무귀신 ×54"],
    ["S", "Sh북쪽 광산길", "북쪽 광산길", 368, 11.7, "Lv.122", 13950, null, "광산길 허더비 ×258 · 광산길 저주인형 ×79 · 광산길 나무귀신 ×21 · 그을린 나무귀신 ×10"],
    ["S", "Sh동쪽 고목 지대", "동쪽 고목 지대", 414, 12.1, "Lv.126", 14800, null, "고목 나무귀신 ×235 · 옹이 나무귀신 ×118 · 고목 다크오우거(영) ×35 · 고목 다크오우거 ×26"],
    ["S", "Sh드라큐라 저택 앞길", "드라큐라 저택 앞길", 229, 8.6, "Lv.130", 15650, null, "저택 다크오우거(영) ×93 · 저택 나무귀신 ×92 · 저택 다크오우거 ×29 · 다크오우거 문지기 ×15"],
    ["S", "Sh북동쪽 오우거 언덕", "북동쪽 오우거 언덕", 393, 8.1, "Lv.134", 16500, null, "언덕 다크오우거 ×162 · 언덕 다크오우거(영) ×144 · 다크오우거(영) 정찰병 ×72 · 언덕 다크오우거 경비병 ×15"],
    ["S", "Sh남동쪽 동굴길", "남동쪽 동굴길", 368, 8.7, "Lv.138", 17350, null, "동굴길 다크오우거(영) ×197 · 동굴길 다크오우거 ×105 · 다크오우거 순찰병 ×53 · 동굴길 다크오우거 경비병 ×13"]
  ];
  const FARM_MATS = [
    { key: '목재', cls: 'mat-wood', color: '#9c622e' },
    { key: '천', cls: 'mat-cloth', color: '#348ee8' },
    { key: '가죽', cls: 'mat-leather', color: '#e87e24' },
    { key: '주괴', cls: 'mat-ore', color: '#748498' }
  ];
  const FARM_BASE_COLOR = '#9c8f3e';
  const FARM_CONT = [
    { c: 'R', key: 'lorancia', name: '로랜시아', alt: '로랜시아 지도' },
    { c: 'E', key: 'epiloria', name: '에필로리아', alt: '에필로리아 지도' },
    { c: 'S', key: 'sernica', name: '세르니카', alt: '세르니카 지도' }
  ];
  const FARM_BY_ID = {};
  FARM.forEach((r) => { FARM_BY_ID[r[1]] = r; });
  const TP_MAP = { cont: 'R', mat: 'all', pin: null };
  // 5 × 10 픽셀 도트 압정 핀 (칸 2px · 바늘 끝이 viewBox 바닥 중앙 = 좌표 지점)
  const FARM_PIN_ROWS = ['01110', '11111', '11111', '01110', '00100', '00100', '00100', '00100', '00100', '00100'];
  function farmPinSvg() {
    const ol = [], hd = [], nd = [];
    FARM_PIN_ROWS.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row.charAt(x) !== '1') continue;
        const X = 1 + x * 2, Y = 1 + y * 2;
        ol.push('<rect x="' + (X - 1) + '" y="' + (Y - 1) + '" width="4" height="4"/>');
        (y < 4 ? hd : nd).push('<rect x="' + X + '" y="' + Y + '" width="2" height="2"/>');
      }
    });
    return '<svg class="tp-pin-svg" viewBox="0 0 12 22" width="12" height="22" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><g class="pp-ol">' + ol.join('') + '</g><g class="pp-head">' + hd.join('') + '</g><g class="pp-needle">' + nd.join('') + '</g></svg>';
  }
  const FARM_PIN_SVG = farmPinSvg();
  function farmMatColor(mat) { const m = FARM_MATS.find((x) => x.key === mat); return m ? m.color : FARM_BASE_COLOR; }
  function farmMatCls(mat) { const m = FARM_MATS.find((x) => x.key === mat); return m ? m.cls : 'mat-none'; }
  function farmNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function farmCrop(cont) {
    const MD = window.EL_MAPDATA || {};
    const img = (MD.images || {})[cont];
    const pins = (MD.pins || []).filter((p) => p.k === 'h' && p.c === cont);
    if (!img || !pins.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pins.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const rw = (x1 - x0) || img.w, rh = (y1 - y0) || img.h;
    const padX = rw * 0.08, padY = rh * 0.08, padTop = rh * 0.05;
    const cx0 = Math.max(0, x0 - padX), cy0 = Math.max(0, y0 - padY - padTop);
    const cx1 = Math.min(img.w, x1 + padX), cy1 = Math.min(img.h, y1 + padY);
    return { img, pins, x: cx0, y: cy0, w: cx1 - cx0, h: cy1 - cy0 };
  }

  function farmCardHTML() {
    const r = TP_MAP.pin ? FARM_BY_ID[TP_MAP.pin] : null;
    if (!r) return '<div class="tp-map-card is-empty"><p>핀을 누르면 사냥터 정보와 「지도에서 크게 보기 →」가 여기에 표시됩니다.</p></div>';
    const cont = FARM_CONT.find((x) => x.c === r[0]) || FARM_CONT[0];
    const matChip = r[7]
      ? '<span class="tp-mat ' + farmMatCls(r[7]) + '">' + esc(r[7]) + '</span>'
      : '<span class="tp-mat mat-none">드롭 재료 미기록</span>';
    const lv = /^Lv\./.test(r[5]) ? r[5] : '확인 전';
    return '<div class="tp-map-card" data-tp-card="' + esc(r[1]) + '">'
      + '<div class="tp-card-head"><b class="tp-card-name">' + esc(r[2]) + '</b><span class="tp-card-cont">' + esc(cont.name) + '</span></div>'
      + '<div class="tp-card-mats"><span class="tp-card-k">드롭 재료</span>' + matChip + '</div>'
      + '<div class="tp-card-stats">'
      + '<span class="tp-card-stat"><small>마리수</small><b>' + farmNum(r[3]) + '마리</b></span>'
      + '<span class="tp-card-stat"><small>밀집도</small><b>' + r[4] + '</b></span>'
      + '<span class="tp-card-stat"><small>권장 Lv</small><b>' + esc(lv) + '</b></span>'
      + '<span class="tp-card-stat"><small>권장 전투력</small><b>' + farmNum(r[6]) + '</b></span>'
      + '</div>'
      + (r[8] ? '<p class="tp-card-mons">주요 몬스터 — ' + esc(r[8]) + '</p>' : '')
      + '<div class="tp-card-act"><button type="button" class="btn small primary tp-card-jump" data-tips-map="' + esc(cont.key) + '|' + esc(r[1]) + '">지도에서 크게 보기 →</button></div>'
      + '</div>';
  }

  function farmWidgetHTML() {
    const cont = FARM_CONT.find((x) => x.c === TP_MAP.cont) || FARM_CONT[0];
    const crop = farmCrop(cont.c);
    if (!crop) return '';
    const activeMat = TP_MAP.mat;
    const isS = cont.c === 'S';
    const pins = crop.pins.filter((p) => {
      if (isS || activeMat === 'all') return true;
      const r = FARM_BY_ID[p.id];
      return r && r[7] === activeMat;
    });
    const imgStyle = 'left:' + (-crop.x / crop.w * 100).toFixed(3) + '%;top:' + (-crop.y / crop.h * 100).toFixed(3) + '%;width:' + (crop.img.w / crop.w * 100).toFixed(3) + '%;height:' + (crop.img.h / crop.h * 100).toFixed(3) + '%';
    const pinHtml = pins.map((p) => {
      const r = FARM_BY_ID[p.id] || ['', p.id, p.n, 0, 0, '', 0, null, ''];
      const col = isS ? FARM_BASE_COLOR : farmMatColor(r[7]);
      const on = TP_MAP.pin === p.id;
      const left = ((p.x - crop.x) / crop.w * 100).toFixed(3);
      const top = ((p.y - crop.y) / crop.h * 100).toFixed(3);
      const lbl = p.n + ' · ' + (r[7] || '드롭 재료 미기록') + ' · ' + farmNum(r[3]) + '마리 · 밀집도 ' + r[4] + ' · 권장 전투력 ' + farmNum(r[6]);
      return '<button type="button" class="tp-pin' + (on ? ' is-on' : '') + '" data-tp-pin="' + esc(p.id) + '" style="left:' + left + '%;top:' + top + '%;--pc:' + col + '" aria-label="' + esc(lbl) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + FARM_PIN_SVG + '</button>';
    }).join('');
    const tabHtml = FARM_CONT.map((c) => '<button type="button" class="chip tp-cont-btn' + (c.c === cont.c ? ' is-active' : '') + '" data-tp-cont="' + c.c + '" aria-pressed="' + (c.c === cont.c ? 'true' : 'false') + '">' + esc(c.name) + '</button>').join('');
    const chipHtml = '<button type="button" class="chip tp-filter-chip' + (activeMat === 'all' ? ' is-active' : '') + '" data-tp-mat="all" aria-pressed="' + (activeMat === 'all' ? 'true' : 'false') + '">전체</button>'
      + FARM_MATS.map((m) => '<button type="button" class="chip tp-filter-chip' + (activeMat === m.key ? ' is-active' : '') + '" data-tp-mat="' + m.key + '" aria-pressed="' + (activeMat === m.key ? 'true' : 'false') + '"><i class="tp-mat-dot" style="background:' + m.color + '"></i>' + m.key + '</button>').join('');
    const legendHtml = FARM_MATS.map((m) => '<span class="tp-lg"><span class="tp-lg-pin" style="--pc:' + m.color + '">' + FARM_PIN_SVG + '</span>' + m.key + '</span>').join('')
      + '<span class="tp-lg"><span class="tp-lg-pin" style="--pc:' + FARM_BASE_COLOR + '">' + FARM_PIN_SVG + '</span>세르니카 · 기타</span>';
    const noteHtml = isS
      ? '<p class="tp-map-note" data-tp-matnote>세르니카는 드롭 재료가 아직 기록되지 않아 전체 사냥터 핀으로 표시합니다.</p>'
      : (activeMat !== 'all' ? '<p class="tp-map-note" data-tp-matnote>드롭 재료가 「' + esc(activeMat) + '」인 사냥터 ' + pins.length + '곳만 표시합니다.</p>' : '');
    return '<div class="tp-map" data-tp-farmmap data-cont="' + cont.c + '" data-mat="' + esc(activeMat) + '">'
      + '<div class="tp-map-tabs" role="group" aria-label="대륙 선택">' + tabHtml + '</div>'
      + '<div class="tp-map-chips" role="group" aria-label="재료 필터">' + chipHtml + '</div>'
      + '<div class="tp-map-stage" data-tp-stage style="aspect-ratio:' + crop.w.toFixed(2) + ' / ' + crop.h.toFixed(2) + '">'
      + '<img class="tp-map-img" src="' + esc(crop.img.src) + '" alt="' + esc(cont.alt) + ' — 사냥터 구역 핀" style="' + imgStyle + '" draggable="false">'
      + pinHtml
      + '</div>'
      + '<div data-tp-cardbox>' + farmCardHTML() + '</div>'
      + '<div class="tp-map-legend" aria-hidden="true">' + legendHtml + '</div>'
      + '<p class="tp-map-note">개별 몬스터 낱개 젠 좌표는 공개 데이터 미제공 — 사냥터 구역 핀 기준 (사냥터 37곳 · 핀 바늘 끝 = 사냥터 대표 좌표)</p>'
      + noteHtml
      + '</div>';
  }

  function renderFarmWidget() {
    const box = document.querySelector('#tipsArticleView [data-tp-farmmap]');
    if (!box) return;
    box.outerHTML = farmWidgetHTML();
  }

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
    if (a.id === 'farming-spots-map') { TP_MAP.cont = 'R'; TP_MAP.mat = 'all'; TP_MAP.pin = null; renderFarmWidget(); }
  }

  function setView() {
    const lv = $('#tipsListView'), av = $('#tipsArticleView');
    if (!lv || !av) return;
    if (curId && articleById(curId)) { renderArticle(curId); lv.hidden = true; av.hidden = false; }
    else { curId = null; renderList(); lv.hidden = false; av.hidden = true; av.innerHTML = ''; }
  }

  // el-v28: 꿀팁 글 열기/닫기·분류 전환을 URL 해시(#tips=id)와 동기화 — 새로고침해도 같은 글
  function syncHash() {
    try { if (window.EL_APP && window.EL_APP.syncTipsHash) window.EL_APP.syncTipsHash(curId); } catch (e) {}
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
    syncHash();
    const board = $('#tipsBoard');
    if (board && board.scrollIntoView) board.scrollIntoView({ block: 'start', behavior: 'auto' });
    return true;
  }

  function closeArticle() {
    curId = null;
    ensureBuilt();
    setView();
    syncHash();
    const board = $('#tipsBoard');
    if (board && board.scrollIntoView) board.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function filterCat(key) {
    if (!CAT_LABEL[key]) key = 'all';
    curCat = key;
    curId = null;
    ensureBuilt();
    setView();
    syncHash();
  }

  function onBoardClick(e) {
    const cat = e.target.closest('[data-tips-cat]');
    if (cat) { filterCat(cat.dataset.tipsCat); return; }
    const back = e.target.closest('[data-tips-back]');
    if (back) { e.preventDefault(); closeArticle(); return; }
    const row = e.target.closest('[data-tips-id]');
    if (row) { e.preventDefault(); openArticle(row.dataset.tipsId); return; }
    const tpCont = e.target.closest('[data-tp-cont]');
    if (tpCont) {
      e.preventDefault();
      const c = tpCont.dataset.tpCont;
      if (FARM_CONT.some((x) => x.c === c)) { TP_MAP.cont = c; TP_MAP.pin = null; renderFarmWidget(); }
      return;
    }
    const tpMat = e.target.closest('[data-tp-mat]');
    if (tpMat) {
      e.preventDefault();
      const m = tpMat.dataset.tpMat;
      if (m === 'all' || FARM_MATS.some((x) => x.key === m)) { TP_MAP.mat = m; TP_MAP.pin = null; renderFarmWidget(); }
      return;
    }
    const tpPin = e.target.closest('[data-tp-pin]');
    if (tpPin) {
      e.preventDefault();
      TP_MAP.pin = tpPin.dataset.tpPin;
      renderFarmWidget();
      const card = document.querySelector('#tipsArticleView [data-tp-card]');
      if (card && card.scrollIntoView) {
        const cr = card.getBoundingClientRect();
        if (cr.top < 70 || cr.bottom > window.innerHeight - 90) card.scrollIntoView({ block: 'center', behavior: 'auto' });
      }
      return;
    }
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
    count: () => ARTICLES.length,
    farm: { rows: FARM, mats: FARM_MATS, cont: FARM_CONT, state: () => ({ cont: TP_MAP.cont, mat: TP_MAP.mat, pin: TP_MAP.pin }) }
  };
})();
