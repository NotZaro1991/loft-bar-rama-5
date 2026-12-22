import React, { Suspense, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Clock,
  Facebook,
  Instagram,
  MapPin,
  Music2,
  Tv,
  UtensilsCrossed,
  ZoomIn,
} from 'lucide-react';
import { NeonDivider } from '../components/atmosphere/NeonDivider';
import { NeonEqualizer } from '../components/atmosphere/NeonEqualizer';
import { PremierLeagueStandings } from '../components/events/PremierLeagueStandings';
import { ButtonLink, ExternalButtonLink } from '../components/ui/Button';
import { ImageZoomModal, type ZoomableImageItem } from '../components/ui/ImageZoomModal';
import { SafeImage } from '../components/ui/SafeImage';
import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const AiFootballTacticalStudio = lazyWithRetry(() =>
  import('../features/football-studio/AiFootballTacticalStudio').then((m) => ({
    default: m.AiFootballTacticalStudio,
  }))
);

type EventsTab = 'all' | 'music' | 'football';

interface LiveMusicSet {
  labelTh?: string;
  labelEn?: string;
  timeTh: string;
  timeEn: string;
  accent?: 'cyan' | 'gold';
}

interface WeeklyScheduleItem {
  dayIndex: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  dayLabelTh: string;
  dayLabelEn: string;
  vibeTh: string;
  vibeEn: string;
  genreTh: string;
  genreEn: string;
  sets: LiveMusicSet[];
  highlight?: boolean;
}

const DEFAULT_GENRE_TH = 'ฮิตติดชาร์ต / เพลงที่ขอ / ป๊อป / ร็อก / เพลงยุค 90 ฟังสบาย';
const DEFAULT_GENRE_EN = 'Chart Hits / Song Requests / Pop / Rock / Easy 90s';

const WEEKLY_LIVE_MUSIC_SCHEDULE: WeeklyScheduleItem[] = [
  {
    dayIndex: 1,
    dayLabelTh: 'วันจันทร์ (Monday)',
    dayLabelEn: 'Monday',
    vibeTh: 'Chill After Work',
    vibeEn: 'Chill After Work',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '22:30 – 23:30 น.',
        timeEn: '22:30 – 23:30',
        accent: 'cyan',
      },
    ],
  },
  {
    dayIndex: 2,
    dayLabelTh: 'วันอังคาร (Tuesday)',
    dayLabelEn: 'Tuesday',
    vibeTh: 'Soft Rock & Indie Night',
    vibeEn: 'Soft Rock & Indie Night',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '22:30 – 23:30 น.',
        timeEn: '22:30 – 23:30',
        accent: 'cyan',
      },
    ],
  },
  {
    dayIndex: 3,
    dayLabelTh: 'วันพุธ (Wednesday)',
    dayLabelEn: 'Wednesday',
    vibeTh: 'Midweek Groove · ดนตรีเต็มอารมณ์',
    vibeEn: 'Midweek Groove · Full-Emotion Live Band',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '22:30 – 23:30 น.',
        timeEn: '22:30 – 23:30',
        accent: 'cyan',
      },
    ],
  },
  {
    dayIndex: 4,
    dayLabelTh: 'วันพฤหัสบดี (Thursday)',
    dayLabelEn: 'Thursday',
    vibeTh: 'Pre-Weekend Warmup · ชิลล์ก่อนวันหยุด',
    vibeEn: 'Pre-Weekend Warmup · Pre-Holiday Chill',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '22:30 – 23:30 น.',
        timeEn: '22:30 – 23:30',
        accent: 'cyan',
      },
    ],
  },
  {
    dayIndex: 5,
    dayLabelTh: 'วันศุกร์ (Friday)',
    dayLabelEn: 'Friday',
    vibeTh: 'Friday Live Party · สนุกส่งท้ายสัปดาห์',
    vibeEn: 'Friday Live Party · End-of-Week Fun',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '22:30 – 23:30 น.',
        timeEn: '22:30 – 23:30',
        accent: 'cyan',
      },
    ],
    highlight: true,
  },
  {
    dayIndex: 6,
    dayLabelTh: 'วันเสาร์ (Saturday)',
    dayLabelEn: 'Saturday',
    vibeTh: 'Saturday Night Live & Football Big Screen',
    vibeEn: 'Saturday Night Live & Football Big Screen',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '20:30 – 22:00 น.',
        timeEn: '20:30 – 22:00',
        accent: 'cyan',
      },
      {
        labelTh: 'วงที่สอง',
        labelEn: '2nd Set',
        timeTh: '22:30 – 00:00 น.',
        timeEn: '22:30 – 00:00',
        accent: 'gold',
      },
    ],
    highlight: true,
  },
  {
    dayIndex: 0,
    dayLabelTh: 'วันอาทิตย์ (Sunday)',
    dayLabelEn: 'Sunday',
    vibeTh: 'Sunday Chill & Super Sunday Football',
    vibeEn: 'Sunday Chill & Super Sunday Football',
    genreTh: DEFAULT_GENRE_TH,
    genreEn: DEFAULT_GENRE_EN,
    sets: [
      {
        labelTh: 'วงแรก',
        labelEn: '1st Set',
        timeTh: '20:30 – 22:00 น.',
        timeEn: '20:30 – 22:00',
        accent: 'cyan',
      },
      {
        labelTh: 'วงที่สอง',
        labelEn: '2nd Set',
        timeTh: '22:30 – 00:00 น.',
        timeEn: '22:30 – 00:00',
        accent: 'gold',
      },
    ],
    highlight: true,
  },
];

