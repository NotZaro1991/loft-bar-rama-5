export const DESIGN_TOKENS = {
  colors: {
    canvas: {
      obsidian: '#07070B',
      charcoal: '#0D101B',
      elevated: '#141928',
      surfaceHover: '#1B2236',
    },
    ink: {
      primary: '#F4F1EA',
      secondary: '#B7BDCC',
      muted: '#828B9E',
    },
    accents: {
      amber: '#FFB000',
      amberBright: '#FFCA4D',
      electricBlue: '#00BFFF',
      cyan: '#00F5FF',
      purple: '#9D00FF',
      hotPink: '#FF1493',
      laserGreen: '#39FF14',
    },
    semantic: {
      success: '#39FF14',
      warning: '#FFB000',
      danger: '#FF477E',
    },
  },
  typography: {
    display: '"Outfit", "Noto Sans Thai", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", "Noto Sans Thai", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
  spacing: {
    sectionY: 'py-20 lg:py-28',
    container: 'mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10',
  },
  radius: {
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
  },
  glows: {
    amber: 'loft-glow-amber',
    cyan: 'loft-glow-cyan',
    purple: 'loft-glow-purple',
    pink: 'loft-glow-pink',
  },
  transitions: {
    settle: 'transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
  },
} as const;

export const LOFT_BRAND_IMAGES = {
  logo: '/assets/aistudio/image_3e640427.png',
  homepageBackground: '/assets/aistudio/image_876d1c0e.png',
  hero: '/assets/aistudio/image_99501aa6.png',
  campingChill: '/assets/aistudio/image_99501aa6.png',
  liveMusic: '/assets/aistudio/image_b2a35db5.png',
  footballLounge: '/assets/aistudio/image_0de297a7.png',
  footballStadium: '/src/assets/images/premier_league_stadium_night_1797668020923.jpg',
  culinaryTable: '/src/assets/images/thai_culinary_table_1797661628316.jpg',
} as const;
