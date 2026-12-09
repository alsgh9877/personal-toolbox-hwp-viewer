# Personal Toolbox HWP/HWPX Viewer

HWP(구형 한글 문서)와 HWPX(신형 XML 기반 문서)를 브라우저에서 읽어 표시하는
뷰어 모듈입니다. Personal Toolbox의 문서 확인 기능에서 사용하는 렌더링 엔진을
독립 패키지로 분리한 것입니다.

## 구성

- `src/` — 뷰어 엔진·모듈·진입점 JavaScript
- `vendor/rhwp/` — 문서 파싱용 서드파티 엔진 일체. 원본 프로젝트의 라이선스
  고지는 `THIRD_PARTY_NOTICES.md`와 `vendor/rhwp/notices/`에 그대로 포함되어
  있으며, 이 패키지를 배포할 때는 해당 고지를 함께 유지해야 합니다.
- `tests/unit-test.mjs` — 합성 HWP/HWPX 파일로 엔진 동작을 검증하는 단위 테스트

## 실행·검증

```bash
node tests/unit-test.mjs
```

합성 문서(빈 파일·손상 파일 포함)에 대한 파싱·페이지 수 계산·오류 처리를
확인합니다. 외부 네트워크 호출은 없습니다.

## 라이선스

이 패키지의 자체 코드는 MIT(`LICENSE`)입니다. 단, `vendor/` 하위 서드파티
구성 요소는 각각의 원본 라이선스 고지를 따르며 MIT가 아닙니다
(`THIRD_PARTY_NOTICES.md` 참조).
