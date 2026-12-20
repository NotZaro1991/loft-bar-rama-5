import React, { useState } from 'react';
import { Info, Layers, Palette, Shirt } from 'lucide-react';
import type { ClubKitSpec, KitVariant, StudioTeamRecord } from '../../../../shared/football-studio/types';

interface TeamKitShowcaseProps {
  team: StudioTeamRecord;
  seasonLabel: string;
  language: 'th' | 'en';
}

type KitViewFocus = 'complete' | 'jersey' | 'shorts' | 'socks';

function JerseySvg({ kit, teamAbbr }: { kit: ClubKitSpec; teamAbbr: string }) {
  const { jerseyPrimary, jerseySecondary, jerseyAccent, pattern } = kit;
  return (
    <svg viewBox="0 0 220 220" className="w-full h-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]" aria-hidden="true">
      <defs>
        <linearGradient id={`kit-sheen-${kit.variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
        </linearGradient>
        <clipPath id={`torso-clip-${kit.variant}`}>
          <path d="M68 38 L152 38 L158 202 L62 202 Z" />
        </clipPath>
      </defs>

      {/* Left & Right Sleeves */}
      <path
        d="M68 38 L22 72 L42 112 L68 92 Z"
        fill={pattern === 'raglan' ? jerseySecondary : jerseyPrimary}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.5"
      />
      <path
        d="M152 38 L198 72 L178 112 L152 92 Z"
        fill={pattern === 'raglan' ? jerseySecondary : jerseyPrimary}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.5"
      />

      {/* Sleeve Cuffs */}
      <path d="M22 72 L42 112 L48 107 L28 67 Z" fill={jerseyAccent} opacity="0.9" />
      <path d="M198 72 L178 112 L172 107 L192 67 Z" fill={jerseyAccent} opacity="0.9" />

      {/* Main Torso */}
      <path
        d="M68 38 L152 38 L158 202 L62 202 Z"
        fill={jerseyPrimary}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.5"
      />

      {/* Pattern Overlay inside Torso */}
      <g clipPath={`url(#torso-clip-${kit.variant})`}>
        {pattern === 'stripes' && (
          <>
            <rect x="74" y="34" width="14" height="175" fill={jerseySecondary} opacity="0.92" />
            <rect x="103" y="34" width="14" height="175" fill={jerseySecondary} opacity="0.92" />
            <rect x="132" y="34" width="14" height="175" fill={jerseySecondary} opacity="0.92" />
          </>
        )}
        {pattern === 'sash' && (
          <path d="M55 188 L158 46 L176 62 L73 204 Z" fill={jerseySecondary} opacity="0.92" />
        )}
        {pattern === 'hoops' && (
          <>
            <rect x="55" y="64" width="110" height="22" fill={jerseySecondary} opacity="0.88" />
            <rect x="55" y="112" width="110" height="22" fill={jerseySecondary} opacity="0.88" />
            <rect x="55" y="160" width="110" height="22" fill={jerseySecondary} opacity="0.88" />
          </>
        )}
        {pattern === 'collar-trim' && (
          <>
            <rect x="62" y="192" width="96" height="8" fill={jerseySecondary} opacity="0.85" />
            <rect x="66" y="38" width="5" height="164" fill={jerseyAccent} opacity="0.55" />
            <rect x="149" y="38" width="5" height="164" fill={jerseyAccent} opacity="0.55" />
          </>
        )}
        {/* 3D Fabric Sheen */}
        <rect x="55" y="34" width="110" height="175" fill={`url(#kit-sheen-${kit.variant})`} />
      </g>

      {/* Collar */}
      <path
        d="M84 36 Q110 58 136 36 L142 42 Q110 68 78 42 Z"
        fill={jerseySecondary}
        stroke={jerseyAccent}
        strokeWidth="1.5"
      />

      {/* Minimalist Tactical Chest Tag (No fake crest / No imitation brand logo) */}
      <rect
        x="118"
        y="76"
        width="26"
        height="16"
        rx="4"
        fill="rgba(5, 9, 20, 0.72)"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1"
      />
      <text
        x="131"
        y="87"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {teamAbbr.slice(0, 3)}
      </text>
      <text
        x="110"
        y="138"
        textAnchor="middle"
        fill={jerseyPrimary === '#F8FAFC' || jerseyPrimary === '#F5F2EA' || jerseyPrimary === '#FACC15' ? '#0F172A' : '#FFFFFF'}
        opacity="0.85"
        fontSize="26"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        10
      </text>
    </svg>
  );
}

function ShortsSvg({ kit }: { kit: ClubKitSpec }) {
  return (
    <svg viewBox="0 0 180 120" className="w-full h-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)]" aria-hidden="true">
      <path
        d="M36 14 L144 14 L156 106 L98 106 L90 68 L82 106 L24 106 Z"
        fill={kit.shortsColor}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
      <rect x="36" y="14" width="108" height="12" fill={kit.jerseyAccent} opacity="0.85" />
      <line x1="32" y1="26" x2="26" y2="104" stroke={kit.jerseyPrimary} strokeWidth="4" opacity="0.9" />
      <line x1="148" y1="26" x2="154" y2="104" stroke={kit.jerseyPrimary} strokeWidth="4" opacity="0.9" />
    </svg>
  );
}

function SocksSvg({ kit }: { kit: ClubKitSpec }) {
  return (
    <svg viewBox="0 0 180 120" className="w-full h-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]" aria-hidden="true">
      {[42, 108].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 14 L${x + 28} 14 L${x + 26} 88 Q${x + 26} 102 ${x + 36} 106 L${x + 4} 106 Q${x - 2} 100 ${x} 88 Z`}
            fill={kit.socksColor}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.5"
          />
          <rect x={x} y="22" width="28" height="8" fill={kit.jerseySecondary} opacity="0.9" />
          <rect x={x} y="34" width="28" height="4" fill={kit.jerseyAccent} opacity="0.85" />
        </g>
      ))}
    </svg>
  );
}

export function TeamKitShowcase({ team, seasonLabel, language }: TeamKitShowcaseProps) {
  const [selectedVariant, setSelectedVariant] = useState<KitVariant>('home');
  const [focusView, setFocusView] = useState<KitViewFocus>('complete');

  const activeKit = team.kits[selectedVariant];

  return (
    <div className="loft-team-kit rounded-2xl border border-white/[0.09] bg-[#060C1D]/90 overflow-hidden">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold text-[#00E5FF]">
            {language === 'th'
              ? `ชุดแข่งขันฤดูกาล ${seasonLabel} · 3D Kit Showcase`
              : `${seasonLabel} Season Kit Showcase`}
          </p>
          <h3 className="mt-0.5 font-display text-xl font-bold text-white">
            {team.name} — {language === 'th' ? activeKit.labelTh : activeKit.labelEn}
          </h3>
        </div>

        {/* Kit Variant Switcher */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#050914] p-1 self-start sm:self-auto">
          {(['home', 'away', 'third'] as const).map((variant) => {
            const active = selectedVariant === variant;
            const label =
              variant === 'home'
                ? language === 'th'
                  ? 'ชุดเหย้า'
                  : 'Home'
                : variant === 'away'
                  ? language === 'th'
                    ? 'ชุดเยือน'
                    : 'Away'
                  : language === 'th'
                    ? 'ชุดที่สาม'
                    : 'Third';
            return (
              <button
                key={variant}
                type="button"
                onClick={() => setSelectedVariant(variant)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#00BFFF] text-[#050914]'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D Showcase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left 3D Stage */}
        <div className="lg:col-span-7 loft-team-kit-stage p-6 sm:p-8 flex flex-col items-center justify-between min-h-[380px] border-b lg:border-b-0 lg:border-r border-white/[0.08]">
          {/* Piece Focus Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                { id: 'complete', th: 'ครบชุด (Complete Kit)', en: 'Complete Kit' },
                { id: 'jersey', th: 'เสื้อแข่ง (Jersey)', en: 'Jersey' },
                { id: 'shorts', th: 'กางเกง (Shorts)', en: 'Shorts' },
                { id: 'socks', th: 'ถุงเท้า (Socks)', en: 'Socks' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocusView(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  focusView === tab.id
                    ? 'bg-white/15 text-white border border-[#00E5FF]/50'
                    : 'text-[#94A3B8] hover:text-white border border-transparent'
                }`}
              >
                {language === 'th' ? tab.th : tab.en}
              </button>
            ))}
          </div>

          {/* 3D Kit Visual Render */}
          <div className="loft-team-kit-3d my-6 flex flex-col items-center justify-center w-full max-w-[300px]">
            {focusView === 'complete' && (
              <div className="flex flex-col items-center">
                <div className="w-48 h-48 sm:w-52 sm:h-52">
                  <JerseySvg kit={activeKit} teamAbbr={team.abbreviation} />
                </div>
                <div className="w-32 h-20 -mt-3">
                  <ShortsSvg kit={activeKit} />
                </div>
                <div className="w-28 h-20 -mt-1">
                  <SocksSvg kit={activeKit} />
                </div>
              </div>
            )}
            {focusView === 'jersey' && (
              <div className="w-60 h-60 sm:w-64 sm:h-64">
                <JerseySvg kit={activeKit} teamAbbr={team.abbreviation} />
              </div>
            )}
            {focusView === 'shorts' && (
              <div className="w-56 h-40">
                <ShortsSvg kit={activeKit} />
              </div>
            )}
            {focusView === 'socks' && (
              <div className="w-52 h-40">
                <SocksSvg kit={activeKit} />
              </div>
            )}
          </div>

          {/* Honest Sample Preview Label (Rule 7) */}
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] text-center">
            <Info className="h-3.5 w-3.5 text-[#F5B942] shrink-0" />
            <span>
              {language === 'th'
                ? 'ภาพจำลองโทนสีชุดแข่งขันตัวอย่าง (Tactical Kit Preview — ไม่ใช้ตราสินค้าเลียนแบบ)'
                : 'Sample colour-matched tactical kit preview (no imitation logos rendered)'}
            </span>
          </div>
        </div>

        {/* Right Kit Specification Details */}
        <div className="lg:col-span-5 p-5 sm:p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B942]">
                <Shirt className="h-4 w-4" />
                <span>{language === 'th' ? 'รายละเอียดดีไซน์ชุดแข่งขัน' : 'Kit Design Specification'}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#D4DAE8]">
                {language === 'th' ? activeKit.descriptionTh : activeKit.descriptionEn}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-white/[0.08] bg-[#050914]/80 p-3.5">
                <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'ฤดูกาล' : 'Season'}</p>
                <p className="mt-1 font-mono-tabular font-semibold text-white">{seasonLabel}</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050914]/80 p-3.5">
                <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'ผู้ผลิตชุดแข่ง (อ้างอิง)' : 'Kit Supplier'}</p>
                <p className="mt-1 font-semibold text-white">{team.kitSupplier}</p>
              </div>
            </div>

            {/* Official Colour Palette Breakdown */}
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF] mb-3">
                <Palette className="h-4 w-4" />
                <span>{language === 'th' ? 'รหัสโทนสีประจำชุดแข่งขัน' : 'Kit Colour Breakdown'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: language === 'th' ? 'สีหลักเสื้อ' : 'Jersey Primary', hex: activeKit.jerseyPrimary },
                  { label: language === 'th' ? 'สีรอง / ลาย' : 'Secondary Trim', hex: activeKit.jerseySecondary },
                  { label: language === 'th' ? 'สีกางเกง' : 'Shorts', hex: activeKit.shortsColor },
                  { label: language === 'th' ? 'สีถุงเท้า' : 'Socks', hex: activeKit.socksColor },
                ].map((swatch) => (
                  <div
                    key={swatch.label}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#050914]/75 px-3 py-2.5"
                  >
                    <span
                      className="h-6 w-6 rounded-md border border-white/25 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8] truncate">{swatch.label}</p>
                      <p className="font-mono-tabular text-xs font-semibold text-white">{swatch.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mini 3-Kit Quick Thumbnails */}
          <div className="pt-4 border-t border-white/[0.08]">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-2.5">
              <Layers className="h-3.5 w-3.5 text-[#00E5FF]" />
              <span>{language === 'th' ? 'เปรียบเทียบทั้ง 3 ชุดของสโมสร' : 'All 3 Club Kits'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['home', 'away', 'third'] as const).map((v) => {
                const k = team.kits[v];
                const isSelected = selectedVariant === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#00E5FF] bg-[#00BFFF]/12'
                        : 'border-white/[0.08] bg-[#050914]/70 hover:border-white/25'
                    }`}
                  >
                    <div className="mx-auto w-14 h-14">
                      <JerseySvg kit={k} teamAbbr={team.abbreviation} />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-white capitalize">
                      {v === 'home'
                        ? language === 'th'
                          ? 'เหย้า'
                          : 'Home'
                        : v === 'away'
                          ? language === 'th'
                            ? 'เยือน'
                            : 'Away'
                          : language === 'th'
                            ? 'ชุดที่ 3'
                            : 'Third'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
