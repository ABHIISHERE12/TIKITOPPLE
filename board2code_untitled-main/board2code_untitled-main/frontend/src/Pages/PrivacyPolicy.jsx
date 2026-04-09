import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Inline SVGs to guarantee zero external dependency calls
const ArrowLeftSVG = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256" className={className}>
    <path d="M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z"></path>
  </svg>
);

const ShieldSVG = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" viewBox="0 0 256 256" className={className}>
    <path d="M208,40H48A16,16,0,0,0,32,56v58.77c0,89.57,75.82,119.34,91,124.39a15.53,15.53,0,0,0,10,0c15.2-5.05,91-34.82,91-124.39V56A16,16,0,0,0,208,40Zm0,74.77c0,61.9-46.75,93.63-80,107.82V48h80ZM173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34Z"></path>
  </svg>
);

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-chakra p-6 md:p-12 relative flex flex-col items-center">
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_top,black_40%,transparent_80%)] pointer-events-none z-0"></div>

      <button
        onClick={() => navigate("/")}
        className="absolute top-8 left-8 md:top-12 md:left-12 flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors uppercase font-bold text-[10px] tracking-widest z-10 group"
      >
        <ArrowLeftSVG
          className="group-hover:-translate-x-1 transition-transform"
        />
        Back to Home
      </button>

      <div className="relative z-10 max-w-3xl w-full mt-16 md:mt-20 mb-12">
        <div className="flex items-center gap-5 mb-10">
          <div className="w-16 h-16 bg-blue-950/30 border border-blue-900/50 rounded-2xl flex items-center justify-center shadow-[0_0_15px_rgba(96,165,250,0.1)]">
            <ShieldSVG
              className="text-blue-400"
            />
          </div>
          <div>
            <span className="text-blue-400 font-bold uppercase tracking-widest text-[10px]">
              Legal
            </span>
            <h1 className="text-5xl md:text-6xl font-bebas tracking-wide text-zinc-100 drop-shadow-md">
              Privacy Policy
            </h1>
          </div>
        </div>

        <div className="bg-[#0f0f11] border border-zinc-800/80 border-t-4 border-t-blue-500 p-8 md:p-12 rounded-2xl relative shadow-2xl font-poppins text-zinc-300 leading-relaxed text-sm md:text-base space-y-10">
          <p className="text-blue-400/80 text-xs font-mono font-bold tracking-widest uppercase border-b border-zinc-800/80 pb-4 inline-block">
            Last updated: April 9, 2026
          </p>

          <section className="relative pl-6 border-l-2 border-blue-500/20 hover:border-blue-500/50 transition-colors">
            <h2 className="text-2xl font-bold text-white mb-3 font-chakra flex items-center gap-2">
              <span className="text-blue-500 font-mono text-lg">01.</span>{" "}
              Information Collection
            </h2>
            <p className="text-zinc-400">
              Tiki Topple collects minimal data required for matchmaking and
              basic game functionality. This includes player usernames, match
              statistics, and authentication tokens (if logged in).
            </p>
          </section>

          <section className="relative pl-6 border-l-2 border-blue-500/20 hover:border-blue-500/50 transition-colors">
            <h2 className="text-2xl font-bold text-white mb-3 font-chakra flex items-center gap-2">
              <span className="text-blue-500 font-mono text-lg">02.</span> Use
              of Information
            </h2>
            <p className="text-zinc-400">
              The data we collect is solely used to facilitate gameplay,
              maintain the global leaderboard securely, and improve the
              application continuously. We do not sell player data to third
              parties.
            </p>
          </section>

          <section className="relative pl-6 border-l-2 border-blue-500/20 hover:border-blue-500/50 transition-colors">
            <h2 className="text-2xl font-bold text-white mb-3 font-chakra flex items-center gap-2">
              <span className="text-blue-500 font-mono text-lg">03.</span> Data
              Security
            </h2>
            <p className="text-zinc-400">
              All communications between your device and our servers are
              encrypted. We implement modern web security standards. Since this
              is an MVP for the 2026 hackathon, data may be routinely wiped.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
