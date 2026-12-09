# Personal Toolbox 모바일 HWP/HWPX 문서 뷰어 통합 가이드

Personal AI OS의 **Personal Toolbox**에서 호출할 수 있도록 기존 운영본 및 HomeWake 통합 대시보드와 완전히 격리되어 개발된 브라우저 로컬 HWP/HWPX 뷰어 모듈입니다.

---

## 1. 오픈소스 엔진 검토 및 라이선스 검증

| 후보 엔진 | 포맷 지원 | 레이아웃/렌더링 | 라이선스 | 채택 여부 및 사유 |
| :--- | :--- | :--- | :--- | :--- |
| **@rhwp/core (v0.9.2)** | HWP 5.0, HWPX, HML | 페이지별 정밀 SVG/HTML, 표·수식·이미지·다단, 텍스트 좌표 추출 | **MIT** | **채택** — HWP/HWPX 동시 지원, SVG 출력 및 검색 좌표(`getPageTextLayout`) 제공 |
| ssabro/hwpxjs | HWP 5.0, HWPX | 텍스트/HTML/Markdown 변환 | MIT | 미채택 — 인쇄형 페이지 분할/SVG 조판 렌더러 부재 |
| hahnlee/hwp.js | HWP 5.0 전용 | DOM 렌더링 (알파 단계) | Apache-2.0 | 미채택 — HWPX 미지원 및 포맷 커버리지 제한 |

- **라이선스 호환성**: `@rhwp/core`는 MIT 라이선스이며, 내부 Rust/WASM 의존 크레이트(`wasm-bindgen`, `quick-xml`, `cfb`, `flate2`, `usvg`, `encoding_rs` 등) 모두 MIT/Apache-2.0/BSD-3-Clause 계열 퍼미시브 라이선스입니다. 원문 고지는 `vendor/rhwp/LICENSE` 및 `vendor/rhwp/notices/`에 포함되어 있습니다.

---

## 2. 디렉토리 구조 (격리 모듈)

```text
personal-toolbox-hwp-viewer/
├── src/
│   ├── index.js                 # 공개 엔트리포인트 & <personal-hwp-viewer> 웹 컴포넌트
│   ├── hwp-viewer-engine.js     # @rhwp/core WASM 래퍼, 검색 좌표 계산, 메모리 해제
│   └── hwp-viewer-module.js     # 모바일 UI, 가상화 렌더링, 핀치 줌, 인쇄용 PDF 준비
├── vendor/rhwp/                 # @rhwp/core v0.9.2 로컬 번들 (rhwp.js, rhwp_bg.wasm, notices)
├── demo/index.html              # 모바일/데스크톱 독립 테스트 데모
├── fixtures/                    # 합성 테스트 문서 (synthetic-report.hwp / .hwpx)
├── tests/
│   ├── generate-synthetic-docs.mjs
│   ├── unit-test.mjs            # Node.js 엔진 단위 테스트
│   └── e2e-mobile-browser.py    # Chromium 모바일(390x844) E2E 테스트
├── package.json
├── THIRD_PARTY_NOTICES.md
└── INTEGRATION_GUIDE.md
```

---

## 3. Personal Toolbox 통합 방법

기존 Personal Toolbox 코드나 HomeWake 대시보드 파일을 수정하지 않고, 아래 3가지 방식 중 하나로 독립 호출할 수 있습니다.

### 방식 A: ES 모듈로 모달/드로어 컨테이너에 직접 마운트 (권장)

```javascript
import { mountHwpViewer } from './personal-toolbox-hwp-viewer/src/index.js';

const container = document.getElementById('toolbox-viewer-drawer');
const viewer = mountHwpViewer(container, {
  // 선택: CDN 또는 정적 자산 경로 지정 시
  // wasmUrl: '/assets/rhwp/rhwp_bg.wasm',
  // moduleUrl: '/assets/rhwp/rhwp.js',
  onDocumentLoaded: (summary) => {
    console.log(`${summary.fileName} (${summary.pageCount}페이지) 로드됨`);
  },
  onClose: () => {
    viewer.destroy(); // WASM 힙 및 DOM 즉시 해제
    closeDrawer();
  },
});

// 외부(파일 목록 등)에서 File 또는 Uint8Array를 바로 전달할 때:
// await viewer.openFile(selectedFile);
// await viewer.openBuffer(uint8Array, '공고문.hwpx');
```

### 방식 B: Web Component (`<personal-hwp-viewer>`)로 선언적 삽입

```javascript
import { registerHwpViewerElement } from './personal-toolbox-hwp-viewer/src/index.js';
registerHwpViewerElement();
```

```html
<personal-hwp-viewer style="height: 100dvh;"></personal-hwp-viewer>
```

### 방식 C: `iframe` 완전 격리 실행

정적 호스팅 경로에 폴더를 배치한 뒤 `demo/index.html`을 `iframe`으로 띄우고 `window.__hwpViewer` 또는 `postMessage` 브리지를 연결해 사용할 수 있습니다.

---

## 4. 주요 API 레퍼런스 (`PersonalHwpViewer`)

