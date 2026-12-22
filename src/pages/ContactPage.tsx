import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Clock,
  Compass,
  Copy,
  Facebook,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  Music2,
  Navigation,
  Phone,
  Tv,
  UtensilsCrossed,
  ZoomIn,
} from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { ButtonLink, ExternalButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ImageZoomModal } from '../components/ui/ImageZoomModal';

const CONTACT_MAP_POSTER_URL = '/assets/aistudio/image_93bf610d.png';

export function ContactPage() {
  const { language } = useLanguage();
  const { settings } = useSiteConfig();

  const [copiedAddress, setCopiedAddress] = useState(false);
  const [posterZoomed, setPosterZoomed] = useState(false);

  const address = language === 'th' ? settings.address_th : settings.address_en;
  const hours = language === 'th' ? settings.business_hours_th : settings.business_hours_en;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="bg-transparent py-12 lg:py-16 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Page Header */}
        <div className="border-b border-white/[0.1] pb-8">
          <p className="text-sm sm:text-base font-semibold tracking-wider text-[#00F5FF]">
            {language === 'th' ? 'พิกัดร้านและการเดินทาง' : 'Venue Location & Directions'}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F8F6F0]">
            {language === 'th' ? 'ติดต่อและแผนที่การเดินทาง' : 'Contact & Location'}
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg leading-relaxed text-[#E2E7F4]">
            {language === 'th'
              ? 'มาชิลล์กันได้ที่ LOFT BAR RAMA 5 บนถนนนครอินทร์ ย่านพระราม 5 นนทบุรี เปิดบริการทุกค่ำคืนพร้อมบรรยากาศ Camping Chill ดนตรีสด และจอใหญ่ชมฟุตบอล'
              : 'Visit LOFT BAR RAMA 5 on Nakhon In Road, Rama 5, Nonthaburi — open every evening for open-air Camping Chill dining, live music, and match nights.'}
          </p>
        </div>

        {/* Main 2-Column Content */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Official Venue Location & Map Poster */}
          <div className="lg:col-span-5 space-y-6">
            <Card
              variant="glass"
              padded={false}
              className="mx-auto max-w-[340px] sm:max-w-[420px] lg:max-w-none overflow-hidden border-[#FF1493]/35 shadow-[0_24px_56px_-20px_rgba(0,0,0,0.92),0_0_36px_-14px_rgba(255,20,147,0.38)]"
            >
              <button
                type="button"
                onClick={() => setPosterZoomed(true)}
                aria-label={language === 'th' ? 'ขยายภาพแผนที่ร้าน LOFT BAR RAMA 5' : 'Enlarge LOFT BAR RAMA 5 map poster'}
                className="group relative block aspect-[4/5] w-full overflow-hidden bg-[#090B14] text-left cursor-zoom-in"
              >
                <img
                  src={CONTACT_MAP_POSTER_URL}
                  alt={
                    language === 'th'
                      ? 'ภาพประกอบพิกัดและแผนที่การเดินทาง LOFT BAR RAMA 5 ถนนนครอินทร์ นนทบุรี'
                      : 'LOFT BAR RAMA 5 Location & Map Poster on Nakhon In Road, Nonthaburi'
                  }
                  decoding="async"
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                />
                <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#07070B]/85 backdrop-blur-md border border-white/25 px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#F8F6F0] group-hover:border-[#00F5FF]/70 group-hover:text-[#00F5FF] transition-all">
                  <ZoomIn className="h-4 w-4 text-[#00F5FF]" />
                  <span>{language === 'th' ? 'แตะซูมแผนที่' : 'Tap to Zoom'}</span>
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-white/[0.08] bg-[#0B0E1A]/90">
                <div className="flex items-center gap-2 text-base font-semibold text-[#FF85C8]">
                  <MapPin className="h-5 w-5 text-[#FF1493] shrink-0" />
                  <span>{language === 'th' ? 'พิกัด : Loftbar พระราม 5' : 'Pin: LOFT BAR Rama 5'}</span>
                </div>
                <a
                  href={settings.google_maps_directions_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-base font-semibold text-[#00F5FF] hover:underline"
                >
                  <span>{language === 'th' ? 'เปิดนำทาง Google Maps' : 'Open Google Maps'}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </Card>

            {/* Venue Zones Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-xl border border-[#FFB000]/25 bg-[#0C0F1C]/82 backdrop-blur-md p-4">
                <Flame className="h-6 w-6 text-[#FFB000]" />
                <p className="mt-2.5 text-base font-semibold text-[#F8F6F0]">
                  {language === 'th' ? 'โซน Camping Chill' : 'Camping Chill'}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#C4CCE0]">
                  {language === 'th' ? 'ลานกลางแจ้งลมเย็นสบาย' : 'Open-air night courtyard'}
                </p>
              </div>
              <div className="rounded-xl border border-[#FF1493]/30 bg-[#0C0F1C]/82 backdrop-blur-md p-4">
                <Music2 className="h-6 w-6 text-[#FF1493]" />
                <p className="mt-2.5 text-base font-semibold text-[#F8F6F0]">
                  {language === 'th' ? 'เวทีดนตรีสด' : 'Live Music Stage'}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#C4CCE0]">
                  {language === 'th' ? 'วงดนตรีสดบรรยากาศอบอุ่น' : 'Intimate nightly live bands'}
                </p>
              </div>
              <div className="rounded-xl border border-[#00BFFF]/30 bg-[#0C0F1C]/82 backdrop-blur-md p-4">
                <Tv className="h-6 w-6 text-[#00BFFF]" />
                <p className="mt-2.5 text-base font-semibold text-[#F8F6F0]">
                  {language === 'th' ? 'โซนจอใหญ่เชียร์บอล' : 'Match Screen'}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#C4CCE0]">
                  {language === 'th' ? 'คมชัดเต็มอารมณ์ทุกแมตช์' : 'Big-screen live matches'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Details + Interactive Google Maps */}
          <div className="lg:col-span-7 space-y-6">
            <Card variant="glass" className="p-6 sm:p-8 space-y-6 border-[#FF1493]/25">
              <div className="flex items-center gap-4">
                <img
                  src={LOFT_BRAND_IMAGES.logo}
                  alt="LOFT BAR RAMA 5 Logo"
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-[#00F5FF]/40 shadow-[0_0_22px_rgba(255,20,147,0.45)]"
                />
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign">
                    {settings.brand_name}
                  </p>
                  <p className="mt-1.5 text-base text-[#D4DAE8]">
                    {language === 'th'
                      ? '⛺ Camping Chill · 🎸 ดนตรีสด · ⚽ เชียร์ฟุตบอลจอยักษ์'
                      : '⛺ Camping Chill · 🎸 Live Music · ⚽ Football Viewing'}
                  </p>
                </div>
              </div>

              <div className="space-y-6 border-t border-white/[0.08] pt-6">
                {/* Address */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FF1493]/15 border border-[#FF1493]/35 text-[#FF6EC7]">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#B7C0D4]">
                      {language === 'th' ? 'ที่อยู่ร้าน' : 'Address'}
                    </p>
                    <p className="mt-1 text-base sm:text-lg leading-relaxed font-medium text-[#F8F6F0]">
                      {address}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopyAddress()}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-base font-medium text-[#00F5FF] hover:text-[#7DF2FF] cursor-pointer"
                    >
                      {copiedAddress ? (
                        <>
                          <Check className="h-4 w-4 text-[#39FF14]" />
                          <span className="text-[#39FF14]">
                            {language === 'th' ? 'คัดลอกที่อยู่แล้ว' : 'Address copied'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>{language === 'th' ? 'คัดลอกที่อยู่' : 'Copy address'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Opening Hours */}
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFB000]/15 border border-[#FFB000]/35 text-[#FFB000]">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#B7C0D4]">
                      {language === 'th' ? 'เวลาเปิดให้บริการ' : 'Opening Hours'}
                    </p>
                    <p className="mt-1 font-mono-tabular text-lg sm:text-xl font-semibold text-[#F8F6F0]">
                      {hours}
                    </p>
                  </div>
                </div>

                {/* Optional Phone */}
                {settings.phone_number.trim() && (
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#39FF14]/15 border border-[#39FF14]/35 text-[#39FF14]">
                      <Phone className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#B7C0D4]">
                        {language === 'th' ? 'โทรศัพท์ติดต่อ' : 'Phone'}
                      </p>
                      <a
                        href={`tel:${settings.phone_number.replace(/\s+/g, '')}`}
                        className="mt-1 inline-block font-mono-tabular text-lg sm:text-xl font-semibold text-[#39FF14] hover:underline"
                      >
                        {settings.phone_number}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Primary Contact & Navigation Buttons */}
              <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
                <ExternalButtonLink
                  href={settings.google_maps_directions_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  size="lg"
                >
                  <Compass className="h-5 w-5" />
                  <span>{language === 'th' ? 'นำทาง Google Maps' : 'Get Directions'}</span>
                </ExternalButtonLink>

                <ButtonLink to="/menu" variant="cyan" size="lg">
                  <UtensilsCrossed className="h-5 w-5" />
                  <span>{language === 'th' ? 'ดูเมนูอาหาร & เครื่องดื่ม' : 'View Menu'}</span>
                </ButtonLink>

                {settings.facebook_url.trim() && (
                  <ExternalButtonLink
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="lg"
                    className="max-w-full whitespace-normal sm:whitespace-nowrap text-left sm:text-center px-4 sm:px-7 !border-[#1877F2]/50 !bg-[#1877F2]/16 hover:!bg-[#1877F2]/28 !text-[#8DC5FF]"
                  >
                    <Facebook className="h-5 w-5 shrink-0 text-[#3B96FF]" />
                    <span>
                      {language === 'th'
                        ? 'ติดตาม Facebook · LOFT BAR RAMA 5'
                        : 'Follow Facebook · LOFT BAR RAMA 5'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </ExternalButtonLink>
                )}

                <ExternalButtonLink
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="lg"
                  className="max-w-full whitespace-normal sm:whitespace-nowrap text-left sm:text-center px-4 sm:px-7 !border-[#FF1493]/50 !bg-[#FF1493]/16 hover:!bg-[#FF1493]/28 !text-[#FF9BD9]"
                >
                  <Instagram className="h-5 w-5 shrink-0 text-[#FF6EC7]" />
                  <span>
                    {language === 'th'
                      ? 'ติดตาม Instagram · @loftbarrama5'
                      : 'Follow Instagram · @loftbarrama5'}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </ExternalButtonLink>

                {settings.line_oa_url.trim() && (
                  <ExternalButtonLink
                    href={settings.line_oa_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="lg"
                    className="max-w-full whitespace-normal sm:whitespace-nowrap text-left sm:text-center px-4 sm:px-7 !border-[#06C755]/50 !bg-[#06C755]/16 hover:!bg-[#06C755]/28 !text-[#7CFFA8]"
                  >
                    <MessageCircle className="h-5 w-5 shrink-0 text-[#39FF14]" />
                    <span>
                      {language === 'th' ? 'ติดตาม LINE Official' : 'Follow LINE Official'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </ExternalButtonLink>
                )}
              </div>
            </Card>

            {/* Interactive Google Maps Embed */}
            <Card
              variant="glass"
              padded={false}
              className="overflow-hidden border-[#00F5FF]/30 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9),0_0_32px_-12px_rgba(0,245,255,0.28)]"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-[#0B0E1A]/85">
                <div className="flex items-center gap-2 text-base font-semibold text-[#F8F6F0]">
                  <Navigation className="h-5 w-5 text-[#00F5FF]" />
                  <span>{language === 'th' ? 'แผนที่ Google Maps' : 'Interactive Google Map'}</span>
                </div>
                <span className="text-sm text-[#B7C0D4]">
                  {language === 'th' ? 'ถนนนครอินทร์ · พระราม 5' : 'Nakhon In Rd · Rama 5'}
                </span>
              </div>
              <div className="relative w-full h-[340px] sm:h-[380px] bg-[#0A0D18]">
                <iframe
                  title={
                    language === 'th'
                      ? 'แผนที่การเดินทางไปร้าน LOFT BAR RAMA 5'
                      : 'LOFT BAR RAMA 5 Google Map'
                  }
                  src={settings.google_maps_embed_url}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0"
                />
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Interactive Zoom Modal for Map Poster */}
      <ImageZoomModal
        item={
          posterZoomed
            ? {
                src: CONTACT_MAP_POSTER_URL,
                title:
                  language === 'th'
                    ? 'พิกัดและแผนที่การเดินทาง LOFT BAR RAMA 5'
                    : 'LOFT BAR RAMA 5 Location & Map Poster',
                subtitle: address,
              }
            : null
        }
        onClose={() => setPosterZoomed(false)}
      />
    </div>
  );
}
