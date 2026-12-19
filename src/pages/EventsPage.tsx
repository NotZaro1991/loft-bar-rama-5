import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Clock,
  Facebook,
  Instagram,
  MapPin,
  Mic2,
  Music2,
  Trophy,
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

type EventsTab = 'all' | 'music' | 'football';

interface WeeklyScheduleItem {
  dayIndex: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  dayTh: string;
  dayEn: string;
  vibeTh: string;
  vibeEn: string;
  set1Time: string;
  set1ActTh: string;
  set1ActEn: string;
  set2Time: string;
  set2ActTh: string;
  set2ActEn: string;
  highlight?: boolean;
}

const WEEKLY_LIVE_MUSIC_SCHEDULE: WeeklyScheduleItem[] = [
  {
    dayIndex: 1,
    dayTh: 'จันทร์',
    dayEn: 'Monday',
    vibeTh: 'Chill After Work · อะคูสติกฟังสบาย',
    vibeEn: 'Chill After Work · Acoustic Lounge',
    set1Time: '19:30 – 21:00',
    set1ActTh: 'Acoustic Duo (Thai Pop / Easy Listening)',
    set1ActEn: 'Acoustic Duo (Thai Pop / Easy Listening)',
    set2Time: '21:30 – 23:15',
    set2ActTh: 'Loft Band · เพลงฮิตยุค 90s – ปัจจุบัน',
    set2ActEn: 'Loft Band · 90s to Modern Hits',
  },
  {
    dayIndex: 2,
    dayTh: 'อังคาร',
    dayEn: 'Tuesday',
    vibeTh: 'Soft Rock & Indie Night',
    vibeEn: 'Soft Rock & Indie Night',
    set1Time: '19:30 – 21:00',
    set1ActTh: 'Acoustic Guitar & Vocal Session',
    set1ActEn: 'Acoustic Guitar & Vocal Session',
    set2Time: '21:30 – 23:15',
    set2ActTh: 'Live Trio · อินดี้ & อัลเทอร์เนทีฟ',
    set2ActEn: 'Live Trio · Indie & Alternative',
  },
  {
    dayIndex: 3,
    dayTh: 'พุธ',
    dayEn: 'Wednesday',
    vibeTh: 'Midweek Groove · ดนตรีสดเต็มอารมณ์',
    vibeEn: 'Midweek Groove · Live Band Session',
    set1Time: '19:30 – 21:00',
    set1ActTh: 'Soul & R&B Acoustic Set',
    set1ActEn: 'Soul & R&B Acoustic Set',
    set2Time: '21:30 – 23:30',
    set2ActTh: 'Full Band · ป๊อป ร็อก ฟังเพลินยาว ๆ',
    set2ActEn: 'Full Band · Pop & Rock Classics',
  },
  {
    dayIndex: 4,
    dayTh: 'พฤหัสบดี',
    dayEn: 'Thursday',
    vibeTh: 'Pre-Weekend Warmup · ชิลล์ยาวกับแก๊งเพื่อน',
    vibeEn: 'Pre-Weekend Warmup · Social Night',
    set1Time: '19:30 – 21:00',
    set1ActTh: 'Acoustic Folk & Sing-Along',
    set1ActEn: 'Acoustic Folk & Sing-Along',
    set2Time: '21:30 – 23:30',
    set2ActTh: 'Full Band · เพลงฮิตติดชาร์ต & ขอเพลงได้',
    set2ActEn: 'Full Band · Chart Hits & Live Requests',
  },
  {
    dayIndex: 5,
    dayTh: 'ศุกร์',
    dayEn: 'Friday',
    vibeTh: 'Friday Live Party · จัดเต็ม 2 วงสด',
    vibeEn: 'Friday Live Party · Double Live Sets',
    set1Time: '19:30 – 21:15',
    set1ActTh: 'Acoustic & Pop Band · วอร์มอัพความสนุก',
    set1ActEn: 'Acoustic & Pop Band · Evening Warmup',
    set2Time: '21:30 – 23:45',
    set2ActTh: 'Full Band Headliner · มันส์จัดเต็มถึงเที่ยงคืน',
    set2ActEn: 'Full Band Headliner · High-Energy Live Show',
    highlight: true,
  },
  {
    dayIndex: 6,
    dayTh: 'เสาร์',
    dayEn: 'Saturday',
    vibeTh: 'Saturday Night Live & Premier League Big Screen',
    vibeEn: 'Saturday Night Live & Premier League Big Screen',
    set1Time: '19:30 – 21:15',
    set1ActTh: 'Live Acoustic & Match-Night Atmosphere',
    set1ActEn: 'Live Acoustic & Match-Night Atmosphere',
    set2Time: '21:30 – 23:45',
    set2ActTh: 'Full Band Showcase + ถ่ายทอดสดฟุตบอลคู่บิ๊กแมตช์',
    set2ActEn: 'Full Band Showcase + Live Big-Match Screening',
    highlight: true,
  },
  {
    dayIndex: 0,
    dayTh: 'อาทิตย์',
    dayEn: 'Sunday',
    vibeTh: 'Sunday Chill & Super Sunday Football',
    vibeEn: 'Sunday Chill & Super Sunday Football',
    set1Time: '19:00 – 20:45',
    set1ActTh: 'Easy Listening Acoustic Set',
    set1ActEn: 'Easy Listening Acoustic Set',
    set2Time: '21:00 – 23:15',
    set2ActTh: 'Live Band + ชมสดฟุตบอล Super Sunday จอยักษ์',
    set2ActEn: 'Live Band + Super Sunday Giant Screen',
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
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.12] bg-[#0B0E1A]/90 p-1.5 self-start lg:self-auto shrink-0"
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
                            ? 'ดนตรีสด 2 รอบทุกค่ำคืน เริ่ม 19:30 น.'
                            : '2 live band sets nightly from 19:30',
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

                    <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-5 text-sm sm:text-base text-[#E2E8F0]">
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-[#FFB000] shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'ดนตรีสดเริ่ม 19:30 น. · ร้านเปิด 18:00–00:00 น.'
                            : 'Live sets from 19:30 · Venue open 18:00–00:00'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Mic2 className="h-4 w-4 text-[#00F5FF] shrink-0" />
                        <span>
                          {language === 'th'
                            ? '2 รอบการแสดงต่อคืน (Acoustic Set & Full Band)'
                            : '2 Live Sets Nightly (Acoustic & Full Band)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Trophy className="h-4 w-4 text-[#60A5FA] shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'วันเสาร์-อาทิตย์ และคืนแมตช์ใหญ่ เปิดจอยักษ์ชมบอลฟรี'
                            : 'Free giant-screen football on major match nights'}
                        </span>
                      </div>
                    </div>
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
              <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#0B0E1A]/85 p-5 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2 text-base font-semibold text-[#F8F6F0]">
                      <Calendar className="h-5 w-5 text-[#FFB000]" />
                      <span>
                        {language === 'th'
                          ? 'รอบการแสดงดนตรีสด (จันทร์ – อาทิตย์)'
                          : 'Nightly Performance Lineup (Mon – Sun)'}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs text-[#94A3B8]">
                      {language === 'th' ? 'เวลาอาจปรับตามคืนถ่ายทอดสดฟุตบอล' : 'Times may flex on major matchdays'}
                    </span>
                  </div>

                  <div className="mt-4 divide-y divide-white/[0.07]">
                    {WEEKLY_LIVE_MUSIC_SCHEDULE.map((item) => {
                      const isToday = item.dayIndex === todayDayIndex;
                      return (
                        <div
                          key={item.dayIndex}
                          className={`py-4 px-3.5 rounded-xl transition-colors ${
                            isToday ? 'bg-[#FF1493]/[0.11]' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                              <span
                                className={`font-display text-lg font-bold min-w-[78px] ${
                                  isToday
                                    ? 'text-[#FF85D5]'
                                    : item.highlight
                                      ? 'text-[#FFB000]'
                                      : 'text-[#F8F6F0]'
                                }`}
                              >
                                {language === 'th' ? item.dayTh : item.dayEn}
                              </span>
                              <span className="text-sm text-[#CBD5E1]">
                                {language === 'th' ? item.vibeTh : item.vibeEn}
                              </span>
                            </div>
                            {isToday && (
                              <span className="text-xs font-bold uppercase tracking-wider text-[#00F5FF] shrink-0">
                                {language === 'th' ? 'คืนนี้' : 'Tonight'}
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                            <div className="flex items-baseline gap-2.5 text-[#D4DAE8]">
                              <span className="font-mono-tabular text-xs font-semibold text-[#00F5FF] shrink-0">
                                {item.set1Time}
                              </span>
                              <span className="truncate">
                                {language === 'th' ? item.set1ActTh : item.set1ActEn}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-2.5 text-[#D4DAE8]">
                              <span className="font-mono-tabular text-xs font-semibold text-[#FFB000] shrink-0">
                                {item.set2Time}
                              </span>
                              <span className="truncate">
                                {language === 'th' ? item.set2ActTh : item.set2ActEn}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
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
                    <ButtonLink to="/contact" variant="ghost" size="sm">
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
