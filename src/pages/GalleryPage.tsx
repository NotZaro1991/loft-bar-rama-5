import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Link2,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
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

const VIDEO_STORAGE_KEY = 'loftbar_gallery_videos_v1';
const LEGACY_CUSTOM_PHOTOS_KEYS = ['loftbar_gallery_custom_photos_v1'];
const CUSTOM_PHOTOS_STORAGE_KEY = 'loftbar_gallery_custom_photos_v2';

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

const GALLERY_PHOTOS: GalleryPhotoItem[] = [];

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

  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Custom uploaded / URL photos state (persisted via IndexedDB + localStorage)
  const [customPhotos, setCustomPhotos] = useState<GalleryPhotoItem[]>(readCustomPhotos);
  const [addPhotoOpen, setAddPhotoOpen] = useState(false);
  const [photoCategoryInput, setPhotoCategoryInput] =
    useState<Exclude<GalleryCategoryId, 'all' | 'videos'>>('atmosphere');
  const [photoTitleInput, setPhotoTitleInput] = useState('');
  const [photoSubtitleInput, setPhotoSubtitleInput] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoFormError, setPhotoFormError] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Videos state (saved URLs + persisted IndexedDB local videos + hero video if configured)
  const [savedVideos, setSavedVideos] = useState<GalleryVideoItem[]>(readSavedVideos);
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoFormError, setVideoFormError] = useState('');
  const [uploadingVideos, setUploadingVideos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allPhotos = useMemo<GalleryPhotoItem[]>(
    () => [...customPhotos, ...GALLERY_PHOTOS],
    [customPhotos]
  );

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

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxIndex(null);
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePhotos.length
        );
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, visiblePhotos.length]);

  const handleLocalPhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleRemoveCustomPhoto = (photo: GalleryPhotoItem) => {
    void deleteLocalMediaUri(photo.src);
    setCustomPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    setLightboxIndex(null);
  };

  const handleClearAllPhotos = () => {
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
                ? 'รวมภาพบรรยากาศร้าน อาหารและเครื่องดื่ม โปรโมชั่น อีเวนต์ปาร์ตี้ ดนตรีสด เชียร์ฟุตบอล และคลังไฟล์วิดีโอ เลือกชมตามหมวดหมู่แท็ปสีนีออนได้เลยครับ'
                : 'Explore venue vibes, signature food & drinks, special promotions, party nights, live football, and video clips using the neon category tabs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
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
        </div>

        {/* Always-mounted file input so 1-click upload works from both header panel & empty state */}
        <input
          ref={photoFileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleLocalPhotoUpload(e)}
          className="hidden"
        />

        {/* Direct Photo Upload Panel (Multi-file Device Upload + URL) */}
        {addPhotoOpen && (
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
                className="p-1.5 rounded-lg text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer"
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
                  {language === 'th' ? 'คำอธิบายสั้น (ไม่บังคับ)' : 'Caption (Optional)'}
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

            {customPhotos.length > 0 && (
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
            </div>

            {/* Add Video URL Form */}
            {addVideoOpen && (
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
                      className="p-1.5 rounded-lg text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer"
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
                  {language === 'th'
                    ? 'คุณสามารถกดปุ่ม "เลือกไฟล์วิดีโอ (MP4)" เพื่อเปิดดูคลิปจากเครื่อง หรือกด "วางลิงก์วิดีโอ" เพื่อเพิ่มคลิปจาก YouTube, Vimeo หรือไฟล์วิดีโอของร้านได้เลยครับ'
                    : 'Click "Choose Video File" to play local MP4/WebM clips or "Add Video URL" to embed YouTube, Vimeo, or direct MP4 links.'}
                </p>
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
                      {vid.id !== 'site-hero-video' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveVideo(vid)}
                          aria-label={language === 'th' ? 'ลบวิดีโอ' : 'Remove video'}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[#9AA3B8] hover:bg-[#FF5577]/20 hover:text-[#FF5577] cursor-pointer"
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
                  {language === 'th'
                    ? 'แกลเลอรีพร้อมสำหรับเพิ่มรูปภาพใหม่แล้ว กดปุ่มด้านล่างเพื่อเลือกไฟล์รูปจากเครื่อง (เลือกหลายรูปได้) หรือวางลิงก์รูปภาพได้เลยครับ'
                    : 'The gallery is clean and ready for your new photos. Upload images directly from your device or paste an image URL.'}
                </p>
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

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visiblePhotos.map((photo, index) => {
                    const catMeta = categoryMap.get(photo.category);
                    const catLabel =
                      language === 'th' ? catMeta?.labelTh ?? '' : catMeta?.labelEn ?? '';

                    return (
                      <article
                        key={photo.id}
                        className={`group flex flex-col overflow-hidden rounded-2xl bg-[#141A27]/90 border border-white/[0.1] transition-all duration-300 ${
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
                          className="relative aspect-[4/5] w-full overflow-hidden bg-[#080B14] text-left cursor-pointer focus:outline-none"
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
                          <span className="pointer-events-none absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#080B14]/78 backdrop-blur-md border border-white/15 text-[#F4F1EA] opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <ZoomIn className="h-4 w-4" />
                          </span>
                        </button>

                        <div className="flex flex-1 flex-col justify-between p-4 space-y-2.5">
                          <div>
                            <div className="flex items-center justify-between gap-2">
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
                              {photo.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomPhoto(photo)}
                                  aria-label={language === 'th' ? 'ลบรูปภาพนี้' : 'Remove photo'}
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#9AA3B8] hover:bg-[#FF5577]/15 hover:text-[#FF5577] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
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
          FULLSCREEN LIGHTBOX MODAL WITH NEXT / PREV CONTROLS
         ================================================================ */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={language === 'th' ? activePhoto.titleTh : activePhoto.titleEn}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070D]/94 backdrop-blur-xl p-3 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[94vh] w-full max-w-4xl flex-col items-center"
          >
            {/* Top Bar */}
            <div className="mb-3 flex w-full items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold text-[#F4F1EA] truncate">
                  {language === 'th' ? activePhoto.titleTh : activePhoto.titleEn}
                </p>
                <p className="font-mono-tabular text-xs text-[#35E8FF]">
                  {lightboxIndex + 1} / {visiblePhotos.length}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setLightboxIndex(null)}>
                <X className="h-4 w-4" />
                <span>{language === 'th' ? 'ปิด' : 'Close'}</span>
              </Button>
            </div>

            {/* Image & Prev/Next Controls */}
            <div className="relative flex w-full items-center justify-center">
              {visiblePhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + visiblePhotos.length) % visiblePhotos.length
                    )
                  }
                  aria-label={language === 'th' ? 'ภาพก่อนหน้า' : 'Previous photo'}
                  className="absolute left-1 sm:left-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#080B14]/85 border border-white/20 text-[#F4F1EA] hover:border-[#FF2E93] hover:text-[#FF85C8] cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}

              <SafeImage
                src={activePhoto.src}
                alt={language === 'th' ? activePhoto.titleTh : activePhoto.titleEn}
                className="max-h-[76vh] w-auto max-w-full rounded-2xl border border-[#FF2E93]/40 shadow-2xl object-contain"
              />

              {visiblePhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length)
                  }
                  aria-label={language === 'th' ? 'ภาพถัดไป' : 'Next photo'}
                  className="absolute right-1 sm:right-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#080B14]/85 border border-white/20 text-[#F4F1EA] hover:border-[#FF2E93] hover:text-[#FF85C8] cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>

            <p className="mt-3 text-center text-sm text-[#D7DDF0] max-w-2xl">
              {language === 'th' ? activePhoto.subtitleTh : activePhoto.subtitleEn}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
