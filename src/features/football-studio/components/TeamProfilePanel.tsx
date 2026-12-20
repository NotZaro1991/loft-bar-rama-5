import React, { useState } from 'react';
import { Award, Building2, Calendar, Compass, MapPin, Shield, Trophy, UserCheck, Users } from 'lucide-react';
import type { StudioPlayer, StudioTeamRecord } from '../../../../shared/football-studio/types';

interface TeamProfilePanelProps {
  team: StudioTeamRecord;
  managerName: string | null;
  players: StudioPlayer[];
  fetchedAt: string;
  language: 'th' | 'en';
  onJumpToPlayers: () => void;
}

function parseFormList(form: string | null): Array<'W' | 'D' | 'L'> {
  if (!form) return [];
  return form
    .toUpperCase()
    .replace(/[^WDL]/g, '')
    .split('')
    .filter((ch): ch is 'W' | 'D' | 'L' => ch === 'W' || ch === 'D' || ch === 'L')
    .slice(-5);
}

export function TeamProfilePanel({
  team,
  managerName,
  players,
  fetchedAt,
  language,
  onJumpToPlayers,
}: TeamProfilePanelProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const formTokens = parseFormList(team.form);
  const resolvedManager = managerName || team.managerName;

  const updatedLabel = (() => {
    const dt = new Date(fetchedAt);
    if (Number.isNaN(dt.getTime())) return '—';
    return dt.toLocaleString(language === 'th' ? 'th-TH' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  const winRate = team.played > 0 ? Math.round((team.won / team.played) * 100) : 0;
  const goalsPerGame = team.played > 0 ? (team.goalsFor / team.played).toFixed(2) : '0.00';

  return (
    <div className="loft-team-profile rounded-2xl p-5 sm:p-7 space-y-6">
      {/* Top Club Banner */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-6">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <div
            className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl border border-white/15 p-2.5"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${team.primaryColor}33, rgba(5, 9, 20, 0.92))`,
            }}
          >
            {!logoFailed && team.logo ? (
              <img
                src={team.logo}
                alt={team.name}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              />
            ) : (
              <span className="font-mono-tabular text-lg font-bold text-[#00E5FF]">{team.abbreviation}</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#94A3B8]">
              <span className="font-mono-tabular text-[#00E5FF]">
                {language === 'th' ? `อันดับ #${team.position}` : `Rank #${team.position}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{language === 'th' ? team.nicknameTh : team.nicknameEn}</span>
              <span aria-hidden="true">·</span>
              <span>
                {language === 'th' ? `${team.cityTh}, ${team.countryTh}` : `${team.cityEn}, ${team.countryEn}`}
              </span>
            </div>
            <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white truncate">
              {team.name}
            </h3>
            <p className="mt-0.5 text-sm text-[#CBD5E1]">
              {language === 'th' ? team.nameTh : team.shortName} ·{' '}
              <span className="font-mono-tabular text-[#94A3B8]">
                {language === 'th' ? `อัปเดตข้อมูล ${updatedLabel}` : `Updated ${updatedLabel}`}
              </span>
            </p>
          </div>
        </div>

        {/* Form + Quick Squad Jump */}
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          {formTokens.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#94A3B8]">
                {language === 'th' ? 'ฟอร์มล่าสุด' : 'Recent Form'}
              </span>
              <div className="inline-flex items-center gap-1">
                {formTokens.map((r, i) => (
                  <span
                    key={`${r}-${i}`}
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md border font-mono-tabular text-xs font-bold ${
                      r === 'W'
                        ? 'bg-[#16A34A]/25 text-[#4ADE80] border-[#22C55E]/40'
                        : r === 'D'
                          ? 'bg-[#64748B]/25 text-[#CBD5E1] border-[#94A3B8]/35'
                          : 'bg-[#DC2626]/25 text-[#F87171] border-[#EF4444]/40'
                    }`}
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onJumpToPlayers}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#00E5FF]/35 bg-[#00BFFF]/15 px-4 py-2 text-xs sm:text-sm font-semibold text-[#E0F7FF] hover:bg-[#00BFFF]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="h-4 w-4 text-[#00E5FF]" />
            <span>
              {language === 'th'
                ? `ดูรายชื่อนักเตะ (${players.length})`
                : `View Squad (${players.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Live Season Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: language === 'th' ? 'คะแนน (PTS)' : 'Points', value: String(team.points), highlight: true },
          {
            label: language === 'th' ? 'แข่ง / ชนะ-เสมอ-แพ้' : 'P / W-D-L',
            value: `${team.played} (${team.won}-${team.drawn}-${team.lost})`,
          },
          {
            label: language === 'th' ? 'ประตูได้ / เสีย' : 'GF / GA',
            value: `${team.goalsFor} / ${team.goalsAgainst}`,
          },
          {
            label: language === 'th' ? 'ผลต่างประตู (GD)' : 'Goal Diff',
            value: team.goalDifference > 0 ? `+${team.goalDifference}` : String(team.goalDifference),
          },
          { label: language === 'th' ? 'อัตราชนะ' : 'Win Rate', value: `${winRate}%` },
          { label: language === 'th' ? 'ประตูเฉลี่ย/นัด' : 'Goals / Match', value: goalsPerGame },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-white/[0.08] bg-[#060C1E]/90 px-4 py-3.5"
          >
            <p className="text-xs text-[#94A3B8] truncate">{metric.label}</p>
            <p
              className={`mt-1 font-mono-tabular text-lg sm:text-xl font-bold ${
                metric.highlight ? 'text-[#00E5FF]' : 'text-white'
              }`}
            >
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Club Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#070E22]/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Shield className="h-4 w-4" />
            <span>{language === 'th' ? 'ข้อมูลพื้นฐานสโมสร' : 'Club Identity'}</span>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#94A3B8]">{language === 'th' ? 'ฉายา' : 'Nickname'}</dt>
              <dd className="text-right font-medium text-white">
                {language === 'th' ? team.nicknameTh : team.nicknameEn}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#94A3B8] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
                <span>{language === 'th' ? 'ปีที่ก่อตั้ง' : 'Founded'}</span>
              </dt>
              <dd className="font-mono-tabular font-medium text-white">{team.founded ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#94A3B8] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
                <span>{language === 'th' ? 'เมือง / ประเทศ' : 'City / Country'}</span>
              </dt>
              <dd className="text-right font-medium text-white">
                {language === 'th' ? `${team.cityTh}, ${team.countryTh}` : `${team.cityEn}, ${team.countryEn}`}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#94A3B8] flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-[#64748B]" />
                <span>{language === 'th' ? 'ผู้จัดการทีม' : 'Head Coach'}</span>
              </dt>
              <dd className="text-right font-medium text-white">
                {resolvedManager || (language === 'th' ? 'รอข้อมูลยืนยันจาก API' : 'Pending live feed')}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#070E22]/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B942]">
            <Building2 className="h-4 w-4" />
            <span>{language === 'th' ? 'สนามเหย้า & สไตล์การเล่น' : 'Home Ground & Style'}</span>
          </div>
          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'สนามเหย้า / ความจุ' : 'Stadium / Capacity'}</p>
              <p className="mt-0.5 font-semibold text-white">
                {team.stadiumName}
                {team.stadiumCapacity ? (
                  <span className="ml-2 font-mono-tabular text-xs text-[#F5B942]">
                    ({team.stadiumCapacity.toLocaleString('en-US')} {language === 'th' ? 'ที่นั่ง' : 'seats'})
                  </span>
                ) : null}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#00E5FF]" />
                <span>
                  {language === 'th'
                    ? `สไตล์การเล่น (แผนหลัก ${team.defaultFormation})`
                    : `Playing Style (Default ${team.defaultFormation})`}
                </span>
              </p>
              <p className="mt-1 leading-relaxed text-[#D4DAE8]">
                {language === 'th' ? team.playingStyleTh : team.playingStyleEn}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#070E22]/80 p-4 space-y-3 md:col-span-2 xl:col-span-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
            <Trophy className="h-4 w-4" />
            <span>{language === 'th' ? 'ประวัติสโมสร & ความสำเร็จ' : 'History & Honours'}</span>
          </div>
          <p className="text-sm leading-relaxed text-[#CBD5E1]">
            {language === 'th' ? team.historyTh : team.historyEn}
          </p>
          <ul className="space-y-1.5 pt-1 border-t border-white/[0.07]">
            {(language === 'th' ? team.honoursTh : team.honoursEn).map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-[#F8FAFC]">
                <Award className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Data Attribution Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.07] text-xs text-[#94A3B8]">
        <span>
          {language === 'th'
            ? `แหล่งข้อมูลตารางคะแนน: ${team.standingsSource === 'football-data.org' ? 'football-data.org V4 (API เดิม)' : 'ESPN Premier League Live Feed (eng.1)'}`
            : `Standings Source: ${team.standingsSource === 'football-data.org' ? 'football-data.org V4 (Existing API)' : 'ESPN Premier League Live Feed (eng.1)'}`}
        </span>
        <span className="font-mono-tabular">
          {language === 'th' ? `อัปเดตล่าสุด: ${updatedLabel}` : `Last updated: ${updatedLabel}`}
        </span>
      </div>
    </div>
  );
}
