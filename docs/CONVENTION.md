# 개발 규약

## 🌿 브랜치 전략

```
main      ← 배포 브랜치. Vercel Production이 이 브랜치를 바라봄
 └ develop   ← 개발 통합 브랜치. 모든 기능 PR의 base
    ├ feat/#3       기능 브랜치 (이슈 번호)
    ├ fix/#12
    ├ refactor/#15
    └ chore/#7
```

1. 작업 전 **이슈를 먼저 만든다** (템플릿 선택 → 번호 확인)
2. `develop`에서 `<type>/#<이슈번호>` 브랜치를 딴다
   ```bash
   git switch develop && git pull
   git switch -c 'feat/#3'
   ```
3. 커밋 → push → `develop`으로 PR (본문에 `Close #3`)
4. 머지 후 브랜치 삭제
5. 배포할 때 `develop` → `main` PR을 만들어 머지하면 Vercel이 자동 배포

> zsh에서는 `#`이 주석/글롭으로 해석될 수 있으니 브랜치명은 따옴표로 감싸기: `git switch 'feat/#3'`

## ✍️ 커밋 메시지

```
<gitmoji> <type>: <내용> #<이슈번호>
```

예시
```
✨ feat: 일별 잔액 입력 화면 추가 #3
🐛 fix: 잔액이 비어있는 날 총자산이 0으로 표시되는 문제 수정 #12
```

| gitmoji | type | 언제 |
|---|---|---|
| 🎉 | init | 프로젝트 최초 세팅 |
| ✨ | feat | 새로운 기능 |
| 🐛 | fix | 버그 수정 |
| ♻️ | refactor | 동작 변화 없는 코드 개선 |
| 💄 | style | UI·CSS 변경 (로직 변화 없음) |
| 📝 | docs | 문서 |
| ✅ | test | 테스트 추가·수정 |
| 🚀 | chore | 설정, 의존성, 빌드, 배포 |
| 🗃️ | db | DB 스키마·마이그레이션 |

- 내용은 한국어, 명사형 또는 "~ 추가 / ~ 수정"으로 끝맺음
- 한 커밋엔 한 가지 변경만

## 🏷️ 이슈 · PR

- 이슈 제목: `<gitmoji> [type] 내용` — 템플릿이 자동으로 채워줌 (예: `✨ [feat] 자산 추이 그래프`)
- PR 제목: 이슈 제목과 동일하게
- 라벨: `✨ feature`, `🐛 fix`, `♻️ refactor`, `🚀 chore` (템플릿이 자동 부여)
- 머지 방식: **Merge commit** (기능 단위 히스토리를 남기기 위함)
