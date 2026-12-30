import type * as THREE from 'three';

export interface SceneHandle {
  /** called with the CSS size of the canvas */
  resize: (width: number, height: number) => void;
  /** t = seconds since start, dt = seconds since the last frame (0 for a still frame) */
  frame: (t: number, dt: number) => void;
  /** recolours what depends on the page background */
  theme?: (light: boolean) => void;
  dispose: () => void;
  renderer: THREE.WebGLRenderer;
}

export const isLight = () => document.documentElement.dataset.theme === 'light';

/**
 * Drives a scene: follows the size of its canvas, stops while it is off screen or the tab is hidden, and draws a
 * single still frame for people who ask for reduced motion. Returns the clean-up function.
 */
export function runScene(canvas: HTMLCanvasElement, handle: SceneHandle, stillAt = 3) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let last = 0;
  let time = stillAt;
  let visible = true;

  const loop = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    handle.frame(time, dt);
    raf = requestAnimationFrame(loop);
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const size = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    handle.renderer.setSize(w, h, false);
    handle.resize(w, h);
    handle.frame(time, 0);
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const palette = new MutationObserver(() => {
    handle.theme?.(isLight());
    handle.frame(time, 0);
  });
  handle.theme?.(isLight());
  palette.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  size.observe(canvas);
  seen.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  sync();
  return () => {
    cancelAnimationFrame(raf);
    size.disconnect();
    seen.disconnect();
    palette.disconnect();
    document.removeEventListener('visibilitychange', sync);
    handle.dispose();
  };
}

/** Eased pointer position in -1..1, for a slight camera parallax. */
export function trackPointer() {
  const target = { x: 0, y: 0 };
  const p = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return {
    p,
    step(dt: number) {
      const k = 1 - Math.exp(-dt * 3);
      p.x += (target.x - p.x) * k;
      p.y += (target.y - p.y) * k;
    },
    stop: () => window.removeEventListener('pointermove', onMove),
  };
}
