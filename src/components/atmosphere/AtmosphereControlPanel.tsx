import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Activity,
  CloudFog,
  RotateCcw,
  Sliders,
  Sparkles,
  SunMedium,
  X,
  Zap,
} from 'lucide-react';
import { ParticleDensity, useAtmosphere } from '../../context/AtmosphereContext';
import { useLanguage } from '../../context/LanguageContext';

export function AtmosphereControlPanel() {
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const isBudgetPage = pathname === '/budget';
  const {
    neonEnabled,
    particlesEnabled,
    lasersEnabled,
    smokeEnabled,
    equalizerEnabled,
    animationSpeed,
    neonIntensity,
    particleDensity,
    setNeonEnabled,
    setParticlesEnabled,
    setLasersEnabled,
    setSmokeEnabled,
    setEqualizerEnabled,
    setAnimationSpeed,
    setNeonIntensity,
    setParticleDensity,
    resetDefaults,
  } = useAtmosphere();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const toggleItems = [
    {
      id: 'neon',
      label: language === 'th' ? 'แสงนีออนหลัก' : 'Neon Atmosphere',
      checked: neonEnabled,
      onChange: setNeonEnabled,
      icon: SunMedium,
      accent: 'text-[#FF1493]',
      disabled: false,
    },
    {
      id: 'particles',
      label: language === 'th' ? 'อนุภาคแสง Particles' : 'Floating Particles',
      checked: particlesEnabled,
      onChange: setParticlesEnabled,
      icon: Sparkles,
      accent: 'text-[#00F5FF]',
      disabled: !neonEnabled,
    },
    {
      id: 'lasers',
      label: language === 'th' ? 'ลำแสงเลเซอร์เวที' : 'Laser Beams',
      checked: lasersEnabled,
      onChange: setLasersEnabled,
      icon: Zap,
      accent: 'text-[#9D00FF]',
      disabled: !neonEnabled,
    },
    {
      id: 'smoke',
      label: language === 'th' ? 'ควันบรรยากาศเวที' : 'Stage Haze / Smoke',
      checked: smokeEnabled,
      onChange: setSmokeEnabled,
      icon: CloudFog,
      accent: 'text-[#00BFFF]',
      disabled: !neonEnabled,
    },
    {
      id: 'equalizer',
      label: language === 'th' ? 'แถบเสียง Equalizer' : 'Music Equalizer',
      checked: equalizerEnabled,
      onChange: setEqualizerEnabled,
      icon: Activity,
      accent: 'text-[#39FF14]',
      disabled: false,
    },
  ];

  const densityOptions: Array<{ value: ParticleDensity; th: string; en: string }> = [
    { value: 'low', th: 'น้อย', en: 'Low' },
    { value: 'medium', th: 'พอดี', en: 'Medium' },
    { value: 'high', th: 'จัดเต็ม', en: 'High' },
  ];

  return (
    <div
      ref={containerRef}
      className={`fixed ${
        isBudgetPage ? 'bottom-[114px] md:bottom-[60px] lg:bottom-5' : 'bottom-[66px] md:bottom-5'
      } left-2.5 md:left-4 ${open ? 'z-50' : 'z-40'} transition-all duration-200`}
    >
      {/* Popover Controls Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label={language === 'th' ? 'ตั้งค่าบรรยากาศนีออน' : 'Neon Atmosphere Controls'}
          className="mb-3 w-[292px] sm:w-[316px] rounded-2xl border border-[#00F5FF]/30 bg-[#0B0E1A]/94 backdrop-blur-xl shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95),0_0_32px_-12px_rgba(157,0,255,0.45)] p-4 text-[#F4F1EA]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF1493]/25 to-[#00F5FF]/25 border border-[#FF1493]/40 text-[#00F5FF]">
                <Sliders className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wide text-[#F4F1EA] truncate">
                  {language === 'th' ? 'ควบคุมบรรยากาศนีออน' : 'Neon Atmosphere'}
                </p>
                <p className="text-[11px] text-[#828B9E] truncate">
                  {language === 'th' ? 'ปรับแสง สี และเอฟเฟกต์แบบเรียลไทม์' : 'Live stage lighting controls'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={resetDefaults}
                title={language === 'th' ? 'คืนค่าเริ่มต้น' : 'Reset defaults'}
                aria-label={language === 'th' ? 'คืนค่าเริ่มต้น' : 'Reset defaults'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#9AA3B8] hover:border-white/25 hover:bg-white/[0.08] hover:text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={language === 'th' ? 'ปิดแผงควบคุม' : 'Close controls'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#9AA3B8] hover:border-white/25 hover:bg-white/[0.08] hover:text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Feature Toggles */}
          <div className="mt-3 space-y-2">
            {toggleItems.map((item) => {
              const Icon = item.icon;
              return (
                <label
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 border border-white/[0.05] bg-white/[0.02] transition-colors ${
                    item.disabled ? 'opacity-45 cursor-not-allowed' : 'hover:bg-white/[0.05] cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs font-medium text-[#E5E7F0] min-w-0">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${item.accent}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    disabled={item.disabled}
                    onClick={() => item.onChange(!item.checked)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      item.checked && !item.disabled
                        ? 'bg-gradient-to-r from-[#FF1493] to-[#9D00FF] border-[#FF6EC7]/60'
                        : 'bg-white/[0.1] border-white/[0.15]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
                        item.checked && !item.disabled ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </label>
              );
            })}
          </div>

          {/* Sliders */}
          <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-3">
            {/* Animation Speed */}
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="text-[#C4C9D8]">
                  {language === 'th' ? 'ความเร็วแอนิเมชัน' : 'Animation Speed'}
                </span>
                <span className="font-mono-tabular font-semibold text-[#00F5FF]">
                  {animationSpeed.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={animationSpeed}
                onChange={(e) => setAnimationSpeed(Number(e.target.value))}
                aria-label={language === 'th' ? 'ความเร็วแอนิเมชัน' : 'Animation speed'}
                className="w-full h-1.5 rounded-lg appearance-none bg-white/[0.14] accent-[#00F5FF] cursor-pointer"
              />
            </div>

            {/* Neon Intensity */}
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="text-[#C4C9D8]">
                  {language === 'th' ? 'ความเข้มแสงนีออน' : 'Neon Intensity'}
                </span>
                <span className="font-mono-tabular font-semibold text-[#FF6EC7]">
                  {Math.round(neonIntensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.5}
                step={0.1}
                disabled={!neonEnabled}
                value={neonIntensity}
                onChange={(e) => setNeonIntensity(Number(e.target.value))}
                aria-label={language === 'th' ? 'ความเข้มแสงนีออน' : 'Neon intensity'}
                className="w-full h-1.5 rounded-lg appearance-none bg-white/[0.14] accent-[#FF1493] cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Particle Density */}
            <div>
              <p className="text-[11px] text-[#C4C9D8] mb-1.5">
                {language === 'th' ? 'ความหนาแน่น Particle' : 'Particle Density'}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {densityOptions.map((opt) => {
                  const active = particleDensity === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={!neonEnabled || !particlesEnabled}
                      onClick={() => setParticleDensity(opt.value)}
                      className={`min-h-[32px] rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                        active
                          ? 'bg-[#00F5FF]/18 border-[#00F5FF]/70 text-[#7DF7FF]'
                          : 'bg-white/[0.03] border-white/[0.1] text-[#9AA3B8] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {language === 'th' ? opt.th : opt.en}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={language === 'th' ? 'ตั้งค่าแสงนีออนและบรรยากาศ' : 'Neon atmosphere settings'}
        className={`inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-2 rounded-full border sm:px-3.5 backdrop-blur-xl transition-all duration-200 cursor-pointer select-none ${
          open
            ? 'bg-[#15182B]/95 border-[#00F5FF]/75 text-[#00F5FF] shadow-[0_0_24px_-4px_rgba(0,245,255,0.6)]'
            : 'bg-[#0B0E1A]/85 border-white/15 text-[#E5E7F0] hover:border-[#FF1493]/65 hover:text-[#FF85D5] shadow-[0_10px_28px_-10px_rgba(0,0,0,0.9)]'
        }`}
      >
        <Sliders className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#00F5FF]" />
        <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
          {language === 'th' ? 'แสงนีออน' : 'Neon FX'}
        </span>
      </button>
    </div>
  );
}
