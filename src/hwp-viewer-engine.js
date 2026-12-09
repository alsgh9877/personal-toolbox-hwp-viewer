/**
 * Isolated HWP / HWPX Browser Local Engine Wrapper (@rhwp/core MIT)
 * - 100% client-side WebAssembly execution (zero external server uploads)
 * - Explicit WASM memory lifecycle management for iOS Safari & mobile browsers
 */

const DEFAULT_WASM_URL = new URL('../vendor/rhwp/rhwp_bg.wasm', import.meta.url).href;
const DEFAULT_MODULE_URL = new URL('../vendor/rhwp/rhwp.js', import.meta.url).href;

export class HwpEngineError extends Error {
  constructor(code, message, cause = null) {
    super(message);
    this.name = 'HwpEngineError';
    this.code = code;
    this.cause = cause;
  }
}

function installMeasureTextWidthHook() {
  if (typeof globalThis.measureTextWidth === 'function') {
    return;
  }
  let ctx = null;
  let lastFont = '';
  globalThis.measureTextWidth = (font, text) => {
    if (typeof document !== 'undefined') {
      if (!ctx) {
        const canvas = document.createElement('canvas');
        ctx = canvas.getContext('2d');
      }
      if (ctx) {
        if (font !== lastFont) {
          ctx.font = font;
          lastFont = font;
        }
        return ctx.measureText(text).width;
      }
    }
    // Deterministic fallback for non-DOM environments
    const match = String(font).match(/(\d+(?:\.\d+)?)px/);
    const size = match ? parseFloat(match[1]) : 14;
    let width = 0;
    for (const ch of text) {
      width += ch.charCodeAt(0) > 127 ? size * 0.95 : size * 0.52;
    }
    return width;
  };
}

export class HwpViewerEngine {
  constructor(options = {}) {
    this.wasmUrl = options.wasmUrl || DEFAULT_WASM_URL;
    this.moduleUrl = options.moduleUrl || DEFAULT_MODULE_URL;
    this.onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
    this._rhwp = null;
    this._initPromise = null;
    this._doc = null;
    this._fileName = '';
    this._pageTextCache = new Map();
    this._pageLayoutCache = new Map();
    this._pageInfoCache = new Map();
  }

