import React, { useState } from 'react';
import { Building2, Calendar, Expand, MapPin, Maximize2, Sparkles, Users } from 'lucide-react';
import { ImageZoomModal, type ZoomableImageItem } from '../../../components/ui/ImageZoomModal';
import type { StudioTeamRecord } from '../../../../shared/football-studio/types';

interface StadiumExperienceProps {
  team: StudioTeamRecord;
  language: 'th' | 'en';
}

type AtmospherePreset = 'floodlight' | 'night' | 'crowd';

interface StadiumViewAngle {
  id: string;
  src: string;
  labelTh: string;
  labelEn: string;
  captionTh: string;
  captionEn: string;
}

const STADIUM_GALLERY_ANGLES: StadiumViewAngle[] = [
  {
    id: 'aerial',
    src: '/src/assets/images/stadium_night_aerial_1797759589269.jpg',
    labelTh: 'มุมสูงค่ำคืน (Aerial Night)',
    labelEn: 'Aerial Floodlights',
    captionTh: 'ภาพมุมสูงบรรยากาศสนามแข่งขันพรีเมียร์ลีกยามค่ำคืนใต้แสงไฟสปอตไลต์',
    captionEn: 'Aerial matchday floodlight atmosphere over a packed English football arena.',
  },
  {
    id: 'tunnel',
    src: '/src/assets/images/stadium_pitch_tunnel_1797759591915.jpg',
    labelTh: 'มุมอุโมงค์นักเตะ (Tunnel View)',
    labelEn: 'Player Tunnel Pitchside',
    captionTh: 'มุมมองจากอุโมงค์นักเตะก่อนเดินลงสู่พื้นหญ้าสีเขียวสดท่ามกลางเสียงเชียร์',
    captionEn: 'Pitch-level perspective emerging from the players’ tunnel before kickoff.',
  },
  {
    id: 'crowd',
    src: '/src/assets/images/stadium_crowd_lights_1797759591207.jpg',
    labelTh: 'บรรยากาศอัฒจันทร์ (Crowd Stand)',
    labelEn: 'Crowd & Match Atmosphere',
    captionTh: 'บรรยากาศอัฒจันทร์เต็มความจุและพลังเสียงเชียร์ในค่ำคืนบิ๊กแมตช์',
    captionEn: 'Electric packed tiered stands under floodlights during an evening fixture.',
  },
  {
    id: 'wide',
    src: '/src/assets/images/premier_league_stadium_night_1797668020923.jpg',
    labelTh: 'ภาพรวมสนาม (Stadium Panorama)',
    labelEn: 'Stadium Panorama',
    captionTh: 'ทัศนียภาพกว้างของสังเวียนลูกหนังพรีเมียร์ลีกยามค่ำคืน',
    captionEn: 'Cinematic panoramic stadium lighting before evening kickoff.',
  },
];

