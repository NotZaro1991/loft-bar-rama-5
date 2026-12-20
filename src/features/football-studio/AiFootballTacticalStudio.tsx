import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Building2,
  Calendar,
  Copy,
  RefreshCw,
  Scale,
  Search,
  Share2,
  Shield,
  Shirt,
  Sparkles,
  Star,
  Target,
  Users,
} from 'lucide-react';
import '../../styles/loft-ai-studio.css';
import { useLanguage } from '../../context/LanguageContext';
import type {
  AiTeamAnalysisResult,
  FormationCode,
  StudioOverviewPayload,
  StudioRosterPayload,
  StudioTeamRecord,
  TacticalMode,
} from '../../../shared/football-studio/types';
import { fetchStudioOverview, fetchStudioTeamRoster } from './services/footballStudioApi';
import { TeamProfilePanel } from './components/TeamProfilePanel';
import { TacticalBoard } from './components/TacticalBoard';
import { TeamKitShowcase } from './components/TeamKitShowcase';
import { StadiumExperience } from './components/StadiumExperience';
import { PlayerDatabasePanel } from './components/PlayerDatabasePanel';
import { AiAnalysisPanel } from './components/AiAnalysisPanel';
import { TeamComparisonPanel } from './components/TeamComparisonPanel';
import { MatchPreviewPanel } from './components/MatchPreviewPanel';
import { FanShareCardModal, type ShareCardPayload } from './components/FanShareCardModal';

type StudioTab =
  | 'profile'
  | 'tactical'
  | 'ai'
  | 'players'
  | 'kits'
  | 'stadium'
  | 'compare'
  | 'preview';

function ClubMiniLogo({ src, name, abbr }: { src: string; name: string; abbr: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#0C1734] font-mono-tabular text-xs font-bold text-[#00E5FF]">
        {abbr.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-10 w-10 shrink-0 object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]"
    />
  );
}

