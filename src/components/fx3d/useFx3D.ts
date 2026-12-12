import { useEffect, useRef, useState } from 'react';

/**
 * Decides whether the 3D look may run on this device.
 *
 * The 3D here is CSS 3D transforms (three.js is not a dependency), so WebGL is
 * not strictly needed. It is still probed because a browser with no WebGL has no
 * usable GPU path, and CSS 3D without a GPU is exactly the jank we want to avoid.
 *
 * Always false on the server and on the first client render, so the prerendered
 * HTML and the hydrated HTML are both the plain version. 3D is an upgrade applied
 * after mount, never a requirement.
 */

type WeakNavigator = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

let hardwareOk: boolean | null = null;

function probeHardware(): boolean {
  if (hardwareOk !== null) return hardwareOk;
  hardwareOk = false;

  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof CSS === 'undefined' || !CSS.supports?.('transform-style', 'preserve-3d')) return false;

  const nav = navigator as WeakNavigator;
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return false;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return false;

  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return false;
  }

  hardwareOk = true;
  return true;
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function useFx3D(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(REDUCED_MOTION);
    const update = () => setEnabled(!query.matches && probeHardware());
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  return enabled;
}

/**
 * Tilts whatever sits under `.fx-tilt` / `.fx-ring` inside the returned element,
 * following the mouse or a finger. Writes two CSS variables from a rAF callback,
 * so it never re-renders React and never blocks scrolling (listeners are passive
 * and touch-action is left alone).
 */
export function useTilt<T extends HTMLElement>(enabled: boolean, maxDeg = 10) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    let frame = 0;
    const apply = (rx: number, ry: number) => {
      el.style.setProperty('--fx-rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--fx-ry', `${ry.toFixed(2)}deg`);
    };
    const clamp = (value: number) => Math.max(-0.5, Math.min(0.5, value));

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = clamp((event.clientX - rect.left) / rect.width - 0.5);
      const y = clamp((event.clientY - rect.top) / rect.height - 0.5);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => apply(-y * 2 * maxDeg, x * 2 * maxDeg));
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => apply(0, 0));
    };

    el.addEventListener('pointerdown', onMove, { passive: true });
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', reset, { passive: true });
    el.addEventListener('pointercancel', reset, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointerdown', onMove);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
      el.removeEventListener('pointercancel', reset);
      el.style.removeProperty('--fx-rx');
      el.style.removeProperty('--fx-ry');
    };
  }, [enabled, maxDeg]);

  return ref;
}
