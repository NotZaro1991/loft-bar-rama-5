import { Announcement, SiteSettings } from '../types/domain';
import { LOFT_BRAND_IMAGES } from './designTokens';

/**
 * Verified baseline business configuration for LOFT BAR Rama 5.
 * In Phase 5, these defaults hydrate from GET /api/v1/site (Cloudflare D1)
 * and remain editable via the protected /admin settings panel.
 */
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand_name: 'LOFT BAR RAMA 5',
  hero_title_en: 'YOUR NIGHT, YOUR MOMENT.',
  hero_title_th: 'YOUR NIGHT, YOUR MOMENT.',
  hero_subtitle_th:
    'พื้นที่สังสรรค์ยามค่ำคืนสไตล์ Camping Chill ย่านพระราม 5 ผสานเสียงดนตรีสด อาหารรสชาติเข้มข้น และบรรยากาศเชียร์ฟุตบอลจอยักษ์บนถนนนครอินทร์',
  hero_subtitle_en:
    'An open-air Camping Chill dining garden and loft lounge in Rama 5, Nonthaburi — pairing live music, crafted Thai cuisine, and big-screen match nights.',
  hero_media_type: 'image',
  hero_media_url: LOFT_BRAND_IMAGES.hero,
  hero_video_poster_url: LOFT_BRAND_IMAGES.hero,
  about_story_th:
    'LOFT BAR พระราม 5 ออกแบบขึ้นเพื่อให้ทุกค่ำคืนหลังเลิกงานและวันหยุดของคุณเป็นช่วงเวลาที่ผ่อนคลายอย่างแท้จริง ด้วยลานกลางแจ้งสไตล์แคมป์ปิ้งภายใต้แสงไฟวอร์มไลท์ โครงสร้างลอฟท์เท่เรียบง่าย เวทีดนตรีสดที่ใกล้ชิด และโซนจอใหญ่สำหรับค่ำคืนแมตช์สำคัญ',
  about_story_en:
    'Designed as an architectural retreat on Nakhon In Road, LOFT BAR blends open-air camping comfort with industrial loft warmth — bringing together unhurried evening dining, live acoustic performances, and match-night energy in Nonthaburi.',
  address_th: '67 ถนนนครอินทร์ ตำบลตลาดขวัญ อำเภอเมืองนนทบุรี จังหวัดนนทบุรี 11000',
  address_en: '67 Nakhon In Road, Talat Khwan, Mueang Nonthaburi, Nonthaburi 11000, Thailand',
  business_hours_th: 'เปิดบริการทุกวัน 18:00–00:00 น.',
  business_hours_en: 'Open Daily, 18:00–00:00',
  timezone: 'Asia/Bangkok',
  phone_number: '',
  line_oa_url: '',
  instagram_url: 'https://www.instagram.com/loftbarrama5/',
  facebook_url: 'https://www.facebook.com/search/top?q=loft%20bar%20rama5',
  google_maps_embed_url:
    'https://www.google.com/maps?q=67+Nakhon+In+Road,+Talat+Khwan,+Mueang+Nonthaburi,+Nonthaburi+11000,+Thailand&output=embed',
  google_maps_directions_url:
    'https://www.google.com/maps/search/?api=1&query=67+Nakhon+In+Road,+Talat+Khwan,+Mueang+Nonthaburi,+Nonthaburi+11000,+Thailand',
  seo_title_th: 'LOFT BAR พระราม 5 – Camping Chill, ดนตรีสด & ดูกีฬา นนทบุรี',
  seo_title_en: 'LOFT BAR Rama 5 – Camping Chill, Live Music & Football Viewing in Nonthaburi',
  seo_description_th:
    'LOFT BAR พระราม 5 นนทบุรี ร้านอาหารบรรยากาศ Camping Chill ดนตรีสด และชมฟุตบอลจอยักษ์ ถนนนครอินทร์ เปิดบริการทุกวัน 18:00–00:00 น.',
  seo_description_en:
    'Visit LOFT BAR on Nakhon In Road, Rama 5, Nonthaburi for open-air Camping Chill dining, live music, and football viewing. Open daily 18:00–00:00.',
  google_analytics_id: '',
  google_search_console_verification: '',
  age_verification_enabled: false,
  regulated_content_enabled: false,
  announcement_speed_seconds: 34,
  maintenance_mode: false,
  footer_note_th: 'LOFT BAR พระราม 5 · นนทบุรี · เปิดบริการทุกวัน 18:00–00:00 น.',
  footer_note_en: 'LOFT BAR Rama 5 · Nonthaburi · Open Daily 18:00–00:00',
};

/**
 * Operational announcement defaults (no fabricated promotions or invented events).
 * Replaced dynamically by live D1 records from GET /api/v1/announcements in Phase 5.
 */
export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1,
    title_th: 'เวลาเปิดบริการ',
    title_en: 'Opening Hours',
    content_th: 'LOFT BAR พระราม 5 เปิดให้บริการทุกวัน 18:00–00:00 น. · 67 ถนนนครอินทร์ นนทบุรี',
    content_en: 'LOFT BAR Rama 5 is open daily from 18:00 to 00:00 · 67 Nakhon In Road, Nonthaburi',
    announcement_type: 'hours',
    priority: 1,
    animation_type: 'scroll_left',
    display_position: 'top_ticker',
    bg_color: null,
    text_color: null,
    start_at: null,
    end_at: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 2,
    title_th: 'บรรยากาศร้าน',
    title_en: 'Venue Atmosphere',
    content_th: 'โซนลาน Camping Chill กลางแจ้ง พร้อมเวทีดนตรีสดและจอใหญ่ชมการแข่งขันฟุตบอล',
    content_en: 'Open-air Camping Chill lawn, intimate live music lounge, and big-screen match viewing',
    announcement_type: 'important',
    priority: 2,
    animation_type: 'scroll_left',
    display_position: 'top_ticker',
    bg_color: null,
    text_color: null,
    start_at: null,
    end_at: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
];
