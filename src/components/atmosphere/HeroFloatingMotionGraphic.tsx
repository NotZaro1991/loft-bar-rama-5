import React from 'react';

const HERO_3D_ASSETS = {
  beer: '/src/assets/images/hero_3d_beer.png',
  cocktail: '/src/assets/images/hero_3d_cocktail.png',
  fries: '/src/assets/images/hero_3d_fries.png',
  tomyum: '/src/assets/images/hero_3d_tomyum.png',
} as const;

interface FloatingNoteSpec {
  id: string;
  left: string;
  top: string;
  size: number;
  color: string;
  glow: string;
  delay: string;
  double?: boolean;
}

const MUSICAL_NOTES: FloatingNoteSpec[] = [
  {
    id: 'note-1',
    left: '48%',
    top: '7%',
    size: 17,
    color: '#FF47B6',
    glow: 'drop-shadow(0 0 9px rgba(255, 20, 147, 0.92))',
    delay: '0s',
    double: true,
  },
  {
    id: 'note-2',
    left: '87%',
    top: '44%',
    size: 15,
    color: '#00F5FF',
    glow: 'drop-shadow(0 0 9px rgba(0, 245, 255, 0.92))',
    delay: '-2s',
  },
  {
    id: 'note-3',
    left: '8%',
    top: '46%',
    size: 16,
    color: '#C084FC',
    glow: 'drop-shadow(0 0 9px rgba(157, 0, 255, 0.92))',
    delay: '-4s',
  },
  {
    id: 'note-4',
    left: '48%',
    top: '49%',
    size: 14,
    color: '#00F5FF',
    glow: 'drop-shadow(0 0 8px rgba(0, 245, 255, 0.88))',
    delay: '-6s',
    double: true,
  },
  {
    id: 'note-5',
    left: '51%',
    top: '89%',
    size: 14,
    color: '#FF47B6',
    glow: 'drop-shadow(0 0 8px rgba(255, 20, 147, 0.88))',
    delay: '-3s',
  },
  {
    id: 'note-6',
    left: '14%',
    top: '12%',
    size: 13,
    color: '#C084FC',
    glow: 'drop-shadow(0 0 8px rgba(157, 0, 255, 0.85))',
    delay: '-5s',
  },
];

const NEON_PARTICLES = [
  { id: 'p1', left: '16%', top: '18%', size: 3, color: '#FF1493', delay: '0s' },
  { id: 'p2', left: '84%', top: '13%', size: 2.5, color: '#00F5FF', delay: '-1.6s' },
  { id: 'p3', left: '54%', top: '26%', size: 2.5, color: '#A855F7', delay: '-3.2s' },
  { id: 'p4', left: '6%', top: '34%', size: 2.5, color: '#00F5FF', delay: '-4.8s' },
  { id: 'p5', left: '92%', top: '29%', size: 3, color: '#FF47B6', delay: '-6.4s' },
  { id: 'p6', left: '43%', top: '43%', size: 2.5, color: '#FFB000', delay: '-2.4s' },
  { id: 'p7', left: '91%', top: '67%', size: 2.5, color: '#A855F7', delay: '-5.6s' },
  { id: 'p8', left: '11%', top: '86%', size: 3, color: '#00F5FF', delay: '-0.8s' },
  { id: 'p9', left: '79%', top: '91%', size: 2.5, color: '#FF1493', delay: '-4s' },
  { id: 'p10', left: '36%', top: '92%', size: 2.5, color: '#C084FC', delay: '-7.2s' },
] as const;

const BEER_BUBBLES = [
  { id: 'b1', left: '44%', bottom: '20%', size: 3, delay: '0s' },
  { id: 'b2', left: '50%', bottom: '18%', size: 2.5, delay: '-1s' },
  { id: 'b3', left: '55%', bottom: '22%', size: 2.5, delay: '-2s' },
  { id: 'b4', left: '47%', bottom: '24%', size: 2.5, delay: '-3s' },
  { id: 'b5', left: '53%', bottom: '19%', size: 3, delay: '-1.5s' },
] as const;

const STEAM_WISPS = [
  { id: 's1', left: '34%', delay: '0s' },
  { id: 's2', left: '48%', delay: '-2.66s' },
  { id: 's3', left: '62%', delay: '-5.33s' },
] as const;

function MusicNoteIcon({
  size,
  color,
  double,
}: {
  size: number;
  color: string;
  double?: boolean;
}) {
  if (double) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm11-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM9 17.5V6l11-2v11.5"
          stroke={color}
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={color}
          fillOpacity="0.28"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 17.5a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0Zm0 0V5l7-1.6v4.2L11 9.2"
        stroke={color}
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={color}
        fillOpacity="0.28"
      />
    </svg>
  );
}

/**
 * Photorealistic 3D Floating Food & Drink Hero Motion Graphic
 * - True alpha-transparent PNG cutouts with ZERO dark box artifacts
 * - Dynamic color-shifting neon light halos & contour rim lighting (Magenta ↔ Cyan ↔ Purple)
 * - Aspect Ratio: 4:5 (720 x 900 target proportion)
 * - Seamless 8-second loop (identical 0s and 8s frames)
 * - No text, no logos, no watermark, no people, no audio
 */
