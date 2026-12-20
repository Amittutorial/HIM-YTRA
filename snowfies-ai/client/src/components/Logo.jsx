import React from 'react';

export function Logo({ size = 'md', showText = true }) {
  const iconDim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} relative rounded-xl bg-gradient-to-br from-emerald-500 via-blue-500 to-violet-500 p-[1.5px] shadow-lg shadow-emerald-500/20`}
      >
        <div className="w-full h-full rounded-[10px] bg-zinc-950/90 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-[62%] h-[62%]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="snowfiesGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#34d399" />
                <stop offset="0.5" stopColor="#60a5fa" />
                <stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <path
              d="M12 2V22M3.34 7L20.66 17M20.66 7L3.34 17"
              stroke="url(#snowfiesGrad)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M9.5 4.5L12 7L14.5 4.5M9.5 19.5L12 17L14.5 19.5M4.5 10.5L7 12L4.5 13.5M19.5 10.5L17 12L19.5 13.5"
              stroke="url(#snowfiesGrad)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="2.2" fill="#f8fafc" />
          </svg>
        </div>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`${textSize} font-display font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-blue-400 to-violet-400 bg-clip-text text-transparent`}
          >
            SNOWFIES AI
          </span>
          {size === 'lg' && (
            <span className="text-[11px] font-medium text-zinc-400 tracking-wide mt-0.5">
              Powered by Gemini
            </span>
          )}
        </div>
      )}
    </div>
  );
}
