import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Link2,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useSessionAuth } from '../context/SessionAuthContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ImageZoomModal } from '../components/ui/ImageZoomModal';
import { SafeImage } from '../components/ui/SafeImage';
import {
  deleteLocalMediaUri,
  LOCAL_MEDIA_PREFIX,
  resolveMediaUri,
  saveLocalMediaFile,
} from '../utils/localMediaStore';

type GalleryCategoryId =
  | 'all'
  | 'atmosphere'
  | 'food'
  | 'promotions'
  | 'events'
  | 'sports_music'
  | 'videos';

interface NeonTabStyle {
  activeBg: string;
  activeBorder: string;
  activeText: string;
  activeShadow: string;
  inactiveBorder: string;
  inactiveText: string;
  dotBg: string;
  badgeBg: string;
  cardHoverBorder: string;
}

interface GalleryCategoryConfig {
  id: GalleryCategoryId;
  labelTh: string;
  labelEn: string;
  style: NeonTabStyle;
}

interface GalleryPhotoItem {
  id: string;
  src: string;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  subtitleEn: string;
  category: Exclude<GalleryCategoryId, 'all' | 'videos'>;
  isCustom?: boolean;
}

interface GalleryVideoItem {
  id: string;
  title: string;
  url: string;
  sourceType: 'youtube' | 'vimeo' | 'direct' | 'local';
  embedUrl?: string;
  addedAt: string;
}

interface PhotoTextOverride {
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  subtitleEn: string;
  category?: Exclude<GalleryCategoryId, 'all' | 'videos'>;
}

const VIDEO_STORAGE_KEY = 'loftbar_gallery_videos_v1';
const LEGACY_CUSTOM_PHOTOS_KEYS = ['loftbar_gallery_custom_photos_v1'];
const CUSTOM_PHOTOS_STORAGE_KEY = 'loftbar_gallery_custom_photos_v2';
const PHOTO_EDITS_STORAGE_KEY = 'loftbar_gallery_photo_edits_v1';

const GALLERY_CATEGORIES: GalleryCategoryConfig[] = [
  {
    id: 'all',
    labelTh: 'ทั้งหมด',
    labelEn: 'All Media',
    style: {
      activeBg: 'bg-gradient-to-r from-[#FF2E93]/25 via-[#A56BFF]/25 to-[#35E8FF]/25',
      activeBorder: 'border-[#FF6EC7]',
      activeText: 'text-[#F4F1EA]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(255,46,147,0.75)]',
      inactiveBorder: 'border-white/15 hover:border-[#FF6EC7]/65',
      inactiveText: 'text-[#D7DDF0]',
      dotBg: 'bg-gradient-to-r from-[#FF2E93] to-[#35E8FF] shadow-[0_0_8px_#FF2E93]',
      badgeBg: 'bg-[#FF2E93] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#FF6EC7]/70',
    },
  },
  {
    id: 'atmosphere',
    labelTh: 'บรรยากาศร้าน',
    labelEn: 'Atmosphere & Vibe',
    style: {
      activeBg: 'bg-[#35E8FF]/20',
      activeBorder: 'border-[#35E8FF]',
      activeText: 'text-[#7DF2FF]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(53,232,255,0.75)]',
      inactiveBorder: 'border-[#35E8FF]/30 hover:border-[#35E8FF]/80',
      inactiveText: 'text-[#A8F6FF]',
      dotBg: 'bg-[#35E8FF] shadow-[0_0_10px_#35E8FF]',
      badgeBg: 'bg-[#35E8FF] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#35E8FF]/75',
    },
  },
  {
    id: 'food',
    labelTh: 'อาหาร & เครื่องดื่ม',
    labelEn: 'Food & Drinks',
    style: {
      activeBg: 'bg-[#F4C76A]/20',
      activeBorder: 'border-[#F4C76A]',
      activeText: 'text-[#FCE0A6]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(244,199,106,0.72)]',
      inactiveBorder: 'border-[#F4C76A]/30 hover:border-[#F4C76A]/80',
      inactiveText: 'text-[#F8DC9F]',
      dotBg: 'bg-[#F4C76A] shadow-[0_0_10px_#F4C76A]',
      badgeBg: 'bg-[#F4C76A] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#F4C76A]/75',
    },
  },
  {
    id: 'promotions',
    labelTh: 'โปรโมชั่นพิเศษ',
    labelEn: 'Promotions',
    style: {
      activeBg: 'bg-[#FF2E93]/20',
      activeBorder: 'border-[#FF2E93]',
      activeText: 'text-[#FF85C8]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(255,46,147,0.75)]',
      inactiveBorder: 'border-[#FF2E93]/30 hover:border-[#FF2E93]/80',
      inactiveText: 'text-[#FFB3DD]',
      dotBg: 'bg-[#FF2E93] shadow-[0_0_10px_#FF2E93]',
      badgeBg: 'bg-[#FF2E93] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#FF2E93]/75',
    },
  },
  {
    id: 'events',
    labelTh: 'อีเวนต์ & เกมส์ปาร์ตี้',
    labelEn: 'Events & Party Games',
    style: {
      activeBg: 'bg-[#A56BFF]/22',
      activeBorder: 'border-[#A56BFF]',
      activeText: 'text-[#CFAFFF]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(165,107,255,0.75)]',
      inactiveBorder: 'border-[#A56BFF]/30 hover:border-[#A56BFF]/80',
      inactiveText: 'text-[#D9C2FF]',
      dotBg: 'bg-[#A56BFF] shadow-[0_0_10px_#A56BFF]',
      badgeBg: 'bg-[#A56BFF] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#A56BFF]/75',
    },
  },
  {
    id: 'sports_music',
    labelTh: 'ดนตรีสด & เชียร์บอล',
    labelEn: 'Live Music & Football',
    style: {
      activeBg: 'bg-[#35D99A]/20',
      activeBorder: 'border-[#35D99A]',
      activeText: 'text-[#84F3C8]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(53,217,154,0.72)]',
      inactiveBorder: 'border-[#35D99A]/30 hover:border-[#35D99A]/80',
      inactiveText: 'text-[#A2F5D5]',
      dotBg: 'bg-[#35D99A] shadow-[0_0_10px_#35D99A]',
      badgeBg: 'bg-[#35D99A] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#35D99A]/75',
    },
  },
  {
    id: 'videos',
    labelTh: 'ไฟล์วิดีโอ',
    labelEn: 'Video Files',
    style: {
      activeBg: 'bg-[#FF5577]/22',
      activeBorder: 'border-[#FF5577]',
      activeText: 'text-[#FF9EB2]',
      activeShadow: 'shadow-[0_0_22px_-4px_rgba(255,85,119,0.75)]',
      inactiveBorder: 'border-[#FF5577]/35 hover:border-[#FF5577]/85',
      inactiveText: 'text-[#FFB5C4]',
      dotBg: 'bg-[#FF5577] shadow-[0_0_10px_#FF5577]',
      badgeBg: 'bg-[#FF5577] text-[#080B14]',
      cardHoverBorder: 'hover:border-[#FF5577]/75',
    },
  },
];

