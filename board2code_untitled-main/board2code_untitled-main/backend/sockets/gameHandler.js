import Game from '../models/Game.js';
import { createInitialHand, shuffleArray, assignSecretColors, resolvePhase } from '../gameLogic/gameEngine.js';

const TIKI_COLORS = ["red", "blue", "green", "yellow", "purple", "orange"];

export const registerGameHandlers = (io, socket) => {
    
    socket.on('createGame', async (data, callback) => {
        try {
            const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
            const player = {
                socketId: socket.id,
                name: data.playerName || 'Player 1',
                secretColors: [],
                hand: [],
                selectedCards: [],
                score: 0
            };

            const game = new Game({
                roomId,
                status: 'waiting',
                tikiLine: shuffleArray(TIKI_COLORS),
                players: [player],
                logs: [`Game created by ${player.name}`]
            });
            await game.save();

            socket.join(roomId);
            callback({ success: true, roomId });
            io.to(roomId).emit('gameStateUpdated', game);
        } catch (error) {
            callback({ success: false, message: error.message });
        }
    });

    socket.on('joinGame', async (data, callback) => {
        try {
            const { roomId, playerName } = data;
            const game = await Game.findOne({ roomId });
            
            if (!game) return callback({ success: false, message: 'Game not found' });
            if (game.status !== 'waiting') return callback({ success: false, message: 'Game already started' });

            const player = {
                socketId: socket.id,
                name: playerName || `Player ${game.players.length + 1}`,
                secretColors: [],
                hand: [],
                selectedCards: [],
                score: 0
            };

            game.players.push(player);
            game.logs.push(`${player.name} joined the game.`);
            await game.save();

            socket.join(roomId);
            callback({ success: true, roomId });
            io.to(roomId).emit('gameStateUpdated', game);
        } catch (error) {
            callback({ success: false, message: error.message });
        }
    });

    socket.on('startGame', async (data, callback) => {
        try {
            const { roomId } = data;
            const game = await Game.findOne({ roomId });
            if (!game) return callback({ success: false, message: 'Game not found' });

            game.status = 'playing';
            game.roundPhase = 'selection';
            game.tikiLine = shuffleArray(TIKI_COLORS); // Reset line
            game.players.forEach(p => {
                p.hand = createInitialHand();
                p.secretColors = assignSecretColors();
                p.selectedCards = [];
            });
            game.logs.push('Game started! Card selection phase.');

            await game.save();
            io.to(roomId).emit('gameStateUpdated', game);
            callback({ success: true });
        } catch (error) {
            callback({ success: false, message: error.message });
        }
    });

    socket.on('selectCards', async (data, callback) => {
        try {
            const { roomId, cards } = data; // cards should be array of length 2
            const game = await Game.findOne({ roomId });
            if (!game) return callback({ success: false, message: 'Game not found' });
            
            if (cards.length !== 2) return callback({ success: false, message: 'Select exactly 2 cards' });

            const player = game.players.find(p => p.socketId === socket.id);
            if (!player) return callback({ success: false, message: 'Player not found' });

            player.selectedCards = cards;
            game.logs.push(`${player.name} has locked in their cards.`);
            
            // Remove selected cards from hand
            player.hand = player.hand.filter(h => !cards.map(c => c.id).includes(h.id));

            // Check if all players have selected
            const allSelected = game.players.every(p => p.selectedCards && p.selectedCards.length === 2);
            
            if (allSelected) {
                game.roundPhase = 'reveal';
                game.logs.push('All players selected. Reveal phase!');
                
                // Wait briefly for UI animation, then execute Phase A
                setTimeout(async () => {
                    const gA = await Game.findOne({ roomId });
                    resolvePhase(gA, 'A');
                    await gA.save();
                    io.to(roomId).emit('gameStateUpdated', gA);
                    
                    // Wait again, then Phase B
                    setTimeout(async () => {
                        const gB = await Game.findOne({ roomId });
                        resolvePhase(gB, 'B'); // Also scores
                        await gB.save();
                        io.to(roomId).emit('gameStateUpdated', gB);
                    }, 3000);
                }, 3000);
            }

            await game.save();
            io.to(roomId).emit('gameStateUpdated', game);
            callback({ success: true });

        } catch (error) {
            callback({ success: false, message: error.message });
        }
    });
};
