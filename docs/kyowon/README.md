# 교원그룹 인재개발팀 질문과 답변

전용 주소는 배포 후 https://01chungee10.github.io/Board/kyowon.html 입니다. 기존 https://01chungee10.github.io/Board/ 화면은 유지합니다.

## 원본 보존

기존 현대제철 Board의 HTML, React 소스, 정적 자산, Supabase 마이그레이션, 사전질문 및 상호토의 원문을 변경하지 않습니다. 보존 기준 커밋과 51개 파일의 SHA256은 `legacy-source-manifest.json`에 있습니다. 기존 Git 이력 전체와 과거 Q&A 백업의 검증된 사본은 별도 비공개 백업 폴더에 보관합니다.

운영 DB에는 공개 게시글뿐 아니라 숨김 게시글도 있습니다. 교원 페이지에서 그 기록을 조회하거나 공개하지 않습니다. 기존 질문·답변·공감·작성자 연결·회원·세션의 현재시점 백업은 `scripts/export-existing-board.sql`의 읽기 전용 쿼리로 전체를 내보내고, 공개 Git 밖에서 건수와 SHA256을 검증합니다. 과거 백업 사본과 현재시점 스냅샷은 날짜를 구분해 기록합니다.

## 독립된 구현

- 화면: `app/kyowon.html`, `app/src/kyowon/`
- 새 공개 테이블: `kyowon_hrd_rooms`, `kyowon_hrd_questions`, `kyowon_hrd_replies`, `kyowon_hrd_reactions`
- 비공개 작성자 연결과 진행자 권한: `kyowon_private` 스키마
- SQL: `supabase/migrations/20261209010000_kyowon_hrd_board.sql`

원래 `meeting_*` 테이블, 행, 권한 정책, RPC를 참조하거나 바꾸지 않습니다. 새 SQL은 트랜잭션 하나로 적용하며 기존 프로젝트 소유자가 전체 백업을 확인한 다음 한 번 실행합니다. 이미 적용했다면 재실행하지 않습니다.

공개 질문과 답변은 이름이나 로그인 없이 읽습니다. 질문·답변·공감에 처음 참여할 때 Supabase 익명 세션을 만들며 다른 Board 화면과 별도 저장 키를 사용합니다. 질문은 주제별 검색, 최신순·공감순·답변 유무로 탐색할 수 있습니다. 등록에 실패해도 입력 내용은 유지합니다. 작성 중 질문은 해당 기기의 브라우저에 임시 저장됩니다.

원문 질문·답변의 수정·삭제 권한은 일반 참가자에게 주지 않습니다. 공감은 참가자당 질문별 한 번이며 본인 공감만 취소할 수 있습니다. 질문은 분당 3건, 답변은 분당 8건의 서버 제한을 둡니다. 진행자 표시는 서버의 비공개 역할 테이블에서 정하며 클라이언트가 역할을 지정할 수 없습니다.

DB가 아직 준비되지 않았거나 연결에 실패하면 화면에 연결 준비 상태를 표시하고 등록 버튼을 비활성화합니다. 저장하지 않은 질문을 등록 성공으로 표시하지 않습니다.

## 개발과 게시

`app/.env.kyowon.local`에 브라우저용 설정을 둡니다. 파일은 Git에서 제외됩니다.

~~~env
VITE_KYOWON_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_KYOWON_SUPABASE_PUBLISHABLE_KEY=YOUR_BROWSER_PUBLISHABLE_KEY
~~~

서비스 역할 비밀키는 이 파일이나 프런트엔드에 넣지 않습니다.

~~~bash
npm ci
npm test
npm run dev:kyowon
npm run stage:kyowon
~~~

로컬 개발 주소는 http://127.0.0.1:5191/Board/kyowon.html 입니다. 전용 빌드만 `dist-kyowon`에 만들고 `kyowon.html`, `kyowon-mark.svg`, `assets/kyowon-*`를 추가합니다. 기존 `index.html`과 기존 자산을 덮어쓰지 않습니다. 보존 검증은 새 페이지를 준비할 때마다 실행합니다.

## 적용 확인

1. 기존 운영 DB의 현재시점 전체 스냅샷과 기존 Git bundle을 비공개로 보관합니다.
2. 새 SQL이 새 테이블·스키마만 생성하는지 검토하고, 기존 DB의 행별 내용·건수가 변하지 않았는지 다시 대조합니다.
3. 새 테이블의 RLS, 익명 읽기, 참가자별 작성·공감 권한을 검증합니다.
4. 모바일·데스크톱에서 검색·정렬·상세 답변·QR·초안 보관을 확인합니다.
5. `npm test && npm run stage:kyowon` 후 검토된 코드와 전용 산출물만 커밋·배포합니다.

실제 운영 DB에 테스트 질문을 쓰거나 기존 질문을 삭제해 점검하지 않습니다. 데이터 동작의 자동 검증은 별도 모의 환경에서 수행합니다.

## 색상과 서체

교원그룹 [공식 CI](https://www.kyowon.co.kr/Kyowon/Ci)의 오렌지·블랙과 [공식 웹사이트 CSS](https://www.kyowon.co.kr/resources/css/reset.css)의 Noto Sans KR을 참고합니다. 오렌지 #FF7200과 진한 본문을 사용하며, 글꼴은 강의 페이지와 같은 OFL 원본을 로컬 제공해 Windows에서도 동일하게 표시합니다. 폰트 라이선스 전문은 LICENSE-NotoSansKR.txt에 포함합니다.

## Astryx 구성요소

교원 엔트리는 Astryx 0.7.17의 실제 `Theme`과 `Button`을 사용합니다. `app/src/kyowon/astryx/theme.ts`는 공식 neutral 테마를 `defineTheme`로 확장합니다. `WorkshopButton.jsx`는 기존 폼·클릭·ARIA·ref 계약을 넘기며, 기본 HTML의 비활성 상태도 유지합니다.

`npm run build:kyowon`은 공식 `astryx theme build`를 먼저 실행한 뒤 전용 Vite 번들을 만듭니다. 테마 CSS·JS·타입 파일은 직접 편집하지 않습니다.

~~~bash
npm run check:kyowon-theme
npx astryx doctor --built .
~~~

기존 Board 엔트리는 이 테마나 구성요소를 가져오지 않습니다. 모의 화면 검증에서도 실제 운영 API에 요청하지 않습니다.