const GALLERY_PHOTOS: GalleryPhotoItem[] = [
  {
    id: 'loft-gallery-01',
    src: '/assets/aistudio/1_55e17565.jpg',
    titleTh: 'Happy Hour & โปรโมชั่นสุดคุ้ม LOFT BAR RAMA 5',
    titleEn: 'Happy Hour & Special Promotions (18:00 – 24:00)',
    subtitleTh: 'โปรเบียร์ 3 ขวด / 5 ขวด โปรวันเกิดลด 10% พร้อมดนตรีสดและอาหารอร่อยทุกคืน 18:00 น. เป็นต้นไป',
    subtitleEn: 'Beer bottle promos, 10% birthday discount, loyalty rewards, live music & food daily from 18:00.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-02',
    src: '/assets/aistudio/2_a433b547.jpg',
    titleTh: 'เชียร์มันส์! ฟุตบอลโลก 2026 ชมสดทุกนัดฟรี',
    titleEn: 'FIFA World Cup 2026 Live Watch Party',
    subtitleTh: 'ชมสดจอยักษ์ทุกแมตช์ฟรี พร้อมโปรเครื่องดื่มและอาหารอร่อย จอยกับเพื่อนมันส์กว่า!',
    subtitleEn: 'Watch every FIFA World Cup 2026 match live on the giant screen with drink promos and great food.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-03',
    src: '/assets/aistudio/3_f3cad66a.jpg',
    titleTh: 'เชียร์บอลจอยักษ์ & กับแกล้มรสเด็ด ทุกวัน ณ LOFT BAR',
    titleEn: 'Giant Screen Football & Signature Thai Dishes',
    subtitleTh: 'จอยักษ์เต็มตา เสียงเชียร์เต็มร้าน คู่กับต้มยำรสเข้มข้น อาหารจานเด็ด และเบียร์เย็นฉ่ำตลอดเกม',
    subtitleEn: 'Giant screen atmosphere paired with bold Tom Yum, signature Thai dishes, and ice-cold beer.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-04',
    src: '/assets/aistudio/4_c2aa11fb.jpg',
    titleTh: 'Drink Tonight, Cheers Always — โปรจัดเต็มทุกคืน',
    titleEn: 'Drink Tonight, Cheers Always — Nightly Promos',
    subtitleTh: 'ร้านนั่งชิลล์บรรยากาศพรีเมียม ดนตรีสดทุกคืน เครื่องดื่มคัดสรร และสิทธิพิเศษสมาชิกมากมาย',
    subtitleEn: 'Chill premium atmosphere, nightly live music, curated drinks, and exclusive member deals.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-05',
    src: '/assets/aistudio/5_37895682.jpg',
    titleTh: 'เลิกงานแล้วไปไหน? มาปล่อยจอยกันที่ Loft Bar พระราม 5',
    titleEn: 'After-Work Chill Out at LOFT BAR RAMA 5',
    subtitleTh: 'บรรยากาศสุดชิลสไตล์ลอฟท์ ดนตรีสดฟังสบาย อาหารจัดเต็ม เปิดบริการทุกวัน 18.00 – 00.00 น.',
    subtitleEn: 'Unwind after work with loft vibes, acoustic live music, spicy bar bites, and warm hospitality.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-06',
    src: '/assets/aistudio/6_399bdedd.jpg',
    titleTh: 'NIGHT PARTY — Special Performance ค่ำคืนสุดมันส์',
    titleEn: 'NIGHT PARTY — Special Performance',
    subtitleTh: 'ปาร์ตี้กลางคืนสุดพิเศษพร้อมดนตรีและเครื่องดื่มเย็นฉ่ำ ณ LOFT BAR RAMA 5',
    subtitleEn: 'Your night starts here — special party performance and ice-cold drinks at LOFT BAR RAMA 5.',
    category: 'events',
  },
  {
    id: 'loft-gallery-07',
    src: '/assets/aistudio/7_4dd0df4d.jpg',
    titleTh: 'NIGHT PARTY — Neon Stage Edition',
    titleEn: 'NIGHT PARTY — Neon Stage Edition',
    subtitleTh: 'จัดเต็มแสงสีเสียงและโชว์สุดพิเศษตลอดคืน เริ่มต้นค่ำคืนความสนุกได้ที่ LOFT BAR RAMA 5',
    subtitleEn: 'Electric neon lights, live entertainment, and unforgettable party nights at LOFT BAR RAMA 5.',
    category: 'events',
  },
  {
    id: 'loft-gallery-08',
    src: '/assets/aistudio/8_0a9aa12f.jpg',
    titleTh: "ขอแสดงความยินดีกับ 'เนเน่ รอยัล' แชมป์ America's Got Talent 2026",
    titleEn: "Congratulations to Nene Royal — America's Got Talent 2026 Winner",
    subtitleTh: 'LOFT BAR RAMA 5 ร่วมแสดงความยินดีกับสาวน้อยคนไทยผู้คว้าความสำเร็จบนเวทีระดับโลก #AGT2026',
    subtitleEn: 'LOFT BAR RAMA 5 celebrates Thai talent Nene Royal winning on the global stage #AGT2026.',
    category: 'events',
  },
  {
    id: 'loft-gallery-09',
    src: '/assets/aistudio/9_76a57b43.jpg',
    titleTh: 'มาสร้างความทรงจำด้วยกันที่ LOFT BAR RAMA 5',
    titleEn: 'Good Friends, Great Memories at LOFT BAR RAMA 5',
    subtitleTh: 'อาหารอร่อย ดนตรีเพราะๆ เพื่อนดีๆ บรรยากาศเป็นกันเอง พร้อมมุมถ่ายรูปสวยๆ ทุกค่ำคืน',
    subtitleEn: 'Delicious dishes, great live music, friendly vibes, and photogenic corners every night.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-10',
    src: '/assets/aistudio/10_111ea3eb.jpg',
    titleTh: 'นัดพบรวมชาวแก๊งค์ ชิลได้ ดื่มดี มีดนตรีสด',
    titleEn: 'Live Music & Big-Screen Football Gathering',
    subtitleTh: 'เบียร์และเครื่องดื่มหลากหลาย อาหารไทย-อีสานรสเด็ด ดนตรีสดทุกค่ำคืน พร้อมจอใหญ่ดูบอลสด',
    subtitleEn: 'Live bands every night, big-screen football, cold drinks, and quick Thai-Isan dishes.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-11',
    src: '/assets/aistudio/11_d30802d1.jpg',
    titleTh: 'รวมเบียร์เย็นจัดเต็มทุกแบรนด์ดัง',
    titleEn: 'Full Ice-Cold Beer Lineup at LOFT BAR RAMA 5',
    subtitleTh: 'ครบทุกสายดื่มทั้ง LEO, Chang, Singha, Chang Cold Brew และ Budweiser เสิร์ฟคู่กับแกล้มร้อนๆ',
    subtitleEn: 'LEO, Chang, Singha, Chang Cold Brew, and Budweiser served ice-cold with bar bites.',
    category: 'food',
  },
  {
    id: 'loft-gallery-12',
    src: '/assets/aistudio/12_425e8151.jpg',
    titleTh: 'โปรวันเกิดจัดเต็ม 3 ความคุ้ม ตลอดเดือนเกิด',
    titleEn: 'Birthday Party Special — 3 Exclusive Perks',
    subtitleTh: 'ลดค่าอาหาร 10% ทุกเมนูไม่มีขั้นต่ำ เปิดขวดฟรีมิกเซอร์ 5 อย่าง หรือซื้อเบียร์ 5 ขวดฟรีน้ำแข็ง 1 ถัง',
    subtitleEn: '10% off all food with no minimum, 5 free mixers with bottle opening, or free ice bucket with 5 beers.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-13',
    src: '/assets/aistudio/13_1defa80a.jpg',
    titleTh: 'เปิดขายแล้ว! Monster Energy Drink เพียง 55 บาท',
    titleEn: 'Monster Energy Drink Now Available — 55 THB',
    subtitleTh: 'มีครบทั้งสีดำและสีขาว Ultra เติมความสดชื่นเพิ่มพลังระหว่างค่ำคืนแห่งความสนุก',
    subtitleEn: 'Both Classic Black and Ultra White Monster Energy available ice-cold for only 55 THB.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-14',
    src: '/assets/aistudio/14_27a87792.jpg',
    titleTh: 'รวมเมนูยอดฮิต & กับแกล้มรสแซ่บ LOFT BAR RAMA 5',
    titleEn: 'Signature Bar Bites & Spicy Thai Dishes',
    subtitleTh: 'ต้มยำหม้อไฟ กุ้งแช่น้ำปลา เฟรนช์ฟรายส์ เอ็นไก่ทอด และยำทะเลรสจี๊ด เสิร์ฟคู่เครื่องดื่มเย็นๆ',
    subtitleEn: 'Hot pot Tom Yum, raw shrimp in fish sauce, crispy fries, and spicy seafood salad.',
    category: 'food',
  },
  {
    id: 'loft-gallery-15',
    src: '/assets/aistudio/15_16fe0a2a.jpg',
    titleTh: 'ชิลๆ ที่ LOFT BAR RAMA 5 เพื่อนดี ดนตรีเพราะ',
    titleEn: 'Chill Nights at LOFT BAR RAMA 5',
    subtitleTh: 'ครบทั้งดนตรีสด ฟุตบอลจอใหญ่ อาหารอร่อยสไตล์บาร์ และเครื่องดื่มเย็นฉ่ำ เปิด 18:00 – 00:00 น.',
    subtitleEn: 'Great friends, live music, giant football screen, bar bites, and chilled drinks daily 18:00 – 00:00.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-16',
    src: '/assets/aistudio/16_b00313b8.jpg',
    titleTh: 'สูตรลับ S99 Special Blended Spirits เริ่มต้น 390.-',
    titleEn: 'S99 Special Blended Spirits Promo — From 390 THB',
    subtitleTh: 'นุ่ม ลื่น ไม่บาดคอ หอมหวานดื่มง่าย พิเศษสุด 499 บาทพร้อมน้ำแข็ง โซดา โค้ก สไปร์ท',
    subtitleEn: 'Smooth Thai blended spirits starting at 390 THB, or 499 THB complete with ice and mixers.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-17',
    src: '/assets/aistudio/17_880b3fe8.jpg',
    titleTh: '4 เมนูเด็ดเติมความฟิน เริ่มต้นเพียง 129.-',
    titleEn: '4 Signature Must-Try Dishes Starting at 129 THB',
    subtitleTh: 'ต้มยำหม้อไฟ 159.-, เนื้อแช่ 199.-, กากหมูผัดพริกเผาเม็ดมะม่วง 129.- และขลุ่ยปู 139.-',
    subtitleEn: 'Tom Yum Hot Pot 159.-, Marinated Beef 199.-, Crispy Pork Crackling 129.-, and Crab Rolls 139.-.',
    category: 'food',
  },
  {
    id: 'loft-gallery-18',
    src: '/assets/aistudio/18_ebe58e99.jpg',
    titleTh: 'โปรโมชั่น Regency เริ่มต้น 499.- / ชุดพร้อมมิกเซอร์ 599.-',
    titleEn: 'Regency Thai Brandy Set — 499 / 599 THB with 5 Mixers',
    subtitleTh: 'รสนุ่มละมุนลิ้น กลิ่นหอมเป็นเอกลักษณ์ พิเศษ 599.- รับฟรีมิกเซอร์ 5 อย่างครบชุด',
    subtitleEn: 'Smooth signature Thai brandy starting at 499 THB, or 599 THB with 5 mixers included.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-20',
    src: '/assets/aistudio/20_e5347cc3.jpg',
    titleTh: 'เบียร์อาจแพง แต่ความสุขมันคุ้มเสมอ!',
    titleEn: 'Cold Beer & Priceless Good Times',
    subtitleTh: 'ชีวิตต้องมีเบียร์เป็นเพื่อน เติมความสุขให้เต็มแก้วทุกค่ำคืนได้ที่ LOFT BAR RAMA 5',
    subtitleEn: 'Keep your glass full and the good vibes flowing every evening at LOFT BAR RAMA 5.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-21',
    src: '/assets/aistudio/21_258192cb.jpg',
    titleTh: 'เลิกงานแล้ว อย่าลืมให้เวลากับตัวเองบ้าง!',
    titleEn: 'Take a Break After Work at LOFT BAR RAMA 5',
    subtitleTh: 'ไม่ว่าจะอาชีพไหน เหนื่อยแค่ไหน แวะมานั่งชิลฟังดนตรีสด ทานของอร่อยกับเพื่อนฝูงได้ทุกวัน',
    subtitleEn: 'Whatever your day job, unwind after hours with live music, great food, and friends.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-22',
    src: '/assets/aistudio/22_dd030c84.jpg',
    titleTh: 'กลางวันซ้อมมวย กลางคืนซ้อมใจ!',
    titleEn: 'Train Hard by Day, Chill Hard by Night',
    subtitleTh: 'เลิกงานพักยก เปลี่ยนนวมเป็นแก้วเบียร์ นั่งชิลชนแก้วในบรรยากาศอบอุ่น 18.00 – 00.00 น.',
    subtitleEn: 'Swap the gloves for a cold mug of beer and relax with us every evening from 18:00.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-23',
    src: '/assets/aistudio/23_e72d46f9.jpg',
    titleTh: 'คืนนี้มาสนุกกัน ที่ Loft Bar พระราม 5',
    titleEn: "Let's Party Tonight at LOFT BAR RAMA 5",
    subtitleTh: 'เครื่องดื่มเย็นๆ เบียร์หลากหลาย อาหารอร่อยสไตล์บาร์ ดนตรีสด และเพื่อนรู้ใจรอคุณอยู่',
    subtitleEn: 'Good food, good drink, live music, and great friends — open daily 18:00 – 00:00.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-24',
    src: '/assets/aistudio/24_93f9ffbe.jpg',
    titleTh: 'หมอดูสาวสวย ดูดวงเมนูเด็ด เปิดไพ่เลือกเมนูมงคลคืนนี้!',
    titleEn: 'Lucky Card Pick — Reveal Your Tonight Special',
    subtitleTh: 'กิจกรรมสนุกๆ ประจำโต๊ะ สุ่มไพ่เลือกเบียร์ เหล้า และเมนูอาหารมงคล ให้ดวงปังทั้งคืน',
    subtitleEn: 'Fun table activity: draw a card to pick your lucky beer, spirit, and dish for the night.',
    category: 'events',
  },
  {
    id: 'loft-gallery-25',
    src: '/assets/aistudio/25_73b233f4.jpg',
    titleTh: 'Game วงล้อหรรษา — เกมส์ปาร์ตี้ประจำโต๊ะ',
    titleEn: 'Lucky Spin Wheel — Table Party Game',
    subtitleTh: 'สแกน QR Code ร่วมหมุนวงล้อวัดดวงกับชาวแก๊งค์ เพิ่มสีสันความสนุกให้ทุกวงสังสรรค์',
    subtitleEn: 'Scan the QR code to play our interactive party spin wheel with your friends at the table.',
    category: 'events',
  },
  {
    id: 'loft-gallery-26',
    src: '/assets/aistudio/26_081f2d58.jpg',
    titleTh: 'กับแกล้มคุ้นเคย อร่อยเด็ด เคล็ดลับปาร์ตี้',
    titleEn: 'Classic Party Bar Bites & Spicy Favorites',
    subtitleTh: 'ต้มแซบกระดูกอ่อน ถั่วสามสหาย เฟรนช์ฟรายส์ทอดกรอบ และกุ้งแช่น้ำปลารสแซ่บ',
    subtitleEn: 'Spicy pork cartilage soup, roasted trio nuts, crispy fries, and chilled shrimp in fish sauce.',
    category: 'food',
  },
  {
    id: 'loft-gallery-27',
    src: '/assets/aistudio/27_1d54cf4f.jpg',
    titleTh: 'วงเหล้ามหาภัย — เกมส์เปิดไพ่ปาร์ตี้สุดฮา',
    titleEn: 'Party Card Game Night at LOFT BAR RAMA 5',
    subtitleTh: 'ชวนเพื่อนมาร่วมเปิดไพ่วัดดวง เติมเสียงหัวเราะพร้อมอาหารและเครื่องดื่มเต็มโต๊ะ',
    subtitleEn: 'Gather your squad for interactive card party games, cold mugs, and full-table feasts.',
    category: 'events',
  },
  {
    id: 'loft-gallery-28',
    src: '/assets/aistudio/28_d7e1bb79.jpg',
    titleTh: 'จัดเต็ม 4 จานเด็ด นั่งชิล ดื่มเพลิน ฟังเพลงมันส์',
    titleEn: '4 Thai-Isan Signature Dishes at LOFT BAR RAMA 5',
    subtitleTh: 'หม้อไฟทะเล หมูแดดเดียว ตำไทยปูปลาร้า และลาบเป็ด เสิร์ฟสดใหม่ทุกวัน 18.00 – 00.00 น.',
    subtitleEn: 'Seafood hot pot, sun-dried pork, spicy papaya salad, and duck laab served fresh every evening.',
    category: 'food',
  },
  {
    id: 'loft-gallery-29',
    src: '/assets/aistudio/29_f2d722ec.jpg',
    titleTh: 'ติดตาม Premier League ทุกสัปดาห์ & ดนตรีสดทุกวัน',
    titleEn: 'Weekly Premier League Live & Daily Live Music',
    subtitleTh: 'เชียร์ฟุตบอลพรีเมียร์ลีกจอใหญ่พร้อมดนตรีสดทุกวันและอาหารราคาย่อมเยา เปิด 18.00 – 00.00 น.',
    subtitleEn: 'Catch Premier League action every week alongside live bands and affordable delicious food.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-30',
    src: '/assets/aistudio/30_32895323.jpg',
    titleTh: 'ป้ายฮาประจำร้าน — เลิกไม่ได้ ที่นี่มีขาย!',
    titleEn: 'LOFT BAR RAMA 5 Fun Signature Sign',
    subtitleTh: 'แวะมาเช็คอินถ่ายรูปและสังสรรค์กับแก๊งค์เพื่อนได้ที่ LOFT BAR RAMA 5 โทร. 086 364 3065',
    subtitleEn: 'Drop by for laughs, photos, live music, and cold drinks — call 086 364 3065 to reserve.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-31',
    src: '/assets/aistudio/31_d1f8f5d0.jpg',
    titleTh: 'LOFT BAR RAMA 5 — Pixel Art Night Edition',
    titleEn: 'LOFT BAR RAMA 5 — Pixel Art Night Edition',
    subtitleTh: 'บรรยากาศลานกลางแจ้งจอยักษ์ดูบอลสุดเท่ในสไตล์ Pixel Art เปิดบริการ 18.00 – 00.00 น.',
    subtitleEn: 'Our open-air giant-screen football garden reimagined in retro neon pixel art style.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-32',
    src: '/assets/aistudio/32_256aa951.jpg',
    titleTh: 'โปรเซ็ตขวดพิเศษ เริ่มต้น 345 บ. / พร้อมมิกเซอร์ 459 บ.',
    titleEn: 'Special Spirit Bottle Set — 345 / 459 THB with 5 Mixers',
    subtitleTh: 'คุ้มจัดเต็ม พิเศษสำหรับคุณ 459 บาท รับฟรีมิกเซอร์ 5 รายการ (โซดา โค้ก สไปร์ท ชเวปส์ สิงห์เลมอน)',
    subtitleEn: 'Value bottle set starting at 345 THB, or 459 THB complete with 5 mixers.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-33',
    src: '/assets/aistudio/33_c5e39c20.jpg',
    titleTh: 'เสน่ห์แห่งความหรูหรา Regency 499.- / พิเศษ 599.-',
    titleEn: 'Classic Regency Experience — 499 / 599 THB',
    subtitleTh: 'ดำที่ทรงเสน่ห์ ทองที่เปล่งประกาย พร้อมชุดมิกเซอร์ 5 อย่าง โซดา โค้ก สไปร์ท ชเวปส์ สิงห์เลมอน',
    subtitleEn: 'Timeless amber elegance with a full 5-mixer set for only 599 THB at LOFT BAR RAMA 5.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-34',
    src: '/assets/aistudio/34_926ee11d.jpg',
    titleTh: 'เกมส์เปิดกล่อง วงเหล้าหรรษา — เซอร์ไพรส์หมดแก้ว!',
    titleEn: 'Mystery Box Party Game — Scan & Play',
    subtitleTh: 'กล้าเปิดรึเปล่า? สแกน QR Code ร่วมเล่นเกมส์เปิดกล่องสุ่มเซอร์ไพรส์สุดมันส์กับเพื่อนทั้งโต๊ะ',
    subtitleEn: 'Dare to open the mystery box? Scan the QR code for hilarious group surprises at your table.',
    category: 'events',
  },
  {
    id: 'loft-gallery-35',
    src: '/assets/aistudio/35_0efe882f.jpg',
    titleTh: 'ชั่วโมงเร่งด่วนงานก็ต้องลุย เลิกงานแล้วให้เราดูแลคุณ',
    titleEn: 'From Rush Hour to Happy Hour — Let Us Take Care of You',
    subtitleTh: 'เติมความสุขหลังเลิกงาน ผ่อนคลายกับบรรยากาศสุดชิล ดนตรีไพเราะ และอาหารราคาย่อมเยา',
    subtitleEn: 'Leave work stress behind and recharge with warm hospitality, live music, and great food.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-36',
    src: '/assets/aistudio/36_09aac08b.jpg',
    titleTh: 'คืนนี้มาสนุกกัน ที่ Loft Bar พระราม 5 — Night Out Vibes',
    titleEn: 'Night Out Vibes at LOFT BAR RAMA 5',
    subtitleTh: 'เลิกงานแล้วมาปล่อยจอยกับเครื่องดื่มเย็นๆ เบียร์หลากหลาย อาหารรสเลิศ และดนตรีสด 18.00 – 00.00 น.',
    subtitleEn: 'Good food, good drink, live music, and great friends — open nightly 18:00 – 00:00.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-37',
    src: '/assets/aistudio/37_02cbabdb.jpg',
    titleTh: 'เกมส์ไพ่สุ่มไพ่ — กิจกรรมปาร์ตี้ประจำโต๊ะ',
    titleEn: 'Lucky Card Draw — Table Party Game',
    subtitleTh: 'สแกน QR Code เข้าเล่นเกมส์สุ่มไพ่สนุกๆ กับชาวแก๊งค์ เพิ่มสีสันให้ค่ำคืนที่ LOFT BAR RAMA 5',
    subtitleEn: 'Scan the QR code to play the lucky card draw party game with friends at LOFT BAR RAMA 5.',
    category: 'events',
  },
  {
    id: 'loft-gallery-40',
    src: '/assets/aistudio/40_5fc4b5ff.jpg',
    titleTh: 'มาสนุกกัน! เพื่อนดี ดนตรีมันส์ บรรยากาศชิลล์',
    titleEn: 'Good Friends, Live Music & Chill Vibes Every Night',
    subtitleTh: 'รวมแก๊งค์มาสนุกพร้อมดนตรีสดและเบียร์เย็นๆ เปิดบริการทุกวัน 18:00 – 00:00 น. ที่ LOFT BAR Rama 5',
    subtitleEn: 'Gather your friends for live bands, cold drinks, and great vibes daily from 18:00 – 00:00.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-41',
    src: '/assets/aistudio/41_7c70c5c8.jpg',
    titleTh: 'คืนนี้... ดื่มให้สุด! ปล่อยความเครียดที่ LOFT BAR Rama 5',
    titleEn: 'Go All Out Tonight at LOFT BAR Rama 5',
    subtitleTh: 'ดนตรีสดทุกคืน เครื่องดื่มหลากหลาย ทีม PR ดูแลตลอดคืน ย่านพระราม 5 เดินทางสะดวก',
    subtitleEn: 'Nightly live music, diverse drinks, energetic party vibes, and easy access on Rama 5.',
    category: 'events',
  },
  {
    id: 'loft-gallery-42',
    src: '/assets/aistudio/42_dc2c8035.jpg',
    titleTh: 'เบียร์เย็นๆ ได้เวลาพักให้ตัวเองผ่อนคลาย',
    titleEn: 'Ice-Cold Beer — Time to Unwind & Relax',
    subtitleTh: 'บรรยากาศสบายๆ เพลงเพราะตลอดคืน เหมาะกับการพักผ่อนหลังเลิกงานและพบปะเพื่อนฝูง',
    subtitleEn: 'Chilled beer, cozy atmosphere, great music all night — ideal for relaxing with friends.',
    category: 'food',
  },
  {
    id: 'loft-gallery-43',
    src: '/assets/aistudio/43_90d6708e.png',
    titleTh: 'กลางวันเติมน้ำมัน กลางคืนเติมความสุขที่ LOFT BAR',
    titleEn: 'Fuel Up by Day, Recharge Your Happiness by Night',
    subtitleTh: 'ชนแก้วเบียร์เย็นๆ คู่ส้มตำรสแซ่บ คอหมูย่าง และข้าวเหนียวร้อนๆ เติมพลังความสุขทุกค่ำคืน',
    subtitleEn: 'Clink ice-cold beer mugs with spicy papaya salad, grilled pork, and warm sticky rice every evening.',
    category: 'food',
  },
  {
    id: 'loft-gallery-44',
    src: '/assets/aistudio/44_f5e1d790.png',
    titleTh: 'มุมบาร์นีออนสุดชิล LOFT BAR RAMA 5',
    titleEn: 'Neon Bar Counter Vibes — LOFT BAR RAMA 5',
    subtitleTh: 'บรรยากาศบาร์นีออนสีสันสดใส เครื่องดื่มเย็นชื่นใจ และเสียงเพลงเพราะๆ ตลอดค่ำคืน',
    subtitleEn: 'Colorful neon bar counter atmosphere with ice-cold drinks and great music all night.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-45',
    src: '/assets/aistudio/45_dfdcf8d1.png',
    titleTh: 'ชวนพักยกหลังเลิกงาน พร้อมเบียร์เย็นจัดเต็มถังน้ำแข็ง',
    titleEn: 'After-Work Chill & Chilled Beer Bucket Vibes',
    subtitleTh: 'แวะมานั่งชิล จิบเบียร์เย็นๆ ฟังดนตรีสดเพลินๆ ได้ทุกค่ำคืนที่ LOFT BAR พระราม 5',
    subtitleEn: 'Stop by for chilled lager bottles, ice buckets, and nightly live acoustic music at LOFT BAR Rama 5.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-46',
    src: '/assets/aistudio/46_51162a4b.png',
    titleTh: 'เหนื่อยก็พัก แวะมาเติมความสดชื่นที่ LOFT BAR RAMA 5',
    titleEn: 'Take a Break & Refresh at LOFT BAR RAMA 5',
    subtitleTh: 'เบียร์เย็นฉ่ำพร้อมรอยยิ้มและการต้อนรับสุดอบอุ่น ให้ค่ำคืนหลังเลิกงานของคุณพิเศษกว่าเดิม',
    subtitleEn: 'Ice-cold drinks and warm friendly hospitality to make your after-work evening unforgettable.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-47',
    src: '/assets/aistudio/47_c3d3f177.png',
    titleTh: 'LOFT BAR RAMA 5 — Pixel Art กิน-ดื่ม-เที่ยว',
    titleEn: 'LOFT BAR RAMA 5 — Pixel Art Nightlife Edition',
    subtitleTh: 'บรรยากาศสุดคึกคักสไตล์ Pixel Art ทั้งหม้อไฟร้อนๆ เครื่องดื่มเย็นๆ และมิตรภาพดีๆ เปิด 18.00 – 00.00 น.',
    subtitleEn: 'Vibrant retro pixel art nightlife scene with sizzling hot pot, cold drinks, and great vibes.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-48',
    src: '/assets/aistudio/48_4466e68c.png',
    titleTh: 'ลานกลางแจ้งจอยักษ์ดูบอล — Pixel Art Edition',
    titleEn: 'Open-Air Giant Football Screen — Pixel Art Edition',
    subtitleTh: 'บรรยากาศเชียร์ฟุตบอลจอยักษ์ใต้แสงไฟอุ่นๆ สไตล์ Pixel Art เปิดบริการทุกวัน 18.00 – 00.00 น.',
    subtitleEn: 'Open-air giant screen football garden under warm string lights illustrated in pixel art.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-49',
    src: '/assets/aistudio/49_9b794b70.png',
    titleTh: 'Ladies Night & เวทีดนตรีสดอะคูสติก — Pixel Art Edition',
    titleEn: 'Ladies Night & Live Acoustic Stage — Pixel Art Edition',
    subtitleTh: 'บรรยากาศเวทีดนตรีสดอะคูสติกสุดอบอุ่นสไตล์ Pixel Art กิน-ดื่ม-เที่ยว เปิดบริการ 18.00 – 00.00 น.',
    subtitleEn: 'Our cozy live acoustic stage and Ladies Night vibes illustrated in retro neon pixel art.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-50',
    src: '/assets/aistudio/50_7dd3e8ba.png',
    titleTh: 'SILVER WOLF เข้ม เท่ มีสไตล์ — เริ่มต้น 345.- / ชุดมิกเซอร์ 459.-',
    titleEn: 'SILVER WOLF Promo — 345 THB / 459 THB with 5 Mixers',
    subtitleTh: 'รสสัมผัสมีเอกลักษณ์ กลิ่นหอมชวนหลงใหล พิเศษ 459.- รับฟรีมิกเซอร์ 5 อย่าง (โซดา โค้ก สไปร์ท ชเวปส์ สิงห์เลมอน)',
    subtitleEn: 'Distinctive bold character from 345 THB, or 459 THB complete with 5 mixers of your choice.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-51',
    src: '/assets/aistudio/51_ddfbca5c.png',
    titleTh: 'Good Music, Cold Drinks, Great Company.',
    titleEn: 'Good Music, Cold Drinks, Great Company.',
    subtitleTh: 'บรรยากาศบาร์นีออนสุดชิค เพลงเพราะ เครื่องดื่มเย็นฉ่ำ และมิตรภาพดีๆ ทุกค่ำคืนที่ LOFT BAR RAMA 5',
    subtitleEn: 'Vibrant neon bar ambiance with live tunes, chilled drinks, and the best company at LOFT BAR RAMA 5.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-52',
    src: '/assets/aistudio/52_f9754f98.png',
    titleTh: 'LOFT BAR RAMA 5 — Neon Purple Lounge Vibes',
    titleEn: 'LOFT BAR RAMA 5 — Neon Purple Lounge Vibes',
    subtitleTh: 'ชิลได้ ดื่มดี มีดนตรีสดทุกคืน อาหารไทย-อีสานรสเด็ด และจอยักษ์เชียร์บอล เปิดทุกวัน 18:00 – 00:00 น.',
    subtitleEn: 'Stylish neon nights with live bands, Thai-Isan delicacies, and big-screen matches every night.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-53',
    src: '/assets/aistudio/53_68311736.png',
    titleTh: 'เพจอันดับ 1 สายดื่มย่านพระราม 5 — ดนตรีสด & จอใหญ่ดูบอล',
    titleEn: '#1 Hangout Spot in Rama 5 — Live Music & Giant Football Screen',
    subtitleTh: 'ชิลได้ ดื่มดี มีดนตรีสดทุกคืน พร้อมจอใหญ่ดูบอลภาพชัดเสียงแน่น และอาหารไทย-อีสานครบครัน 18:00 – 00:00 น.',
    subtitleEn: 'Chill vibes, nightly live music, crystal-clear giant football screen, and Thai-Isan food daily 18:00–00:00.',
    category: 'sports_music',
  },
  {
    id: 'loft-gallery-54',
    src: '/assets/aistudio/54_55464e87.png',
    titleTh: 'เหนื่อยจากวันไหนๆ แวะมาพักใจที่ LOFT BAR RAMA 5',
    titleEn: 'Unwind & Recharge Tonight at LOFT BAR RAMA 5',
    subtitleTh: 'กินของอร่อย ฟังเพลงเพราะๆ ดื่มด่ำบรรยากาศดีๆ คืนนี้ไม่ต้องรีบ ให้เราเติมความสุขให้คุณ โทร. 086 364 3065',
    subtitleEn: 'Great food, soothing live music, and chill vibes — take it slow tonight. Call 086 364 3065.',
    category: 'atmosphere',
  },
  {
    id: 'loft-gallery-55',
    src: '/assets/aistudio/55_f6cbd868.png',
    titleTh: 'REGENCY 5 จุดเด่นที่ครองใจนักดื่ม — พิเศษ 599.- รับ 5 มิกเซอร์',
    titleEn: 'REGENCY 5 Highlights — Special 599 THB with 5 Mixers',
    subtitleTh: 'รสนุ่มละมุน กลิ่นหอมเป็นเอกลักษณ์ เริ่มต้น 499.- หรือจัดชุดพิเศษ 599.- พร้อมน้ำแข็ง โซดา โค้ก ครบ 5 มิกเซอร์',
    subtitleEn: 'Smooth signature Thai brandy from 499 THB, or 599 THB with ice, soda, and 5 mixers included.',
    category: 'promotions',
  },
  {
    id: 'loft-gallery-56',
    src: '/assets/aistudio/56_755ea285.png',
    titleTh: 'เว็บไซต์อย่างเป็นทางการ LOFT BAR RAMA 5 เปิดให้บริการแล้ว',
    titleEn: 'LOFT BAR RAMA 5 Official Website Now Live',
    subtitleTh: 'เช็กเมนูอาหาร โปรโมชั่น ตารางดนตรีสด ตารางฟุตบอล และกิจกรรมต่างๆ ได้ครบจบในเว็บเดียว',
    subtitleEn: 'Explore menus, promotions, live music schedules, football nights, and events all in one place.',
    category: 'events',
  },
  {
    id: 'loft-gallery-57',
    src: '/assets/aistudio/57_920707f1.png',
    titleTh: 'เมนูเด็ดประจำร้าน: เอ็นข้อไก่ทอด เพียง 129.-',
    titleEn: 'Signature Bar Bite: Crispy Fried Chicken Tendons — 129 THB',
    subtitleTh: 'เอ็นข้อไก่ทอดกรอบนอกเด้งใน โรยกระเทียมเจียวหอมๆ กับแกล้มยอดฮิตคู่เบียร์เย็นๆ เพียง 129.-',
    subtitleEn: 'Golden crispy fried chicken cartilage topped with fried garlic — the ultimate bar snack at 129 THB.',
    category: 'food',
  },
  {
    id: 'loft-gallery-58',
    src: '/assets/aistudio/58_1513a448.png',
    titleTh: 'เมนูเด็ดประจำร้าน: ตำปูปลาร้า เพียง 79.-',
    titleEn: 'Signature Dish: Som Tum Pu Plara — 79 THB',
    subtitleTh: 'ตำปูปลาร้านัวแซ่บถึงเครื่อง เสิร์ฟสดใหม่ทุกจาน ราคาเบาๆ เพียง 79 บาท',
    subtitleEn: 'Spicy papaya salad with crab and fermented fish sauce — freshly pounded for only 79 THB.',
    category: 'food',
  },
  {
    id: 'loft-gallery-59',
    src: '/assets/aistudio/59_61e71a6c.png',
    titleTh: 'เมนูเด็ดประจำร้าน: ยำทะเลรวมมิตร เพียง 169.-',
    titleEn: 'Signature Salad: Spicy Mixed Seafood Yum — 169 THB',
    subtitleTh: 'กุ้ง ปลาหมึก หอยแมลงภู่สดเด้ง คลุกเคล้าน้ำยำรสแซ่บจี๊ดจ๊าด เสิร์ฟเต็มจาน เพียง 169.-',
    subtitleEn: 'Fresh prawns, squid, and mussels tossed in zesty chili-lime dressing for only 169 THB.',
    category: 'food',
  },
  {
    id: 'loft-gallery-60',
    src: '/assets/aistudio/60_8e86279b.png',
    titleTh: 'เมนูเด็ดประจำร้าน: ต้มยำหม้อไฟ เพียง 159.-',
    titleEn: 'Signature Hot Pot: Seafood Tom Yum — 159 THB',
    subtitleTh: 'ต้มยำทะเลหม้อไฟน้ำข้นรสจัดจ้าน ซดร้อนๆ คล่องคอ กุ้งปลาหมึกจัดเต็ม เพียง 159.-',
    subtitleEn: 'Steaming rich spicy Tom Yum hot pot packed with fresh prawns and squid for only 159 THB.',
    category: 'food',
  },
  {
    id: 'loft-gallery-61',
    src: '/assets/aistudio/61_83d56526.png',
    titleTh: 'รวม 5 เมนูเด็ดประจำร้าน LOFT BAR RAMA 5',
    titleEn: 'Top 5 Signature Dishes at LOFT BAR RAMA 5',
    subtitleTh: 'เอ็นข้อไก่ทอด 129.-, ตำปูปลาร้า 79.-, ยำทะเลรวมมิตร 169.-, คอหมูย่าง 139.- และต้มยำหม้อไฟ 159.-',
    subtitleEn: 'Fried chicken tendons 129.-, Som Tum 79.-, Seafood Yum 169.-, Grilled pork neck 139.-, Tom Yum 159.-.',
    category: 'food',
  },
];

