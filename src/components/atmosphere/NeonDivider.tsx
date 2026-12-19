import React from 'react';

interface NeonDividerProps {
  className?: string;
}

export function NeonDivider({ className = '' }: NeonDividerProps) {
  return (
    <div aria-hidden="true" className={`relative w-full py-1 overflow-hidden ${className}`}>
      <div className="neon-divider-line opacity-75" />
    </div>
  );
}
