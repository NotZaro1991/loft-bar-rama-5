import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Clock,
  Compass,
  Facebook,
  Instagram,
  MapPin,
  Music2,
  UtensilsCrossed,
  X,
  ZoomIn,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { NeonDivider } from '../components/atmosphere/NeonDivider';
import { NeonEqualizer } from '../components/atmosphere/NeonEqualizer';
import { NeonSectionReveal } from '../components/atmosphere/NeonSectionReveal';
import { ButtonLink, ExternalButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SafeImage } from '../components/ui/SafeImage';
import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import { useAtmosphere } from '../context/AtmosphereContext';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';

interface SignatureDishPoster {
  id: string;
  image: string;
  frameClass: string;
  nameTh: string;
  nameEn: string;
  price: number;
  descTh: string;
  descEn: string;
}

const MAIN_SIGNATURE_POSTER = {
  image: '/assets/aistudio/_________social_69_83d56526.png',
  frameClass: 'object-center',
  titleTh: '5 เมนูเด็ด ประจำร้าน LOFT BAR RAMA 5',
  titleEn: '5 Signature Dishes at LOFT BAR RAMA 5',
  alt: '5 เมนูเด็ด ประจำร้าน LOFT BAR RAMA 5 เอ็นข้อไก่ทอด ยำทะเลรวมมิตร ตำปูปลาร้า คอหมูย่าง ต้มยำหม้อไฟ',
};

const FOOTBALL_WATCH_PARTY_POSTER = {
  image: '/assets/aistudio/image_0de297a7.png',
  frameClass: 'object-center',
  titleTh: '⚽ เชียร์มันส์! ทุกแมตช์ พรีเมียร์ลีก อังกฤษ — ชมสดฟรีที่ LOFT BAR RAMA 5',
  titleEn: '⚽ Watch Party: English Premier League — Free Live Screening at LOFT BAR RAMA 5',
  alt: 'เชียร์มันส์ ทุกแมตช์ พรีเมียร์ลีก อังกฤษ ชมสดทุกนัดฟรีได้ที่ LOFT BAR RAMA 5',
};

const SIGNATURE_KITCHEN_DISHES: SignatureDishPoster[] = [
  {
    id: 'yum-talay-ruam',
    image: '/assets/aistudio/social_69_16__117bed01.png',
    frameClass: 'object-center scale-[1.28]',
    nameTh: 'ยำทะเลรวมมิตร',
    nameEn: 'Spicy Mixed Seafood Salad',
    price: 169,
    descTh:
      'กุ้งสด หมึกเนื้อเด้ง และหอยแมลงภู่ คลุกเคล้าน้ำยำสูตรจัดจ้าน หอมมะนาวแท้ เปรี้ยวแซ่บถึงใจ เหมาะเป็นกับแกล้มจานโปรด',
    descEn:
      'Fresh shrimp, tender squid, and mussels tossed in zesty Thai chili-lime dressing for bold, refreshing heat.',
  },
  {
    id: 'tum-poo-plara',
    image: '/assets/aistudio/social_69_15__f8874ff0.png',
    frameClass: 'object-center scale-[1.28]',
    nameTh: 'ตำปูปลาร้า',
    nameEn: 'Isan Papaya Salad with Salted Crab',
    price: 79,
    descTh:
      'มะละกอเส้นกรอบตำคลุกน้ำปลาร้าต้มสุกนัวเข้มข้น ใส่ปูเค็มและพริกหอมฉุน รสแซ่บอีสานแท้ที่ทุกโต๊ะต้องสั่ง',
    descEn:
      'Crisp green papaya pounded with rich savory fermented fish sauce, salted crab, and chili in authentic Isan style.',
  },
  {
    id: 'tomyum-hotpot',
    image: '/assets/aistudio/social_69_17__b3f830b1.png',
    frameClass: 'object-left origin-left scale-[1.09]',
    nameTh: 'ต้มยำหม้อไฟ',
    nameEn: 'Creamy Seafood Tom Yum Hotpot',
    price: 159,
    descTh:
      'ซุปต้มยำน้ำข้นเดือดปุดในหม้อไฟร้อน ๆ จัดเต็มกุ้งตัวโตและซีฟู้ด หอมเครื่องสมุนไพรข่า ตะไคร้ ใบมะกรูด ซดคล่องคอ',
    descEn:
      'Piping-hot creamy Tom Yum served in a traditional flame hotpot loaded with plump shrimp, seafood, and fragrant Thai herbs.',
  },
  {
    id: 'fried-chicken-tendon',
    image: '/assets/aistudio/social_69_14__198c50f8.png',
    frameClass: 'object-left origin-left scale-[1.09]',
    nameTh: 'เอ็นข้อไก่ทอด',
    nameEn: 'Crispy Fried Chicken Cartilage',
    price: 129,
    descTh:
      'เอ็นข้อไก่หมักเครื่องเทศทอดเหลืองกรอบเคี้ยวเพลิน โรยกระเทียมเจียวหอม ๆ เสิร์ฟคู่มะนาวและน้ำจิ้มรสเด็ด กินคู่เครื่องดื่มเย็นลงตัวสุด ๆ',
    descEn:
      'Golden crispy seasoned chicken cartilage topped with fragrant fried garlic and fresh lime — the ultimate bar snack.',
  },
];

