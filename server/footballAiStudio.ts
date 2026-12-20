// Server-Side Football Data Adapter & Google Gemini AI Service
// Strictly server-side: GEMINI_API_KEY is never exposed to the browser.
// Uses @google/genai Interactions API (ai.interactions.create) with rate limiting, caching, and deduplication.

import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { handleFootballStandingsRequest } from '../shared/football-core/standingsHandler';
import type { FootballApiEnvConfig, PremierLeagueStandingsPayload } from '../shared/football-core/types';
import { buildFallbackKits, findClubMetadata } from '../shared/football-studio/clubMetadata';
import type {
  AiAskResult,
  AiCompareResult,
  AiMatchPreviewResult,
  AiTeamAnalysisResult,
  PlayerPositionGroup,
  StudioFixture,
  StudioOverviewPayload,
  StudioPlayer,
  StudioRosterPayload,
  StudioTeamRecord,
} from '../shared/football-studio/types';

const GEMINI_MODEL = 'gemini-helium';
const ESPN_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1';
const ESPN_STANDINGS_URL = 'https://site.web.api.espn.com/apis/v2/sports/soccer/eng.1/standings';
const UPSTREAM_TIMEOUT_MS = 12_000;

const OVERVIEW_TTL_MS = 5 * 60_000;
const ROSTER_TTL_MS = 30 * 60_000;
const AI_CACHE_TTL_MS = 15 * 60_000;

const AI_RATE_LIMIT_WINDOW_MS = 60_000;
const AI_RATE_LIMIT_MAX = 18;

interface CacheItem<T> {
  data: T;
  savedAtMs: number;
}

const overviewCache = new Map<string, CacheItem<StudioOverviewPayload>>();
const rosterCache = new Map<string, CacheItem<StudioRosterPayload>>();
const aiAnalysisCache = new Map<string, CacheItem<AiTeamAnalysisResult>>();
const aiCompareCache = new Map<string, CacheItem<AiCompareResult>>();
const aiPreviewCache = new Map<string, CacheItem<AiMatchPreviewResult>>();

const inflightOverview = new Map<string, Promise<StudioOverviewPayload>>();
const inflightRoster = new Map<string, Promise<StudioRosterPayload>>();
const inflightAiCalls = new Map<string, Promise<unknown>>();
const aiRateBuckets = new Map<string, number[]>();

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function checkAiRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - AI_RATE_LIMIT_WINDOW_MS;
  const list = (aiRateBuckets.get(ip) ?? []).filter((t) => t > cutoff);
  if (list.length >= AI_RATE_LIMIT_MAX) {
    const oldest = list[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + AI_RATE_LIMIT_WINDOW_MS - now) / 1000));
    aiRateBuckets.set(ip, list);
    return { allowed: false, retryAfterSec };
  }
  list.push(now);
  aiRateBuckets.set(ip, list);
  if (aiRateBuckets.size > 1500) {
    for (const [key, timestamps] of aiRateBuckets.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) aiRateBuckets.delete(key);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = UPSTREAM_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': 'LOFT-BAR-RAMA5-Tactical-Studio/1.0' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Upstream HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function formatDateCompact(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function normalizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return fallback;
}

function mapPositionGroup(positionName: string, abbr: string): PlayerPositionGroup {
  const combined = `${positionName} ${abbr}`.toLowerCase();
  if (combined.includes('goalkeeper') || abbr.toUpperCase() === 'G' || abbr.toUpperCase() === 'GK') {
    return 'GOALKEEPERS';
  }
  if (
    combined.includes('defender') ||
    combined.includes('back') ||
    abbr.toUpperCase() === 'D' ||
    ['CB', 'LB', 'RB', 'WB'].includes(abbr.toUpperCase())
  ) {
    return 'DEFENDERS';
  }
  if (
    combined.includes('midfield') ||
    abbr.toUpperCase() === 'M' ||
    ['CM', 'DM', 'AM', 'LM', 'RM'].includes(abbr.toUpperCase())
  ) {
    return 'MIDFIELDERS';
  }
  return 'FORWARDS';
}

function extractStatValue(
  categories: Array<{ name?: string; stats?: Array<{ name?: string; value?: number }> }> | undefined,
  statName: string
): number | null {
  if (!Array.isArray(categories)) return null;
  for (const cat of categories) {
    if (!Array.isArray(cat.stats)) continue;
    for (const s of cat.stats) {
      if (s.name === statName && typeof s.value === 'number' && Number.isFinite(s.value)) {
        return Math.round(s.value);
      }
    }
  }
  return null;
}

