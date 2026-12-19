import React from 'react';
import { useAtmosphere } from '../../context/AtmosphereContext';

interface NeonEqualizerProps {
  bars?: number;
  height?: 'sm' | 'md' | 'lg';
  className?: string;
}

const BAR_GRADIENTS = [
  'from-[#00BFFF] to-[#00F5FF]',
  'from-[#9D00FF] to-[#00F5FF]',
  'from-[#FF1493] to-[#9D00FF]',
  'from-[#FFB000] to-[#FF1493]',
  'from-[#39FF14] to-[#00F5FF]',
  'from-[#00BFFF] to-[#9D00FF]',
];

const BAR_DURATIONS = [0.78, 1.12, 0.91, 1.28, 0.84, 1.05, 1.19, 0.88, 1.32, 0.96, 1.14, 0.82];
const BAR_REST_SCALES = [0.35, 0.62, 0.48, 0.82, 0.56, 0.74, 0.42, 0.88, 0.52, 0.68, 0.44, 0.6];

const HEIGHT_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-4',
  md: 'h-6',
  lg: 'h-14',
};

export function NeonEqualizer({
  bars = 12,
  height = 'md',
  className = '',
}: NeonEqualizerProps) {
  const { equalizerEnabled, isPaused, animationSpeed, neonEnabled } = useAtmosphere();

  if (!equalizerEnabled) return null;

  const isAnimating = !isPaused && neonEnabled;

  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-end gap-[3px] ${HEIGHT_CLASS[height]} ${className}`}
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const gradient = BAR_GRADIENTS[idx % BAR_GRADIENTS.length];
        const baseDuration = BAR_DURATIONS[idx % BAR_DURATIONS.length];
        const duration = Math.max(0.35, baseDuration / Math.max(0.5, animationSpeed));
        const delay = (idx * 0.11) % 0.9;
        const restScale = BAR_REST_SCALES[idx % BAR_REST_SCALES.length];

        return (
          <span
            key={idx}
            className={`w-[3px] sm:w-[3.5px] h-full rounded-full bg-gradient-to-t ${gradient} ${
              isAnimating ? 'loft-eq-bar' : ''
            }`}
            style={
              isAnimating
                ? {
                    animationDuration: `${duration.toFixed(2)}s`,
                    animationDelay: `-${delay.toFixed(2)}s`,
                  }
                : {
                    transformOrigin: 'bottom center',
                    transform: `scaleY(${restScale})`,
                  }
            }
          />
        );
      })}
    </div>
  );
}