export function HeroFloatingMotionGraphic() {
  return (
    <div
      role="img"
      aria-label="Floating 3D nightlife showcase of chilled golden beer, colorful cocktail with ice cubes, crispy golden French fries, and authentic Thai seafood Tom Yum soup illuminated by color-shifting neon aura"
      className="hero-3d-stage relative mx-auto w-full max-w-[340px] sm:max-w-[380px] lg:max-w-[404px] aspect-[4/5] overflow-hidden rounded-[2rem] select-none shadow-[0_28px_72px_-24px_rgba(0,0,0,0.96),0_0_64px_-22px_rgba(157,0,255,0.48)]"
    >
      {/* Smooth Rotating Color-Shifting Neon Conic Backlight (8s seamless 360° loop) */}
      <div
        aria-hidden="true"
        className="hero-3d-conic-backdrop pointer-events-none absolute left-1/2 top-1/2 h-[145%] w-[145%] rounded-full blur-[54px]"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(255, 20, 147, 0.36), rgba(0, 245, 255, 0.34), rgba(157, 0, 255, 0.38), rgba(255, 20, 147, 0.36))',
        }}
      />

      {/* Subtle Floating Neon Micro-Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {NEON_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="hero-3d-particle absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              boxShadow: `0 0 9px 1.5px ${p.color}`,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* 1. Chilled Glass of Golden Beer (Top-Left) */}
      <div
        className="hero-3d-float-a absolute left-[3%] top-[5%] w-[49%] aspect-square"
        style={{ animationDelay: '0s' }}
      >
        <div
          aria-hidden="true"
          className="hero-3d-aura hero-3d-aura-glow pointer-events-none absolute inset-[6%] rounded-full"
          style={{ animationDelay: '0s' }}
        />
        <img
          src={HERO_3D_ASSETS.beer}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="hero-3d-rim-img relative h-full w-full object-contain pointer-events-none"
          style={{ animationDelay: '0s' }}
        />
        {/* Rising Carbonation Bubbles inside the golden beer glass */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {BEER_BUBBLES.map((b) => (
            <span
              key={b.id}
              className="hero-3d-bubble absolute rounded-full bg-[#FFF7D6]/90"
              style={{
                left: b.left,
                bottom: b.bottom,
                width: `${b.size}px`,
                height: `${b.size}px`,
                boxShadow: '0 0 5px rgba(255, 226, 130, 0.9)',
                animationDelay: b.delay,
              }}
            />
          ))}
        </div>
      </div>

      {/* 2. Colorful Nightlife Cocktail with Ice Cubes, Mint, Lime & Berry (Top-Right) */}
      <div
        className="hero-3d-float-b absolute right-[3%] top-[9%] w-[47%] aspect-square"
        style={{ animationDelay: '-2s' }}
      >
        <div
          aria-hidden="true"
          className="hero-3d-aura hero-3d-aura-glow pointer-events-none absolute inset-[6%] rounded-full"
          style={{ animationDelay: '-2.66s' }}
        />
        <img
          src={HERO_3D_ASSETS.cocktail}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="hero-3d-rim-img relative h-full w-full object-contain pointer-events-none"
          style={{ animationDelay: '-2.66s' }}
        />
      </div>

      {/* 3. Authentic Thai Seafood Tom Yum Soup (Bottom-Left) */}
      <div
        className="hero-3d-float-c absolute left-[2%] bottom-[5%] w-[53%] aspect-square"
        style={{ animationDelay: '-4s' }}
      >
        <div
          aria-hidden="true"
          className="hero-3d-aura hero-3d-aura-glow pointer-events-none absolute inset-[8%] rounded-full"
          style={{ animationDelay: '-5.33s' }}
        />
        {/* Gently Rising Aromatic Steam Wisps */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-[4%] h-[34%] z-10"
        >
          {STEAM_WISPS.map((wisp) => (
            <span
              key={wisp.id}
              className="hero-3d-steam absolute bottom-0 h-16 w-7 rounded-full blur-md"
              style={{
                left: wisp.left,
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(248,250,255,0.34) 52%, rgba(255,255,255,0) 100%)',
                animationDelay: wisp.delay,
              }}
            />
          ))}
        </div>
        <img
          src={HERO_3D_ASSETS.tomyum}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="hero-3d-rim-img relative h-full w-full object-contain pointer-events-none"
          style={{ animationDelay: '-5.33s' }}
        />
      </div>

      {/* 4. Crispy Golden French Fries (Bottom-Right) */}
      <div
        className="hero-3d-float-d absolute right-[3%] bottom-[4%] w-[46%] aspect-square"
        style={{ animationDelay: '-6s' }}
      >
        <div
          aria-hidden="true"
          className="hero-3d-aura hero-3d-aura-glow pointer-events-none absolute inset-[6%] rounded-full"
          style={{ animationDelay: '-1.33s' }}
        />
        <img
          src={HERO_3D_ASSETS.fries}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="hero-3d-rim-img relative h-full w-full object-contain pointer-events-none"
          style={{ animationDelay: '-1.33s' }}
        />
      </div>

      {/* Small Glowing Musical Notes Drifting Gracefully Around Floating Objects */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {MUSICAL_NOTES.map((note) => (
          <div
            key={note.id}
            className="hero-3d-note absolute"
            style={{
              left: note.left,
              top: note.top,
              filter: note.glow,
              animationDelay: note.delay,
            }}
          >
            <MusicNoteIcon size={note.size} color={note.color} double={note.double} />
          </div>
        ))}
      </div>

      {/* Soft Seamless Edge Vignette Blending into #08090F Luxury Nightlife Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[2rem]"
        style={{
          boxShadow: 'inset 0 0 42px 18px #08090F, inset 0 0 0 1px rgba(255, 255, 255, 0.08)',
        }}
      />
    </div>
  );
}
