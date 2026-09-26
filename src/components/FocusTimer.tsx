"use client";

import { useEffect, useState, useRef } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX, Timer, Flame } from "lucide-react";

interface FocusTimerProps {
  plannedDurationHours: number;
  onTimeUpdate?: (hoursSpent: number) => void;
}

export function FocusTimer({ plannedDurationHours, onTimeUpdate }: FocusTimerProps) {
  const [mode, setMode] = useState<"POMODORO" | "STOPWATCH">("POMODORO");
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60); // 25 mins initial
  const [totalSecondsElapsed, setTotalSecondsElapsed] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  // Toggle ambient white noise using Web Audio API
  useEffect(() => {
    if (!soundEnabled) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      // Lowpass filter for smooth rain sound
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(400, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start();
      noiseNodeRef.current = whiteNoise;
    } catch {
      // Audio context fallback
    }

    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, [soundEnabled]);

  // Timer Tick Interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning) {
      interval = setInterval(() => {
        setTotalSecondsElapsed((prev) => {
          const nextTotal = prev + 1;
          if (onTimeUpdate) {
            onTimeUpdate(Math.max(0.1, Math.round((nextTotal / 3600) * 100) / 100));
          }
          return nextTotal;
        });

        setSeconds((prev) => {
          if (mode === "POMODORO") {
            if (prev <= 1) {
              setIsRunning(false);
              return 0;
            }
            return prev - 1;
          } else {
            return prev + 1;
          }
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, mode, onTimeUpdate]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleReset = () => {
    setIsRunning(false);
    setSeconds(mode === "POMODORO" ? 25 * 60 : 0);
  };

  const hoursLogged = (totalSecondsElapsed / 3600).toFixed(2);

  return (
    <div className="rounded-2xl border border-white/15 bg-black/30 p-4 backdrop-blur-md space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame size={16} className="text-coral animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-purple-200">Focus Timer</span>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1 text-[11px] font-semibold">
          <button
            onClick={() => {
              setMode("POMODORO");
              setIsRunning(false);
              setSeconds(25 * 60);
            }}
            className={`rounded-lg px-2.5 py-0.5 transition-all ${
              mode === "POMODORO" ? "bg-purple-600 text-white shadow-sm" : "text-purple-200/70 hover:text-white"
            }`}
          >
            25m Pomo
          </button>
          <button
            onClick={() => {
              setMode("STOPWATCH");
              setIsRunning(false);
              setSeconds(0);
            }}
            className={`rounded-lg px-2.5 py-0.5 transition-all ${
              mode === "STOPWATCH" ? "bg-purple-600 text-white shadow-sm" : "text-purple-200/70 hover:text-white"
            }`}
          >
            Stopwatch
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        {/* Timer Display */}
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-3xl font-extrabold tracking-tight text-white">
            {formatTime(seconds)}
          </span>
          <span className="text-xs font-medium text-purple-300/80">
            ({hoursLogged}h logged)
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl border transition-all ${
              soundEnabled
                ? "border-teal-500/50 bg-teal-500/20 text-teal-300"
                : "border-white/10 bg-white/5 text-purple-300/70 hover:text-white"
            }`}
            title={soundEnabled ? "Disable Ambient Noise" : "Enable Ambient Rain Noise"}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            onClick={handleReset}
            className="p-2 rounded-xl border border-white/10 bg-white/5 text-purple-300/70 hover:text-white transition-all"
            title="Reset Timer"
          >
            <RotateCcw size={16} />
          </button>

          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition-all ${
              isRunning
                ? "bg-amber-600 hover:bg-amber-500 shadow-amber-600/30"
                : "bg-purple-600 hover:bg-purple-500 shadow-purple-600/30"
            }`}
          >
            {isRunning ? <Pause size={15} /> : <Play size={15} />}
            <span>{isRunning ? "Pause" : "Start"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
