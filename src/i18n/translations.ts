import { Language } from '../types/domain';

export interface TranslationDictionary {
  nav: {
    home: string;
    about: string;
    menu: string;
    gallery: string;
    events: string;
    budget: string;
    contact: string;
    admin: string;
    openMenu: string;
    closeMenu: string;
    switchLangLabel: string;
  };
  ticker: {
    pause: string;
    play: string;
    speedSlow: string;
    speedNormal: string;
    speedFast: string;
    label: string;
  };
  hero: {
    locationLine: string;
    ctaViewMenu: string;
    ctaDiscover: string;
    ctaContact: string;
    hoursLabel: string;
    addressLabel: string;
    scrollPrompt: string;
  };
  home: {
    pillarsKicker: string;
    pillarsHeading: string;
    pillarsIntro: string;
    pillar01Index: string;
    pillar01Title: string;
    pillar01Desc: string;
    pillar01Meta: string;
    pillar02Index: string;
    pillar02Title: string;
    pillar02Desc: string;
    pillar02Meta: string;
    pillar03Index: string;
    pillar03Title: string;
    pillar03Desc: string;
    pillar03Meta: string;
    culinaryKicker: string;
    culinaryHeading: string;
    culinaryDesc: string;
    culinaryComplianceNote: string;
    culinaryMenuCta: string;
    culinaryBudgetCta: string;
    visitKicker: string;
    visitHeading: string;
    visitDesc: string;
    visitDirectionsCta: string;
    visitContactCta: string;
    visitInstagramCta: string;
    visitHoursTitle: string;
    visitLocationTitle: string;
    visitSocialTitle: string;
  };
  mobileBar: {
    lineOa: string;
    callNow: string;
    directions: string;
    contact: string;
  };
  cookie: {
    title: string;
    description: string;
    necessaryLabel: string;
    analyticsLabel: string;
    acceptAll: string;
    essentialOnly: string;
    settingsLabel: string;
  };
  ageGate: {
    title: string;
    description: string;
    confirm: string;
    decline: string;
    declinedNotice: string;
  };
  footer: {
    exploreHeading: string;
    visitHeading: string;
    connectHeading: string;
    manageCookies: string;
    adminPortal: string;
    complianceNotice: string;
    copyright: string;
    notConfigured: string;
  };
  phaseShell: {
    scheduledPrefix: string;
    backHome: string;
    exploreHome: string;
  };
  errorBoundary: {
    title: string;
    description: string;
    reload: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  th: {
    nav: {
      home: 'หน้าแรก',
      about: 'เกี่ยวกับเรา',
      menu: 'เมนูอาหาร',
      gallery: 'แกลเลอรี',
      events: 'อีเวนต์',
      budget: 'คำนวณงบ',
      contact: 'ติดต่อเรา',
      admin: 'ผู้ดูแลระบบ',
      openMenu: 'เปิดเมนูนำทาง',
      closeMenu: 'ปิดเมนูนำทาง',
      switchLangLabel: 'EN',
    },
    ticker: {
      pause: 'หยุดการเลื่อนประกาศ',
      play: 'เล่นการเลื่อนประกาศ',
      speedSlow: 'ช้า',
      speedNormal: 'ปกติ',
      speedFast: 'เร็ว',
      label: 'ประกาศจากร้าน',
    },
    hero: {
      locationLine: 'พระราม 5 · ถนนนครอินทร์ · นนทบุรี',
      ctaViewMenu: 'ดูเมนูอาหาร',
      ctaDiscover: 'ทำความรู้จัก LOFT BAR',
      ctaContact: 'ติดต่อและเส้นทาง',
      hoursLabel: 'เวลาเปิดบริการ',
      addressLabel: 'ที่ตั้งร้าน',
      scrollPrompt: 'เลื่อนลงเพื่อชมบรรยากาศ',
    },
    home: {
      pillarsKicker: '✨ ประสบการณ์ยามค่ำคืนที่พระราม 5',
      pillarsHeading: 'สามมิติแห่งความผ่อนคลายในพื้นที่เดียว 🌙✨',
      pillarsIntro:
        '🌿 จากลานกลางแจ้งใต้แสงไฟวอร์มไลท์ 🎸 สู่เวทีดนตรีสดและ ⚽ โซนจอยักษ์สำหรับคืนวันแข่งขัน ทุกองค์ประกอบถูกจัดวางเพื่อให้ค่ำคืนของคุณไหลลื่นอย่างเป็นธรรมชาติ ✨',
      pillar01Index: '01.',
      pillar01Title: 'ลานกลางแจ้งสไตล์ Camping Chill ⛺✨',
      pillar01Desc:
        '🪑 เก้าอี้แคมป์ปิ้ง 💡 โคมไฟโต๊ะแสงอุ่น และ 🌿 ลานสวนโปร่งโล่งสบาย 🍻 เหมาะสำหรับกลุ่มเพื่อนและการพักผ่อนหลังเลิกงานโดยไม่แออัด 🍃 อากาศถ่ายเท เย็นสบาย ✨',
      pillar01Meta: '⛺ โซนสวนกลางแจ้ง · 💡 แสงไฟวอร์มไลท์ · 🍃 อากาศถ่ายเท เย็นสบาย',
      pillar02Index: '02.',
      pillar02Title: 'เวทีดนตรีสดใกล้ชิดทุกค่ำคืน 🎸🎤',
      pillar02Desc:
        '🎶 ระบบเสียงคมชัดและเวทีสไตล์ลอฟท์ที่ออกแบบให้คุณได้ดื่มด่ำกับเสียงดนตรีสดอย่างพอดี 🍻 พร้อมพื้นที่สนทนาที่เป็นส่วนตัว สนุกได้ทุกคืน ✨',
      pillar02Meta: '🎵 เวทีลอฟท์อินดัสเทรียล · 🎸 Acoustic & Full Band',
      pillar03Index: '03.',
      pillar03Title: 'โซนจอยักษ์ชมการแข่งขันฟุตบอล ⚽📺',
      pillar03Desc:
        '🏟️ จอภาพกลางแจ้งขนาดใหญ่คมชัดพร้อมมุมมองที่สะดวกสบายจากทุกโต๊ะ 🍻 ให้ทุกค่ำคืนแมตช์สำคัญสนุกและคึกคักยิ่งขึ้น 🔥',
      pillar03Meta: '📺 จอขนาดใหญ่กลางแจ้ง · ⚽ ค่ำคืนวันแข่งขัน',
      culinaryKicker: 'อาหารและการวางแผนก่อนมาเยือน',
      culinaryHeading: 'เมนูอาหารจานเด่น พร้อมเครื่องมือประมาณการงบประมาณล่วงหน้า',
      culinaryDesc:
        'เลือกชมเมนูอาหารจานหลัก ของทานเล่น และเครื่องดื่มไม่มีแอลกอฮอล์จากรายการล่าสุดของร้าน พร้อมคำนวณงบประมาณเฉลี่ยต่อท่านได้ทันทีก่อนเดินทางมาที่ร้าน',
      culinaryComplianceNote:
        'เนื้อหาทั้งหมดบนเว็บไซต์ปฏิบัติตามกฎหมายควบคุมเครื่องดื่มแอลกอฮอล์ของประเทศไทยอย่างเคร่งครัด เครื่องมือคำนวณงบใช้เพื่อการวางแผนเท่านั้น ไม่ใช่ระบบสั่งซื้อหรือสำรองโต๊ะ',
      culinaryMenuCta: 'สำรวจเมนูทั้งหมด',
      culinaryBudgetCta: 'เปิดเครื่องมือคำนวณงบ',
      visitKicker: 'การเดินทางและเวลาทำการ',
      visitHeading: 'พบกันที่ LOFT BAR ถนนนครอินทร์',
      visitDesc:
        'เดินทางสะดวกบนถนนนครอินทร์ ย่านพระราม 5 จังหวัดนนทบุรี ตรวจสอบเส้นทางผ่าน Google Maps หรือสอบถามข้อมูลเพิ่มเติมผ่านช่องทางติดต่อของร้าน',
      visitDirectionsCta: 'นำทางด้วย Google Maps',
      visitContactCta: 'ส่งข้อความติดต่อร้าน',
      visitInstagramCta: 'ติดตาม @loftbarrama5',
      visitHoursTitle: 'เวลาทำการ',
      visitLocationTitle: 'ที่อยู่ร้าน',
      visitSocialTitle: 'ช่องทางติดตาม',
    },
    mobileBar: {
      lineOa: 'LINE OA',
      callNow: 'โทรหาร้าน',
      directions: 'เส้นทาง',
      contact: 'ติดต่อร้าน',
    },
    cookie: {
      title: 'การตั้งค่าความเป็นส่วนตัวและคุกกี้ (PDPA)',
      description:
        'LOFT BAR ใช้คุกกี้ที่จำเป็นต่อการทำงานของเว็บไซต์ และจะเปิดใช้งาน Google Analytics 4 เพื่อวิเคราะห์การใช้งานเฉพาะเมื่อคุณให้ความยินยอมเท่านั้น',
      necessaryLabel: 'คุกกี้ที่จำเป็น (เปิดใช้งานเสมอ)',
      analyticsLabel: 'คุกกี้เพื่อการวิเคราะห์ (Google Analytics 4)',
      acceptAll: 'ยอมรับทั้งหมด',
      essentialOnly: 'ใช้เฉพาะคุกกี้จำเป็น',
      settingsLabel: 'ตั้งค่าคุกกี้',
    },
    ageGate: {
      title: 'ยืนยันอายุก่อนเข้าชมเว็บไซต์',
      description:
        'กรุณายืนยันว่าคุณมีอายุ 20 ปีบริบูรณ์ขึ้นไปตามนโยบายการเข้าถึงเนื้อหาของร้าน',
      confirm: 'ยืนยัน อายุ 20 ปีขึ้นไป',
      decline: 'อายุต่ำกว่า 20 ปี',
      declinedNotice:
        'ขออภัย เนื้อหาบางส่วนสงวนสิทธิ์สำหรับผู้ที่มีอายุ 20 ปีบริบูรณ์ขึ้นไป คุณยังคงสามารถตรวจสอบที่อยู่และเวลาเปิดทำการได้ตามปกติ',
    },
    footer: {
      exploreHeading: 'สำรวจเว็บไซต์',
      visitHeading: 'ที่ตั้งและเวลาทำการ',
      connectHeading: 'ช่องทางติดต่อ',
      manageCookies: 'ตั้งค่าคุกกี้ (PDPA)',
      adminPortal: 'ระบบจัดการร้าน (Admin)',
      complianceNotice:
        'ข้อมูลบนเว็บไซต์นี้มีวัตถุประสงค์เพื่อให้ข้อมูลเกี่ยวกับสถานที่ อาหาร และบรรยากาศร้านเท่านั้น โดยปฏิบัติตามกฎหมายที่เกี่ยวข้องของประเทศไทยอย่างเคร่งครัด',
      copyright: '© 2026 LOFT BAR Rama 5. สงวนลิขสิทธิ์',
      notConfigured: 'ตั้งค่าผ่านระบบผู้ดูแล',
    },
    phaseShell: {
      scheduledPrefix: 'ส่วนนี้พร้อมเชื่อมต่อในเฟสถัดไปของแผนการพัฒนา',
      backHome: 'กลับสู่หน้าแรก',
      exploreHome: 'กลับหน้าแรก LOFT BAR',
    },
    errorBoundary: {
      title: 'เกิดข้อผิดพลาดในการแสดงผลหน้าเว็บ',
      description: 'กรุณารีเฟรชหน้าเว็บเพื่อเริ่มต้นใหม่อีกครั้ง',
      reload: 'โหลดหน้าใหม่',
    },
  },
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      menu: 'Menu',
      gallery: 'Gallery',
      events: 'Events',
      budget: 'Budget',
      contact: 'Contact',
      admin: 'Admin',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      switchLangLabel: 'ไทย',
    },
    ticker: {
      pause: 'Pause announcement ticker',
      play: 'Resume announcement ticker',
      speedSlow: 'Slow',
      speedNormal: 'Normal',
      speedFast: 'Fast',
      label: 'Venue Notice',
    },
    hero: {
      locationLine: 'Rama 5 · Nakhon In Road · Nonthaburi',
      ctaViewMenu: 'View Menu',
      ctaDiscover: 'Discover LOFT BAR',
      ctaContact: 'Contact & Directions',
      hoursLabel: 'Opening Hours',
      addressLabel: 'Location',
      scrollPrompt: 'Scroll to explore',
    },
    home: {
      pillarsKicker: 'The Rama 5 Evening Experience',
      pillarsHeading: 'Three distinct atmospheres under one open sky',
      pillarsIntro:
        'From an airy camping-style courtyard bathed in warm lantern light to an intimate loft stage and outdoor match-night cinema, every corner is composed for unhurried nights.',
      pillar01Index: '01.',
      pillar01Title: 'Camping Chill Garden',
      pillar01Desc:
        'Teak tables, canvas camp chairs, and glowing tabletop lanterns across a lush open lawn — designed for relaxed evenings with friends after dusk.',
      pillar01Meta: 'Open-Air Lawn · Warm Ambient Lighting · Unhurried Seating',
      pillar02Index: '02.',
      pillar02Title: 'Intimate Live Music Stage',
      pillar02Desc:
        'Balanced acoustics inside raw concrete and timber loft architecture, creating close-up live performances without overpowering conversation.',
      pillar02Meta: 'Industrial Loft Stage · Acoustic & Live Bands',
      pillar03Index: '03.',
      pillar03Title: 'Match-Night Football Lounge',
      pillar03Desc:
        'A crisp large-format outdoor screen framed in matte black steel, giving every table a clear view on major football evenings.',
      pillar03Meta: 'Large Outdoor Screen · Match-Night Atmosphere',
      culinaryKicker: 'Kitchen & Pre-Visit Planning',
      culinaryHeading: 'Explore our dishes and estimate your group budget in advance',
      culinaryDesc:
        'Browse recommended dishes, Thai sharing plates, snacks, and non-alcoholic beverages directly from our live menu database, then calculate an estimated per-person budget before your visit.',
      culinaryComplianceNote:
        'All public content strictly adheres to Thailand’s alcohol marketing regulations. The budget calculator is an estimation tool only and does not place orders or confirm table reservations.',
      culinaryMenuCta: 'Browse Full Menu',
      culinaryBudgetCta: 'Open Budget Calculator',
      visitKicker: 'Directions & Hours',
      visitHeading: 'Find LOFT BAR on Nakhon In Road',
      visitDesc:
        'Conveniently situated in the Rama 5 corridor of Mueang Nonthaburi. Open Google Maps for turn-by-turn directions or reach our team directly.',
      visitDirectionsCta: 'Get Directions',
      visitContactCta: 'Contact Venue',
      visitInstagramCta: 'Follow @loftbarrama5',
      visitHoursTitle: 'Opening Hours',
      visitLocationTitle: 'Address',
      visitSocialTitle: 'Connect',
    },
    mobileBar: {
      lineOa: 'LINE OA',
      callNow: 'Call',
      directions: 'Directions',
      contact: 'Contact',
    },
    cookie: {
      title: 'Privacy & Cookie Preferences (PDPA)',
      description:
        'LOFT BAR uses essential cookies for core site functionality. Google Analytics 4 remains strictly blocked unless you grant explicit analytics consent.',
      necessaryLabel: 'Essential Cookies (Always Active)',
      analyticsLabel: 'Analytics Cookies (Google Analytics 4)',
      acceptAll: 'Accept All',
      essentialOnly: 'Essential Only',
      settingsLabel: 'Cookie Settings',
    },
    ageGate: {
      title: 'Age Verification Required',
      description:
        'Please confirm that you are at least 20 years of age in accordance with venue access settings.',
      confirm: 'Yes, I am 20 or older',
      decline: 'Under 20',
      declinedNotice:
        'Venue access settings restrict certain pages to guests aged 20 and above. You may still view general location and opening hour details.',
    },
    footer: {
      exploreHeading: 'Explore',
      visitHeading: 'Visit Us',
      connectHeading: 'Connect',
      manageCookies: 'Cookie Preferences (PDPA)',
      adminPortal: 'Admin Dashboard',
      complianceNotice:
        'This website provides venue, dining, and schedule information in full compliance with applicable Thai hospitality and advertising laws.',
      copyright: '© 2026 LOFT BAR Rama 5. All rights reserved.',
      notConfigured: 'Configurable in Admin',
    },
    phaseShell: {
      scheduledPrefix: 'Scheduled for full build in the upcoming development phase.',
      backHome: 'Return to Home',
      exploreHome: 'Explore LOFT BAR Home',
    },
    errorBoundary: {
      title: 'Something went wrong while rendering this view',
      description: 'Please reload the page to restore the session.',
      reload: 'Reload Page',
    },
  },
};
