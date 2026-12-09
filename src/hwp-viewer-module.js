import { HwpViewerEngine, HwpEngineError } from './hwp-viewer-engine.js';

const STYLE_ID = 'pthv-isolated-styles';
const PRINT_ROOT_ID = 'pthv-print-root';

const CSS_TEXT = `
.pthv-root {
  --pthv-bg: #f1f5f9;
  --pthv-surface: #ffffff;
  --pthv-border: #e2e8f0;
  --pthv-text: #0f172a;
  --pthv-muted: #64748b;
  --pthv-accent: #2563eb;
  --pthv-accent-soft: #eff6ff;
  --pthv-highlight: rgba(250, 204, 21, 0.45);
  --pthv-highlight-active: rgba(249, 115, 22, 0.55);
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 420px;
  background: var(--pthv-bg);
  color: var(--pthv-text);
  font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
  box-sizing: border-box;
  overflow: hidden;
  -webkit-tap-highlight-color: transparent;
}
.pthv-root *, .pthv-root *::before, .pthv-root *::after {
  box-sizing: border-box;
}
.pthv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: max(8px, env(safe-area-inset-top)) 12px 8px;
  background: var(--pthv-surface);
  border-bottom: 1px solid var(--pthv-border);
  flex-shrink: 0;
  z-index: 10;
}
.pthv-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.pthv-title {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pthv-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: #ecfdf5;
  color: #047857;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}
.pthv-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.pthv-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--pthv-border);
  border-radius: 10px;
  background: var(--pthv-surface);
  color: var(--pthv-text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
}
.pthv-btn:active {
  background: #e2e8f0;
}
.pthv-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.pthv-btn-primary {
  background: var(--pthv-accent);
  border-color: var(--pthv-accent);
  color: #ffffff;
}
.pthv-btn-primary:active {
  background: #1d4ed8;
}
.pthv-search-bar {
  display: none;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--pthv-surface);
  border-bottom: 1px solid var(--pthv-border);
  flex-shrink: 0;
}
.pthv-search-bar.is-open {
  display: flex;
}
.pthv-search-input {
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--pthv-border);
  border-radius: 10px;
  font-size: 16px; /* Prevents iOS Safari auto-zoom on focus */
  color: var(--pthv-text);
  background: #f8fafc;
}
.pthv-search-count {
  font-size: 12px;
  color: var(--pthv-muted);
  white-space: nowrap;
  min-width: 44px;
  text-align: center;
}
.pthv-viewport {
  flex: 1;
  overflow: auto;
  -webkit-overflow-scrolling: touch;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  position: relative;
  touch-action: pan-x pan-y;
}
.pthv-empty {
  margin: auto;
  max-width: 360px;
  width: 100%;
  padding: 28px 20px;
  background: var(--pthv-surface);
  border: 2px dashed #cbd5e1;
  border-radius: 16px;
  text-align: center;
}
.pthv-empty.is-dragover {
  border-color: var(--pthv-accent);
  background: var(--pthv-accent-soft);
}
.pthv-empty-title {
  font-size: 16px;
  font-weight: 700;
  margin: 0 0 8px;
}
.pthv-empty-desc {
  font-size: 13px;
  color: var(--pthv-muted);
  line-height: 1.5;
  margin: 0 0 16px;
}
.pthv-page-slot {
  position: relative;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
  transform-origin: top center;
}
.pthv-page-slot svg.pthv-page-svg {
  display: block;
  width: 100%;
  height: 100%;
}
.pthv-highlight-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.pthv-page-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--pthv-muted);
  font-size: 13px;
  background: #f8fafc;
}
.pthv-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px max(8px, env(safe-area-inset-bottom));
  background: var(--pthv-surface);
  border-top: 1px solid var(--pthv-border);
  flex-shrink: 0;
  z-index: 10;
}
.pthv-footer-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.pthv-page-label, .pthv-zoom-label {
  font-size: 13px;
  font-weight: 600;
  min-width: 52px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.pthv-status-toast {
  position: absolute;
  left: 50%;
  bottom: 68px;
  transform: translateX(-50%);
  max-width: calc(100% - 32px);
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.9);
  color: #ffffff;
  font-size: 13px;
  text-align: center;
  z-index: 30;
  pointer-events: none;
}
.pthv-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 40;
}
.pthv-modal {
  width: 100%;
  max-width: 340px;
  background: var(--pthv-surface);
  border-radius: 14px;
  padding: 18px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.2);
}
.pthv-modal h3 {
  margin: 0 0 8px;
  font-size: 16px;
}
.pthv-modal p {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--pthv-muted);
}
.pthv-modal input {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--pthv-border);
  border-radius: 10px;
  font-size: 16px;
  margin-bottom: 12px;
}
.pthv-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
#${PRINT_ROOT_ID} {
  display: none;
}
@media print {
  @page {
    size: A4 portrait;
    margin: 0;
  }
  body > *:not(#${PRINT_ROOT_ID}) {
    display: none !important;
  }
  #${PRINT_ROOT_ID} {
    display: block !important;
    width: 100%;
    background: #ffffff;
  }
  #${PRINT_ROOT_ID} .pthv-print-page {
    width: 210mm;
    min-height: 297mm;
    page-break-after: always;
    break-after: page;
    display: flex;
    align-items: flex-start;
    justify-content: center;
  }
  #${PRINT_ROOT_ID} .pthv-print-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  #${PRINT_ROOT_ID} svg {
    width: 100% !important;
    height: auto !important;
    display: block;
  }
}
`;

