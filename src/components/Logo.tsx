interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none group">
      <div className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-[var(--sx-surface)] border border-[var(--sx-border)] group-hover:border-[var(--sx-primary)] transition-colors duration-200 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity"
          style={{
            background:
              'radial-gradient(circle at 30% 30%, var(--sx-primary), transparent 65%), radial-gradient(circle at 75% 75%, var(--sx-secondary), transparent 65%)',
          }}
        />
        <svg viewBox="0 0 40 40" className="w-6 h-6 relative z-10" fill="none">
          <path
            d="M10 11 L20 20 L10 29"
            stroke="var(--sx-primary)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M30 11 L20 20 L30 29"
            stroke="var(--sx-secondary)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="2.2" fill="var(--sx-success)" />
          <rect x="6" y="7" width="2.4" height="2.4" fill="var(--sx-primary)" opacity="0.8" />
          <rect x="31.5" y="30.5" width="2.4" height="2.4" fill="var(--sx-secondary)" opacity="0.8" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-heading font-bold text-lg tracking-tight text-[var(--sx-text)]">
            Syntax<span className="text-[var(--sx-primary)]">X</span>
          </span>
          <span className="text-[10px] tracking-[0.18em] uppercase text-[var(--sx-text-dim)] mt-0.5">
            Type. Destroy. Repeat.
          </span>
        </div>
      )}
    </div>
  );
}
