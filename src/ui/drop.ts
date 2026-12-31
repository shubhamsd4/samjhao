import { useEffect, useRef, useState } from 'react';

/** A button with choices behind it. The picked one has the focus when it opens; a tap beside it or Escape closes it. */
export function useDrop() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  const close = (back = true) => { setOpen(false); if (back) box.current?.querySelector('button')?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (!open) return;
    box.current!.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', key); };
  }, [open]);
  return { open, setOpen, box, close };
}
