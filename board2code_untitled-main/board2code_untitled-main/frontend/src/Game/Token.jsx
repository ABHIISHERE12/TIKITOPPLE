import React from "react";
import { motion, AnimatePresence } from "framer-motion";

const Token = ({ color, onClick, isSelected, isTargeted }) => {
  const getGradient = (col) => {
    switch (col.toLowerCase()) {
      case "red": return "from-red-500 to-red-700 border-red-400";
      case "blue": return "from-blue-500 to-blue-700 border-blue-400";
      case "green": return "from-green-500 to-green-700 border-green-400";
      case "yellow": return "from-yellow-400 to-yellow-600 border-yellow-300";
      case "purple": return "from-purple-500 to-purple-700 border-purple-400";
      case "orange": return "from-orange-500 to-orange-700 border-orange-400";
      case "pink": return "from-pink-500 to-pink-700 border-pink-400";
      case "teal": return "from-teal-500 to-teal-700 border-teal-400";
      default: return "from-zinc-500 to-zinc-700 border-zinc-400";
    }
  };

  const gradient = getGradient(color);

  // AnimatePresence will trigger `initial` when component mounts (or gets a new ID from topple)
  // and `exit` when it unmounts (because ID changed from topple processing)
  return (
    <motion.div
      layout
      layoutId={color} // Helps Framer coordinate if the structure changes, though the parent ID dictates unmounts
      initial={{ opacity: 0, y: -30, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.5, transition: { duration: 0.4 } }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 25,
        mass: 1,
      }}
      onClick={onClick}
      className={`
        w-20 md:w-24 aspect-square rounded-2xl flex items-center justify-center 
        bg-gradient-to-br ${gradient} border-t-2 border-l-2 shadow-[4px_4px_10px_rgba(0,0,0,0.5)]
        cursor-pointer transition-all shrink-0
        ${isSelected ? "ring-4 ring-yellow-400 scale-105 shadow-[0_0_20px_rgba(250,204,21,0.6)] z-10" : "hover:-translate-y-1 hover:shadow-[4px_8px_15px_rgba(0,0,0,0.5)]"}
        ${isTargeted ? "ring-4 ring-white shadow-[0_0_30px_rgba(255,255,255,0.8)] z-20 scale-110" : ""}
      `}
    >
      <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-black/20 flex items-center justify-center border-b-2 border-black/40">
        <span className="font-bebas text-xl md:text-2xl text-white/90 uppercase tracking-widest drop-shadow-md">
          {color.substring(0, 3)}
        </span>
      </div>
    </motion.div>
  );
};

export default Token;