function parseVideoUrl(rawUrl: string): {
  valid: boolean;
  sourceType: 'youtube' | 'vimeo' | 'direct';
  embedUrl?: string;
  cleanUrl: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, sourceType: 'direct', cleanUrl: '' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, sourceType: 'direct', cleanUrl: '' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, sourceType: 'direct', cleanUrl: '' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
      return {
        valid: true,
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${v}`,
        cleanUrl: trimmed,
      };
    }
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
    if (shortsMatch) {
      return {
        valid: true,
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}`,
        cleanUrl: trimmed,
      };
    }
    const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
    if (embedMatch) {
      return {
        valid: true,
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`,
        cleanUrl: trimmed,
      };
    }
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        valid: true,
        sourceType: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        cleanUrl: trimmed,
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const vimeoMatch = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
    if (vimeoMatch) {
      return {
        valid: true,
        sourceType: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
        cleanUrl: trimmed,
      };
    }
  }

  // Direct MP4 / WebM / OGG / MOV URL
  return {
    valid: true,
    sourceType: 'direct',
    cleanUrl: trimmed,
  };
}

function readSavedVideos(): GalleryVideoItem[] {
  try {
    const raw = window.localStorage.getItem(VIDEO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GalleryVideoItem =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.url === 'string' &&
        !item.url.startsWith('blob:')
    );
  } catch {
    return [];
  }
}

function readCustomPhotos(): GalleryPhotoItem[] {
  try {
    // Clear legacy v1/v2 gallery photos cleanly when upgrading to the cleared v3 gallery
    for (const legacyKey of LEGACY_CUSTOM_PHOTOS_KEYS) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw);
          if (Array.isArray(legacyParsed)) {
            for (const item of legacyParsed) {
              if (item && typeof item.src === 'string' && item.src.startsWith(LOCAL_MEDIA_PREFIX)) {
                void deleteLocalMediaUri(item.src);
              }
            }
          }
        } catch {
          // ignore malformed legacy payload
        }
        window.localStorage.removeItem(legacyKey);
      }
    }

    const raw = window.localStorage.getItem(CUSTOM_PHOTOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GalleryPhotoItem =>
        item &&
        typeof item.id === 'string' &&
        typeof item.src === 'string' &&
        typeof item.category === 'string'
    );
  } catch {
    return [];
  }
}

function readPhotoEdits(): Record<string, PhotoTextOverride> {
  try {
    const raw = window.localStorage.getItem(PHOTO_EDITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, PhotoTextOverride>;
  } catch {
    return {};
  }
}

function ResolvedVideoPlayer({ url }: { url: string }) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() =>
    url.startsWith(LOCAL_MEDIA_PREFIX) ? null : url
  );

  useEffect(() => {
    let cancelled = false;
    if (!url.startsWith(LOCAL_MEDIA_PREFIX)) {
      setResolvedUrl(url);
      return;
    }
    void resolveMediaUri(url).then((next) => {
      if (!cancelled) setResolvedUrl(next);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!resolvedUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center text-xs text-[#9AA3B8]">
        กำลังโหลดไฟล์วิดีโอ...
      </div>
    );
  }

  return (
    <video
      src={resolvedUrl}
      controls
      playsInline
      preload="metadata"
      className="h-full w-full object-contain bg-black"
    />
  );
}

export function GalleryPage() {
  const { language } = useLanguage();
  const { settings } = useSiteConfig();
  const { isAdminRole } = useSessionAuth();
  const { isAuthorizedStaff } = useAuth();
  const isAdmin = isAdminRole || isAuthorizedStaff;

  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Custom uploaded / URL photos state (persisted via IndexedDB + localStorage)
  const [customPhotos, setCustomPhotos] = useState<GalleryPhotoItem[]>(readCustomPhotos);
  const [photoEdits, setPhotoEdits] = useState<Record<string, PhotoTextOverride>>(readPhotoEdits);
  const [addPhotoOpen, setAddPhotoOpen] = useState(false);
  const [photoCategoryInput, setPhotoCategoryInput] =
    useState<Exclude<GalleryCategoryId, 'all' | 'videos'>>('atmosphere');
  const [photoTitleInput, setPhotoTitleInput] = useState('');
  const [photoSubtitleInput, setPhotoSubtitleInput] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoFormError, setPhotoFormError] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Admin photo title & caption edit modal state
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhotoItem | null>(null);
  const [editTitleTh, setEditTitleTh] = useState('');
  const [editSubtitleTh, setEditSubtitleTh] = useState('');
  const [editTitleEn, setEditTitleEn] = useState('');
  const [editSubtitleEn, setEditSubtitleEn] = useState('');
  const [editCategory, setEditCategory] =
    useState<Exclude<GalleryCategoryId, 'all' | 'videos'>>('atmosphere');
  const [showEnglishEditFields, setShowEnglishEditFields] = useState(false);
  const [editError, setEditError] = useState('');

  // Videos state (saved URLs + persisted IndexedDB local videos + hero video if configured)
  const [savedVideos, setSavedVideos] = useState<GalleryVideoItem[]>(readSavedVideos);
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoFormError, setVideoFormError] = useState('');
  const [uploadingVideos, setUploadingVideos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Close any open admin panels/modals if admin privileges are revoked (e.g. logout)
  useEffect(() => {
    if (!isAdmin) {
      setAddPhotoOpen(false);
      setAddVideoOpen(false);
      setEditingPhoto(null);
    }
  }, [isAdmin]);

  // Escape key closes edit modal
  useEffect(() => {
    if (!editingPhoto) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEditingPhoto(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingPhoto]);

  const allPhotos = useMemo<GalleryPhotoItem[]>(() => {
    const merged = [...customPhotos, ...GALLERY_PHOTOS];
    return merged.map((photo) => {
      const override = photoEdits[photo.id];
      if (!override) return photo;
      return {
        ...photo,
        titleTh: override.titleTh,
        titleEn: override.titleEn,
        subtitleTh: override.subtitleTh,
        subtitleEn: override.subtitleEn,
        category: override.category ?? photo.category,
      };
    });
  }, [customPhotos, photoEdits]);

  const allVideos = useMemo<GalleryVideoItem[]>(() => {
    const items: GalleryVideoItem[] = [...savedVideos];
    if (settings.hero_media_type === 'video' && settings.hero_media_url.trim()) {
      const parsed = parseVideoUrl(settings.hero_media_url);
      if (parsed.valid) {
        items.push({
          id: 'site-hero-video',
          title:
            language === 'th'
              ? 'วิดีโอบรรยากาศหลัก LOFT BAR RAMA 5'
              : 'LOFT BAR RAMA 5 Featured Atmosphere Video',
          url: parsed.cleanUrl,
          sourceType: parsed.sourceType,
          embedUrl: parsed.embedUrl,
          addedAt: new Date().toISOString(),
        });
      }
    }
    return items;
  }, [savedVideos, settings.hero_media_type, settings.hero_media_url, language]);

  // Persist custom photos metadata to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_PHOTOS_STORAGE_KEY, JSON.stringify(customPhotos));
    } catch {
      // ignore storage quota errors
    }
  }, [customPhotos]);

  // Persist photo title & caption overrides to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(PHOTO_EDITS_STORAGE_KEY, JSON.stringify(photoEdits));
    } catch {
      // ignore storage quota errors
    }
  }, [photoEdits]);

  // Persist video metadata (including local-media:// URIs) to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(savedVideos));
    } catch {
      // ignore storage quota errors
    }
  }, [savedVideos]);

  const categoryMap = useMemo(
    () => new Map(GALLERY_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const countByCategory = useMemo(() => {
    const counts: Record<GalleryCategoryId, number> = {
      all: allPhotos.length + allVideos.length,
      atmosphere: 0,
      food: 0,
      promotions: 0,
      events: 0,
      sports_music: 0,
      videos: allVideos.length,
    };
    for (const photo of allPhotos) {
      counts[photo.category] += 1;
    }
    return counts;
  }, [allPhotos, allVideos.length]);

  const visiblePhotos = useMemo(() => {
    if (activeCategory === 'videos') return [];
    if (activeCategory === 'all') return allPhotos;
    return allPhotos.filter((p) => p.category === activeCategory);
  }, [activeCategory, allPhotos]);

  // Keyboard navigation is handled directly inside ImageZoomModal

  const handleLocalPhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return;
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhotos(true);
    setPhotoFormError('');
    try {
      const added: GalleryPhotoItem[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const { uri } = await saveLocalMediaFile(file);
        const cleanTitle =
          photoTitleInput.trim() || file.name.replace(/\.[^/.]+$/, '') || 'LOFT BAR RAMA 5';
        added.push({
          id: `custom-photo-${Date.now()}-${i}`,
          src: uri,
          titleTh: cleanTitle,
          titleEn: cleanTitle,
          subtitleTh: photoSubtitleInput.trim() || 'ภาพบรรยากาศจาก LOFT BAR RAMA 5',
          subtitleEn: photoSubtitleInput.trim() || 'Uploaded to LOFT BAR RAMA 5 Gallery',
          category: photoCategoryInput,
          isCustom: true,
        });
      }

      if (added.length > 0) {
        setCustomPhotos((prev) => [...added, ...prev]);
        setPhotoTitleInput('');
        setPhotoSubtitleInput('');
        setActiveCategory(photoCategoryInput);
        setAddPhotoOpen(false);
      } else {
        setPhotoFormError(
          language === 'th'
            ? 'กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP)'
            : 'Please select valid image files (JPG, PNG, WebP).'
        );
      }
    } catch {
      setPhotoFormError(
        language === 'th'
          ? 'ไม่สามารถอัปโหลดรูปภาพได้ กรุณาลองใหม่อีกครั้ง'
          : 'Unable to upload image. Please try again.'
      );
    } finally {
      setUploadingPhotos(false);
      event.target.value = '';
    }
  };

  const handleAddPhotoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setPhotoFormError('');
    const trimmed = photoUrlInput.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      setPhotoFormError(
        language === 'th'
          ? 'กรุณาใส่ลิงก์รูปภาพที่ขึ้นต้นด้วย https://'
          : 'Please enter a valid https:// image URL.'
      );
      return;
    }

    const title = photoTitleInput.trim() || 'LOFT BAR RAMA 5';
    const newItem: GalleryPhotoItem = {
      id: `custom-photo-${Date.now()}`,
      src: trimmed,
      titleTh: title,
      titleEn: title,
      subtitleTh: photoSubtitleInput.trim() || 'ภาพบรรยากาศจาก LOFT BAR RAMA 5',
      subtitleEn: photoSubtitleInput.trim() || 'LOFT BAR RAMA 5 Gallery Photo',
      category: photoCategoryInput,
      isCustom: true,
    };

    setCustomPhotos((prev) => [newItem, ...prev]);
    setPhotoTitleInput('');
    setPhotoSubtitleInput('');
    setPhotoUrlInput('');
    setActiveCategory(photoCategoryInput);
    setAddPhotoOpen(false);
  };

  const openEditPhotoModal = (photo: GalleryPhotoItem) => {
    if (!isAdmin) return;
    setEditingPhoto(photo);
    setEditTitleTh(photo.titleTh);
    setEditSubtitleTh(photo.subtitleTh);
    setEditTitleEn(photo.titleEn);
    setEditSubtitleEn(photo.subtitleEn);
    setEditCategory(photo.category);
    setShowEnglishEditFields(
      photo.titleEn !== photo.titleTh || photo.subtitleEn !== photo.subtitleTh
    );
    setEditError('');
  };

  const handleSavePhotoEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !editingPhoto) return;

    const cleanTitleTh = editTitleTh.trim();
    if (!cleanTitleTh) {
      setEditError(
        language === 'th' ? 'กรุณาระบุชื่อภาพก่อนบันทึก' : 'Please enter a photo title.'
      );
      return;
    }

    const cleanSubtitleTh = editSubtitleTh.trim();
    const cleanTitleEn =
      showEnglishEditFields && editTitleEn.trim() ? editTitleEn.trim() : cleanTitleTh;
    const cleanSubtitleEn =
      showEnglishEditFields && editSubtitleEn.trim() ? editSubtitleEn.trim() : cleanSubtitleTh;

    if (editingPhoto.isCustom) {
      setCustomPhotos((prev) =>
        prev.map((item) =>
          item.id === editingPhoto.id
            ? {
                ...item,
                titleTh: cleanTitleTh,
                titleEn: cleanTitleEn,
                subtitleTh: cleanSubtitleTh,
                subtitleEn: cleanSubtitleEn,
                category: editCategory,
              }
            : item
        )
      );
      setPhotoEdits((prev) => {
        if (!prev[editingPhoto.id]) return prev;
        const next = { ...prev };
        delete next[editingPhoto.id];
        return next;
      });
    } else {
      setPhotoEdits((prev) => ({
        ...prev,
        [editingPhoto.id]: {
          titleTh: cleanTitleTh,
          titleEn: cleanTitleEn,
          subtitleTh: cleanSubtitleTh,
          subtitleEn: cleanSubtitleEn,
          category: editCategory,
        },
      }));
    }

    setEditingPhoto(null);
    setEditError('');
  };

  const handleRemoveCustomPhoto = (photo: GalleryPhotoItem) => {
    if (!isAdmin) return;
    void deleteLocalMediaUri(photo.src);
    setCustomPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    setPhotoEdits((prev) => {
      if (!prev[photo.id]) return prev;
      const next = { ...prev };
      delete next[photo.id];
      return next;
    });
    setLightboxIndex(null);
  };

  const handleClearAllPhotos = () => {
    if (!isAdmin) return;
    for (const photo of customPhotos) {
      if (photo.src.startsWith(LOCAL_MEDIA_PREFIX)) {
        void deleteLocalMediaUri(photo.src);
      }
    }
    setCustomPhotos([]);
    setLightboxIndex(null);
  };

  const handleAddVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setVideoFormError('');
    const parsed = parseVideoUrl(videoUrlInput);
    if (!parsed.valid) {
      setVideoFormError(
        language === 'th'
          ? 'กรุณาใส่ลิงก์ YouTube, Vimeo หรือลิงก์ไฟล์วิดีโอ MP4 ที่ถูกต้อง (ขึ้นต้นด้วย https://)'
          : 'Please enter a valid YouTube, Vimeo, or direct https:// MP4 URL.'
      );
      return;
    }

    const newItem: GalleryVideoItem = {
      id: `vid-${Date.now()}`,
      title:
        videoTitleInput.trim() ||
        (language === 'th' ? 'วิดีโอบรรยากาศ LOFT BAR RAMA 5' : 'LOFT BAR RAMA 5 Video'),
      url: parsed.cleanUrl,
      sourceType: parsed.sourceType,
      embedUrl: parsed.embedUrl,
      addedAt: new Date().toISOString(),
    };

    setSavedVideos((prev) => [newItem, ...prev]);
    setVideoTitleInput('');
    setVideoUrlInput('');
    setAddVideoOpen(false);
    setActiveCategory('videos');
  };

  const handleLocalVideoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return;
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploadingVideos(true);
    try {
      const added: GalleryVideoItem[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (!file.type.startsWith('video/')) continue;
        const { uri } = await saveLocalMediaFile(file);
        added.push({
          id: `local-${Date.now()}-${i}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          url: uri,
          sourceType: 'local',
          addedAt: new Date().toISOString(),
        });
      }

      if (added.length > 0) {
        setSavedVideos((prev) => [...added, ...prev]);
        setActiveCategory('videos');
        setAddVideoOpen(false);
      }
    } finally {
      setUploadingVideos(false);
      event.target.value = '';
    }
  };

  const handleRemoveVideo = (video: GalleryVideoItem) => {
    if (!isAdmin) return;
    if (video.url.startsWith(LOCAL_MEDIA_PREFIX)) {
      void deleteLocalMediaUri(video.url);
    }
    setSavedVideos((prev) => prev.filter((v) => v.id !== video.id));
  };

  const activePhoto =
    lightboxIndex !== null && visiblePhotos[lightboxIndex]
      ? visiblePhotos[lightboxIndex]
      : null;

  const showVideoSection = activeCategory === 'videos' || (activeCategory === 'all' && allVideos.length > 0);

  return (
    <div className="bg-transparent py-10 lg:py-16 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Page Header */}
        <div className="border-b border-white/[0.08] pb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-wider text-[#35E8FF]">
              {language === 'th' ? 'คลังภาพบรรยากาศและไฟล์วิดีโอ' : 'Photo & Video Showcase'}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F4F1EA]">
              {language === 'th' ? 'แกลเลอรี LOFT BAR RAMA 5' : 'LOFT BAR RAMA 5 Gallery'}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#D7DDF0]">
              {language === 'th'
                ? 'รวมภาพบรรยากาศร้าน อาหารและเครื่องดื่ม โปรโมชั่น อีเวนต์ปาร์ตี้ ดนตรีสด เชียร์ฟุตบอล และคลังไฟล์วิดีโอ เลือกชมตามหมวดหมู่แท็บสีนีออนได้เลยครับ'
                : 'Explore venue vibes, signature food & drinks, special promotions, party nights, live football, and video clips using the neon category tabs.'}
            </p>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#35E8FF]/35 bg-[#35E8FF]/10 px-3 py-2 text-xs font-semibold text-[#7DF2FF]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{language === 'th' ? 'สิทธิ์แอดมิน' : 'Admin Mode'}</span>
              </span>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setAddPhotoOpen((prev) => !prev);
                  setAddVideoOpen(false);
                }}
              >
                <ImagePlus className="h-4 w-4" />
                <span>{language === 'th' ? 'เพิ่มรูปภาพ' : 'Add Photos'}</span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setActiveCategory('videos');
                  setAddVideoOpen(true);
                  setAddPhotoOpen(false);
                }}
                className="border-[#FF5577]/50 text-[#FF9EB2] hover:bg-[#FF5577]/15"
              >
                <Film className="h-4 w-4 text-[#FF5577]" />
                <span>{language === 'th' ? 'เพิ่มไฟล์วิดีโอ' : 'Add Video'}</span>
              </Button>
            </div>
          )}
        </div>

        {/* Always-mounted file input (Admin only) */}
        {isAdmin && (
          <input
            ref={photoFileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => void handleLocalPhotoUpload(e)}
            className="hidden"
          />
        )}

        {/* Direct Photo Upload Panel (Admin only: Multi-file Device Upload + URL) */}
        {isAdmin && addPhotoOpen && (
          <Card variant="glass" className="mt-7 p-5 sm:p-6 border-[#FF2E93]/45">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2.5">
                <ImagePlus className="h-5 w-5 text-[#FF6EC7]" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                  {language === 'th'
                    ? 'เพิ่มรูปภาพเข้าแกลเลอรี (เลือกจากเครื่อง หรือวางลิงก์)'
                    : 'Add Photos to Gallery (Upload from Device or Paste URL)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddPhotoOpen(false)}
                aria-label={language === 'th' ? 'ปิดแผงเพิ่มรูปภาพ' : 'Close photo upload panel'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-[#9AA3B8] hover:border-white/30 hover:text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-[#D7DDF0] mb-1.5">
                  {language === 'th' ? 'เลือกหมวดหมู่แท็บนีออน' : 'Neon Category'}
                </label>
                <select
                  value={photoCategoryInput}
                  onChange={(e) =>
                    setPhotoCategoryInput(
                      e.target.value as Exclude<GalleryCategoryId, 'all' | 'videos'>
                    )
                  }
                  className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 px-3.5 text-sm text-[#F4F1EA] focus:border-[#FF2E93] focus:outline-none"
                >
                  {GALLERY_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'videos').map(
                    (cat) => (
                      <option key={cat.id} value={cat.id}>
                        {language === 'th' ? cat.labelTh : cat.labelEn}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#D7DDF0] mb-1.5">
                  {language === 'th' ? 'ชื่อภาพ (ไม่บังคับ)' : 'Photo Title (Optional)'}
                </label>
                <input
                  type="text"
                  value={photoTitleInput}
                  onChange={(e) => setPhotoTitleInput(e.target.value)}
                  placeholder={language === 'th' ? 'เช่น บรรยากาศคืนวันศุกร์' : 'e.g. Friday Night Vibes'}
                  className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#FF2E93] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#D7DDF0] mb-1.5">
                  {language === 'th' ? 'ข้อความใต้ภาพ (ไม่บังคับ)' : 'Caption (Optional)'}
                </label>
                <input
                  type="text"
                  value={photoSubtitleInput}
                  onChange={(e) => setPhotoSubtitleInput(e.target.value)}
                  placeholder={language === 'th' ? 'เช่น ดนตรีสดและโปรโมชั่น' : 'e.g. Live music & chill'}
                  className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#FF2E93] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={uploadingPhotos}
                  onClick={() => photoFileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadingPhotos
                      ? language === 'th'
                        ? 'กำลังอัปโหลด...'
                        : 'Uploading...'
                      : language === 'th'
                        ? 'เลือกไฟล์รูปจากเครื่อง (เลือกหลายรูปได้)'
                        : 'Upload Photos from Device'}
                  </span>
                </Button>
              </div>

              <form onSubmit={handleAddPhotoUrl} className="flex flex-1 flex-wrap sm:flex-nowrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder={
                      language === 'th'
                        ? 'หรือวางลิงก์รูปภาพ https://...'
                        : 'Or paste image URL https://...'
                    }
                    className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="secondary" size="md">
                  <Plus className="h-4 w-4" />
                  <span>{language === 'th' ? 'เพิ่มจากลิงก์' : 'Add URL'}</span>
                </Button>
              </form>
            </div>

            {photoFormError && (
              <p className="mt-3 text-sm font-medium text-[#FF5577]">{photoFormError}</p>
            )}
          </Card>
        )}

        {/* Neon Category Tabs Bar */}
        <div className="mt-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#B7BDCC]">
              <Layers className="h-4 w-4 text-[#FF6EC7]" />
              <span>
                {language === 'th'
                  ? `เลือกหมวดหมู่แกลเลอรี (${allPhotos.length} รูปภาพ · ${allVideos.length} วิดีโอ)`
                  : `Browse Categories (${allPhotos.length} Photos · ${allVideos.length} Videos)`}
              </span>
            </div>

            {isAdmin && customPhotos.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllPhotos}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF5577]/35 bg-[#FF5577]/10 px-3 py-1.5 text-xs font-semibold text-[#FF9EB2] hover:bg-[#FF5577]/20 hover:border-[#FF5577]/65 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{language === 'th' ? 'ลบรูปทั้งหมด' : 'Clear All Photos'}</span>
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label={language === 'th' ? 'หมวดหมู่แกลเลอรีและไฟล์วิดีโอ' : 'Gallery categories'}
            className="flex items-center gap-2.5 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible"
          >
            {GALLERY_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              const count = countByCategory[cat.id];
              const isVideoTab = cat.id === 'videos';

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    if (cat.id !== 'all' && cat.id !== 'videos') {
                      setPhotoCategoryInput(cat.id);
                    }
                    setLightboxIndex(null);
                  }}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? `${cat.style.activeBg} ${cat.style.activeBorder} ${cat.style.activeText} ${cat.style.activeShadow}`
                      : `bg-[#141A27]/85 ${cat.style.inactiveBorder} ${cat.style.inactiveText} hover:bg-[#1B2334]`
                  }`}
                >
                  {isVideoTab ? (
                    <Film className="h-4 w-4 shrink-0" />
                  ) : (
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${cat.style.dotBg}`} />
                  )}
                  <span>{language === 'th' ? cat.labelTh : cat.labelEn}</span>
                  <span
                    className={`font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md ${
                      isActive ? cat.style.badgeBg : 'bg-black/35 text-white/85'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================================================================
            VIDEO FILES SECTION (Dedicated Neon Video Category)
           ================================================================ */}
        {showVideoSection && (
          <section className="mt-9 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF5577]/40 bg-gradient-to-r from-[#FF5577]/18 via-[#FF2E93]/8 to-transparent px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5577]/20 border border-[#FF5577]/50 text-[#FF9EB2]">
                  <Film className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#FF9EB2]">
                    {language === 'th' ? 'หมวดหมู่ไฟล์วิดีโอ' : 'Video Files Library'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#D7DDF0]">
                    {language === 'th'
                      ? 'รองรับไฟล์วิดีโอ MP4 / WebM จากเครื่อง และลิงก์ YouTube / Vimeo'
                      : 'Supports local MP4/WebM video files plus YouTube & Vimeo links'}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    multiple
                    onChange={(e) => void handleLocalVideoUpload(e)}
                    className="hidden"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={uploadingVideos}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-[#35E8FF]/45 text-[#7DF2FF]"
                  >
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploadingVideos
                        ? language === 'th'
                          ? 'กำลังบันทึก...'
                          : 'Saving...'
                        : language === 'th'
                          ? 'เลือกไฟล์วิดีโอ (MP4)'
                          : 'Choose Video File'}
                    </span>
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setAddVideoOpen((prev) => !prev)}
                  >
                    <Plus className="h-4 w-4" />
                    <span>{language === 'th' ? 'วางลิงก์วิดีโอ' : 'Add Video URL'}</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Add Video URL Form (Admin only) */}
            {isAdmin && addVideoOpen && (
              <Card variant="glass" className="p-5 sm:p-6 border-[#FF5577]/40">
                <form onSubmit={handleAddVideoUrl} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                      {language === 'th'
                        ? 'เพิ่มไฟล์วิดีโอด้วยลิงก์ (YouTube / Vimeo / MP4)'
                        : 'Add Video by Link (YouTube / Vimeo / Direct MP4)'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAddVideoOpen(false)}
                      aria-label={language === 'th' ? 'ปิดแผงเพิ่มวิดีโอ' : 'Close add video form'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-[#9AA3B8] hover:border-white/30 hover:text-[#F4F1EA] transition-colors cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="gallery-video-title"
                        className="block text-sm font-medium text-[#D7DDF0] mb-1.5"
                      >
                        {language === 'th' ? 'ชื่อคลิปวิดีโอ' : 'Video Title'}
                      </label>
                      <input
                        id="gallery-video-title"
                        type="text"
                        value={videoTitleInput}
                        onChange={(e) => setVideoTitleInput(e.target.value)}
                        placeholder={
                          language === 'th'
                            ? 'เช่น บรรยากาศดนตรีสดคืนวันเสาร์'
                            : 'e.g. Saturday Live Band Highlight'
                        }
                        className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 px-4 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#FF5577] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gallery-video-url"
                        className="block text-sm font-medium text-[#D7DDF0] mb-1.5"
                      >
                        {language === 'th'
                          ? 'ลิงก์วิดีโอ (YouTube / Vimeo / .mp4)'
                          : 'Video URL (YouTube / Vimeo / .mp4)'}
                      </label>
                      <div className="relative">
                        <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                        <input
                          id="gallery-video-url"
                          type="url"
                          required
                          value={videoUrlInput}
                          onChange={(e) => setVideoUrlInput(e.target.value)}
                          placeholder="https://www.youtube.com/watch?v=... หรือ https://.../clip.mp4"
                          className="h-11 w-full rounded-xl bg-[#0E1320] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#FF5577] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {videoFormError && (
                    <p className="text-sm text-[#FF5577] font-medium">{videoFormError}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      <span>{language === 'th' ? 'อัปโหลดจากเครื่องแทน' : 'Pick Local File'}</span>
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      <Play className="h-4 w-4" />
                      <span>{language === 'th' ? 'บันทึกวิดีโอ' : 'Save Video'}</span>
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* Video Grid or Clean Empty State */}
            {allVideos.length === 0 ? (
              <Card
                variant="glass"
                className="p-8 sm:p-12 text-center border-dashed border-[#FF5577]/40"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF5577]/15 border border-[#FF5577]/40 text-[#FF9EB2]">
                  <Film className="h-8 w-8" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#F4F1EA]">
                  {language === 'th'
                    ? 'ยังไม่มีไฟล์วิดีโอในหมวดหมู่นี้'
                    : 'No video files added yet'}
                </h3>
                <p className="mt-2 mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-[#B7BDCC]">
                  {isAdmin
                    ? language === 'th'
                      ? 'คุณสามารถกดปุ่ม "เลือกไฟล์วิดีโอ (MP4)" เพื่อเปิดดูคลิปจากเครื่อง หรือกด "วางลิงก์วิดีโอ" เพื่อเพิ่มคลิปจาก YouTube, Vimeo หรือไฟล์วิดีโอของร้านได้เลยครับ'
                      : 'Click "Choose Video File" to play local MP4/WebM clips or "Add Video URL" to embed YouTube, Vimeo, or direct MP4 links.'
                    : language === 'th'
                      ? 'รอติดตามวิดีโอบรรยากาศร้านและดนตรีสดจากทาง LOFT BAR RAMA 5 เร็ว ๆ นี้ครับ'
                      : 'Venue highlights and live band clips from LOFT BAR RAMA 5 will appear here soon.'}
                </p>
                {isAdmin && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      <span>{language === 'th' ? 'เลือกไฟล์วิดีโอจากเครื่อง' : 'Select Local Video'}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setAddVideoOpen(true)}
                    >
                      <Link2 className="h-4 w-4" />
                      <span>{language === 'th' ? 'เพิ่มลิงก์ YouTube / Vimeo' : 'Add YouTube / Vimeo'}</span>
                    </Button>
                  </div>
                )}
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {allVideos.map((vid) => (
                  <Card
                    key={vid.id}
                    variant="glass"
                    padded={false}
                    className="overflow-hidden border-[#FF5577]/35"
                  >
                    <div className="aspect-video w-full bg-black">
                      {vid.embedUrl ? (
                        <iframe
                          title={vid.title}
                          src={vid.embedUrl}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      ) : (
                        <ResolvedVideoPlayer url={vid.url} />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold text-[#F4F1EA] truncate">
                          {vid.title}
                        </p>
                        <p className="text-xs text-[#FF9EB2] uppercase tracking-wider mt-0.5">
                          {vid.sourceType === 'local'
                            ? language === 'th'
                              ? 'ไฟล์วิดีโอจากเครื่อง'
                              : 'Local Video File'
                            : vid.sourceType.toUpperCase()}
                        </p>
                      </div>
                      {isAdmin && vid.id !== 'site-hero-video' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVideo(vid)}
                          aria-label={language === 'th' ? 'ลบวิดีโอ' : 'Remove video'}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-[#9AA3B8] hover:border-[#FF5577]/45 hover:bg-[#FF5577]/20 hover:text-[#FF5577] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================================================================
            PHOTO GALLERY GRID / CLEAN EMPTY STATE
           ================================================================ */}
        {activeCategory !== 'videos' && (
          <section className="mt-9 space-y-5">
            {visiblePhotos.length === 0 ? (
              <Card
                variant="glass"
                className="p-8 sm:p-12 text-center border-dashed border-[#FF2E93]/40"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF2E93]/15 border border-[#FF2E93]/40 text-[#FF85C8]">
                  <ImageIcon className="h-8 w-8" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#F4F1EA]">
                  {language === 'th'
                    ? 'ยังไม่มีรูปภาพในแกลเลอรี'
                    : 'No photos in the gallery yet'}
                </h3>
                <p className="mt-2 mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-[#B7BDCC]">
                  {isAdmin
                    ? language === 'th'
                      ? 'แกลเลอรีพร้อมสำหรับเพิ่มรูปภาพใหม่แล้ว กดปุ่มด้านล่างเพื่อเลือกไฟล์รูปจากเครื่อง (เลือกหลายรูปได้) หรือวางลิงก์รูปภาพได้เลยครับ'
                      : 'The gallery is ready for new photos. Upload images directly from your device or paste an image URL.'
                    : language === 'th'
                      ? 'ยังไม่มีรูปภาพในหมวดหมู่นี้ รอติดตามภาพบรรยากาศร้านและกิจกรรมจากทาง LOFT BAR RAMA 5 เร็ว ๆ นี้ครับ'
                      : 'No photos in this category yet. Fresh moments from LOFT BAR RAMA 5 will be added by our team soon.'}
                </p>
                {isAdmin && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      variant="primary"
                      size="md"
                      disabled={uploadingPhotos}
                      onClick={() => photoFileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" />
                      <span>
                        {uploadingPhotos
                          ? language === 'th'
                            ? 'กำลังอัปโหลด...'
                            : 'Uploading...'
                          : language === 'th'
                            ? 'เลือกไฟล์รูปจากเครื่อง'
                            : 'Upload Photos from Device'}
                      </span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        setAddPhotoOpen(true);
                        setAddVideoOpen(false);
                      }}
                    >
                      <ImagePlus className="h-4 w-4" />
                      <span>{language === 'th' ? 'เพิ่มรูปภาพ / วางลิงก์' : 'Add Photo / URL'}</span>
                    </Button>
                  </div>
                )}
              </Card>
            ) : (
              <>
                {activeCategory === 'all' && allVideos.length > 0 && (
                  <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
                    <ImageIcon className="h-5 w-5 text-[#35E8FF]" />
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA]">
                      {language === 'th'
                        ? `คลังรูปภาพ (${visiblePhotos.length})`
                        : `Photo Gallery (${visiblePhotos.length})`}
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                  {visiblePhotos.map((photo, index) => {
                    const catMeta = categoryMap.get(photo.category);
                    const catLabel =
                      language === 'th' ? catMeta?.labelTh ?? '' : catMeta?.labelEn ?? '';

                    return (
                      <article
                        key={photo.id}
                        className={`group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl bg-[#141A27]/90 border border-white/[0.1] transition-all duration-300 ${
                          catMeta?.style.cardHoverBorder ?? 'hover:border-[#FF6EC7]/70'
                        } hover:-translate-y-1 hover:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.9)]`}
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(index)}
                          aria-label={
                            language === 'th'
                              ? `เปิดดูภาพ ${photo.titleTh} ขนาดเต็ม`
                              : `View ${photo.titleEn} full size`
                          }
                          className="relative aspect-[4/5] w-full overflow-hidden bg-[#080B14] text-left cursor-zoom-in focus:outline-none"
                        >
                          <SafeImage
                            src={photo.src}
                            alt={language === 'th' ? photo.titleTh : photo.titleEn}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          />
                          <span className="pointer-events-none absolute top-2 right-2 sm:top-3 sm:right-3 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-[#080B14]/82 backdrop-blur-md border border-white/20 text-[#F4F1EA] opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                            <ZoomIn className="h-4 w-4" />
                          </span>
                        </button>

                        <div className="flex flex-1 flex-col justify-between p-3 sm:p-4 space-y-2">
                          <div>
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`h-2 w-2 rounded-full shrink-0 ${
                                    catMeta?.style.dotBg ?? 'bg-[#FF2E93]'
                                  }`}
                                />
                                <span
                                  className={`text-xs font-semibold truncate ${
                                    catMeta?.style.activeText ?? 'text-[#FF85C8]'
                                  }`}
                                >
                                  {catLabel}
                                </span>
                              </div>
                              {isAdmin && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditPhotoModal(photo)}
                                    title={
                                      language === 'th'
                                        ? 'แก้ไขชื่อภาพและข้อความใต้ภาพ'
                                        : 'Edit title & caption'
                                    }
                                    aria-label={
                                      language === 'th'
                                        ? 'แก้ไขชื่อภาพและข้อความใต้ภาพ'
                                        : 'Edit photo title and caption'
                                    }
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#9AA3B8] hover:border-[#35E8FF]/45 hover:bg-[#35E8FF]/15 hover:text-[#35E8FF] transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  {photo.isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCustomPhoto(photo)}
                                      title={language === 'th' ? 'ลบรูปภาพนี้' : 'Remove photo'}
                                      aria-label={language === 'th' ? 'ลบรูปภาพนี้' : 'Remove photo'}
                                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#9AA3B8] hover:border-[#FF5577]/45 hover:bg-[#FF5577]/15 hover:text-[#FF5577] transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                            <h3 className="mt-1.5 font-display text-base font-bold text-[#F4F1EA] leading-snug">
                              {language === 'th' ? photo.titleTh : photo.titleEn}
                            </h3>
                            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#B7BDCC] line-clamp-2">
                              {language === 'th' ? photo.subtitleTh : photo.subtitleEn}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* ================================================================
          ADMIN PHOTO TITLE & CAPTION EDIT MODAL
         ================================================================ */}
      {isAdmin && editingPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            language === 'th'
              ? 'แก้ไขชื่อภาพและข้อความใต้ภาพ'
              : 'Edit photo title and caption'
          }
          onClick={() => setEditingPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#35E8FF]/35 bg-[#121724] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.95)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#35E8FF]/15 border border-[#35E8FF]/35 text-[#35E8FF]">
                  <Pencil className="h-4 w-4" />
                </span>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                  {language === 'th'
                    ? 'แก้ไขชื่อภาพและข้อความใต้ภาพ'
                    : 'Edit Photo Title & Caption'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                aria-label={language === 'th' ? 'ปิดหน้าต่างแก้ไข' : 'Close editor'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-[#9AA3B8] hover:border-white/30 hover:bg-white/[0.1] hover:text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePhotoEdit} className="p-5 space-y-4">
              {/* Thumbnail preview */}
              <div className="flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-[#0B0F1A] p-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#080B14] border border-white/10">
                  <SafeImage
                    src={editingPhoto.src}
                    alt={editTitleTh || editingPhoto.titleTh}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#F4F1EA] truncate">
                    {editTitleTh.trim() || editingPhoto.titleTh}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9AA3B8] line-clamp-2">
                    {editSubtitleTh.trim() ||
                      (language === 'th' ? 'ยังไม่มีข้อความใต้ภาพ' : 'No caption yet')}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-photo-title-th"
                  className="block text-sm font-medium text-[#D7DDF0] mb-1.5"
                >
                  {language === 'th' ? 'ชื่อภาพ' : 'Photo Title'}
                </label>
                <input
                  id="edit-photo-title-th"
                  type="text"
                  required
                  value={editTitleTh}
                  onChange={(e) => {
                    setEditTitleTh(e.target.value);
                    if (editError) setEditError('');
                  }}
                  placeholder={
                    language === 'th'
                      ? 'เช่น บรรยากาศคืนวันศุกร์ LOFT BAR'
                      : 'e.g. Friday Night Vibes'
                  }
                  className="h-11 w-full rounded-xl bg-[#0B0F1A] border border-white/15 px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-photo-subtitle-th"
                  className="block text-sm font-medium text-[#D7DDF0] mb-1.5"
                >
                  {language === 'th' ? 'ข้อความใต้ภาพ' : 'Caption / Description'}
                </label>
                <textarea
                  id="edit-photo-subtitle-th"
                  rows={3}
                  value={editSubtitleTh}
                  onChange={(e) => setEditSubtitleTh(e.target.value)}
                  placeholder={
                    language === 'th'
                      ? 'พิมพ์ข้อความบรรยายใต้ภาพ เช่น ดนตรีสดทุกคืน บรรยากาศชิลล์ ๆ'
                      : 'Enter a photo caption or description...'
                  }
                  className="w-full rounded-xl bg-[#0B0F1A] border border-white/15 px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-photo-category"
                  className="block text-sm font-medium text-[#D7DDF0] mb-1.5"
                >
                  {language === 'th' ? 'หมวดหมู่' : 'Category'}
                </label>
                <select
                  id="edit-photo-category"
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(
                      e.target.value as Exclude<GalleryCategoryId, 'all' | 'videos'>
                    )
                  }
                  className="h-11 w-full rounded-xl bg-[#0B0F1A] border border-white/15 px-3.5 text-sm text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                >
                  {GALLERY_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'videos').map(
                    (cat) => (
                      <option key={cat.id} value={cat.id}>
                        {language === 'th' ? cat.labelTh : cat.labelEn}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Optional English Fields Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowEnglishEditFields((prev) => !prev)}
                  className="text-xs font-semibold text-[#7DF2FF] hover:underline cursor-pointer"
                >
                  {showEnglishEditFields
                    ? language === 'th'
                      ? 'ซ่อนช่องภาษาอังกฤษ'
                      : 'Hide English translation fields'
                    : language === 'th'
                      ? '+ กำหนดชื่อภาพและข้อความใต้ภาพภาษาอังกฤษแยกต่างหาก (ไม่บังคับ)'
                      : '+ Set separate English title & caption (optional)'}
                </button>

                {showEnglishEditFields && (
                  <div className="mt-3 space-y-3 rounded-xl border border-white/[0.08] bg-[#0B0F1A]/70 p-3.5">
                    <div>
                      <label
                        htmlFor="edit-photo-title-en"
                        className="block text-xs font-medium text-[#B7BDCC] mb-1"
                      >
                        Photo Title (English)
                      </label>
                      <input
                        id="edit-photo-title-en"
                        type="text"
                        value={editTitleEn}
                        onChange={(e) => setEditTitleEn(e.target.value)}
                        placeholder="Leave blank to use main title"
                        className="h-10 w-full rounded-lg bg-[#0E1320] border border-white/15 px-3 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-photo-subtitle-en"
                        className="block text-xs font-medium text-[#B7BDCC] mb-1"
                      >
                        Caption (English)
                      </label>
                      <textarea
                        id="edit-photo-subtitle-en"
                        rows={2}
                        value={editSubtitleEn}
                        onChange={(e) => setEditSubtitleEn(e.target.value)}
                        placeholder="Leave blank to use main caption"
                        className="w-full rounded-lg bg-[#0E1320] border border-white/15 px-3 py-2 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {editError && (
                <p className="text-sm font-medium text-[#FF5577]">{editError}</p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditingPhoto(null)}
                >
                  {language === 'th' ? 'ยกเลิก' : 'Cancel'}
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  <Check className="h-4 w-4" />
                  <span>{language === 'th' ? 'บันทึกการแก้ไข' : 'Save Changes'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          FULLSCREEN INTERACTIVE ZOOM LIGHTBOX WITH NEXT / PREV CONTROLS
         ================================================================ */}
      <ImageZoomModal
        item={
          activePhoto && lightboxIndex !== null
            ? {
                src: activePhoto.src,
                title: language === 'th' ? activePhoto.titleTh : activePhoto.titleEn,
                subtitle: language === 'th' ? activePhoto.subtitleTh : activePhoto.subtitleEn,
              }
            : null
        }
        onClose={() => setLightboxIndex(null)}
        onPrev={
          visiblePhotos.length > 1 && lightboxIndex !== null
            ? () =>
                setLightboxIndex(
                  (lightboxIndex - 1 + visiblePhotos.length) % visiblePhotos.length
                )
            : undefined
        }
        onNext={
          visiblePhotos.length > 1 && lightboxIndex !== null
            ? () => setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length)
            : undefined
        }
        counterLabel={
          lightboxIndex !== null ? `${lightboxIndex + 1} / ${visiblePhotos.length}` : undefined
        }
      />
    </div>
  );
}
