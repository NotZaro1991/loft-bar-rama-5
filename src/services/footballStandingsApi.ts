// Client Service for Premier League Standings (talks strictly to Backend Proxy /standings)
// Zero API keys on the client, zero mock data, with in-flight deduplication and short TTL memory cache.

import type {
  FootballApiErrorPayload,
  PremierLeagueStandingsPayload,
  PremierLeagueTeamDetailPayload,
} from '../../shared/football-core/types';

export type {
  FootballApiErrorPayload,
  PremierLeagueSeasonWinner,
  PremierLeagueStandingRow,
  PremierLeagueStandingsPayload,
  PremierLeagueTeamDetailPayload,
} from '../../shared/football-core/types';

export class FootballStandingsApiError extends Error {
  readonly code: FootballApiErrorPayload['code'] | 'NETWORK_ERROR';
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    code: FootballApiErrorPayload['code'] | 'NETWORK_ERROR',
    status: number,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'FootballStandingsApiError';
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function resolveStandingsEndpoint(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const customFootballBase = (
    (import.meta.env.VITE_FOOTBALL_API_BASE_URL as string | undefined) || ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (customFootballBase) {
    return `${customFootballBase}${cleanPath}`;
  }

  const configuredApiBase = (
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
  )
    .trim()
    .replace(/\/+$/, '');

  // If a separate Cloudflare Worker URL is set via VITE_API_BASE_URL, route through it
  if (configuredApiBase && /^https?:\/\//i.test(configuredApiBase)) {
    return `${configuredApiBase}${cleanPath}`;
  }

  // Same-origin /standings endpoint (served by Cloudflare Workers, Pages Functions, and Express)
  return cleanPath;
}

interface ClientCacheEntry<T> {
  data: T;
  savedAtMs: number;
}

const CLIENT_STANDINGS_CACHE_MS = 60_000; // 1 minute client dedup cache (manual refresh bypasses)
const CLIENT_TEAM_CACHE_MS = 10 * 60_000; // 10 minutes client cache for team profile details

const standingsClientCache = new Map<string, ClientCacheEntry<PremierLeagueStandingsPayload>>();
const teamClientCache = new Map<number, ClientCacheEntry<PremierLeagueTeamDetailPayload>>();
const inflightStandingsMap = new Map<string, Promise<PremierLeagueStandingsPayload>>();
const inflightTeamMap = new Map<number, Promise<PremierLeagueTeamDetailPayload>>();

function isStandingsPayload(value: unknown): value is PremierLeagueStandingsPayload {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.ok === true &&
    typeof candidate.competition === 'object' &&
    candidate.competition !== null &&
    typeof candidate.season === 'object' &&
    candidate.season !== null &&
    Array.isArray(candidate.table)
  );
}

function isTeamDetailPayload(value: unknown): value is PremierLeagueTeamDetailPayload {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.ok === true && typeof candidate.team === 'object' && candidate.team !== null;
}

function parseErrorPayload(raw: unknown): FootballApiErrorPayload | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Record<string, unknown>;
  if (candidate.ok === false && typeof candidate.error === 'string' && typeof candidate.code === 'string') {
    return candidate as unknown as FootballApiErrorPayload;
  }
  return null;
}

