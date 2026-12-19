import React, { useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { AnnouncementAnimation } from '../../types/domain';

type SpeedPreset = 'slow' | 'normal' | 'fast';

const SPEED_SECONDS: Record<SpeedPreset, number> = {
  slow: 48,
  normal: 34,
  fast: 22,
};

function getAnimationClass(type: AnnouncementAnimation): string {
  switch (type) {
    case 'fade':
      return 'animate-loft-fade';
    case 'soft_neon_glow':
      return 'animate-loft-glow';
    case 'subtle_pulse':
      return 'animate-loft-fade';
    case 'slide':
      return 'animate-loft-slide';
    case 'static':
    case 'scroll_left':
    default:
      return '';
  }
}

export function AnnouncementTicker() {
  const { language, t } = useLanguage();
  const { activeAnnouncements, settings } = useSiteConfig();
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<SpeedPreset>('normal');

  const tickerItems = useMemo(
    () => activeAnnouncements.filter((item) => item.display_position === 'top_ticker'),
    [activeAnnouncements]
  );

  if (tickerItems.length === 0) {
    return null;
  }

  const primaryAnimation = tickerItems[0]?.animation_type ?? 'scroll_left';
  const durationSeconds =
    speed === 'normal' && settings.announcement_speed_seconds > 0
      ? settings.announcement_speed_seconds
      : SPEED_SECONDS[speed];

  const isScrolling = primaryAnimation === 'scroll_left';

  const cycleSpeed = () => {
    setSpeed((prev) => (prev === 'normal' ? 'slow' : prev === 'slow' ? 'fast' : 'normal'));
  };

  const speedLabel =
    speed === 'slow'
      ? t.ticker.speedSlow
      : speed === 'fast'
        ? t.ticker.speedFast
        : t.ticker.speedNormal;

  return (
    <div
      role="region"
      aria-label={t.ticker.label}
      className="sticky top-[72px] z-[38] w-full loft-ticker-neon-bar text-[#F8F6F0]"
    >
      <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-5 sm:px-8 lg:px-10 h-11">
        {/* Announcement Track */}
        <div className="relative flex-1 overflow-hidden">
          {isScrolling ? (
            <div
              data-paused={paused ? 'true' : 'false'}
              style={{ ['--marquee-duration' as string]: `${durationSeconds}s` }}
              className="animate-loft-marquee flex w-max items-center gap-12 text-sm sm:text-[15px] font-semibold tracking-wide whitespace-nowrap"
            >
              {[0, 1].map((dupIndex) => (
                <div
                  key={dupIndex}
                  aria-hidden={dupIndex === 1}
                  className="flex items-center gap-12"
                >
                  {tickerItems.map((item) => {
                    const title = language === 'th' ? item.title_th : item.title_en;
                    const content = language === 'th' ? item.content_th : item.content_en;
                    return (
                      <span
                        key={`${dupIndex}-${item.id}`}
                        className="inline-flex items-center gap-2.5"
                      >
                        <span className="font-bold loft-ticker-neon-badge">{title}</span>
                        <span className="text-[#00F5FF]/70" aria-hidden="true">
                          ✦
                        </span>
                        <span className="loft-ticker-neon-text font-semibold">{content}</span>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`flex items-center gap-6 overflow-x-auto text-sm sm:text-[15px] font-semibold whitespace-nowrap ${getAnimationClass(primaryAnimation)}`}
            >
              {tickerItems.map((item) => {
                const title = language === 'th' ? item.title_th : item.title_en;
                const content = language === 'th' ? item.content_th : item.content_en;
                return (
                  <span key={item.id} className="inline-flex items-center gap-2.5">
                    <span className="font-bold loft-ticker-neon-badge">{title}</span>
                    <span className="text-[#00F5FF]/70" aria-hidden="true">
                      ✦
                    </span>
                    <span className="loft-ticker-neon-text">{content}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Accessible Motion & Speed Controls */}
        {isScrolling && (
          <div className="hidden sm:flex items-center gap-2 shrink-0 border-l border-white/[0.12] pl-3">
            <button
              type="button"
              onClick={cycleSpeed}
              className="px-2 py-1 text-xs font-medium text-[#B7C0D4] hover:text-[#00F5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              {speedLabel}
            </button>
            <button
              type="button"
              onClick={() => setPaused((prev) => !prev)}
              aria-label={paused ? t.ticker.play : t.ticker.pause}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#D4DAE8] hover:text-[#00F5FF] hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
