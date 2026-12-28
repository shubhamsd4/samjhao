/** One picture of the video. YouTube lets no page read its player, so the browser is asked, once, to share this tab. Everything but the video is cut away here, before anything is sent. */
const WIDEST = 1280, LARGEST = 440_000;
export const canSee = () => typeof window !== 'undefined' && 'CropTarget' in window && !!navigator.mediaDevices?.getDisplayMedia;
/** Where an element lies in a picture of the whole tab. */
export const cropOf = (r: { left: number; top: number; width: number; height: number }, page: { w: number; h: number }, picture: { w: number; h: number }) => {
  const k = picture.w / page.w, l = Math.max(0, r.left), t = Math.max(0, r.top);
  return { x: Math.round(l * k), y: Math.round(t * k), w: Math.round((Math.min(page.w, r.left + r.width) - l) * k), h: Math.round((Math.min(page.h, r.top + r.height) - t) * k) };
};

export class Screen {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private closed = false;
  get live() { return this.stream?.getVideoTracks()[0]?.readyState === 'live'; }

  private async open() {
    this.stop();
    const me = `samjhao-${Math.random().toString(36).slice(2)}`, media = navigator.mediaDevices as MediaDevices & { setCaptureHandleConfig?(x: object): void };
    media.setCaptureHandleConfig?.({ handle: me, permittedOrigins: [location.origin] });
    const stream = await media.getDisplayMedia({ video: { displaySurface: 'browser' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' } as DisplayMediaStreamOptions), track = stream.getVideoTracks()[0] as MediaStreamTrack & { getCaptureHandle?(): { handle?: string } | null };
    const drop = (why: string) => { stream.getTracks().forEach((t) => t.stop()); return new Error(why); };
    if (this.closed) throw drop('closed');
    // Another tab or a whole window was picked. Nothing of it is looked at.
    if (track.getSettings().displaySurface !== 'browser' || (track.getCaptureHandle && track.getCaptureHandle()?.handle !== me)) throw drop('not this tab');
    const video = document.createElement('video');
    Object.assign(video, { srcObject: stream, muted: true, playsInline: true });
    this.stream = stream; this.video = video;
    await video.play();
    // The browser puts a bar above the page now, and everything moves.
    await new Promise((r) => setTimeout(r, 700));
  }
  /** The picture of that element as a JPEG in base64. */
  async shot(el: HTMLElement): Promise<string> {
    if (!this.live) await this.open();
    const v = this.video;
    if (!v?.videoWidth) throw new Error('no picture');
    const c = cropOf(el.getBoundingClientRect(), { w: innerWidth, h: innerHeight }, { w: v.videoWidth, h: v.videoHeight }), to = document.createElement('canvas');
    if (c.w < 40 || c.h < 40) throw new Error('no picture');
    to.width = Math.min(WIDEST, c.w); to.height = Math.round((to.width * c.h) / c.w);
    to.getContext('2d')!.drawImage(v, c.x, c.y, c.w, c.h, 0, 0, to.width, to.height);
    for (const q of [0.85, 0.7, 0.5, 0.3]) { const data = to.toDataURL('image/jpeg', q).split(',')[1]; if (data.length < LARGEST) return data; }
    throw new Error('too large');
  }
  private stop() { this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.video = null; }
  close() { this.closed = true; this.stop(); }
}
