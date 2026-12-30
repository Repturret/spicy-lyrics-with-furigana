# 보안 정책

## 취약점 신고

이 저장소의 **Security → Report a vulnerability**(GitHub 비공개 취약점 신고)로 알려 주세요. 공개 이슈나 PR에는 내용을 적지 말아 주세요.

다음을 함께 적어 주시면 확인이 빨라집니다.

- 무엇이 문제이고 어떤 피해가 생길 수 있는지
- 재현 방법
- 안드로이드, Spotify, 앱 버전

API 키나 계정 토큰은 신고에 포함하지 마세요.

## 범위

대상은 이 저장소의 안드로이드 앱입니다.

- `mobile/`의 앱과 앱이 내려받아 띄우는 화면
- `addon/spicy-furigana.js`의 새 저장소 연결 파일

PC 확장의 문제는 [lyrics-furigana 저장소](https://github.com/Repturret/lyrics-furigana/security)에 신고해 주세요.

Spicy Lyrics 본체와 그 서비스의 문제는 [Spicy Lyrics의 보안 정책](https://github.com/Spikerko/spicy-lyrics/security)에 따라 그쪽에 신고해 주세요.

## 알려진 설계상의 한계

아래는 알고 있는 동작이며 [README](./README.md)에 안내돼 있습니다.

- API 키는 앱 저장소에 암호화 없이 저장됩니다.
- 앱은 켤 때 `main` 브랜치의 화면 파일을 받아 서명 확인 없이 띄웁니다.
