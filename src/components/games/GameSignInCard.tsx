import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

interface GameSignInCardProps {
  gameName: string;
  onShowAuth?: () => void;
}

/** Shown on a game page when the visitor is signed out: scores are saved per account. */
export const GameSignInCard: React.FC<GameSignInCardProps> = ({ gameName, onShowAuth }) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-xl">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
          <Lock className="h-6 w-6 text-emerald-400" />
        </div>
        <h2 className="mb-2 text-2xl font-semibold text-white">Sign in to play {gameName}</h2>
        <p className="mb-6 text-slate-400">
          It's free. Your scores are saved so you can track progress and appear on the leaderboard.
        </p>
        <button
          onClick={() => (onShowAuth ? onShowAuth() : navigate('/'))}
          className="w-full rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
        >
          Sign in free
        </button>
        <button
          onClick={() => navigate('/gaming')}
          className="mt-3 w-full rounded-lg px-6 py-3 font-medium text-slate-400 transition-colors hover:text-white"
        >
          Back to all games
        </button>
      </div>
    </div>
  );
};
