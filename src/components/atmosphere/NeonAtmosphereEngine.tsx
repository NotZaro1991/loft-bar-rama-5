import React, { useEffect, useRef, useState } from 'react';
import { DeviceTier, ParticleDensity, useAtmosphere } from '../../context/AtmosphereContext';

interface NeonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  phase: number;
  phaseSpeed: number;
  isSparkle: boolean;
}

const NEON_PARTICLE_COLORS = [
  '#00BFFF', // Electric Blue
  '#00F5FF', // Neon Cyan
  '#9D00FF', // Neon Purple
  '#FF1493', // Hot Pink
  '#39FF14', // Laser Green
  '#FFB000', // Amber Gold
];

function getParticleCount(tier: DeviceTier, density: ParticleDensity): number {
  const base = tier === 'desktop' ? 46 : tier === 'tablet' ? 26 : 14;
  if (density === 'low') return Math.max(8, Math.round(base * 0.55));
  if (density === 'high') return Math.round(base * 1.45);
  return base;
}

function createParticle(width: number, height: number): NeonParticle {
  const isSparkle = Math.random() < 0.24;
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * (isSparkle ? 0.28 : 0.18),
    vy: -(0.12 + Math.random() * (isSparkle ? 0.34 : 0.22)),
    radius: isSparkle ? 1.1 + Math.random() * 1.3 : 1.6 + Math.random() * 3.1,
    color: NEON_PARTICLE_COLORS[Math.floor(Math.random() * NEON_PARTICLE_COLORS.length)],
    alpha: isSparkle ? 0.55 + Math.random() * 0.4 : 0.22 + Math.random() * 0.38,
    phase: Math.random() * Math.PI * 2,
    phaseSpeed: 0.015 + Math.random() * 0.025,
    isSparkle,
  };
}

/**
 * 7-Layer Multi-Layer Background Engine — LIVE MUSIC NEON EXPERIENCE
 * Layer 1: Base Background (Deep Charcoal / Navy / Deep Black #07070B)
 * Layer 2: Neon Radial Lights (Drifting multi-color radial orbs + scroll parallax)
 * Layer 3: Laser Beams (Diagonal glowing sweeps with rotation & varied speeds)
 * Layer 4: Floating Particles (Lightweight 2D Canvas with bokeh & sparkle bursts)
 * Layer 5: Atmospheric Smoke (Soft volumetric stage haze drifting smoothly)
 * Layer 6: Light Streaks (Diagonal neon light streaks gliding across space)
 * Layer 7: Ambient Glow (Breathing peripheral rim glow & legibility vignette)
 */
