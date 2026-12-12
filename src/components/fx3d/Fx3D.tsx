import React, { Suspense } from 'react';

interface Fx3DProps {
  /** Result of useFx3D() (plus any per-page opt-in). When false the plain version renders. */
  enabled: boolean;
  /** The current plain version. Shown when 3D is off, and if the 3D chunk fails to load or throws. */
  fallback: React.ReactNode;
  /** Shown only while the lazy 3D chunk downloads. Defaults to `fallback`. */
  pending?: React.ReactNode;
  children: React.ReactNode;
}

interface Fx3DState {
  failed: boolean;
}

/**
 * Wraps a lazy-loaded 3D visual. The 3D look is decoration, so nothing it does
 * may break the page: a failed chunk download or a render error quietly drops
 * back to the plain version instead of reaching the page-level error boundary.
 */
export class Fx3D extends React.Component<Fx3DProps, Fx3DState> {
  state: Fx3DState = { failed: false };

  static getDerivedStateFromError(): Fx3DState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('[fx3d] 3D visual failed, showing the plain version instead.', error);
  }

  render() {
    const { enabled, fallback, pending, children } = this.props;
    if (!enabled || this.state.failed) return <>{fallback}</>;
    return <Suspense fallback={pending === undefined ? fallback : pending}>{children}</Suspense>;
  }
}
