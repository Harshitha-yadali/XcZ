import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { BubbleSelectionGame } from '../games/BubbleSelectionGame';
import { BubbleSelectionResults } from '../games/BubbleSelectionResults';
import { GameSignInCard } from '../games/GameSignInCard';

type GamePhase = 'menu' | 'playing' | 'results';

export const BubbleSelectionPage: React.FC<{ onShowAuth?: () => void }> = ({ onShowAuth }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [gamePhase, setGamePhase] = useState<GamePhase>('playing');
  const [completedSessionId, setCompletedSessionId] = useState<string | null>(null);

  if (!user) {
    return <GameSignInCard gameName="Bubble Selection" onShowAuth={onShowAuth} />;
  }

  const handleGameComplete = (sessionId: string) => {
    setCompletedSessionId(sessionId);
    setGamePhase('results');
  };

  const handlePlayAgain = () => {
    setCompletedSessionId(null);
    setGamePhase('playing');
  };

  const handleExit = () => {
    navigate('/gaming');
  };

  if (gamePhase === 'results' && completedSessionId) {
    return (
      <BubbleSelectionResults
        sessionId={completedSessionId}
        userId={user.id}
        onPlayAgain={handlePlayAgain}
        onExit={handleExit}
      />
    );
  }

  return (
    <BubbleSelectionGame
      userId={user.id}
      onGameComplete={handleGameComplete}
      onGameExit={handleExit}
    />
  );
};

export default BubbleSelectionPage;
