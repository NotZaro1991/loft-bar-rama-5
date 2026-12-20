// Tactical Formation Coordinates & Tactical Mode Offsets (0-100 SVG pitch coordinate space)
// Y = 92 is own goal (bottom), Y = 10 is opponent goal (top) — Vertical Top-View Tactical Board

import type { FormationCode, PlayerPositionGroup, StudioPlayer, TacticalMode } from '../../../../shared/football-studio/types';

export interface FormationSlot {
  slotId: string;
  role: 'GK' | 'CB' | 'LB' | 'RB' | 'LWB' | 'RWB' | 'DM' | 'CM' | 'AM' | 'LM' | 'RM' | 'LW' | 'RW' | 'ST';
  group: PlayerPositionGroup;
  x: number; // 0..100 horizontal
  y: number; // 0..100 vertical (bottom = own goal, top = attacking goal)
  fallbackNum: string;
  roleDescTh: string;
  roleDescEn: string;
}

export const FORMATION_LIST: FormationCode[] = [
  '4-3-3',
  '4-2-3-1',
  '4-4-2',
  '3-5-2',
  '3-4-3',
  '4-1-4-1',
  '5-3-2',
];

export const FORMATIONS: Record<FormationCode, FormationSlot[]> = {
  '4-3-3': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตูเปิดเกมจากแดนหลัง', roleDescEn: 'Sweeper keeper initiating build-up' },
    { slotId: 'lb', role: 'LB', group: 'DEFENDERS', x: 16, y: 72, fallbackNum: '3', roleDescTh: 'แบ็กซ้ายเติมเกมริมเส้นและคุมพื้นที่ด้านกว้าง', roleDescEn: 'Left-back providing width and overlap' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 38, y: 76, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์แบ็กฝั่งซ้ายคุมเกมรับและจ่ายทะลุไลน์', roleDescEn: 'Left centre-back anchoring defence' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 62, y: 76, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์แบ็กฝั่งขวาคุมลูกกลางอากาศ', roleDescEn: 'Right centre-back winning aerial duels' },
    { slotId: 'rb', role: 'RB', group: 'DEFENDERS', x: 84, y: 72, fallbackNum: '2', roleDescTh: 'แบ็กขวาสนับสนุนเกมรุกหรือหุบเข้าแดนกลาง', roleDescEn: 'Right-back overlapping or inverting' },
    { slotId: 'dm', role: 'DM', group: 'MIDFIELDERS', x: 50, y: 58, fallbackNum: '6', roleDescTh: 'กองกลางตัวรับตัดเกมและคุมจังหวะ', roleDescEn: 'Holding pivot dictating tempo' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 30, y: 47, fallbackNum: '8', roleDescTh: 'มิดฟิลด์ฝั่งซ้ายเชื่อมเกมและสอดเข้ากรอบเขตโทษ', roleDescEn: 'Left interior linking half-space' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 70, y: 47, fallbackNum: '10', roleDescTh: 'มิดฟิลด์ฝั่งขวาสร้างสรรค์เกมรุก', roleDescEn: 'Right interior creating chances' },
    { slotId: 'lw', role: 'LW', group: 'FORWARDS', x: 18, y: 26, fallbackNum: '11', roleDescTh: 'ปีกซ้ายดวล 1 ต่อ 1 และตัดเข้าในยิงประตู', roleDescEn: 'Left winger attacking 1v1 and cutting inside' },
    { slotId: 'st', role: 'ST', group: 'FORWARDS', x: 50, y: 18, fallbackNum: '9', roleDescTh: 'กองหน้าตัวเป้าจบสกอร์และพักบอลแดนหน้า', roleDescEn: 'Central striker leading the press & finishing' },
    { slotId: 'rw', role: 'RW', group: 'FORWARDS', x: 82, y: 26, fallbackNum: '7', roleDescTh: 'ปีกขวาฉีกแนวรับและสร้างโอกาสจากริมเส้น', roleDescEn: 'Right winger stretching the backline' },
  ],
  '4-2-3-1': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตูคุมกรอบเขตโทษและออกบอลสั้น', roleDescEn: 'Goalkeeper organizing back four' },
    { slotId: 'lb', role: 'LB', group: 'DEFENDERS', x: 16, y: 74, fallbackNum: '3', roleDescTh: 'แบ็กซ้ายสมดุลรุก-รับ', roleDescEn: 'Balanced left full-back' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 38, y: 77, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์ฝั่งซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 62, y: 77, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์ฝั่งขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'rb', role: 'RB', group: 'DEFENDERS', x: 84, y: 74, fallbackNum: '2', roleDescTh: 'แบ็กขวาสนับสนุนเกมรุกริมเส้น', roleDescEn: 'Right full-back' },
    { slotId: 'ldm', role: 'DM', group: 'MIDFIELDERS', x: 36, y: 58, fallbackNum: '6', roleDescTh: 'มิดฟิลด์คู่กลางฝั่งซ้ายคุมเกมรับ', roleDescEn: 'Left double-pivot shield' },
    { slotId: 'rdm', role: 'DM', group: 'MIDFIELDERS', x: 64, y: 58, fallbackNum: '8', roleDescTh: 'มิดฟิลด์คู่กลางฝั่งขวาเปลี่ยนบอลขึ้นหน้า', roleDescEn: 'Right double-pivot progressor' },
    { slotId: 'lw', role: 'LW', group: 'FORWARDS', x: 19, y: 36, fallbackNum: '11', roleDescTh: 'ตัวรุกริมเส้นซ้าย', roleDescEn: 'Left attacking winger' },
    { slotId: 'am', role: 'AM', group: 'MIDFIELDERS', x: 50, y: 36, fallbackNum: '10', roleDescTh: 'เพลย์เมกเกอร์หมายเลข 10 ปั้นเกมหลังกองหน้า', roleDescEn: 'No.10 playmaker between the lines' },
    { slotId: 'rw', role: 'RW', group: 'FORWARDS', x: 81, y: 36, fallbackNum: '7', roleDescTh: 'ตัวรุกริมเส้นขวา', roleDescEn: 'Right attacking winger' },
    { slotId: 'st', role: 'ST', group: 'FORWARDS', x: 50, y: 18, fallbackNum: '9', roleDescTh: 'ศูนย์หน้าตัวเป้าปิดบัญชีในเขตโทษ', roleDescEn: 'Focal point centre-forward' },
  ],
  '4-4-2': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตู', roleDescEn: 'Goalkeeper' },
    { slotId: 'lb', role: 'LB', group: 'DEFENDERS', x: 16, y: 74, fallbackNum: '3', roleDescTh: 'แบ็กซ้าย', roleDescEn: 'Left-back' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 38, y: 76, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์แบ็กซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 62, y: 76, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์แบ็กขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'rb', role: 'RB', group: 'DEFENDERS', x: 84, y: 74, fallbackNum: '2', roleDescTh: 'แบ็กขวา', roleDescEn: 'Right-back' },
    { slotId: 'lm', role: 'LM', group: 'MIDFIELDERS', x: 16, y: 49, fallbackNum: '11', roleDescTh: 'กองกลางริมเส้นซ้าย', roleDescEn: 'Left midfielder' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 39, y: 52, fallbackNum: '6', roleDescTh: 'มิดฟิลด์คู่กลางซ้าย', roleDescEn: 'Left central midfielder' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 61, y: 52, fallbackNum: '8', roleDescTh: 'มิดฟิลด์คู่กลางขวา', roleDescEn: 'Right central midfielder' },
    { slotId: 'rm', role: 'RM', group: 'MIDFIELDERS', x: 84, y: 49, fallbackNum: '7', roleDescTh: 'กองกลางริมเส้นขวา', roleDescEn: 'Right midfielder' },
    { slotId: 'lst', role: 'ST', group: 'FORWARDS', x: 37, y: 22, fallbackNum: '9', roleDescTh: 'กองหน้าคู่ฝั่งซ้าย', roleDescEn: 'Left striker' },
    { slotId: 'rst', role: 'ST', group: 'FORWARDS', x: 63, y: 22, fallbackNum: '10', roleDescTh: 'กองหน้าคู่ฝั่งขวา', roleDescEn: 'Right striker' },
  ],
  '3-5-2': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตู', roleDescEn: 'Goalkeeper' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 26, y: 75, fallbackNum: '6', roleDescTh: 'เซ็นเตอร์ฝั่งซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'ccb', role: 'CB', group: 'DEFENDERS', x: 50, y: 77, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์ตัวกลางคุมแนวรับ', roleDescEn: 'Central sweeper defender' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 74, y: 75, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์ฝั่งขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'lwb', role: 'LB', group: 'DEFENDERS', x: 13, y: 50, fallbackNum: '3', roleDescTh: 'วิงแบ็กซ้ายวิ่งขึ้นลงเต็มกราบ', roleDescEn: 'Left wing-back covering the flank' },
    { slotId: 'dm', role: 'DM', group: 'MIDFIELDERS', x: 50, y: 57, fallbackNum: '16', roleDescTh: 'มิดฟิลด์ตัวรับ', roleDescEn: 'Deep-lying playmaker' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 34, y: 46, fallbackNum: '8', roleDescTh: 'มิดฟิลด์บ็อกซ์ทูบ็อกซ์ซ้าย', roleDescEn: 'Left box-to-box midfielder' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 66, y: 46, fallbackNum: '10', roleDescTh: 'มิดฟิลด์ตัวสร้างเกมขวา', roleDescEn: 'Right creative midfielder' },
    { slotId: 'rwb', role: 'RB', group: 'DEFENDERS', x: 87, y: 50, fallbackNum: '2', roleDescTh: 'วิงแบ็กขวาวิ่งขึ้นลงเต็มกราบ', roleDescEn: 'Right wing-back covering the flank' },
    { slotId: 'lst', role: 'ST', group: 'FORWARDS', x: 37, y: 21, fallbackNum: '9', roleDescTh: 'กองหน้าคู่ซ้าย', roleDescEn: 'Left striker' },
    { slotId: 'rst', role: 'ST', group: 'FORWARDS', x: 63, y: 21, fallbackNum: '11', roleDescTh: 'กองหน้าคู่ขวา', roleDescEn: 'Right striker' },
  ],
  '3-4-3': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตู', roleDescEn: 'Goalkeeper' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 26, y: 75, fallbackNum: '6', roleDescTh: 'เซ็นเตอร์ฝั่งซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'ccb', role: 'CB', group: 'DEFENDERS', x: 50, y: 78, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์ตัวกลาง', roleDescEn: 'Central defender' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 74, y: 75, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์ฝั่งขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'lwb', role: 'LB', group: 'DEFENDERS', x: 14, y: 52, fallbackNum: '3', roleDescTh: 'วิงแบ็กซ้ายเติมเกมรุกสูง', roleDescEn: 'Attacking left wing-back' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 38, y: 53, fallbackNum: '8', roleDescTh: 'มิดฟิลด์คู่กลางซ้าย', roleDescEn: 'Left central midfielder' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 62, y: 53, fallbackNum: '16', roleDescTh: 'มิดฟิลด์คู่กลางขวา', roleDescEn: 'Right central midfielder' },
    { slotId: 'rwb', role: 'RB', group: 'DEFENDERS', x: 86, y: 52, fallbackNum: '2', roleDescTh: 'วิงแบ็กขวาเติมเกมรุกสูง', roleDescEn: 'Attacking right wing-back' },
    { slotId: 'lw', role: 'LW', group: 'FORWARDS', x: 24, y: 28, fallbackNum: '10', roleDescTh: 'แนวรุกฝั่งซ้ายหุบเข้าใน', roleDescEn: 'Left inside forward' },
    { slotId: 'st', role: 'ST', group: 'FORWARDS', x: 50, y: 18, fallbackNum: '9', roleDescTh: 'กองหน้าตัวเป้า', roleDescEn: 'Centre-forward' },
    { slotId: 'rw', role: 'RW', group: 'FORWARDS', x: 76, y: 28, fallbackNum: '7', roleDescTh: 'แนวรุกฝั่งขวาหุบเข้าใน', roleDescEn: 'Right inside forward' },
  ],
  '4-1-4-1': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตู', roleDescEn: 'Goalkeeper' },
    { slotId: 'lb', role: 'LB', group: 'DEFENDERS', x: 16, y: 74, fallbackNum: '3', roleDescTh: 'แบ็กซ้าย', roleDescEn: 'Left-back' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 38, y: 76, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์ซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 62, y: 76, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์ขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'rb', role: 'RB', group: 'DEFENDERS', x: 84, y: 74, fallbackNum: '2', roleDescTh: 'แบ็กขวา', roleDescEn: 'Right-back' },
    { slotId: 'dm', role: 'DM', group: 'MIDFIELDERS', x: 50, y: 61, fallbackNum: '6', roleDescTh: 'มิดฟิลด์ตัวรับเดี่ยวหน้าแผงหลัง', roleDescEn: 'Single anchor holding midfielder' },
    { slotId: 'lw', role: 'LW', group: 'FORWARDS', x: 16, y: 41, fallbackNum: '11', roleDescTh: 'ริมเส้นซ้ายช่วยรับและเติมเกมรุก', roleDescEn: 'Wide left midfielder' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 38, y: 42, fallbackNum: '8', roleDescTh: 'กองกลางตัวรุกซ้าย', roleDescEn: 'Left attacking midfielder' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 62, y: 42, fallbackNum: '10', roleDescTh: 'กองกลางตัวรุกขวา', roleDescEn: 'Right attacking midfielder' },
    { slotId: 'rw', role: 'RW', group: 'FORWARDS', x: 84, y: 41, fallbackNum: '7', roleDescTh: 'ริมเส้นขวาช่วยรับและเติมเกมรุก', roleDescEn: 'Wide right midfielder' },
    { slotId: 'st', role: 'ST', group: 'FORWARDS', x: 50, y: 19, fallbackNum: '9', roleDescTh: 'กองหน้าตัวเป้า', roleDescEn: 'Lone striker' },
  ],
  '5-3-2': [
    { slotId: 'gk', role: 'GK', group: 'GOALKEEPERS', x: 50, y: 90, fallbackNum: '1', roleDescTh: 'ผู้รักษาประตู', roleDescEn: 'Goalkeeper' },
    { slotId: 'lb', role: 'LB', group: 'DEFENDERS', x: 13, y: 68, fallbackNum: '3', roleDescTh: 'วิงแบ็กซ้ายปิดริมเส้น', roleDescEn: 'Left wing-back' },
    { slotId: 'lcb', role: 'CB', group: 'DEFENDERS', x: 31, y: 76, fallbackNum: '6', roleDescTh: 'เซ็นเตอร์ซ้าย', roleDescEn: 'Left centre-back' },
    { slotId: 'ccb', role: 'CB', group: 'DEFENDERS', x: 50, y: 78, fallbackNum: '4', roleDescTh: 'เซ็นเตอร์ตัวกลาง', roleDescEn: 'Central defender' },
    { slotId: 'rcb', role: 'CB', group: 'DEFENDERS', x: 69, y: 76, fallbackNum: '5', roleDescTh: 'เซ็นเตอร์ขวา', roleDescEn: 'Right centre-back' },
    { slotId: 'rb', role: 'RB', group: 'DEFENDERS', x: 87, y: 68, fallbackNum: '2', roleDescTh: 'วิงแบ็กขวาปิดริมเส้น', roleDescEn: 'Right wing-back' },
    { slotId: 'lcm', role: 'CM', group: 'MIDFIELDERS', x: 30, y: 48, fallbackNum: '8', roleDescTh: 'มิดฟิลด์ฝั่งซ้าย', roleDescEn: 'Left central midfielder' },
    { slotId: 'dm', role: 'DM', group: 'MIDFIELDERS', x: 50, y: 54, fallbackNum: '16', roleDescTh: 'กองกลางตัวคุมเกม', roleDescEn: 'Holding central midfielder' },
    { slotId: 'rcm', role: 'CM', group: 'MIDFIELDERS', x: 70, y: 48, fallbackNum: '10', roleDescTh: 'มิดฟิลด์ฝั่งขวา', roleDescEn: 'Right central midfielder' },
    { slotId: 'lst', role: 'ST', group: 'FORWARDS', x: 37, y: 22, fallbackNum: '9', roleDescTh: 'กองหน้าคู่ซ้าย', roleDescEn: 'Left striker' },
    { slotId: 'rst', role: 'ST', group: 'FORWARDS', x: 63, y: 22, fallbackNum: '11', roleDescTh: 'กองหน้าคู่ขวา', roleDescEn: 'Right striker' },
  ],
};

