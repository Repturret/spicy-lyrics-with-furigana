# 보안 정책

## 취약점 신고

이 저장소의 **Security → Report a vulnerability**(GitHub 비공개 취약점 신고)로 알려 주세요. 공개 이슈나 PR에는 내용을 적지 말아 주세요.

다음을 함께 적어 주시면 확인이 빨라집니다.

- 무엇이 문제이고 어떤 피해가 생길 수 있는지
- 재현 방법
- Windows, Spotify, Spicetify, Spicy Lyrics 버전

API 키나 계정 토큰은 신고에 포함하지 마세요.

## 범위

대상은 이 저장소의 후리가나·번역 확장입니다.

- `addon/`의 확장과 자동 업데이트 로더
- `src/utils/Lyrics/Furigana/`의 읽기 생성과 표시

Spicy Lyrics 본체와 그 서비스의 문제는 [Spicy Lyrics의 보안 정책](https://github.com/Spikerko/spicy-lyrics/security)에 따라 그쪽에 신고해 주세요.

## 알려진 설계상의 한계

아래는 알고 있는 동작이며 [README](./README.md)에 안내돼 있습니다.

- API 키는 Spotify 저장소에 암호화 없이 저장됩니다. 같은 Spotify에서 실행되는 다른 확장도 읽을 수 있습니다.
- 자동 업데이트 로더는 `main` 브랜치의 코드를 서명 확인 없이 실행합니다.
