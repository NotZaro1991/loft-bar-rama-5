import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  RefreshCw,
  Shield,
  Trophy,
  UserCheck,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useLanguage } from '../../context/LanguageContext';
import { ImageZoomModal } from '../ui/ImageZoomModal';
import {
  fetchPremierLeagueStandings,
  fetchPremierLeagueTeamDetail,
  FootballStandingsApiError,
  type PremierLeagueStandingRow,
  type PremierLeagueStandingsPayload,
  type PremierLeagueTeamDetailPayload,
} from '../../services/footballStandingsApi';

const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // Auto-check every 5 minutes

interface SeasonOption {
  value: string;
  labelTh: string;
  labelEn: string;
}

const SEASON_OPTIONS: SeasonOption[] = [
  { value: 'current', labelTh: 'ฤดูกาลปัจจุบัน', labelEn: 'Current Season' },
  { value: '2025', labelTh: 'ฤดูกาล 2025/26', labelEn: '2025/26 Season' },
  { value: '2024', labelTh: 'ฤดูกาล 2024/25', labelEn: '2024/25 Season' },
  { value: '2023', labelTh: 'ฤดูกาล 2023/24', labelEn: '2023/24 Season' },
];

type StandingZone = 'ucl' | 'uel' | 'relegation' | 'mid';

function getZoneForPosition(position: number): StandingZone {
  if (position >= 1 && position <= 4) return 'ucl';
  if (position === 5) return 'uel';
  if (position >= 18) return 'relegation';
  return 'mid';
}

function parseFormTokens(form: string | null): Array<'W' | 'D' | 'L'> {
  if (!form) return [];
  const tokens = form
    .toUpperCase()
    .split(/[^WDL]+/)
    .join('')
    .split('')
    .filter((ch): ch is 'W' | 'D' | 'L' => ch === 'W' || ch === 'D' || ch === 'L');
  return tokens.slice(-5);
}

