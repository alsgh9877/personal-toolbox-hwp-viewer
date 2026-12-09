import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HwpViewerEngine, HwpEngineError } from '../src/hwp-viewer-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Provide WASM bytes directly as URL/Buffer in Node.js by overriding fetch for file:// or passing wasmPath
const wasmBytes = fs.readFileSync(path.join(rootDir, 'vendor/rhwp/rhwp_bg.wasm'));

// Polyfill fetch for local file:// URL in Node.js 18
const origFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const urlStr = String(url);
  if (urlStr.startsWith('file://')) {
    const filePath = fileURLToPath(urlStr);
    const data = fs.readFileSync(filePath);
    return new Response(data, { status: 200 });
  }
  return origFetch(url, opts);
};

async function runTests() {
  const engine = new HwpViewerEngine();
  await engine.init();
  assert.equal(engine.getVersion(), '0.9.2', 'rhwp version should be 0.9.2');
  console.log('[PASS] Engine initialized (rhwp v' + engine.getVersion() + ')');

  // 1. Test synthetic HWP and HWPX
  for (const fileName of ['synthetic-report.hwp', 'synthetic-report.hwpx']) {
    const bytes = new Uint8Array(fs.readFileSync(path.join(rootDir, 'fixtures', fileName)));
    const summary = await engine.openBuffer(bytes, fileName);

    assert.equal(summary.fileName, fileName);
    assert.ok(summary.pageCount >= 2, `${fileName} should have >= 2 pages, got ${summary.pageCount}`);

    const svg0 = engine.renderPageSvg(0);
    assert.ok(svg0.includes('<svg') && svg0.includes('</svg>'), `${fileName} page 0 should render valid SVG`);

    const text0 = engine.getPageText(0);
    assert.ok(text0.includes('개인정보') || text0.includes('로컬처리'), `${fileName} page 0 text should contain expected Korean keywords`);

    const matches = engine.searchText('로컬처리');
    assert.ok(matches.length >= 2, `${fileName} search for "로컬처리" should find >= 2 matches, got ${matches.length}`);
    assert.ok(matches.some((m) => m.rect && m.rect.width > 0 && m.rect.height > 0), `${fileName} search matches should include bounding rect`);

    const missMatches = engine.searchText('존재하지않는키워드_XYZ');
    assert.equal(missMatches.length, 0, `${fileName} non-existent search should return 0 matches`);

    console.log(`[PASS] ${fileName}: ${summary.pageCount} pages, SVG=${svg0.length}B, search("로컬처리")=${matches.length} matches`);
  }

  // 2. Test empty buffer error handling
  await assert.rejects(
    () => engine.openBuffer(new Uint8Array(0), 'empty.hwp'),
    (err) => err instanceof HwpEngineError && err.code === 'EMPTY_FILE'
  );
  console.log('[PASS] Empty file error handling');

  // 3. Test corrupt buffer error handling
  await assert.rejects(
    () => engine.openBuffer(new Uint8Array([1, 2, 3, 4, 5]), 'corrupt.hwp'),
    (err) => err instanceof HwpEngineError && err.code === 'PARSE_FAILED'
  );
  console.log('[PASS] Corrupt file error handling');

  engine.dispose();
  console.log('\nAll unit tests passed!');
}

runTests().catch((err) => {
  console.error('Unit test failed:', err);
  process.exit(1);
});
