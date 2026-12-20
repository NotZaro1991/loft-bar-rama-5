import React, { useEffect, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import type { FormationCode, StudioTeamRecord } from '../../../../shared/football-studio/types';

export interface ShareCardPayload {
  kind: 'profile' | 'formation' | 'analysis';
  title: string;
  headline: string;
  summaryText: string;
  formation: FormationCode;
}

interface FanShareCardModalProps {
  team: StudioTeamRecord;
  payload: ShareCardPayload | null;
  seasonLabel: string;
  language: 'th' | 'en';
  onClose: () => void;
}

export function FanShareCardModal({
  team,
  payload,
  seasonLabel,
  language,
  onClose,
}: FanShareCardModalProps) {
  const [copiedState, setCopiedState] = useState<'idle' | 'copied' | 'shared'>('idle');

  useEffect(() => {
    if (!payload) return;
    setCopiedState('idle');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const formattedShareText = [
    `⚽ ${payload.title} — ${team.name} (${seasonLabel})`,
    `📊 อันดับ #${team.position} | ${team.points} คะแนน (${team.won}-${team.drawn}-${team.lost}) | แผน ${payload.formation}`,
    `🏟️ สนามเหย้า: ${team.stadiumName}`,
    '',
    payload.summaryText,
    '',
    `🔥 LOFT BAR RAMA 5 · AI Football Tactical Studio`,
    shareUrl,
  ].join('\n');

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedShareText);
      setCopiedState('copied');
      window.setTimeout(() => setCopiedState('idle'), 2400);
    } catch {
      setCopiedState('idle');
    }
  };

  const handleWebShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${payload.title} | LOFT BAR RAMA 5`,
          text: formattedShareText,
          url: shareUrl,
        });
        setCopiedState('shared');
        window.setTimeout(() => setCopiedState('idle'), 2400);
        return;
      } catch {
        // User cancelled or Web Share unavailable — fallback to copy
      }
    }
    await handleCopyText();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={payload.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/90 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#00E5FF]/35 bg-[#060C1E] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.96)]"
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <p className="text-sm font-bold text-white">
            {language === 'th' ? 'Social Presentation Card · แชร์ให้แฟนบอล' : 'Social Presentation Card'}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'th' ? 'ปิดหน้าต่างแชร์' : 'Close share card'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white hover:border-[#00E5FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Social Presentation Card */}
        <div className="p-5 space-y-5">
          <div className="relative overflow-hidden rounded-2xl border border-[#00E5FF]/35 bg-[#050914]">
            <img
              src="/src/assets/images/stadium_night_aerial_1797759589269.jpg"
              alt={team.stadiumName}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background: `linear-gradient(145deg, rgba(5,9,20,0.92) 15%, ${team.primaryColor}40 60%, rgba(5,9,20,0.96) 100%)`,
              }}
            />

            <div className="relative z-10 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={team.logo}
                    alt={team.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 shrink-0 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)]"
                  />
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[11px] font-bold text-[#00E5FF]">
                      PREMIER LEAGUE {seasonLabel} · RANK #{team.position}
                    </p>
                    <h4 className="font-display text-xl font-bold text-white truncate">{team.name}</h4>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg border border-[#F5B942]/50 bg-[#050914]/80 px-2.5 py-1 text-xs font-extrabold text-[#F5B942] shrink-0">
                  {payload.formation}
                </span>
              </div>

              <div className="rounded-xl border border-white/12 bg-[#050914]/78 p-4 space-y-1.5 backdrop-blur-sm">
                <p className="text-xs font-bold text-[#F5B942]">{payload.headline}</p>
                <p className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0] line-clamp-4">
                  {payload.summaryText}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-[#CBD5E1] pt-1">
                <span>🏟️ {team.stadiumName}</span>
                <span className="font-display font-bold tracking-wider text-[#00E5FF]">
                  LOFT BAR RAMA 5
                </span>
              </div>
            </div>
          </div>

          {/* Share & Copy Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleWebShare()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#00BFFF] px-4 py-2.5 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>
                {copiedState === 'shared'
                  ? language === 'th'
                    ? 'แชร์เรียบร้อย!'
                    : 'Shared!'
                  : language === 'th'
                    ? 'แชร์ลง Facebook / โซเชียล'
                    : 'Share to Social'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0A1328] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedState === 'copied' ? (
                <Check className="h-4 w-4 text-[#4ADE80]" />
              ) : (
                <Copy className="h-4 w-4 text-[#00E5FF]" />
              )}
              <span>
                {copiedState === 'copied'
                  ? language === 'th'
                    ? 'คัดลอกข้อมูลแล้ว!'
                    : 'Copied!'
                  : language === 'th'
                    ? 'คัดลอกข้อมูล & ลิงก์'
                    : 'Copy Info & Link'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