export interface TacticalModeSpec {
  id: TacticalMode;
  labelTh: string;
  labelEn: string;
  summaryTh: string;
  summaryEn: string;
}

export const TACTICAL_MODES: TacticalModeSpec[] = [
  {
    id: 'positioning',
    labelTh: 'ตำแหน่งมาตรฐาน (Positioning)',
    labelEn: 'Player Positioning',
    summaryTh: 'โครงสร้างการยืนตำแหน่งสมดุลทั้ง 3 แดนตามระบบการเล่นที่เลือก',
    summaryEn: 'Balanced base structure across defensive, midfield, and attacking lines.',
  },
  {
    id: 'attacking',
    labelTh: 'รูปเกมรุก (Attacking Shape)',
    labelEn: 'Attacking Shape',
    summaryTh: 'ดันไลน์แนวรับขึ้นกลางสนาม ฟูลแบ็กเติมเกมกว้าง และเน้นโจมตีช่อง Half-space',
    summaryEn: 'High defensive line, overlapping full-backs, and aggressive half-space penetration.',
  },
  {
    id: 'defensive',
    labelTh: 'รูปเกมรับ (Defensive Shape)',
    labelEn: 'Defensive Shape',
    summaryTh: 'ถอยไลน์บีบพื้นที่ระหว่างแดนให้กระชับ ปิดช่องจ่ายตรงกลางสนาม',
    summaryEn: 'Compact mid-to-low defensive block squeezing central passing lanes.',
  },
  {
    id: 'pressing',
    labelTh: 'เพรสซิ่งสูง (Pressing Structure)',
    labelEn: 'Pressing Structure',
    summaryTh: 'ดันแนวรุกและกองกลางบีบพื้นที่แดนบนเพื่อตัดบอลเร็วในแดนคู่แข่ง',
    summaryEn: 'High front-foot pressing traps forcing turnovers in the opposition half.',
  },
  {
    id: 'buildup',
    labelTh: 'การขึ้นเกม (Build-up Play)',
    labelEn: 'Build-up Play',
    summaryTh: 'เซ็นเตอร์ถ่างออกรับบอลจากผู้รักษาประตู มิดฟิลด์ตัวรับลงมาเชื่อมเกม 3+1',
    summaryEn: 'Split centre-backs with pivot dropping to form structured first-phase progression.',
  },
  {
    id: 'counter',
    labelTh: 'สวนกลับเร็ว (Counter Attack)',
    labelEn: 'Counter Attack',
    summaryTh: 'ตั้งรับรอจังหวะตัดบอลแล้วปล่อยบอลยาว/แทงทะลุช่องสู่แนวรุกความเร็วสูง',
    summaryEn: 'Rapid vertical transitions exploiting space behind an advanced opponent line.',
  },
];

