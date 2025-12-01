import React, { PropsWithChildren } from 'react';

const CRTScreen: React.FC<PropsWithChildren> = ({ children }) => {
  return (
    <div className="relative w-full h-full bg-[#111] overflow-hidden flex items-center justify-center font-['VT323']">
        
      {/* CRT Physical Container Effect */}
      <div className="relative w-full h-full md:w-[95%] md:h-[90%] bg-black overflow-hidden shadow-[0_0_200px_rgba(51,255,51,0.2)] border-[20px] border-[#222] rounded-lg md:rounded-[40px] relative z-10">
        
        {/* Screen Content */}
        <div className="relative w-full h-full overflow-hidden rounded-lg md:rounded-[20px] bg-[#051005]">
          
          {/* Main App Content Area */}
          <div className="relative z-20 w-full h-full text-[#33ff33] overflow-hidden">
             {children}
          </div>

          {/* CRT Effects Layer */}
          <div className="pointer-events-none absolute inset-0 z-50 rounded-lg md:rounded-[20px] overflow-hidden">
             {/* Scanlines */}
             <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] pointer-events-none"></div>
             
             {/* Flicker Animation */}
             <div className="absolute inset-0 bg-white opacity-[0.02] animate-flicker pointer-events-none"></div>
             
             {/* Vignette/Curvature Shadow */}
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_50%,rgba(0,0,0,0.6)_100%)] pointer-events-none"></div>
             
             {/* Scanline Bar (Moving line) */}
             <div className="absolute w-full h-[5px] bg-[#33ff33] opacity-20 animate-scanline pointer-events-none"></div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes flicker {
          0% { opacity: 0.027; }
          5% { opacity: 0.02; }
          10% { opacity: 0.01; }
          15% { opacity: 0.025; }
          20% { opacity: 0.02; }
          25% { opacity: 0.03; }
          30% { opacity: 0.01; }
          35% { opacity: 0.02; }
          40% { opacity: 0.025; }
          45% { opacity: 0.02; }
          50% { opacity: 0.023; }
          55% { opacity: 0.015; }
          60% { opacity: 0.02; }
          65% { opacity: 0.025; }
          70% { opacity: 0.03; }
          75% { opacity: 0.02; }
          80% { opacity: 0.01; }
          85% { opacity: 0.02; }
          90% { opacity: 0.025; }
          95% { opacity: 0.02; }
          100% { opacity: 0.027; }
        }
        @keyframes scanline {
          0% { top: -10%; opacity: 0; }
          10% { opacity: 0.2; }
          90% { opacity: 0.2; }
          100% { top: 110%; opacity: 0; }
        }
        .animate-flicker {
          animation: flicker 0.15s infinite;
        }
        .animate-scanline {
          animation: scanline 8s linear infinite;
        }
        .text-glow {
            text-shadow: 0 0 5px #33ff33, 0 0 10px #33ff33;
        }
      `}</style>
    </div>
  );
};

export default CRTScreen;