const HOMEPAGE_BG_IMAGE = LOFT_BRAND_IMAGES.homepageBackground;

export function HomePage() {
  const { language, t } = useLanguage();
  const { settings } = useSiteConfig();
  const { neonEnabled, lasersEnabled } = useAtmosphere();
  const [lightboxPoster, setLightboxPoster] = useState<{
    image: string;
    title: string;
    subtitle?: string;
    frameClass?: string;
    aspect?: 'portrait' | 'landscape';
  } | null>(null);

  useEffect(() => {
    if (!lightboxPoster) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxPoster(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPoster]);

  const heroTitle = language === 'th' ? settings.hero_title_th : settings.hero_title_en;
  const heroSubtitle = language === 'th' ? settings.hero_subtitle_th : settings.hero_subtitle_en;
  const hours = language === 'th' ? settings.business_hours_th : settings.business_hours_en;
  const address = language === 'th' ? settings.address_th : settings.address_en;

  return (
    <div className="relative isolate bg-transparent">
      {/* Homepage-Only Fixed Background Layer (Never rendered on subpages) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-30 overflow-hidden">
        <img
          src={HOMEPAGE_BG_IMAGE}
          alt=""
          loading="eager"
          fetchPriority="high"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07070B]/48 via-[#07070B]/70 to-[#07070B]/88" />
      </div>

      {/* ================================================================
          01. LIVE MUSIC NEON HERO STAGE (PHOTO + NEON STAGE OVERLAY)
         ================================================================ */}
      <section className="relative isolate flex min-h-[calc(100vh-6.5rem)] flex-col justify-end overflow-hidden">
        {/* Optional Hero Video Layer (Image mode uses the single seamless Homepage Background Layer above) */}
        {settings.hero_media_type === 'video' && settings.hero_media_url && (
          <div className="absolute inset-0 -z-20">
            <video
              autoPlay
              muted
              loop
              playsInline
              poster={HOMEPAGE_BG_IMAGE}
              className="h-full w-full object-cover object-center opacity-75"
            >
              <source src={settings.hero_media_url} type="video/mp4" />
            </video>
          </div>
        )}

        {/* Balanced Editorial & Nightclub Contrast Scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07070B] via-[#07070B]/55 to-[#07070B]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#07070B]/84 via-[#07070B]/42 to-transparent"
        />

        {/* Dedicated Hero Stage Neon Spotlight & Lasers */}
        {neonEnabled && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div
              className="absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[min(92vw,960px)] rounded-full opacity-65"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(157, 0, 255, 0.28) 0%, rgba(255, 20, 147, 0.16) 38%, rgba(0, 245, 255, 0.08) 62%, transparent 78%)',
              }}
            />
            {lasersEnabled && (
              <>
                <div
                  className="absolute -top-16 left-[18%] h-[115%] w-[240px] opacity-30"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(0, 245, 255, 0.42) 0%, rgba(0, 191, 255, 0.1) 45%, transparent 82%)',
                    clipPath: 'polygon(48% 0%, 52% 0%, 100% 100%, 0% 100%)',
                    transform: 'rotate(-16deg)',
                  }}
                />
                <div
                  className="absolute -top-16 right-[16%] h-[115%] w-[260px] opacity-30"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255, 20, 147, 0.42) 0%, rgba(157, 0, 255, 0.12) 45%, transparent 82%)',
                    clipPath: 'polygon(48% 0%, 52% 0%, 100% 100%, 0% 100%)',
                    transform: 'rotate(18deg)',
                  }}
                />
              </>
            )}
          </div>
        )}

        {/* Hero Foreground Content */}
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10 pt-20 pb-10 sm:pb-14 lg:pb-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              {/* LIVE MUSIC TONIGHT + Animated Neon Equalizer */}
              <div className="flex flex-wrap items-center gap-3.5">
                <span className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-[0.18em] uppercase text-[#00F5FF]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]" />
                  <span>LIVE MUSIC TONIGHT</span>
                </span>
                <NeonEqualizer bars={12} height="sm" />
              </div>

              {/* Store Logo + Brand Neon Pink Sign Enhanced with Luminous Stage Glow */}
              <div className="relative mt-4 inline-flex items-center gap-4 sm:gap-5">
                {neonEnabled && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-full opacity-60"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(255, 20, 147, 0.34) 0%, rgba(157, 0, 255, 0.14) 55%, transparent 78%)',
                    }}
                  />
                )}
                <img
                  src={LOFT_BRAND_IMAGES.logo}
                  alt="LOFT BAR RAMA 5 Official Logo"
                  className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover border border-[#00F5FF]/45 shadow-[0_0_26px_rgba(255,20,147,0.48)] shrink-0"
                />
                <p className="relative font-display text-[clamp(2rem,4.6vw,3.9rem)] font-extrabold tracking-[0.12em] uppercase leading-tight loft-neon-pink-sign-hero">
                  {settings.brand_name}
                </p>
              </div>

              {/* Clean Unboxed Location Kicker */}
              <p className="mt-3 text-sm sm:text-base font-semibold tracking-[0.12em] text-[#FFB000]">
                {t.hero.locationLine}
              </p>

              {/* Dominant Display Headline */}
              <h1 className="mt-3 font-display text-[clamp(2.4rem,4.8vw,4.1rem)] font-bold leading-[1.08] tracking-tight text-[#F8F6F0]">
                {heroTitle}
              </h1>

              {/* Atmosphere Subtitle */}
              <p className="mt-5 max-w-2xl text-lg sm:text-xl leading-relaxed text-[#E5E9F5]">
                {heroSubtitle}
              </p>

              {/* Primary Navigation Actions (No Online Booking) */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <ButtonLink to="/menu" variant="neon" size="lg">
                  <span>{t.hero.ctaViewMenu}</span>
                  <ArrowRight className="h-5 w-5" />
                </ButtonLink>
                <ButtonLink to="/budget" variant="cyan" size="lg">
                  <Calculator className="h-5 w-5" />
                  <span>{language === 'th' ? 'คำนวณงบประมาณ' : 'Budget Planner'}</span>
                </ButtonLink>
                <ButtonLink to="/contact" variant="secondary" size="lg">
                  <MapPin className="h-5 w-5 text-[#FFB000]" />
                  <span>{t.hero.ctaContact}</span>
                </ButtonLink>
              </div>
            </div>

            {/* Right Stage Equalizer Visualizer Accent (Desktop) */}
            <div className="hidden lg:flex lg:col-span-4 flex-col items-end justify-end">
              <div className="w-full max-w-xs rounded-2xl border border-white/[0.14] bg-[#0B0E1A]/82 backdrop-blur-xl p-5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.92),0_0_32px_-14px_rgba(157,0,255,0.45)]">
                <div className="flex items-center justify-between text-sm font-semibold tracking-wider uppercase text-[#00F5FF]">
                  <span className="inline-flex items-center gap-1.5">
                    <Music2 className="h-4 w-4 text-[#FF1493]" />
                    <span>{language === 'th' ? 'เวทีดนตรีสดคืนนี้' : 'Live Stage Sound'}</span>
                  </span>
                  <span className="font-mono-tabular text-[#FFB000]">18:00–00:00</span>
                </div>
                <div className="mt-4 flex items-end justify-center py-2">
                  <NeonEqualizer bars={22} height="lg" />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#D4DAE8]">
                  {language === 'th'
                    ? 'Camping Chill กลางแจ้ง · ดนตรีสดทุกค่ำคืน · จอยักษ์เชียร์ฟุตบอล ถนนนครอินทร์'
                    : 'Open-air Camping Chill lawn · Nightly live bands · Big-screen football lounge'}
                </p>
              </div>
            </div>
          </div>

          {/* Grounded Architectural Details Strip */}
          <div className="mt-14 lg:mt-18 grid grid-cols-1 gap-6 border-t border-white/[0.14] pt-6 sm:grid-cols-3">
            <div>
              <p className="text-sm text-[#B7C0D4]">{t.hero.hoursLabel}</p>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#F8F6F0]">{hours}</p>
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <p className="text-sm text-[#B7C0D4]">{t.hero.addressLabel}</p>
                <p className="mt-1 text-base text-[#F8F6F0]">{address}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#1877F2]/50 bg-[#1877F2]/18 px-3.5 py-1.5 text-sm font-semibold text-[#8DC5FF] hover:bg-[#1877F2]/30 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <Facebook className="h-4 w-4 text-[#3B96FF]" />
                    <span>{language === 'th' ? 'ติดตาม Facebook' : 'Facebook'}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00F5FF] hover:text-[#7DF7FF] transition-colors whitespace-nowrap"
                >
                  <Instagram className="h-4 w-4 text-[#FF6EC7]" />
                  <span>Instagram · @loftbarrama5</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <NeonDivider />

      {/* ================================================================
          02. ASYMMETRIC ATMOSPHERE SHOWCASE (THE 3 PILLARS + PHOTOGRAPHY)
         ================================================================ */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <NeonSectionReveal>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="text-sm sm:text-base font-semibold tracking-wider uppercase text-[#00F5FF]">
                  {t.home.pillarsKicker}
                </p>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F8F6F0]">
                  {t.home.pillarsHeading}
                </h2>
              </div>
              <p className="lg:col-span-5 text-base sm:text-lg leading-relaxed text-[#D4DAE8]">
                {t.home.pillarsIntro}
              </p>
            </div>
          </NeonSectionReveal>

          {/* Asymmetric Bento Row 1: Camping Chill (7 cols) + Live Music Stage (5 cols) */}
          <NeonSectionReveal delayMs={80}>
            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              {/* Pillar 01: Camping Chill */}
              <article className="lg:col-span-7 group neon-menu-card rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPoster({
                      image: LOFT_BRAND_IMAGES.campingChill,
                      title: t.home.pillar01Title,
                      subtitle: t.home.pillar01Desc,
                      aspect: 'landscape',
                    })
                  }
                  className="relative aspect-[16/10] w-full overflow-hidden bg-[#07070B] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB000]"
                  aria-label={t.home.pillar01Title}
                >
                  <SafeImage
                    src={LOFT_BRAND_IMAGES.campingChill}
                    alt="LOFT BAR RAMA 5 ลานกลางแจ้งสไตล์ Camping Chill บรรยากาศค่ำคืนโปร่งโล่งสบาย"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0D101C]/80 via-[#0D101C]/15 to-transparent"
                  />
                  <div className="pointer-events-none absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#07070B]/75 px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md transition-colors group-hover:border-[#FFB000]/70 group-hover:text-[#FFB000]">
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>{language === 'th' ? 'กดซูมดูภาพ' : 'Zoom'}</span>
                  </div>
                </button>
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="font-mono-tabular text-sm tracking-wider uppercase text-[#FFB000]">
                      {t.home.pillar01Meta}
                    </p>
                    <h3 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                      <span className="font-mono-tabular text-[#FFB000] mr-2.5">
                        {t.home.pillar01Index}
                      </span>
                      {t.home.pillar01Title}
                    </h3>
                    <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#E2E7F5] max-w-xl">
                      {t.home.pillar01Desc}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.08]">
                    <Link
                      to="/gallery"
                      className="inline-flex items-center gap-2 text-base font-semibold text-[#FFB000] hover:text-[#FFCA4D] transition-colors"
                    >
                      <span>{t.nav.gallery}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>

              {/* Pillar 02: Live Music Stage */}
              <article className="lg:col-span-5 group neon-promo-card rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPoster({
                      image: LOFT_BRAND_IMAGES.liveMusic,
                      title: t.home.pillar02Title,
                      subtitle: t.home.pillar02Desc,
                      aspect: 'landscape',
                    })
                  }
                  className="relative aspect-[4/3] lg:aspect-[16/11] w-full overflow-hidden bg-[#07070B] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6EC7]"
                  aria-label={t.home.pillar02Title}
                >
                  <SafeImage
                    src={LOFT_BRAND_IMAGES.liveMusic}
                    alt="เวทีดนตรีสด LOFT BAR RAMA 5 วงดนตรีสดใกล้ชิดทุกค่ำคืน"
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0F101E]/85 via-[#0F101E]/15 to-transparent"
                  />
                  <div className="pointer-events-none absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#07070B]/75 px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md transition-colors group-hover:border-[#FF6EC7]/70 group-hover:text-[#FF85D5]">
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>{language === 'th' ? 'กดซูมดูภาพ' : 'Zoom'}</span>
                  </div>
                  <div className="absolute bottom-3.5 right-4">
                    <NeonEqualizer bars={10} height="sm" />
                  </div>
                </button>
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="font-mono-tabular text-sm tracking-wider uppercase text-[#FF6EC7]">
                      {t.home.pillar02Meta}
                    </p>
                    <h3 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                      <span className="font-mono-tabular text-[#C084FC] mr-2.5">
                        {t.home.pillar02Index}
                      </span>
                      {t.home.pillar02Title}
                    </h3>
                    <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#E2E7F5]">
                      {t.home.pillar02Desc}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.08]">
                    <Link
                      to="/events"
                      className="inline-flex items-center gap-2 text-base font-semibold text-[#FF85D5] hover:text-white transition-colors"
                    >
                      <span>{t.nav.events}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          </NeonSectionReveal>

          {/* Asymmetric Bento Row 2: Match-Night Football Lounge */}
          <NeonSectionReveal delayMs={140}>
            <article className="mt-6 group neon-drink-card rounded-2xl grid grid-cols-1 lg:grid-cols-12 items-center overflow-hidden">
              <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 lg:p-10 order-2 lg:order-1">
                <div>
                  <p className="font-mono-tabular text-sm tracking-wider uppercase text-[#00F5FF]">
                    {t.home.pillar03Meta}
                  </p>
                  <h3 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                    <span className="font-mono-tabular text-[#00F5FF] mr-2.5">
                      {t.home.pillar03Index}
                    </span>
                    {t.home.pillar03Title}
                  </h3>
                  <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#D4DAE8]">
                    {t.home.pillar03Desc}
                  </p>

                  {/* English Premier League Highlight Card */}
                  <div className="mt-6 rounded-2xl border border-[#00F5FF]/25 bg-[#080C18]/80 p-5 sm:p-6 shadow-[0_0_28px_-14px_rgba(0,245,255,0.35)]">
                    <p className="font-display text-xl sm:text-2xl font-bold text-[#FFB000]">
                      {language === 'th' ? '⚽ พรีเมียร์ลีก อังกฤษ 🏆' : '⚽ English Premier League 🏆'}
                    </p>
                    <p className="mt-2.5 text-base sm:text-lg leading-relaxed text-[#E5E9F5]">
                      {language === 'th'
                        ? '🔥 การแข่งขันฟุตบอลลีกสูงสุดของประเทศอังกฤษ และเป็นหนึ่งในลีกฟุตบอลที่ได้รับความนิยมมากที่สุดในโลก 🌍 มีสโมสรชั้นนำเข้าร่วมแข่งขัน 20 ทีม 🏟️ โดยแต่ละทีมต้องลงสนามพบกันทั้งเหย้าและเยือน รวม 38 นัดต่อฤดูกาล 🍻✨'
                        : "🔥 England's top-tier football division and one of the most watched leagues in the world 🌍 featuring 20 elite clubs playing home and away across 38 matchdays per season 🏟️🍻"}
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-5 border-t border-white/[0.08]">
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 text-base font-semibold text-[#00F5FF] hover:text-[#7DF7FF] transition-colors"
                  >
                    <span>{t.nav.events}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Compact Mobile-Sized Football Banner with Tap/Click to Zoom */}
              <div className="lg:col-span-5 px-5 pt-6 pb-2 sm:px-8 lg:p-8 order-1 lg:order-2 flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPoster({
                      image: FOOTBALL_WATCH_PARTY_POSTER.image,
                      title:
                        language === 'th'
                          ? FOOTBALL_WATCH_PARTY_POSTER.titleTh
                          : FOOTBALL_WATCH_PARTY_POSTER.titleEn,
                      subtitle:
                        language === 'th'
                          ? '⚽ ชมสดทุกนัด ฟรี ได้ที่ LOFT BAR RAMA 5 · 📺 จอยักษ์กลางแจ้ง เชียร์มันส์ทุกแมตช์กับแก๊งเพื่อน 🍻'
                          : '⚽ Watch live Premier League matches free on our giant outdoor screen at LOFT BAR RAMA 5.',
                      frameClass: FOOTBALL_WATCH_PARTY_POSTER.frameClass,
                      aspect: 'landscape',
                    })
                  }
                  className="group/poster relative block w-full max-w-[360px] mx-auto overflow-hidden rounded-2xl border border-[#00F5FF]/40 bg-[#07070B] shadow-[0_18px_44px_-18px_rgba(0,0,0,0.95),0_0_28px_-12px_rgba(0,245,255,0.4)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#07070B]">
                    <SafeImage
                      src={FOOTBALL_WATCH_PARTY_POSTER.image}
                      alt={FOOTBALL_WATCH_PARTY_POSTER.alt}
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/poster:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#07070B]/85 px-3 py-1 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md transition-colors group-hover/poster:border-[#00F5FF] group-hover/poster:text-[#00F5FF]">
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>{language === 'th' ? 'กดซูมดูภาพใหญ่' : 'Tap to Zoom'}</span>
                    </div>
                  </div>
                </button>
                <p className="mt-2.5 text-xs sm:text-sm text-[#9BA5BC] text-center">
                  {language === 'th'
                    ? '🔍 แตะที่ภาพเพื่อซูมดูรายละเอียดขนาดเต็ม'
                    : '🔍 Tap image to zoom full screen'}
                </p>
              </div>
            </article>
          </NeonSectionReveal>
        </div>
      </section>

      <NeonDivider />

      {/* ================================================================
          03. CULINARY, FEATURED LIVE MENU & PRE-VISIT BUDGET PLANNING
         ================================================================ */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <NeonSectionReveal>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
              {/* Main Hero Poster: 5 เมนูเด็ด ประจำร้าน LOFT BAR RAMA 5 */}
              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPoster({
                      image: MAIN_SIGNATURE_POSTER.image,
                      title:
                        language === 'th'
                          ? MAIN_SIGNATURE_POSTER.titleTh
                          : MAIN_SIGNATURE_POSTER.titleEn,
                      subtitle:
                        language === 'th'
                          ? 'เอ็นข้อไก่ทอด ฿129 · ยำทะเลรวมมิตร ฿169 · ตำปูปลาร้า ฿79 · คอหมูย่าง ฿139 · ต้มยำหม้อไฟ ฿159'
                          : 'Fried Chicken Cartilage ฿129 · Mixed Seafood Salad ฿169 · Papaya Salad ฿79 · Grilled Pork Neck ฿139 · Tom Yum Hotpot ฿159',
                      frameClass: MAIN_SIGNATURE_POSTER.frameClass,
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-2xl border border-[#FF1493]/35 bg-[#090B14] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95),0_0_36px_-14px_rgba(255,20,147,0.38)] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF]"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#07070B]">
                    <SafeImage
                      src={MAIN_SIGNATURE_POSTER.image}
                      alt={MAIN_SIGNATURE_POSTER.alt}
                      className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:brightness-105 ${MAIN_SIGNATURE_POSTER.frameClass}`}
                    />
                    <div className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#07070B]/80 px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md transition-colors group-hover:border-[#00F5FF]/60 group-hover:text-[#00F5FF]">
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>{language === 'th' ? 'คลิกขยายโปสเตอร์' : 'Zoom Poster'}</span>
                    </div>
                  </div>
                </button>
              </div>

              {/* Section Copy & Planning Actions */}
              <div className="lg:col-span-7 flex flex-col justify-between py-1">
                <div>
                  <p className="text-sm sm:text-base font-semibold tracking-wider uppercase text-[#FFB000]">
                    {t.home.culinaryKicker}
                  </p>
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F6F0]">
                    {t.home.culinaryHeading}
                  </h2>
                  <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#D4DAE8]">
                    {t.home.culinaryDesc}
                  </p>

                  {/* Highlight Price Strip for the 5 Signature Dishes */}
                  <div className="mt-6 rounded-2xl border border-white/[0.1] bg-[#0B0E1A]/75 p-5 backdrop-blur-md">
                    <div className="flex items-center gap-2 text-base font-semibold text-[#F8F6F0]">
                      <UtensilsCrossed className="h-4 w-4 text-[#FFB000]" />
                      <span>
                        {language === 'th'
                          ? '5 เมนูเด็ด ประจำร้าน LOFT BAR RAMA 5'
                          : '5 Signature Plates at LOFT BAR RAMA 5'}
                      </span>
                    </div>
                    <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#C9D2E6]">
                      {language === 'th'
                        ? 'คัดสรรเมนูรสจัดจ้านยอดนิยมประจำร้าน ทั้งยำทะเลรวมมิตร ตำปูปลาร้า ต้มยำหม้อไฟ เอ็นข้อไก่ทอด และคอหมูย่าง ในราคาคุ้มค่าพร้อมเสิร์ฟร้อนทุกโต๊ะ'
                        : 'Our top crowd-favorite Thai & Isan plates — cooked fresh to order and priced for easy sharing with friends all night.'}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <ButtonLink to="/menu" variant="primary" size="lg">
                      <span>{t.home.culinaryMenuCta}</span>
                      <ArrowRight className="h-5 w-5" />
                    </ButtonLink>
                    <ButtonLink to="/budget" variant="cyan" size="lg">
                      <Calculator className="h-5 w-5" />
                      <span>{t.home.culinaryBudgetCta}</span>
                    </ButtonLink>
                  </div>
                </div>

                <p className="mt-8 border-t border-white/[0.08] pt-5 text-sm leading-relaxed text-[#9BA5BC]">
                  {t.home.culinaryComplianceNote}
                </p>
              </div>
            </div>
          </NeonSectionReveal>

          {/* Featured Kitchen Plates Showcase (4 Signature Dish Posters with Name, Price & Short Description) */}
          <NeonSectionReveal delayMs={100}>
            <div className="mt-14 pt-10 border-t border-white/[0.08]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold tracking-wider uppercase text-[#00F5FF]">
                    <UtensilsCrossed className="h-4 w-4 text-[#FFB000]" />
                    <span>
                      {language === 'th'
                        ? 'เมนูแนะนำจากครัว LOFT BAR'
                        : 'Featured Kitchen Plates'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                    {language === 'th'
                      ? 'จานเด็ดยอดนิยมประจำค่ำคืน'
                      : 'Nightly Kitchen Favorites'}
                  </h3>
                </div>
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 text-base font-semibold text-[#FFB000] hover:text-[#FFCA4D] transition-colors shrink-0"
                >
                  <span>{language === 'th' ? 'ดูเมนูอาหารทั้งหมด' : 'Explore Full Menu'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {SIGNATURE_KITCHEN_DISHES.map((dish) => {
                  const dishName = language === 'th' ? dish.nameTh : dish.nameEn;
                  const dishDesc = language === 'th' ? dish.descTh : dish.descEn;
                  return (
                    <article
                      key={dish.id}
                      className="group neon-menu-card flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPoster({
                            image: dish.image,
                            title: `${dishName} — ฿${dish.price.toLocaleString('th-TH')}`,
                            subtitle: dishDesc,
                            frameClass: dish.frameClass,
                          })
                        }
                        className="relative block aspect-[4/5] w-full overflow-hidden bg-[#07070B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF]"
                        aria-label={`${dishName} ฿${dish.price}`}
                      >
                        <SafeImage
                          src={dish.image}
                          alt={`${dish.nameTh} ราคา ${dish.price} บาท LOFT BAR RAMA 5`}
                          className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:brightness-105 ${dish.frameClass}`}
                        />
                        <div className="pointer-events-none absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#07070B]/75 text-[#F8F6F0] opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
                          <ZoomIn className="h-4 w-4" />
                        </div>
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-display text-xl font-bold leading-snug text-[#F8F6F0]">
                              {dishName}
                            </h4>
                            <span className="font-mono-tabular shrink-0 rounded-lg border border-[#FFB000]/40 bg-[#FFB000]/15 px-2.5 py-1 text-base font-extrabold text-[#FFB000]">
                              ฿{dish.price.toLocaleString('th-TH')}
                            </span>
                          </div>
                          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#D4DAE8]">
                            {dishDesc}
                          </p>
                        </div>

                        <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#00F5FF]">
                            {language === 'th' ? 'เมนูเด็ดประจำร้าน' : 'Signature Dish'}
                          </span>
                          <Link
                            to="/menu"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#FFB000] hover:text-[#FFCA4D] transition-colors"
                          >
                            <span>{language === 'th' ? 'ดูในเมนู' : 'View Menu'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </NeonSectionReveal>
        </div>
      </section>

      <NeonDivider />

      {/* ================================================================
          04. RAMA 5 LOCATION & VISIT READINESS
         ================================================================ */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <NeonSectionReveal>
            <Card variant="neon-promo" padded={false} className="p-7 sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="text-sm sm:text-base font-semibold tracking-wider uppercase text-[#00F5FF]">
                    {t.home.visitKicker}
                  </p>
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F6F0]">
                    {t.home.visitHeading}
                  </h2>
                  <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#D4DAE8] max-w-2xl">
                    {t.home.visitDesc}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <ExternalButtonLink
                      href={settings.google_maps_directions_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="primary"
                      size="lg"
                    >
                      <Compass className="h-5 w-5" />
                      <span>{t.home.visitDirectionsCta}</span>
                    </ExternalButtonLink>
                    <ButtonLink to="/contact" variant="cyan" size="lg">
                      {t.home.visitContactCta}
                    </ButtonLink>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-5 border-t border-white/[0.1] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
                  <div className="flex items-start gap-3.5">
                    <Clock className="h-6 w-6 text-[#FFB000] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-[#B7C0D4]">{t.home.visitHoursTitle}</p>
                      <p className="mt-1 font-mono-tabular text-base sm:text-lg font-semibold text-[#F8F6F0]">
                        {hours}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <MapPin className="h-6 w-6 text-[#00F5FF] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-[#B7C0D4]">{t.home.visitLocationTitle}</p>
                      <p className="mt-1 text-base leading-relaxed text-[#F8F6F0]">{address}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-1">
                    {settings.facebook_url && (
                      <a
                        href={settings.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#1877F2]/50 bg-[#1877F2]/18 px-4 py-2.5 text-sm sm:text-base font-semibold text-[#8DC5FF] hover:bg-[#1877F2]/30 hover:text-white transition-colors"
                      >
                        <Facebook className="h-4 w-4 text-[#3B96FF] shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'ติดตาม Facebook · LOFT BAR RAMA 5'
                            : 'Follow Facebook · LOFT BAR RAMA 5'}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" />
                      </a>
                    )}
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-fit items-center gap-2 text-sm sm:text-base font-semibold text-[#FF85D5] hover:text-white transition-colors"
                    >
                      <Instagram className="h-4 w-4 shrink-0" />
                      <span>{t.home.visitInstagramCta} · @loftbarrama5</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>
            </Card>
          </NeonSectionReveal>
        </div>
      </section>

      {/* Fullscreen Lightbox for Zone Photos & Signature Dish Posters */}
      {lightboxPoster && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPoster.title}
          onClick={() => setLightboxPoster(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05060B]/92 p-4 sm:p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0B0E1A] shadow-[0_30px_90px_rgba(0,0,0,0.95)] ${
              lightboxPoster.aspect === 'landscape' ? 'max-w-4xl' : 'max-w-lg'
            }`}
          >
            <button
              type="button"
              onClick={() => setLightboxPoster(null)}
              aria-label={language === 'th' ? 'ปิดภาพขยาย' : 'Close poster preview'}
              className="absolute top-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#07070B]/85 text-[#F8F6F0] hover:border-[#00F5FF] hover:text-[#00F5FF] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {lightboxPoster.aspect === 'landscape' ? (
              <div className="relative w-full max-h-[78vh] overflow-hidden bg-[#07070B] flex items-center justify-center">
                <SafeImage
                  src={lightboxPoster.image}
                  alt={lightboxPoster.title}
                  className="max-h-[78vh] w-full object-contain"
                />
              </div>
            ) : (
              <div className="relative aspect-[4/5] w-full max-h-[75vh] overflow-hidden bg-[#07070B]">
                <SafeImage
                  src={lightboxPoster.image}
                  alt={lightboxPoster.title}
                  className={`h-full w-full object-cover ${lightboxPoster.frameClass ?? 'object-center'}`}
                />
              </div>
            )}

            <div className="p-5 border-t border-white/10">
              <p className="font-display text-lg sm:text-xl font-bold text-[#F8F6F0]">
                {lightboxPoster.title}
              </p>
              {lightboxPoster.subtitle && (
                <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[#D4DAE8]">
                  {lightboxPoster.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