export function NeonAtmosphereEngine() {
  const {
    neonEnabled,
    particlesEnabled,
    lasersEnabled,
    smokeEnabled,
    animationSpeed,
    neonIntensity,
    particleDensity,
    deviceTier,
    isPaused,
    prefersReducedMotion,
  } = useAtmosphere();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  // Lazy initialize canvas after first frame so initial paint is instant
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setCanvasReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Subtle GPU-only Parallax Light Movement driven by passive scroll listener
  useEffect(() => {
    if (prefersReducedMotion || !neonEnabled) {
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      return;
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (!parallaxRef.current) return;
        const offset = Math.min(window.scrollY * 0.06, 120);
        parallaxRef.current.style.transform = `translate3d(0, ${-offset.toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [prefersReducedMotion, neonEnabled]);

  // Layer 4: Floating Particles + Sparkle Bursts Canvas Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (!neonEnabled || !particlesEnabled) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, deviceTier === 'mobile' ? 1.25 : 1.75);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const targetCount = getParticleCount(deviceTier, particleDensity);
    const particles: NeonParticle[] = Array.from({ length: targetCount }, () =>
      createParticle(width, height)
    );

    const drawFrame = (advance: boolean) => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      const intensityScale = Math.min(1.35, Math.max(0.25, neonIntensity));
      const speedScale = Math.min(2, Math.max(0.5, animationSpeed));

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (advance) {
          p.x += p.vx * speedScale;
          p.y += p.vy * speedScale;
          p.phase += p.phaseSpeed * speedScale;

          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        const pulse = 0.55 + 0.45 * Math.sin(p.phase);
        const alpha = Math.min(0.92, p.alpha * pulse * intensityScale);

        if (p.isSparkle) {
          // Crisp sparkle star + soft neon halo
          const halo = p.radius * 3.8;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, halo);
          grad.addColorStop(0, `${p.color}FF`);
          grad.addColorStop(0.35, `${p.color}55`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, halo, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.min(1, alpha * 1.1);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft ambient bokeh orb
          const glowRadius = p.radius * 3.2;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
          grad.addColorStop(0, `${p.color}CC`);
          grad.addColorStop(0.45, `${p.color}33`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = alpha * 0.72;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    if (isPaused) {
      // Draw one calm static frame when reduced-motion is active or tab is paused
      drawFrame(false);
      return () => window.removeEventListener('resize', resizeCanvas);
    }

    let rafId = 0;
    const loop = () => {
      drawFrame(true);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [
    canvasReady,
    neonEnabled,
    particlesEnabled,
    animationSpeed,
    neonIntensity,
    particleDensity,
    deviceTier,
    isPaused,
  ]);

  const effectiveIntensity = neonEnabled ? neonIntensity : 0;
  const laserCount = deviceTier === 'desktop' ? 5 : deviceTier === 'tablet' ? 3 : 2;
  const streakCount = deviceTier === 'desktop' ? 4 : 2;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* ================================================================
          LAYER 1: BASE BACKGROUND (Dark Charcoal + Deep Navy + #07070B)
         ================================================================ */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 115% 75% at 50% -10%, #141833 0%, #0B0D19 42%, #07070B 100%)',
        }}
      />

      {/* ================================================================
          LAYER 2: NEON RADIAL LIGHTS (Drifting Orbs + Scroll Parallax)
         ================================================================ */}
      {neonEnabled && (
        <div
          ref={parallaxRef}
          className="absolute -inset-x-[8%] -inset-y-[10%] will-change-transform"
          style={{ opacity: Math.min(1, 0.86 * effectiveIntensity) }}
        >
          {/* Neon Purple Orb */}
          <div
            className="neon-orb neon-orb-purple"
            style={{
              background:
                'radial-gradient(circle, rgba(157, 0, 255, 0.34) 0%, rgba(157, 0, 255, 0.12) 38%, rgba(7, 7, 11, 0) 72%)',
            }}
          />
          {/* Hot Pink Orb */}
          <div
            className="neon-orb neon-orb-pink"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 20, 147, 0.30) 0%, rgba(255, 20, 147, 0.10) 40%, rgba(7, 7, 11, 0) 72%)',
            }}
          />
          {/* Electric Blue / Neon Cyan Orb */}
          <div
            className="neon-orb neon-orb-cyan"
            style={{
              background:
                'radial-gradient(circle, rgba(0, 245, 255, 0.24) 0%, rgba(0, 191, 255, 0.10) 42%, rgba(7, 7, 11, 0) 72%)',
            }}
          />
          {/* Laser Green & Amber Gold Balanced Stage Accent Orb */}
          {deviceTier !== 'mobile' && (
            <div
              className="neon-orb neon-orb-green"
              style={{
                background:
                  'radial-gradient(circle, rgba(57, 255, 20, 0.14) 0%, rgba(255, 176, 0, 0.10) 42%, rgba(7, 7, 11, 0) 74%)',
              }}
            />
          )}
        </div>
      )}

      {/* ================================================================
          LAYER 3: LASER BEAMS (Diagonal Multi-Color Stage Beams)
         ================================================================ */}
      {neonEnabled && lasersEnabled && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ opacity: Math.min(1, 0.68 * effectiveIntensity) }}
        >
          <div className="neon-laser-beam neon-laser-1" />
          <div className="neon-laser-beam neon-laser-2" />
          {laserCount >= 3 && <div className="neon-laser-beam neon-laser-3" />}
          {laserCount >= 4 && <div className="neon-laser-beam neon-laser-4" />}
          {laserCount >= 5 && <div className="neon-laser-beam neon-laser-5" />}
        </div>
      )}

      {/* ================================================================
          LAYER 5: ATMOSPHERIC SMOKE / VOLUMETRIC STAGE HAZE
         ================================================================ */}
      {neonEnabled && smokeEnabled && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ opacity: Math.min(1, 0.72 * effectiveIntensity) }}
        >
          <div className="neon-smoke-layer neon-smoke-1" />
          <div className="neon-smoke-layer neon-smoke-2" />
          {deviceTier === 'desktop' && <div className="neon-smoke-layer neon-smoke-3" />}
        </div>
      )}

      {/* ================================================================
          LAYER 6: LIGHT STREAKS (Diagonal Neon Motion Trails)
         ================================================================ */}
      {neonEnabled && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ opacity: Math.min(1, 0.52 * effectiveIntensity) }}
        >
          <div className="neon-light-streak neon-streak-1" />
          <div className="neon-light-streak neon-streak-2" />
          {streakCount >= 3 && <div className="neon-light-streak neon-streak-3" />}
          {streakCount >= 4 && <div className="neon-light-streak neon-streak-4" />}
        </div>
      )}

      {/* ================================================================
          LAYER 4: FLOATING PARTICLES & SPARKLES (2D Canvas)
         ================================================================ */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full block"
        aria-hidden="true"
      />

      {/* ================================================================
          LAYER 7: AMBIENT GLOW & TEXT LEGIBILITY VIGNETTE
         ================================================================ */}
      {neonEnabled && (
        <div
          className="absolute inset-0 neon-ambient-breathe"
          style={{
            opacity: Math.min(0.85, 0.45 * effectiveIntensity),
            background:
              'radial-gradient(circle at 18% 82%, rgba(255, 20, 147, 0.14), transparent 42%), radial-gradient(circle at 84% 78%, rgba(0, 191, 255, 0.14), transparent 44%), radial-gradient(circle at 50% 6%, rgba(157, 0, 255, 0.16), transparent 45%)',
          }}
        />
      )}

      {/* Subtle architectural dark vignette preserving crisp foreground readability */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 92% 85% at 50% 45%, rgba(7, 7, 11, 0.12) 0%, rgba(7, 7, 11, 0.62) 100%)',
        }}
      />
    </div>
  );
}
