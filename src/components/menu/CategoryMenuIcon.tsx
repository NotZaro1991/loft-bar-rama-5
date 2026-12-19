import React from 'react';
import {
  Beef,
  Beer,
  ChefHat,
  Cigarette,
  Citrus,
  CookingPot,
  CupSoda,
  Flame,
  GlassWater,
  type LucideIcon,
  Martini,
  Package,
  Popcorn,
  Receipt,
  Salad,
  Snowflake,
  Tag,
  Utensils,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';

export interface CategoryIconTheme {
  Icon: LucideIcon;
  badgeClass: string;
  iconColorClass: string;
  labelColorClass: string;
}

const CATEGORY_ICON_MAP: Record<string, CategoryIconTheme> = {
  // 01. อาหารจานเดียว
  cat_01_single_dish: {
    Icon: Utensils,
    badgeClass:
      'bg-[#FFB000]/16 border-[#FFB000]/45 text-[#FFD166] shadow-[0_0_16px_-6px_rgba(255,176,0,0.75)]',
    iconColorClass: 'text-[#FFD166]',
    labelColorClass: 'text-[#FFD166]',
  },
  // 02. กับข้าว
  cat_02_side_dish: {
    Icon: ChefHat,
    badgeClass:
      'bg-[#FF7A3D]/16 border-[#FF7A3D]/45 text-[#FFA67A] shadow-[0_0_16px_-6px_rgba(255,122,61,0.75)]',
    iconColorClass: 'text-[#FFA67A]',
    labelColorClass: 'text-[#FFA67A]',
  },
  // 03. ต้มและหม้อไฟ
  cat_03_soup_hotpot: {
    Icon: CookingPot,
    badgeClass:
      'bg-[#FF4757]/16 border-[#FF4757]/45 text-[#FF8590] shadow-[0_0_16px_-6px_rgba(255,71,87,0.75)]',
    iconColorClass: 'text-[#FF8590]',
    labelColorClass: 'text-[#FF8590]',
  },
  // 04. ส้มตำและอาหารอีสาน
  cat_04_somtum_isan: {
    Icon: Citrus,
    badgeClass:
      'bg-[#39FF14]/14 border-[#39FF14]/45 text-[#7BFF63] shadow-[0_0_16px_-6px_rgba(57,255,20,0.7)]',
    iconColorClass: 'text-[#7BFF63]',
    labelColorClass: 'text-[#7BFF63]',
  },
  // 05. ยำ
  cat_05_yum_salad: {
    Icon: Salad,
    badgeClass:
      'bg-[#FF1493]/16 border-[#FF1493]/50 text-[#FF7AC6] shadow-[0_0_16px_-6px_rgba(255,20,147,0.75)]',
    iconColorClass: 'text-[#FF7AC6]',
    labelColorClass: 'text-[#FF7AC6]',
  },
  // 06. ของกินเล่นและอาหารทอด
  cat_06_snacks_fried: {
    Icon: Popcorn,
    badgeClass:
      'bg-[#FFD43B]/16 border-[#FFD43B]/45 text-[#FFE57F] shadow-[0_0_16px_-6px_rgba(255,212,59,0.75)]',
    iconColorClass: 'text-[#FFE57F]',
    labelColorClass: 'text-[#FFE57F]',
  },
  // 07. ย่าง
  cat_07_grill: {
    Icon: Flame,
    badgeClass:
      'bg-[#FF5E1A]/18 border-[#FF5E1A]/50 text-[#FF9966] shadow-[0_0_16px_-6px_rgba(255,94,26,0.75)]',
    iconColorClass: 'text-[#FF9966]',
    labelColorClass: 'text-[#FF9966]',
  },
  // 08. หมูกระทะและจิ้มจุ่ม
  cat_08_mookata_jimjum: {
    Icon: Beef,
    badgeClass:
      'bg-[#FF3E9D]/18 border-[#FF3E9D]/50 text-[#FF8CC5] shadow-[0_0_16px_-6px_rgba(255,62,157,0.75)]',
    iconColorClass: 'text-[#FF8CC5]',
    labelColorClass: 'text-[#FF8CC5]',
  },
  // 09. เบียร์ขวดและกระป๋อง
  cat_09_beer_bottle: {
    Icon: Beer,
    badgeClass:
      'bg-[#F59E0B]/18 border-[#F59E0B]/50 text-[#FCD34D] shadow-[0_0_16px_-6px_rgba(245,158,11,0.75)]',
    iconColorClass: 'text-[#FCD34D]',
    labelColorClass: 'text-[#FCD34D]',
  },
  // 10. เบียร์สด
  cat_10_beer_draft: {
    Icon: CupSoda,
    badgeClass:
      'bg-[#00F5FF]/15 border-[#00F5FF]/50 text-[#7DF7FF] shadow-[0_0_16px_-6px_rgba(0,245,255,0.75)]',
    iconColorClass: 'text-[#7DF7FF]',
    labelColorClass: 'text-[#7DF7FF]',
  },
  // 11. เบียร์โปรโมชั่น
  cat_11_beer_promo: {
    Icon: Tag,
    badgeClass:
      'bg-[#FF1493]/18 border-[#FF1493]/55 text-[#FF85D5] shadow-[0_0_16px_-6px_rgba(255,20,147,0.8)]',
    iconColorClass: 'text-[#FF85D5]',
    labelColorClass: 'text-[#FF85D5]',
  },
  // 12. เบียร์โปรโมชั่นยกลัง
  cat_12_beer_case: {
    Icon: Package,
    badgeClass:
      'bg-[#9D00FF]/18 border-[#9D00FF]/55 text-[#D19CFF] shadow-[0_0_16px_-6px_rgba(157,0,255,0.8)]',
    iconColorClass: 'text-[#D19CFF]',
    labelColorClass: 'text-[#D19CFF]',
  },
  // 13. โซจูและซันมุล
  cat_13_soju_sunmool: {
    Icon: Wine,
    badgeClass:
      'bg-[#34D399]/16 border-[#34D399]/50 text-[#86EFAC] shadow-[0_0_16px_-6px_rgba(52,211,153,0.75)]',
    iconColorClass: 'text-[#86EFAC]',
    labelColorClass: 'text-[#86EFAC]',
  },
  // 14. เหล้า
  cat_14_spirits: {
    Icon: Martini,
    badgeClass:
      'bg-[#C084FC]/18 border-[#C084FC]/50 text-[#E9D5FF] shadow-[0_0_16px_-6px_rgba(192,132,252,0.75)]',
    iconColorClass: 'text-[#E9D5FF]',
    labelColorClass: 'text-[#E9D5FF]',
  },
  // 15. เครื่องดื่มไม่มีแอลกอฮอล์
  cat_15_non_alcohol: {
    Icon: GlassWater,
    badgeClass:
      'bg-[#00BFFF]/16 border-[#00BFFF]/50 text-[#7AD9FF] shadow-[0_0_16px_-6px_rgba(0,191,255,0.75)]',
    iconColorClass: 'text-[#7AD9FF]',
    labelColorClass: 'text-[#7AD9FF]',
  },
  // 16. บุหรี่
  cat_16_cigarettes: {
    Icon: Cigarette,
    badgeClass:
      'bg-[#94A3B8]/16 border-[#94A3B8]/40 text-[#CBD5E1] shadow-[0_0_14px_-6px_rgba(148,163,184,0.5)]',
    iconColorClass: 'text-[#CBD5E1]',
    labelColorClass: 'text-[#CBD5E1]',
  },
  // 17. น้ำแข็งและของเพิ่มเติม
  cat_17_ice_extras: {
    Icon: Snowflake,
    badgeClass:
      'bg-[#38BDF8]/16 border-[#38BDF8]/50 text-[#BAE6FD] shadow-[0_0_16px_-6px_rgba(56,189,248,0.75)]',
    iconColorClass: 'text-[#BAE6FD]',
    labelColorClass: 'text-[#BAE6FD]',
  },
  // 18. ค่าบริการและรายการอื่น ๆ
  cat_18_services_other: {
    Icon: Receipt,
    badgeClass:
      'bg-[#F4C76A]/16 border-[#F4C76A]/45 text-[#FCE0A6] shadow-[0_0_16px_-6px_rgba(244,199,106,0.65)]',
    iconColorClass: 'text-[#FCE0A6]',
    labelColorClass: 'text-[#FCE0A6]',
  },
};

const DEFAULT_THEME: CategoryIconTheme = {
  Icon: UtensilsCrossed,
  badgeClass:
    'bg-[#00F5FF]/14 border-[#00F5FF]/40 text-[#7DF7FF] shadow-[0_0_16px_-6px_rgba(0,245,255,0.6)]',
  iconColorClass: 'text-[#7DF7FF]',
  labelColorClass: 'text-[#7DF7FF]',
};

export function getCategoryIconTheme(categoryId?: string, categoryName?: string): CategoryIconTheme {
  if (categoryId && CATEGORY_ICON_MAP[categoryId]) {
    return CATEGORY_ICON_MAP[categoryId];
  }

  // Prefix fallback (cat_01 .. cat_18)
  if (categoryId) {
    for (const [key, theme] of Object.entries(CATEGORY_ICON_MAP)) {
      const prefix = key.slice(0, 6); // e.g. cat_01
      if (categoryId.startsWith(prefix)) {
        return theme;
      }
    }
  }

  // Keyword fallback for any custom admin-added category
  const hay = `${categoryId ?? ''} ${categoryName ?? ''}`.toLowerCase();
  if (hay.includes('จานเดียว') || hay.includes('single')) return CATEGORY_ICON_MAP.cat_01_single_dish;
  if (hay.includes('กับข้าว') || hay.includes('side')) return CATEGORY_ICON_MAP.cat_02_side_dish;
  if (hay.includes('ต้ม') || hay.includes('หม้อไฟ') || hay.includes('soup')) return CATEGORY_ICON_MAP.cat_03_soup_hotpot;
  if (hay.includes('ส้มตำ') || hay.includes('อีสาน') || hay.includes('somtum')) return CATEGORY_ICON_MAP.cat_04_somtum_isan;
  if (hay.includes('ยำ') || hay.includes('salad')) return CATEGORY_ICON_MAP.cat_05_yum_salad;
  if (hay.includes('ทอด') || hay.includes('กินเล่น') || hay.includes('snack')) return CATEGORY_ICON_MAP.cat_06_snacks_fried;
  if (hay.includes('ย่าง') || hay.includes('grill')) return CATEGORY_ICON_MAP.cat_07_grill;
  if (hay.includes('หมูกระทะ') || hay.includes('จิ้มจุ่ม')) return CATEGORY_ICON_MAP.cat_08_mookata_jimjum;
  if (hay.includes('เบียร์สด') || hay.includes('draft')) return CATEGORY_ICON_MAP.cat_10_beer_draft;
  if (hay.includes('ยกลัง') || hay.includes('case')) return CATEGORY_ICON_MAP.cat_12_beer_case;
  if (hay.includes('โปร') || hay.includes('promo')) return CATEGORY_ICON_MAP.cat_11_beer_promo;
  if (hay.includes('เบียร์') || hay.includes('beer')) return CATEGORY_ICON_MAP.cat_09_beer_bottle;
  if (hay.includes('โซจู') || hay.includes('ซันมุล') || hay.includes('soju')) return CATEGORY_ICON_MAP.cat_13_soju_sunmool;
  if (hay.includes('เหล้า') || hay.includes('spirit')) return CATEGORY_ICON_MAP.cat_14_spirits;
  if (hay.includes('ไม่มีแอลกอฮอล์') || hay.includes('น้ำเปล่า') || hay.includes('มิกเซอร์')) return CATEGORY_ICON_MAP.cat_15_non_alcohol;
  if (hay.includes('บุหรี่') || hay.includes('tobacco')) return CATEGORY_ICON_MAP.cat_16_cigarettes;
  if (hay.includes('น้ำแข็ง') || hay.includes('ice')) return CATEGORY_ICON_MAP.cat_17_ice_extras;
  if (hay.includes('บริการ') || hay.includes('service')) return CATEGORY_ICON_MAP.cat_18_services_other;

  return DEFAULT_THEME;
}

interface CategoryMenuIconProps {
  categoryId?: string;
  categoryName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  inline?: boolean;
  className?: string;
}

const BADGE_SIZE: Record<'xs' | 'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  xs: { box: 'h-7 w-7 rounded-lg', icon: 'h-3.5 w-3.5' },
  sm: { box: 'h-9 w-9 rounded-xl', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
};

/**
 * Distinct Neon Category Icon for all 18 LOFT BAR RAMA 5 menu categories.
 */
export function CategoryMenuIcon({
  categoryId,
  categoryName,
  size = 'md',
  inline = false,
  className = '',
}: CategoryMenuIconProps) {
  const theme = getCategoryIconTheme(categoryId, categoryName);
  const { Icon } = theme;
  const dims = BADGE_SIZE[size];

  if (inline) {
    return (
      <Icon
        aria-hidden="true"
        className={`${dims.icon} shrink-0 ${theme.iconColorClass} ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border ${dims.box} ${theme.badgeClass} ${className}`}
    >
      <Icon className={dims.icon} />
    </span>
  );
}