export function AiFootballTacticalStudio() {
  const { language } = useLanguage();

  const [overview, setOverview] = useState<StudioOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showPopularOnly, setShowPopularOnly] = useState(false);

  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<StudioTab>('tactical');
  const [formation, setFormation] = useState<FormationCode>('4-3-3');

  // Roster state for currently selected team
  const [roster, setRoster] = useState<StudioRosterPayload | null>(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  // Share modal & quick copy state
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [copiedQuick, setCopiedQuick] = useState(false);

  const detailPanelRef = useRef<HTMLDivElement | null>(null);
  const rosterReqRef = useRef(0);

  // Debounce search input (180ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadOverview = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await fetchStudioOverview(forceRefresh);
      setOverview(data);
      setSelectedTeamId((prev) => {
        if (prev && data.teams.some((t) => t.id === prev)) return prev;
        return data.teams[0]?.id ?? '';
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถโหลดข้อมูล AI Football Tactical Studio ได้ในขณะนี้'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const selectedTeam: StudioTeamRecord | null = useMemo(() => {
    if (!overview || overview.teams.length === 0) return null;
    return overview.teams.find((t) => t.id === selectedTeamId) ?? overview.teams[0];
  }, [overview, selectedTeamId]);

  // Sync default formation when team changes
  useEffect(() => {
    if (selectedTeam) {
      setFormation(selectedTeam.defaultFormation);
    }
  }, [selectedTeam?.id, selectedTeam?.defaultFormation]);

  const loadSelectedRoster = useCallback(async (team: StudioTeamRecord) => {
    const reqId = ++rosterReqRef.current;
    setRosterLoading(true);
    setRosterError(null);
    try {
      const data = await fetchStudioTeamRoster(team.id, team.footballDataTeamId);
      if (reqId !== rosterReqRef.current) return;
      setRoster(data);
    } catch (err) {
      if (reqId !== rosterReqRef.current) return;
      setRoster(null);
      setRosterError(
        err instanceof Error ? err.message : 'ไม่สามารถโหลดรายชื่อนักเตะของสโมสรได้'
      );
    } finally {
      if (reqId === rosterReqRef.current) {
        setRosterLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!selectedTeam) return;
    void loadSelectedRoster(selectedTeam);
  }, [selectedTeam?.id, selectedTeam?.footballDataTeamId, loadSelectedRoster]);

  const filteredTeams = useMemo(() => {
    if (!overview) return [];
    return overview.teams.filter((t) => {
      if (showPopularOnly && !t.popular) return false;
      if (!debouncedSearch) return true;
      return (
        t.name.toLowerCase().includes(debouncedSearch) ||
        t.nameTh.toLowerCase().includes(debouncedSearch) ||
        t.nicknameTh.toLowerCase().includes(debouncedSearch) ||
        t.nicknameEn.toLowerCase().includes(debouncedSearch) ||
        t.abbreviation.toLowerCase().includes(debouncedSearch) ||
        t.stadiumName.toLowerCase().includes(debouncedSearch)
      );
    });
  }, [overview, debouncedSearch, showPopularOnly]);

  const popularTeams = useMemo(
    () => (overview ? overview.teams.filter((t) => t.popular) : []),
    [overview]
  );

  const selectedTeamNextFixture = useMemo(() => {
    if (!overview || !selectedTeam) return null;
    return (
      overview.fixtures.find(
        (f) => f.homeTeam.id === selectedTeam.id || f.awayTeam.id === selectedTeam.id
      ) ?? null
    );
  }, [overview, selectedTeam]);

  const handleSelectTeam = (team: StudioTeamRecord, scrollToDetail = true) => {
    setSelectedTeamId(team.id);
    if (scrollToDetail) {
      window.setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleCopyTeamSummary = async () => {
    if (!selectedTeam) return;
    const text = [
      `⚽ ${selectedTeam.name} (${selectedTeam.nicknameTh})`,
      `อันดับ #${selectedTeam.position} | ${selectedTeam.points} คะแนน | แข่ง ${selectedTeam.played} (ชนะ ${selectedTeam.won} เสมอ ${selectedTeam.drawn} แพ้ ${selectedTeam.lost})`,
      `ประตูได้/เสีย: ${selectedTeam.goalsFor}/${selectedTeam.goalsAgainst} (GD ${selectedTeam.goalDifference > 0 ? `+${selectedTeam.goalDifference}` : selectedTeam.goalDifference})`,
      `สนามเหย้า: ${selectedTeam.stadiumName}`,
      `แผนการเล่น: ${formation}`,
      'LOFT BAR RAMA 5 · AI Football Tactical Studio',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuick(true);
      window.setTimeout(() => setCopiedQuick(false), 2200);
    } catch {
      setCopiedQuick(false);
    }
  };

  const openProfileShare = () => {
    if (!selectedTeam) return;
    setSharePayload({
      kind: 'profile',
      title: 'Team Profile Snapshot',
      headline: `${selectedTeam.nicknameTh} · ${selectedTeam.points} คะแนน (${selectedTeam.won}-${selectedTeam.drawn}-${selectedTeam.lost})`,
      summaryText: `${selectedTeam.playingStyleTh} — ยิง ${selectedTeam.goalsFor} เสีย ${selectedTeam.goalsAgainst} (GD ${selectedTeam.goalDifference > 0 ? `+${selectedTeam.goalDifference}` : selectedTeam.goalDifference})`,
      formation,
    });
  };

  const openFormationShare = (formCode: FormationCode, mode: TacticalMode) => {
    if (!selectedTeam) return;
    setSharePayload({
      kind: 'formation',
      title: `Tactical Formation ${formCode}`,
      headline: `แผนการเล่น ${formCode} · โหมด ${mode.toUpperCase()}`,
      summaryText: `กระดานวางแผนแท็กติก ${selectedTeam.name} ระบบ ${formCode} ที่สนาม ${selectedTeam.stadiumName}`,
      formation: formCode,
    });
  };

  const openAnalysisShare = (analysis: AiTeamAnalysisResult) => {
    if (!selectedTeam) return;
    setSharePayload({
      kind: 'analysis',
      title: 'Google Gemini AI Tactical Analysis',
      headline: `บทวิเคราะห์แท็กติก ${selectedTeam.name} โดย Google Gemini AI`,
      summaryText: analysis.sections.teamOverview.summary,
      formation,
    });
  };

  const seasonLabel = overview?.seasonLabel || '2026/2027';

  return (
    <section
      aria-labelledby="loft-ai-studio-heading"
      className="loft-ai-studio rounded-3xl p-5 sm:p-8 lg:p-10 space-y-8"
      style={
        selectedTeam
          ? ({
              '--club-primary': selectedTeam.primaryColor,
              '--club-secondary': selectedTeam.secondaryColor,
            } as React.CSSProperties)
          : undefined
      }
    >
      {/* ====================================================================
          DASHBOARD HEADER — AI FOOTBALL TACTICAL STUDIO
         ==================================================================== */}
      <div className="flex flex-col gap-5 border-b border-white/[0.1] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold tracking-wider text-[#00E5FF]">
            <span>PREMIER LEAGUE {seasonLabel}</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span className="text-[#F5B942]">POWERED BY GOOGLE GEMINI AI</span>
          </div>

          <h2
            id="loft-ai-studio-heading"
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white"
          >
            AI FOOTBALL TACTICAL STUDIO
          </h2>

          <p className="text-sm sm:text-base text-[#CBD5E1]">
            {language === 'th'
              ? 'INTELLIGENT FOOTBALL ANALYSIS EXPERIENCE — เลือกวิเคราะห์ครบ 20 สโมสรพรีเมียร์ลีก วางแผนแท็กติกบนสนามจริง ดูชุดแข่ง สนามเหย้า รายชื่อนักเตะ และวิเคราะห์เชิงลึกด้วย Google Gemini'
              : 'INTELLIGENT FOOTBALL ANALYSIS EXPERIENCE — Explore all 20 Premier League clubs, interactive tactical board, kits, stadium showcase, verified squads, and Google Gemini AI insights.'}
          </p>

          {/* Clean Unboxed Status Metadata Strip */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-[#94A3B8]">
            <span className="font-mono-tabular font-semibold text-white">
              {overview ? `${overview.teams.length} ${language === 'th' ? 'สโมสร' : 'Clubs'}` : '20 Clubs'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {overview
                ? `${language === 'th' ? 'ข้อมูลสด:' : 'Data:'} ${overview.standingsSourceLabel}`
                : language === 'th'
                  ? 'กำลังเชื่อมต่อข้อมูลสด...'
                  : 'Connecting live feed...'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={overview?.geminiConfigured ? 'text-[#4ADE80]' : 'text-[#F5B942]'}>
              {overview?.geminiConfigured
                ? language === 'th'
                  ? 'Google Gemini AI พร้อมวิเคราะห์'
                  : 'Google Gemini AI Ready'
                : language === 'th'
                  ? 'กำลังเชื่อมต่อ Google Gemini AI'
                  : 'Connecting Google Gemini AI'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {selectedTeam && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('ai');
                detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="loft-ai-studio-sweep inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00BFFF] px-4 py-2.5 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{language === 'th' ? 'เปิดข้อมูลเชิงลึก AI' : 'Open AI Insights'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadOverview(true)}
            disabled={loading || refreshing}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#081024] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#00E5FF] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 text-[#00E5FF] ${loading || refreshing ? 'animate-spin' : ''}`} />
            <span>{language === 'th' ? 'อัปเดตข้อมูล' : 'Sync Data'}</span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          CLUB SEARCH, POPULAR CLUBS SHORTCUTS & 20-CLUB SELECTOR GRID
         ==================================================================== */}
      {loading && !overview ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-12 rounded-xl bg-[#0B152E] animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-[#0B152E] animate-pulse" />
            ))}
          </div>
        </div>
      ) : error && !overview ? (
        <div className="rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-6 text-center space-y-3">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#F87171]" />
          <p className="font-semibold text-white">{error}</p>
          <button
            type="button"
            onClick={() => void loadOverview(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#00BFFF] px-5 py-2 text-sm font-bold text-[#050914] hover:bg-[#00E5FF] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{language === 'th' ? 'ลองโหลดใหม่' : 'Retry'}</span>
          </button>
        </div>
      ) : overview && overview.teams.length > 0 ? (
        <>
          {/* Search + Popular Clubs Bar */}
          <div className="space-y-3.5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={
                    language === 'th'
                      ? 'ค้นหาสโมสร ฉายา หรือสนามเหย้า (20 ทีม)...'
                      : 'Search club, nickname, or stadium (20 teams)...'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050914]/90 pl-10 pr-4 text-sm text-white placeholder:text-[#64748B] focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPopularOnly(false)}
                  className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    !showPopularOnly
                      ? 'bg-[#00BFFF] text-[#050914]'
                      : 'border border-white/12 bg-[#081024] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {language === 'th' ? `ทั้งหมด (${overview.teams.length})` : `All (${overview.teams.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPopularOnly(true)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    showPopularOnly
                      ? 'bg-[#F5B942] text-[#050914]'
                      : 'border border-white/12 bg-[#081024] text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>{language === 'th' ? 'สโมสรยอดนิยม' : 'Popular Clubs'}</span>
                </button>
              </div>
            </div>

            {/* Quick Popular Club Selector Bar */}
            {popularTeams.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-xs font-semibold text-[#F5B942] whitespace-nowrap shrink-0">
                  {language === 'th' ? 'ทีมยอดนิยม:' : 'Quick Pick:'}
                </span>
                {popularTeams.map((t) => {
                  const isSel = selectedTeam?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTeam(t, true)}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-xl border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSel
                          ? 'border-[#00E5FF] bg-[#00BFFF]/20 text-white'
                          : 'border-white/10 bg-[#070E22] text-[#CBD5E1] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      <img src={t.logo} alt={t.name} referrerPolicy="no-referrer" className="h-4 w-4 object-contain" />
                      <span>{t.shortName}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 20-Club Responsive Selector Grid */}
          {filteredTeams.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#060C1D] p-8 text-center text-sm text-[#94A3B8]">
              {language === 'th' ? 'ไม่พบสโมสรที่ตรงกับคำค้นหา' : 'No clubs match your search.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredTeams.map((team) => {
                const isSelected = selectedTeam?.id === team.id;
                const gdSign = team.goalDifference > 0 ? `+${team.goalDifference}` : String(team.goalDifference);
                return (
                  <button
                    key={team.id}
                    type="button"
                    data-selected={isSelected ? 'true' : 'false'}
                    onClick={() => handleSelectTeam(team, true)}
                    className="loft-ai-studio-club-card rounded-2xl p-3.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <ClubMiniLogo src={team.logo} name={team.name} abbr={team.abbreviation} />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-white truncate">
                            {team.shortName}
                          </p>
                          <p className="text-[11px] text-[#94A3B8] truncate">
                            {language === 'th' ? team.nicknameTh : team.nicknameEn}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-extrabold text-[#00E5FF] shrink-0">
                        #{team.position}
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex items-center justify-between font-mono-tabular text-[11px] text-[#CBD5E1]">
                      <span>
                        P{team.played} · {team.won}-{team.drawn}-{team.lost}
                      </span>
                      <span className="text-[#94A3B8]">
                        {team.goalsFor}:{team.goalsAgainst} ({gdSign})
                      </span>
                      <span className="font-extrabold text-[#F5B942]">{team.points} PTS</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ====================================================================
              SELECTED CLUB COMMAND CENTER PANEL (INLINE — NO PAGE NAVIGATION)
             ==================================================================== */}
          {selectedTeam && (
            <div ref={detailPanelRef} className="pt-4 border-t border-white/[0.1] space-y-5 scroll-mt-24">
              {/* Active Club Context Bar + Share / Copy Actions */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubMiniLogo
                    src={selectedTeam.logo}
                    name={selectedTeam.name}
                    abbr={selectedTeam.abbreviation}
                  />
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-xs font-semibold text-[#00E5FF]">
                      {language === 'th'
                        ? `สโมสรที่กำลังวิเคราะห์ · อันดับ #${selectedTeam.position} (${selectedTeam.points} คะแนน)`
                        : `Active Club Command Center · Rank #${selectedTeam.position} (${selectedTeam.points} PTS)`}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                      {selectedTeam.name}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={openProfileShare}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#00E5FF]/40 bg-[#00BFFF]/15 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#E0F7FF] hover:bg-[#00BFFF]/25 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="h-4 w-4 text-[#00E5FF]" />
                    <span>{language === 'th' ? 'แชร์ข้อมูลทีม' : 'Share Team Profile'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyTeamSummary()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#081024] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Copy className="h-4 w-4 text-[#F5B942]" />
                    <span>
                      {copiedQuick
                        ? language === 'th'
                          ? 'คัดลอกแล้ว!'
                          : 'Copied!'
                        : language === 'th'
                          ? 'คัดลอกข้อมูล'
                          : 'Copy Info'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Modular Workspace Navigation Tabs */}
              <div
                role="tablist"
                aria-label={language === 'th' ? 'แท็บระบบ AI Football Tactical Studio' : 'Tactical Studio Tabs'}
                className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/12 bg-[#050914]/92 p-1.5"
              >
                {(
                  [
                    { id: 'tactical', icon: Target, th: 'กระดานแท็กติก', en: 'Tactical Board' },
                    { id: 'ai', icon: Brain, th: 'วิเคราะห์ Gemini AI', en: 'AI Analysis' },
                    { id: 'profile', icon: Shield, th: 'ข้อมูลสโมสร', en: 'Team Profile' },
                    { id: 'players', icon: Users, th: `นักเตะ (${roster?.players.length ?? 0})`, en: `Players (${roster?.players.length ?? 0})` },
                    { id: 'kits', icon: Shirt, th: 'ชุดแข่งขัน', en: 'Team Kits' },
                    { id: 'stadium', icon: Building2, th: 'สนามเหย้า', en: 'Stadium' },
                    { id: 'compare', icon: Scale, th: 'เปรียบเทียบทีม', en: 'Compare' },
                    { id: 'preview', icon: Calendar, th: 'วิเคราะห์ก่อนเกม', en: 'Match Preview' },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#00BFFF] text-[#050914] shadow-sm'
                          : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{language === 'th' ? tab.th : tab.en}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Panel Content */}
              <div>
                {activeTab === 'profile' && (
                  <TeamProfilePanel
                    team={selectedTeam}
                    managerName={roster?.managerName ?? null}
                    players={roster?.players ?? []}
                    fetchedAt={overview.fetchedAt}
                    language={language}
                    onJumpToPlayers={() => setActiveTab('players')}
                  />
                )}

                {activeTab === 'tactical' && (
                  <TacticalBoard
                    team={selectedTeam}
                    players={roster?.players ?? []}
                    formation={formation}
                    onFormationChange={setFormation}
                    language={language}
                    onShareFormation={openFormationShare}
                  />
                )}

                {activeTab === 'ai' && (
                  <AiAnalysisPanel
                    team={selectedTeam}
                    players={roster?.players ?? []}
                    formation={formation}
                    nextFixture={selectedTeamNextFixture}
                    geminiConfigured={overview.geminiConfigured}
                    language={language}
                    onShareAnalysis={openAnalysisShare}
                  />
                )}

                {activeTab === 'players' && (
                  <PlayerDatabasePanel
                    team={selectedTeam}
                    players={roster?.players ?? []}
                    loading={rosterLoading}
                    error={rosterError}
                    sourceLabel={roster?.source || 'ESPN Premier League Roster API'}
                    language={language}
                    onRetry={() => void loadSelectedRoster(selectedTeam)}
                  />
                )}

                {activeTab === 'kits' && (
                  <TeamKitShowcase
                    team={selectedTeam}
                    seasonLabel={seasonLabel}
                    language={language}
                  />
                )}

                {activeTab === 'stadium' && (
                  <StadiumExperience team={selectedTeam} language={language} />
                )}

                {activeTab === 'compare' && (
                  <TeamComparisonPanel
                    teams={overview.teams}
                    initialTeamAId={selectedTeam.id}
                    language={language}
                  />
                )}

                {activeTab === 'preview' && (
                  <MatchPreviewPanel
                    fixtures={overview.fixtures}
                    teams={overview.teams}
                    language={language}
                  />
                )}
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* Social Presentation Share Modal */}
      {selectedTeam && (
        <FanShareCardModal
          team={selectedTeam}
          payload={sharePayload}
          seasonLabel={seasonLabel}
          language={language}
          onClose={() => setSharePayload(null)}
        />
      )}
    </section>
  );
}

export default AiFootballTacticalStudio;
