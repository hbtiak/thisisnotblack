"use client";

import React, { useState, useRef, useEffect } from "react";
import { Flame, Lightbulb, Send, Share2, Sparkles, History } from "lucide-react";
import { TODAYS_PUZZLE } from "@/data/puzzle";

interface Attempt {
  text: string;
  mode: "guess" | "ask";
  closeness: number;
  reply: string;
}

export default function ThisIsNotBlack() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [maxCloseness, setMaxCloseness] = useState(12);
  const [narratorReply, setNarratorReply] = useState(
    "Drag across the dark to inspect, or tell me what you see."
  );
  const [isSolved, setIsSolved] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [streak, setStreak] = useState(1);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedStreak = localStorage.getItem("tinb_streak");
    if (savedStreak) {
      setStreak(parseInt(savedStreak, 10) || 1);
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  const handleSubmit = async (mode: "guess" | "ask") => {
    if (!input.trim() || loading || isSolved) return;

    const userText = input.trim();
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: userText,
          mode,
          history: history.map((h) => h.text),
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const newCloseness = data.isSolved ? 100 : Math.min(99, Math.max(0, data.closeness));
      setMaxCloseness((prev) => Math.max(prev, newCloseness));
      setNarratorReply(data.narratorReply);
      setHistory((prev) => [
        { text: userText, mode, closeness: newCloseness, reply: data.narratorReply },
        ...prev,
      ]);

      if (data.isSolved) {
        setIsSolved(true);
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        localStorage.setItem("tinb_streak", String(nextStreak));
      }
    } catch {
      setNarratorReply("Static interferes. Check your API key or try again.");
    } finally {
      setLoading(false);
    }
  };

  const triggerHint = () => {
    if (hintsUsed >= 2 || isSolved) return;
    const hintText = TODAYS_PUZZLE.hints[hintsUsed];
    setHintsUsed((h) => h + 1);
    setMaxCloseness((prev) => Math.min(85, prev + 25));
    setNarratorReply(`Hint: ${hintText}`);
  };

  const handleShare = () => {
    const shareText = `thisisnotblack #${TODAYS_PUZZLE.id}\n🔦 Illuminated in ${history.length} ${
      history.length === 1 ? "attempt" : "attempts"
    }\n💡 Hints: ${hintsUsed}/2`;
    navigator.clipboard.writeText(shareText);
    setNarratorReply("Score copied to clipboard.");
  };

  const spotlightRadius = isSolved ? 150 : 12 + maxCloseness * 0.55;

  return (
    <main className="min-h-screen bg-black text-white flex flex-col justify-between items-center px-4 py-6 select-none font-sans">
      {/* Top Minimal Header */}
      <header className="w-full max-w-md flex items-center justify-between text-xs tracking-widest uppercase text-zinc-400">
        <span className="font-mono text-base lowercase font-semibold text-white tracking-tight">
          thisisnotblack
        </span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-amber-400/90" title="Daily Streak">
            <Flame className="w-3.5 h-3.5" /> {streak}
          </span>
          <button
            type="button"
            onClick={triggerHint}
            disabled={hintsUsed >= 2 || isSolved}
            title="Use Hint"
            className="flex items-center gap-1 hover:text-white disabled:opacity-40 transition"
          >
            <Lightbulb className="w-3.5 h-3.5" /> {hintsUsed}/2
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              title="Toggle Attempt History"
              className="flex items-center gap-1 hover:text-white transition"
            >
              <History className="w-3.5 h-3.5" /> {history.length}
            </button>
          )}
        </div>
      </header>

      {/* Center Riddle & Reveal Canvas */}
      <section className="w-full max-w-md flex flex-col items-center text-center my-auto gap-6">
        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-zinc-500">
            Daily Riddle #{TODAYS_PUZZLE.id}
          </p>
          <h1 className="font-mono text-lg sm:text-xl text-zinc-100 leading-relaxed">
            &ldquo;{TODAYS_PUZZLE.clue}&rdquo;
          </h1>
        </div>

        {/* Interactive Darkness Canvas */}
        <div
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerEnter={() => setIsHovering(true)}
          onPointerLeave={() => setIsHovering(false)}
          className="relative w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden border border-zinc-900 bg-black cursor-crosshair shadow-[0_0_60px_rgba(255,255,255,0.03)]"
        >
          <img
            src={TODAYS_PUZZLE.imageUrl}
            alt="Hidden scene"
            className={`w-full h-full object-cover transition-all duration-1000 ${
              isSolved ? "grayscale-0 brightness-100" : "grayscale brightness-75"
            }`}
          />

          {!isSolved && (
            <div
              className="absolute inset-0 transition-opacity duration-500 pointer-events-none"
              style={{
                background: `radial-gradient(
                  circle ${spotlightRadius}% at ${isHovering ? mousePos.x : 50}% ${
                  isHovering ? mousePos.y : 50
                }%,
                  rgba(0, 0, 0, ${Math.max(0.05, 0.85 - maxCloseness / 100)}) 0%,
                  rgba(0, 0, 0, 0.99) 70%,
                  #000000 100%
                )`,
              }}
            />
          )}
        </div>

        {/* AI Narrator Output */}
        <div className="min-h-[3rem] flex items-center justify-center px-2">
          <p className="text-sm font-mono text-zinc-300 animate-fade-in">
            {loading ? "Listening to the dark..." : narratorReply}
          </p>
        </div>

        {/* Collapsible Attempt History */}
        {showHistory && history.length > 0 && (
          <div className="w-full max-h-32 overflow-y-auto rounded-xl border border-zinc-900 bg-zinc-950/90 p-3 text-left space-y-2">
            {history.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs font-mono border-b border-zinc-900 pb-1.5 last:border-none last:pb-0"
              >
                <span className="text-zinc-300 truncate pr-2">
                  [{item.mode === "ask" ? "?" : "!"}] {item.text}
                </span>
                <span className="text-amber-300 shrink-0">{item.closeness}%</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Input Dock */}
      <footer className="w-full max-w-md space-y-4">
        {!isSolved ? (
          <>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <span>Closeness: {maxCloseness}%</span>
                <span>
                  {maxCloseness > 75
                    ? "Burning hot..."
                    : maxCloseness > 40
                    ? "Warming up..."
                    : "Pitch dark"}
                </span>
              </div>
              <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-zinc-500 via-amber-300 to-white transition-all duration-700"
                  style={{ width: `${maxCloseness}%` }}
                />
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit("guess");
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask or guess what is hidden..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-zinc-600 rounded-full py-3.5 pl-5 pr-12 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="absolute right-2 p-2 text-zinc-400 hover:text-white disabled:opacity-30 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSubmit("ask")}
                disabled={loading || !input.trim()}
                className="px-4 py-1.5 rounded-full border border-zinc-800 text-xs font-mono text-zinc-400 hover:text-white hover:border-zinc-600 disabled:opacity-30 transition"
              >
                Ask AI
              </button>
              <button
                type="button"
                onClick={() => handleSubmit("guess")}
                disabled={loading || !input.trim()}
                className="px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-xs font-mono text-white hover:bg-zinc-800 disabled:opacity-30 transition"
              >
                Make Guess
              </button>
            </div>
          </>
        ) : (
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-3">
            <div className="flex items-center justify-center gap-1.5 text-amber-300 text-xs font-mono uppercase tracking-widest">
              <Sparkles className="w-4 h-4" /> Illuminated
            </div>
            <p className="text-base font-medium text-white">
              {TODAYS_PUZZLE.secretAnswer}
            </p>
            <button
              type="button"
              onClick={handleShare}
              className="w-full py-2.5 rounded-full bg-white text-black font-mono text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-zinc-200 transition"
            >
              <Share2 className="w-3.5 h-3.5" /> Share Result ({history.length}{" "}
              {history.length === 1 ? "attempt" : "attempts"})
            </button>
          </div>
        )}
      </footer>
    </main>
  );
}
