import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const AUDIO_SRC = '/assets/aistudio/22_6964efb7.mp3';
const VOLUME_STORAGE_KEY = 'loftbar_bgm_volume_v1';

function readInitialVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return 0.7;
}

export function BackgroundMusicPlayer() {
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastNonZeroVolumeRef = useRef<number>(0.7);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(readInitialVolume);
  const [isExpanded, setIsExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );
  const [audioError, setAudioError] = useState(false);

  const isBudgetPage = pathname === '/budget';

  // Sync audio element volume & persist preference
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
      audio.muted = volume === 0;
    }
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
    }
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // ignore storage errors
    }
  }, [volume]);

  // Configure loop & volume without firing eager MP3 range requests during initial page boot
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.loop = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        setAudioError(false);
        if (volume === 0) {
          setVolume(lastNonZeroVolumeRef.current || 0.7);
        }
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const adjustVolume = (delta: number) => {
    setVolume((prev) => {
      const next = Math.min(1, Math.max(0, Math.round((prev + delta) * 100) / 100));
      return next;
    });
  };

  const toggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastNonZeroVolumeRef.current || 0.7);
    }
  };

  const volumePercent = Math.round(volume * 100);

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <aside
      aria-label={language === 'th' ? 'เครื่องเล่นเพลงพื้นหลัง LOFT BAR RAMA 5' : 'LOFT BAR RAMA 5 Background Music Player'}
      className={`fixed right-2.5 sm:right-6 ${
        isBudgetPage ? 'bottom-[114px] md:bottom-[60px] lg:bottom-6' : 'bottom-[66px] md:bottom-6'
      } z-40 max-w-[calc(100vw-1.25rem)] transition-all duration-200`}
    >
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setAudioError(true)}
      />

      {!isExpanded ? (
        /* Ultra-Compact Floating Pill on Mobile, Full Pill on Desktop */
        <div className="loft-glass-elevated flex items-center gap-1 sm:gap-2 rounded-full sm:rounded-2xl border border-[#FF2E93]/45 px-1.5 py-1 sm:px-3 sm:py-2 shadow-[0_0_20px_-6px_rgba(255,46,147,0.55)]">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'ปิดเพลง' : 'เปิดเพลง'}
            className={`inline-flex h-7 sm:h-9 items-center gap-1 sm:gap-2 rounded-full sm:rounded-xl border px-2 sm:px-3 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              isPlaying
                ? 'border-[#FF2E93] bg-[#FF2E93] text-[#080B14] shadow-[0_0_14px_rgba(255,46,147,0.7)]'
                : 'border-white/15 bg-white/[0.08] text-[#F4F1EA] hover:border-[#FF2E93]/60 hover:bg-[#FF2E93]/25 hover:text-[#FF85C8]'
            }`}
          >
            {isPlaying ? (
              <Pause className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            ) : (
              <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            )}
            <span className="sm:hidden">
              {isPlaying
                ? language === 'th'
                  ? 'พัก'
                  : 'Pause'
                : language === 'th'
                  ? 'เพลง'
                  : 'Music'}
            </span>
            <span className="hidden sm:inline">
              {isPlaying
                ? language === 'th'
                  ? 'ปิดเพลง'
                  : 'Pause'
                : language === 'th'
                  ? 'เปิดเพลง'
                  : 'Play'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-label={language === 'th' ? 'ขยายแถบควบคุมเสียง' : 'Expand volume controls'}
            className="inline-flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full sm:rounded-xl border border-white/15 bg-white/[0.06] text-[#35E8FF] hover:border-[#35E8FF]/50 hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      ) : (
        /* Compact Neon Glass Music Dock (Slim on Mobile, Full on Desktop) */
        <div className="loft-glass-elevated w-[228px] sm:w-[316px] rounded-xl sm:rounded-2xl border border-[#FF2E93]/45 p-2.5 sm:p-3.5 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.9),0_0_24px_-8px_rgba(255,46,147,0.45)]">
          {/* Top Row: Track Title, Loop Indicator & Collapse */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 pb-1.5 sm:pb-2.5 border-b border-white/[0.08]">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <div className="flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md sm:rounded-lg bg-[#FF2E93]/18 border border-[#FF2E93]/40 text-[#FF6EC7]">
                {isPlaying ? (
                  <div className="flex items-end gap-[2px] h-3 sm:h-3.5" aria-hidden="true">
                    <span
                      className="loft-eq-bar w-[2px] sm:w-[2.5px] h-full rounded-full bg-[#FF6EC7]"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="loft-eq-bar w-[2px] sm:w-[2.5px] h-full rounded-full bg-[#35E8FF]"
                      style={{ animationDelay: '180ms' }}
                    />
                    <span
                      className="loft-eq-bar w-[2px] sm:w-[2.5px] h-full rounded-full bg-[#FF6EC7]"
                      style={{ animationDelay: '340ms' }}
                    />
                  </div>
                ) : (
                  <Music className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-bold tracking-wide text-[#FF85C8] truncate">
                  LOFT BAR MIX
                </p>
                <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-[#B7BDCC]">
                  <Repeat className="h-2.5 w-2.5 text-[#35E8FF] shrink-0" />
                  <span className="truncate">
                    {audioError
                      ? language === 'th'
                        ? 'โหลดเสียงไม่สำเร็จ'
                        : 'Audio unavailable'
                      : isPlaying
                        ? language === 'th'
                          ? 'กำลังเล่นวน'
                          : 'Playing · Loop'
                        : language === 'th'
                          ? 'พร้อมเปิดเพลง'
                          : 'Ready · Loop'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label={language === 'th' ? 'ย่อเครื่องเล่นเพลง' : 'Minimize music player'}
              className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md sm:rounded-lg border border-white/12 bg-white/[0.04] text-[#7C8499] hover:border-white/25 hover:bg-white/[0.08] hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>

          {/* Controls Row: Play/Pause + Volume Controls */}
          <div className="mt-2 sm:mt-3 flex items-center gap-1.5 sm:gap-2.5">
            {/* Play / Pause Button */}
            <button
              type="button"
              onClick={() => void togglePlay()}
              className={`inline-flex h-8 sm:h-10 shrink-0 items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl border px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                isPlaying
                  ? 'border-[#FF2E93] bg-[#FF2E93] text-[#080B14] shadow-[0_0_16px_rgba(255,46,147,0.72)] hover:brightness-110'
                  : 'border-[#FF2E93]/60 bg-[#FF2E93]/20 text-[#FF85C8] hover:bg-[#FF2E93] hover:text-[#080B14]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" />
                  <span>{language === 'th' ? 'พัก' : 'Pause'}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" />
                  <span>{language === 'th' ? 'เล่น' : 'Play'}</span>
                </>
              )}
            </button>

            {/* Volume Control Group */}
            <div className="flex flex-1 items-center gap-1 sm:gap-1.5 min-w-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={volume === 0 ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="inline-flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md sm:rounded-lg border border-white/12 bg-white/[0.06] text-[#35E8FF] hover:border-[#35E8FF]/45 hover:bg-white/[0.12] transition-colors cursor-pointer"
              >
                <VolumeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              <button
                type="button"
                onClick={() => adjustVolume(-0.1)}
                aria-label={language === 'th' ? 'ลดเสียง' : 'Decrease volume'}
                className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md sm:rounded-lg border border-white/12 bg-white/[0.06] text-[#F4F1EA] hover:border-white/25 hover:bg-white/[0.14] transition-colors cursor-pointer"
              >
                <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </button>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={volumePercent}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                aria-label={language === 'th' ? 'ปรับระดับเสียงเพลง' : 'Music volume'}
                className="w-full min-w-[32px] sm:min-w-[44px] accent-[#FF2E93] cursor-pointer"
              />

              <button
                type="button"
                onClick={() => adjustVolume(0.1)}
                aria-label={language === 'th' ? 'เร่งเสียง' : 'Increase volume'}
                className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md sm:rounded-lg border border-white/12 bg-white/[0.06] text-[#F4F1EA] hover:border-white/25 hover:bg-white/[0.14] transition-colors cursor-pointer"
              >
                <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </button>

              <span className="font-mono-tabular w-7 sm:w-9 shrink-0 text-right text-[10px] sm:text-[11px] font-semibold text-[#35E8FF]">
                {volumePercent}%
              </span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
