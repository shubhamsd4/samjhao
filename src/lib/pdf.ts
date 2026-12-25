import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Box } from '../../shared/types.ts';
pdfjs.GlobalWorkerOptions.workerSrc = worker;

/** The learner's own PDFs. They are drawn from the file on their computer when it's still here, and from our server after a reload. */
export class Files {
  lesson = '';
  private docs = new Map<string, Promise<pdfjs.PDFDocumentProxy>>();
  private sheets = new Map<string, Promise<HTMLCanvasElement>>();
  constructor(private local: File[]) {}
  private doc(source: string) {
    let d = this.docs.get(source);
    if (!d) {
      const file = this.local[Number(source.slice(1)) - 1];
      d = (async () => pdfjs.getDocument(file ? { data: await file.arrayBuffer() } : { url: `/api/lessons/${this.lesson}/files/${source}` }).promise)();
      d.catch(() => this.docs.delete(source));
      this.docs.set(source, d);
    }
    return d;
  }
  /** One whole page, sharp enough to enlarge a part of it. */
  sheet(source: string, page: number, width = 2400): Promise<HTMLCanvasElement> {
    const key = `${source}/${page}/${width}`;
    let s = this.sheets.get(key);
    if (!s) {
      s = (async () => {
        const p = await (await this.doc(source)).getPage(page), scale = width / p.getViewport({ scale: 1 }).width, viewport = p.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
        await p.render({ canvas, viewport }).promise;
        return canvas;
      })();
      s.catch(() => this.sheets.delete(key));
      this.sheets.set(key, s);
      if (this.sheets.size > 8) this.sheets.delete(this.sheets.keys().next().value!);
    }
    return s;
  }
  close() { this.docs.forEach((d) => d.then((x) => x.loadingTask.destroy(), () => {})); this.docs.clear(); this.sheets.clear(); }
}

export function paint(to: HTMLCanvasElement, sheet: HTMLCanvasElement, [x1, y1, x2, y2]: Box, width: number) {
  const ratio = Math.min(devicePixelRatio || 1, 2), w = (x2 - x1) * sheet.width, h = (y2 - y1) * sheet.height;
  to.width = Math.round(width * ratio); to.height = Math.round((width * ratio * h) / w);
  const c = to.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  c.drawImage(sheet, x1 * sheet.width, y1 * sheet.height, w, h, 0, 0, to.width, to.height);
}
