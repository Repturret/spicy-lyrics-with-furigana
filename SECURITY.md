# 보안 정책

이 저장소에는 예전 설치본이 쓰는 파일 두 개만 남아 있습니다.

- `mobile/web/app.html`: 이 저장소의 릴리스로 설치한 앱이 내려받아 띄우는 화면
- `addon/spicy-furigana.js`: 예전 주소로 설치한 확장을 새 저장소로 넘겨 주는 파일

## 취약점 신고

공개 이슈나 PR이 아니라 비공개 신고(**Security → Report a vulnerability**)로 알려 주세요. API 키나 계정 토큰은 넣지 마세요.

- 안드로이드 앱: [lyrics-furigana-android](https://github.com/Repturret/lyrics-furigana-android/security)
- PC 확장: [lyrics-furigana](https://github.com/Repturret/lyrics-furigana/security)
- 위의 두 파일: 이 저장소
- Spicy Lyrics 본체와 그 서비스: [Spicy Lyrics의 보안 정책](https://github.com/Spikerko/spicy-lyrics/security)

## 알려진 설계상의 한계

- 예전 앱은 켤 때 이 저장소 `main` 브랜치의 화면 파일을 서명 확인 없이 띄웁니다.
- 연결 파일은 확장 저장소 `main` 브랜치의 코드를 서명 확인 없이 실행합니다.
