// Counts the pages of a PDF and cuts it into parts, on a thread of its own: a damaged file can keep this busy for minutes, and nobody else's lesson may wait for it.
import { parentPort, workerData } from 'node:worker_threads';
import { PDFDocument } from 'pdf-lib';

const { bytes, most, each } = workerData;
const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
const total = doc.getPageCount(), take = Math.min(total, most), parts = [];
for (let from = 0; from < take; from += each) {
  const to = Math.min(from + each, take);
  if (from === 0 && to === total) { parts.push({ from, bytes: null }); break; }
  const part = await PDFDocument.create();
  for (const p of await part.copyPages(doc, Array.from({ length: to - from }, (_, i) => from + i))) part.addPage(p);
  parts.push({ from, bytes: await part.save() });
}
parentPort.postMessage({ total, parts });
