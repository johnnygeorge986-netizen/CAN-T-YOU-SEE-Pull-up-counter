import { useState, useEffect, useRef, useCallback } from 'react';
import { unlockAudio, playUpSound, playDownSound, playStopSound, playCountdownBeep } from './sounds';

type Phase = 'idle' | 'up' | 'down';
type AppState = 'stopped' | 'countdown' | 'running' | 'paused';

export function App() {
  const [appState, setAppState] = useState<AppState>('stopped');
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [bpm, setBpm] = useState(30);
  const [floatingNumbers, setFloatingNumbers] = useState<{ id: number; value: number }[]>([]);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const [countdownValue, setCountdownValue] = useState(0);
  const [totalTime, setTotalTime] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const countRef = useRef(0);
  const idCounter = useRef(0);
  const startTimeRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  const tick = useCallback(() => {
    const currentPhase = phaseRef.current;

    if (currentPhase === 'idle' || currentPhase === 'down') {
      playUpSound();
      setPhase('up');
      setFlash('up');
      setTimeout(() => setFlash(null), 250);
    } else {
      playDownSound();
      setPhase('down');
      setFlash('down');
      setTimeout(() => setFlash(null), 250);

      const newCount = countRef.current + 1;
      setCount(newCount);

      const id = idCounter.current++;
      setFloatingNumbers(prev => [...prev, { id, value: newCount }]);
      setTimeout(() => {
        setFloatingNumbers(prev => prev.filter(n => n.id !== id));
      }, 900);
    }
  }, []);

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    const intervalMs = (60 / bpm) * 1000;
    tick();
    intervalRef.current = setInterval(tick, intervalMs);
  }, [bpm, tick]);

  const doCountdown = useCallback(() => {
    unlockAudio();
    setAppState('countdown');
    setCount(0);
    setPhase('idle');
    countRef.current = 0;
    phaseRef.current = 'idle';
    setCountdownValue(3);

    let c = 3;
    playCountdownBeep(false);

    const cdInterval = setInterval(() => {
      c--;
      if (c > 0) {
        setCountdownValue(c);
        playCountdownBeep(false);
      } else {
        setCountdownValue(0);
        clearInterval(cdInterval);
        playCountdownBeep(true);
        setAppState('running');
        startTimeRef.current = Date.now();
        elapsedRef.current = 0;
        setTimeout(() => startTimer(), 200);
      }
    }, 1000);
  }, [startTimer]);

  const handleStart = () => {
    doCountdown();
  };

  const handlePause = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    elapsedRef.current += Date.now() - startTimeRef.current;
    setAppState('paused');
  };

  const handleResume = () => {
    unlockAudio();
    setAppState('running');
    startTimeRef.current = Date.now();
    startTimer();
  };

  const handleStop = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const elapsed = elapsedRef.current + (appState === 'running' ? Date.now() - startTimeRef.current : 0);
    setTotalTime(Math.round(elapsed / 1000));
    playStopSound();
    setAppState('stopped');
    setPhase('idle');
    phaseRef.current = 'idle';
  };

  const handleReset = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setAppState('stopped');
    setCount(0);
    setPhase('idle');
    countRef.current = 0;
    phaseRef.current = 'idle';
    setFloatingNumbers([]);
    setTotalTime(0);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (appState === 'running' && intervalRef.current) {
      clearInterval(intervalRef.current);
      const intervalMs = (60 / bpm) * 1000;
      intervalRef.current = setInterval(tick, intervalMs);
    }
  }, [bpm, appState, tick]);

  const getPhaseLabel = () => {
    switch (phase) {
      case 'up': return '⬆️ MONTÉE';
      case 'down': return '⬇️ DESCENTE';
      default: return '💪 PRÊT';
    }
  };

  const getPhaseColor = () => {
    switch (phase) {
      case 'up': return 'text-amber-400';
      case 'down': return 'text-cyan-400';
      default: return 'text-gray-400';
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`flex min-h-screen flex-col items-center justify-between bg-gray-950 text-white select-none overflow-hidden transition-colors duration-150 ${
      flash === 'up' ? 'bg-amber-950/80' : flash === 'down' ? 'bg-cyan-950/80' : ''
    }`}>
      {/* Header */}
      <header className="w-full pt-6 pb-2 text-center">
        <h1 className="text-4xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-red-500 to-amber-400 drop-shadow-lg"
            style={{ fontFamily: "'Courier New', monospace", letterSpacing: '0.12em' }}>
          CAN'T YOU SEE
        </h1>
        <p className="text-xs text-gray-500 mt-1 tracking-[0.25em] uppercase">
          🔥 Pull-Up Counter 🔥
        </p>
      </header>

      {/* Countdown Overlay */}
      {appState === 'countdown' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
          <div className="text-center">
            <p className="text-xl text-gray-400 mb-4 tracking-widest uppercase animate-pulse">Prépare-toi !</p>
            <div className="text-9xl font-black text-amber-400 animate-bounce drop-shadow-[0_0_40px_rgba(251,191,36,0.6)]">
              {countdownValue}
            </div>
            <p className="text-lg text-gray-500 mt-6">Attrape la barre 💪</p>
          </div>
        </div>
      )}

      {/* Main Counter Area */}
      <main className="flex flex-col items-center justify-center flex-1 w-full px-4 relative">
        {/* Floating numbers */}
        {floatingNumbers.map(n => (
          <div
            key={n.id}
            className="absolute text-6xl font-black text-amber-400 animate-float-up pointer-events-none z-10"
            style={{ top: '30%' }}
          >
            +1
          </div>
        ))}

        {/* Phase indicator */}
        <div className={`text-2xl font-bold tracking-wider mb-6 transition-all duration-200 ${getPhaseColor()} ${
          appState === 'running' ? 'animate-phase-pop' : ''
        }`}>
          {appState === 'running' ? getPhaseLabel() : phase === 'idle' ? '💪 PRÊT' : getPhaseLabel()}
        </div>

        {/* Counter circle */}
        <div className="relative">
          {/* Outer animated ring */}
          {appState === 'running' && (
            <>
              <div className={`absolute inset-[-20px] rounded-full border-4 animate-pulse-ring ${
                phase === 'up' ? 'border-amber-400/60' : 'border-cyan-400/60'
              }`} />
              <div className={`absolute inset-[-36px] rounded-full border-2 animate-pulse-ring-slow ${
                phase === 'up' ? 'border-amber-400/30' : 'border-cyan-400/30'
              }`} />
            </>
          )}

          {/* Main counter */}
          <div className={`w-56 h-56 rounded-full flex flex-col items-center justify-center border-4 transition-all duration-200 ${
            appState === 'running'
              ? phase === 'up'
                ? 'border-amber-400 shadow-[0_0_60px_rgba(251,191,36,0.5),0_0_120px_rgba(251,191,36,0.2)]'
                : 'border-cyan-400 shadow-[0_0_60px_rgba(34,211,238,0.5),0_0_120px_rgba(34,211,238,0.2)]'
              : appState === 'paused'
                ? 'border-yellow-500/50 shadow-[0_0_30px_rgba(234,179,8,0.2)]'
                : 'border-gray-700'
          } ${appState === 'running' ? 'animate-glow' : ''}`}
          >
            <span className={`text-8xl font-black tabular-nums transition-transform duration-150 ${
              flash ? 'scale-110' : 'scale-100'
            }`}>{count}</span>
            <span className="text-sm text-gray-400 mt-1 tracking-widest">TRACTIONS</span>
          </div>
        </div>

        {/* Direction indicator arrows */}
        <div className="flex items-center gap-12 mt-8">
          <div className={`flex flex-col items-center transition-all duration-200 ${
            phase === 'up' && appState === 'running' ? 'scale-150 opacity-100' : 'scale-100 opacity-25'
          }`}>
            <svg className="w-12 h-12 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M7 14l5-5 5 5H7z" />
            </svg>
            <span className="text-xs text-amber-400 font-black tracking-wider">MONTE</span>
          </div>

          <div className={`flex flex-col items-center transition-all duration-200 ${
            phase === 'down' && appState === 'running' ? 'scale-150 opacity-100' : 'scale-100 opacity-25'
          }`}>
            <svg className="w-12 h-12 text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M7 10l5 5 5-5H7z" />
            </svg>
            <span className="text-xs text-cyan-400 font-black tracking-wider">DESCEND</span>
          </div>
        </div>

        {/* BPM Control */}
        <div className="mt-8 w-full max-w-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400 font-medium">⏱ Rythme</span>
            <span className="text-lg font-black text-amber-400">{bpm} <span className="text-xs font-normal text-gray-500">BPM</span></span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setBpm(b => Math.max(10, b - 5))}
              className="w-12 h-12 rounded-xl bg-gray-800 text-white text-2xl font-bold flex items-center justify-center active:bg-gray-600 active:scale-90 transition-all border border-gray-700"
              disabled={appState === 'running' || appState === 'countdown'}
            >
              −
            </button>
            <input
              type="range"
              min="10"
              max="80"
              value={bpm}
              onChange={e => setBpm(Number(e.target.value))}
              className="flex-1 accent-amber-400 h-3 bg-gray-700 rounded-full appearance-none cursor-pointer"
              disabled={appState === 'running' || appState === 'countdown'}
            />
            <button
              onClick={() => setBpm(b => Math.min(80, b + 5))}
              className="w-12 h-12 rounded-xl bg-gray-800 text-white text-2xl font-bold flex items-center justify-center active:bg-gray-600 active:scale-90 transition-all border border-gray-700"
              disabled={appState === 'running' || appState === 'countdown'}
            >
              +
            </button>
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-1 px-1">
            <span>🐢 Lent</span>
            <span>Rapide 🐇</span>
          </div>
        </div>

        {/* Sound info */}
        <div className="mt-4 flex items-center gap-2 text-gray-600 text-xs">
          <span>🔊</span>
          <span>Monte le volume de ton téléphone au max !</span>
        </div>
      </main>

      {/* Controls */}
      <footer className="w-full px-6 pb-10 pt-4">
        {appState === 'stopped' && (
          <div className="flex flex-col gap-3 max-w-sm mx-auto">
            <button
              onClick={handleStart}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-black text-xl font-black tracking-wider active:scale-95 transition-transform shadow-lg shadow-amber-500/40 relative overflow-hidden"
            >
              <span className="relative z-10">▶ DÉMARRER</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </button>
            {count > 0 && (
              <button
                onClick={handleReset}
                className="w-full py-3 rounded-2xl bg-gray-800 text-gray-300 text-base font-bold tracking-wider active:scale-95 transition-transform border border-gray-700"
              >
                ↺ RÉINITIALISER
              </button>
            )}
          </div>
        )}

        {appState === 'running' && (
          <div className="flex gap-3 max-w-sm mx-auto">
            <button
              onClick={handlePause}
              className="flex-1 py-5 rounded-2xl bg-gray-800 text-amber-400 text-xl font-black tracking-wider active:scale-95 transition-transform border-2 border-amber-500/30"
            >
              ⏸ PAUSE
            </button>
            <button
              onClick={handleStop}
              className="flex-1 py-5 rounded-2xl bg-gradient-to-r from-red-600 to-red-700 text-white text-xl font-black tracking-wider active:scale-95 transition-transform shadow-lg shadow-red-500/40"
            >
              ⏹ ARRÊTER
            </button>
          </div>
        )}

        {appState === 'paused' && (
          <div className="flex flex-col gap-3 max-w-sm mx-auto">
            <button
              onClick={handleResume}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-black text-xl font-black tracking-wider active:scale-95 transition-transform shadow-lg shadow-amber-500/40"
            >
              ▶ REPRENDRE
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleStop}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-red-700 text-white text-base font-bold tracking-wider active:scale-95 transition-transform"
              >
                ⏹ ARRÊTER
              </button>
              <button
                onClick={handleReset}
                className="flex-1 py-3 rounded-2xl bg-gray-800 text-gray-300 text-base font-bold tracking-wider active:scale-95 transition-transform border border-gray-700"
              >
                ↺ RESET
              </button>
            </div>
          </div>
        )}

        {/* Result display when stopped with count */}
        {appState === 'stopped' && count > 0 && (
          <div className="mt-4 p-5 rounded-2xl bg-gradient-to-b from-gray-900 to-gray-950 border border-amber-500/20 max-w-sm mx-auto text-center shadow-lg shadow-amber-500/10">
            <p className="text-gray-400 text-sm tracking-wider">🏆 Dernière série</p>
            <p className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 mt-2">{count}</p>
            <p className="text-gray-500 text-sm mt-2">tractions complétées</p>
            {totalTime > 0 && (
              <p className="text-gray-600 text-xs mt-2">⏱ Temps: {formatTime(totalTime)}</p>
            )}
            <div className="mt-3 text-2xl">
              {count >= 20 ? '🔥🔥🔥 BEAST MODE!' :
               count >= 10 ? '🔥🔥 Excellent!' :
               count >= 5 ? '🔥 Bien joué!' :
               '💪 Continue!'}
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}
