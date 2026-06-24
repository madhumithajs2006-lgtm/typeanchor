"use client";

import React, { useState, useEffect, useRef } from "react";

const WORD_BANK = [
  "the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog",
  "programming", "javascript", "developer", "code", "typing", "speed", "accuracy",
  "system", "interface", "design", "project", "engine", "keyboard", "focus",
  "anchor", "steady", "minimal", "vector", "state", "effect", "render", "flow"
];

const generateWords = (count = 40): string => {
  return Array.from({ length: count }, () => WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)]).join(" ");
};

interface HistoryTimelinePoint {
  second: number;
  wpm: number;
}

export default function TypeAnchor() {
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  const [timeMode, setTimeMode] = useState(30);
  const [timer, setTimer] = useState(30);
  const [isStarted, setIsStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [theme, setTheme] = useState("default");
  const [timeline, setTimeline] = useState<HistoryTimelinePoint[]>([]);

  const typedRef = useRef("");
  const textRef = useRef("");

  useEffect(() => {
    const initialWords = generateWords();
    setText(initialWords);
    textRef.current = initialWords;
  }, []);

  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);

  // Fixed: Only sync/clear when the game is fully idle (not started AND not finished)
  useEffect(() => {
    if (!isStarted && !isFinished) {
      setTimer(timeMode);
      setTimeline([]);
    }
  }, [timeMode, isStarted, isFinished]);

  const getWpmSnapshot = (elapsedSeconds: number) => {
    if (elapsedSeconds <= 0) return 0;
    const currentTyped = typedRef.current;
    const currentText = textRef.current;
    const correctChars = currentTyped.split("").filter((char, idx) => char === currentText[idx]).length;
    return Math.round((correctChars / 5) / (elapsedSeconds / 60));
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isStarted && timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => {
          if (prevTimer <= 1) {
            setIsFinished(true);
            setIsStarted(false);
            clearInterval(interval);
            return 0;
          }
          
          const nextSecond = prevTimer - 1;
          const elapsed = timeMode - nextSecond;
          const currentWPM = getWpmSnapshot(elapsed);
          
          setTimeline((prev) => [...prev, { second: elapsed, wpm: currentWPM }]);
          return nextSecond;
        });
      }, 1000);
    }
    
    return () => clearInterval(interval);
  }, [isStarted, timeMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isFinished) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      if (!isStarted && timer > 0 && e.key.length === 1) {
        setIsStarted(true);
      }

      if (e.key === "Backspace") {
        setTyped((prev) => prev.slice(0, -1));
      } else if (e.key.length === 1 && typed.length < text.length) {
        setTyped((prev) => prev + e.key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [typed, text, isStarted, isFinished, timer]);

  const calculateAccuracy = () => {
    if (typed.length === 0) return 100;
    const correctChars = typed.split("").filter((char, idx) => char === text[idx]).length;
    return Math.round((correctChars / typed.length) * 100);
  };

  const handleReset = () => {
    const freshWords = generateWords();
    setText(freshWords);
    textRef.current = freshWords;
    setTyped("");
    typedRef.current = "";
    setTimer(timeMode);
    setIsStarted(false);
    setIsFinished(false);
    setTimeline([]);
  };

  const generateSvgPath = () => {
    if (timeline.length === 0) return "";
    const maxWpm = Math.max(...timeline.map((p) => p.wpm), 60);
    const width = 500;
    const height = 120;
    
    return timeline
      .map((point, index) => {
        const x = (point.second / timeMode) * width;
        const y = height - (point.wpm / maxWpm) * height;
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-between p-8 font-mono select-none" data-theme={theme}>
      <header className="w-full max-w-4xl flex justify-between items-center py-4">
        <h1 className="text-3xl font-bold tracking-wider text-[var(--main-color)]">⚓ typeanchor</h1>
        
        <div className="flex items-center gap-6">
          {!isStarted && !isFinished && (
            <div className="flex gap-3 text-xs border border-[var(--sub-color)] rounded px-2 py-1">
              {[15, 30, 60].map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeMode(t)}
                  className={`transition ${timeMode === t ? "text-[var(--main-color)] font-bold" : "opacity-40 hover:opacity-80"}`}
                >
                  {t}s
                </button>
              ))}
            </div>
          )}
          <button 
            onClick={() => setTheme(theme === "default" ? "matrix" : "default")}
            className="opacity-60 hover:opacity-100 transition border border-[var(--sub-color)] px-2 py-1 rounded text-xs tracking-wider"
          >
            🎨 theme
          </button>
        </div>
      </header>

      <main className="w-full max-w-4xl flex-grow flex flex-col justify-center my-12 relative">
        {!isFinished ? (
          <>
            <div className="flex gap-8 text-2xl font-bold mb-6 text-[var(--main-color)]">
              <div>{timer}s</div>
              {isStarted && <div className="text-sm self-end opacity-60">Live WPM: {getWpmSnapshot(timeMode - timer)}</div>}
            </div>

            <div className="text-2xl leading-relaxed tracking-wide text-justify break-words text-[var(--sub-color)]">
              {text.split("").map((char, index) => {
                let color = "var(--sub-color)";
                let isCurrent = index === typed.length;

                if (index < typed.length) {
                  color = typed[index] === char ? "var(--text-color)" : "var(--error-color)";
                }

                return (
                  <span key={index} className="relative" style={{ color }}>
                    {isCurrent && (
                      <span className="absolute -left-[2px] top-1 w-[2px] h-[1.25em] bg-[var(--main-color)] animate-blink" />
                    )}
                    {char}
                  </span>
                );
              })}
            </div>
          </>
        ) : (
          <div className="w-full flex flex-col md:flex-row gap-12 items-center justify-between">
            <div className="flex flex-col items-start gap-4 min-w-[220px]">
              <h2 className="text-lg uppercase tracking-widest opacity-40 text-[var(--text-color)]">Performance Summary</h2>
              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-6xl font-bold block text-[var(--main-color)]">{getWpmSnapshot(timeMode)}</span>
                  <span className="text-xs opacity-50 uppercase tracking-wider">wpm</span>
                </div>
                <div>
                  <span className="text-6xl font-bold block text-[var(--text-color)]">{calculateAccuracy()}%</span>
                  <span className="text-xs opacity-50 uppercase tracking-wider">accuracy</span>
                </div>
              </div>
            </div>

            <div className="flex-grow w-full max-w-[550px] bg-[var(--bg-color)] border border-[var(--sub-color)]/20 p-6 rounded-xl">
              <p className="text-[10px] opacity-40 uppercase tracking-widest mb-6">Real-time Speed Consistency</p>
              <div className="h-[120px] w-full relative">
                {timeline.length > 0 ? (
                  <svg viewBox="0 0 500 120" className="w-full h-full overflow-visible">
                    <path
                      d={generateSvgPath()}
                      fill="none"
                      stroke="var(--main-color)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <div className="text-xs opacity-30 absolute inset-0 flex items-center justify-center">No timeline data points recorded</div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="w-full max-w-4xl flex justify-center py-6">
        <button
          onClick={handleReset}
          className="px-6 py-3 rounded-lg text-sm font-bold tracking-wider uppercase transition-all transform active:scale-95 bg-[var(--sub-color)] text-[var(--bg-color)] hover:bg-[var(--main-color)]"
        >
          {isFinished ? "restart" : "reset"}
        </button>
      </footer>
    </div>
  );
}