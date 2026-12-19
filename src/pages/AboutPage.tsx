import React from 'react';
import {
  Calculator,
  Compass,
  MapPin,
  Music2,
  Sparkles,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SafeImage } from '../components/ui/SafeImage';

export function AboutPage() {
  const { language } = useLanguage();
  const { settings } = useSiteConfig();

  const address = language === 'th' ? settings.address_th : settings.address_en;
  const hours = language === 'th' ? settings.business_hours_th : settings.business_hours_en;

  const highlights = [
    {
      id: 'atmosphere',
      icon: Music2,
      iconColor: 'text-[#FF6EC7]',
      borderClass: 'border-[#FF1493]/35',
      glowBg: 'bg-[#FF1493]/15',
      image: LOFT_BRAND_IMAGES.liveMusic,
      imageAlt:
        language === 'th'
          ? 'บรรยากาศดนตรีสดและโซนเชียร์บอล LOFT BAR พระราม 5'
          : 'Live music and match viewing atmosphere at LOFT BAR Rama 5',
      title:
        language === 'th'
          ? '🎶 บรรยากาศ & ความบันเทิง'
          : '🎶 Atmosphere & Entertainment',
      body:
        language === 'th'
          ? 'ร้านตกแต่งสไตล์ลอฟท์ที่นั่งสบาย ช่วงเย็นบรรยากาศชิลล์สุดๆ มีดนตรีสดให้ฟังเพลินๆ และยังมีจอให้ดูบอลเชียร์ทีมโปรดกันได้แบบมันส์ๆ'
          : 'Comfortable loft-style open-air seating that feels effortlessly chill in the evening, complete with live music every night and big screens for cheering your favorite football team.',
    },
    {
      id: 'drinks',
      icon: Wine,
      iconColor: 'text-[#00F5FF]',
      borderClass: 'border-[#00F5FF]/35',
      glowBg: 'bg-[#00F5FF]/15',
      image: LOFT_BRAND_IMAGES.campingChill,
      imageAlt:
        language === 'th'
          ? 'เครื่องดื่มและโปรโมชันสุดคุ้ม LOFT BAR พระราม 5'
          : 'Value drinks and promotions at LOFT BAR Rama 5',
      title:
        language === 'th'
          ? '🥃 เครื่องดื่ม & โปรโมชันสุดคุ้ม'
          : '🥃 Drinks & Great-Value Promotions',
      body:
        language === 'th'
          ? 'ที่นี่ขึ้นชื่อเรื่องความคุ้ม! ทั้งเซ็ต แสงโสม และ รีเจนซี่ พร้อมมิกเซอร์จัดเต็ม ในราคาที่จับต้องได้ หรือสายเบียร์ก็มีเบียร์เย็นๆ ทั้งลีโอ ช้าง สิงห์ และบัดไวเซอร์ให้เลือกดื่มกันยาวๆ'
          : 'Known for great value — including SangSom and Regency sets with full mixers at friendly prices, plus ice-cold Leo, Chang, Singha, and Budweiser beers to enjoy all night long.',
    },
    {
      id: 'food',
      icon: UtensilsCrossed,
      iconColor: 'text-[#FFB000]',
      borderClass: 'border-[#FFB000]/35',
      glowBg: 'bg-[#FFB000]/15',
      image: LOFT_BRAND_IMAGES.culinaryTable,
      imageAlt:
        language === 'th'
          ? 'กับแกล้มและเมนูอาหารไทย-อีสาน LOFT BAR พระราม 5'
          : 'Thai-Isan dishes and bar bites at LOFT BAR Rama 5',
      title:
        language === 'th'
          ? '🍲 กับแกล้ม & เมนูอาหาร'
          : '🍲 Bar Bites & Thai-Isan Kitchen',
      body:
        language === 'th'
          ? 'อาหารที่นี่รสชาติจัดจ้านถึงเครื่อง โดยเฉพาะเมนูไทย-อีสานและต้มยำ รวมถึงเมนูอาหารจานเดียวที่สั่งมากินรองท้องหรือกินเป็นกับแกล้มก็เข้ากันได้ดี'
          : 'Bold, full-flavored Thai and Isan dishes — especially spicy Tom Yum and classic sharing plates — alongside freshly cooked single-plate meals perfect for dinner or bar bites.',
    },
  ];

  return (
    <div className="bg-transparent py-12 lg:py-16 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10 space-y-12">
        {/* Page Header */}
        <div className="border-b border-white/[0.1] pb-8">
          <p className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold tracking-wider text-[#00F5FF]">
            <Sparkles className="h-4 w-4 text-[#FF6EC7]" />
            <span>{language === 'th' ? 'เกี่ยวกับ LOFT BAR พระราม 5' : 'ABOUT LOFT BAR RAMA 5'}</span>
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F8F6F0] leading-tight">
            {language === 'th'
              ? 'ชี้เป้าร้านนั่งชิลล์ย่านพระราม 5! บรรยากาศดี เพลงเพราะ ดื่มคุ้ม กินฟินที่ "LOFT BAR พระราม 5" 🍻✨'
              : 'Discover Rama 5’s Favorite Chill Hangout — Great Vibes, Live Music, Value Drinks & Bold Thai Food at "LOFT BAR Rama 5" 🍻✨'}
          </h1>
          <p className="mt-5 max-w-4xl text-base sm:text-lg lg:text-xl leading-relaxed text-[#E2E7F4]">
            {language === 'th'
              ? 'ใครกำลังมองหาแหล่งแฮงก์เอาต์หลังเลิกงาน หรือที่นัดรวมตัวกับแก๊งเพื่อนแถวพระราม 5 แนะนำที่นี่เลยครับ LOFT BAR (ลอฟท์บาร์) ร้านนั่งชิลล์บรรยากาศดีมีสไตล์ จะมาสายปาร์ตี้ก็สนุก จะมาสายชิลล์ก็ลงตัว'
              : 'Looking for an after-work hangout or a stylish gathering spot with friends around Rama 5? Welcome to LOFT BAR — whether you are in the mood for a lively party night or a laid-back evening chill, everything fits right here.'}
          </p>
        </div>

        {/* Hero Feature Showcase */}
        <Card
          variant="glass"
          padded={false}
          className="overflow-hidden border-[#FF1493]/30 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.92)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] bg-[#090B14]">
              <SafeImage
                src={LOFT_BRAND_IMAGES.hero}
                alt={
                  language === 'th'
                    ? 'บรรยากาศร้าน LOFT BAR พระราม 5 ยามค่ำคืน'
                    : 'LOFT BAR Rama 5 evening atmosphere'
                }
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#07070B]/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0B0E1A]/85"
              />
            </div>

            <div className="lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center space-y-5 bg-[#0B0E1A]/75">
              <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign">
                {settings.brand_name}
              </p>
              <p className="text-base sm:text-lg leading-relaxed text-[#E2E7F4]">
                {language === 'th'
                  ? 'ลานนั่งชิลล์สไตล์ลอฟท์ & แคมป์ปิ้งบนถนนนครอินทร์ ย่านพระราม 5 ที่รวมครบทั้งวงดนตรีสด จอใหญ่เชียร์บอล เครื่องดื่มราคาคุ้มค่า และอาหารไทย-อีสานรสจัดจ้านในบรรยากาศเป็นกันเอง'
                  : 'An open-air Loft & Camping Chill venue on Nakhon In Road, Rama 5 — bringing together nightly live bands, big-screen football viewing, great-value drinks, and bold Thai-Isan dishes.'}
              </p>
              <div className="space-y-2 border-t border-white/[0.1] pt-4 text-base text-[#D4DAE8]">
                <p className="flex items-start gap-2.5">
                  <MapPin className="h-5 w-5 text-[#FF6EC7] shrink-0 mt-0.5" />
                  <span>{address}</span>
                </p>
                <p className="font-mono-tabular text-base font-semibold text-[#FFB000] pl-7">
                  {hours}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* 3 Core Highlights Grid */}
        <section aria-label={language === 'th' ? 'จุดเด่นของร้าน LOFT BAR พระราม 5' : 'LOFT BAR Rama 5 Highlights'}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.id}
                  variant="glass"
                  padded={false}
                  className={`overflow-hidden flex flex-col ${item.borderClass}`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0D18]">
                    <SafeImage
                      src={item.image}
                      alt={item.imageAlt}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A0D18] via-transparent to-transparent"
                    />
                    <div
                      className={`absolute bottom-3 left-4 inline-flex h-11 w-11 items-center justify-center rounded-xl backdrop-blur-md border border-white/15 ${item.glowBg} ${item.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8F6F0]">
                      {item.title}
                    </h2>
                    <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#D4DAE8]">
                      {item.body}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Closing Check-In Invitation Card */}
        <Card
          variant="neon-promo"
          className="p-7 sm:p-10 text-center space-y-6 border-[#00F5FF]/35"
        >
          <p className="mx-auto max-w-3xl text-lg sm:text-xl lg:text-2xl font-medium leading-relaxed text-[#F8F6F0]">
            {language === 'th'
              ? 'ใครอยู่โซนพระราม 5 หรือผ่านไปแถวนั้น ลองแวะไปเช็กอินกันได้นะครับ บรรยากาศดี อาหารอร่อย ราคาสบายกระเป๋า ตอบโจทย์สายแฮงก์เอาต์แน่นอน!'
              : 'If you are around the Rama 5 area or passing by, drop in and check in with us! Great atmosphere, delicious food, and friendly prices made for unforgettable hangout nights.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <ButtonLink to="/menu" variant="neon" size="lg">
              <UtensilsCrossed className="h-5 w-5" />
              <span>{language === 'th' ? 'ดูเมนูอาหาร & เครื่องดื่ม' : 'Explore Menu'}</span>
            </ButtonLink>
            <ButtonLink to="/budget" variant="cyan" size="lg">
              <Calculator className="h-5 w-5" />
              <span>{language === 'th' ? 'คำนวณงบก่อนมา' : 'Budget Calculator'}</span>
            </ButtonLink>
            <ButtonLink to="/contact" variant="primary" size="lg">
              <Compass className="h-5 w-5" />
              <span>{language === 'th' ? 'ติดต่อและแผนที่การเดินทาง' : 'Contact & Map'}</span>
            </ButtonLink>
          </div>
        </Card>
      </div>
    </div>
  );
}
