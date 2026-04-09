import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon, UsersIcon, PlayIcon, PlusIcon, MinusIcon } from "@phosphor-icons/react";

const LocalLobby = () => {
  const navigate = useNavigate();
  const [numPlayers, setNumPlayers] = useState(2);
  const [targetScore, setTargetScore] = useState(50);
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);

  const updateName = (idx, val) => {
    setNames((prev) => {
      const updated = [...prev];
      updated[idx] = val;
      return updated;
    });
  };

  const handleStart = () => {
    const state = { targetScore };
    for (let i = 0; i < numPlayers; i++) {
      state[`player${i + 1}`] = names[i] || `Player ${i + 1}`;
    }
    navigate("/local-game", { state });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra p-6 md:p-12 relative flex flex-col items-center justify-center">
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_top,black_40%,transparent_80%)] pointer-events-none z-0"></div>

      <button
        onClick={() => navigate("/dashboard")}
        className="absolute top-8 left-8 md:top-12 md:left-12 flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors uppercase font-bold text-[10px] tracking-widest z-10 group"
      >
        <ArrowLeftIcon
          size={16}
          className="group-hover:-translate-x-1 transition-transform"
        />
        Back to Dashboard
      </button>

      <div className="relative z-10 text-center max-w-lg w-full">
        <div className="mx-auto w-20 h-20 bg-orange-950/30 border border-orange-900/50 rounded-2xl flex items-center justify-center mb-8 relative">
          <UsersIcon size={40} className="text-orange-400" weight="duotone" />
        </div>

        <h1 className="text-5xl font-bebas tracking-wide mb-2 text-zinc-100">
          Local Co-op
        </h1>
        <p className="text-zinc-400 font-poppins mb-12 text-sm">
          Pass and play on the same device. Settle the score in person.
        </p>

        <div className="bg-[#0f0f11] border border-zinc-800/80 p-8 md:p-10 rounded-2xl relative text-left shadow-2xl">
          
          {/* Player Count Selector */}
          <div className="flex items-center justify-between mb-4 bg-[#18181b] border border-zinc-800 rounded-xl p-4">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Number of Players</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setNumPlayers((p) => Math.max(2, p - 1))}
                disabled={numPlayers <= 2}
                className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 transition-all"
              >
                <MinusIcon size={14} weight="bold" />
              </button>
              <span className="text-2xl font-mono font-bold text-orange-400 w-8 text-center">{numPlayers}</span>
              <button
                onClick={() => setNumPlayers((p) => Math.min(4, p + 1))}
                disabled={numPlayers >= 4}
                className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 transition-all"
              >
                <PlusIcon size={14} weight="bold" />
              </button>
            </div>
          </div>

          {/* Target Score Selector */}
          <div className="flex items-center justify-between mb-8 bg-[#18181b] border border-zinc-800 rounded-xl p-4">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Target Score to Win</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setTargetScore((p) => Math.max(10, p - 10))}
                disabled={targetScore <= 10}
                className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 transition-all"
              >
                <MinusIcon size={14} weight="bold" />
              </button>
              <span className="text-2xl font-mono font-bold text-orange-400 w-10 text-center">{targetScore}</span>
              <button
                onClick={() => setTargetScore((p) => Math.min(200, p + 10))}
                disabled={targetScore >= 200}
                className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 transition-all"
              >
                <PlusIcon size={14} weight="bold" />
              </button>
            </div>
          </div>

          {/* Player Name Inputs */}
          <div className="flex flex-col gap-6 mb-8">
            {Array.from({ length: numPlayers }).map((_, i) => (
              <div key={i} className="space-y-2">
                <label className="block text-zinc-500 text-[10px] font-bold uppercase tracking-widest">
                  Player {i + 1} Name{" "}
                  {i === 0 && <span className="text-orange-400/80">(Starts First)</span>}
                </label>
                <input
                  type="text"
                  value={names[i]}
                  onChange={(e) => updateName(i, e.target.value)}
                  className="w-full bg-[#18181b] border border-zinc-800 rounded-xl px-4 py-3.5 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/30 transition-all font-mono text-sm"
                />
              </div>
            ))}
          </div>

          <button 
            onClick={handleStart}
            className="w-full bg-[#18181b] text-white font-bold uppercase tracking-widest py-3.5 rounded-xl border-2 border-[#fb923c] shadow-[0px_4px_0px_0px_#fb923c] hover:bg-[#27272a] hover:-translate-y-0.5 hover:shadow-[0px_6px_0px_0px_#fb923c] active:shadow-[0px_0px_0px_0px_#fb923c] active:translate-y-1 transition-all flex items-center justify-center gap-2"
          >
            <PlayIcon size={20} weight="fill" /> Start Local Match
          </button>
        </div>
      </div>
    </div>
  );
};

export default LocalLobby;