function injectStylesOnce() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS_TEXT;
  document.head.appendChild(style);
}

export class PersonalHwpViewer {
  constructor(container, options = {}) {
    if (!container) {
      throw new Error('PersonalHwpViewer: container element is required.');
    }
    injectStylesOnce();

    this.container = container;
    this.options = options;
    this.engine = new HwpViewerEngine({
      wasmUrl: options.wasmUrl,
      moduleUrl: options.moduleUrl,
      onProgress: (p) => this._handleEngineProgress(p),
    });

    this._summary = null;
    this._currentPage = 0;
    this._zoomMode = 'fit-width'; // 'fit-width' | 'custom'
    this._zoomScale = 1.0;
    this._pageSlots = [];
    this._renderedPages = new Set();
    this._observer = null;
    this._matches = [];
    this._activeMatchIdx = -1;
    this._lastBuffer = null;
    this._lastFileName = '';
    this._toastTimer = null;
    this._maxLiveSvgPages = options.maxLiveSvgPages || 15;

    this._renderShell();
    this._bindEvents();

    if (typeof options.onReady === 'function') {
      options.onReady(this);
    }
  }

  _renderShell() {
    this.container.innerHTML = '';
    this.root = document.createElement('div');
    this.root.className = 'pthv-root';
    this.root.innerHTML = `
      <header class="pthv-header">
        <div class="pthv-title-group">
          <span class="pthv-title" data-role="title">HWP / HWPX 뷰어</span>
          <span class="pthv-badge" title="문서는 외부 서버로 전송되지 않고 브라우저 내에서만 처리됩니다">로컬 처리</span>
        </div>
        <div class="pthv-actions">
          <input type="file" accept=".hwp,.hwpx,application/x-hwp,application/haansofthwp,application/vnd.hancom.hwpx" data-role="file-input" hidden />
          <button type="button" class="pthv-btn" data-action="open" aria-label="문서 열기">열기</button>
          <button type="button" class="pthv-btn" data-action="toggle-search" aria-label="문서 검색" disabled>검색</button>
          <button type="button" class="pthv-btn" data-action="print" aria-label="PDF 인쇄 및 저장" disabled>PDF</button>
          ${typeof this.options.onClose === 'function' ? '<button type="button" class="pthv-btn" data-action="close" aria-label="닫기">닫기</button>' : ''}
        </div>
      </header>

      <div class="pthv-search-bar" data-role="search-bar">
        <input type="search" class="pthv-search-input" data-role="search-input" placeholder="문서 내 검색..." autocomplete="off" />
        <span class="pthv-search-count" data-role="search-count">0/0</span>
        <button type="button" class="pthv-btn" data-action="search-prev" aria-label="이전 결과">▲</button>
        <button type="button" class="pthv-btn" data-action="search-next" aria-label="다음 결과">▼</button>
        <button type="button" class="pthv-btn" data-action="search-close" aria-label="검색 닫기">✕</button>
      </div>

      <main class="pthv-viewport" data-role="viewport">
        <div class="pthv-empty" data-role="empty">
          <p class="pthv-empty-title">HWP · HWPX 모바일 로컬 뷰어</p>
          <p class="pthv-empty-desc">
            파일을 선택하거나 끌어다 놓으세요.<br />
            외부 서버 업로드 없이 브라우저에서 직접 열람합니다.
          </p>
          <button type="button" class="pthv-btn pthv-btn-primary" data-action="open-empty">파일 선택 (.hwp / .hwpx)</button>
        </div>
      </main>

      <footer class="pthv-footer">
        <div class="pthv-footer-group">
          <button type="button" class="pthv-btn" data-action="prev-page" aria-label="이전 페이지" disabled>◀</button>
          <span class="pthv-page-label" data-role="page-label">- / -</span>
          <button type="button" class="pthv-btn" data-action="next-page" aria-label="다음 페이지" disabled>▶</button>
        </div>
        <div class="pthv-footer-group">
          <button type="button" class="pthv-btn" data-action="zoom-out" aria-label="축소" disabled>−</button>
          <button type="button" class="pthv-btn" data-action="zoom-fit" aria-label="폭 맞춤" disabled>
            <span class="pthv-zoom-label" data-role="zoom-label">폭 맞춤</span>
          </button>
          <button type="button" class="pthv-btn" data-action="zoom-in" aria-label="확대" disabled>+</button>
        </div>
      </footer>
    `;
    this.container.appendChild(this.root);

    this.els = {
      title: this.root.querySelector('[data-role="title"]'),
      fileInput: this.root.querySelector('[data-role="file-input"]'),
      searchBar: this.root.querySelector('[data-role="search-bar"]'),
      searchInput: this.root.querySelector('[data-role="search-input"]'),
      searchCount: this.root.querySelector('[data-role="search-count"]'),
      viewport: this.root.querySelector('[data-role="viewport"]'),
      empty: this.root.querySelector('[data-role="empty"]'),
      pageLabel: this.root.querySelector('[data-role="page-label"]'),
      zoomLabel: this.root.querySelector('[data-role="zoom-label"]'),
      btnSearch: this.root.querySelector('[data-action="toggle-search"]'),
      btnPrint: this.root.querySelector('[data-action="print"]'),
      btnPrevPage: this.root.querySelector('[data-action="prev-page"]'),
      btnNextPage: this.root.querySelector('[data-action="next-page"]'),
      btnZoomOut: this.root.querySelector('[data-action="zoom-out"]'),
      btnZoomFit: this.root.querySelector('[data-action="zoom-fit"]'),
      btnZoomIn: this.root.querySelector('[data-action="zoom-in"]'),
    };
  }