export async function fetchPremierLeagueStandings(options?: {
  season?: string;
  forceRefresh?: boolean;
}): Promise<PremierLeagueStandingsPayload> {
  const season = options?.season?.trim() || 'current';
  const forceRefresh = Boolean(options?.forceRefresh);
  const cacheKey = season;

  if (!forceRefresh) {
    const cached = standingsClientCache.get(cacheKey);
    if (cached && Date.now() - cached.savedAtMs < CLIENT_STANDINGS_CACHE_MS) {
      return cached.data;
    }
  }

  // Prevent duplicate simultaneous network requests for the same season
  const inflightKey = `${cacheKey}:${forceRefresh ? 'refresh' : 'std'}`;
  const existingPromise = inflightStandingsMap.get(inflightKey);
  if (existingPromise) {
    return existingPromise;
  }

  const params = new URLSearchParams();
  if (season !== 'current') {
    params.set('season', season);
  }
  if (forceRefresh) {
    params.set('refresh', '1');
  }
  const query = params.toString();
  const endpoint = resolveStandingsEndpoint(query ? `/standings?${query}` : '/standings');

  const requestPromise = (async (): Promise<PremierLeagueStandingsPayload> => {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new FootballStandingsApiError(
        'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ตารางคะแนนได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต',
        'NETWORK_ERROR',
        0
      );
    }

    let rawJson: unknown = null;
    try {
      rawJson = await response.json();
    } catch {
      throw new FootballStandingsApiError(
        `เซิร์ฟเวอร์ตอบกลับข้อมูลที่ไม่ใช่ JSON (HTTP ${response.status})`,
        'INVALID_UPSTREAM_RESPONSE',
        response.status
      );
    }

    if (!response.ok) {
      const apiErr = parseErrorPayload(rawJson);
      throw new FootballStandingsApiError(
        apiErr?.error || `ไม่สามารถดึงข้อมูลตารางคะแนนได้ (HTTP ${response.status})`,
        apiErr?.code || 'UPSTREAM_ERROR',
        response.status,
        apiErr?.retryAfterSeconds
      );
    }

    if (!isStandingsPayload(rawJson)) {
      throw new FootballStandingsApiError(
        'โครงสร้างข้อมูลตารางคะแนนจากเซิร์ฟเวอร์ไม่ถูกต้อง',
        'INVALID_UPSTREAM_RESPONSE',
        response.status
      );
    }

    standingsClientCache.set(cacheKey, {
      data: rawJson,
      savedAtMs: Date.now(),
    });

    return rawJson;
  })().finally(() => {
    inflightStandingsMap.delete(inflightKey);
  });

  inflightStandingsMap.set(inflightKey, requestPromise);
  return requestPromise;
}

export async function fetchPremierLeagueTeamDetail(
  teamId: number
): Promise<PremierLeagueTeamDetailPayload> {
  const cached = teamClientCache.get(teamId);
  if (cached && Date.now() - cached.savedAtMs < CLIENT_TEAM_CACHE_MS) {
    return cached.data;
  }

  const inflight = inflightTeamMap.get(teamId);
  if (inflight) {
    return inflight;
  }

  const endpoint = resolveStandingsEndpoint(`/standings/teams/${encodeURIComponent(String(teamId))}`);

  const requestPromise = (async (): Promise<PremierLeagueTeamDetailPayload> => {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new FootballStandingsApiError(
        'ไม่สามารถเชื่อมต่อเพื่อโหลดข้อมูลสโมสรได้',
        'NETWORK_ERROR',
        0
      );
    }

    let rawJson: unknown = null;
    try {
      rawJson = await response.json();
    } catch {
      throw new FootballStandingsApiError(
        'ข้อมูลรายละเอียดสโมสรไม่ถูกต้อง',
        'INVALID_UPSTREAM_RESPONSE',
        response.status
      );
    }

    if (!response.ok) {
      const apiErr = parseErrorPayload(rawJson);
      throw new FootballStandingsApiError(
        apiErr?.error || `ไม่สามารถโหลดข้อมูลสโมสรได้ (HTTP ${response.status})`,
        apiErr?.code || 'UPSTREAM_ERROR',
        response.status,
        apiErr?.retryAfterSeconds
      );
    }

    if (!isTeamDetailPayload(rawJson)) {
      throw new FootballStandingsApiError(
        'รูปแบบข้อมูลสโมสรไม่ถูกต้อง',
        'INVALID_UPSTREAM_RESPONSE',
        response.status
      );
    }

    teamClientCache.set(teamId, {
      data: rawJson,
      savedAtMs: Date.now(),
    });

    return rawJson;
  })().finally(() => {
    inflightTeamMap.delete(teamId);
  });

  inflightTeamMap.set(teamId, requestPromise);
  return requestPromise;
}
