# 스펠링 미로

미로를 돌아다니며 글자를 차례로 모아 영어 낱말과 문장을 완성하는 게임입니다.

- 게임: https://emelmusekor.github.io/spell-maze/
- 선생님 안내: https://emelmusekor.github.io/spell-maze/teacher.html
- 대상: 초등 4학년과 6학년 영어

## 파일

| 파일 | 내용 |
|---|---|
| `index.html`, `style.css` | 화면 |
| `engine.js` | 저장, 소리, 판 진행, 조작 |
| `maze.js` | 미로 만들기 |
| `rounds.js` | 판 목록과 문제 |
| `ui.js` | 시작 화면과 판 고르기 |
| `art.js` | 그림 |
| `content.js` | 단원별 낱말, 문장, 묻고 답하기 |
| `engrule.js` | 보기와 어순을 채점하는 규칙 |
| `classlink.js`, `classlink-config.js` | 반 기록을 선생님 화면으로 보내는 기능과 서버 주소 |
| `teacher.html` | 선생님 안내 |

## 고치기

`index.html`을 브라우저에서 열면 바로 실행됩니다. 낱말과 문장은 `content.js`에서 고칩니다. `content.js`와 `classlink.js`는 [수업 게임 허브](https://emelmusekor.github.io/play/)의 영어 게임들이 함께 사용하는 파일이라서, 한 게임에서 고치면 다른 게임에도 같은 파일을 넣어 주세요. main 브랜치에 올리면 위 주소에 반영됩니다.
