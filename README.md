# Moddo-JB
AI 기반 둘레길 관광 및 지역 상권 활성화 플랫폼


## 모두의 전북 웹앱

`index.html`을 브라우저로 열면 바로 실행됩니다. 설치나 빌드가 필요 없고, GitHub Pages 같은 정적 호스팅에 그대로 올릴 수 있습니다.

| 파일 | 역할 |
| --- | --- |
| `index.html`, `assets/app.js`, `assets/style.css` | 앱 본체 |
| `qr.html` | 지역별 먹기 QR과 관광지별 가기 QR을 만들고 인쇄하는 운영자용 화면 |
| `assets/art.js` | 도장, 관광지 그림, 아이콘 (SVG) |
| `design/` | 디자인 참고 시안 |
| `tools/build_map.py` | 통계청 2018 시군구 경계에서 `assets/map.js` 생성 |
| `tools/build_data.py` | `data/`의 CSV를 변환 (`assets/data.js`, `assets/shops.js`) |

- 먹기 도장 주소: `index.html#stamp-<jeonju|gunsan|iksan>-eat`
- 관광지 도장 주소: `index.html#stamp-<지역>-go-<관광지 id>`. id는 관광지명으로 만들어지므로 이름을 바꾸면 QR도 다시 인쇄해야 합니다.
- 관광지 도장은 곳마다 따로 모으고, 한 곳만 찍어도 그 지역의 가기 도장이 찍힙니다.
- 방명록은 관광지별로 나뉘고, 한 지역의 어느 관광지에든 글을 쓰면 그 지역의 남기기 도장이 찍힙니다.
- 지역 화면의 가상 QR과 '스캔하십니까?' 버튼은 체험용입니다. 실제 운영 때는 `app.js`의 `demoQr`를 빼세요.
- 화면 아래 추천창은 `assets/recommend.js`가 처리합니다. 배포본에서는 키워드로 문장을 이해하고, claude.ai 미리보기에서는 Claude가 문장을 이해합니다(결과에 "키워드 추천", "AI 추천"으로 표시). 추천 결과는 항상 `data/`의 데이터에서 고릅니다. 배포본에도 AI를 쓰려면 API 키를 숨길 서버가 필요하며, `understand` 함수를 그 서버 호출로 바꾸면 됩니다.
- CSV를 바꾼 뒤에는 `python3 tools/build_data.py`를 실행하세요.
- 시작 상태는 `assets/app.js`의 `initialState`에 있습니다.
- 도장과 방명록은 접속한 브라우저의 localStorage에만 저장됩니다.
- 첫 화면은 `index.html`, 지도는 `#home`, 스탬프판과 초기화 버튼은 `#stamps`에 있습니다.
- 휴대폰 화면을 기준으로 만들었고, 넓은 화면에서는 480px 폭으로 가운데에 표시합니다.
- 추천은 이 브라우저에 있는 방명록을 후기로 참고합니다. 키워드 방식은 질문과 후기에 함께 나온 낱말을 비교하고, 미리보기에서는 후기 문장(최근 40개)을 질문과 함께 Claude에 보냅니다.
