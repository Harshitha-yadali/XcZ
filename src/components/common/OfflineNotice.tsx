import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

/** True while the browser has a network connection. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}

/**
 * A bar on every page while offline, so users see why nothing loads instead of
 * an endless spinner. After the connection returns it offers a reload, since
 * requests made while offline may have failed.
 */
export function OfflineNotice() {
  const online = useOnline();
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!online) setWasOffline(true);
  }, [online]);

  if (online && !wasOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 bottom-0 z-[200] flex items-center justify-center gap-3 px-4 py-3 text-sm font-medium shadow-2xl sm:bottom-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:rounded-xl ${
        online ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
      }`}
    >
      {online ? (
        <>
          <span>You're back online.</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white/20 px-3 font-semibold hover:bg-white/30"
          >
            <RefreshCw className="h-4 w-4" /> Reload
          </button>
          <button type="button" onClick={() => setWasOffline(false)} className="min-h-9 px-2 underline" aria-label="Dismiss">
            Dismiss
          </button>
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4 flex-none" />
          <span>No internet connection. Check your Wi-Fi or mobile data.</span>
        </>
      )}
    </div>
  );
}