- `openFile(file: File): Promise<Summary>` — 로컬 파일 열기
- `openBuffer(bytes: Uint8Array, fileName: string, options?: { password?: string }): Promise<Summary>` — 바이너리 버퍼 열기 (암호 문서 자동 감지 및 입력 모달 표시)
- `goToPage(pageIndex: number): void` — 특정 페이지(0-based)로 스크롤 이동
- `setZoom(scale: number): void` — 배율 설정 (`0.4` ~ `2.5`)
- `setFitWidth(): void` — 현재 모바일 화면 폭에 맞춤
- `search(query: string): Match[]` — 전체 페이지 검색 및 SVG 하이라이트 오버레이 표시
- `printToPdf(): void` — A4 인쇄 레이아웃 생성 후 브라우저 PDF 인쇄/저장 호출
- `destroy(): void` — `doc.free()`, `IntersectionObserver`, 이벤트 리스너, 인쇄 DOM 정리

---

## 5. 모바일 호환성 및 개인정보 보호 설계

- **100% 브라우저 로컬 처리**: 모든 문서 파싱, 텍스트 검색, SVG 렌더링은 브라우저 내 WebAssembly 메모리에서만 실행되며 외부 서버로 파일을 전송하지 않습니다.
- **iPhone Safari / Android Chrome 최적화**:
  - `100dvh` 및 `env(safe-area-inset-top/bottom)` 적용으로 노치/하단 바 가림 방지.
  - 검색 입력창 `font-size: 16px` 고정으로 iOS Safari 입력 시 자동 화면 확대 방지.
  - 2손가락 핀치 줌(`touchstart`/`touchmove`) 및 40px 이상 터치 타겟 적용.
  - `IntersectionObserver` 기반 지연 렌더링 및 화면 밖 SVG DOM 정리(`maxLiveSvgPages: 15`)로 iOS Safari WebContent 메모리 초과 방지.
- **서버 정적 서빙 권장 설정**: `rhwp_bg.wasm`의 비압축 크기는 약 28MB(gzip/brotli 압축 시 약 8~10MB)이므로, 정적 서버에서 `.wasm`에 대해 `Content-Type: application/wasm`, `gzip`/`brotli` 압축, `Cache-Control: public, max-age=31536000` 설정을 권장합니다.

---

## 6. PDF 출력 가능성 검증 결과

- **구현 방식**: `window.print()` + `@media print` (`@page { size: A4 portrait; margin: 0; }`) 기반의 SVG 페이지네이션 출력을 구현하고, 헤드리스 Chromium에서 3페이지 A4 인쇄 DOM 생성(`preparePrintPages()`)을 검증했습니다.
- **모바일 동작**:
  - **iOS Safari**: PDF 버튼 실행 후 인쇄 미리보기 화면에서 두 손가락으로 확대(Pinch-out)하거나 공유 버튼을 눌러 **파일에 저장(PDF)** 가능.
  - **Android Chrome**: 인쇄 대화상자에서 프린터를 **PDF로 저장**으로 선택하여 로컬 저장 가능.

---

## 7. 합성 문서 테스트 결과

- **단위 테스트 (`npm test`)**: `synthetic-report.hwp` (16,384B, 3페이지) 및 `synthetic-report.hwpx` (10,509B, 4페이지) 로드, SVG 생성, `"로컬처리"` 검색(41건 및 좌표 반환), 빈/손상 파일 예외 처리 통과.
- **모바일 E2E 테스트 (`npm run test:e2e`)**: 390×844 iPhone Safari 에뮬레이션 뷰포트에서 파일 열기, 폭 맞춤(366px)↔확대(564px), 본문 검색(`1/41`) 및 SVG `<rect>` 하이라이트 41개 렌더링, A4 인쇄 DOM(3페이지) 생성 통과.

---

## 8. 지원하지 못하는 기능 (명시적 제한사항)

1. **문서 편집 및 HWP/HWPX 저장 UI**: 읽기·검색·인쇄 전용 뷰어로 격리 설계되어 편집 툴바 및 저장 기능은 제공하지 않습니다.
2. **대화상자 없는 무인(Silent) PDF 파일 직접 다운로드**: `@rhwp/core` WASM API는 `exportPdf()`를 노출하지 않으며, 클라이언트 JS에서 한글 폰트(10MB+)를 직접 임베딩해 PDF 바이너리를 생성하면 모바일 Safari 메모리 한계에 도달할 수 있어 브라우저 기본 인쇄 다이얼로그(`window.print()`) 기반 PDF 저장만 지원합니다.
3. **구형 HWP 3.0 및 특수 한컴 개체**: HWP 5.0 / HWPX 표준을 우선 지원하며, 구형 HWP 3.0·배포용 DRM 문서·일부 특수 차트/OLE/매크로 개체는 `@rhwp/core` 지원 범위를 따릅니다.
4. **원본 한컴 전용 폰트 완벽 일치**: 한컴바탕·함초롬 등 전용 폰트가 기기에 없으면 OS 기본 한글 폰트(`Apple SD Gothic Neo`, `Noto Sans KR` 등)로 대체되어 줄바꿈 위치가 원본과 미세하게 다를 수 있습니다.
