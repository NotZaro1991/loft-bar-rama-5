import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Info, Move, RotateCcw, Share2, Shield, Sparkles, Target } from 'lucide-react';
import type { FormationCode, StudioPlayer, StudioTeamRecord, TacticalMode } from '../../../../shared/football-studio/types';
import {
  assignPlayersToFormation,
  computeTacticalCoordinates,
  FORMATION_LIST,
  FORMATIONS,
  TACTICAL_MODES,
  type FormationSlot,
} from '../data/formations';

interface TacticalBoardProps {
  team: StudioTeamRecord;
  players: StudioPlayer[];
  formation: FormationCode;
  onFormationChange: (f: FormationCode) => void;
  language: 'th' | 'en';
  onShareFormation: (formation: FormationCode, mode: TacticalMode) => void;
}

interface PositionedNode {
  slot: FormationSlot;
  player: StudioPlayer | null;
  x: number;
  y: number;
}

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68 ? '#050914' : '#FFFFFF';
}

export function TacticalBoard({
  team,
  players,
  formation,
  onFormationChange,
  language,
  onShareFormation,
}: TacticalBoardProps) {
  const [tacticalMode, setTacticalMode] = useState<TacticalMode>('positioning');
  const [customPositions, setCustomPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);

  const [showLines, setShowLines] = useState(true);
  const [showBallPaths, setShowBallPaths] = useState(true);
  const [showAttackArrows, setShowAttackArrows] = useState(true);

  const pitchRef = useRef<HTMLDivElement | null>(null);

  // Reset custom dragged offsets whenever team, formation, or tactical mode changes
  useEffect(() => {
    setCustomPositions({});
    setSelectedSlotId(null);
  }, [team.id, formation, tacticalMode]);

  const assignedSlots = useMemo(() => {
    const baseSlots = FORMATIONS[formation] ?? FORMATIONS['4-3-3'];
    return assignPlayersToFormation(baseSlots, players);
  }, [formation, players]);

  const nodes: PositionedNode[] = useMemo(() => {
    return assignedSlots.map(({ slot, player }) => {
      const custom = customPositions[slot.slotId];
      const computed = computeTacticalCoordinates(slot, tacticalMode);
      return {
        slot,
        player,
        x: custom ? custom.x : computed.x,
        y: custom ? custom.y : computed.y,
      };
    });
  }, [assignedSlots, customPositions, tacticalMode]);

  // Dynamically compute Defense Line Y and Attack Line Y from current outfield positions
  const { defenseLineY, attackLineY } = useMemo(() => {
    const defs = nodes.filter((n) => n.slot.group === 'DEFENDERS');
    const fwds = nodes.filter((n) => n.slot.group === 'FORWARDS');
    const defAvg = defs.length > 0 ? defs.reduce((s, n) => s + n.y, 0) / defs.length : 74;
    const fwdAvg = fwds.length > 0 ? fwds.reduce((s, n) => s + n.y, 0) / fwds.length : 24;
    return { defenseLineY: defAvg, attackLineY: fwdAvg };
  }, [nodes]);

  const selectedNode = useMemo(() => {
    if (!selectedSlotId) return nodes.find((n) => n.slot.role === 'ST') ?? nodes[0] ?? null;
    return nodes.find((n) => n.slot.slotId === selectedSlotId) ?? null;
  }, [nodes, selectedSlotId]);

  const updateDragPosition = (slotId: string, clientX: number, clientY: number) => {
    const el = pitchRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(7, Math.min(93, Math.round(rawX * 10) / 10));
    const clampedY = Math.max(7, Math.min(93, Math.round(rawY * 10) / 10));
    setCustomPositions((prev) => ({
      ...prev,
      [slotId]: { x: clampedX, y: clampedY },
    }));
  };

  const handlePointerDown = (slotId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingSlotId(slotId);
    setSelectedSlotId(slotId);
  };

  const handlePointerMove = (slotId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingSlotId !== slotId) return;
    updateDragPosition(slotId, e.clientX, e.clientY);
  };

  const handlePointerUp = (slotId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingSlotId !== slotId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingSlotId(null);
  };

  // Build ball movement paths connecting GK -> CB -> Midfield -> Wingers -> Striker
  const ballPaths = useMemo(() => {
    const gk = nodes.find((n) => n.slot.role === 'GK');
    const cbs = nodes.filter((n) => n.slot.role === 'CB');
    const mids = nodes.filter((n) => n.slot.group === 'MIDFIELDERS');
    const fwds = nodes.filter((n) => n.slot.group === 'FORWARDS');
    const paths: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    if (gk && cbs[0]) paths.push({ x1: gk.x, y1: gk.y, x2: cbs[0].x, y2: cbs[0].y });
    if (cbs[0] && mids[0]) paths.push({ x1: cbs[0].x, y1: cbs[0].y, x2: mids[0].x, y2: mids[0].y });
    if (mids[0] && mids[1]) paths.push({ x1: mids[0].x, y1: mids[0].y, x2: mids[1].x, y2: mids[1].y });
    if (mids[0] && fwds[0]) paths.push({ x1: mids[0].x, y1: mids[0].y, x2: fwds[0].x, y2: fwds[0].y });
    if (mids[mids.length - 1] && fwds[fwds.length - 1]) {
      paths.push({
        x1: mids[mids.length - 1].x,
        y1: mids[mids.length - 1].y,
        x2: fwds[fwds.length - 1].x,
        y2: fwds[fwds.length - 1].y,
      });
    }
    return paths;
  }, [nodes]);

  const activeModeMeta = TACTICAL_MODES.find((m) => m.id === tacticalMode) ?? TACTICAL_MODES[0];
  const jerseyFill = team.kits.home.jerseyPrimary || team.primaryColor;
  const jerseyText = getContrastText(jerseyFill);
  const hasCustomDrag = Object.keys(customPositions).length > 0;

  return (
    <div className="loft-tactical-board rounded-2xl p-4 sm:p-6 space-y-5">
      {/* Top Toolbar: Formation Selector + Reset + Share */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/[0.08] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#00E5FF]">
            <Target className="h-4 w-4" />
            <span>
              {language === 'th'
                ? 'AI TACTICAL BOARD · กระดานวางแผนแท็กติกแบบโต้ตอบ'
                : 'AI TACTICAL BOARD · Interactive Match Simulation'}
            </span>
          </div>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            {team.name} — <span className="font-mono-tabular text-[#F5B942]">{formation}</span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCustomPositions({});
              setTacticalMode('positioning');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0A1328] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[#00E5FF]" />
            <span>{language === 'th' ? 'รีเซ็ตแผน' : 'Reset Formation'}</span>
          </button>

          <button
            type="button"
            onClick={() => onShareFormation(formation, tacticalMode)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F5B942]/45 bg-[#F5B942]/15 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#FDE68A] hover:bg-[#F5B942]/25 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-[#F5B942]" />
            <span>{language === 'th' ? 'แชร์แผนการเล่น' : 'Share Formation'}</span>
          </button>
        </div>
      </div>

      {/* Formation Pill Bar (7 Formations) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#94A3B8] mr-1">
            {language === 'th' ? 'ระบบการเล่น:' : 'Formation:'}
          </span>
          {FORMATION_LIST.map((f) => {
            const active = formation === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => onFormationChange(f)}
                className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 font-mono-tabular text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#00E5FF] bg-[#00BFFF] text-[#050914] shadow-[0_0_20px_-6px_rgba(0,229,255,0.85)]'
                    : 'border-white/12 bg-[#081024] text-[#CBD5E1] hover:border-white/30 hover:text-white'
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>

        {/* Tactical Analysis Mode Bar (6 Modes) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-[#94A3B8] mr-1">
            {language === 'th' ? 'โหมดวิเคราะห์แท็กติก:' : 'Tactical Mode:'}
          </span>
          {TACTICAL_MODES.map((m) => {
            const active = tacticalMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTacticalMode(m.id)}
                className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#F5B942] bg-[#F5B942]/20 text-[#FDE68A]'
                    : 'border-white/10 bg-[#070E20] text-[#94A3B8] hover:text-white hover:border-white/25'
                }`}
              >
                {language === 'th' ? m.labelTh : m.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Top-View Pitch (Left) + Inspector & Overlay Controls (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Top-View Football Pitch */}
        <div className="lg:col-span-8 space-y-3">
          <div
            ref={pitchRef}
            className="relative w-full aspect-[3/4] sm:aspect-[10/11] max-h-[660px] mx-auto rounded-2xl overflow-hidden border-2 border-white/20 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)] select-none"
          >
            {/* Realistic Grass Pitch + Regulation Markings + Tactical Vectors (SVG) */}
            <svg
              viewBox="0 0 100 110"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-label={language === 'th' ? 'สนามฟุตบอลวางแผนแท็กติก' : 'Tactical football pitch'}
            >
              <defs>
                <linearGradient id="loft-pitch-vignette" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#052E16" stopOpacity="0.28" />
                  <stop offset="50%" stopColor="#052E16" stopOpacity="0" />
                  <stop offset="100%" stopColor="#052E16" stopOpacity="0.34" />
                </linearGradient>
                <marker id="loft-attack-arrow" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                  <path d="M0,0 L6,3 L0,6 Z" fill="#F5B942" />
                </marker>
                <marker id="loft-ball-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                  <path d="M0,0 L5,2.5 L0,5 Z" fill="#00E5FF" />
                </marker>
              </defs>

              {/* Mowed Turf Stripes */}
              {Array.from({ length: 11 }).map((_, idx) => (
                <rect
                  key={idx}
                  x="0"
                  y={idx * 10}
                  width="100"
                  height="10"
                  fill={idx % 2 === 0 ? '#115E34' : '#156D3D'}
                />
              ))}
              <rect x="0" y="0" width="100" height="110" fill="url(#loft-pitch-vignette)" />

              {/* Pressing Zone Highlight (when Pressing Mode active) */}
              {tacticalMode === 'pressing' && (
                <rect
                  x="5"
                  y="7"
                  width="90"
                  height="38"
                  fill="rgba(239, 68, 68, 0.16)"
                  stroke="rgba(248, 113, 113, 0.5)"
                  strokeWidth="0.4"
                  strokeDasharray="2 2"
                />
              )}

              {/* Build-up Zone Highlight */}
              {tacticalMode === 'buildup' && (
                <rect
                  x="5"
                  y="62"
                  width="90"
                  height="41"
                  fill="rgba(0, 191, 255, 0.14)"
                  stroke="rgba(0, 229, 255, 0.45)"
                  strokeWidth="0.4"
                  strokeDasharray="2 2"
                />
              )}

              {/* Outer Pitch Touchlines */}
              <rect
                x="4"
                y="5"
                width="92"
                height="100"
                fill="none"
                stroke="rgba(255,255,255,0.78)"
                strokeWidth="0.55"
              />

              {/* Halfway Line & Center Circle */}
              <line x1="4" y1="55" x2="96" y2="55" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
              <circle cx="50" cy="55" r="10.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
              <circle cx="50" cy="55" r="0.85" fill="#FFFFFF" />

              {/* Top Penalty Box, Goal Area, Penalty Spot, Arc & Goal */}
              <rect x="24" y="5" width="52" height="16.5" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="0.5" />
              <rect x="37" y="5" width="26" height="6.2" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="0.5" />
              <circle cx="50" cy="15.8" r="0.7" fill="#FFFFFF" />
              <path d="M40.5 21.5 A11 11 0 0 0 59.5 21.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
              <rect x="43" y="2.2" width="14" height="2.8" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" strokeWidth="0.55" />

              {/* Bottom Penalty Box, Goal Area, Penalty Spot, Arc & Goal */}
              <rect x="24" y="88.5" width="52" height="16.5" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="0.5" />
              <rect x="37" y="98.8" width="26" height="6.2" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="0.5" />
              <circle cx="50" cy="94.2" r="0.7" fill="#FFFFFF" />
              <path d="M40.5 88.5 A11 11 0 0 1 59.5 88.5" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.5" />
              <rect x="43" y="105" width="14" height="2.8" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" strokeWidth="0.55" />

              {/* Corner Arcs */}
              <path d="M4 7.5 A2.5 2.5 0 0 0 6.5 5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.45" />
              <path d="M93.5 5 A2.5 2.5 0 0 0 96 7.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.45" />
              <path d="M4 102.5 A2.5 2.5 0 0 1 6.5 105" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.45" />
              <path d="M93.5 105 A2.5 2.5 0 0 1 96 102.5" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.45" />

              {/* Dynamic Attacking Line & Defensive Line */}
              {showLines && (
                <>
                  <line
                    x1="5"
                    y1={attackLineY * 1.1}
                    x2="95"
                    y2={attackLineY * 1.1}
                    stroke="#F5B942"
                    strokeWidth="0.5"
                    strokeDasharray="2.2 1.8"
                    opacity="0.88"
                  />
                  <line
                    x1="5"
                    y1={defenseLineY * 1.1}
                    x2="95"
                    y2={defenseLineY * 1.1}
                    stroke="#00E5FF"
                    strokeWidth="0.5"
                    strokeDasharray="2.2 1.8"
                    opacity="0.88"
                  />
                </>
              )}

              {/* Animated Ball Movement Paths */}
              {showBallPaths &&
                ballPaths.map((seg, i) => (
                  <line
                    key={i}
                    x1={seg.x1}
                    y1={seg.y1 * 1.1}
                    x2={seg.x2}
                    y2={seg.y2 * 1.1}
                    stroke="#00E5FF"
                    strokeWidth="0.65"
                    opacity="0.82"
                    markerEnd="url(#loft-ball-arrow)"
                    className="loft-tactical-flow-line"
                  />
                ))}

              {/* Attacking Direction Arrows */}
              {showAttackArrows && (
                <g opacity="0.88">
                  <path
                    d={
                      tacticalMode === 'counter'
                        ? 'M50 72 Q50 42 50 15'
                        : 'M20 62 Q15 40 24 19'
                    }
                    fill="none"
                    stroke="#F5B942"
                    strokeWidth="0.85"
                    markerEnd="url(#loft-attack-arrow)"
                    className="loft-tactical-flow-line"
                  />
                  <path
                    d={
                      tacticalMode === 'counter'
                        ? 'M32 68 Q22 44 26 20'
                        : 'M80 62 Q85 40 76 19'
                    }
                    fill="none"
                    stroke="#F5B942"
                    strokeWidth="0.85"
                    markerEnd="url(#loft-attack-arrow)"
                    className="loft-tactical-flow-line"
                  />
                  {tacticalMode === 'counter' && (
                    <path
                      d="M68 68 Q78 44 74 20"
                      fill="none"
                      stroke="#F5B942"
                      strokeWidth="0.85"
                      markerEnd="url(#loft-attack-arrow)"
                      className="loft-tactical-flow-line"
                    />
                  )}
                </g>
              )}
            </svg>

            {/* Attacking / Defensive Line Text Tags */}
            {showLines && (
              <>
                <span
                  className="pointer-events-none absolute right-3 rounded bg-[#050914]/82 px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[#F5B942]"
                  style={{ top: `calc(${attackLineY}% - 18px)` }}
                >
                  {language === 'th' ? 'แนวรุก' : 'ATTACK LINE'}
                </span>
                <span
                  className="pointer-events-none absolute right-3 rounded bg-[#050914]/82 px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[#00E5FF]"
                  style={{ top: `calc(${defenseLineY}% - 18px)` }}
                >
                  {language === 'th' ? 'แนวรับ' : 'DEFENSE LINE'}
                </span>
              </>
            )}

            {/* Draggable 11 Player Tokens */}
            {nodes.map((node) => {
              const isGk = node.slot.role === 'GK';
              const isSelected = selectedNode?.slot.slotId === node.slot.slotId;
              const isDragging = draggingSlotId === node.slot.slotId;
              const jerseyNumber =
                node.player?.jerseyNumber && node.player.jerseyNumber !== '—'
                  ? node.player.jerseyNumber
                  : node.slot.fallbackNum;
              const shortLabel = node.player
                ? node.player.shortName
                : `${node.slot.role} ${node.slot.fallbackNum}`;

              return (
                <button
                  key={node.slot.slotId}
                  type="button"
                  data-dragging={isDragging ? 'true' : 'false'}
                  onPointerDown={(e) => handlePointerDown(node.slot.slotId, e)}
                  onPointerMove={(e) => handlePointerMove(node.slot.slotId, e)}
                  onPointerUp={(e) => handlePointerUp(node.slot.slotId, e)}
                  onPointerCancel={(e) => handlePointerUp(node.slot.slotId, e)}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  aria-label={`${node.slot.role} #${jerseyNumber} ${shortLabel}`}
                  className={`loft-tactical-token absolute flex flex-col items-center cursor-grab active:cursor-grabbing focus:outline-none ${
                    isSelected ? 'z-20 scale-105' : 'z-10 hover:scale-105'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 font-mono-tabular text-xs sm:text-sm font-extrabold shadow-[0_6px_16px_rgba(0,0,0,0.72)] ${
                      isSelected ? 'ring-2 ring-[#00E5FF] ring-offset-2 ring-offset-[#0E4A29]' : ''
                    }`}
                    style={{
                      backgroundColor: isGk ? '#F5B942' : jerseyFill,
                      color: isGk ? '#050914' : jerseyText,
                      borderColor: isSelected ? '#00E5FF' : '#FFFFFF',
                    }}
                  >
                    {jerseyNumber}
                  </span>
                  <span className="mt-1 max-w-[78px] sm:max-w-[96px] truncate rounded bg-[#050914]/88 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-white shadow">
                    {shortLabel}
                  </span>
                  <span className="font-mono-tabular text-[9px] font-bold text-[#93C5FD] drop-shadow">
                    {node.slot.role}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pitch Legend & Simulation Notice */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <Move className="h-3.5 w-3.5 text-[#00E5FF]" />
              <span>
                {language === 'th'
                  ? 'ลากตัวนักเตะเพื่อปรับตำแหน่งบนสนามได้อิสระ · คลิกที่ตัวผู้เล่นเพื่อดูรายละเอียด'
                  : 'Drag any player token freely on the pitch · Click a player to inspect details'}
              </span>
            </span>
            {hasCustomDrag && (
              <span className="font-mono-tabular text-[#F5B942]">
                {language === 'th' ? 'ปรับตำแหน่งเองแล้ว (Custom)' : 'Custom Positions Active'}
              </span>
            )}
          </div>
        </div>

        {/* Right Panel: Selected Player Inspector + Tactical Mode Explanation + Layer Toggles */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Tactical Mode Briefing */}
          <div className="rounded-xl border border-[#00E5FF]/25 bg-[#071026]/92 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
              <Sparkles className="h-4 w-4" />
              <span>{language === 'th' ? activeModeMeta.labelTh : activeModeMeta.labelEn}</span>
            </div>
            <p className="text-sm leading-relaxed text-[#D4DAE8]">
              {language === 'th' ? activeModeMeta.summaryTh : activeModeMeta.summaryEn}
            </p>
            <div className="flex items-start gap-2 pt-2 border-t border-white/[0.08] text-xs text-[#94A3B8]">
              <Info className="h-3.5 w-3.5 text-[#F5B942] shrink-0 mt-0.5" />
              <span>
                {language === 'th'
                  ? 'Tactical Simulation: จัดวางตัวจริงจากรายชื่อนักเตะจริงของสโมสรลงในแผนจำลองเพื่อวิเคราะห์แท็กติก'
                  : 'Tactical Simulation: maps real club squad members into simulated formation positions.'}
              </span>
            </div>
          </div>

          {/* Layer Visibility Controls */}
          <div className="rounded-xl border border-white/[0.08] bg-[#060C1E]/90 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Eye className="h-4 w-4 text-[#F5B942]" />
              <span>{language === 'th' ? 'เลเยอร์ข้อมูลบนสนาม (Overlays)' : 'Tactical Pitch Layers'}</span>
            </div>
            <div className="space-y-2 text-sm">
              {[
                {
                  checked: showLines,
                  toggle: () => setShowLines((v) => !v),
                  label: language === 'th' ? 'แสดงเส้นแนวรุกและแนวรับ' : 'Attack & Defense Lines',
                },
                {
                  checked: showBallPaths,
                  toggle: () => setShowBallPaths((v) => !v),
                  label: language === 'th' ? 'แสดงเส้นทางการเคลื่อนที่ของบอล' : 'Ball Movement Paths',
                },
                {
                  checked: showAttackArrows,
                  toggle: () => setShowAttackArrows((v) => !v),
                  label: language === 'th' ? 'แสดงลูกศรทิศทางการบุก' : 'Attacking Direction Arrows',
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#0A1328]/80 px-3 py-2 cursor-pointer hover:bg-[#0E1A36]"
                >
                  <span className="text-xs sm:text-sm text-[#D4DAE8]">{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={opt.toggle}
                    className="h-4 w-4 accent-[#00BFFF] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Clicked Player Inspector Card */}
          {selectedNode && (
            <div className="rounded-xl border border-white/[0.1] bg-[#071026]/95 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white font-mono-tabular text-sm font-extrabold"
                    style={{
                      backgroundColor: selectedNode.slot.role === 'GK' ? '#F5B942' : jerseyFill,
                      color: selectedNode.slot.role === 'GK' ? '#050914' : jerseyText,
                    }}
                  >
                    {selectedNode.player?.jerseyNumber && selectedNode.player.jerseyNumber !== '—'
                      ? selectedNode.player.jerseyNumber
                      : selectedNode.slot.fallbackNum}
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-xs font-bold text-[#00E5FF]">
                      {selectedNode.slot.role} · {selectedNode.slot.group}
                    </p>
                    <h4 className="font-display text-base font-bold text-white truncate">
                      {selectedNode.player
                        ? selectedNode.player.fullName
                        : `${language === 'th' ? 'ตำแหน่งจำลอง' : 'Simulated Slot'} (${selectedNode.slot.role})`}
                    </h4>
                  </div>
                </div>
                <Shield className="h-4 w-4 text-[#64748B] shrink-0" />
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                {language === 'th' ? selectedNode.slot.roleDescTh : selectedNode.slot.roleDescEn}
              </p>

              {selectedNode.player ? (
                <div className="grid grid-cols-4 gap-2 text-center pt-1">
                  {[
                    { l: 'APP', v: selectedNode.player.appearances ?? '—' },
                    { l: 'G', v: selectedNode.player.goals ?? '—' },
                    { l: 'A', v: selectedNode.player.assists ?? '—' },
                    { l: language === 'th' ? 'อายุ' : 'AGE', v: selectedNode.player.age ?? '—' },
                  ].map((st) => (
                    <div key={st.l} className="rounded-lg bg-[#050914] p-2 border border-white/[0.07]">
                      <p className="text-[10px] text-[#94A3B8]">{st.l}</p>
                      <p className="font-mono-tabular text-sm font-bold text-white">{st.v}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8]">
                  {language === 'th'
                    ? 'กำลังโหลดหรือไม่มีข้อมูลนักเตะรายบุคคลในตำแหน่งนี้'
                    : 'Individual player data unavailable for this slot.'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
