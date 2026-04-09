import mongoose from "mongoose";

const CardSchema = new mongoose.Schema({
  id: { type: String, required: true },
  type: { type: String, enum: ["topple", "swap", "move", "peek"], required: true },
  value: { type: Number },
  target1: { type: String },
  target2: { type: String },
  description: { type: String, required: true }
}, { _id: false });

const PlayerSchema = new mongoose.Schema({
  socketId: { type: String, required: true },
  name: { type: String, required: true },
  secretColors: [{ type: String }],
  hand: [CardSchema],
  selectedCards: [CardSchema],
  score: { type: Number, default: 0 },
});

const GameSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  status: { type: String, enum: ["waiting", "playing", "finished"], default: "waiting" },
  roundPhase: { type: String, enum: ["selection", "reveal", "resolution_a", "resolution_b", "scoring"], default: "selection" },
  tikiLine: [{ type: String }], // Array of color strings
  players: [PlayerSchema],
  logs: [{ type: String }],
  currentRound: { type: Number, default: 1 }
}, { timestamps: true });

export default mongoose.model("Game", GameSchema);
