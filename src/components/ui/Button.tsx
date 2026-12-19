import React from 'react';
import { Link, LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'cyan' | 'neon' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#FFB000] text-[#07070B] font-semibold hover:bg-[#FFCA4D] loft-glow-amber border border-transparent active:scale-[0.98]',
  secondary:
    'bg-[#141928]/85 backdrop-blur-md text-[#F4F1EA] font-medium border border-white/15 hover:border-[#00F5FF]/60 hover:bg-[#1B2236] active:scale-[0.98]',
  cyan:
    'bg-[#00F5FF]/12 text-[#7DF7FF] font-medium border border-[#00F5FF]/40 hover:bg-[#00F5FF]/22 hover:border-[#00F5FF]/75 hover:shadow-[0_0_24px_-6px_rgba(0,245,255,0.55)] active:scale-[0.98]',
  neon: 'neon-booking-btn',
  ghost:
    'bg-transparent text-[#C4C9D8] font-medium border border-transparent hover:text-[#F4F1EA] hover:bg-white/[0.06] active:scale-[0.98]',
  danger:
    'bg-[#FF477E]/15 text-[#FF9BB7] font-medium border border-[#FF477E]/35 hover:bg-[#FF477E]/25 active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[42px] px-4 py-2 text-sm rounded-lg gap-2',
  md: 'min-h-[46px] px-5 py-2.5 text-base rounded-xl gap-2',
  lg: 'min-h-[52px] px-7 py-3 text-base rounded-xl gap-2.5',
};

export function getButtonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className = ''
): string {
  return [
    'inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer select-none',
    'transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={getButtonClasses(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={getButtonClasses(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

interface ExternalButtonLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ExternalButtonLink({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ExternalButtonLinkProps) {
  return (
    <a className={getButtonClasses(variant, size, className)} {...rest}>
      {children}
    </a>
  );
}