  _bindEvents() {
    this._onClick = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'open' || action === 'open-empty') {
        this.els.fileInput.value = '';
        this.els.fileInput.click();
      } else if (action === 'toggle-search') {
        this.toggleSearch();
      } else if (action === 'search-close') {
        this.toggleSearch(false);
      } else if (action === 'search-prev') {
        this.stepSearch(-1);
      } else if (action === 'search-next') {
        this.stepSearch(1);
      } else if (action === 'print') {
        this.printToPdf();
      } else if (action === 'prev-page') {
        this.goToPage(this._currentPage - 1);
      } else if (action === 'next-page') {
        this.goToPage(this._currentPage + 1);
      } else if (action === 'zoom-in') {
        this.setZoom(this._getEffectiveScale() + 0.25);
      } else if (action === 'zoom-out') {
        this.setZoom(this._getEffectiveScale() - 0.25);
      } else if (action === 'zoom-fit') {
        this.setFitWidth();
      } else if (action === 'close' && typeof this.options.onClose === 'function') {
        this.options.onClose();
      }
    };
    this.root.addEventListener('click', this._onClick);

    this._onFileChange = async (e) => {
      const file = e.target.files?.[0];
      if (file) await this.openFile(file);
    };
    this.els.fileInput.addEventListener('change', this._onFileChange);

    // Search input
    this._onSearchInput = () => {
      this.search(this.els.searchInput.value);
    };
    this._onSearchKeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.stepSearch(e.shiftKey ? -1 : 1);
      }
    };
    this.els.searchInput.addEventListener('input', this._onSearchInput);
    this.els.searchInput.addEventListener('keydown', this._onSearchKeydown);

    // Drag & Drop
    this._onDragOver = (e) => {
      e.preventDefault();
      this.els.empty?.classList.add('is-dragover');
    };
    this._onDragLeave = () => {
      this.els.empty?.classList.remove('is-dragover');
    };
    this._onDrop = async (e) => {
      e.preventDefault();
      this.els.empty?.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) await this.openFile(file);
    };
    this.els.viewport.addEventListener('dragover', this._onDragOver);
    this.els.viewport.addEventListener('dragleave', this._onDragLeave);
    this.els.viewport.addEventListener('drop', this._onDrop);

    // Responsive fit-width on resize / orientationchange
    this._onResize = () => {
      if (this._summary && this._zoomMode === 'fit-width') {
        this._applyZoomToSlots();
      }
    };
    window.addEventListener('resize', this._onResize);

    // Mobile 2-finger pinch-to-zoom
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    this._onTouchStart = (e) => {
      if (e.touches.length === 2 && this._summary) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartScale = this._getEffectiveScale();
      }
    };
    this._onTouchMove = (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0 && this._summary) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const nextScale = pinchStartScale * (dist / pinchStartDist);
        this.setZoom(nextScale);
      }
    };
    this._onTouchEnd = () => {
      pinchStartDist = 0;
    };
    this.els.viewport.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.els.viewport.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.els.viewport.addEventListener('touchend', this._onTouchEnd, { passive: true });
  }

  _handleEngineProgress({ message }) {
    if (message) this.showToast(message, 2500);
  }

  async openFile(file) {
    const buffer = await file.arrayBuffer();
    return this.openBuffer(new Uint8Array(buffer), file.name);
  }

  async openBuffer(uint8Array, fileName = 'document.hwp', options = {}) {
    this._lastBuffer = uint8Array;
    this._lastFileName = fileName;
    this.showToast(`"${fileName}" 여는 중...`, 10000);

    try {
      const summary = await this.engine.openBuffer(uint8Array, fileName, options);
      this._summary = summary;
      this._currentPage = 0;
      this._matches = [];
      this._activeMatchIdx = -1;
      this.els.searchInput.value = '';
      this.els.searchCount.textContent = '0/0';
      this.els.title.textContent = fileName;
      this._enableControls(true);
      this._buildPageSlots();
      this.showToast(`${summary.pageCount}페이지 로드 완료`, 2000);

      if (typeof this.options.onDocumentLoaded === 'function') {
        this.options.onDocumentLoaded(summary);
      }
      return summary;
    } catch (err) {
      if (err instanceof HwpEngineError && (err.code === 'PASSWORD_REQUIRED' || err.code === 'INVALID_PASSWORD')) {
        this._promptPassword(err.message);
        return null;
      }
      this.showToast(err?.message || '문서를 열 수 없습니다.', 4000);
      if (typeof this.options.onError === 'function') {
        this.options.onError(err);
      }
      throw err;
    }
  }

  _promptPassword(message) {
    const backdrop = document.createElement('div');
    backdrop.className = 'pthv-modal-backdrop';
    backdrop.innerHTML = `
      <form class="pthv-modal">
        <h3>문서 암호 입력</h3>
        <p>${message}</p>
        <input type="password" placeholder="암호를 입력하세요" required autofocus />
        <div class="pthv-modal-actions">
          <button type="button" class="pthv-btn" data-modal="cancel">취소</button>
          <button type="submit" class="pthv-btn pthv-btn-primary">확인</button>
        </div>
      </form>
    `;
    const form = backdrop.querySelector('form');
    const input = backdrop.querySelector('input');
    backdrop.querySelector('[data-modal="cancel"]').addEventListener('click', () => backdrop.remove());
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = input.value;
      backdrop.remove();
      if (this._lastBuffer) {
        await this.openBuffer(this._lastBuffer, this._lastFileName, { password: pw });
      }
    });
    this.root.appendChild(backdrop);
  }

  _enableControls(enabled) {
    this.els.btnSearch.disabled = !enabled;
    this.els.btnPrint.disabled = !enabled;
    this.els.btnPrevPage.disabled = !enabled;
    this.els.btnNextPage.disabled = !enabled;
    this.els.btnZoomOut.disabled = !enabled;
    this.els.btnZoomFit.disabled = !enabled;
    this.els.btnZoomIn.disabled = !enabled;
  }

  _buildPageSlots() {
    if (this._observer) {
      this._observer.disconnect();
      this._observer = null;
    }
    this._pageSlots = [];
    this._renderedPages.clear();
    this.els.viewport.innerHTML = '';

    const count = this._summary.pageCount;
    for (let i = 0; i < count; i++) {
      const info = this.engine.getPageInfo(i);
      const slot = document.createElement('div');
      slot.className = 'pthv-page-slot';
      slot.dataset.pageIndex = String(i);
      slot.dataset.baseWidth = String(info.width || 793.7);
      slot.dataset.baseHeight = String(info.height || 1122.5);
      slot.innerHTML = `<div class="pthv-page-placeholder">${i + 1}페이지 렌더링 대기 중...</div>`;
      this.els.viewport.appendChild(slot);
      this._pageSlots.push(slot);
    }

    this._applyZoomToSlots();
    this._setupIntersectionObserver();
    // Eagerly render page 0 so first screen is immediate
    if (count > 0) {
      this._renderPageSlot(0);
      this._updatePageLabel(0);
    }
  }

  _setupIntersectionObserver() {
    if (typeof IntersectionObserver === 'undefined') {
      this._pageSlots.forEach((_, i) => this._renderPageSlot(i));
      return;
    }
    this._observer = new IntersectionObserver(
      (entries) => {
        let topVisibleIdx = null;
        for (const entry of entries) {
          const idx = Number(entry.target.dataset.pageIndex);
          if (entry.isIntersecting) {
            this._renderPageSlot(idx);
            if (idx + 1 < this._pageSlots.length) this._renderPageSlot(idx + 1);
            if (topVisibleIdx === null || idx < topVisibleIdx) {
              topVisibleIdx = idx;
            }
          }
        }
        if (topVisibleIdx !== null) {
          this._updatePageLabel(topVisibleIdx);
          this._pruneFarPages(topVisibleIdx);
        }
      },
      {
        root: this.els.viewport,
        rootMargin: '300px 0px',
        threshold: 0.1,
      }
    );
    for (const slot of this._pageSlots) {
      this._observer.observe(slot);
    }
  }

  _renderPageSlot(pageIndex) {
    const slot = this._pageSlots[pageIndex];
    if (!slot || this._renderedPages.has(pageIndex)) return;

    const svgText = this.engine.renderPageSvg(pageIndex);
    slot.innerHTML = '';

    const svgWrapper = document.createElement('div');
    svgWrapper.style.width = '100%';
    svgWrapper.style.height = '100%';
    svgWrapper.innerHTML = svgText;
    const svgEl = svgWrapper.querySelector('svg');
    if (svgEl) {
      svgEl.classList.add('pthv-page-svg');
      svgEl.removeAttribute('width');
      svgEl.removeAttribute('height');
    }
    slot.appendChild(svgWrapper);

    // Add transparent SVG highlight overlay for search matches
    const w = Number(slot.dataset.baseWidth || 793.7);
    const h = Number(slot.dataset.baseHeight || 1122.5);
    const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    overlay.setAttribute('class', 'pthv-highlight-layer');
    overlay.setAttribute('viewBox', `0 0 ${w} ${h}`);
    slot.appendChild(overlay);

    this._renderedPages.add(pageIndex);
    this._renderHighlightsForPage(pageIndex);
  }

  /**
   * Release offscreen SVG DOM nodes on large documents to protect iOS Safari RAM.
   */
  _pruneFarPages(centerIdx) {
    if (this._renderedPages.size <= this._maxLiveSvgPages) return;
    for (const idx of Array.from(this._renderedPages)) {
      if (Math.abs(idx - centerIdx) > 5) {
        const slot = this._pageSlots[idx];
        if (slot) {
          slot.innerHTML = `<div class="pthv-page-placeholder">${idx + 1}페이지</div>`;
          this._renderedPages.delete(idx);
        }
      }
    }
  }

  _getEffectiveScale() {
    if (this._zoomMode === 'fit-width' && this._pageSlots.length > 0) {
      const baseW = Number(this._pageSlots[0].dataset.baseWidth || 793.7);
      const availW = Math.max(240, (this.els.viewport.clientWidth || 360) - 24);
      return Math.min(2.5, Math.max(0.35, availW / baseW));
    }
    return this._zoomScale;
  }

  _applyZoomToSlots() {
    const scale = this._getEffectiveScale();
    for (const slot of this._pageSlots) {
      const w = Number(slot.dataset.baseWidth || 793.7);
      const h = Number(slot.dataset.baseHeight || 1122.5);
      slot.style.width = `${Math.round(w * scale)}px`;
      slot.style.height = `${Math.round(h * scale)}px`;
    }
    this.els.zoomLabel.textContent = this._zoomMode === 'fit-width'
      ? `폭 맞춤 (${Math.round(scale * 100)}%)`
      : `${Math.round(scale * 100)}%`;
  }

  setZoom(scale) {
    this._zoomMode = 'custom';
    this._zoomScale = Math.min(2.5, Math.max(0.4, Number(scale) || 1));
    this._applyZoomToSlots();
  }

  setFitWidth() {
    this._zoomMode = 'fit-width';
    this._applyZoomToSlots();
  }

  goToPage(pageIndex) {
    if (!this._summary) return;
    const clamped = Math.max(0, Math.min(this._summary.pageCount - 1, pageIndex));
    const slot = this._pageSlots[clamped];
    if (!slot) return;
    this._renderPageSlot(clamped);
    slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this._updatePageLabel(clamped);
  }

  _updatePageLabel(pageIndex) {
    this._currentPage = pageIndex;
    const total = this._summary ? this._summary.pageCount : 0;
    this.els.pageLabel.textContent = total > 0 ? `${pageIndex + 1} / ${total}` : '- / -';
    this.els.btnPrevPage.disabled = pageIndex <= 0;
    this.els.btnNextPage.disabled = pageIndex >= total - 1;
    if (typeof this.options.onPageChange === 'function') {
      this.options.onPageChange(pageIndex, total);
    }
  }

  toggleSearch(forceState) {
    const open = typeof forceState === 'boolean'
      ? forceState
      : !this.els.searchBar.classList.contains('is-open');
    this.els.searchBar.classList.toggle('is-open', open);
    if (open) {
      this.els.searchInput.focus();
    } else {
      this._matches = [];
      this._activeMatchIdx = -1;
      this.els.searchCount.textContent = '0/0';
      this._clearAllHighlights();
    }
  }

  search(query) {
    if (!this._summary) return [];
    this._matches = this.engine.searchText(query);
    this._activeMatchIdx = this._matches.length > 0 ? 0 : -1;
    this.els.searchCount.textContent = this._matches.length > 0
      ? `1/${this._matches.length}`
      : '0/0';
    this._refreshVisibleHighlights();
    if (this._activeMatchIdx >= 0) {
      this._scrollToMatch(this._matches[0]);
    }
    return this._matches;
  }

  stepSearch(delta) {
    if (this._matches.length === 0) return;
    this._activeMatchIdx = (this._activeMatchIdx + delta + this._matches.length) % this._matches.length;
    this.els.searchCount.textContent = `${this._activeMatchIdx + 1}/${this._matches.length}`;
    this._refreshVisibleHighlights();
    this._scrollToMatch(this._matches[this._activeMatchIdx]);
  }

  _scrollToMatch(match) {
    this._renderPageSlot(match.pageIndex);
    const slot = this._pageSlots[match.pageIndex];
    if (!slot) return;
    if (match.rect) {
      const scale = this._getEffectiveScale();
      const targetTop = slot.offsetTop + Math.max(0, match.rect.y * scale - 80);
      this.els.viewport.scrollTo({ top: targetTop, behavior: 'smooth' });
    } else {
      slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    this._updatePageLabel(match.pageIndex);
  }

  _refreshVisibleHighlights() {
    for (const idx of this._renderedPages) {
      this._renderHighlightsForPage(idx);
    }
  }

  _clearAllHighlights() {
    for (const slot of this._pageSlots) {
      const overlay = slot.querySelector('.pthv-highlight-layer');
      if (overlay) overlay.innerHTML = '';
    }
  }

  _renderHighlightsForPage(pageIndex) {
    const slot = this._pageSlots[pageIndex];
    if (!slot) return;
    const overlay = slot.querySelector('.pthv-highlight-layer');
    if (!overlay) return;
    overlay.innerHTML = '';

    const pageMatches = this._matches.filter((m) => m.pageIndex === pageIndex && m.rect);
    for (const m of pageMatches) {
      const isActive = this._matches[this._activeMatchIdx]?.id === m.id;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(m.rect.x));
      rect.setAttribute('y', String(m.rect.y));
      rect.setAttribute('width', String(m.rect.width));
      rect.setAttribute('height', String(m.rect.height));
      rect.setAttribute('rx', '2');
      rect.setAttribute('fill', isActive ? 'rgba(249, 115, 22, 0.45)' : 'rgba(250, 204, 21, 0.45)');
      if (isActive) {
        rect.setAttribute('stroke', '#ea580c');
        rect.setAttribute('stroke-width', '1.5');
      }
      overlay.appendChild(rect);
    }
  }

  /**
   * Prepare print-only SVG pages in DOM and trigger browser Print / Save as PDF.
   */
  preparePrintPages() {
    if (!this._summary) return null;
    let printRoot = document.getElementById(PRINT_ROOT_ID);
    if (printRoot) printRoot.remove();

    printRoot = document.createElement('div');
    printRoot.id = PRINT_ROOT_ID;

    const count = this._summary.pageCount;
    for (let i = 0; i < count; i++) {
      const pageDiv = document.createElement('div');
      pageDiv.className = 'pthv-print-page';
      pageDiv.innerHTML = this.engine.renderPageSvg(i);
      printRoot.appendChild(pageDiv);
    }
    document.body.appendChild(printRoot);
    return printRoot;
  }

  printToPdf() {
    if (!this._summary) return;
    const printRoot = this.preparePrintPages();
    const cleanup = () => {
      printRoot?.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    this.showToast('인쇄 대화상자에서 "PDF로 저장"을 선택하세요.', 3000);
    window.print();
  }

  showToast(message, durationMs = 2500) {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    let toast = this.root.querySelector('.pthv-status-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'pthv-status-toast';
      this.root.appendChild(toast);
    }
    toast.textContent = message;
    this._toastTimer = setTimeout(() => {
      toast.remove();
    }, durationMs);
  }

  destroy() {
    if (this._observer) this._observer.disconnect();
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.root.removeEventListener('click', this._onClick);
    this.els.fileInput.removeEventListener('change', this._onFileChange);
    this.els.searchInput.removeEventListener('input', this._onSearchInput);
    this.els.searchInput.removeEventListener('keydown', this._onSearchKeydown);
    this.els.viewport.removeEventListener('dragover', this._onDragOver);
    this.els.viewport.removeEventListener('dragleave', this._onDragLeave);
    this.els.viewport.removeEventListener('drop', this._onDrop);
    this.els.viewport.removeEventListener('touchstart', this._onTouchStart);
    this.els.viewport.removeEventListener('touchmove', this._onTouchMove);
    this.els.viewport.removeEventListener('touchend', this._onTouchEnd);
    window.removeEventListener('resize', this._onResize);
    document.getElementById(PRINT_ROOT_ID)?.remove();
    this.engine.dispose();
    this.container.innerHTML = '';
  }
}

export function mountHwpViewer(container, options = {}) {
  return new PersonalHwpViewer(container, options);
}
