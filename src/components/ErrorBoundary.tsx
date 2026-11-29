import React from 'react';
import { AlertTriangle, RefreshCw, Home, WifiOff } from 'lucide-react';

// A page file that failed to download (offline, flaky network, or a deploy
// replaced it) — not a bug in the page itself.
const NETWORK_ERROR = /dynamically imported module|Importing a module script failed|Loading chunk|Failed to fetch|NetworkError|Load failed/i;
export const isNetworkError = (error: Error | null) =>
  (typeof navigator !== 'undefined' && navigator.onLine === false) || NETWORK_ERROR.test(error?.message ?? '');

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    // A page file failed to load (stale tab after a deploy): reload once.
    if (/dynamically imported module|Importing a module script failed|Loading chunk/i.test(error?.message ?? '')) {
      (window as unknown as { pbReloadOnceForNewBuild?: () => void }).pbReloadOnceForNewBuild?.();
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  // Back online after a network failure: reload to fetch the page again.
  handleOnline = () => {
    if (this.state.hasError && isNetworkError(this.state.error)) window.location.reload();
  };

  componentDidMount() {
    window.addEventListener('online', this.handleOnline);
  }

  componentWillUnmount() {
    window.removeEventListener('online', this.handleOnline);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      if (isNetworkError(this.state.error)) {
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        return (
          <div className="min-h-screen bg-gradient-to-b from-teal-dark-900 via-surface-sunken to-surface-deepest flex items-center justify-center p-6">
            <div className="max-w-md w-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-6">
                <WifiOff className="w-8 h-8 text-amber-300" />
              </div>
              <h1 className="text-xl font-bold text-white mb-2">{offline ? 'No internet connection' : 'Connection problem'}</h1>
              <p className="text-slate-400 text-sm mb-8">
                {offline
                  ? "You're offline. Check your Wi-Fi or mobile data. This page will reload by itself when you're back online."
                  : "This page couldn't load, usually because of a weak connection or a site update. Please try again."}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="inline-flex min-h-11 items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Retry
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen bg-gradient-to-b from-teal-dark-900 via-surface-sunken to-surface-deepest flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="text-xl font-bold text-white mb-2">Something went wrong</h1>
            <p className="text-slate-400 text-sm mb-8">
              An unexpected error occurred. Please try again or return to the home page.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium hover:bg-slate-700 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={this.handleGoHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
              >
                <Home className="w-4 h-4" />
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function RouteErrorBoundary({ children }: { children: React.ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
