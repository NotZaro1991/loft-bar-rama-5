import React, { useEffect, useRef, useState } from 'react';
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastNonZeroVolumeRef = useRef<number>(0.7);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(readInitialVolume);
  const [isExpanded, setIsExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );
  const [audioError, setAudioError] = useState(false);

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

  // Attempt graceful autoplay on mount (silently falls back to manual play if browser blocks)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.loop = true;

    const attemptPlay = async () => {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        // Browser autoplay policy blocked unmuted playback until first user click
        setIsPlaying(false);
      }
    };

    void attemptPlay();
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
      className="fixed right-3 sm:right-6 bottom-[64px] md:bottom-6 z-40 max-w-[calc(100vw-1.5rem)]"
    >
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setAudioError(true)}
      />

      {!isExpanded ? (
        /* Compact Floating Pill */
        <div className="loft-glass-elevated flex items-center gap-2 rounded-2xl border border-[#FF2E93]/45 px-3 py-2 shadow-[0_0_26px_-6px_rgba(255,46,147,0.55)]">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'ปิดเพลง' : 'เปิดเพลง'}
            className={`inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-bold transition-all cursor-pointer ${
              isPlaying
                ? 'bg-[#FF2E93] text-[#080B14] shadow-[0_0_16px_rgba(255,46,147,0.7)]'
                : 'bg-white/[0.08] text-[#F4F1EA] hover:bg-[#FF2E93]/25 hover:text-[#FF85C8]'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-[#35E8FF] hover:bg-white/[0.12] cursor-pointer"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      ) : (
        /* Expanded Neon Glass Music Dock */
        <div className="loft-glass-elevated w-[296px] sm:w-[320px] rounded-2xl border border-[#FF2E93]/45 p-3.5 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.9),0_0_28px_-8px_rgba(255,46,147,0.45)]">
          {/* Top Row: Track Title, Loop Indicator & Collapse */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF2E93]/18 border border-[#FF2E93]/40 text-[#FF6EC7]">
                {isPlaying ? (
                  <div className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
                    <span
                      className="loft-eq-bar w-[2.5px] h-full rounded-full bg-[#FF6EC7]"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="loft-eq-bar w-[2.5px] h-full rounded-full bg-[#35E8FF]"
                      style={{ animationDelay: '180ms' }}
                    />
                    <span
                      className="loft-eq-bar w-[2.5px] h-full rounded-full bg-[#FF6EC7]"
                      style={{ animationDelay: '340ms' }}
                    />
                  </div>
                ) : (
                  <Music className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wide text-[#FF85C8] truncate">
                  LOFT BAR RAMA 5 MIX
                </p>
                <div className="flex items-center gap-1 text-[10px] text-[#B7BDCC]">
                  <Repeat className="h-2.5 w-2.5 text-[#35E8FF]" />
                  <span>
                    {audioError
                      ? language === 'th'
                        ? 'โหลดไฟล์เสียงไม่สำเร็จ'
                        : 'Audio unavailable'
                      : isPlaying
                        ? language === 'th'
                          ? 'กำลังเล่นวนอัตโนมัติ'
                          : 'Playing · Loop On'
                        : language === 'th'
                          ? 'พร้อมเปิดเพลงวนอัตโนมัติ'
                          : 'Ready · Loop On'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label={language === 'th' ? 'ย่อเครื่องเล่นเพลง' : 'Minimize music player'}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#7C8499] hover:bg-white/[0.08] hover:text-[#F4F1EA] cursor-pointer"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          {/* Controls Row: Play/Pause + Volume Controls */}
          <div className="mt-3 flex items-center gap-2.5">
            {/* Play / Pause Button */}
            <button
              type="button"
              onClick={() => void togglePlay()}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all cursor-pointer ${
                isPlaying
                  ? 'bg-[#FF2E93] text-[#080B14] shadow-[0_0_18px_rgba(255,46,147,0.72)] hover:brightness-110'
                  : 'bg-[#FF2E93]/20 border border-[#FF2E93]/60 text-[#FF85C8] hover:bg-[#FF2E93] hover:text-[#080B14]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>{language === 'th' ? 'ปิดเพลง' : 'Pause'}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>{language === 'th' ? 'เปิดเพลง' : 'Play'}</span>
                </>
              )}
            </button>

            {/* Volume Control Group */}
            <div className="flex flex-1 items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={volume === 0 ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#35E8FF] hover:bg-white/[0.12] cursor-pointer"
              >
                <VolumeIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => adjustVolume(-0.1)}
                aria-label={language === 'th' ? 'ลดเสียง' : 'Decrease volume'}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#F4F1EA] hover:bg-white/[0.14] cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={volumePercent}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                aria-label={language === 'th' ? 'ปรับระดับเสียงเพลง' : 'Music volume'}
                className="w-full min-w-[44px] accent-[#FF2E93] cursor-pointer"
              />

              <button
                type="button"
                onClick={() => adjustVolume(0.1)}
                aria-label={language === 'th' ? 'เร่งเสียง' : 'Increase volume'}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#F4F1EA] hover:bg-white/[0.14] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>

              <span className="font-mono-tabular w-9 shrink-0 text-right text-[11px] font-semibold text-[#35E8FF]">
                {volumePercent}%
              </span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
