import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ParticleDensity = 'low' | 'medium' | 'high';
export type DeviceTier = 'desktop' | 'tablet' | 'mobile';

export interface AtmosphereSettings {
  neonEnabled: boolean;
  particlesEnabled: boolean;
  lasersEnabled: boolean;
  smokeEnabled: boolean;
  equalizerEnabled: boolean;
  animationSpeed: number; // 0.5 to 2.0
  neonIntensity: number; // 0.3 to 1.5
  particleDensity: ParticleDensity;
}

export interface AtmosphereContextValue extends AtmosphereSettings {
  deviceTier: DeviceTier;
  prefersReducedMotion: boolean;
  isTabVisible: boolean;
  isPaused: boolean;
  setNeonEnabled: (v: boolean) => void;
  setParticlesEnabled: (v: boolean) => void;
  setLasersEnabled: (v: boolean) => void;
  setSmokeEnabled: (v: boolean) => void;
  setEqualizerEnabled: (v: boolean) => void;
  setAnimationSpeed: (v: number) => void;
  setNeonIntensity: (v: number) => void;
  setParticleDensity: (v: ParticleDensity) => void;
  resetDefaults: () => void;
}

const STORAGE_KEY = 'loftbar_atmosphere_v1';

export const DEFAULT_ATMOSPHERE_SETTINGS: AtmosphereSettings = {
  neonEnabled: true,
  particlesEnabled: true,
  lasersEnabled: true,
  smokeEnabled: true,
  equalizerEnabled: true,
  animationSpeed: 1,
  neonIntensity: 1,
  particleDensity: 'medium',
};

function detectDeviceTier(): DeviceTier {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function loadStoredSettings(): AtmosphereSettings {
  if (typeof window === 'undefined') return DEFAULT_ATMOSPHERE_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ATMOSPHERE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AtmosphereSettings>;
    const density: ParticleDensity =
      parsed.particleDensity === 'low' ||
      parsed.particleDensity === 'medium' ||
      parsed.particleDensity === 'high'
        ? parsed.particleDensity
        : DEFAULT_ATMOSPHERE_SETTINGS.particleDensity;

    return {
      neonEnabled:
        typeof parsed.neonEnabled === 'boolean'
          ? parsed.neonEnabled
          : DEFAULT_ATMOSPHERE_SETTINGS.neonEnabled,
      particlesEnabled:
        typeof parsed.particlesEnabled === 'boolean'
          ? parsed.particlesEnabled
          : DEFAULT_ATMOSPHERE_SETTINGS.particlesEnabled,
      lasersEnabled:
        typeof parsed.lasersEnabled === 'boolean'
          ? parsed.lasersEnabled
          : DEFAULT_ATMOSPHERE_SETTINGS.lasersEnabled,
      smokeEnabled:
        typeof parsed.smokeEnabled === 'boolean'
          ? parsed.smokeEnabled
          : DEFAULT_ATMOSPHERE_SETTINGS.smokeEnabled,
      equalizerEnabled:
        typeof parsed.equalizerEnabled === 'boolean'
          ? parsed.equalizerEnabled
          : DEFAULT_ATMOSPHERE_SETTINGS.equalizerEnabled,
      animationSpeed:
        typeof parsed.animationSpeed === 'number' && Number.isFinite(parsed.animationSpeed)
          ? clamp(parsed.animationSpeed, 0.5, 2)
          : DEFAULT_ATMOSPHERE_SETTINGS.animationSpeed,
      neonIntensity:
        typeof parsed.neonIntensity === 'number' && Number.isFinite(parsed.neonIntensity)
          ? clamp(parsed.neonIntensity, 0.3, 1.5)
          : DEFAULT_ATMOSPHERE_SETTINGS.neonIntensity,
      particleDensity: density,
    };
  } catch {
    return DEFAULT_ATMOSPHERE_SETTINGS;
  }
}

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null);

export function AtmosphereProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AtmosphereSettings>(() => loadStoredSettings());
  const [deviceTier, setDeviceTier] = useState<DeviceTier>(() => detectDeviceTier());
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isTabVisible, setIsTabVisible] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    return document.visibilityState !== 'hidden';
  });

  // Persist user settings
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // Listen for viewport tier changes
  useEffect(() => {
    let rafId = 0;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setDeviceTier(detectDeviceTier());
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Listen for prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Auto-pause animations when tab is hidden
  useEffect(() => {
    const onVisibility = () => setIsTabVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const isPaused = !isTabVisible || prefersReducedMotion;

  // Synchronize CSS custom properties globally without re-rendering cards
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--neon-speed', String(settings.animationSpeed));
    root.style.setProperty(
      '--neon-intensity',
      String(settings.neonEnabled ? settings.neonIntensity : 0)
    );
    root.dataset.neonEnabled = settings.neonEnabled ? 'true' : 'false';
    root.dataset.neonPaused = isPaused ? 'true' : 'false';
  }, [settings.animationSpeed, settings.neonIntensity, settings.neonEnabled, isPaused]);

  const setNeonEnabled = useCallback((v: boolean) => {
    setSettings((prev) => ({ ...prev, neonEnabled: v }));
  }, []);
  const setParticlesEnabled = useCallback((v: boolean) => {
    setSettings((prev) => ({ ...prev, particlesEnabled: v }));
  }, []);
  const setLasersEnabled = useCallback((v: boolean) => {
    setSettings((prev) => ({ ...prev, lasersEnabled: v }));
  }, []);
  const setSmokeEnabled = useCallback((v: boolean) => {
    setSettings((prev) => ({ ...prev, smokeEnabled: v }));
  }, []);
  const setEqualizerEnabled = useCallback((v: boolean) => {
    setSettings((prev) => ({ ...prev, equalizerEnabled: v }));
  }, []);
  const setAnimationSpeed = useCallback((v: number) => {
    setSettings((prev) => ({ ...prev, animationSpeed: clamp(Number(v.toFixed(2)), 0.5, 2) }));
  }, []);
  const setNeonIntensity = useCallback((v: number) => {
    setSettings((prev) => ({ ...prev, neonIntensity: clamp(Number(v.toFixed(2)), 0.3, 1.5) }));
  }, []);
  const setParticleDensity = useCallback((v: ParticleDensity) => {
    setSettings((prev) => ({ ...prev, particleDensity: v }));
  }, []);
  const resetDefaults = useCallback(() => {
    setSettings(DEFAULT_ATMOSPHERE_SETTINGS);
  }, []);

  const value = useMemo<AtmosphereContextValue>(
    () => ({
      ...settings,
      deviceTier,
      prefersReducedMotion,
      isTabVisible,
      isPaused,
      setNeonEnabled,
      setParticlesEnabled,
      setLasersEnabled,
      setSmokeEnabled,
      setEqualizerEnabled,
      setAnimationSpeed,
      setNeonIntensity,
      setParticleDensity,
      resetDefaults,
    }),
    [
      settings,
      deviceTier,
      prefersReducedMotion,
      isTabVisible,
      isPaused,
      setNeonEnabled,
      setParticlesEnabled,
      setLasersEnabled,
      setSmokeEnabled,
      setEqualizerEnabled,
      setAnimationSpeed,
      setNeonIntensity,
      setParticleDensity,
      resetDefaults,
    ]
  );

  return <AtmosphereContext.Provider value={value}>{children}</AtmosphereContext.Provider>;
}

export function useAtmosphere(): AtmosphereContextValue {
  const ctx = useContext(AtmosphereContext);
  if (!ctx) {
    throw new Error('useAtmosphere must be used inside AtmosphereProvider');
  }
  return ctx;
}
