import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, TrophyIcon, PlayIcon, EyeSlashIcon, CheckCircleIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { AnimatePresence } from "framer-motion";
import Token from "./Token";
import Card from "./Card";
import {
  createInitialHand,
  generateRule,
  resolveRound,
  calculateDynamicScore,
  resetPlayersForNewRound,
  generateInitialTikiLine,
} from "./localEngine";

const STEP_DELAY_MS = 1500; // Increased delay to allow animations to fully play out

const LocalGame = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const playerNames = (() => {
    const s = location.state || {};
    const names = [];
    if (s.player1) names.push(s.player1);
    if (s.player2) names.push(s.player2);
    if (s.player3) names.push(s.player3);
    if (s.player4) names.push(s.player4);
    if (names.length < 2) return ["Player 1", "Player 2"];
    return names;
  })();
  const numPlayers = playerNames.length;
  const targetScore = location.state?.targetScore || 50;

  // ===== CORE STATE =====
  const [tikiLine, setTikiLine] = useState([]); // Now an array of { id, color }
  const [players, setPlayers] = useState([]);
  const [logs, setLogs] = useState([]);

  // ===== ROUND TRACKING =====
  const [currentRound, setCurrentRound] = useState(1);
  const [roundStatus, setRoundStatus] = useState("selecting");
  const [selectingPlayerIndex, setSelectingPlayerIndex] = useState(0);
  const [passScreen, setPassScreen] = useState(false);

  // ===== LOCAL UI STATE =====
  const [selectedCards, setSelectedCards] = useState([]);
  const [pendingCard, setPendingCard] = useState(null);

  // ===== RESOLUTION ANIMATION STATE =====
  const [resolveSteps, setResolveSteps] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [activeTargets, setActiveTargets] = useState([]); // which colors are being acted on right now
  const [activeActionLabel, setActiveActionLabel] = useState(null);

  const [roundScoreData, setRoundScoreData] = useState(null);

  useEffect(() => {
    initializeRound(1, null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const initializeRound = (roundNum, existingPlayers) => {
    const line = generateInitialTikiLine();
    setTikiLine(line);

    if (!existingPlayers) {
      const initialPlayers = playerNames.map((name) => ({
        name,
        hand: createInitialHand(),
        rule: generateRule(),
        selectedCards: [],
        totalScore: 0,
        roundScore: 0,
        hasSelected: false,
        scoreHistory: [],
      }));
      setPlayers(initialPlayers);
    } else {
      setPlayers(resetPlayersForNewRound(existingPlayers));
    }

    setSelectingPlayerIndex(0);
    setPassScreen(false);
    setSelectedCards([]);
    setPendingCard(null);
    setResolveSteps([]);
    setCurrentStepIndex(-1);
    setActiveTargets([]);
    setActiveActionLabel(null);
    setRoundScoreData(null);
    setRoundStatus("selecting");
    setLogs((prev) => [
      ...prev,
      `══════════════════════════════`,
      `Round ${roundNum} begins! Target Score: ${targetScore}`,
      `${playerNames[0]}, select your 2 cards.`,
    ]);
  };

  const addLog = useCallback((msg) => setLogs((prev) => [...prev, msg]), []);
  const activePlayer = roundStatus === "selecting" ? players[selectingPlayerIndex] : null;

  const handleCardClick = (card) => {
    if (roundStatus !== "selecting") return;
    const existingIdx = selectedCards.findIndex((s) => s.card.id === card.id);
    if (existingIdx !== -1) {
      setSelectedCards((prev) => prev.filter((_, i) => i !== existingIdx));
      if (pendingCard?.card?.id === card.id) setPendingCard(null);
      return;
    }
    if (selectedCards.length >= 2) return;
    if (card.type === "move") {
      setPendingCard({ card, needs: 1, targets: [] });
    } else if (card.type === "swap") {
      setPendingCard({ card, needs: 2, targets: [] });
    } else {
      setSelectedCards((prev) => [...prev, { card, target1: null, target2: null }]);
    }
  };

  const handleTikiClickForTarget = (color) => {
    if (!pendingCard) return;
    const newTargets = [...pendingCard.targets, color];
    if (newTargets.length === pendingCard.needs) {
      setSelectedCards((prev) => [
        ...prev,
        { card: pendingCard.card, target1: newTargets[0], target2: newTargets[1] || null },
      ]);
      setPendingCard(null);
    } else {
      setPendingCard({ ...pendingCard, targets: newTargets });
    }
  };

  const handleLockIn = () => {
    if (selectedCards.length !== 2) return;
    const cardsWithTargets = selectedCards.map((s) => ({
      ...s.card,
      target1: s.target1,
      target2: s.target2,
    }));
    setPlayers((prev) => {
      const updated = [...prev];
      updated[selectingPlayerIndex] = {
        ...updated[selectingPlayerIndex],
        selectedCards: cardsWithTargets,
        hand: updated[selectingPlayerIndex].hand.filter(
          (h) => !cardsWithTargets.map((c) => c.id).includes(h.id)
        ),
        hasSelected: true,
      };
      return updated;
    });
    addLog(`${playerNames[selectingPlayerIndex]} locked in their 2 cards.`);
    setSelectedCards([]);
    setPendingCard(null);

    const nextUnselected = selectingPlayerIndex + 1;
    if (nextUnselected >= numPlayers) {
      setRoundStatus("waiting");
      addLog("All players have selected their cards!");
    } else {
      setPassScreen(true);
    }
  };

  // ===== RESOLUTION FLOW EXECUTION (ASYNC QUEUE) =====
  const handleStartResolve = async () => {
    const { steps, finalLine } = resolveRound(tikiLine, players);
    setResolveSteps(steps);
    setCurrentStepIndex(-1);
    setRoundStatus("resolving");
    addLog("--- Resolution starting ---");

    // We use an async loop to wait for Framer Motion to complete transitions
    for (let stepIdx = 0; stepIdx < steps.length; stepIdx++) {
      const step = steps[stepIdx];

      if (stepIdx > 0 && steps[stepIdx - 1].phase === "A" && step.phase === "B") {
        addLog("--- Phase A complete. Starting Phase B (2nd cards) ---");
        setActiveActionLabel("Starting Phase B...");
        await new Promise((r) => setTimeout(r, 1000));
      }
      if (stepIdx === 0) {
        addLog("--- Phase A: Executing all 1st cards ---");
      }

      // 1. Highlight targets
      let targets = [];
      if (step.card.type === "move" && step.card.target1) targets = [step.card.target1];
      if (step.card.type === "swap") targets = [step.card.target1, step.card.target2];
      if (step.card.type === "topple") {
        // Active targets for topple are the front-most elements (count)
        targets = tikiLine.slice(0, step.card.value || 1).map(t => t.color);
      }
      
      setActiveTargets(targets);
      setActiveActionLabel(`${step.playerName}: ${step.card.type.toUpperCase()} ${step.card.value || ''}`);
      addLog(`[Phase ${step.phase}] ${step.logMessage}`);
      setCurrentStepIndex(stepIdx);

      // Wait a moment so players see the highlight BEFORE it moves
      await new Promise((r) => setTimeout(r, 600));

      // 2. Trigger the layout change (Framer Motion activates)
      setTikiLine(step.lineAfter);

      // Wait for the animation to finish + buffer
      await new Promise((r) => setTimeout(r, STEP_DELAY_MS));

      // Clear highlights before next step
      setActiveTargets([]);
      setActiveActionLabel(null);
    }

    // After loop completes
    finalizeRound(finalLine);
  };

  const finalizeRound = (finalLine) => {
    const scoredPlayers = players.map((p) => {
      const { score, breakdown } = calculateDynamicScore(finalLine, p.rule);
      return {
        ...p,
        roundScore: score,
        totalScore: p.totalScore + score,
        scoreHistory: [...p.scoreHistory, score],
      };
    });
    setPlayers(scoredPlayers);
    setTikiLine(finalLine); // Ensures states match perfectly

    const scoreData = scoredPlayers.map((p) => ({
      name: p.name,
      roundScore: p.roundScore,
      totalScore: p.totalScore,
      rule: p.rule,
      breakdown: calculateDynamicScore(finalLine, p.rule).breakdown,
    }));
    setRoundScoreData({ finalLine, scores: scoreData });

    addLog("--- Resolution Complete ---");
    scoredPlayers.forEach((p) => {
      addLog(`${p.name} scored ${p.roundScore} pts (total: ${p.totalScore})`);
    });

    setRoundStatus("round_scoring");
  };

  const handleNextRound = () => {
    const gameFinished = players.some(p => p.totalScore >= targetScore);
    if (gameFinished) {
      setRoundStatus("game_over");
      addLog(`══════════════════════════════`);
      addLog(`GAME OVER — Final standings:`);
      const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);
      sorted.forEach((p, i) => addLog(`#${i + 1} ${p.name}: ${p.totalScore} pts`));
    } else {
      setRoundStatus("round_transition");
      setCurrentRound(cr => cr + 1);
    }
  };

  // ... [Interstitial rendering blocks remain mostly identical, 
  // but updated to handle {id, color} mapping] ...

  if (passScreen) {
    const nextName = playerNames[selectingPlayerIndex + 1];
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra flex flex-col items-center justify-center p-4">
        <EyeSlashIcon size={64} className="text-purple-400 mb-6 animate-pulse" />
        <h2 className="text-4xl md:text-6xl font-bebas tracking-wider text-white mb-4">Pass the Device</h2>
        <p className="text-zinc-400 text-sm mb-2 text-center max-w-xs">
          Hand the device to <span className="text-lime-400 font-bold">{nextName}</span>.
        </p>
        <button onClick={() => {setPassScreen(false); setSelectingPlayerIndex(selectingPlayerIndex+1);}} className="mt-8 bg-lime-500 text-zinc-950 font-bold uppercase tracking-widest py-4 px-12 rounded-xl">
          I'm {nextName} — Show My Cards
        </button>
      </div>
    );
  }

  if (roundStatus === "waiting") {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra flex flex-col items-center justify-center p-4">
        <h2 className="text-4xl md:text-6xl font-bebas tracking-wider text-white mb-2">All Players Ready!</h2>
        <button onClick={() => setRoundStatus("revealed")} className="mt-6 bg-yellow-500 text-zinc-950 font-bold uppercase tracking-widest py-4 px-12 rounded-xl hover:bg-yellow-400 transition-colors text-sm">
          Reveal All Cards
        </button>
      </div>
    );
  }

  // ================================================================
  // RENDER: REVEAL
  // ================================================================
  if (roundStatus === "revealed") {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra flex flex-col items-center pt-16 pb-12 px-4">
        <h2 className="text-4xl md:text-5xl font-bebas tracking-wider text-white mb-8">Cards Revealed</h2>
        <div className="w-full max-w-4xl grid gap-4 mb-10" style={{ gridTemplateColumns: `repeat(${Math.min(numPlayers, 4)}, 1fr)` }}>
          {players.map((p, i) => (
            <div key={i} className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5">
              <p className="text-xs font-bold text-zinc-400 mb-3 border-b border-zinc-800 pb-2">{p.name}</p>
              {p.selectedCards.map((card, ci) => (
                <div key={ci} className="bg-[#0f172a] border border-zinc-700 rounded-lg p-2 mb-2">
                  <span className="text-xs font-bold text-lime-400">{card.type} {card.value||''}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="bg-[#18181b] border border-zinc-800 rounded-xl p-4 mb-8 flex gap-2 justify-center">
          {tikiLine.map((token) => <Token key={token.id} color={token.color} />)}
        </div>
        <button onClick={handleStartResolve} className="bg-yellow-500 text-zinc-950 font-bold uppercase py-4 px-12 rounded-xl">
          Start Animated Resolution
        </button>
      </div>
    );
  }

  // ================================================================
  // RENDER: ANIMATED RESOLUTION
  // ================================================================
  if (roundStatus === "resolving") {
    const progress = resolveSteps.length > 0 ? ((currentStepIndex + 1) / resolveSteps.length) * 100 : 0;
    
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra flex flex-col items-center pt-16 pb-12 px-4">
        <h2 className="text-3xl font-bebas tracking-wider text-yellow-400 mb-2 animate-pulse">Resolving...</h2>
        <div className="w-full max-w-xl h-1 bg-zinc-800 rounded-full mb-6">
          <div className="h-full bg-yellow-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
        </div>
        
        {/* Active Action Display */}
        <div className="h-16 mb-4 flex items-center justify-center">
          {activeActionLabel && (
            <div className="bg-white/10 border border-white/20 px-6 py-2 rounded-full backdrop-blur-sm text-yellow-400 font-bold uppercase tracking-widest text-sm shadow-[0_0_20px_rgba(255,255,255,0.1)]">
              {activeActionLabel}
            </div>
          )}
        </div>

        {/* Animated Tiki Line using AnimatePresence for Topples */}
        <div className="w-full max-w-3xl bg-[#18181b] border border-zinc-800 rounded-3xl p-6 flex flex-col items-center relative mb-6 shadow-2xl">
          <div className="w-full max-w-[600px] flex gap-2 justify-center py-8 relative">
            <AnimatePresence mode="popLayout">
              {[...tikiLine].reverse().map((token) => (
                <Token 
                  key={token.id} 
                  color={token.color} 
                  isTargeted={activeTargets.includes(token.color)} 
                />
              ))}
            </AnimatePresence>
          </div>
        </div>

        <div className="w-full max-w-xl h-40 overflow-y-auto border border-zinc-800 rounded bg-black/50 p-3 font-mono text-[10px] text-zinc-400 flex flex-col-reverse">
          {[...logs].reverse().map((log, i) => (
            <div key={i} className={`py-0.5 ${log.startsWith("---") ? "text-yellow-500 font-bold" : "opacity-60"}`}>{log}</div>
          ))}
        </div>
      </div>
    );
  }

  // ================================================================
  // RENDER: SCORING / ENDGAMES / SELECTION (Standard Flow)
  // ================================================================
  if (roundStatus === "round_scoring" && roundScoreData) {
    const gameFinished = players.some(p => p.totalScore >= targetScore);
    const sorted = [...roundScoreData.scores].sort((a, b) => b.totalScore - a.totalScore);

    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra flex flex-col items-center pt-16 pb-12 px-4">
        <h2 className="text-4xl md:text-5xl text-white mb-4 font-bebas tracking-wider">Round {currentRound} Results</h2>
        <div className="bg-[#18181b] p-4 border border-zinc-800 rounded-xl mb-8 flex gap-2 relative">
          <span className="absolute -top-3 left-4 bg-zinc-900 border border-zinc-700 px-3 py-0.5 rounded-full text-[10px] text-zinc-400 font-bold uppercase">Final Board</span>
          {roundScoreData.finalLine.map((token, idx) => (
            <Token key={token.id} color={token.color} className={idx < 3 ? "ring-2 ring-yellow-500" : "opacity-40"} />
          ))}
        </div>

        {/* Per-player scoring cards */}
        <div className="w-full max-w-4xl grid gap-4 mb-8" style={{ gridTemplateColumns: `repeat(${Math.min(numPlayers, 4)}, 1fr)` }}>
          {sorted.map((p, i) => (
            <div key={i} className={`bg-[#18181b] border rounded-2xl p-5 relative overflow-hidden ${i === 0 ? "border-yellow-500/40 shadow-[0_0_15px_rgba(250,204,21,0.1)]" : "border-zinc-800"}`}>
              {p.roundScore > 0 && <div className="absolute -top-4 -right-4 w-16 h-16 bg-lime-500/20 blur-xl rounded-full"></div>}
              
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">{p.name}</p>
              
              {/* Dynamic Rule Eval */}
              <div className="mb-3 p-2 bg-[#0f0f11] rounded border border-zinc-800">
                <span className="text-[10px] text-zinc-600 uppercase font-bold block mb-1">Contract:</span>
                <p className="text-xs text-zinc-300">
                  <span className="uppercase font-bold" style={{ color: p.rule.color }}>{p.rule.color}</span> ≤ {p.rule.maxPosition} for +{p.rule.points} pts
                </p>
              </div>
              
              {/* Breakdown */}
              {p.breakdown.length > 0 && (
                <div className="space-y-1 mb-3">
                  {p.breakdown.map((b, bi) => (
                    <p key={bi} className={`text-[10px] font-mono leading-relaxed ${b.startsWith("Success") ? "text-lime-400" : "text-zinc-500"}`}>{b}</p>
                  ))}
                </div>
              )}
              
              <div className="border-t border-zinc-800 pt-2 flex justify-between items-end relative z-10">
                <div>
                  <p className="text-[10px] text-zinc-600 uppercase font-bold">This Round</p>
                  <div className="flex items-center gap-2">
                    <p className={`text-2xl font-mono ${p.roundScore > 0 ? "text-lime-400" : "text-zinc-600"}`}>+{p.roundScore}</p>
                    {p.roundScore > 0 && (
                      <span className="text-[10px] bg-lime-500 text-black px-1.5 py-0.5 rounded font-bold animate-bounce uppercase">Paid</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-zinc-600 uppercase font-bold">Total</p>
                  <p className="text-2xl font-mono text-yellow-400">{p.totalScore}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button onClick={handleNextRound} className="bg-lime-500 text-zinc-950 font-bold uppercase tracking-widest py-4 px-12 rounded-xl hover:bg-lime-400 transition-colors">
          {gameFinished ? "See Final Results" : "Next Round"} <ArrowRightIcon size={16} weight="bold" className="inline ml-2" />
        </button>
      </div>
    );
  }

  if (roundStatus === "round_transition") {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 flex flex-col items-center justify-center">
        <h2 className="text-6xl font-bebas text-white mb-4">Round {currentRound}</h2>
        <button onClick={() => initializeRound(currentRound, players)} className="bg-lime-500 text-zinc-950 font-bold py-4 px-12 rounded-xl">
          Begin Round
        </button>
      </div>
    );
  }

  if (roundStatus === "game_over") {
    const sorted = [...players].sort((a,b) => b.totalScore - a.totalScore);
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 flex flex-col items-center justify-center">
        <TrophyIcon size={80} className="text-yellow-400 mb-6" />
        <h2 className="text-6xl font-bebas text-white mb-4">{sorted[0].name} Wins!</h2>
        <p className="text-zinc-500">Target score of {targetScore} reached.</p>
        <div className="mt-8">
          {sorted.map(p => <div key={p.name} className="text-xl">{p.name}: {p.totalScore} pts</div>)}
        </div>
      </div>
    );
  }

  if (!activePlayer || players.length < 2) return <div>Loading...</div>;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra pt-20 pb-12 px-4 flex flex-col items-center">
      <div className="w-full max-w-5xl flex flex-col gap-6">
        
        {/* Status Bar */}
        <div className="flex justify-between bg-[#0f0f11] border border-zinc-800 p-4 rounded-xl">
          <div className="flex gap-4">
            <span className="bg-zinc-900 border border-lime-500/50 text-lime-400 px-4 py-1.5 rounded-full text-xs font-bold uppercase">{activePlayer.name}'s Turn</span>
            <span className="bg-purple-500/20 text-purple-400 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest">Target: {targetScore}</span>
            {pendingCard && (
              <span className="bg-yellow-400/10 text-yellow-400 px-3 py-1.5 rounded animate-pulse text-xs font-bold">Select Target...</span>
            )}
          </div>
          <div className="text-right">
            <span className="text-[10px] text-zinc-500 font-bold uppercase">Score: </span>
            <span className="text-lg text-yellow-400 font-mono font-bold leading-none">{activePlayer.totalScore}</span>
          </div>
        </div>

        {/* Dynamic Contract Display */}
        <div className="bg-[#18181b] border border-zinc-800 rounded-xl px-5 py-4 flex items-center justify-between shadow-[0_4px_15px_rgba(0,0,0,0.4)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: activePlayer.rule.color }}></div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest block mb-1">Your Round Contract</span>
            <p className="text-sm text-zinc-300">
              If <span className="font-bebas text-lg px-2 py-0.5 rounded uppercase" style={{ color: activePlayer.rule.color, backgroundColor: `${activePlayer.rule.color}20`, border: `1px solid ${activePlayer.rule.color}40`, textShadow: `0 0 10px ${activePlayer.rule.color}` }}>{activePlayer.rule.color}</span> is in position <span className="font-mono text-orange-400 font-bold">≤ {activePlayer.rule.maxPosition}</span>, earn <span className="font-mono text-yellow-400 font-bold text-lg">+{activePlayer.rule.points} pts</span>.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-500 text-[10px] font-mono tracking-widest hidden sm:block">
            SECRET
          </div>
        </div>

        {/* Tiki Line rendering objects */}
        <div className="w-full bg-[#18181b] border border-zinc-800 rounded-3xl p-8 flex justify-center overflow-hidden">
          <div className="flex gap-2 relative">
            <AnimatePresence>
              {[...tikiLine].reverse().map((token) => (
                <Token 
                  key={token.id} 
                  color={token.color} 
                  onClick={() => handleTikiClickForTarget(token.color)} 
                  isSelected={pendingCard?.targets?.includes(token.color)}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl">
          <div className="flex justify-between mb-4 border-b border-zinc-800 pb-2">
            <h3 className="text-sm font-bold text-zinc-400 uppercase">Hand</h3>
            <button onClick={handleLockIn} disabled={selectedCards.length !== 2} className="bg-lime-500 text-black font-bold uppercase px-6 py-2 rounded text-xs disabled:opacity-30">Lock In</button>
          </div>
          <div className="flex flex-wrap gap-4">
            {activePlayer.hand.map((card) => {
              const selectedIdx = selectedCards.findIndex(s => s.card.id === card.id);
              return <Card key={card.id} card={card} isSelected={selectedIdx !== -1} selectionIndex={selectedIdx + 1} onClick={() => handleCardClick(card)} />;
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default LocalGame;