  async init() {
    if (this._rhwp) return this._rhwp;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      installMeasureTextWidthHook();
      this._emitProgress('engine-loading', 10, 'HWP/HWPX 로컬 엔진 로드 중...');
      const mod = await import(/* @vite-ignore */ this.moduleUrl);
      const initFn = mod.default;

      let wasmInput = this.wasmUrl;
      if (typeof fetch === 'function' && typeof this.wasmUrl === 'string') {
        const resp = await fetch(this.wasmUrl);
        if (!resp.ok) {
          throw new HwpEngineError(
            'WASM_LOAD_FAILED',
            `WASM 바이너리를 불러오지 못했습니다 (HTTP ${resp.status}).`
          );
        }
        const contentLength = Number(resp.headers.get('content-length') || 0);
        if (resp.body && contentLength > 0 && this.onProgress) {
          const reader = resp.body.getReader();
          const chunks = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.byteLength;
            const pct = Math.min(90, 10 + Math.round((received / contentLength) * 80));
            this._emitProgress('wasm-downloading', pct, `로컬 엔진 다운로드 중 (${Math.round(received / 1024 / 1024)}MB)...`);
          }
          const combined = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.byteLength;
          }
          wasmInput = combined;
        } else {
          wasmInput = new Uint8Array(await resp.arrayBuffer());
        }
      }

      await initFn({ module_or_path: wasmInput });
      this._rhwp = mod;
      this._emitProgress('engine-ready', 100, '로컬 엔진 준비 완료');
      return mod;
    })().catch((err) => {
      this._initPromise = null;
      if (err instanceof HwpEngineError) throw err;
      throw new HwpEngineError('WASM_INIT_FAILED', `엔진 초기화 실패: ${err?.message || err}`, err);
    });

    return this._initPromise;
  }

  _emitProgress(stage, percent, message) {
    if (this.onProgress) {
      try {
        this.onProgress({ stage, percent, message });
      } catch {
        // Ignore callback errors
      }
    }
  }

  getVersion() {
    return this._rhwp?.version ? this._rhwp.version() : null;
  }

  async openBuffer(inputBuffer, fileName = 'document.hwp', options = {}) {
    await this.init();
    this.closeDocument();

    const bytes = inputBuffer instanceof Uint8Array
      ? inputBuffer
      : new Uint8Array(inputBuffer);

    if (!bytes || bytes.byteLength === 0) {
      throw new HwpEngineError('EMPTY_FILE', '빈 파일이거나 읽을 수 없는 데이터입니다.');
    }

    const { HwpDocument } = this._rhwp;
    try {
      this._doc = options.password
        ? HwpDocument.openWithPassword(bytes, String(options.password))
        : new HwpDocument(bytes);
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (/암호|password|encrypt/i.test(msg)) {
        throw new HwpEngineError(
          options.password ? 'INVALID_PASSWORD' : 'PASSWORD_REQUIRED',
          options.password ? '문서 암호가 올바르지 않습니다.' : '암호로 보호된 문서입니다. 암호를 입력해 주세요.',
          err
        );
      }
      throw new HwpEngineError(
        'PARSE_FAILED',
        `문서를 여는 중 오류가 발생했습니다: ${msg}`,
        err
      );
    }

    this._fileName = fileName;
    return this.getSummary();
  }

  getSummary() {
    this._ensureDoc();
    let info = {};
    try {
      info = JSON.parse(this._doc.getDocumentInfo());
    } catch {
      info = {};
    }
    const pageCount = this._doc.pageCount();
    return {
      fileName: this._fileName,
      pageCount,
      version: info.version || '',
      sectionCount: info.sectionCount || 1,
      encrypted: Boolean(info.encrypted),
      hwp3Variant: Boolean(info.hwp3Variant),
      fontsUsed: Array.isArray(info.fontsUsed) ? info.fontsUsed : [],
      fontSubstitutions: Array.isArray(info.fontSubstitutions) ? info.fontSubstitutions : [],
    };
  }

  getPageCount() {
    this._ensureDoc();
    return this._doc.pageCount();
  }

  getPageInfo(pageIndex) {
    this._ensureDoc();
    if (this._pageInfoCache.has(pageIndex)) {
      return this._pageInfoCache.get(pageIndex);
    }
    try {
      const parsed = JSON.parse(this._doc.getPageInfo(pageIndex));
      this._pageInfoCache.set(pageIndex, parsed);
      return parsed;
    } catch {
      return { pageIndex, pageNumber: pageIndex + 1, width: 793.7, height: 1122.5 };
    }
  }

  renderPageSvg(pageIndex) {
    this._ensureDoc();
    return this._doc.renderPageSvg(pageIndex);
  }

  getPageText(pageIndex) {
    this._ensureDoc();
    if (this._pageTextCache.has(pageIndex)) {
      return this._pageTextCache.get(pageIndex);
    }
    const text = this._doc.getPageText(pageIndex) || '';
    this._pageTextCache.set(pageIndex, text);
    return text;
  }

  getPageTextLayout(pageIndex) {
    this._ensureDoc();
    if (this._pageLayoutCache.has(pageIndex)) {
      return this._pageLayoutCache.get(pageIndex);
    }
    try {
      const layout = JSON.parse(this._doc.getPageTextLayout(pageIndex));
      this._pageLayoutCache.set(pageIndex, layout);
      return layout;
    } catch {
      return { runs: [] };
    }
  }

  /**
   * Search across all pages and return match coordinates for SVG overlay highlights.
   */
  searchText(query, { caseSensitive = false, maxMatches = 300 } = {}) {
    this._ensureDoc();
    const rawQuery = String(query || '').trim();
    if (!rawQuery) return [];

    const needle = caseSensitive ? rawQuery : rawQuery.toLowerCase();
    const pageCount = this.getPageCount();
    const matches = [];

    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      const pageText = this.getPageText(pageIndex);
      const haystackPage = caseSensitive ? pageText : pageText.toLowerCase();
      if (!haystackPage.includes(needle)) continue;

      const layout = this.getPageTextLayout(pageIndex);
      const runs = Array.isArray(layout?.runs) ? layout.runs : [];

      for (const run of runs) {
        const runText = String(run.text || '');
        if (!runText) continue;
        const haystackRun = caseSensitive ? runText : runText.toLowerCase();
        let searchFrom = 0;

        while (true) {
          const idx = haystackRun.indexOf(needle, searchFrom);
          if (idx === -1) break;

          const rect = this._computeRunSubstringRect(run, idx, rawQuery.length);
          const snippetStart = Math.max(0, idx - 16);
          const snippetEnd = Math.min(runText.length, idx + rawQuery.length + 24);
          const snippet = runText.slice(snippetStart, snippetEnd).trim();

          matches.push({
            id: matches.length,
            pageIndex,
            snippet,
            rect,
          });

          if (matches.length >= maxMatches) {
            return matches;
          }
          searchFrom = idx + Math.max(1, rawQuery.length);
        }
      }

      // Fallback if pageText matched across run boundaries
      if (!matches.some((m) => m.pageIndex === pageIndex)) {
        const idx = haystackPage.indexOf(needle);
        const snippet = pageText
          .slice(Math.max(0, idx - 16), Math.min(pageText.length, idx + rawQuery.length + 24))
          .replace(/\s+/g, ' ')
          .trim();
        matches.push({
          id: matches.length,
          pageIndex,
          snippet,
          rect: null,
        });
      }
    }

    return matches;
  }

  _computeRunSubstringRect(run, startChar, length) {
    const xBase = Number(run.x || 0);
    const yBase = Number(run.y || 0);
    const h = Math.max(12, Number(run.h || 14));
    const charX = Array.isArray(run.charX) ? run.charX : null;
    const textLen = Math.max(1, String(run.text || '').length);

    if (charX && charX.length > startChar) {
      const relStart = Number(charX[startChar] || 0);
      const endIdx = Math.min(charX.length - 1, startChar + length);
      let relEnd;
      if (startChar + length < charX.length) {
        relEnd = Number(charX[startChar + length] || relStart);
      } else {
        relEnd = Number(run.w || relStart + (Number(run.fontSize || 13) * 0.7 * length));
      }
      const w = Math.max(8, relEnd - relStart);
      return { x: xBase + relStart, y: yBase - 2, width: w, height: h + 4 };
    }

    const totalW = Number(run.w || 100);
    const avgCharW = totalW / textLen;
    return {
      x: xBase + startChar * avgCharW,
      y: yBase - 2,
      width: Math.max(8, length * avgCharW),
      height: h + 4,
    };
  }

  closeDocument() {
    this._pageTextCache.clear();
    this._pageLayoutCache.clear();
    this._pageInfoCache.clear();
    this._fileName = '';
    if (this._doc) {
      try {
        this._doc.free();
      } catch {
        // Ignore double-free
      }
      this._doc = null;
    }
  }

  dispose() {
    this.closeDocument();
  }

  _ensureDoc() {
    if (!this._doc) {
      throw new HwpEngineError('NO_DOCUMENT', '열려 있는 문서가 없습니다.');
    }
  }
}
