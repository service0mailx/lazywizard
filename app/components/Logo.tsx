"use client";

import { useLogoStore } from "../hooks/useLogo";

const logos: Record<string, React.ReactNode> = {
  bolt: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
      <path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z" />
    </svg>
  ),
  diamond: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
      <path d="M12 2L2 12l10 10 10-10L12 2zm0 3.5L18.5 12 12 18.5 5.5 12 12 5.5z" />
    </svg>
  ),
  hexagon: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
      <path d="M12 2l8.66 5v10L12 22l-8.66-5V7L12 2z" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
      <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z" />
    </svg>
  ),
};

export function Logo({ className = "w-8 h-8" }: { className?: string }) {
  const { logoId } = useLogoStore();
  return (
    <div className={`text-primary ${className}`}>
      {logos[logoId] || logos.bolt}
    </div>
  );
}

export function LogoSelector() {
  const { logoId, setLogo } = useLogoStore();

  return (
    <div className="grid grid-cols-4 gap-3">
      {Object.keys(logos).map((id) => (
        <button
          key={id}
          onClick={() => setLogo(id)}
          className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
            logoId === id
              ? "border-primary bg-primary/10 shadow-[0_0_15px_rgba(208,188,255,0.15)]"
              : "border-white/10 bg-surface-container hover:bg-surface-container-high"
          }`}
        >
          <div className="w-8 h-8 text-primary">{logos[id]}</div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            {id}
          </span>
        </button>
      ))}
    </div>
  );
}
