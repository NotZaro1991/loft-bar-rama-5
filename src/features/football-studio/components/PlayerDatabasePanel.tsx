import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Search, Shield, User, X } from 'lucide-react';
import type { PlayerPositionGroup, StudioPlayer, StudioTeamRecord } from '../../../../shared/football-studio/types';

interface PlayerDatabasePanelProps {
  team: StudioTeamRecord;
  players: StudioPlayer[];
  loading: boolean;
  error: string | null;
  sourceLabel: string;
  language: 'th' | 'en';
  onRetry: () => void;
}

const POSITION_GROUPS: Array<{ id: PlayerPositionGroup; labelTh: string; labelEn: string }> = [
  { id: 'GOALKEEPERS', labelTh: 'ผู้รักษาประตู (GOALKEEPERS)', labelEn: 'GOALKEEPERS' },
  { id: 'DEFENDERS', labelTh: 'กองหลัง (DEFENDERS)', labelEn: 'DEFENDERS' },
  { id: 'MIDFIELDERS', labelTh: 'กองกลาง (MIDFIELDERS)', labelEn: 'MIDFIELDERS' },
  { id: 'FORWARDS', labelTh: 'กองหน้า (FORWARDS)', labelEn: 'FORWARDS' },
];

function PlayerAvatar({
  player,
  teamColor,
  size = 'sm',
}: {
  player: StudioPlayer;
  teamColor: string;
  size?: 'sm' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-20 w-20 text-xl' : 'h-12 w-12 text-sm';

  useEffect(() => {
    setFailed(false);
  }, [player.photoUrl]);

  if (!player.photoUrl || failed) {
    return (
      <div
        className={`${dim} flex shrink-0 items-center justify-center rounded-xl border border-white/15 font-mono-tabular font-bold text-white`}
        style={{
          background: `linear-gradient(145deg, ${teamColor}44, rgba(8, 13, 28, 0.95))`,
        }}
      >
        {player.jerseyNumber !== '—' ? `#${player.jerseyNumber}` : <User className="h-5 w-5 text-[#94A3B8]" />}
      </div>
    );
  }

  return (
    <img
      src={player.photoUrl}
      alt={player.fullName}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${dim} shrink-0 rounded-xl border border-white/15 bg-[#0A1328] object-cover object-top`}
    />
  );
}

export function PlayerDatabasePanel({
  team,
  players,
  loading,
  error,
  sourceLabel,
  language,
  onRetry,
}: PlayerDatabasePanelProps) {
  const [groupFilter, setGroupFilter] = useState<'ALL' | PlayerPositionGroup>('ALL');
  const [search, setSearch] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<StudioPlayer | null>(null);

  useEffect(() => {
    if (!selectedPlayer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPlayer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPlayer]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (groupFilter !== 'ALL' && p.positionGroup !== groupFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.jerseyNumber.toLowerCase().includes(q) ||
        (p.nationality || '').toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q)
      );
    });
  }, [players, groupFilter, search]);

  const groupedPlayers = useMemo(() => {
    const map = new Map<PlayerPositionGroup, StudioPlayer[]>();
    for (const g of POSITION_GROUPS) map.set(g.id, []);
    for (const p of filteredPlayers) {
      map.get(p.positionGroup)?.push(p);
    }
    return map;
  }, [filteredPlayers]);

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#060C1D]/92 p-5 sm:p-6 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs font-semibold text-[#00E5FF]">
            {language === 'th'
              ? `ฐานข้อมูลนักเตะจริง · ${sourceLabel}`
              : `Verified Squad Database · ${sourceLabel}`}
          </p>
          <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-white">
            {team.name}{' '}
            <span className="font-mono-tabular text-base font-medium text-[#94A3B8]">
              ({players.length} {language === 'th' ? 'คน' : 'Players'})
            </span>
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={language === 'th' ? 'ค้นหาชื่อ / เบอร์เสื้อ / สัญชาติ...' : 'Search player, # or nation...'}
              className="min-h-[40px] w-full sm:w-56 rounded-xl border border-white/12 bg-[#050914] pl-9 pr-3 text-sm text-white placeholder:text-[#64748B] focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#050914] p-1">
            {(
              [
                { id: 'ALL', label: language === 'th' ? 'ทั้งหมด' : 'All' },
                { id: 'GOALKEEPERS', label: 'GK' },
                { id: 'DEFENDERS', label: 'DEF' },
                { id: 'MIDFIELDERS', label: 'MID' },
                { id: 'FORWARDS', label: 'FWD' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupFilter(tab.id)}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  groupFilter === tab.id
                    ? 'bg-[#00BFFF] text-[#050914]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading / Error / Empty / Squad Groups */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" aria-busy="true">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[#0C1732]/80 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-5 text-center space-y-3">
          <AlertTriangle className="mx-auto h-7 w-7 text-[#F87171]" />
          <p className="text-sm text-[#FECACA]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#00BFFF] px-4 py-2 text-xs font-bold text-[#050914] hover:bg-[#00E5FF] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{language === 'th' ? 'โหลดรายชื่อใหม่' : 'Retry Roster'}</span>
          </button>
        </div>
      ) : filteredPlayers.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#94A3B8]">
          <Shield className="mx-auto h-8 w-8 text-[#475569] mb-2" />
          {language === 'th' ? 'ไม่พบรายชื่อนักเตะที่ตรงกับเงื่อนไขการค้นหา' : 'No matching players found.'}
        </div>
      ) : (
        <div className="space-y-6">
          {POSITION_GROUPS.map((group) => {
            const list = groupedPlayers.get(group.id) ?? [];
            if (list.length === 0) return null;
            return (
              <div key={group.id} className="space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
                  <h4 className="font-mono-tabular text-xs font-bold tracking-wider text-[#F5B942]">
                    {language === 'th' ? group.labelTh : group.labelEn}
                  </h4>
                  <span className="font-mono-tabular text-xs text-[#94A3B8]">
                    {list.length} {language === 'th' ? 'คน' : 'players'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {list.map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => setSelectedPlayer(player)}
                      className="flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-[#081024]/90 p-3.5 text-left hover:border-[#00E5FF]/55 hover:bg-[#0D1A38] transition-colors cursor-pointer"
                    >
                      <PlayerAvatar player={player} teamColor={team.primaryColor} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm text-white truncate">{player.fullName}</p>
                          <span className="font-mono-tabular text-xs font-bold text-[#00E5FF] shrink-0">
                            #{player.jerseyNumber}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                          {player.position}
                          {player.nationality ? ` · ${player.nationality}` : ''}
                          {player.age !== null ? ` · ${player.age}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular text-[11px] text-[#CBD5E1]">
                          <span>APP {player.appearances ?? '—'}</span>
                          <span className="text-[#4ADE80]">G {player.goals ?? '—'}</span>
                          <span className="text-[#38BDF8]">A {player.assists ?? '—'}</span>
                          <span className="text-[#FACC15]">YC {player.yellowCards ?? '—'}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Player Profile Modal */}
      {selectedPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPlayer.fullName}
          onClick={() => setSelectedPlayer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/90 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#00E5FF]/35 bg-[#070E22] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.95)] space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-4 min-w-0">
                <PlayerAvatar player={selectedPlayer} teamColor={team.primaryColor} size="lg" />
                <div className="min-w-0">
                  <p className="font-mono-tabular text-xs font-semibold text-[#00E5FF]">
                    {team.name} · #{selectedPlayer.jerseyNumber} · {selectedPlayer.position}
                  </p>
                  <h4 className="mt-1 font-display text-xl font-bold text-white truncate">
                    {selectedPlayer.fullName}
                  </h4>
                  <p className="mt-0.5 text-sm text-[#94A3B8]">
                    {selectedPlayer.nationality || (language === 'th' ? 'ไม่ระบุสัญชาติ' : 'Nationality N/A')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label={language === 'th' ? 'ปิดข้อมูลนักเตะ' : 'Close player profile'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white hover:border-[#00E5FF] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-white/[0.08] bg-[#050914] p-3">
                <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'อายุ' : 'Age'}</p>
                <p className="mt-1 font-mono-tabular text-lg font-bold text-white">
                  {selectedPlayer.age ?? '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050914] p-3">
                <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'ส่วนสูง' : 'Height'}</p>
                <p className="mt-1 font-mono-tabular text-lg font-bold text-white">
                  {selectedPlayer.height ?? '—'}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050914] p-3">
                <p className="text-xs text-[#94A3B8]">{language === 'th' ? 'หมายเลขเสื้อ' : 'Jersey #'}</p>
                <p className="mt-1 font-mono-tabular text-lg font-bold text-[#00E5FF]">
                  {selectedPlayer.jerseyNumber}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                { label: language === 'th' ? 'ลงเล่น' : 'Apps', val: selectedPlayer.appearances, color: 'text-white' },
                { label: language === 'th' ? 'ประตู' : 'Goals', val: selectedPlayer.goals, color: 'text-[#4ADE80]' },
                { label: language === 'th' ? 'แอสซิสต์' : 'Assists', val: selectedPlayer.assists, color: 'text-[#38BDF8]' },
                { label: language === 'th' ? 'ใบเหลือง' : 'Yellow', val: selectedPlayer.yellowCards, color: 'text-[#FACC15]' },
                { label: language === 'th' ? 'ใบแดง' : 'Red', val: selectedPlayer.redCards, color: 'text-[#F87171]' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-white/[0.08] bg-[#0A1328] p-2.5">
                  <p className="text-[11px] text-[#94A3B8]">{s.label}</p>
                  <p className={`mt-1 font-mono-tabular text-lg font-bold ${s.color}`}>
                    {s.val ?? '—'}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-[#94A3B8]">
              {language === 'th'
                ? `ข้อมูลนักเตะและสถิติฤดูกาลจริงจาก ${sourceLabel} (ไม่แต่งเติมตัวเลขโดย AI)`
                : `Verified live player statistics from ${sourceLabel}.`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