// Fetch upcoming + live fixtures from ESPN across current matchday and next 10 days
async function fetchUpcomingFixtures(): Promise<{ fixtures: StudioFixture[]; teamForms: Map<string, string> }> {
  const teamForms = new Map<string, string>();
  const fixtureMap = new Map<string, StudioFixture>();

  const now = new Date();
  const dateQueries: string[] = ['']; // default current scoreboard
  // Check upcoming 10 days so weekend & midweek fixtures are always available
  for (let offset = 1; offset <= 10; offset += 1) {
    const dt = new Date(now.getTime() + offset * 86_400_000);
    dateQueries.push(formatDateCompact(dt));
  }

  const results = await Promise.allSettled(
    dateQueries.map((d) =>
      fetchJsonWithTimeout<Record<string, unknown>>(
        d ? `${ESPN_BASE}/scoreboard?dates=${d}` : `${ESPN_BASE}/scoreboard`,
        9_000
      )
    )
  );

  for (const res of results) {
    if (res.status !== 'fulfilled' || !res.value) continue;
    const events = Array.isArray(res.value.events) ? res.value.events : [];
    for (const ev of events as Array<Record<string, unknown>>) {
      const id = String(ev.id || '');
      if (!id || fixtureMap.has(id)) continue;

      const competitions = Array.isArray(ev.competitions) ? (ev.competitions as Array<Record<string, unknown>>) : [];
      const comp = competitions[0];
      if (!comp) continue;

      const competitors = Array.isArray(comp.competitors)
        ? (comp.competitors as Array<Record<string, unknown>>)
        : [];
      const home = competitors.find((c) => c.homeAway === 'home');
      const away = competitors.find((c) => c.homeAway === 'away');
      if (!home || !away) continue;

      const homeTeamObj = (home.team || {}) as Record<string, unknown>;
      const awayTeamObj = (away.team || {}) as Record<string, unknown>;
      const homeId = String(homeTeamObj.id || '');
      const awayId = String(awayTeamObj.id || '');

      const homeForm = typeof home.form === 'string' && home.form.trim() ? home.form.trim() : null;
      const awayForm = typeof away.form === 'string' && away.form.trim() ? away.form.trim() : null;
      if (homeId && homeForm && !teamForms.has(homeId)) teamForms.set(homeId, homeForm);
      if (awayId && awayForm && !teamForms.has(awayId)) teamForms.set(awayId, awayForm);

      const venueObj = (comp.venue || {}) as Record<string, unknown>;
      const statusObj = (ev.status || {}) as Record<string, unknown>;
      const statusType = (statusObj.type || {}) as Record<string, unknown>;

      const homeMeta = findClubMetadata({ espnId: homeId, name: String(homeTeamObj.displayName || '') });
      const awayMeta = findClubMetadata({ espnId: awayId, name: String(awayTeamObj.displayName || '') });

      fixtureMap.set(id, {
        id,
        name: String(ev.name || `${homeTeamObj.displayName || ''} vs ${awayTeamObj.displayName || ''}`),
        dateIso: String(ev.date || ''),
        statusName: String(statusType.name || 'STATUS_SCHEDULED'),
        statusDetail: String(statusType.shortDetail || statusType.description || 'Scheduled'),
        completed: Boolean(statusType.completed),
        leagueName: 'English Premier League',
        stadium: String(venueObj.fullName || homeMeta?.stadiumName || 'Premier League Stadium'),
        homeTeam: {
          id: homeId,
          name: String(homeTeamObj.displayName || homeMeta?.nameEn || 'Home'),
          abbreviation: String(homeTeamObj.abbreviation || ''),
          logo: String(homeTeamObj.logo || `https://a.espncdn.com/i/teamlogos/soccer/500/${homeId}.png`),
          score: typeof home.score === 'string' && home.score !== '' ? home.score : null,
          form: homeForm,
        },
        awayTeam: {
          id: awayId,
          name: String(awayTeamObj.displayName || awayMeta?.nameEn || 'Away'),
          abbreviation: String(awayTeamObj.abbreviation || ''),
          logo: String(awayTeamObj.logo || `https://a.espncdn.com/i/teamlogos/soccer/500/${awayId}.png`),
          score: typeof away.score === 'string' && away.score !== '' ? away.score : null,
          form: awayForm,
        },
      });
    }
  }

  const fixtures = Array.from(fixtureMap.values())
    .sort((a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime())
    .slice(0, 20);

  return { fixtures, teamForms };
}

// Primary Data Adapter: reads existing /standings API first if configured, then syncs/falls back with live ESPN 2026-27 Premier League API
async function buildOverviewPayload(footballEnv: FootballApiEnvConfig): Promise<StudioOverviewPayload> {
  // 1. Check existing /standings API cleanly without modifying its behavior
  let existingStandings: PremierLeagueStandingsPayload | null = null;
  if ((footballEnv.FOOTBALL_DATA_API_KEY || '').trim()) {
    try {
      const internalReq = new Request('http://localhost/standings', { method: 'GET' });
      const internalRes = await handleFootballStandingsRequest(internalReq, footballEnv);
      if (internalRes.ok) {
        const parsed = (await internalRes.json()) as PremierLeagueStandingsPayload;
        if (parsed && parsed.ok === true && Array.isArray(parsed.table) && parsed.table.length > 0) {
          existingStandings = parsed;
        }
      }
    } catch {
      existingStandings = null;
    }
  }

  // 2. Fetch live ESPN standings + teams + fixtures in parallel for full 20-club data, colors, IDs, forms & fixtures
  const [espnStandingsRes, espnTeamsRes, fixturesBundle] = await Promise.all([
    fetchJsonWithTimeout<Record<string, unknown>>(ESPN_STANDINGS_URL).catch(() => null),
    fetchJsonWithTimeout<Record<string, unknown>>(`${ESPN_BASE}/teams?limit=25`).catch(() => null),
    fetchUpcomingFixtures().catch(() => ({ fixtures: [] as StudioFixture[], teamForms: new Map<string, string>() })),
  ]);

  // Index ESPN team metadata (colors, logos, IDs)
  const espnTeamByName = new Map<string, Record<string, unknown>>();
  const espnTeamById = new Map<string, Record<string, unknown>>();
  const sportsArr = Array.isArray(espnTeamsRes?.sports) ? (espnTeamsRes.sports as Array<Record<string, unknown>>) : [];
  const leaguesArr = Array.isArray(sportsArr[0]?.leagues)
    ? (sportsArr[0].leagues as Array<Record<string, unknown>>)
    : [];
  const rawEspnTeams = Array.isArray(leaguesArr[0]?.teams)
    ? (leaguesArr[0].teams as Array<{ team?: Record<string, unknown> }>)
    : [];

  for (const wrapper of rawEspnTeams) {
    const t = wrapper.team;
    if (!t) continue;
    const id = String(t.id || '');
    const displayName = String(t.displayName || '').toLowerCase();
    if (id) espnTeamById.set(id, t);
    if (displayName) espnTeamByName.set(displayName, t);
  }

  const teams: StudioTeamRecord[] = [];
  let seasonLabel = '2026/2027';
  let standingsSource: 'football-data.org' | 'espn-live' = 'espn-live';
  let standingsSourceLabel = 'ESPN Premier League Live Feed (eng.1)';

  if (existingStandings && existingStandings.table.length > 0) {
    standingsSource = 'football-data.org';
    standingsSourceLabel = 'Existing Standings API (football-data.org V4)';
    seasonLabel = `${existingStandings.season.year}/${existingStandings.season.year + 1}`;

    for (const row of existingStandings.table) {
      const meta = findClubMetadata({
        name: row.team.name,
        shortName: row.team.shortName,
        abbreviation: row.team.tla,
      });
      const espnMatch =
        (meta?.espnId ? espnTeamById.get(meta.espnId) : undefined) ||
        espnTeamByName.get(row.team.name.toLowerCase()) ||
        espnTeamByName.get(row.team.shortName.toLowerCase());
      const resolvedId = String(espnMatch?.id || meta?.espnId || row.team.id);
      const primaryColor = meta?.primaryColor || normalizeHex(espnMatch?.color, '#00BFFF');
      const secondaryColor = meta?.secondaryColor || normalizeHex(espnMatch?.alternateColor, '#FFFFFF');
      const liveForm = row.form || fixturesBundle.teamForms.get(resolvedId) || null;

      teams.push({
        id: resolvedId,
        footballDataTeamId: row.team.id,
        name: row.team.name,
        shortName: row.team.shortName || row.team.name,
        nameTh: meta?.nameTh || row.team.shortName || row.team.name,
        abbreviation: row.team.tla || String(espnMatch?.abbreviation || row.team.shortName.slice(0, 3).toUpperCase()),
        logo: row.team.crest || `https://a.espncdn.com/i/teamlogos/soccer/500/${resolvedId}.png`,
        nicknameTh: meta?.nicknameTh || row.team.shortName,
        nicknameEn: meta?.nicknameEn || String(espnMatch?.nickname || row.team.shortName),
        position: row.position,
        played: row.playedGames,
        won: row.won,
        drawn: row.draw,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
        points: row.points,
        form: liveForm,
        primaryColor,
        secondaryColor,
        founded: meta?.founded ?? null,
        cityTh: meta?.cityTh || 'อังกฤษ',
        cityEn: meta?.cityEn || 'England',
        countryTh: 'อังกฤษ',
        countryEn: 'England',
        stadiumName: meta?.stadiumName || 'Premier League Stadium',
        stadiumCapacity: meta?.stadiumCapacity ?? null,
        stadiumSummaryTh:
          meta?.stadiumSummaryTh || 'สนามเหย้าประจำสโมสรในศึกพรีเมียร์ลีก อังกฤษ',
        stadiumSummaryEn:
          meta?.stadiumSummaryEn || 'Official Premier League home venue.',
        stadiumPitchSize: meta?.stadiumPitchSize || '105m × 68m',
        stadiumOpened: meta?.stadiumOpened ?? null,
        managerName: null,
        defaultFormation: meta?.defaultFormation || '4-2-3-1',
        playingStyleTh:
          meta?.playingStyleTh || 'เน้นสมดุลเกมรุก-รับตามโครงสร้างแท็กติกพรีเมียร์ลีกสมัยใหม่',
        playingStyleEn:
          meta?.playingStyleEn || 'Balanced modern Premier League tactical structure.',
        historyTh:
          meta?.historyTh || 'สโมสรสมาชิกฟุตบอลพรีเมียร์ลีก อังกฤษ',
        historyEn: meta?.historyEn || 'English Premier League member club.',
        honoursTh: meta?.honoursTh || ['สโมสรพรีเมียร์ลีก อังกฤษ'],
        honoursEn: meta?.honoursEn || ['English Premier League Club'],
        kitSupplier: meta?.kitSupplier || 'Official Club Supplier',
        kits: meta?.kits || buildFallbackKits(primaryColor, secondaryColor),
        popular: Boolean(meta?.popular),
        standingsSource,
      });
    }
  } else if (espnStandingsRes) {
    const children = Array.isArray(espnStandingsRes.children)
      ? (espnStandingsRes.children as Array<Record<string, unknown>>)
      : [];
    const standingsBlock = (children[0]?.standings || {}) as Record<string, unknown>;
    const rawSeasonDisplay = String(standingsBlock.seasonDisplayName || '');
    const seasonYearMatch = rawSeasonDisplay.match(/(20\d{2})[-/](\d{2,4})/);
    if (seasonYearMatch) {
      const startY = Number(seasonYearMatch[1]);
      seasonLabel = `${startY}/${startY + 1}`;
    }

    const entries = Array.isArray(standingsBlock.entries)
      ? (standingsBlock.entries as Array<Record<string, unknown>>)
      : [];

    const readStat = (stats: Array<Record<string, unknown>>, name: string): number => {
      const found = stats.find((s) => s.name === name);
      if (!found) return 0;
      const num = Number(found.value);
      return Number.isFinite(num) ? num : 0;
    };

    entries.forEach((entry, idx) => {
      const teamObj = (entry.team || {}) as Record<string, unknown>;
      const stats = Array.isArray(entry.stats) ? (entry.stats as Array<Record<string, unknown>>) : [];
      const espnId = String(teamObj.id || idx + 1);
      const teamName = String(teamObj.displayName || teamObj.name || 'Premier League Club');
      const shortName = String(teamObj.shortDisplayName || teamObj.name || teamName);
      const abbr = String(teamObj.abbreviation || shortName.slice(0, 3).toUpperCase());
      const logos = Array.isArray(teamObj.logos) ? (teamObj.logos as Array<Record<string, unknown>>) : [];
      const logoHref = String(logos[0]?.href || `https://a.espncdn.com/i/teamlogos/soccer/500/${espnId}.png`);

      const meta = findClubMetadata({ espnId, name: teamName, shortName, abbreviation: abbr });
      const espnExtra = espnTeamById.get(espnId);
      const primaryColor = meta?.primaryColor || normalizeHex(espnExtra?.color, '#00BFFF');
      const secondaryColor = meta?.secondaryColor || normalizeHex(espnExtra?.alternateColor, '#FFFFFF');

      const rankVal = readStat(stats, 'rank');
      const played = readStat(stats, 'gamesPlayed');
      const won = readStat(stats, 'wins');
      const drawn = readStat(stats, 'ties');
      const lost = readStat(stats, 'losses');
      const goalsFor = readStat(stats, 'pointsFor');
      const goalsAgainst = readStat(stats, 'pointsAgainst');
      const goalDifference = readStat(stats, 'pointDifferential');
      const points = readStat(stats, 'points');

      teams.push({
        id: espnId,
        footballDataTeamId: null,
        name: teamName,
        shortName,
        nameTh: meta?.nameTh || shortName,
        abbreviation: abbr,
        logo: logoHref,
        nicknameTh: meta?.nicknameTh || String(espnExtra?.nickname || shortName),
        nicknameEn: meta?.nicknameEn || String(espnExtra?.nickname || shortName),
        position: rankVal > 0 ? rankVal : idx + 1,
        played,
        won,
        drawn,
        lost,
        goalsFor,
        goalsAgainst,
        goalDifference,
        points,
        form: fixturesBundle.teamForms.get(espnId) || null,
        primaryColor,
        secondaryColor,
        founded: meta?.founded ?? null,
        cityTh: meta?.cityTh || 'อังกฤษ',
        cityEn: meta?.cityEn || 'England',
        countryTh: 'อังกฤษ',
        countryEn: 'England',
        stadiumName: meta?.stadiumName || 'Premier League Stadium',
        stadiumCapacity: meta?.stadiumCapacity ?? null,
        stadiumSummaryTh:
          meta?.stadiumSummaryTh || 'สนามเหย้าประจำสโมสรในศึกพรีเมียร์ลีก อังกฤษ',
        stadiumSummaryEn:
          meta?.stadiumSummaryEn || 'Official Premier League home venue.',
        stadiumPitchSize: meta?.stadiumPitchSize || '105m × 68m',
        stadiumOpened: meta?.stadiumOpened ?? null,
        managerName: null,
        defaultFormation: meta?.defaultFormation || '4-2-3-1',
        playingStyleTh:
          meta?.playingStyleTh || 'เน้นสมดุลเกมรุก-รับตามโครงสร้างแท็กติกพรีเมียร์ลีกสมัยใหม่',
        playingStyleEn:
          meta?.playingStyleEn || 'Balanced modern Premier League tactical structure.',
        historyTh: meta?.historyTh || 'สโมสรสมาชิกฟุตบอลพรีเมียร์ลีก อังกฤษ',
        historyEn: meta?.historyEn || 'English Premier League member club.',
        honoursTh: meta?.honoursTh || ['สโมสรพรีเมียร์ลีก อังกฤษ'],
        honoursEn: meta?.honoursEn || ['English Premier League Club'],
        kitSupplier: meta?.kitSupplier || 'Official Club Supplier',
        kits: meta?.kits || buildFallbackKits(primaryColor, secondaryColor),
        popular: Boolean(meta?.popular),
        standingsSource: 'espn-live',
      });
    });
  }

  // Sort strictly by official league position
  teams.sort((a, b) => a.position - b.position);

  return {
    ok: true,
    seasonLabel,
    competitionName: 'Premier League',
    standingsSource,
    standingsSourceLabel,
    fixturesSourceLabel: 'ESPN Premier League Live Fixtures',
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    teams,
    fixtures: fixturesBundle.fixtures,
    fetchedAt: new Date().toISOString(),
    cached: false,
  };
}

async function fetchTeamRoster(
  espnId: string,
  footballDataTeamId: string | null,
  footballEnv: FootballApiEnvConfig
): Promise<StudioRosterPayload> {
  const [espnRoster, fdTeam] = await Promise.all([
    fetchJsonWithTimeout<Record<string, unknown>>(`${ESPN_BASE}/teams/${encodeURIComponent(espnId)}/roster`).catch(
      () => null
    ),
    footballDataTeamId && /^\d{1,7}$/.test(footballDataTeamId) && (footballEnv.FOOTBALL_DATA_API_KEY || '').trim()
      ? handleFootballStandingsRequest(
          new Request(`http://localhost/standings/teams/${footballDataTeamId}`, { method: 'GET' }),
          footballEnv
        )
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const players: StudioPlayer[] = [];
  let teamName = 'Premier League Club';
  let managerName: string | null = null;
  let source = 'ESPN Premier League Roster API';

  // Prefer football-data.org coach name when available (more up-to-date than ESPN's legacy coach array)
  if (fdTeam && typeof fdTeam === 'object' && 'team' in fdTeam) {
    const t = (fdTeam as { team?: { name?: string; coach?: { name?: string } | null } }).team;
    if (t?.name) teamName = t.name;
    if (t?.coach?.name) managerName = t.coach.name;
  }

  if (espnRoster && Array.isArray(espnRoster.athletes)) {
    const teamMeta = (espnRoster.team || {}) as Record<string, unknown>;
    if (typeof teamMeta.displayName === 'string' && teamMeta.displayName) {
      teamName = teamMeta.displayName;
    }

    const rawAthletes = espnRoster.athletes as Array<Record<string, unknown>>;
    for (const a of rawAthletes) {
      const id = String(a.id || '');
      const fullName = String(a.fullName || a.displayName || '').trim();
      if (!id || !fullName) continue;

      const posObj = (a.position || {}) as Record<string, unknown>;
      const posName = String(posObj.displayName || posObj.name || 'Midfielder');
      const posAbbr = String(posObj.abbreviation || 'M');
      const group = mapPositionGroup(posName, posAbbr);

      const statsObj = (a.statistics || {}) as Record<string, unknown>;
      const splits = (statsObj.splits || {}) as Record<string, unknown>;
      const categories = Array.isArray(splits.categories)
        ? (splits.categories as Array<{ name?: string; stats?: Array<{ name?: string; value?: number }> }>)
        : undefined;

      const headshotObj = (a.headshot || {}) as Record<string, unknown>;
      const photoUrl =
        typeof headshotObj.href === 'string' && headshotObj.href.startsWith('https://')
          ? headshotObj.href
          : null;

      players.push({
        id,
        fullName,
        shortName: String(a.shortName || fullName),
        jerseyNumber: typeof a.jersey === 'string' && a.jersey.trim() ? a.jersey.trim() : '—',
        position: posName,
        positionAbbr: posAbbr,
        positionGroup: group,
        nationality: typeof a.citizenship === 'string' && a.citizenship.trim() ? a.citizenship.trim() : null,
        age: typeof a.age === 'number' && Number.isFinite(a.age) ? a.age : null,
        height: typeof a.displayHeight === 'string' && a.displayHeight.trim() ? a.displayHeight.trim() : null,
        photoUrl,
        appearances: extractStatValue(categories, 'appearances'),
        goals: extractStatValue(categories, 'totalGoals'),
        assists: extractStatValue(categories, 'goalAssists'),
        yellowCards: extractStatValue(categories, 'yellowCards'),
        redCards: extractStatValue(categories, 'redCards'),
      });
    }
  } else if (fdTeam && typeof fdTeam === 'object' && 'team' in fdTeam) {
    source = 'football-data.org V4 Squad API';
    const squad = ((fdTeam as { team?: { squad?: Array<Record<string, unknown>> } }).team?.squad ||
      []) as Array<Record<string, unknown>>;
    for (const m of squad) {
      const pos = String(m.position || 'Midfielder');
      players.push({
        id: String(m.id || ''),
        fullName: String(m.name || ''),
        shortName: String(m.name || ''),
        jerseyNumber: '—',
        position: pos,
        positionAbbr: pos.slice(0, 2).toUpperCase(),
        positionGroup: mapPositionGroup(pos, ''),
        nationality: typeof m.nationality === 'string' ? m.nationality : null,
        age: null,
        height: null,
        photoUrl: null,
        appearances: null,
        goals: null,
        assists: null,
        yellowCards: null,
        redCards: null,
      });
    }
  }

  // Sort players by appearances descending (so active first-team starters surface first), then jersey number
  players.sort((a, b) => {
    const appDiff = (b.appearances ?? -1) - (a.appearances ?? -1);
    if (appDiff !== 0) return appDiff;
    const numA = Number.parseInt(a.jerseyNumber, 10);
    const numB = Number.parseInt(b.jerseyNumber, 10);
    if (Number.isFinite(numA) && Number.isFinite(numB)) return numA - numB;
    return a.fullName.localeCompare(b.fullName);
  });

  return {
    ok: true,
    teamId: espnId,
    teamName,
    managerName,
    players,
    source,
    fetchedAt: new Date().toISOString(),
    cached: false,
  };
}

// Helper: invoke Gemini Interactions API with 1 automatic retry on transient errors
async function runGeminiInteraction<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error('ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ (Settings > Secrets)');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: params.input,
        system_instruction: params.systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
        store: false,
      });

      const rawText = (interaction.output_text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini ไม่ได้ส่งข้อความวิเคราะห์กลับมา');
      }
      return JSON.parse(rawText) as T;
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      // Do not retry auth / invalid key / quota errors
      if (/API_KEY|PERMISSION_DENIED|RESOURCE_EXHAUSTED|400|401|403|429/i.test(msg)) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('ไม่สามารถติดต่อ Google Gemini API ได้ในขณะนี้');
}

