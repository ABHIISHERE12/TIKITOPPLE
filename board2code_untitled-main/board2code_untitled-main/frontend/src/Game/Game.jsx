import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, TrophyIcon, ShieldCheckIcon, PlayIcon, CheckCircleIcon } from "@phosphor-icons/react";
import Token from "./Token";
import Card from "./Card";
import { useSocket } from "../context/SocketContext";

const Game = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { socket } = useSocket();
  
  const initialPlayerName = location.state?.player1 || "Player 1";
  const [playerName, setPlayerName] = useState(initialPlayerName);
  
  // Game State
  const [gameState, setGameState] = useState(null);
  const [roomId, setRoomId] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  
  // Local UI State
  const [selectedCards, setSelectedCards] = useState([]); // [{ card, target1, target2 }]
  const [pendingSelection, setPendingSelection] = useState(null); // { card, needs: 1 | 2, targets: [] }

  useEffect(() => {
    if (!socket) return;

    socket.on("gameStateUpdated", (state) => {
      setGameState(state);
      // Reset local selection when round progresses
      if (state.roundPhase !== 'selection') {
          setSelectedCards([]);
          setPendingSelection(null);
      }
    });

    return () => {
      socket.off("gameStateUpdated");
    };
  }, [socket]);

  const handleCreateGame = () => {
    socket.emit("createGame", { playerName }, (response) => {
      if (response.success) setRoomId(response.roomId);
      else alert(response.message);
    });
  };

  const handleJoinGame = () => {
    if (!joinRoomId) return;
    socket.emit("joinGame", { roomId: joinRoomId, playerName }, (response) => {
      if (response.success) setRoomId(response.roomId);
      else alert(response.message);
    });
  };

  const handleStartGame = () => {
    if (!roomId) return;
    socket.emit("startGame", { roomId }, (r) => {
      if(!r.success) alert(r.message);
    });
  };

  const handleCardClick = (card) => {
    if (gameState?.roundPhase !== 'selection') return;
    const me = gameState.players.find(p => p.socketId === socket.id);
    if (!me || me.selectedCards.length > 0) return; // already locked in

    // Check if already selected, then deselect
    const existingIdx = selectedCards.findIndex(s => s.card.id === card.id);
    if (existingIdx !== -1) {
        setSelectedCards(prev => prev.filter((_, i) => i !== existingIdx));
        if (pendingSelection?.card?.id === card.id) setPendingSelection(null);
        return;
    }

    if (selectedCards.length >= 2 && !pendingSelection) {
        alert("You can only select exactly 2 cards.");
        return;
    }

    if (card.type === 'move') {
        setPendingSelection({ card, needs: 1, targets: [] });
    } else if (card.type === 'swap') {
        setPendingSelection({ card, needs: 2, targets: [] });
    } else {
        // No targets needed
        setSelectedCards(prev => [...prev, { card, target1: null, target2: null }]);
    }
  };

  const handleTikiClick = (color) => {
      if (!pendingSelection) return;
      
      const newTargets = [...pendingSelection.targets, color];
      
      if (newTargets.length === pendingSelection.needs) {
          // Completed requirement
          setSelectedCards(prev => [...prev, {
              card: pendingSelection.card,
              target1: newTargets[0],
              target2: newTargets[1] || null
          }]);
          setPendingSelection(null);
      } else {
          setPendingSelection({ ...pendingSelection, targets: newTargets });
      }
  };

  const handleSubmitCards = () => {
      if (selectedCards.length !== 2) return;
      
      const payload = selectedCards.map(s => ({
          ...s.card,
          target1: s.target1,
          target2: s.target2
      }));

      socket.emit("selectCards", { roomId, cards: payload }, (r) => {
          if(!r.success) alert(r.message);
      });
  };

  if (!gameState) {
      return (
        <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 flex items-center justify-center font-chakra">
            <div className="bg-[#18181b] p-8 rounded-2xl border border-zinc-800 flex flex-col gap-6 max-w-sm w-full shadow-xl">
                <h2 className="text-2xl font-bebas tracking-wide text-center">Tiki Topple</h2>
                <div>
                   <label className="text-xs uppercase font-bold text-zinc-500 mb-2 block">Player Name</label>
                   <input 
                     type="text" 
                     value={playerName} 
                     onChange={e => setPlayerName(e.target.value)}
                     className="w-full bg-[#0a0a0a] border border-zinc-700 rounded-lg px-4 py-2 text-white font-mono"
                   />
                </div>
                <button onClick={handleCreateGame} className="w-full bg-lime-500 text-zinc-950 font-bold uppercase py-3 rounded-lg hover:bg-lime-400 transition-colors">
                    Create New Game
                </button>
                <div className="flex items-center gap-2">
                    <div className="h-px bg-zinc-800 flex-1"></div>
                    <span className="text-xs text-zinc-600 font-bold uppercase">OR</span>
                    <div className="h-px bg-zinc-800 flex-1"></div>
                </div>
                <div className="flex gap-2">
                   <input 
                     type="text" 
                     placeholder="Room Code"
                     value={joinRoomId} 
                     onChange={e => setJoinRoomId(e.target.value.toUpperCase())}
                     className="flex-1 bg-[#0a0a0a] border border-zinc-700 rounded-lg px-4 py-2 text-white font-mono uppercase"
                   />
                   <button onClick={handleJoinGame} className="bg-zinc-700 text-zinc-100 font-bold px-4 rounded-lg hover:bg-zinc-600">Join</button>
                </div>
            </div>
        </div>
      );
  }

  const me = gameState.players.find(p => p.socketId === socket.id);
  const isHost = gameState.players[0].socketId === socket.id;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra relative flex flex-col pt-24 pb-12 overflow-x-hidden">
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none z-0"></div>

      {/* Header Info */}
      <div className="absolute top-8 left-8 z-10 flex gap-4 items-center">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors uppercase font-bold text-[10px] tracking-widest group">
            <ArrowLeftIcon size={16} className="group-hover:-translate-x-1 transition-transform" />
            Leave Room
          </button>
          <div className="px-3 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs font-mono">Room: {gameState.roomId}</div>
      </div>

      <div className="flex-1 relative z-10 max-w-7xl w-full mx-auto px-4 flex flex-col gap-8">
        
        {/* Waiting State */}
        {gameState.status === 'waiting' && (
            <div className="flex-1 flex flex-col items-center justify-center">
                <h1 className="text-4xl font-bebas tracking-widest text-lime-400 mb-8 blur-[0.5px]">Waiting for Players...</h1>
                <div className="bg-[#18181b] border border-zinc-800 rounded-2xl w-full max-w-md p-6">
                    <p className="text-xs uppercase tracking-widest text-zinc-500 mb-4 font-bold border-b border-zinc-800 pb-2">Players Joined</p>
                    <ul className="flex flex-col gap-2 mb-8">
                        {gameState.players.map((p, i) => (
                            <li key={i} className="flex justify-between items-center bg-[#0a0a0a] rounded px-4 py-2 border border-zinc-800/50">
                                <span className="font-bold">{p.name} {p.socketId === socket.id ? '(You)' : ''}</span>
                                {i === 0 && <span className="text-[10px] text-yellow-500 font-bold uppercase">Host</span>}
                            </li>
                        ))}
                    </ul>
                    {isHost && (
                        <button onClick={handleStartGame} disabled={gameState.players.length < 2} className="w-full flex items-center justify-center gap-2 bg-lime-500 text-zinc-950 disabled:opacity-50 font-bold uppercase py-3 rounded-lg hover:bg-lime-400 transition-colors">
                            <PlayIcon weight="bold" /> Start Game
                        </button>
                    )}
                </div>
            </div>
        )}

        {/* Playing State */}
        {gameState.status === 'playing' && (
            <div className="flex-1 flex flex-col items-center">
                
                {/* Status Bar */}
                <div className="w-full flex justify-between items-center bg-[#0f0f11] border border-zinc-800 p-4 rounded-xl shadow-lg mb-8">
                    <div className="flex items-center gap-4">
                        <div className="px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-white font-bold tracking-widest text-xs uppercase animate-pulse">
                            Phase: {gameState.roundPhase.toUpperCase()}
                        </div>
                        {pendingSelection && (
                            <div className="text-yellow-400 text-xs font-bold bg-yellow-400/10 px-3 py-1 rounded">
                                Select Target {pendingSelection.targets.length + 1} of {pendingSelection.needs} for {pendingSelection.card.type}
                            </div>
                        )}
                    </div>
                    
                    {me && (
                        <div className="flex gap-4 items-center">
                            <div className="text-right">
                                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Your Score</p>
                                <p className="text-xl font-mono text-lime-400 leading-none">{me.score}</p>
                            </div>
                            <div className="bg-[#151518] border border-zinc-700 rounded-lg p-2 group relative cursor-help flex items-center gap-2">
                                <ShieldCheckIcon size={20} className="text-zinc-400" />
                                <div className="flex gap-1">
                                    {me.secretColors.map(c => (
                                        <div key={c} className="w-4 h-4 rounded-full border border-white/20" style={{backgroundColor: c}}></div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Tiki Line (shared board) */}
                <div className="w-full bg-[#18181b] border border-zinc-800 rounded-3xl p-8 mb-8 relative flex shadow-2xl justify-center items-center overflow-x-auto min-h-[160px]">
                     <span className="absolute left-4 font-mono font-bold text-zinc-600 tracking-[0.3em] uppercase rotate-180" style={{writingMode: "vertical-rl"}}>BOTTOM</span>
                     
                     <div className="flex gap-2 px-8">
                         {/* We reverse to show index 0 (Top) on the right visually */}
                         {[...gameState.tikiLine].reverse().map((color, idx) => {
                             const actualIndex = gameState.tikiLine.length - 1 - idx;
                             return (
                                 <Token 
                                     key={color} 
                                     color={color} 
                                     onClick={() => handleTikiClick(color)}
                                     isSelected={pendingSelection?.targets?.includes(color)}
                                 />
                             )
                         })}
                     </div>

                     <span className="absolute right-4 font-mono font-bold text-yellow-500/50 tracking-[0.3em] uppercase rotate-180" style={{writingMode: "vertical-rl"}}>TOP</span>
                </div>

                {/* Player Hand Area */}
                <div className="w-full flex flex-col bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl">
                    <div className="flex justify-between items-center mb-4 border-b border-zinc-800 pb-2">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Your Hand</h3>
                        {gameState.roundPhase === 'selection' && (
                            <button 
                                onClick={handleSubmitCards} 
                                disabled={selectedCards.length !== 2 || me?.selectedCards?.length > 0}
                                className="flex items-center gap-2 bg-lime-500 text-zinc-950 disabled:opacity-30 disabled:bg-zinc-700 disabled:text-zinc-500 px-6 py-2 rounded font-bold uppercase text-xs"
                            >
                                <CheckCircleIcon size={16} weight="bold" /> Lock In
                            </button>
                        )}
                        {me?.selectedCards?.length > 0 && <span className="text-lime-400 text-xs font-bold uppercase ring-1 ring-lime-400/50 px-2 py-1 rounded">Locked</span>}
                    </div>
                    
                    <div className="flex flex-wrap gap-4 overflow-y-auto pb-4">
                        {me && me.hand.map(card => {
                            const selectedIndex = selectedCards.findIndex(s => s.card.id === card.id);
                            return (
                                <Card 
                                    key={card.id} 
                                    card={card} 
                                    isSelected={selectedIndex !== -1}
                                    selectionIndex={selectedIndex + 1}
                                    onClick={() => handleCardClick(card)}
                                />
                            )
                        })}
                    </div>
                </div>

                {/* Logs Area */}
                <div className="w-full mt-4 h-32 overflow-y-auto border border-zinc-800 rounded bg-black/50 p-2 font-mono text-[10px] text-zinc-400 flex flex-col-reverse">
                    {[...gameState.logs].reverse().map((log, i) => (
                        <div key={i} className="py-0.5 opacity-80 hover:opacity-100">{log}</div>
                    ))}
                </div>

            </div>
        )}

      </div>
    </div>
  );
};

export default Game;