// Adjust base coordinates smoothly depending on the selected Tactical Mode
export function computeTacticalCoordinates(
  slot: FormationSlot,
  mode: TacticalMode
): { x: number; y: number } {
  let { x, y } = slot;

  if (slot.role === 'GK') {
    if (mode === 'attacking' || mode === 'pressing') y = 84;
    if (mode === 'buildup') y = 88;
    return { x, y };
  }

  switch (mode) {
    case 'attacking':
      y = Math.max(12, y - 10);
      if (slot.role === 'LB') { x = Math.max(9, x - 4); y = Math.max(38, y - 8); }
      if (slot.role === 'RB') { x = Math.min(91, x + 4); y = Math.max(38, y - 8); }
      break;
    case 'defensive':
      y = Math.min(82, y + 12);
      // Squeeze horizontally towards center
      x = 50 + (x - 50) * 0.82;
      break;
    case 'pressing':
      y = Math.max(11, y - 13);
      x = 50 + (x - 50) * 0.92;
      break;
    case 'buildup':
      if (slot.role === 'CB') {
        y = Math.min(81, y + 4);
        x = x < 45 ? Math.max(20, x - 7) : x > 55 ? Math.min(80, x + 7) : x;
      } else if (slot.role === 'DM') {
        y = Math.min(72, y + 9);
      } else if (slot.role === 'LB' || slot.role === 'RB') {
        y = Math.max(46, y - 8);
      }
      break;
    case 'counter':
      if (slot.group === 'DEFENDERS') {
        y = Math.min(82, y + 7);
      } else if (slot.group === 'FORWARDS') {
        y = Math.max(14, y - 6);
      } else {
        y = Math.min(68, y + 4);
      }
      break;
    default:
      break;
  }

  return {
    x: Math.max(8, Math.min(92, Math.round(x * 10) / 10)),
    y: Math.max(10, Math.min(92, Math.round(y * 10) / 10)),
  };
}

// Assign real club players into the 11 formation slots cleanly (never inventing player names)
export function assignPlayersToFormation(
  slots: FormationSlot[],
  squad: StudioPlayer[]
): Array<{ slot: FormationSlot; player: StudioPlayer | null }> {
  const usedIds = new Set<string>();

  const pickByGroup = (group: PlayerPositionGroup): StudioPlayer | null => {
    const match = squad.find((p) => p.positionGroup === group && !usedIds.has(p.id));
    if (match) {
      usedIds.add(match.id);
      return match;
    }
    const fallback = squad.find((p) => !usedIds.has(p.id));
    if (fallback) {
      usedIds.add(fallback.id);
      return fallback;
    }
    return null;
  };

  return slots.map((slot) => ({
    slot,
    player: squad.length > 0 ? pickByGroup(slot.group) : null,
  }));
}