function mapGeminiHttpError(error: unknown): { status: number; message: string } {
  const errObj = error as { statusCode?: number; status?: number; message?: string };
  const rawMsg = errObj?.message || 'ไม่สามารถประมวลผลการวิเคราะห์จาก Google Gemini ได้ในขณะนี้';
  if (errObj?.statusCode === 503 || /GEMINI_API_KEY/i.test(rawMsg)) {
    return { status: 503, message: rawMsg };
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(rawMsg)) {
    return {
      status: 502,
      message: 'API Key ของ Google Gemini ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง กรุณาตรวจสอบใน Settings > Secrets',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'โควตาการใช้งาน Google Gemini เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
    };
  }
  return { status: 502, message: rawMsg };
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function createFootballAiStudioRouter(footballEnv: FootballApiEnvConfig): express.Router {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  // 1. GET /api/football-studio/overview — 20 clubs + live standings + upcoming fixtures
  router.get('/overview', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const cacheKey = 'PL_OVERVIEW';
      const now = Date.now();
      const cached = overviewCache.get(cacheKey);

      if (cached && (!forceRefresh ? now - cached.savedAtMs < OVERVIEW_TTL_MS : now - cached.savedAtMs < 15_000)) {
        res.setHeader('Cache-Control', 'public, max-age=120');
        res.json({ ...cached.data, cached: true });
        return;
      }

      let pending = inflightOverview.get(cacheKey);
      if (!pending) {
        pending = buildOverviewPayload(footballEnv).finally(() => {
          inflightOverview.delete(cacheKey);
        });
        inflightOverview.set(cacheKey, pending);
      }

      const payload = await pending;
      overviewCache.set(cacheKey, { data: payload, savedAtMs: Date.now() });
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(payload);
    } catch (error) {
      console.error('[Football Studio Overview] Error:', error);
      res.status(502).json({
        ok: false,
        error: 'ไม่สามารถดึงข้อมูลสโมสรพรีเมียร์ลีกได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // 2. GET /api/football-studio/teams/:teamId/roster — Real club roster + stats
  router.get('/teams/:teamId/roster', async (req, res) => {
    const teamId = String(req.params.teamId || '').trim();
    if (!/^\d{1,6}$/.test(teamId)) {
      res.status(400).json({ ok: false, error: 'รหัสสโมสรไม่ถูกต้อง' });
      return;
    }

    const fdIdRaw = typeof req.query.fdId === 'string' ? req.query.fdId.trim() : '';
    const fdId = /^\d{1,7}$/.test(fdIdRaw) ? fdIdRaw : null;

    const cacheKey = `${teamId}:${fdId || ''}`;
    const now = Date.now();
    const cached = rosterCache.get(cacheKey);
    if (cached && now - cached.savedAtMs < ROSTER_TTL_MS) {
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.json({ ...cached.data, cached: true });
      return;
    }

    try {
      let pending = inflightRoster.get(cacheKey);
      if (!pending) {
        pending = fetchTeamRoster(teamId, fdId, footballEnv).finally(() => {
          inflightRoster.delete(cacheKey);
        });
        inflightRoster.set(cacheKey, pending);
      }

      const payload = await pending;
      rosterCache.set(cacheKey, { data: payload, savedAtMs: Date.now() });
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.json(payload);
    } catch (error) {
      console.error('[Football Studio Roster] Error:', error);
      res.status(502).json({
        ok: false,
        error: 'ไม่สามารถดึงรายชื่อนักเตะของสโมสรได้ในขณะนี้',
      });
    }
  });

  // 3. POST /api/football-studio/ai/analyze-team — Full 8-section Gemini Tactical Analysis
  router.post('/ai/analyze-team', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkAiRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `ส่งคำขอวิเคราะห์ AI ถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาทีแล้วลองใหม่`,
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const team = (body.team || {}) as Record<string, unknown>;
    const teamName = sanitizeText(team.name, 80);
    if (!teamName) {
      res.status(400).json({ ok: false, error: 'กรุณาระบุข้อมูลสโมสรที่ต้องการวิเคราะห์' });
      return;
    }

    const formation = sanitizeText(body.formation, 16) || '4-2-3-1';
    const rawPlayers = Array.isArray(body.players) ? (body.players as Array<Record<string, unknown>>).slice(0, 22) : [];
    const verifiedSquad = rawPlayers.map((p) => ({
      name: sanitizeText(p.fullName, 60),
      pos: sanitizeText(p.position, 30),
      jersey: sanitizeText(p.jerseyNumber, 8),
      apps: p.appearances !== null && p.appearances !== undefined ? sanitizeNumber(p.appearances) : null,
      goals: p.goals !== null && p.goals !== undefined ? sanitizeNumber(p.goals) : null,
      assists: p.assists !== null && p.assists !== undefined ? sanitizeNumber(p.assists) : null,
    }));

    const teamSnapshot = {
      name: teamName,
      nickname: sanitizeText(team.nicknameTh || team.nicknameEn, 60),
      position: sanitizeNumber(team.position),
      played: sanitizeNumber(team.played),
      won: sanitizeNumber(team.won),
      drawn: sanitizeNumber(team.drawn),
      lost: sanitizeNumber(team.lost),
      goalsFor: sanitizeNumber(team.goalsFor),
      goalsAgainst: sanitizeNumber(team.goalsAgainst),
      goalDifference: sanitizeNumber(team.goalDifference),
      points: sanitizeNumber(team.points),
      form: sanitizeText(team.form, 20) || 'ไม่มีข้อมูลฟอร์ม 5 นัดล่าสุด',
      stadium: sanitizeText(team.stadiumName, 80),
      playingStyle: sanitizeText(team.playingStyleTh, 180),
      selectedFormation: formation,
      nextFixture: sanitizeText(body.nextFixture, 140) || 'ยังไม่มีโปรแกรมยืนยันในหน้าต่างถัดไป',
      verifiedSquad,
    };

    const cacheKey = `TEAM:${teamName}:${teamSnapshot.points}:${teamSnapshot.played}:${formation}:${verifiedSquad.length}`;
    const cached = aiAnalysisCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAtMs < AI_CACHE_TTL_MS) {
      res.json({ ...cached.data, cached: true });
      return;
    }

    const systemInstruction = [
      'คุณคือนักวิเคราะห์แท็กติกฟุตบอลพรีเมียร์ลีกระดับมืออาชีพประจำ LOFT BAR RAMA 5 AI Football Tactical Studio',
      'กฎเหล็กความถูกต้องของข้อมูล:',
      '1. ตอบเป็นภาษาไทยที่กระชับ อ่านง่าย มืออาชีพ และแบ่งหัวข้อชัดเจนครบ 8 หมวด (A ถึง H)',
      '2. ห้ามสร้างสถิติปลอม ห้ามแต่งชื่อนักเตะ ห้ามเดาอายุหรือหมายเลขเสื้อที่ไม่ได้ระบุในข้อมูล JSON ที่ส่งไป',
      '3. ในหัวข้อ Key Players ให้เลือกเฉพาะชื่อนักเตะที่มีอยู่ใน verifiedSquad เท่านั้น หาก verifiedSquad ว่าง ให้ระบุอย่างตรงไปตรงมาว่าไม่มีข้อมูลรายชื่อนักเตะในขณะนี้',
      '4. แยกข้อเท็จจริงจากตัวเลขตารางคะแนนออกจากความคิดเห็น/การวิเคราะห์เชิงแท็กติกอย่างชัดเจน และห้ามรับประกันผลการแข่งขัน',
    ].join('\n');

    const schema = {
      type: 'object',
      properties: {
        teamOverview: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'bullets'],
        },
        attackAnalysis: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'bullets'],
        },
        defenseAnalysis: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'bullets'],
        },
        midfieldAnalysis: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'bullets'],
        },
        keyPlayers: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  impact: { type: 'string' },
                },
                required: ['name', 'role', 'impact'],
              },
            },
          },
          required: ['summary', 'players'],
        },
        tacticalAnalysis: {
          type: 'object',
          properties: {
            recommendedFormation: { type: 'string' },
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['recommendedFormation', 'summary', 'bullets'],
        },
        strengthAndWeakness: {
          type: 'object',
          properties: {
            strengths: { type: 'array', items: { type: 'string' } },
            weaknesses: { type: 'array', items: { type: 'string' } },
            opportunities: { type: 'array', items: { type: 'string' } },
            risks: { type: 'array', items: { type: 'string' } },
          },
          required: ['strengths', 'weaknesses', 'opportunities', 'risks'],
        },
        matchInsight: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'bullets'],
        },
      },
      required: [
        'teamOverview',
        'attackAnalysis',
        'defenseAnalysis',
        'midfieldAnalysis',
        'keyPlayers',
        'tacticalAnalysis',
        'strengthAndWeakness',
        'matchInsight',
      ],
    };

    try {
      let pending = inflightAiCalls.get(cacheKey) as Promise<AiTeamAnalysisResult> | undefined;
      if (!pending) {
        pending = (async (): Promise<AiTeamAnalysisResult> => {
          const parsed = await runGeminiInteraction<{
            teamOverview: { summary: string; bullets: string[] };
            attackAnalysis: { summary: string; bullets: string[] };
            defenseAnalysis: { summary: string; bullets: string[] };
            midfieldAnalysis: { summary: string; bullets: string[] };
            keyPlayers: { summary: string; players: Array<{ name: string; role: string; impact: string }> };
            tacticalAnalysis: { recommendedFormation: string; summary: string; bullets: string[] };
            strengthAndWeakness: { strengths: string[]; weaknesses: string[]; opportunities: string[]; risks: string[] };
            matchInsight: { summary: string; bullets: string[] };
          }>({
            systemInstruction,
            input: `วิเคราะห์ข้อมูลจริงของสโมสรพรีเมียร์ลีกต่อไปนี้เป็นภาษาไทยอย่างละเอียดครบ 8 หัวข้อ (A–H):\n${JSON.stringify(teamSnapshot, null, 2)}`,
            schema,
          });

          const result: AiTeamAnalysisResult = {
            ok: true,
            teamName,
            generatedAt: new Date().toISOString(),
            cached: false,
            model: GEMINI_MODEL,
            disclaimerTh:
              'บทวิเคราะห์นี้จัดทำโดย Google Gemini AI จากตัวเลขตารางคะแนนและรายชื่อนักเตะจริง ณ เวลาที่ดึงข้อมูล ส่วนที่เป็นแนวทางแท็กติกและการคาดการณ์ถือเป็นมุมมองวิเคราะห์ ไม่ใช่การรับประกันผลการแข่งขัน',
            sections: {
              teamOverview: { title: 'A. ภาพรวมสโมสร (Team Overview)', ...parsed.teamOverview },
              attackAnalysis: { title: 'B. วิเคราะห์เกมรุก (Attack Analysis)', ...parsed.attackAnalysis },
              defenseAnalysis: { title: 'C. วิเคราะห์เกมรับ (Defense Analysis)', ...parsed.defenseAnalysis },
              midfieldAnalysis: { title: 'D. วิเคราะห์แดนกลาง (Midfield Analysis)', ...parsed.midfieldAnalysis },
              keyPlayers: { title: 'E. นักเตะคนสำคัญ (Key Players)', ...parsed.keyPlayers },
              tacticalAnalysis: { title: 'F. วิเคราะห์แท็กติก & แผนการเล่น (Tactical Analysis)', ...parsed.tacticalAnalysis },
              strengthAndWeakness: { title: 'G. จุดแข็ง จุดอ่อน โอกาส และความเสี่ยง (SWOT)', ...parsed.strengthAndWeakness },
              matchInsight: { title: 'H. มุมมองก่อนเกมถัดไป (AI Match Insight)', ...parsed.matchInsight },
            },
          };

          aiAnalysisCache.set(cacheKey, { data: result, savedAtMs: Date.now() });
          return result;
        })().finally(() => {
          inflightAiCalls.delete(cacheKey);
        });
        inflightAiCalls.set(cacheKey, pending);
      }

      const result = await pending;
      res.json(result);
    } catch (error) {
      console.error('[Gemini Analyze Team] Error:', error);
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ ok: false, error: mapped.message });
    }
  });

  // 4. POST /api/football-studio/ai/ask — Follow-up Tactical Q&A
  router.post('/ai/ask', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkAiRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `ส่งคำถามถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที`,
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const question = sanitizeText(body.question, 300);
    const team = (body.team || {}) as Record<string, unknown>;
    const teamName = sanitizeText(team.name, 80);

    if (!teamName || !question) {
      res.status(400).json({ ok: false, error: 'กรุณาเลือกทีมและพิมพ์คำถามที่ต้องการถาม AI' });
      return;
    }

    const rawPlayers = Array.isArray(body.players) ? (body.players as Array<Record<string, unknown>>).slice(0, 18) : [];
    const contextPayload = {
      team: {
        name: teamName,
        position: sanitizeNumber(team.position),
        played: sanitizeNumber(team.played),
        won: sanitizeNumber(team.won),
        drawn: sanitizeNumber(team.drawn),
        lost: sanitizeNumber(team.lost),
        goalsFor: sanitizeNumber(team.goalsFor),
        goalsAgainst: sanitizeNumber(team.goalsAgainst),
        goalDifference: sanitizeNumber(team.goalDifference),
        points: sanitizeNumber(team.points),
        form: sanitizeText(team.form, 20) || 'ไม่มีข้อมูล',
        playingStyle: sanitizeText(team.playingStyleTh, 160),
      },
      selectedFormation: sanitizeText(body.formation, 16) || '4-2-3-1',
      verifiedSquad: rawPlayers.map((p) => ({
        name: sanitizeText(p.fullName, 50),
        pos: sanitizeText(p.position, 24),
        apps: p.appearances ?? null,
        goals: p.goals ?? null,
        assists: p.assists ?? null,
      })),
      question,
    };

    try {
      const parsed = await runGeminiInteraction<{ answer: string; verifiedFactsUsed: string[] }>({
        systemInstruction:
          'คุณคือนักวิเคราะห์แท็กติกฟุตบอลพรีเมียร์ลีก ตอบคำถามเป็นภาษาไทยอย่างชัดเจน กระชับ อ้างอิงเฉพาะข้อเท็จจริงจากข้อมูลที่ให้มา ห้ามแต่งชื่อนักเตะหรือสถิติปลอม หากไม่มีข้อมูลเพียงพอให้บอกตรงๆ แยกข้อเท็จจริงออกจากความเห็นเสมอ',
        input: `ตอบคำถามแฟนฟุตบอลโดยอิงจากข้อมูลจริงนี้:\n${JSON.stringify(contextPayload, null, 2)}`,
        schema: {
          type: 'object',
          properties: {
            answer: { type: 'string' },
            verifiedFactsUsed: { type: 'array', items: { type: 'string' } },
          },
          required: ['answer', 'verifiedFactsUsed'],
        },
      });

      const result: AiAskResult = {
        ok: true,
        teamName,
        question,
        answer: parsed.answer,
        verifiedFactsUsed: parsed.verifiedFactsUsed,
        disclaimerTh: 'คำตอบจาก Google Gemini AI แยกข้อมูลสถิติจริงออกจากมุมมองเชิงแท็กติก',
        generatedAt: new Date().toISOString(),
        model: GEMINI_MODEL,
      };
      res.json(result);
    } catch (error) {
      console.error('[Gemini Ask] Error:', error);
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ ok: false, error: mapped.message });
    }
  });

  // 5. POST /api/football-studio/ai/compare — Gemini AI Team Comparison (Team A vs Team B)
  router.post('/ai/compare', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkAiRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `ส่งคำขอเปรียบเทียบถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที`,
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const teamA = (body.teamA || {}) as Record<string, unknown>;
    const teamB = (body.teamB || {}) as Record<string, unknown>;
    const nameA = sanitizeText(teamA.name, 80);
    const nameB = sanitizeText(teamB.name, 80);

    if (!nameA || !nameB || nameA === nameB) {
      res.status(400).json({ ok: false, error: 'กรุณาเลือก 2 สโมสรที่แตกต่างกันเพื่อเปรียบเทียบ' });
      return;
    }

    const snapA = {
      name: nameA,
      position: sanitizeNumber(teamA.position),
      played: sanitizeNumber(teamA.played),
      won: sanitizeNumber(teamA.won),
      drawn: sanitizeNumber(teamA.drawn),
      lost: sanitizeNumber(teamA.lost),
      goalsFor: sanitizeNumber(teamA.goalsFor),
      goalsAgainst: sanitizeNumber(teamA.goalsAgainst),
      goalDifference: sanitizeNumber(teamA.goalDifference),
      points: sanitizeNumber(teamA.points),
      form: sanitizeText(teamA.form, 20) || 'ไม่มีข้อมูล',
      style: sanitizeText(teamA.playingStyleTh, 140),
    };
    const snapB = {
      name: nameB,
      position: sanitizeNumber(teamB.position),
      played: sanitizeNumber(teamB.played),
      won: sanitizeNumber(teamB.won),
      drawn: sanitizeNumber(teamB.drawn),
      lost: sanitizeNumber(teamB.lost),
      goalsFor: sanitizeNumber(teamB.goalsFor),
      goalsAgainst: sanitizeNumber(teamB.goalsAgainst),
      goalDifference: sanitizeNumber(teamB.goalDifference),
      points: sanitizeNumber(teamB.points),
      form: sanitizeText(teamB.form, 20) || 'ไม่มีข้อมูล',
      style: sanitizeText(teamB.playingStyleTh, 140),
    };

    const cacheKey = `CMP:${nameA}:${snapA.points}:${nameB}:${snapB.points}`;
    const cached = aiCompareCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAtMs < AI_CACHE_TTL_MS) {
      res.json({ ...cached.data, cached: true });
      return;
    }

    try {
      const parsed = await runGeminiInteraction<{
        headline: string;
        executiveSummary: string;
        tacticalBattle: string[];
        teamAEdge: string[];
        teamBEdge: string[];
        keyDecidingFactors: string[];
      }>({
        systemInstruction:
          'คุณคือนักวิเคราะห์ฟุตบอลพรีเมียร์ลีก เปรียบเทียบสองสโมสรเป็นภาษาไทยโดยอ้างอิงเฉพาะตัวเลขตารางคะแนนและสไตล์การเล่นที่ให้มา ห้ามแต่งสถิติหรือชื่อนักเตะที่ไม่ได้ให้มา และห้ามรับประกันผลแพ้ชนะ',
        input: `เปรียบเทียบสองทีมพรีเมียร์ลีกต่อไปนี้:\nTeam A: ${JSON.stringify(snapA)}\nTeam B: ${JSON.stringify(snapB)}`,
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            executiveSummary: { type: 'string' },
            tacticalBattle: { type: 'array', items: { type: 'string' } },
            teamAEdge: { type: 'array', items: { type: 'string' } },
            teamBEdge: { type: 'array', items: { type: 'string' } },
            keyDecidingFactors: { type: 'array', items: { type: 'string' } },
          },
          required: ['headline', 'executiveSummary', 'tacticalBattle', 'teamAEdge', 'teamBEdge', 'keyDecidingFactors'],
        },
      });

      const result: AiCompareResult = {
        ok: true,
        teamAName: nameA,
        teamBName: nameB,
        ...parsed,
        disclaimerTh: 'การเปรียบเทียบนี้อ้างอิงจากสถิติตารางคะแนนจริง ณ ปัจจุบัน และเป็นการวิเคราะห์เชิงแท็กติกเท่านั้น',
        generatedAt: new Date().toISOString(),
        cached: false,
        model: GEMINI_MODEL,
      };
      aiCompareCache.set(cacheKey, { data: result, savedAtMs: Date.now() });
      res.json(result);
    } catch (error) {
      console.error('[Gemini Compare] Error:', error);
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ ok: false, error: mapped.message });
    }
  });

  // 6. POST /api/football-studio/ai/match-preview — Gemini AI Match Preview
  router.post('/ai/match-preview', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkAiRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `ส่งคำขอวิเคราะห์ก่อนเกมถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที`,
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const fixture = (body.fixture || {}) as Record<string, unknown>;
    const fixtureName = sanitizeText(fixture.name, 120);
    if (!fixtureName) {
      res.status(400).json({ ok: false, error: 'กรุณาเลือกคู่แข่งขันจากตารางโปรแกรม' });
      return;
    }

    const cacheKey = `PREV:${sanitizeText(fixture.id, 40) || fixtureName}`;
    const cached = aiPreviewCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAtMs < AI_CACHE_TTL_MS) {
      res.json({ ...cached.data, cached: true });
      return;
    }

    const matchContext = {
      fixtureName,
      dateIso: sanitizeText(fixture.dateIso, 40),
      stadium: sanitizeText(fixture.stadium, 80),
      homeTeam: body.homeContext || fixture.homeTeam || {},
      awayTeam: body.awayContext || fixture.awayTeam || {},
    };

    try {
      const parsed = await runGeminiInteraction<{
        headline: string;
        expectedTactics: string;
        homeStrengthsWeaknesses: string[];
        awayStrengthsWeaknesses: string[];
        playersToWatch: string[];
        keyMatchFactors: string[];
      }>({
        systemInstruction:
          'คุณคือนักวิเคราะห์ก่อนการแข่งขันพรีเมียร์ลีก ตอบเป็นภาษาไทยอย่างมืออาชีพ วิเคราะห์รูปแบบการเล่นที่คาดว่าจะใช้ จุดแข็ง-จุดอ่อนทั้งสองฝั่ง และปัจจัยสำคัญของเกม ห้ามแต่งชื่อนักเตะหรือสถิติที่ไม่ได้ส่งมา (หากไม่มีรายชื่อนักเตะในข้อมูล ให้ระบุบทบาทตำแหน่งที่น่าจับตามองแทน) และห้ามรับประกันผลการแข่งขัน',
        input: `วิเคราะห์ก่อนเกมพรีเมียร์ลีกคู่นี้:\n${JSON.stringify(matchContext, null, 2)}`,
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            expectedTactics: { type: 'string' },
            homeStrengthsWeaknesses: { type: 'array', items: { type: 'string' } },
            awayStrengthsWeaknesses: { type: 'array', items: { type: 'string' } },
            playersToWatch: { type: 'array', items: { type: 'string' } },
            keyMatchFactors: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'headline',
            'expectedTactics',
            'homeStrengthsWeaknesses',
            'awayStrengthsWeaknesses',
            'playersToWatch',
            'keyMatchFactors',
          ],
        },
      });

      const result: AiMatchPreviewResult = {
        ok: true,
        fixtureName,
        ...parsed,
        disclaimerTh:
          'บทวิเคราะห์ก่อนเกมนี้เป็นการคาดการณ์เชิงแท็กติกจาก Google Gemini AI เท่านั้น ไม่ใช่ข้อเท็จจริงหรือการรับประกันผลการแข่งขัน',
        generatedAt: new Date().toISOString(),
        cached: false,
        model: GEMINI_MODEL,
      };
      aiPreviewCache.set(cacheKey, { data: result, savedAtMs: Date.now() });
      res.json(result);
    } catch (error) {
      console.error('[Gemini Match Preview] Error:', error);
      const mapped = mapGeminiHttpError(error);
      res.status(mapped.status).json({ ok: false, error: mapped.message });
    }
  });

  return router;
}
