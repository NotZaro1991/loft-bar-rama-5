export type Language = 'th' | 'en';

export type AdminRole = 'admin' | 'editor';

export type ComplianceStatus = 'approved_public' | 'restricted_review' | 'disabled';

export type MediaType = 'image' | 'video';

export type VideoProvider = 'youtube' | 'vimeo' | 'r2';

export type AnnouncementType =
  | 'important'
  | 'event'
  | 'temporary'
  | 'hours'
  | 'holiday'
  | 'emergency';

export type AnnouncementAnimation =
  | 'scroll_left'
  | 'fade'
  | 'soft_neon_glow'
  | 'subtle_pulse'
  | 'static'
  | 'slide';

export type AnnouncementPosition = 'top_ticker' | 'hero_panel' | 'page_banner';

export type EventCategory = 'live_music' | 'football_match' | 'special_event';

export type EventStatus = 'draft' | 'published' | 'archived';

export type ContactStatus = 'new' | 'read' | 'resolved' | 'archived';

export interface AdminUser {
  id: number;
  firebase_uid: string;
  email: string;
  display_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuCategory {
  id: number;
  name_th: string;
  name_en: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name_th: string;
  name_en: string;
  description_th: string;
  description_en: string;
  image_url: string | null;
  price: number;
  is_available: boolean;
  is_featured: boolean;
  dietary_info: string | null;
  compliance_status: ComplianceStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface GalleryAlbum {
  id: number;
  title_th: string;
  title_en: string;
  description: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
}

export interface MediaAsset {
  id: number;
  album_id: number | null;
  media_type: MediaType;
  file_name: string;
  file_url: string;
  thumbnail_url: string | null;
  alt_text: string | null;
  caption_th?: string | null;
  caption_en?: string | null;
  file_size: number;
  display_order: number;
  is_published: boolean;
  created_at: string;
}

export interface VideoItem {
  id: number;
  title_th: string;
  title_en: string;
  description: string | null;
  provider: VideoProvider;
  video_url: string;
  thumbnail_url: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
}

export interface Announcement {
  id: number;
  title_th: string;
  title_en: string;
  content_th: string;
  content_en: string;
  announcement_type: AnnouncementType;
  priority: number;
  animation_type: AnnouncementAnimation;
  display_position: AnnouncementPosition;
  bg_color: string | null;
  text_color: string | null;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventItem {
  id: number;
  category: EventCategory;
  title_th: string;
  title_en: string;
  description_th: string;
  description_en: string;
  artist_name: string | null;
  event_date: string;
  schedule_time: string | null;
  poster_url: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface ContactSubmission {
  id: number;
  name: string;
  contact_method: string;
  message: string;
  status: ContactStatus;
  retention_expiry: string | null;
  created_at: string;
}

export interface AuditLog {
  id: number;
  admin_uid: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  created_at: string;
}

export interface ConsentRecord {
  id: number;
  consent_type: 'analytics' | 'contact_form' | 'age_gate';
  consent_version: string;
  accepted_at: string;
  retention_expiry: string;
}

export interface SiteSettings {
  brand_name: string;
  hero_title_en: string;
  hero_title_th: string;
  hero_subtitle_th: string;
  hero_subtitle_en: string;
  hero_media_type: 'image' | 'video';
  hero_media_url: string;
  hero_video_poster_url: string;
  about_story_th: string;
  about_story_en: string;
  address_th: string;
  address_en: string;
  business_hours_th: string;
  business_hours_en: string;
  timezone: string;
  phone_number: string;
  line_oa_url: string;
  instagram_url: string;
  facebook_url: string;
  google_maps_embed_url: string;
  google_maps_directions_url: string;
  seo_title_th: string;
  seo_title_en: string;
  seo_description_th: string;
  seo_description_en: string;
  google_analytics_id: string;
  google_search_console_verification: string;
  age_verification_enabled: boolean;
  regulated_content_enabled: boolean;
  announcement_speed_seconds: number;
  maintenance_mode: boolean;
  footer_note_th: string;
  footer_note_en: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
