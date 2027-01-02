/* ELANCIA_M — 정기점검 · 업데이트 · 공지 데이터 (자동 반영 구조)
 *
 *  ▸ 새 정기점검 / 패치 공지는 배열 맨 앞에 한 줄만 추가하면
 *    홈 '새소식' 보드 + 상단 '홍보' 티커에 자동으로 반영됩니다.
 *  ▸ 스키마: { id, tag: '점검' | '업데이트' | '공지', title, date: 'YY/MM/DD', version, summary, url }
 *  ▸ 이 파일만 갱신하면 되고, app.js / index.html 은 건드리지 않아도 됩니다.
 */
window.EL_NOTICES = [
  {
    id: 'notice-songwendang',
    tag: '공지',
    title: '새해맞이 축제 소원등 재화 사용 기한 안내 (2027-01-07 09:00)',
    date: '26/12/30',
    version: '1.2.6',
    summary: '새해맞이 축제 소원등 교환소에서 받은 소원등 재화는 2027-01-07 09:00까지 사용할 수 있어요. 기한이 지나면 자동 소멸되니 교환소에서 한복 4부위 · 새해 풍등 6종을 미리 교환해 두세요.',
    url: 'https://hub.el.gameduo.net/ko'
  },
  {
    id: 'patch-1-2-6',
    tag: '업데이트',
    title: '세르니카 대륙 오픈 · 보스 3종 · 공명 8단계 · 새해맞이 축제',
    date: '26/12/29',
    version: '1.2.6',
    summary: '세 번째 대륙 세르니카(필드 사냥터 12곳 · 필드 보스 3종 · 시간제 던전 3곳 · 낚시터 9곳)가 열렸어요. 공명 6~8단계(개화·승화·초월)와 공명 프리셋 슬롯, 신규 펫 10종(총 51종)·탈것 12종(총 36종), 새해맞이 축제(소원등 교환소 · 한복 4부위 · 새해 풍등 6종)가 함께 추가됐습니다.',
    url: 'https://hub.el.gameduo.net/ko'
  },
  {
    id: 'patch-1-2-5',
    tag: '업데이트',
    title: '개인방 · 뒤틀린 맹약의 미궁 자동 이동 · 월드맵 [내 위치]',
    date: '26/12/22',
    version: '1.2.5',
    summary: '개인방, 뒤틀린 맹약의 미궁 자동 이동, 월드맵 [내 위치] 표시가 추가된 업데이트입니다.',
    url: 'https://hub.el.gameduo.net/ko'
  },
  {
    id: 'patch-1-2-4',
    tag: '점검',
    title: '핫픽스 + 긴급 점검 정상화',
    date: '26/12/16',
    version: '1.2.4',
    summary: '긴급 점검 이후 핫픽스가 적용되고 서버가 정상화되었습니다.',
    url: 'https://hub.el.gameduo.net/ko'
  },
  {
    id: 'patch-1-2-3',
    tag: '업데이트',
    title: '인연 · 공명 · 어빌리티 그레이드 5단계 · 숙련 확장',
    date: '26/12/15',
    version: '1.2.3',
    summary: '인연 · 공명 시스템과 어빌리티 그레이드 5단계, 숙련 확장이 반영된 업데이트입니다.',
    url: 'https://hub.el.gameduo.net/ko'
  },
  {
    id: 'patch-1-2-2',
    tag: '업데이트',
    title: '보트 · 고요한 내해 · 우호 길드',
    date: '26/12/08',
    version: '1.2.2',
    summary: '보트와 고요한 내해, 우호 길드가 추가된 업데이트입니다.',
    url: 'https://hub.el.gameduo.net/ko'
  },
];