export function EventsPage() {
  const { language } = useLanguage();
  const { settings } = useSiteConfig();
  const [activeTab, setActiveTab] = useState<EventsTab>('all');
  const [zoomItem, setZoomItem] = useState<ZoomableImageItem | null>(null);

  const todayDayIndex = useMemo(() => new Date().getDay(), []);

  const showMusic = activeTab === 'all' || activeTab === 'music';
  const showFootball = activeTab === 'all' || activeTab === 'football';

  return (
    <div className="bg-transparent py-10 lg:py-16 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Page Header + Section Filter Tabs */}
        <div className="flex flex-col gap-6 border-b border-white/[0.1] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm sm:text-base font-semibold tracking-wider uppercase text-[#00F5FF]">
              {language === 'th'
                ? 'LOFT BAR RAMA 5 · ดนตรีสดทุกค่ำคืน & ฟุตบอลจอยักษ์'
                : 'LOFT BAR RAMA 5 · Nightly Live Music & Match-Night Screen'}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F8F6F0]">
              {language === 'th'
                ? 'อีเวนต์ ตารางดนตรีสด และพรีเมียร์ลีก'
                : 'Events, Live Music & Premier League'}
            </h1>
            <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#D4DAE8]">
              {language === 'th'
                ? 'เช็กตารางวงดนตรีสดประจำสัปดาห์ พร้อมติดตามตารางคะแนนฟุตบอลพรีเมียร์ลีกอังกฤษแบบเรียลไทม์ก่อนมาเชียร์มันส์ที่จอยักษ์กลางแจ้ง ถนนนครอินทร์'
                : 'Explore our nightly live music lineup and check live English Premier League standings before joining our open-air big-screen watch parties on Nakhon In Road.'}
            </p>
          </div>

          {/* Interactive Section Switcher */}
          <div
            role="tablist"
            aria-label={language === 'th' ? 'เลือกหมวดหมู่หน้าอีเวนต์' : 'Events section filter'}
            className="inline-flex max-w-full overflow-x-auto items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0B0E1A]/90 p-1.5 self-start lg:self-auto shrink-0"
          >
            {(
              [
                {
                  id: 'all',
                  labelTh: 'ทั้งหมด',
                  labelEn: 'All',
                },
                {
                  id: 'music',
                  labelTh: 'ตารางดนตรีสด',
                  labelEn: 'Live Music',
                },
                {
                  id: 'football',
                  labelTh: 'พรีเมียร์ลีก',
                  labelEn: 'Premier League',
                },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {language === 'th' ? tab.labelTh : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================================================================
            SECTION A: FOOTBALL WATCH PARTY & LIVE PREMIER LEAGUE STANDINGS
           ================================================================ */}
        {showFootball && (
          <div className="mt-10 space-y-6">
            {/* Match-Night Context Strip */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold tracking-wider uppercase text-[#60A5FA]">
                  {language === 'th'
                    ? 'โซนฟุตบอลจอยักษ์กลางแจ้ง · ชมสดทุกนัดฟรี'
                    : 'Open-Air Giant Screen · Free Live Screening'}
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                  {language === 'th'
                    ? 'เชียร์ฟุตบอลพรีเมียร์ลีก อังกฤษ แบบสด ๆ ที่ LOFT BAR RAMA 5'
                    : 'English Premier League Watch Zone & Live Table'}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                <Tv className="h-4 w-4 text-[#38BDF8] shrink-0" />
                <span>
                  {language === 'th'
                    ? 'ถ่ายทอดสดคู่สำคัญทุกเสาร์-อาทิตย์ และกลางสัปดาห์'
                    : 'Live coverage on weekends & midweek matchdays'}
                </span>
              </div>
            </div>

            {/* Professional Premier League Standings System (with Night Stadium Hero Banner) */}
            <PremierLeagueStandings />

            {/* Modular AI Football Tactical Studio — Appended strictly below existing Standings */}
            <div className="pt-4">
              <Suspense
                fallback={
                  <div className="rounded-3xl border border-[#00E5FF]/20 bg-[#050914] p-8 space-y-4">
                    <div className="h-8 w-72 rounded-lg bg-[#0D1A36] animate-pulse" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-24 rounded-2xl bg-[#0D1A36] animate-pulse" />
                      ))}
                    </div>
                  </div>
                }
              >
                <AiFootballTacticalStudio />
              </Suspense>
            </div>
          </div>
        )}

        {showFootball && showMusic && (
          <div className="my-14">
            <NeonDivider />
          </div>
        )}

        {/* ================================================================
            SECTION B: LIVE MUSIC SCHEDULE & NIGHTLY VENUE EVENTS
           ================================================================ */}
        {showMusic && (
          <section aria-labelledby="live-music-heading" className={showFootball ? '' : 'mt-10'}>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
              {/* Left Stage Showcase Card */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#FF1493]/30 bg-[#0B0E1A]/85 overflow-hidden shadow-[0_24px_60px_-24px_rgba(0,0,0,0.92)]">
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomItem({
                        src: LOFT_BRAND_IMAGES.liveMusic,
                        title:
                          language === 'th'
                            ? 'เวทีดนตรีสด LOFT BAR RAMA 5'
                            : 'LOFT BAR RAMA 5 Live Music Stage',
                        subtitle:
                          language === 'th'
                            ? 'จ.–ศ. 22:30 – 23:30 น. · ส.–อา. 2 วง (20:30 – 22:00 น. / 22:30 – 00:00 น.)'
                            : 'Mon–Fri 22:30 – 23:30 · Sat–Sun 2 Live Sets (20:30 – 22:00 / 22:30 – 00:00)',
                      })
                    }
                    aria-label={language === 'th' ? 'แตะซูมภาพเวทีดนตรีสด' : 'Tap to zoom live stage photo'}
                    className="group relative aspect-[6/5] sm:aspect-[4/3] w-full overflow-hidden bg-[#07070B] text-left cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6EC7]"
                  >
                    <SafeImage
                      src={LOFT_BRAND_IMAGES.liveMusic}
                      alt="เวทีดนตรีสด LOFT BAR RAMA 5"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B0E1A] via-[#0B0E1A]/25 to-transparent"
                    />
                    <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#07070B]/82 px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md group-hover:border-[#FF6EC7] group-hover:text-[#FF85D5] transition-colors">
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>{language === 'th' ? 'แตะซูมดูภาพ' : 'Tap to Zoom'}</span>
                    </span>
                    <div className="absolute bottom-3.5 right-4">
                      <NeonEqualizer bars={14} height="sm" />
                    </div>
                  </button>

                  <div className="p-6 sm:p-7">
                    <div className="flex items-center gap-2 text-sm font-semibold tracking-wider uppercase text-[#FF6EC7]">
                      <Music2 className="h-4 w-4" />
                      <span>{language === 'th' ? 'เวทีดนตรีสดทุกค่ำคืน' : 'Nightly Live Stage'}</span>
                    </div>
                    <h2
                      id="live-music-heading"
                      className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]"
                    >
                      {language === 'th'
                        ? 'ตารางดนตรีสดประจำสัปดาห์'
                        : 'Weekly Live Music Schedule'}
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-[#D4DAE8]">
                      {language === 'th'
                        ? 'พบกับวงดนตรีสดสลับหมุนเวียนทุกค่ำคืน ทั้งแนวอะคูสติกฟังสบายและฟูลแบนด์สนุก ๆ ใกล้ชิดทุกโต๊ะในบรรยากาศลานแคมป์ปิ้งชิลล์'
                        : 'Rotating acoustic duos and full live bands perform nightly in an intimate open-air setting designed for both music lovers and relaxed table conversation.'}
                    </p>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 pt-2 flex flex-wrap gap-3">
                  <ButtonLink to="/menu" variant="primary" size="md">
                    <UtensilsCrossed className="h-4 w-4" />
                    <span>{language === 'th' ? 'ดูเมนูอาหาร' : 'View Menu'}</span>
                  </ButtonLink>
                  <ButtonLink to="/budget" variant="cyan" size="md">
                    <Calculator className="h-4 w-4" />
                    <span>{language === 'th' ? 'คำนวณงบ' : 'Budget'}</span>
                  </ButtonLink>
                </div>
              </div>

              {/* Right 7-Day Live Schedule List */}
              <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#0B0E1A]/90 p-5 sm:p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
                <div>
                  <div className="pb-4 border-b border-white/[0.09]">
                    <div className="flex items-center gap-2.5 text-lg sm:text-xl font-display font-bold text-[#F8F6F0]">
                      <Calendar className="h-5 w-5 text-[#FFB000] shrink-0" />
                      <span>
                        {language === 'th'
                          ? '🎸 รอบการแสดงดนตรีสด (จันทร์ – อาทิตย์)'
                          : '🎸 Live Music Schedule (Mon – Sun)'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#94A3B8]">
                      {language === 'th'
                        ? 'เวลาแสดงอาจปรับเปลี่ยนตามโปรแกรมถ่ายทอดสดฟุตบอล'
                        : 'Performance times may adjust according to live football broadcasts'}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {WEEKLY_LIVE_MUSIC_SCHEDULE.map((item) => {
                      const isToday = item.dayIndex === todayDayIndex;
                      const isDoubleSet = item.sets.length > 1;
                      return (
                        <div
                          key={item.dayIndex}
                          className={`rounded-xl border px-4 py-3.5 transition-all ${
                            isToday
                              ? 'border-[#FF1493]/55 bg-gradient-to-r from-[#FF1493]/[0.14] via-[#FF1493]/[0.06] to-transparent shadow-[0_0_24px_-10px_rgba(255,20,147,0.45)]'
                              : isDoubleSet
                                ? 'border-[#FFB000]/28 bg-gradient-to-r from-[#FFB000]/[0.07] via-white/[0.02] to-transparent hover:border-[#FFB000]/45'
                                : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16] hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            {/* Left: Day, Theme, Genres */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`font-display text-base sm:text-lg font-bold tracking-tight ${
                                    isToday
                                      ? 'text-[#FF85D5]'
                                      : item.highlight
                                        ? 'text-[#FFB000]'
                                        : 'text-[#F8F6F0]'
                                  }`}
                                >
                                  {language === 'th' ? item.dayLabelTh : item.dayLabelEn}
                                </span>
                                {isToday && (
                                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#00F5FF]/40 bg-[#00F5FF]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#00F5FF]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#00F5FF] animate-pulse" />
                                    {language === 'th' ? 'คืนนี้' : 'Tonight'}
                                  </span>
                                )}
                              </div>

                              <p className="text-sm sm:text-[15px] font-semibold text-[#F1F5F9]">
                                {language === 'th' ? item.vibeTh : item.vibeEn}
                              </p>

                              <p className="flex items-start gap-1.5 text-xs sm:text-[13px] leading-relaxed text-[#9FB0C8]">
                                <Music2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6EC7]/80" />
                                <span>{language === 'th' ? item.genreTh : item.genreEn}</span>
                              </p>
                            </div>

                            {/* Right: Set Times */}
                            <div className="flex flex-col gap-1.5 sm:items-end shrink-0 sm:min-w-[200px]">
                              {item.sets.map((set, idx) => {
                                const label = language === 'th' ? set.labelTh : set.labelEn;
                                const time = language === 'th' ? set.timeTh : set.timeEn;
                                const isGold = set.accent === 'gold';
                                return (
                                  <div
                                    key={idx}
                                    className={`inline-flex items-center justify-between sm:justify-end gap-2 rounded-lg border px-3 py-1.5 text-xs sm:text-[13px] font-medium ${
                                      isGold
                                        ? 'border-[#FFB000]/35 bg-[#FFB000]/[0.1] text-[#FFE08A]'
                                        : 'border-[#00F5FF]/30 bg-[#00F5FF]/[0.08] text-[#B8FAFF]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5">
                                      <Clock
                                        className={`h-3.5 w-3.5 shrink-0 ${
                                          isGold ? 'text-[#FFB000]' : 'text-[#00F5FF]'
                                        }`}
                                      />
                                      {label && (
                                        <span className="font-semibold text-[#F8F6F0]/90">
                                          {label}
                                        </span>
                                      )}
                                    </span>
                                    <span
                                      className={`font-mono-tabular font-bold ${
                                        isGold ? 'text-[#FFB000]' : 'text-[#00F5FF]'
                                      }`}
                                    >
                                      {time}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Schedule Note Callout */}
                  <div className="mt-4 rounded-xl border border-[#FFB000]/30 bg-[#FFB000]/[0.07] px-4 py-3 text-xs sm:text-sm leading-relaxed text-[#FDE68A]">
                    {language === 'th'
                      ? '📌 หมายเหตุ: ตารางเวลาอาจเปลี่ยนแปลงตามโปรแกรมถ่ายทอดสดฟุตบอลและกิจกรรมพิเศษของทางร้าน'
                      : '📌 Note: Showtimes may change depending on live football broadcasts and special venue events.'}
                  </div>
                </div>

                {/* Follow Updates Footer Bar */}
                <div className="mt-6 pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#B7C0D4]">
                    {language === 'th'
                      ? 'ติดตามอัปเดตวงรับเชิญพิเศษและตารางคู่ถ่ายทอดสดรายวันได้ทาง Facebook ของร้าน'
                      : 'Follow our Facebook page for daily guest band announcements and match schedules.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {settings.facebook_url && (
                      <ExternalButtonLink
                        href={settings.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="secondary"
                        size="sm"
                        className="!border-[#1877F2]/50 !bg-[#1877F2]/16 hover:!bg-[#1877F2]/28 !text-[#8DC5FF]"
                      >
                        <Facebook className="h-4 w-4 text-[#3B96FF]" />
                        <span>{language === 'th' ? 'ติดตาม Facebook' : 'Follow Facebook'}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </ExternalButtonLink>
                    )}
                    <ExternalButtonLink
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="sm"
                      className="!border-[#FF1493]/50 !bg-[#FF1493]/16 hover:!bg-[#FF1493]/28 !text-[#FF9BD9]"
                    >
                      <Instagram className="h-4 w-4 text-[#FF6EC7]" />
                      <span>{language === 'th' ? 'ติดตาม Instagram' : 'Follow Instagram'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </ExternalButtonLink>
                    <ButtonLink to="/contact" variant="secondary" size="sm">
                      <MapPin className="h-4 w-4 text-[#FFB000]" />
                      <span>{language === 'th' ? 'แผนที่ร้าน' : 'Directions'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
      <ImageZoomModal item={zoomItem} onClose={() => setZoomItem(null)} />
    </div>
  );
}
