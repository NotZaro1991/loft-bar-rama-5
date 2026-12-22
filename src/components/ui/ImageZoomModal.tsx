import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SafeImage } from './SafeImage';

export interface ZoomableImageItem {
  src: string;
  title: string;
  subtitle?: string;
  alt?: string;
}

interface ImageZoomModalProps {
  item: ZoomableImageItem | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  counterLabel?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 0.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export function ImageZoomModal({
  item,
  onClose,
  onPrev,
  onNext,
  counterLabel,
}: ImageZoomModalProps) {
  const { language } = useLanguage();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset zoom whenever the displayed image changes or modal opens
  useEffect(() => {
    resetZoom();
  }, [item?.src, resetZoom]);

  // Lock body scroll while open
  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [item]);

  const clampOffset = useCallback((x: number, y: number, targetScale: number) => {
    if (targetScale <= 1) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const maxX = stage ? ((stage.clientWidth * (targetScale - 1)) / 2) + 40 : 300 * targetScale;
    const maxY = stage ? ((stage.clientHeight * (targetScale - 1)) / 2) + 40 : 300 * targetScale;
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const applyScale = useCallback(
    (nextScaleRaw: number) => {
      const nextScale = clamp(Math.round(nextScaleRaw * 100) / 100, MIN_SCALE, MAX_SCALE);
      setScale(nextScale);
      setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
    },
    [clampOffset]
  );

  const handleZoomIn = useCallback(() => {
    applyScale(scale + ZOOM_STEP);
  }, [applyScale, scale]);

  const handleZoomOut = useCallback(() => {
    applyScale(scale - ZOOM_STEP);
  }, [applyScale, scale]);

  const handleToggleDoubleZoom = useCallback(() => {
    if (scale > 1.1) {
      resetZoom();
    } else {
      applyScale(2.25);
    }
  }, [applyScale, resetZoom, scale]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        applyScale(scale + ZOOM_STEP);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        applyScale(scale - ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        resetZoom();
      } else if (event.key === 'ArrowLeft' && onPrev) {
        onPrev();
      } else if (event.key === 'ArrowRight' && onNext) {
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyScale, item, onClose, onNext, onPrev, resetZoom, scale]);

  // Attach non-passive native wheel listener so preventDefault() never triggers passive-listener warnings
  useEffect(() => {
    const stage = stageRef.current;
    if (!item || !stage) return;
    const onNativeWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.35 : -0.35;
      applyScale(scale + delta);
    };
    stage.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onNativeWheel);
  }, [applyScale, item, scale]);

  if (!item) return null;

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.pointerType === 'touch') return; // handled by touch handlers for pinch + pan
    if (scale <= 1) return;
    event.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.pointerType === 'touch' || !isDragging || !dragStartRef.current) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, scale));
  };

  const handlePointerUp: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.pointerType === 'touch') return;
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (event.touches.length === 2) {
      const dist = getTouchDistance(event.touches[0], event.touches[1]);
      pinchStartRef.current = { dist, scale };
      dragStartRef.current = null;
      setIsDragging(false);
    } else if (event.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapTimeRef.current < 280) {
        lastTapTimeRef.current = 0;
        handleToggleDoubleZoom();
        return;
      }
      lastTapTimeRef.current = now;

      if (scale > 1) {
        setIsDragging(true);
        dragStartRef.current = {
          x: event.touches[0].clientX,
          y: event.touches[0].clientY,
          ox: offset.x,
          oy: offset.y,
        };
      }
    }
  };

  const handleTouchMove: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (event.touches.length === 2 && pinchStartRef.current) {
      const dist = getTouchDistance(event.touches[0], event.touches[1]);
      if (pinchStartRef.current.dist > 0) {
        const ratio = dist / pinchStartRef.current.dist;
        applyScale(pinchStartRef.current.scale * ratio);
      }
    } else if (event.touches.length === 1 && dragStartRef.current && scale > 1) {
      const dx = event.touches[0].clientX - dragStartRef.current.x;
      const dy = event.touches[0].clientY - dragStartRef.current.y;
      setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, scale));
    }
  };

  const handleTouchEnd: React.TouchEventHandler<HTMLDivElement> = (event) => {
    if (event.touches.length < 2) {
      pinchStartRef.current = null;
    }
    if (event.touches.length === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const zoomPercent = Math.round(scale * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex flex-col bg-[#05060C]/96 backdrop-blur-xl"
    >
      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.1] bg-[#080B14]/90 px-3.5 py-3 sm:px-6"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-display text-sm sm:text-base font-bold text-[#F8F6F0]">
              {item.title}
            </p>
            {counterLabel && (
              <span className="font-mono-tabular shrink-0 rounded-md bg-white/[0.08] px-2 py-0.5 text-xs font-semibold text-[#35E8FF]">
                {counterLabel}
              </span>
            )}
          </div>
          {item.subtitle && (
            <p className="mt-0.5 truncate text-xs sm:text-sm text-[#B8C2D8]">{item.subtitle}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={language === 'th' ? 'ปิดภาพขยาย' : 'Close enlarged image'}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] text-[#F8F6F0] hover:border-[#00F5FF] hover:text-[#00F5FF] transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Interactive Zoom Stage */}
      <div
        ref={stageRef}
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget && scale <= 1) {
            onClose();
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6 select-none touch-none ${
          scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        {onPrev && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
            aria-label={language === 'th' ? 'ภาพก่อนหน้า' : 'Previous photo'}
            className="absolute left-2 sm:left-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#080B14]/85 text-[#F8F6F0] hover:border-[#FF2E93] hover:text-[#FF85C8] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <div
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={handleToggleDoubleZoom}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="flex max-h-full max-w-full items-center justify-center will-change-transform"
        >
          <SafeImage
            src={item.src}
            alt={item.alt || item.title}
            loading="eager"
            className="max-h-[calc(100vh-11.5rem)] max-w-[94vw] sm:max-w-[88vw] w-auto h-auto rounded-xl border border-white/15 object-contain shadow-[0_24px_72px_rgba(0,0,0,0.95)] pointer-events-none"
          />
        </div>

        {onNext && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            aria-label={language === 'th' ? 'ภาพถัดไป' : 'Next photo'}
            className="absolute right-2 sm:right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#080B14]/85 text-[#F8F6F0] hover:border-[#FF2E93] hover:text-[#FF85C8] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Bottom Zoom Controls & Mobile Gesture Hint */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex shrink-0 flex-col items-center gap-2 border-t border-white/[0.1] bg-[#080B14]/92 px-4 py-3 sm:flex-row sm:justify-between sm:px-6"
      >
        <p className="text-center text-xs text-[#9AA6BE] sm:text-left">
          {language === 'th'
            ? 'แตะสองครั้งหรือถ่างนิ้วเพื่อซูม · ลากเพื่อเลื่อนดูรายละเอียด'
            : 'Double-tap or pinch to zoom · Drag to pan details'}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label={language === 'th' ? 'ซูมออก' : 'Zoom out'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#F8F6F0] hover:border-[#00F5FF] hover:text-[#00F5FF] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            aria-label={language === 'th' ? 'รีเซ็ตขนาดภาพ' : 'Reset zoom'}
            className="inline-flex h-10 min-w-[76px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 font-mono-tabular text-xs font-bold text-[#35E8FF] hover:border-[#00F5FF] transition-colors cursor-pointer"
          >
            <span>{zoomPercent}%</span>
            {scale > 1 && <RotateCcw className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label={language === 'th' ? 'ซูมเข้า' : 'Zoom in'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#F8F6F0] hover:border-[#00F5FF] hover:text-[#00F5FF] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
