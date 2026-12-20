import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Compass,
  Info,
  MessageSquare,
  RefreshCw,
  Send,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Target,
  Users,
} from 'lucide-react';
import type {
  AiAskResult,
  AiTeamAnalysisResult,
  FormationCode,
  StudioFixture,
  StudioPlayer,
  StudioTeamRecord,
} from '../../../../shared/football-studio/types';
import { requestAiTeamAnalysis, requestAiTeamQuestion } from '../services/footballStudioApi';

interface AiAnalysisPanelProps {
  team: StudioTeamRecord;
  players: StudioPlayer[];
  formation: FormationCode;
  nextFixture: StudioFixture | null;
  geminiConfigured: boolean;
  language: 'th' | 'en';
  onShareAnalysis: (analysis: AiTeamAnalysisResult) => void;
}

const PRESET_QUESTIONS_TH = [
  'ทีมนี้เล่นแผนอะไรดีที่สุด?',
  'จุดอ่อนของทีมอยู่ตรงไหน?',
  'นักเตะคนไหนสำคัญที่สุด?',
  'ควรปรับแท็กติกอย่างไร?',
  'ทีมนี้มีจุดแข็งในการเล่นเกมรุกอย่างไร?',
];

export function AiAnalysisPanel({
  team,
  players,
  formation,
  nextFixture,
  geminiConfigured,
  language,
  onShareAnalysis,
}: AiAnalysisPanelProps) {
  const [analysis, setAnalysis] = useState<AiTeamAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questionInput, setQuestionInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [qaHistory, setQaHistory] = useState<AiAskResult[]>([]);

  // Reset AI report when team switches
  useEffect(() => {
    setAnalysis(null);
    setError(null);
    setQaHistory([]);
    setAskError(null);
  }, [team.id]);

  const handleAnalyzeTeam = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const nextFixtureLabel = nextFixture
        ? `${nextFixture.homeTeam.name} vs ${nextFixture.awayTeam.name} (${nextFixture.stadium})`
        : undefined;
      const result = await requestAiTeamAnalysis({
        team,
        formation,
        players,
        nextFixture: nextFixtureLabel,
      });
      setAnalysis(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถวิเคราะห์ข้อมูลทีมด้วย Google Gemini ได้ในขณะนี้'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setAskError(null);
    try {
      const result = await requestAiTeamQuestion({
        team,
        formation,
        players,
        question: trimmed,
      });
      setQaHistory((prev) => [result, ...prev.slice(0, 4)]);
      setQuestionInput('');
    } catch (err) {
      setAskError(
        err instanceof Error ? err.message : 'ไม่สามารถส่งคำถามไปยัง Google Gemini ได้ในขณะนี้'
      );
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="loft-ai-analysis rounded-2xl p-5 sm:p-7 space-y-6">
      {/* Header + Primary AI Trigger */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Brain className="h-4 w-4" />
            <span>GOOGLE GEMINI AI · TACTICAL COMMAND ANALYST</span>
          </div>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            {language === 'th'
              ? `วิเคราะห์เชิงลึก ${team.name} ด้วย Google Gemini AI`
              : `Deep Tactical Analysis: ${team.name}`}
          </h3>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {language === 'th'
              ? `อ้างอิงอันดับ #${team.position} (${team.points} คะแนน, ${team.goalsFor} ได้ / ${team.goalsAgainst} เสีย) และนักเตะจริง ${players.length} คน ในแผน ${formation}`
              : `Grounded on live Rank #${team.position} (${team.points} pts, ${team.goalsFor} GF / ${team.goalsAgainst} GA) and ${players.length} verified squad members in ${formation}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleAnalyzeTeam()}
            disabled={loading}
            className="loft-ai-studio-sweep inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00BFFF] px-5 py-2.5 text-sm font-bold text-[#050914] shadow-[0_10px_30px_-10px_rgba(0,191,255,0.85)] hover:bg-[#00E5FF] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{loading ? (language === 'th' ? 'กำลังวิเคราะห์...' : 'Analyzing...') : 'AI ANALYZE TEAM'}</span>
          </button>

          {analysis && (
            <button
              type="button"
              onClick={() => onShareAnalysis(analysis)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F5B942]/45 bg-[#F5B942]/15 px-4 py-2.5 text-sm font-semibold text-[#FDE68A] hover:bg-[#F5B942]/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-[#F5B942]" />
              <span>{language === 'th' ? 'แชร์บทวิเคราะห์' : 'Share AI Analysis'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4" aria-busy="true">
          <p className="text-sm font-semibold text-[#00E5FF]">
            {language === 'th'
              ? `Google Gemini กำลังประมวลผลข้อมูลจริงของ ${team.name} ครบทั้ง 8 หมวด (A–H)...`
              : `Google Gemini is analyzing verified data for ${team.name} across sections A–H...`}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 rounded-xl bg-[#0D1A36]/80 animate-pulse" />
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#F87171] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                {language === 'th' ? 'ไม่สามารถสร้างบทวิเคราะห์ได้' : 'Analysis Failed'}
              </p>
              <p className="mt-0.5 text-sm text-[#FECACA]">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleAnalyzeTeam()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-bold text-white hover:bg-[#DC2626] shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{language === 'th' ? 'ลองใหม่' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Empty Initial State */}
      {!analysis && !loading && !error && (
        <div className="rounded-xl border border-white/[0.08] bg-[#060C1E]/85 p-6 text-center space-y-3">
          <Brain className="mx-auto h-9 w-9 text-[#00E5FF]" />
          <h4 className="font-display text-lg font-bold text-white">
            {language === 'th'
              ? `พร้อมวิเคราะห์แท็กติก ${team.name} ครบ 8 มิติ (A–H)`
              : `Ready for 8-Point Tactical Report on ${team.name}`}
          </h4>
          <p className="mx-auto max-w-2xl text-sm text-[#94A3B8]">
            {language === 'th'
              ? 'กดปุ่ม AI ANALYZE TEAM ด้านบนเพื่อให้ Google Gemini วิเคราะห์ภาพรวมทีม เกมรุก เกมรับ แดนกลาง นักเตะสำคัญ แท็กติก จุดแข็ง-จุดอ่อน และมุมมองก่อนเกมถัดไปจากข้อมูลจริง'
              : 'Click AI ANALYZE TEAM above for a complete Thai tactical report grounded in verified live standings and squad stats.'}
          </p>
        </div>
      )}

      {/* Rendered 8-Section Structured Analysis (A–H) */}
      {analysis && !loading && (
        <div className="space-y-5">
          {/* Disclaimer & Verification Banner */}
          <div className="rounded-xl border border-[#00E5FF]/25 bg-[#061329]/90 px-4 py-3 text-xs text-[#BAE6FD] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#00E5FF] shrink-0 mt-0.5" />
            <span>{analysis.disclaimerTh}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { sec: analysis.sections.teamOverview, icon: Shield, accent: 'text-[#00E5FF]' },
              { sec: analysis.sections.attackAnalysis, icon: Swords, accent: 'text-[#4ADE80]' },
              { sec: analysis.sections.defenseAnalysis, icon: Shield, accent: 'text-[#38BDF8]' },
              { sec: analysis.sections.midfieldAnalysis, icon: Compass, accent: 'text-[#F5B942]' },
            ].map(({ sec, icon: Icon, accent }) => (
              <article
                key={sec.title}
                className="rounded-xl border border-white/[0.08] bg-[#060D20]/92 p-5 space-y-3"
              >
                <div className={`flex items-center gap-2 text-sm font-bold ${accent}`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <h4>{sec.title}</h4>
                </div>
                <p className="text-sm leading-relaxed text-[#E2E8F0]">{sec.summary}</p>
                <ul className="space-y-1.5 pt-2 border-t border-white/[0.06] text-xs sm:text-sm text-[#CBD5E1]">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#00E5FF] shrink-0 mt-1" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* Section E: Key Players */}
          <article className="rounded-xl border border-white/[0.08] bg-[#060D20]/92 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F5B942]">
              <Users className="h-4 w-4" />
              <h4>{analysis.sections.keyPlayers.title}</h4>
            </div>
            <p className="text-sm text-[#E2E8F0]">{analysis.sections.keyPlayers.summary}</p>
            {analysis.sections.keyPlayers.players.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {analysis.sections.keyPlayers.players.map((kp, i) => (
                  <div
                    key={`${kp.name}-${i}`}
                    className="rounded-xl border border-white/[0.08] bg-[#0A142C] p-3.5 space-y-1"
                  >
                    <p className="font-display text-sm font-bold text-white">{kp.name}</p>
                    <p className="text-xs font-semibold text-[#00E5FF]">{kp.role}</p>
                    <p className="text-xs leading-relaxed text-[#CBD5E1]">{kp.impact}</p>
                  </div>
                ))}
              </div>
            )}
          </article>

          {/* Section F: Tactical Analysis & H: Match Insight */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="rounded-xl border border-white/[0.08] bg-[#060D20]/92 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#00E5FF]">
                  <Target className="h-4 w-4" />
                  <h4>{analysis.sections.tacticalAnalysis.title}</h4>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-[#F5B942]">
                  {analysis.sections.tacticalAnalysis.recommendedFormation}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#E2E8F0]">
                {analysis.sections.tacticalAnalysis.summary}
              </p>
              <ul className="space-y-1.5 pt-2 border-t border-white/[0.06] text-xs sm:text-sm text-[#CBD5E1]">
                {analysis.sections.tacticalAnalysis.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#F5B942] shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-xl border border-white/[0.08] bg-[#060D20]/92 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#38BDF8]">
                <Sparkles className="h-4 w-4" />
                <h4>{analysis.sections.matchInsight.title}</h4>
              </div>
              <p className="text-sm leading-relaxed text-[#E2E8F0]">
                {analysis.sections.matchInsight.summary}
              </p>
              <ul className="space-y-1.5 pt-2 border-t border-white/[0.06] text-xs sm:text-sm text-[#CBD5E1]">
                {analysis.sections.matchInsight.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8] shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {/* Section G: Strength & Weakness (SWOT) */}
          <article className="rounded-xl border border-white/[0.08] bg-[#060D20]/92 p-5 space-y-4">
            <h4 className="text-sm font-bold text-white">{analysis.sections.strengthAndWeakness.title}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
              {[
                { label: 'จุดแข็ง (Strengths)', items: analysis.sections.strengthAndWeakness.strengths, color: 'text-[#4ADE80]' },
                { label: 'จุดอ่อน (Weaknesses)', items: analysis.sections.strengthAndWeakness.weaknesses, color: 'text-[#F87171]' },
                { label: 'โอกาส (Opportunities)', items: analysis.sections.strengthAndWeakness.opportunities, color: 'text-[#38BDF8]' },
                { label: 'ความเสี่ยง (Risks)', items: analysis.sections.strengthAndWeakness.risks, color: 'text-[#F5B942]' },
              ].map((col) => (
                <div key={col.label} className="rounded-xl border border-white/[0.07] bg-[#091228] p-3.5 space-y-2">
                  <p className={`font-bold text-xs ${col.color}`}>{col.label}</p>
                  <ul className="space-y-1.5 text-[#CBD5E1]">
                    {col.items.map((it, idx) => (
                      <li key={idx}>• {it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}

      {/* Interactive Follow-Up Tactical Q&A */}
      <div className="border-t border-white/[0.08] pt-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <MessageSquare className="h-4 w-4 text-[#00E5FF]" />
          <span>
            {language === 'th'
              ? `ถาม-ตอบแท็กติกเพิ่มเติมเกี่ยวกับ ${team.name}`
              : `Ask Gemini Tactical Follow-Up Questions (${team.name})`}
          </span>
        </div>

        {/* 5 Preset Quick Questions */}
        <div className="flex flex-wrap gap-2">
          {PRESET_QUESTIONS_TH.map((q) => (
            <button
              key={q}
              type="button"
              disabled={asking}
              onClick={() => void handleAskQuestion(q)}
              className="min-h-[36px] rounded-xl border border-white/12 bg-[#081229] px-3 py-1.5 text-xs font-medium text-[#D4DAE8] hover:border-[#00E5FF] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Custom Question Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAskQuestion(questionInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            maxLength={300}
            placeholder={
              language === 'th'
                ? `พิมพ์คำถามแท็กติกเกี่ยวกับ ${team.name} เช่น แผนรับมือทีมบิ๊กซิกซ์...`
                : `Ask a tactical question about ${team.name}...`
            }
            className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-[#050914] px-4 text-sm text-white placeholder:text-[#64748B] focus:border-[#00E5FF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || !questionInput.trim()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00BFFF] px-5 py-2.5 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {asking ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{language === 'th' ? 'ถาม Gemini AI' : 'Ask Gemini'}</span>
          </button>
        </form>

        {askError && <p className="text-xs text-[#FCA5A5]">{askError}</p>}

        {qaHistory.length > 0 && (
          <div className="space-y-3 pt-2">
            {qaHistory.map((item, idx) => (
              <div
                key={`${item.generatedAt}-${idx}`}
                className="rounded-xl border border-[#00E5FF]/20 bg-[#060E24] p-4 space-y-2.5"
              >
                <p className="text-xs font-bold text-[#F5B942]">Q: {item.question}</p>
                <p className="text-sm leading-relaxed text-[#E2E8F0] whitespace-pre-line">{item.answer}</p>
                {item.verifiedFactsUsed.length > 0 && (
                  <p className="text-[11px] text-[#94A3B8] pt-2 border-t border-white/[0.06]">
                    {language === 'th' ? 'ข้อเท็จจริงที่ใช้อ้างอิง: ' : 'Verified facts referenced: '}
                    {item.verifiedFactsUsed.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