function formatUpdatedTime(isoString: string, language: 'th' | 'en'): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(language === 'th' ? 'th-TH' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ClubCrest({
  src,
  name,
  tla,
  size = 'sm',
}: {
  src: string;
  name: string;
  tla: string;
  size?: 'sm' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-14 w-14' : 'h-7 w-7';

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className={`${dim} inline-flex shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#121D36] font-mono-tabular text-xs font-bold text-[#93C5FD]`}
        aria-hidden="true"
      >
        {(tla || name.slice(0, 3)).toUpperCase()}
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
      className={`${dim} shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
    />
  );
}

function FormBadges({ form, language }: { form: string | null; language: 'th' | 'en' }) {
  const tokens = parseFormTokens(form);
  if (tokens.length === 0) {
    return <span className="font-mono-tabular text-xs text-[#64748B]">—</span>;
  }

  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={language === 'th' ? `ผลงาน 5 นัดล่าสุด: ${tokens.join(' ')}` : `Last 5 form: ${tokens.join(' ')}`}
    >
      {tokens.map((result, idx) => {
        const cls =
          result === 'W'
            ? 'bg-[#16A34A]/25 text-[#4ADE80] border-[#22C55E]/40'
            : result === 'D'
              ? 'bg-[#64748B]/25 text-[#CBD5E1] border-[#94A3B8]/35'
              : 'bg-[#DC2626]/25 text-[#F87171] border-[#EF4444]/40';
        return (
          <span
            key={`${result}-${idx}`}
            className={`inline-flex h-6 w-6 items-center justify-center rounded-md border font-mono-tabular text-xs font-bold ${cls}`}
          >
            {result}
          </span>
        );
      })}
    </div>
  );
}

export function PremierLeagueStandings() {
  const { language } = useLanguage();

  const [season, setSeason] = useState<string>('current');
  const [data, setData] = useState<PremierLeagueStandingsPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<{
    message: string;
    code?: string;
  } | null>(null);
  const [refreshWarning, setRefreshWarning] = useState<string | null>(null);

  // Team detail modal state
  const [selectedRow, setSelectedRow] = useState<PremierLeagueStandingRow | null>(null);
  const [teamDetail, setTeamDetail] = useState<PremierLeagueTeamDetailPayload | null>(null);
  const [teamLoading, setTeamLoading] = useState<boolean>(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [stadiumZoomOpen, setStadiumZoomOpen] = useState<boolean>(false);

  const activeRequestIdRef = useRef(0);
  const teamRequestIdRef = useRef(0);
  const isBusyRef = useRef(false);
  const dataRef = useRef<PremierLeagueStandingsPayload | null>(null);
  const languageRef = useRef(language);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const loadStandings = useCallback(
    async (targetSeason: string, opts?: { forceRefresh?: boolean; silent?: boolean }) => {
      if (isBusyRef.current && opts?.silent) {
        return;
      }

      const requestId = ++activeRequestIdRef.current;
      isBusyRef.current = true;
      const lang = languageRef.current;

      const hasExistingData = dataRef.current !== null;
      if (opts?.forceRefresh || opts?.silent || hasExistingData) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      if (!hasExistingData) {
        setError(null);
      }
      setRefreshWarning(null);

      try {
        const result = await fetchPremierLeagueStandings({
          season: targetSeason,
          forceRefresh: opts?.forceRefresh,
        });

        if (requestId !== activeRequestIdRef.current) return;

        setData(result);
        setError(null);
        setRefreshWarning(
          result.stale
            ? lang === 'th'
              ? 'ไม่สามารถติดต่อ API ต้นทางได้ชั่วคราว กำลังแสดงข้อมูลล่าสุดที่แคชไว้'
              : 'Upstream API temporarily unavailable. Showing last cached live standings.'
            : null
        );
      } catch (err) {
        if (requestId !== activeRequestIdRef.current) return;

        const apiError = err instanceof FootballStandingsApiError ? err : null;
        const message =
          apiError?.message ||
          (lang === 'th'
            ? 'ไม่สามารถโหลดตารางคะแนนพรีเมียร์ลีกได้ในขณะนี้'
            : 'Unable to load Premier League standings right now.');

        // Never replace real previously loaded data with empty or mock data on refresh failure
        if (dataRef.current && (opts?.forceRefresh || opts?.silent)) {
          setRefreshWarning(
            lang === 'th'
              ? `อัปเดตข้อมูลล่าสุดไม่สำเร็จ (${message}) — กำลังแสดงข้อมูลเดิมล่าสุด`
              : `Refresh failed (${message}) — displaying previous live data.`
          );
        } else {
          setData(null);
          setError({ message, code: apiError?.code });
        }
      } finally {
        if (requestId === activeRequestIdRef.current) {
          isBusyRef.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Load immediately on mount or season switch
  useEffect(() => {
    setData(null);
    dataRef.current = null;
    setError(null);
    setRefreshWarning(null);
    void loadStandings(season, { forceRefresh: false });
  }, [season, loadStandings]);

  // Automatic 5-minute refresh while tab is visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadStandings(season, { forceRefresh: false, silent: true });
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [season, loadStandings]);

  // Close team modal on Escape
  useEffect(() => {
    if (!selectedRow) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedRow(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRow]);

  const handleOpenClubModal = async (row: PremierLeagueStandingRow) => {
    const reqId = ++teamRequestIdRef.current;
    setSelectedRow(row);
    setTeamDetail(null);
    setTeamError(null);
    setTeamLoading(true);

    try {
      const detail = await fetchPremierLeagueTeamDetail(row.team.id);
      if (reqId !== teamRequestIdRef.current) return;
      setTeamDetail(detail);
    } catch (err) {
      if (reqId !== teamRequestIdRef.current) return;
      const msg =
        err instanceof Error
          ? err.message
          : languageRef.current === 'th'
            ? 'ไม่สามารถโหลดรายละเอียดสโมสรเพิ่มเติมได้'
            : 'Unable to load extended club details.';
      setTeamError(msg);
    } finally {
      if (reqId === teamRequestIdRef.current) {
        setTeamLoading(false);
      }
    }
  };

  const seasonLabelText = data
    ? `${data.season.year}/${String(data.season.year + 1).slice(-2)}`
    : season === 'current'
      ? language === 'th'
        ? 'ฤดูกาลปัจจุบัน'
        : 'Current Season'
      : `${season}/${String(Number(season) + 1).slice(-2)}`;

  const hasFormData = Boolean(data?.table.some((row) => parseFormTokens(row.form).length > 0));

  return (
    <section
      aria-labelledby="pl-standings-heading"
      className="rounded-2xl border border-[#1E3A8A]/45 bg-[#060B18]/95 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.96)] overflow-hidden"
    >
      {/* Stadium Visual Header Banner */}
      <div className="relative overflow-hidden border-b border-white/[0.1]">
        <img
          src={LOFT_BRAND_IMAGES.footballStadium}
          alt={
            language === 'th'
              ? 'บรรยากาศสนามฟุตบอลพรีเมียร์ลีก อังกฤษ ยามค่ำคืน'
              : 'English Premier League football stadium at night under floodlights'
          }
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060B18] via-[#060B18]/72 to-[#060B18]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060B18]/92 via-[#060B18]/50 to-[#9F1239]/25"
        />

        <button
          type="button"
          onClick={() => setStadiumZoomOpen(true)}
          aria-label={language === 'th' ? 'ซูมดูภาพสนามฟุตบอล' : 'Zoom stadium photo'}
          className="absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#060B18]/80 px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] backdrop-blur-md hover:border-[#60A5FA] hover:text-[#60A5FA] transition-colors cursor-zoom-in"
        >
          <ZoomIn className="h-3.5 w-3.5" />
          <span>{language === 'th' ? 'ซูมภาพสนาม' : 'Zoom Stadium'}</span>
        </button>

        <div className="relative z-10 flex min-h-[250px] sm:min-h-[270px] lg:min-h-[290px] flex-col justify-end p-5 pt-14 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 text-sm font-semibold tracking-wider uppercase text-[#60A5FA]">
                <span>
                  {language === 'th'
                    ? 'ตารางคะแนนสด · football-data.org V4'
                    : 'Live Official Standings · football-data.org V4'}
                </span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="text-[#FB7185]">PL</span>
              </div>

              <div className="mt-2.5 flex items-center gap-3.5">
                {data?.competition.emblem && (
                  <img
                    src={data.competition.emblem}
                    alt={data.competition.name}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-white/95 p-1.5 object-contain shrink-0"
                  />
                )}
                <h2
                  id="pl-standings-heading"
                  className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F8FAFC]"
                >
                  {language === 'th'
                    ? 'ตารางคะแนนพรีเมียร์ลีก อังกฤษ'
                    : 'English Premier League Standings'}
                </h2>
              </div>

              {/* Clean Unboxed Metadata Strip */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#CBD5E1]">
                <span className="font-semibold text-[#F8FAFC]">{seasonLabelText}</span>
                {data?.season.currentMatchday !== null && data?.season.currentMatchday !== undefined && (
                  <>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono-tabular text-[#60A5FA] font-semibold">
                      {language === 'th'
                        ? `Matchweek ${data.season.currentMatchday}`
                        : `Matchweek ${data.season.currentMatchday}`}
                    </span>
                  </>
                )}
                {data && (
                  <>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono-tabular">
                      {language === 'th'
                        ? `แข่งแล้ว ${data.totalMatchesPlayed.toLocaleString('th-TH')} นัด`
                        : `${data.totalMatchesPlayed} Matches Played`}
                    </span>
                  </>
                )}
                {data?.fetchedAt && (
                  <>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono-tabular text-[#94A3B8]">
                      {language === 'th' ? 'อัปเดตล่าสุด ' : 'Updated '}
                      {formatUpdatedTime(data.fetchedAt, language)}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Season Selector + Refresh Now Controls */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <label className="sr-only" htmlFor="pl-season-select">
                {language === 'th' ? 'เลือกฤดูกาลแข่งขัน' : 'Select Season'}
              </label>
              <div className="relative">
                <Calendar
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#60A5FA]"
                />
                <select
                  id="pl-season-select"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  disabled={loading}
                  className="min-h-[44px] rounded-xl border border-[#3B82F6]/40 bg-[#0B142B]/90 pl-9 pr-9 text-sm font-semibold text-[#F8FAFC] focus:border-[#60A5FA] focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  {SEASON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0B142B] text-[#F8FAFC]">
                      {language === 'th' ? opt.labelTh : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => void loadStandings(season, { forceRefresh: true })}
                disabled={loading || refreshing}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E11D48]/55 bg-[#E11D48] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(225,29,72,0.75)] hover:bg-[#BE123C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
                <span>{language === 'th' ? 'รีเฟรชตอนนี้' : 'Refresh Now'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Defending Champion / Season Winner Banner (when provided by API) */}
      {data?.season.winner && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B142B]/90 px-5 sm:px-8 py-4">
          <div className="flex items-center gap-3.5">
            <Trophy className="h-5 w-5 text-[#FBBF24] shrink-0" />
            <ClubCrest
              src={data.season.winner.crest}
              name={data.season.winner.name}
              tla={data.season.winner.tla}
              size="sm"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
                {language === 'th' ? 'แชมป์ฤดูกาลนี้' : 'Season Champion'}
              </p>
              <p className="font-display text-base font-bold text-[#F8FAFC]">
                {data.season.winner.name}
                {data.season.winner.venue ? (
                  <span className="ml-2 text-sm font-normal text-[#94A3B8]">
                    · {data.season.winner.venue}
                  </span>
                ) : null}
              </p>
            </div>
          </div>
          <span className="font-mono-tabular text-xs text-[#94A3B8]">
            {language === 'th' ? 'อัปเดตอัตโนมัติทุก 5 นาที' : 'Auto-checks every 5 min'}
          </span>
        </div>
      )}

      {/* Non-destructive Warning Banner when refresh fails while previous real data is shown */}
      {refreshWarning && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F59E0B]/30 bg-[#F59E0B]/12 px-5 sm:px-8 py-3 text-sm text-[#FDE68A]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FBBF24] shrink-0" />
            <span>{refreshWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadStandings(season, { forceRefresh: true })}
            className="text-xs font-semibold text-[#FBBF24] underline hover:text-white cursor-pointer"
          >
            {language === 'th' ? 'ลองโหลดใหม่' : 'Retry'}
          </button>
        </div>
      )}

      {/* Main Content Area: Loading / Error / Empty / Live Standings Table */}
      <div className="p-0 sm:p-2">
        {loading && !data ? (
          <div className="p-5 sm:p-8 space-y-3" aria-busy="true" aria-live="polite">
            <p className="text-sm font-medium text-[#93C5FD]">
              {language === 'th'
                ? 'กำลังดึงข้อมูลตารางคะแนนพรีเมียร์ลีกจาก football-data.org...'
                : 'Loading live Premier League standings from football-data.org...'}
            </p>
            <div className="space-y-2">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 w-full rounded-lg bg-[#0F1B35]/80 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : error && !data ? (
          <div className="p-6 sm:p-10 text-center max-w-2xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
              {error.code === 'API_KEY_NOT_CONFIGURED'
                ? language === 'th'
                  ? 'รอตั้งค่า API Key ของ football-data.org บนเซิร์ฟเวอร์'
                  : 'Server API Key Required (football-data.org)'
                : language === 'th'
                  ? 'ไม่สามารถโหลดตารางคะแนนได้ในขณะนี้'
                  : 'Unable to Load Standings'}
            </h3>
            <p className="mt-2.5 text-base leading-relaxed text-[#CBD5E1]">{error.message}</p>

            {error.code === 'API_KEY_NOT_CONFIGURED' && (
              <div className="mt-5 rounded-xl border border-[#3B82F6]/30 bg-[#0B142B] p-4 text-left text-sm text-[#CBD5E1] space-y-1.5">
                <p className="font-semibold text-[#60A5FA]">
                  {language === 'th'
                    ? 'ขั้นตอนการเปิดใช้งานข้อมูลจริง (ปลอดภัย ไม่เก็บคีย์ฝั่งหน้าเว็บ):'
                    : 'How to enable live data (secure server-side secret only):'}
                </p>
                <p>
                  {language === 'th'
                    ? '1. สมัครรับ API Key ฟรีได้ที่ football-data.org'
                    : '1. Register for a free API token at football-data.org'}
                </p>
                <p>
                  {language === 'th'
                    ? '2. ตั้งค่าตัวแปรลับ FOOTBALL_DATA_API_KEY ใน AI Studio Secrets หรือ Cloudflare Worker Secrets แล้วกด "รีเฟรชตอนนี้"'
                    : '2. Add FOOTBALL_DATA_API_KEY in your server environment or Cloudflare Worker secrets, then click Refresh Now.'}
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => void loadStandings(season, { forceRefresh: true })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{language === 'th' ? 'ลองเชื่อมต่ออีกครั้ง' : 'Try Again'}</span>
              </button>
            </div>
          </div>
        ) : !data || data.table.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <Shield className="mx-auto h-10 w-10 text-[#64748B]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#F8FAFC]">
              {language === 'th'
                ? 'ยังไม่มีข้อมูลตารางคะแนนสำหรับฤดูกาลนี้'
                : 'No Standings Available for This Season'}
            </h3>
            <p className="mt-1.5 text-sm text-[#94A3B8]">
              {language === 'th'
                ? 'ลองเลือกฤดูกาลอื่นจากเมนูด้านบนหรือกดรีเฟรชเพื่อตรวจสอบอีกครั้ง'
                : 'Try selecting another season above or click Refresh Now to check again.'}
            </p>
          </div>
        ) : (
          <>
            {/* Responsive Horizontal Scroll Table with Sticky Rank + Club Column */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.12] bg-[#0B142B] text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <th scope="col" className="sticky left-0 z-10 bg-[#0B142B] py-3.5 pl-4 pr-2 w-12 text-center">
                      #
                    </th>
                    <th scope="col" className="sticky left-12 z-10 bg-[#0B142B] py-3.5 px-3 min-w-[210px]">
                      {language === 'th' ? 'สโมสร' : 'Club'}
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'แข่ง' : 'Played'}>
                      P
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'ชนะ' : 'Won'}>
                      W
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'เสมอ' : 'Drawn'}>
                      D
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'แพ้' : 'Lost'}>
                      L
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'ได้' : 'Goals For'}>
                      GF
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'เสีย' : 'Goals Against'}>
                      GA
                    </th>
                    <th scope="col" className="py-3.5 px-2.5 text-center" title={language === 'th' ? 'ผลต่างประตู' : 'Goal Difference'}>
                      GD
                    </th>
                    <th scope="col" className="py-3.5 px-3 text-center text-[#F8FAFC]" title={language === 'th' ? 'คะแนน' : 'Points'}>
                      PTS
                    </th>
                    {hasFormData && (
                      <th scope="col" className="py-3.5 pl-3 pr-5 text-right">
                        {language === 'th' ? 'ฟอร์ม 5 นัด' : 'Form'}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm sm:text-[15px]">
                  {data.table.map((row) => {
                    const zone = getZoneForPosition(row.position);

                    const rowTint =
                      zone === 'ucl'
                        ? 'bg-[#1D4ED8]/[0.10] hover:bg-[#1D4ED8]/[0.20]'
                        : zone === 'uel'
                          ? 'bg-[#D97706]/[0.10] hover:bg-[#D97706]/[0.20]'
                          : zone === 'relegation'
                            ? 'bg-[#DC2626]/[0.11] hover:bg-[#DC2626]/[0.22]'
                            : 'bg-[#060B18] hover:bg-[#0F1B35]';

                    const stickyBg =
                      zone === 'ucl'
                        ? 'bg-[#091532] group-hover:bg-[#0D1E47]'
                        : zone === 'uel'
                          ? 'bg-[#1A1510] group-hover:bg-[#261D12]'
                          : zone === 'relegation'
                            ? 'bg-[#1C0D16] group-hover:bg-[#2B111E]'
                            : 'bg-[#060B18] group-hover:bg-[#0F1B35]';

                    const posBadgeClass =
                      zone === 'ucl'
                        ? 'bg-[#2563EB] text-white'
                        : zone === 'uel'
                          ? 'bg-[#D97706] text-[#07070B]'
                          : zone === 'relegation'
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-white/[0.07] text-[#CBD5E1]';

                    // Explicit zone separator lines (after 4th UCL, after 5th UEL, before 18th Relegation)
                    const zoneDividerClass =
                      row.position === 4
                        ? 'border-b-2 border-b-[#3B82F6]/70'
                        : row.position === 5
                          ? 'border-b-2 border-b-[#F59E0B]/65'
                          : row.position === 18
                            ? 'border-t-2 border-t-[#EF4444]/75'
                            : '';

                    const gdColor =
                      row.goalDifference > 0
                        ? 'text-[#4ADE80]'
                        : row.goalDifference < 0
                          ? 'text-[#F87171]'
                          : 'text-[#94A3B8]';

                    return (
                      <tr
                        key={row.team.id}
                        onClick={() => void handleOpenClubModal(row)}
                        tabIndex={0}
                        role="button"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            void handleOpenClubModal(row);
                          }
                        }}
                        aria-label={`${row.position}. ${row.team.name} — ${row.points} PTS`}
                        className={`group cursor-pointer transition-colors ${rowTint} ${zoneDividerClass}`}
                      >
                        <td className={`sticky left-0 z-10 py-3 pl-4 pr-2 text-center transition-colors ${stickyBg}`}>
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono-tabular text-xs font-bold ${posBadgeClass}`}
                          >
                            {row.position}
                          </span>
                        </td>

                        <td className={`sticky left-12 z-10 py-3 px-3 transition-colors ${stickyBg}`}>
                          <div className="flex items-center gap-3 min-w-0">
                            <ClubCrest
                              src={row.team.crest}
                              name={row.team.name}
                              tla={row.team.tla}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors truncate">
                                {row.team.shortName || row.team.name}
                              </p>
                              {row.team.tla && (
                                <p className="font-mono-tabular text-[11px] text-[#64748B] sm:hidden">
                                  {row.team.tla}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#CBD5E1]">
                          {row.playedGames}
                        </td>
                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#CBD5E1]">
                          {row.won}
                        </td>
                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#94A3B8]">
                          {row.draw}
                        </td>
                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#94A3B8]">
                          {row.lost}
                        </td>
                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#CBD5E1]">
                          {row.goalsFor}
                        </td>
                        <td className="py-3 px-2.5 text-center font-mono-tabular text-[#CBD5E1]">
                          {row.goalsAgainst}
                        </td>
                        <td className={`py-3 px-2.5 text-center font-mono-tabular font-semibold ${gdColor}`}>
                          {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-tabular text-base font-extrabold text-[#F8FAFC]">
                          {row.points}
                        </td>
                        {hasFormData && (
                          <td className="py-3 pl-3 pr-5 text-right">
                            <FormBadges form={row.form} language={language} />
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Qualification Zone Legend & Guidance Footer */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-white/[0.1] bg-[#0B142B]/80 px-5 sm:px-8 py-4 text-xs sm:text-sm text-[#CBD5E1]">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#2563EB]" aria-hidden="true" />
                  <span>
                    {language === 'th'
                      ? 'อันดับ 1–4: ยูฟ่า แชมเปียนส์ลีก'
                      : 'Pos 1–4: UEFA Champions League'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#D97706]" aria-hidden="true" />
                  <span>
                    {language === 'th' ? 'อันดับ 5: ยูฟ่า ยูโรปาลีก' : 'Pos 5: UEFA Europa League'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-[#DC2626]" aria-hidden="true" />
                  <span>
                    {language === 'th' ? 'อันดับ 18–20: โซนตกชั้น' : 'Pos 18–20: Relegation Zone'}
                  </span>
                </span>
              </div>

              <span className="text-[#94A3B8]">
                {language === 'th'
                  ? 'คลิกชื่อสโมสรเพื่อดูรายละเอียดทีม · อัปเดตทุก 5 นาที'
                  : 'Click any club for team profile · Auto-updates every 5 min'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Club Detail Modal */}
      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedRow.team.name}
          onClick={() => setSelectedRow(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/90 p-4 sm:p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#3B82F6]/35 bg-[#081022] shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/[0.1] bg-[#0B142B]/95 px-6 py-5 backdrop-blur-md">
              <div className="flex items-center gap-4 min-w-0">
                <ClubCrest
                  src={selectedRow.team.crest}
                  name={selectedRow.team.name}
                  tla={selectedRow.team.tla}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                    {language === 'th'
                      ? `อันดับ ${selectedRow.position} · พรีเมียร์ลีก ${seasonLabelText}`
                      : `Rank #${selectedRow.position} · Premier League ${seasonLabelText}`}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] truncate">
                    {selectedRow.team.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                aria-label={language === 'th' ? 'ปิดหน้าต่างรายละเอียดทีม' : 'Close team details'}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-[#F8FAFC] hover:border-[#60A5FA] hover:text-[#60A5FA] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Season Stat Summary from Standings */}
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1730] p-4">
                  <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'คะแนนรวม' : 'Points'}</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-extrabold text-[#F8FAFC]">
                    {selectedRow.points}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1730] p-4">
                  <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'แข่ง / ชนะ-เสมอ-แพ้' : 'P / W-D-L'}</p>
                  <p className="mt-1 font-mono-tabular text-lg font-bold text-[#60A5FA]">
                    {selectedRow.playedGames}{' '}
                    <span className="text-sm font-medium text-[#CBD5E1]">
                      ({selectedRow.won}-{selectedRow.draw}-{selectedRow.lost})
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1730] p-4">
                  <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'ได้ / เสีย' : 'GF / GA'}</p>
                  <p className="mt-1 font-mono-tabular text-xl font-bold text-[#F8FAFC]">
                    {selectedRow.goalsFor} / {selectedRow.goalsAgainst}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1730] p-4">
                  <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'ผลต่างประตู' : 'Goal Diff'}</p>
                  <p
                    className={`mt-1 font-mono-tabular text-2xl font-extrabold ${
                      selectedRow.goalDifference > 0
                        ? 'text-[#4ADE80]'
                        : selectedRow.goalDifference < 0
                          ? 'text-[#F87171]'
                          : 'text-[#CBD5E1]'
                    }`}
                  >
                    {selectedRow.goalDifference > 0
                      ? `+${selectedRow.goalDifference}`
                      : selectedRow.goalDifference}
                  </p>
                </div>
              </div>

              {parseFormTokens(selectedRow.form).length > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0D1730]/70 px-4 py-3">
                  <span className="text-sm font-semibold text-[#CBD5E1]">
                    {language === 'th' ? 'ผลงาน 5 นัดล่าสุด' : 'Last 5 Matches'}
                  </span>
                  <FormBadges form={selectedRow.form} language={language} />
                </div>
              )}

              {/* Extended Live Club Details from /standings/teams/:id */}
              <div className="border-t border-white/[0.08] pt-5">
                <h4 className="font-display text-base font-bold text-[#F8FAFC]">
                  {language === 'th' ? 'ข้อมูลสโมสรจาก football-data.org' : 'Official Club Profile'}
                </h4>

                {teamLoading ? (
                  <div className="mt-4 space-y-2.5">
                    <div className="h-10 rounded-lg bg-[#0F1B35] animate-pulse" />
                    <div className="h-10 rounded-lg bg-[#0F1B35] animate-pulse" />
                  </div>
                ) : teamError ? (
                  <p className="mt-3 text-sm text-[#FCA5A5]">{teamError}</p>
                ) : teamDetail ? (
                  <div className="mt-4 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                      {teamDetail.team.venue && (
                        <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#0D1730]/60 p-3.5">
                          <Building2 className="h-4 w-4 text-[#60A5FA] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-[#94A3B8]">
                              {language === 'th' ? 'สนามเหย้า' : 'Home Stadium'}
                            </p>
                            <p className="mt-0.5 font-semibold text-[#F8FAFC]">
                              {teamDetail.team.venue}
                            </p>
                          </div>
                        </div>
                      )}

                      {teamDetail.team.coach && (
                        <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#0D1730]/60 p-3.5">
                          <UserCheck className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-[#94A3B8]">
                              {language === 'th' ? 'ผู้จัดการทีม' : 'Head Coach'}
                            </p>
                            <p className="mt-0.5 font-semibold text-[#F8FAFC]">
                              {teamDetail.team.coach.name}
                            </p>
                          </div>
                        </div>
                      )}

                      {teamDetail.team.founded && (
                        <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#0D1730]/60 p-3.5">
                          <Award className="h-4 w-4 text-[#FBBF24] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-[#94A3B8]">
                              {language === 'th' ? 'ปีที่ก่อตั้ง / สีประจำทีม' : 'Founded / Colors'}
                            </p>
                            <p className="mt-0.5 font-semibold text-[#F8FAFC]">
                              <span className="font-mono-tabular">{teamDetail.team.founded}</span>
                              {teamDetail.team.clubColors ? ` · ${teamDetail.team.clubColors}` : ''}
                            </p>
                          </div>
                        </div>
                      )}

                      {teamDetail.team.website && (
                        <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#0D1730]/60 p-3.5">
                          <Globe className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs text-[#94A3B8]">
                              {language === 'th' ? 'เว็บไซต์ทางการ' : 'Official Website'}
                            </p>
                            <a
                              href={teamDetail.team.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#60A5FA] hover:underline truncate max-w-full"
                            >
                              <span className="truncate">
                                {teamDetail.team.website.replace(/^https?:\/\//i, '')}
                              </span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    {teamDetail.team.runningCompetitions.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                          {language === 'th' ? 'รายการที่ลงแข่งขัน' : 'Active Competitions'}
                        </p>
                        <p className="mt-1.5 text-sm text-[#E2E8F0]">
                          {teamDetail.team.runningCompetitions.map((c) => c.name).join(' · ')}
                        </p>
                      </div>
                    )}

                    {teamDetail.team.squad.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                          <Users className="h-4 w-4 text-[#60A5FA]" />
                          <span>
                            {language === 'th'
                              ? `รายชื่อผู้เล่นในทีม (${teamDetail.team.squadCount} คน)`
                              : `Squad Roster (${teamDetail.team.squadCount} players)`}
                          </span>
                        </div>
                        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                          {teamDetail.team.squad.map((player) => (
                            <div
                              key={player.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0B142B] px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-[#F8FAFC] truncate">
                                {player.name}
                              </span>
                              <span className="text-[#94A3B8] shrink-0">
                                {player.position || player.nationality || ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
      <ImageZoomModal
        item={
          stadiumZoomOpen
            ? {
                src: LOFT_BRAND_IMAGES.footballStadium,
                title:
                  language === 'th'
                    ? 'บรรยากาศสนามฟุตบอลพรีเมียร์ลีก อังกฤษ'
                    : 'English Premier League Night Stadium',
                subtitle:
                  language === 'th'
                    ? 'ชมถ่ายทอดสดฟุตบอลพรีเมียร์ลีกจอยักษ์ฟรีที่ LOFT BAR RAMA 5'
                    : 'Free giant-screen Premier League live screenings at LOFT BAR RAMA 5',
              }
            : null
        }
        onClose={() => setStadiumZoomOpen(false)}
      />
    </section>
  );
}
