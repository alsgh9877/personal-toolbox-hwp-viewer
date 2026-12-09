import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import init, { HwpDocument } from '../vendor/rhwp/rhwp.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

globalThis.measureTextWidth = (font, text) => {
  const match = String(font).match(/(\d+(?:\.\d+)?)px/);
  const size = match ? parseFloat(match[1]) : 14;
  let w = 0;
  for (const ch of text) {
    w += ch.charCodeAt(0) > 127 ? size * 0.95 : size * 0.52;
  }
  return w;
};

const wasmBytes = fs.readFileSync(path.join(rootDir, 'vendor/rhwp/rhwp_bg.wasm'));
await init({ module_or_path: wasmBytes });

const doc = HwpDocument.createEmpty();
doc.createBlankDocument();

// Helper to append paragraphs sequentially
let paraIdx = 0;
doc.insertText(0, 0, 0, 'Personal AI OS — 모바일 HWP/HWPX 문서 뷰어 테스트');
doc.applyCharFormat(0, 0, 0, 34, JSON.stringify({ bold: true, fontSizePt: 16 }));

const appendPara = (text, opts = null) => {
  const res = JSON.parse(doc.insertParagraph(0, paraIdx));
  paraIdx = res.paraIdx ?? (paraIdx + 1);
  if (text) {
    doc.insertText(0, paraIdx, 0, text);
    if (opts) {
      doc.applyCharFormat(0, paraIdx, 0, text.length, JSON.stringify(opts));
    }
  }
  return paraIdx;
};

appendPara('1. 개인정보 보호 및 브라우저 로컬 처리 원칙', { bold: true, fontSizePt: 13 });
appendPara('본 문서는 Personal Toolbox 모바일 HWP/HWPX 뷰어 모듈의 동작을 검증하기 위해 생성된 합성 테스트 문서입니다. 모든 파싱과 렌더링은 외부 서버 전송 없이 브라우저 내부 WebAssembly(rhwp) 엔진에서 100% 로컬 처리됩니다.');
appendPara('검색 테스트 키워드: 로컬처리, 개인정보보호, 모바일뷰어, PDF출력.');

appendPara('2. 호환성 및 기능 검증 요약표', { bold: true, fontSizePt: 13 });
const tblPara = appendPara('');
const tbl = JSON.parse(doc.createTable(0, tblPara, 0, 4, 2));
const cells = [
  ['검증 항목', '테스트 기준'],
  ['문서 포맷', 'HWP 5.0 바이너리 및 HWPX(OWPML) 동시 지원'],
  ['모바일 호환', 'iPhone Safari 및 Android Chrome 터치/줌 대응'],
  ['PDF 출력', '브라우저 로컬 인쇄(@media print SVG) 기반 PDF 저장'],
];
cells.forEach(([left, right], r) => {
  doc.insertTextInCell(0, tbl.paraIdx, tbl.controlIdx, r * 2, 0, 0, left);
  doc.insertTextInCell(0, tbl.paraIdx, tbl.controlIdx, r * 2 + 1, 0, 0, right);
});

appendPara('3. 다중 페이지 스크롤 및 검색 점프 테스트', { bold: true, fontSizePt: 13 });
for (let i = 1; i <= 40; i++) {
  appendPara(`[문단 ${String(i).padStart(2, '0')}] 모바일 브라우저 환경에서 확대·축소, 페이지 가상화 렌더링, 본문 검색 하이라이트 및 인쇄용 PDF 변환 기능을 검증합니다. (키워드: 로컬처리)`);
}

const hwpBytes = doc.exportHwp();
const hwpxBytes = doc.exportHwpx();
doc.free();

const fixturesDir = path.join(rootDir, 'fixtures');
fs.mkdirSync(fixturesDir, { recursive: true });
fs.writeFileSync(path.join(fixturesDir, 'synthetic-report.hwp'), hwpBytes);
fs.writeFileSync(path.join(fixturesDir, 'synthetic-report.hwpx'), hwpxBytes);

console.log('Generated fixtures:');
console.log(' - synthetic-report.hwp:', hwpBytes.length, 'bytes');
console.log(' - synthetic-report.hwpx:', hwpxBytes.length, 'bytes');
