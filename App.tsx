import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Award, Zap, Clock, Trophy, Settings, Volume2, VolumeX, AlertTriangle, Target } from 'lucide-react';
import { GameState, ReactionRank, LEVELS, ScoreEntry, GameSettings } from './types';
import { playSound } from './utils/sound';
import ParticleBackground from './components/ParticleBackground';

// --- Constants & Utils ---

const getRank = (ms: number): ReactionRank => {
  if (ms < 200) return ReactionRank.GODLIKE;
  if (ms < 300) return ReactionRank.LEGEND;
  if (ms < 400) return ReactionRank.AVERAGE;
  return ReactionRank.SLOW;
};

const getRankColor = (rank: ReactionRank) => {
  switch (rank) {
    case ReactionRank.GODLIKE: return 'text-purple-400 drop-shadow-[0_0_10px_rgba(192,132,252,0.8)]';
    case ReactionRank.LEGEND: return 'text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]';
    case ReactionRank.AVERAGE: return 'text-blue-400';
    default: return 'text-gray-400';
  }
};

const STORAGE_KEY = 'hyper-reflex-scores';
const SETTINGS_KEY = 'hyper-reflex-settings';

// --- Components ---

const Button3D = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = '',
  disabled = false
}: { 
  children?: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; 
  className?: string;
  disabled?: boolean;
}) => {
  const baseStyles = "relative px-8 py-4 font-display font-bold uppercase tracking-wider transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group";
  
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-500 shadow-[0_10px_0_rgb(30,58,138)] active:shadow-[0_2px_0_rgb(30,58,138)] active:translate-y-[8px]",
    secondary: "bg-gray-700 text-white hover:bg-gray-600 shadow-[0_10px_0_rgb(31,41,55)] active:shadow-[0_2px_0_rgb(31,41,55)] active:translate-y-[8px]",
    danger: "bg-red-600 text-white hover:bg-red-500 shadow-[0_10px_0_rgb(153,27,27)] active:shadow-[0_2px_0_rgb(153,27,27)] active:translate-y-[8px]",
    ghost: "bg-transparent text-white/70 hover:text-white hover:bg-white/10 shadow-none border border-white/10"
  };

  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${className} rounded-xl`}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </button>
  );
};

const Leaderboard = ({ scores }: { scores: ScoreEntry[] }) => (
  <div className="w-full max-w-md bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 p-6 overflow-hidden">
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-display text-xl text-yellow-500 flex items-center gap-2">
        <Trophy className="w-5 h-5" /> Hall of Fame
      </h3>
      <span className="text-xs text-white/40 uppercase tracking-widest">Top 10</span>
    </div>
    
    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
      {scores.length === 0 ? (
        <div className="text-center py-8 text-white/30 italic">No records yet. Be the first!</div>
      ) : (
        scores.map((score, index) => (
          <div key={score.id} className="flex items-center justify-between bg-white/5 p-3 rounded-lg hover:bg-white/10 transition-colors group">
            <div className="flex items-center gap-3">
              <span className={`font-display font-bold w-6 text-center ${index < 3 ? 'text-yellow-400' : 'text-white/30'}`}>
                {index + 1}
              </span>
              <div>
                <div className="font-medium text-white group-hover:text-blue-400 transition-colors">{score.name}</div>
                <div className="text-xs text-white/40">Level {score.level}</div>
              </div>
            </div>
            <div className="text-right">
              <div className={`font-mono font-bold ${getRankColor(getRank(score.time))}`}>
                {score.time}ms
              </div>
              <div className="text-[10px] text-white/30">
                {new Date(score.timestamp).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

// --- Main App Component ---

export default function App() {
  // State
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [settings, setSettings] = useState<GameSettings>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    return saved ? JSON.parse(saved) : {
      level: 1,
      isHardMode: false,
      soundEnabled: true,
      playerName: 'Player 1'
    };
  });
  
  const [startTime, setStartTime] = useState<number>(0);
  const [resultTime, setResultTime] = useState<number>(0);
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  
  // Game Refs
  const timeoutRef = useRef<number | null>(null);
  const gameAreaRef = useRef<HTMLDivElement>(null);
  
  // Level specific state
  const [targetPosition, setTargetPosition] = useState({ top: '50%', left: '50%' });
  const [isFakeSignal, setIsFakeSignal] = useState(false);

  // Load scores
  useEffect(() => {
    const savedScores = localStorage.getItem(STORAGE_KEY);
    if (savedScores) {
      setScores(JSON.parse(savedScores));
    }
  }, []);

  // Save settings
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  // 3D Tilt Effect
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!gameAreaRef.current || gameState === GameState.IDLE) return;
    
    const { left, top, width, height } = gameAreaRef.current.getBoundingClientRect();
    const x = (e.clientX - left - width / 2) / 25; // Sensitivity divisor
    const y = (e.clientY - top - height / 2) / 25;
    
    setTilt({ x: -y, y: x }); // Invert Y for correct tilt perspective
  }, [gameState]);

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  // Audio Helper
  const play = useCallback((type: 'start' | 'wait' | 'click' | 'fail' | 'win') => {
    if (settings.soundEnabled) playSound(type);
  }, [settings.soundEnabled]);

  // Game Logic
  const startGame = () => {
    play('start');
    setGameState(GameState.WAITING);
    setResultTime(0);
    setIsFakeSignal(false);
    
    // Reset position for standard levels
    setTargetPosition({ top: '50%', left: '50%' });

    const currentLevel = LEVELS[settings.level as keyof typeof LEVELS];
    const delay = Math.random() * (currentLevel.maxDelay - currentLevel.minDelay) + currentLevel.minDelay;

    // Fake Signal Logic (Level 3+)
    if (currentLevel.hasFakes && Math.random() > 0.6) {
       timeoutRef.current = window.setTimeout(() => {
         setIsFakeSignal(true);
         // Reset fake signal after brief moment
         setTimeout(() => {
           setIsFakeSignal(false);
           // Schedule real signal after fake
           const realDelay = Math.random() * 2000 + 500;
           timeoutRef.current = window.setTimeout(triggerSignal, realDelay);
         }, 400);
       }, delay - 500); // Fake happens slightly before expected
    } else {
      timeoutRef.current = window.setTimeout(triggerSignal, delay);
    }
  };

  const triggerSignal = () => {
    play('wait'); // Actually the "Go" tone pre-click
    setGameState(GameState.READY);
    setStartTime(Date.now());

    // Random Position Logic (Level 5)
    if (LEVELS[settings.level as keyof typeof LEVELS].randomPos) {
      const top = Math.random() * 60 + 20; // Keep within 20-80% to avoid edges
      const left = Math.random() * 60 + 20;
      setTargetPosition({ top: `${top}%`, left: `${left}%` });
    }
  };

  const handleZoneClick = (e: React.MouseEvent) => {
    // Prevent double triggers
    e.stopPropagation();

    if (gameState === GameState.WAITING) {
      if (isFakeSignal) {
        // Good job ignoring fake, do nothing? Or maybe penalize?
        // Let's treat clicking a fake signal as "Too Soon"
        endGame('too_soon');
      } else {
        endGame('too_soon');
      }
      return;
    }

    if (gameState === GameState.READY) {
      const endTime = Date.now();
      const reaction = endTime - startTime;
      endGame('success', reaction);
    }
  };

  const endGame = (result: 'success' | 'too_soon', time: number = 0) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (result === 'too_soon') {
      play('fail');
      setGameState(GameState.TOO_SOON);
    } else {
      play('win');
      setResultTime(time);
      setGameState(GameState.FINISHED);
      saveScore(time);
      
      // Auto level up logic?
      if (time < 300 && settings.level < 5) {
         // Could show a notification here
      }
    }
  };

  const saveScore = (time: number) => {
    const newScore: ScoreEntry = {
      id: Date.now().toString(),
      name: settings.playerName,
      time,
      level: settings.level,
      timestamp: Date.now()
    };
    
    const newScores = [...scores, newScore]
      .sort((a, b) => a.time - b.time)
      .slice(0, 10);
      
    setScores(newScores);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newScores));
  };

  const resetGame = () => {
    setGameState(GameState.IDLE);
    setTilt({ x: 0, y: 0 });
  };

  // --- Render Helpers ---

  const renderGameContent = () => {
    switch (gameState) {
      case GameState.IDLE:
        return (
          <div className="flex flex-col items-center justify-center space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="text-center space-y-2">
              <h1 className="text-6xl md:text-8xl font-display font-black text-transparent bg-clip-text bg-gradient-to-b from-blue-400 to-purple-600 drop-shadow-2xl">
                HYPER<span className="text-white">REFLEX</span>
              </h1>
              <p className="text-blue-200/60 tracking-[0.3em] font-medium">PROFESSIONAL REACTION TRAINER</p>
            </div>

            <div className="flex flex-col md:flex-row gap-8 w-full max-w-4xl justify-center items-start">
              
              {/* Settings Card */}
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/10 w-full max-w-sm space-y-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-white/50">Codename</label>
                  <input 
                    type="text" 
                    value={settings.playerName}
                    onChange={(e) => setSettings({...settings, playerName: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-4">
                  <label className="text-xs uppercase tracking-widest text-white/50 block">Difficulty Sector</label>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setSettings({...settings, level: lvl})}
                        className={`aspect-square rounded-lg font-display font-bold text-lg transition-all ${
                          settings.level === lvl 
                            ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.5)] scale-110' 
                            : 'bg-white/5 text-white/30 hover:bg-white/10'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs text-center text-white/40 h-4">
                    {LEVELS[settings.level as keyof typeof LEVELS].name} Protocol
                  </div>
                </div>
              </div>

              {/* Action Area */}
              <div className="flex flex-col items-center space-y-6">
                <Button3D onClick={startGame} className="w-64 h-24 text-2xl">
                   <Play className="w-8 h-8 fill-current" /> Initialize
                </Button3D>
                
                <div className="flex gap-4">
                  <Button3D variant="ghost" onClick={() => setSettings(s => ({...s, soundEnabled: !s.soundEnabled}))}>
                    {settings.soundEnabled ? <Volume2 /> : <VolumeX />}
                  </Button3D>
                  <Button3D variant="ghost" onClick={() => {
                     localStorage.removeItem(STORAGE_KEY);
                     setScores([]);
                  }}>
                    <RotateCcw className="w-5 h-5" />
                  </Button3D>
                </div>
              </div>

              {/* Leaderboard */}
              <Leaderboard scores={scores} />
            </div>
          </div>
        );

      case GameState.WAITING:
        return (
          <div className={`text-center space-y-4 ${isFakeSignal ? 'animate-pulse' : ''}`}>
             {isFakeSignal ? (
               <div className="text-7xl font-display font-black text-blue-500 drop-shadow-[0_0_30px_rgba(59,130,246,0.8)]">
                 WAIT!
               </div>
             ) : (
                <>
                  <AlertTriangle className="w-24 h-24 text-red-500 mx-auto animate-bounce" />
                  <h2 className="text-4xl font-display font-bold text-white tracking-widest">AWAIT SIGNAL</h2>
                  <p className="text-white/40">Hold position...</p>
                </>
             )}
          </div>
        );

      case GameState.READY:
        return (
          <div className="text-center animate-in zoom-in duration-75">
            <Target className="w-32 h-32 text-white mx-auto mb-4 animate-ping absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20" />
            <h2 className="text-8xl md:text-9xl font-display font-black text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.8)]">
              CLICK!
            </h2>
          </div>
        );

      case GameState.TOO_SOON:
        return (
          <div className="text-center space-y-6">
            <h2 className="text-6xl font-display font-bold text-orange-500 drop-shadow-lg">TOO SOON</h2>
            <p className="text-xl text-white/60">Trigger discipline failure.</p>
            <Button3D variant="secondary" onClick={resetGame}>
              <RotateCcw className="w-5 h-5" /> Retry
            </Button3D>
          </div>
        );

      case GameState.FINISHED:
        const rank = getRank(resultTime);
        return (
          <div className="text-center space-y-8 animate-in slide-in-from-bottom-10 duration-500">
            <div>
              <div className="text-sm uppercase tracking-widest text-white/40 mb-2">Reaction Time</div>
              <div className="text-9xl font-mono font-bold text-white leading-none tracking-tighter">
                {resultTime}<span className="text-4xl text-white/40">ms</span>
              </div>
            </div>

            <div className={`text-4xl font-display font-bold ${getRankColor(rank)}`}>
              {rank}
            </div>

            <div className="flex justify-center gap-4">
              <Button3D variant="primary" onClick={startGame}>
                Next Round
              </Button3D>
              <Button3D variant="secondary" onClick={resetGame}>
                Menu
              </Button3D>
            </div>
          </div>
        );
    }
  };

  // Determine Background Logic
  const getBackgroundColor = () => {
    if (gameState === GameState.WAITING) return isFakeSignal ? 'bg-blue-900' : 'bg-red-900/40';
    if (gameState === GameState.READY) return LEVELS[settings.level as keyof typeof LEVELS].color;
    if (gameState === GameState.TOO_SOON) return 'bg-orange-900/50';
    if (gameState === GameState.FINISHED) return 'bg-gray-800/80';
    return 'bg-gray-900/60'; // Idle
  };

  // Determine target area size for click
  const isSmallTarget = gameState === GameState.READY && LEVELS[settings.level as keyof typeof LEVELS].smallTarget;
  const targetStyle: React.CSSProperties = gameState === GameState.READY 
    ? {
        position: 'absolute',
        top: targetPosition.top,
        left: targetPosition.left,
        transform: 'translate(-50%, -50%)',
        width: isSmallTarget ? '150px' : '100%',
        height: isSmallTarget ? '150px' : '100%',
        borderRadius: isSmallTarget ? '50%' : '0',
        cursor: 'pointer'
      } 
    : { width: '100%', height: '100%' };

  return (
    <div 
      className="relative w-screen h-screen overflow-hidden bg-gray-950 flex items-center justify-center"
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
    >
      <ParticleBackground />

      {/* Main Game Container with 3D Tilt */}
      <div 
        ref={gameAreaRef}
        className="perspective-1000 w-full h-full flex items-center justify-center p-4 md:p-12 transition-all duration-100"
      >
        <div 
          className={`
            relative w-full h-full max-w-7xl max-h-[90vh] 
            preserve-3d transition-transform duration-100 ease-out
            rounded-3xl border border-white/5 
            shadow-[0_0_100px_rgba(0,0,0,0.5)] 
            backdrop-blur-sm overflow-hidden
            flex flex-col items-center justify-center
            select-none
            ${getBackgroundColor()}
            transition-colors duration-200
          `}
          style={{
            transform: gameState !== GameState.IDLE 
              ? `rotateX(0deg) rotateY(0deg)` 
              : `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
          }}
          // The click handler covers the whole card usually, or specific zone in Ready state
          onClick={gameState !== GameState.IDLE ? handleZoneClick : undefined}
        >
          {/* Active Click Zone overlay for Ready state (especially for small target levels) */}
          {gameState === GameState.READY && (
             <div 
               style={targetStyle}
               className={`${isSmallTarget ? 'bg-white shadow-[0_0_50px_white] animate-pulse' : ''} z-50`}
             ></div>
          )}

          {/* Grid lines decoration */}
          <div className="absolute inset-0 opacity-10 pointer-events-none" 
               style={{
                 backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)',
                 backgroundSize: '40px 40px'
               }} 
          />

          {/* Vignette */}
          <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/60 pointer-events-none" />

          {/* Content Layer */}
          <div className="relative z-10 w-full pointer-events-none [&>button]:pointer-events-auto [&_input]:pointer-events-auto [&_.overflow-y-auto]:pointer-events-auto">
            {renderGameContent()}
          </div>
          
          {/* Level Indicator (Always visible except idle) */}
          {gameState !== GameState.IDLE && (
            <div className="absolute top-8 right-8 font-display font-bold text-white/20 text-4xl">
              LVL {settings.level}
            </div>
          )}

          {/* Instruction Text (Bottom) */}
          {gameState !== GameState.IDLE && gameState !== GameState.FINISHED && (
            <div className="absolute bottom-12 text-white/30 text-sm tracking-[0.5em] font-medium animate-pulse">
              {gameState === GameState.WAITING ? 'DO NOT CLICK YET' : gameState === GameState.READY ? 'TAP TAP TAP!' : ''}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}