import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Clock, Info, MapPin, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import type {
  AiMatchPreviewResult,
  StudioFixture,
  StudioTeamRecord,
} from '../../../../shared/football-studio/types';
import { requestAiMatchPreview } from '../services/footballStudioApi';

interface MatchPreviewPanelProps {
  fixtures: StudioFixture[];
  teams: StudioTeamRecord[];
  language: 'th' | 'en';
}

function formatMatchDateTime(iso: string, language: 'th' | 'en'): { date: string; time: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return { date: '—', time: '—' };
  const date = dt.toLocaleDateString(language === 'th' ? 'th-TH' : 'en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Bangkok',
  });
  const time = dt.toLocaleTimeString(language === 'th' ? 'th-TH' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  });
  return { date, time: `${time} น.` };
}

export function MatchPreviewPanel({ fixtures, teams, language }: MatchPreviewPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(fixtures[0]?.id ?? '');
  const [preview, setPreview] = useState<AiMatchPreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedFixture = useMemo(
    () => fixtures.find((f) => f.id === selectedId) ?? fixtures[0] ?? null,
    [fixtures, selectedId]
  );

  const homeTeamFull = useMemo(
    () =>
      selectedFixture
        ? teams.find(
            (t) =>
              t.id === selectedFixture.homeTeam.id ||
              t.name.toLowerCase() === selectedFixture.homeTeam.name.toLowerCase()
          )
        : undefined,
    [teams, selectedFixture]
  );

  const awayTeamFull = useMemo(
    () =>
      selectedFixture
        ? teams.find(
            (t) =>
              t.id === selectedFixture.awayTeam.id ||
              t.name.toLowerCase() === selectedFixture.awayTeam.name.toLowerCase()
          )
        : undefined,
    [teams, selectedFixture]
  );

  const handleGeneratePreview = async () => {
    if (!selectedFixture || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await requestAiMatchPreview({
        fixture: selectedFixture,
        homeContext: homeTeamFull
          ? {
              name: homeTeamFull.name,
              position: homeTeamFull.position,
              points: homeTeamFull.points,
              won: homeTeamFull.won,
              drawn: homeTeamFull.drawn,
              lost: homeTeamFull.lost,
              goalsFor: homeTeamFull.goalsFor,
              goalsAgainst: homeTeamFull.goalsAgainst,
              form: selectedFixture.homeTeam.form || homeTeamFull.form,
              playingStyleTh: homeTeamFull.playingStyleTh,
              defaultFormation: homeTeamFull.defaultFormation,
            }
          : undefined,
        awayContext: awayTeamFull
          ? {
              name: awayTeamFull.name,
              position: awayTeamFull.position,
              points: awayTeamFull.points,
              won: awayTeamFull.won,
              drawn: awayTeamFull.drawn,
              lost: awayTeamFull.lost,
              goalsFor: awayTeamFull.goalsFor,
              goalsAgainst: awayTeamFull.goalsAgainst,
              form: selectedFixture.awayTeam.form || awayTeamFull.form,
              playingStyleTh: awayTeamFull.playingStyleTh,
              defaultFormation: awayTeamFull.defaultFormation,
            }
          : undefined,
      });
      setPreview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถสร้างบทวิเคราะห์ก่อนเกมได้ในขณะนี้');
    } finally {
      setLoading(false);
    }
  };

  if (fixtures.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.09] bg-[#060C1D]/92 p-8 text-center space-y-2">
        <Trophy className="mx-auto h-8 w-8 text-[#64748B]" />
        <p className="font-display text-lg font-bold text-white">
          {language === 'th' ? 'ยังไม่มีโปรแกรมการแข่งขันในช่วง 10 วันนี้' : 'No Upcoming Fixtures in Next 10 Days'}
        </p>
        <p className="text-sm text-[#94A3B8]">
          {language === 'th'
            ? 'โปรแกรมจะอัปเดตอัตโนมัติจาก Fixture API เมื่อเข้าสู่ช่วงสัปดาห์การแข่งขันพรีเมียร์ลีก'
            : 'Fixtures refresh automatically from the live Premier League API.'}
        </p>
      </div>
    );
  }

  const dtInfo = selectedFixture ? formatMatchDateTime(selectedFixture.dateIso, language) : { date: '—', time: '—' };

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#060C1D]/92 p-5 sm:p-7 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#00E5FF]">
            MATCH PREVIEW · PREMIER LEAGUE FIXTURE API
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            {language === 'th' ? 'วิเคราะห์ก่อนการแข่งขันพรีเมียร์ลีก' : 'AI Match Preview Studio'}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => void handleGeneratePreview()}
          disabled={loading || !selectedFixture}
          className="loft-ai-studio-sweep inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00BFFF] px-5 py-2.5 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{loading ? (language === 'th' ? 'กำลังวิเคราะห์...' : 'Generating...') : 'AI MATCH PREVIEW'}</span>
        </button>
      </div>

      {/* Fixture Selector Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[260px] overflow-y-auto pr-1">
        {fixtures.map((f) => {
          const isSelected = selectedFixture?.id === f.id;
          const fTime = formatMatchDateTime(f.dateIso, language);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setSelectedId(f.id);
                setPreview(null);
                setError(null);
              }}
              className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#00E5FF] bg-[#0B1B3B]'
                  : 'border-white/[0.08] bg-[#070E22] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#94A3B8] mb-2">
                <span>{fTime.date}</span>
                <span className="text-[#00E5FF]">{fTime.time}</span>
              </div>
              <div className="space-y-1.5 text-sm font-semibold text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <img src={f.homeTeam.logo} alt={f.homeTeam.name} referrerPolicy="no-referrer" className="h-5 w-5 object-contain shrink-0" />
                    <span className="truncate">{f.homeTeam.name}</span>
                  </span>
                  {f.homeTeam.score !== null && <span className="font-mono-tabular text-[#F5B942]">{f.homeTeam.score}</span>}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <img src={f.awayTeam.logo} alt={f.awayTeam.name} referrerPolicy="no-referrer" className="h-5 w-5 object-contain shrink-0" />
                    <span className="truncate">{f.awayTeam.name}</span>
                  </span>
                  {f.awayTeam.score !== null && <span className="font-mono-tabular text-[#F5B942]">{f.awayTeam.score}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Match Broadcast Header Card */}
      {selectedFixture && (
        <div className="rounded-2xl border border-white/12 bg-gradient-to-br from-[#0A1633] via-[#070E22] to-[#0A1633] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 text-[#00E5FF] font-semibold">
              <Trophy className="h-3.5 w-3.5" />
              <span>{selectedFixture.leagueName}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>{dtInfo.date}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[#F5B942]">
              <Clock className="h-3.5 w-3.5" />
              <span>{dtInfo.time} (ICT)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              <span>{selectedFixture.stadium}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 text-center">
            {/* Home Team */}
            <div className="space-y-2">
              <img
                src={selectedFixture.homeTeam.logo}
                alt={selectedFixture.homeTeam.name}
                referrerPolicy="no-referrer"
                className="mx-auto h-16 w-16 object-contain"
              />
              <p className="font-display text-lg font-bold text-white">{selectedFixture.homeTeam.name}</p>
              <p className="font-mono-tabular text-xs text-[#94A3B8]">
                {homeTeamFull ? `#${homeTeamFull.position} · ${homeTeamFull.points} PTS` : 'Home'}
                {(selectedFixture.homeTeam.form || homeTeamFull?.form) &&
                  ` · Form: ${selectedFixture.homeTeam.form || homeTeamFull?.form}`}
              </p>
            </div>

            {/* VS Center */}
            <div className="space-y-1">
              <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#00E5FF]">VS</p>
              <p className="text-xs text-[#94A3B8]">{selectedFixture.statusDetail}</p>
            </div>

            {/* Away Team */}
            <div className="space-y-2">
              <img
                src={selectedFixture.awayTeam.logo}
                alt={selectedFixture.awayTeam.name}
                referrerPolicy="no-referrer"
                className="mx-auto h-16 w-16 object-contain"
              />
              <p className="font-display text-lg font-bold text-white">{selectedFixture.awayTeam.name}</p>
              <p className="font-mono-tabular text-xs text-[#94A3B8]">
                {awayTeamFull ? `#${awayTeamFull.position} · ${awayTeamFull.points} PTS` : 'Away'}
                {(selectedFixture.awayTeam.form || awayTeamFull?.form) &&
                  ` · Form: ${selectedFixture.awayTeam.form || awayTeamFull?.form}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-4 flex items-center gap-3 text-sm text-[#FECACA]">
          <AlertTriangle className="h-5 w-5 text-[#F87171] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Gemini Match Preview Result */}
      {preview && (
        <div className="rounded-xl border border-[#00E5FF]/30 bg-[#07122B] p-5 space-y-5">
          <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#FDE68A] flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{preview.disclaimerTh}</span>
          </div>

          <div>
            <h4 className="font-display text-lg sm:text-xl font-bold text-white">{preview.headline}</h4>
            <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">{preview.expectedTactics}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-[#00E5FF]">
                {selectedFixture?.homeTeam.name} — {language === 'th' ? 'จุดแข็ง & จุดอ่อน' : 'Strengths & Weaknesses'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {preview.homeStrengthsWeaknesses.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-[#F5B942]">
                {selectedFixture?.awayTeam.name} — {language === 'th' ? 'จุดแข็ง & จุดอ่อน' : 'Strengths & Weaknesses'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {preview.awayStrengthsWeaknesses.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-white">
                {language === 'th' ? 'ผู้เล่น / บทบาทที่น่าจับตามอง' : 'Players / Roles to Watch'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {preview.playersToWatch.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-white">
                {language === 'th' ? 'ปัจจัยที่อาจส่งผลต่อเกม' : 'Key Match Factors'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {preview.keyMatchFactors.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
