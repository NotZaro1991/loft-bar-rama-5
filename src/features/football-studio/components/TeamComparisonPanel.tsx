import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, RefreshCw, Scale, Sparkles } from 'lucide-react';
import type { AiCompareResult, StudioTeamRecord } from '../../../../shared/football-studio/types';
import { requestAiTeamCompare } from '../services/footballStudioApi';

interface TeamComparisonPanelProps {
  teams: StudioTeamRecord[];
  initialTeamAId: string;
  language: 'th' | 'en';
}

export function TeamComparisonPanel({ teams, initialTeamAId, language }: TeamComparisonPanelProps) {
  const defaultB = teams.find((t) => t.id !== initialTeamAId)?.id ?? teams[1]?.id ?? initialTeamAId;
  const [teamAId, setTeamAId] = useState(initialTeamAId);
  const [teamBId, setTeamBId] = useState(defaultB);

  const [aiResult, setAiResult] = useState<AiCompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teamA = useMemo(() => teams.find((t) => t.id === teamAId) ?? teams[0], [teams, teamAId]);
  const teamB = useMemo(
    () => teams.find((t) => t.id === teamBId) ?? teams.find((t) => t.id !== teamA?.id) ?? teams[0],
    [teams, teamBId, teamA]
  );

  const chartData = useMemo(() => {
    if (!teamA || !teamB) return [];
    return [
      { metric: language === 'th' ? 'คะแนน' : 'Points', [teamA.shortName]: teamA.points, [teamB.shortName]: teamB.points },
      { metric: language === 'th' ? 'ชนะ' : 'Won', [teamA.shortName]: teamA.won, [teamB.shortName]: teamB.won },
      { metric: language === 'th' ? 'ยิงได้' : 'GF', [teamA.shortName]: teamA.goalsFor, [teamB.shortName]: teamB.goalsFor },
      { metric: language === 'th' ? 'เสียประตู' : 'GA', [teamA.shortName]: teamA.goalsAgainst, [teamB.shortName]: teamB.goalsAgainst },
      { metric: language === 'th' ? 'ผลต่าง' : 'GD', [teamA.shortName]: teamA.goalDifference, [teamB.shortName]: teamB.goalDifference },
    ];
  }, [teamA, teamB, language]);

  const handleCompare = async () => {
    if (!teamA || !teamB || teamA.id === teamB.id || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await requestAiTeamCompare({ teamA, teamB });
      setAiResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเปรียบเทียบทีมด้วย Gemini AI ได้ในขณะนี้');
    } finally {
      setLoading(false);
    }
  };

  if (!teamA || !teamB) return null;

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#060C1D]/92 p-5 sm:p-7 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Scale className="h-4 w-4" />
            <span>TEAM COMPARISON · HEAD-TO-HEAD ANALYTICS</span>
          </div>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            {language === 'th' ? 'เปรียบเทียบ 2 สโมสรพรีเมียร์ลีก' : 'Head-to-Head Club Comparison'}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => void handleCompare()}
          disabled={loading || teamA.id === teamB.id}
          className="loft-ai-studio-sweep inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00BFFF] px-5 py-2.5 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{loading ? (language === 'th' ? 'กำลังเปรียบเทียบ...' : 'Comparing...') : 'GEMINI AI COMPARE'}</span>
        </button>
      </div>

      {/* Team A / Team B Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#00E5FF]/30 bg-[#08122A] p-4 space-y-3">
          <label htmlFor="studio-compare-a" className="text-xs font-semibold text-[#00E5FF]">
            {language === 'th' ? 'เลือกทีม A' : 'Select Team A'}
          </label>
          <div className="flex items-center gap-3">
            <img
              src={teamA.logo}
              alt={teamA.name}
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 object-contain"
            />
            <select
              id="studio-compare-a"
              value={teamA.id}
              onChange={(e) => {
                setTeamAId(e.target.value);
                setAiResult(null);
              }}
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050914] px-3 text-sm font-semibold text-white focus:border-[#00E5FF] focus:outline-none cursor-pointer"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#050914]">
                  #{t.position} {t.name} ({t.points} PTS)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-[#F5B942]/30 bg-[#08122A] p-4 space-y-3">
          <label htmlFor="studio-compare-b" className="text-xs font-semibold text-[#F5B942]">
            {language === 'th' ? 'เลือกทีม B' : 'Select Team B'}
          </label>
          <div className="flex items-center gap-3">
            <img
              src={teamB.logo}
              alt={teamB.name}
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 object-contain"
            />
            <select
              id="studio-compare-b"
              value={teamB.id}
              onChange={(e) => {
                setTeamBId(e.target.value);
                setAiResult(null);
              }}
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050914] px-3 text-sm font-semibold text-white focus:border-[#F5B942] focus:outline-none cursor-pointer"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#050914]">
                  #{t.position} {t.name} ({t.points} PTS)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Stat Comparison Table + Interactive Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#050914]/90 p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
                <th className="py-2 text-left text-[#00E5FF]">{teamA.shortName}</th>
                <th className="py-2 text-center">{language === 'th' ? 'หัวข้อสถิติ' : 'Metric'}</th>
                <th className="py-2 text-right text-[#F5B942]">{teamB.shortName}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono-tabular">
              {[
                { label: language === 'th' ? 'อันดับ' : 'Rank', a: `#${teamA.position}`, b: `#${teamB.position}` },
                { label: language === 'th' ? 'คะแนน' : 'Points', a: teamA.points, b: teamB.points },
                { label: language === 'th' ? 'แข่ง' : 'Played', a: teamA.played, b: teamB.played },
                { label: language === 'th' ? 'ชนะ' : 'Won', a: teamA.won, b: teamB.won },
                { label: language === 'th' ? 'เสมอ' : 'Drawn', a: teamA.drawn, b: teamB.drawn },
                { label: language === 'th' ? 'แพ้' : 'Lost', a: teamA.lost, b: teamB.lost },
                { label: language === 'th' ? 'ยิงได้ (GF)' : 'Goals For', a: teamA.goalsFor, b: teamB.goalsFor },
                { label: language === 'th' ? 'เสียประตู (GA)' : 'Goals Against', a: teamA.goalsAgainst, b: teamB.goalsAgainst },
                {
                  label: language === 'th' ? 'ผลต่างประตู (GD)' : 'Goal Diff',
                  a: teamA.goalDifference > 0 ? `+${teamA.goalDifference}` : teamA.goalDifference,
                  b: teamB.goalDifference > 0 ? `+${teamB.goalDifference}` : teamB.goalDifference,
                },
                { label: language === 'th' ? 'ฟอร์มล่าสุด' : 'Form', a: teamA.form || '—', b: teamB.form || '—' },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 text-left font-bold text-white">{row.a}</td>
                  <td className="py-2.5 text-center font-sans text-xs text-[#94A3B8]">{row.label}</td>
                  <td className="py-2.5 text-right font-bold text-white">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#050914]/90 p-4 flex flex-col justify-between min-h-[320px]">
          <p className="text-xs font-semibold text-[#94A3B8] mb-2">
            {language === 'th' ? 'กราฟเปรียบเทียบสถิติฤดูกาลจริง' : 'Interactive Season Metrics Comparison'}
          </p>
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="metric" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#070E22',
                    border: '1px solid rgba(0,229,255,0.35)',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey={teamA.shortName} fill="#00BFFF" radius={[6, 6, 0, 0]} />
                <Bar dataKey={teamB.shortName} fill="#F5B942" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Playing Style Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="rounded-xl border border-white/[0.08] bg-[#08122A]/80 p-4">
          <p className="text-xs font-semibold text-[#00E5FF]">{teamA.name} · {teamA.defaultFormation}</p>
          <p className="mt-1 text-[#CBD5E1]">{language === 'th' ? teamA.playingStyleTh : teamA.playingStyleEn}</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#08122A]/80 p-4">
          <p className="text-xs font-semibold text-[#F5B942]">{teamB.name} · {teamB.defaultFormation}</p>
          <p className="mt-1 text-[#CBD5E1]">{language === 'th' ? teamB.playingStyleTh : teamB.playingStyleEn}</p>
        </div>
      </div>

      {/* Gemini AI Compare Result */}
      {error && (
        <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-4 flex items-center gap-3 text-sm text-[#FECACA]">
          <AlertTriangle className="h-5 w-5 text-[#F87171] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {aiResult && (
        <div className="rounded-xl border border-[#00E5FF]/30 bg-[#07122B] p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#00E5FF]">GEMINI AI COMPARISON BRIEFING</p>
            <h4 className="mt-1 font-display text-lg sm:text-xl font-bold text-white">{aiResult.headline}</h4>
            <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">{aiResult.executiveSummary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-[#00E5FF]">
                {language === 'th' ? `ความได้เปรียบของ ${aiResult.teamAName}` : `${aiResult.teamAName} Edge`}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {aiResult.teamAEdge.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#00E5FF] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-[#F5B942]">
                {language === 'th' ? `ความได้เปรียบของ ${aiResult.teamBName}` : `${aiResult.teamBName} Edge`}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {aiResult.teamBEdge.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-white">
                {language === 'th' ? 'จุดปะทะทางแท็กติก (Tactical Battle)' : 'Tactical Battle'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {aiResult.tacticalBattle.map((b, i) => (
                  <li key={i}>• {b}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-4 space-y-2">
              <p className="text-xs font-bold text-white">
                {language === 'th' ? 'ปัจจัยชี้ขาดเกม (Key Deciding Factors)' : 'Key Deciding Factors'}
              </p>
              <ul className="space-y-1.5 text-[#CBD5E1]">
                {aiResult.keyDecidingFactors.map((b, i) => (
                  <li key={i}>• {b}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-[#94A3B8] pt-2 border-t border-white/[0.07]">{aiResult.disclaimerTh}</p>
        </div>
      )}
    </div>
  );
}
