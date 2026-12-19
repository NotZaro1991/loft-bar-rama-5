import React, { useEffect, useState } from 'react';
import { LOCAL_MEDIA_PREFIX, resolveMediaUri } from '../../utils/localMediaStore';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'LOFT BAR RAMA 5',
  loading = 'lazy',
  fetchPriority = 'auto',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    src && !src.startsWith(LOCAL_MEDIA_PREFIX) ? src : null
  );

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    if (!src) {
      setResolvedSrc(null);
      return;
    }

    if (!src.startsWith(LOCAL_MEDIA_PREFIX)) {
      setResolvedSrc(src);
      return;
    }

    void resolveMediaUri(src).then((url) => {
      if (!cancelled) {
        setResolvedSrc(url);
        if (!url) setFailed(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#141720] via-[#0F1117] to-[#07080B] border border-white/[0.06] text-center px-6 py-8 ${className}`}
      >
        <span className="font-display text-lg font-semibold tracking-wider text-[#FF6EC7]">
          {fallbackTitle}
        </span>
        <span className="mt-1.5 text-xs text-[#7C8499] max-w-[24ch]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
