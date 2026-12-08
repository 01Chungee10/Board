# 교원 페이지 Astryx 적용 검수

검수일: 2026-12-09 (Asia/Seoul)

## 변경 범위

새 교원 엔트리에 Astryx 0.7.17의 실제 Theme·Button을 적용했다. 공식 neutral 테마를 defineTheme으로 확장해 Noto Sans KR와 교원 오렌지·검정 색상을 사용한다. 기존 로컬 폰트와 OFL 라이선스는 보존했다.

기존 native 버튼의 내용·클릭 함수·폼 속성·ARIA·비활성 조건은 WorkshopButton을 통해 전달한다. ref는 실제 버튼으로 전달하며, 기존 네이티브 disabled 동작도 유지한다. 기존 Board 엔트리와 51개 보존 파일, 새 API·업무 로직·DB SQL은 변경하지 않았다.

## 확인 결과

| 항목 | 결과 |
| --- | --- |
| 단위 테스트 | 20개 통과, 실패 0 |
| 공식 테마 build/check | 생성물 일치 |
| 기존 Board 파일 | 51개 SHA256 일치 |
| API·업무 로직·마이그레이션 | 변경 전 SHA256 일치 |
| 기존 React 이벤트·상태·폼·ARIA·ref 표현 | 컴포넌트 이름과 표시용 클래스 변경을 제외하면 동일 |
| 실제 Astryx 버튼 | 기본 모의 화면 27/27 |
| Noto Sans KR | 로컬 로드 및 버튼 적용 확인 |
| 버튼 실제 색 | 배경 #FF7200, 글자 #1A1818 |
| 320·390·768·1440px | 가로 넘침 없음, 카드 열 수 정상 |
| 검색·주제·정렬 | 정상 |
| 긴 질문·답변·공감 | 모의 데이터로 정상 |
| 키보드 Enter·Escape, 대화상자 포커스 복귀 | 정상 |
| QR 아이콘과 공유 주소 | 정상 |
| 등록 실패 초안 보존·다시 열기·등록 성공 | 정상 |
| 연결 실패·복구, RTL | 정상 |
| 200% 확대에 대응하는 640px CSS 폭 | 가로 넘침 없음 |
| JavaScript 오류·외부 요청 | 각각 0 |
| 화면 캡처·운영 DB 쓰기 | 각각 0 |

Astryx doctor는 실제 구성요소와 Core CSS를 확인했다. 기존 native 구조·레이아웃 스타일·아이콘에 대한 purity 권고는 기존 페이지 보존 범위와 함께 검토했다. 실제 스크린리더 음성 출력, Windows 화면 캡처와 운영 DB 연결은 이 검수 범위에 포함하지 않았다.

검수에는 격리된 headless GuardedSession과 별도 모의 서버를 사용했다. 브라우저 종료 상태 clean과 모의 서버 종료를 확인했다. 사용자 브라우저와 다른 서버를 조작하지 않았다.

## 재현

~~~bash
npm test
npm run check:kyowon-theme
npm run stage:kyowon
npx astryx doctor --built .
~~~

모의 브라우저 테스트는 외부 요청을 차단한 상태에서 수행한다. 실제 운영 DB에 테스트 질문을 등록하지 않는다.
