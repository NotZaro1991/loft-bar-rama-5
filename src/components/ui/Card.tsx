import React from 'react';

export type CardVariant =
  | 'surface'
  | 'glass'
  | 'interactive'
  | 'amber'
  | 'cyan'
  | 'purple'
  | 'neon-menu'
  | 'neon-drink'
  | 'neon-promo';

const CARD_VARIANTS: Record<CardVariant, string> = {
  surface: 'bg-[#0D101B]/82 backdrop-blur-md border border-white/[0.09]',
  glass: 'loft-glass',
  interactive:
    'bg-[#0D101B]/82 backdrop-blur-md border border-white/[0.09] hover:border-white/[0.2] hover:bg-[#141928]/90 transition-colors duration-200',
  amber: 'bg-[#0D101B]/85 backdrop-blur-md border border-[#FFB000]/30 loft-glow-amber',
  cyan: 'bg-[#0D101B]/85 backdrop-blur-md border border-[#00F5FF]/30 loft-glow-cyan',
  purple: 'bg-[#0D101B]/85 backdrop-blur-md border border-[#9D00FF]/35 loft-glow-purple',
  'neon-menu': 'neon-menu-card',
  'neon-drink': 'neon-drink-card',
  'neon-promo': 'neon-promo-card',
};

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padded?: boolean;
}

export function Card({
  variant = 'surface',
  padded = true,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-2xl overflow-hidden',
        CARD_VARIANTS[variant],
        padded ? 'p-6 sm:p-7' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