export function StadiumExperience({ team, language }: StadiumExperienceProps) {
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>('floodlight');
  const [zoomItem, setZoomItem] = useState<ZoomableImageItem | null>(null);

  const activeAngle = STADIUM_GALLERY_ANGLES[activeAngleIdx] ?? STADIUM_GALLERY_ANGLES[0];

  const atmosphereOverlay =
    atmosphere === 'floodlight'
      ? `linear-gradient(180deg, ${team.primaryColor}24 0%, rgba(5,9,20,0.22) 45%, rgba(5,9,20,0.92) 100%)`
      : atmosphere === 'night'
        ? 'linear-gradient(180deg, rgba(0,191,255,0.18) 0%, rgba(5,9,20,0.45) 50%, rgba(5,9,20,0.96) 100%)'
        : 'linear-gradient(180deg, rgba(245,185,66,0.22) 0%, rgba(5,9,20,0.28) 48%, rgba(5,9,20,0.94) 100%)';

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#060C1D]/92 overflow-hidden">
      {/* Cinematic Hero Stadium Image */}
      <div className="relative aspect-[16/9] max-h-[460px] w-full overflow-hidden bg-[#050914]">
        <img
          src={activeAngle.src}
          alt={`${team.stadiumName} — ${language === 'th' ? activeAngle.labelTh : activeAngle.labelEn}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-300"
          style={{ background: atmosphereOverlay }}
        />

        {/* Top Bar: Lighting Preset Switcher + Fullscreen Zoom */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#050914]/80 p-1 backdrop-blur-md">
            {(
              [
                { id: 'floodlight', th: 'แสงไฟสนาม', en: 'Stadium Lighting' },
                { id: 'night', th: 'ค่ำคืนบิ๊กแมตช์', en: 'Night Match' },
                { id: 'crowd', th: 'บรรยากาศเชียร์', en: 'Crowd Glow' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAtmosphere(preset.id)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  atmosphere === preset.id
                    ? 'bg-[#00BFFF] text-[#050914]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {language === 'th' ? preset.th : preset.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setZoomItem({
                src: activeAngle.src,
                title: `${team.stadiumName} (${team.name})`,
                subtitle: language === 'th' ? activeAngle.captionTh : activeAngle.captionEn,
              })
            }
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/20 bg-[#050914]/82 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-zoom-in"
          >
            <Expand className="h-3.5 w-3.5" />
            <span>{language === 'th' ? 'ดูภาพขนาดใหญ่' : 'Expand View'}</span>
          </button>
        </div>

        {/* Bottom Stadium Hero Info */}
        <div className="absolute bottom-0 inset-x-0 z-10 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {language === 'th'
                ? `สนามเหย้า ${team.name} · ภาพบรรยากาศประกอบการนำเสนอ`
                : `${team.name} Home Venue · Matchday Showcase`}
            </span>
          </div>
          <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {team.stadiumName}
          </h3>
          <p className="mt-1.5 max-w-3xl text-sm text-[#D4DAE8]">
            {language === 'th' ? team.stadiumSummaryTh : team.stadiumSummaryEn}
          </p>
        </div>
      </div>

      {/* Stadium Specs + Multi-Angle Gallery Strip */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-3.5">
            <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-[#00E5FF]" />
              <span>{language === 'th' ? 'สโมสรเจ้าของสนาม' : 'Home Club'}</span>
            </p>
            <p className="mt-1 font-semibold text-white truncate">{team.name}</p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-3.5">
            <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#F5B942]" />
              <span>{language === 'th' ? 'ความจุสนาม' : 'Capacity'}</span>
            </p>
            <p className="mt-1 font-mono-tabular font-semibold text-white">
              {team.stadiumCapacity ? team.stadiumCapacity.toLocaleString('en-US') : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-3.5">
            <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>{language === 'th' ? 'ที่ตั้ง' : 'Location'}</span>
            </p>
            <p className="mt-1 font-semibold text-white truncate">
              {language === 'th' ? `${team.cityTh}, ${team.countryTh}` : `${team.cityEn}, ${team.countryEn}`}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050914]/85 p-3.5">
            <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-[#4ADE80]" />
              <span>{language === 'th' ? 'ขนาดสนาม / เปิดใช้' : 'Pitch / Opened'}</span>
            </p>
            <p className="mt-1 font-mono-tabular font-semibold text-white">
              {team.stadiumPitchSize}
              {team.stadiumOpened ? (
                <span className="ml-1.5 text-xs text-[#94A3B8]">
                  <Calendar className="inline h-3 w-3 mr-0.5" />
                  {team.stadiumOpened}
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {/* Clickable Stadium Angle Selector */}
        <div>
          <p className="text-xs font-semibold text-[#94A3B8] mb-2.5">
            {language === 'th'
              ? 'เลือกชมมุมภาพบรรยากาศสนามเพิ่มเติม (คลิกเพื่อเปลี่ยนมุมมอง)'
              : 'Explore Stadium Atmosphere Angles'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STADIUM_GALLERY_ANGLES.map((angle, idx) => {
              const isSelected = idx === activeAngleIdx;
              return (
                <button
                  key={angle.id}
                  type="button"
                  onClick={() => setActiveAngleIdx(idx)}
                  className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#00E5FF] ring-1 ring-[#00E5FF]/50'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#050914]">
                    <img
                      src={angle.src}
                      alt={language === 'th' ? angle.labelTh : angle.labelEn}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="bg-[#050914]/92 px-2.5 py-2">
                    <p className="text-xs font-semibold text-white truncate">
                      {language === 'th' ? angle.labelTh : angle.labelEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ImageZoomModal item={zoomItem} onClose={() => setZoomItem(null)} />
    </div>
  );
}
