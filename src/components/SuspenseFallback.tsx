import { WifiOff } from 'lucide-react';
import { useOnline } from './common/OfflineNotice';

export function SuspenseFallback() {
  const online = useOnline();
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-dark-900 via-surface-sunken to-surface-deepest flex items-center justify-center px-6">
      {online ? (
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
          <p className="text-sm text-slate-400">Loading...</p>
        </div>
      ) : (
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/10">
            <WifiOff className="h-7 w-7 text-amber-300" />
          </div>
          <p className="text-lg font-semibold text-white">No internet connection</p>
          <p className="mt-2 text-sm text-slate-400">This page will finish loading when you're back online.</p>
        </div>
      )}
    </div>
  );
}
