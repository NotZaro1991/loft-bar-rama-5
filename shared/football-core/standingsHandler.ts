// Shared Runtime-Agnostic Proxy for football-data.org API V4 (Competition: PL)
// Runs on Cloudflare Workers, Cloudflare Pages Functions, and Express Node.js Server
// Security: API Key is strictly read from server/Worker environment secrets (never exposed to client).

import { getClientIp, parseAllowedOrigins } from '../auth-core/httpUtils';
import {
  type FootballApiEnvConfig,
  type FootballApiErrorPayload,
  type PremierLeagueStandingsPayload,
  type PremierLeagueTeamDetailPayload,
  validateAndNormalizeStandingsResponse,
  validateAndNormalizeTeamDetailResponse,
} from './types';

const FOOTBALL_DATA_BASE_URL = 'https://api.football-data.org/v4';
const UPSTREAM_TIMEOUT_MS = 12_000;

// In-memory TTL cache & in-flight deduplication to respect upstream rate limits
const STANDINGS_FRESH_TTL_MS = 180_000; // 3 minutes fresh
const STANDINGS_STALE_TTL_MS = 900_000; // 15 minutes stale fallback on transient upstream outage
const TEAM_CACHE_TTL_MS = 1_800_000; // 30 minutes fresh for static club profile data

// Sliding-window per-IP rate limiting (120 requests/minute)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 120;

interface CacheEntry<T> {
  data: T;
  fetchedAtMs: number;
  fetchedAtIso: string;
}

const standingsCache = new Map<string, CacheEntry<PremierLeagueStandingsPayload>>();
const teamCache = new Map<string, CacheEntry<PremierLeagueTeamDetailPayload>>();
const inflightStandings = new Map<string, Promise<Response>>();
const inflightTeams = new Map<string, Promise<Response>>();
const ipRateBuckets = new Map<string, number[]>();

function buildCorsAndSecurityHeaders(
  request: Request,
  env: FootballApiEnvConfig,
  cacheControl: string
): Headers {
  const headers = new Headers();
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', cacheControl);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  const requestOrigin = request.headers.get('origin');
  const url = new URL(request.url);
  if (requestOrigin) {
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGIN);
    if (requestOrigin === url.origin || allowedOrigins.includes(requestOrigin)) {
      headers.set('Access-Control-Allow-Origin', requestOrigin);
      headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept');
      headers.set('Vary', 'Origin');
    }
  }

  return headers;
}

function jsonResponse(
  request: Request,
  env: FootballApiEnvConfig,
  status: number,
  body: PremierLeagueStandingsPayload | PremierLeagueTeamDetailPayload | FootballApiErrorPayload,
  cacheControl = 'no-store'
): Response {
  const headers = buildCorsAndSecurityHeaders(request, env, cacheControl);
  return new Response(JSON.stringify(body), { status, headers });
}

function checkRateLimit(clientIp: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipRateBuckets.get(clientIp) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    ipRateBuckets.set(clientIp, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  ipRateBuckets.set(clientIp, timestamps);

  // Prevent unbounded growth of rate-limit map
  if (ipRateBuckets.size > 2000) {
    for (const [key, list] of ipRateBuckets.entries()) {
      if (list.every((ts) => ts <= windowStart)) {
        ipRateBuckets.delete(key);
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

function parseSeasonParam(rawSeason: string | null): { valid: boolean; value: string | null } {
  if (!rawSeason || rawSeason.trim() === '' || rawSeason === 'current') {
    return { valid: true, value: null };
  }
  const trimmed = rawSeason.trim();
  if (!/^20\d{2}$/.test(trimmed)) {
    return { valid: false, value: null };
  }
  const year = Number.parseInt(trimmed, 10);
  if (year < 2020 || year > 2030) {
    return { valid: false, value: null };
  }
  return { valid: true, value: String(year) };
}

async function fetchWithTimeout(url: string, apiKey: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: 'GET',
      headers: {
        'X-Auth-Token': apiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function handleGetStandings(
  request: Request,
  env: FootballApiEnvConfig
): Promise<Response> {
  const url = new URL(request.url);
  const seasonCheck = parseSeasonParam(url.searchParams.get('season'));
  if (!seasonCheck.valid) {
    return jsonResponse(request, env, 400, {
      ok: false,
      code: 'INVALID_PARAMETER',
      error: 'พารามิเตอร์ฤดูกาลไม่ถูกต้อง กรุณาระบุปี ค.ศ. 4 หลัก (เช่น 2024 หรือ 2025)',
    });
  }

  const forceRefresh = url.searchParams.get('refresh') === '1';
  const cacheKey = seasonCheck.value ? `PL:${seasonCheck.value}` : 'PL:current';
  const now = Date.now();
  const existing = standingsCache.get(cacheKey);

  // Serve fresh cached response unless client explicitly requests a forced refresh (>15s cooldown)
  if (
    existing &&
    (!forceRefresh
      ? now - existing.fetchedAtMs < STANDINGS_FRESH_TTL_MS
      : now - existing.fetchedAtMs < 15_000)
  ) {
    return jsonResponse(
      request,
      env,
      200,
      { ...existing.data, cached: true, stale: false },
      'public, max-age=120, stale-while-revalidate=120'
    );
  }

  const apiKey = (env.FOOTBALL_DATA_API_KEY || '').trim();
  if (!apiKey) {
    return jsonResponse(request, env, 503, {
      ok: false,
      code: 'API_KEY_NOT_CONFIGURED',
      error:
        'ยังไม่ได้ตั้งค่า FOOTBALL_DATA_API_KEY ในระบบหลังบ้าน (Environment Secret) กรุณาเพิ่ม API Key จาก football-data.org ก่อนดึงข้อมูลตารางคะแนนจริง',
    });
  }

  // Deduplicate simultaneous upstream requests for the same season
  const inflight = inflightStandings.get(cacheKey);
  if (inflight) {
    const sharedResponse = await inflight;
    return sharedResponse.clone();
  }

  const upstreamUrl = seasonCheck.value
    ? `${FOOTBALL_DATA_BASE_URL}/competitions/PL/standings?season=${encodeURIComponent(seasonCheck.value)}`
    : `${FOOTBALL_DATA_BASE_URL}/competitions/PL/standings`;

  const fetchPromise = (async (): Promise<Response> => {
    try {
      const upstreamRes = await fetchWithTimeout(upstreamUrl, apiKey);

      if (!upstreamRes.ok) {
        // If we have a recent real cached response and upstream has a transient error, serve stale real data
        if (
          existing &&
          now - existing.fetchedAtMs < STANDINGS_STALE_TTL_MS &&
          (upstreamRes.status === 429 || upstreamRes.status >= 500)
        ) {
          return jsonResponse(
            request,
            env,
            200,
            { ...existing.data, cached: true, stale: true },
            'no-store'
          );
        }

        if (upstreamRes.status === 401 || upstreamRes.status === 403) {
          return jsonResponse(request, env, 502, {
            ok: false,
            code: 'INVALID_API_KEY',
            error:
              'API Key ของ football-data.org ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึงฤดูกาลนี้ กรุณาตรวจสอบ FOOTBALL_DATA_API_KEY',
          });
        }
        if (upstreamRes.status === 404) {
          return jsonResponse(request, env, 404, {
            ok: false,
            code: 'SEASON_NOT_AVAILABLE',
            error: 'ไม่พบข้อมูลตารางคะแนนพรีเมียร์ลีกสำหรับฤดูกาลที่เลือก',
          });
        }
        if (upstreamRes.status === 429) {
          const retryAfter = Number.parseInt(upstreamRes.headers.get('retry-after') || '60', 10);
          return jsonResponse(request, env, 429, {
            ok: false,
            code: 'UPSTREAM_RATE_LIMITED',
            error: 'คำขอดึงข้อมูลจาก football-data.org เกินโควตาชั่วคราว กรุณารอสักครู่แล้วลองใหม่',
            retryAfterSeconds: Number.isFinite(retryAfter) ? retryAfter : 60,
          });
        }

        return jsonResponse(request, env, 502, {
          ok: false,
          code: 'UPSTREAM_ERROR',
          error: `ไม่สามารถดึงข้อมูลจาก football-data.org ได้ (HTTP ${upstreamRes.status})`,
        });
      }

      const rawJson: unknown = await upstreamRes.json();
      const fetchedAtIso = new Date().toISOString();
      const normalized = validateAndNormalizeStandingsResponse(rawJson, {
        fetchedAt: fetchedAtIso,
        cached: false,
        stale: false,
      });

      if (!normalized) {
        return jsonResponse(request, env, 502, {
          ok: false,
          code: 'INVALID_UPSTREAM_RESPONSE',
          error: 'โครงสร้างข้อมูล JSON ที่ได้รับจาก football-data.org ไม่ถูกต้อง',
        });
      }

      standingsCache.set(cacheKey, {
        data: normalized,
        fetchedAtMs: Date.now(),
        fetchedAtIso,
      });

      return jsonResponse(
        request,
        env,
        200,
        normalized,
        'public, max-age=180, stale-while-revalidate=120'
      );
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';

      if (existing && now - existing.fetchedAtMs < STANDINGS_STALE_TTL_MS) {
        return jsonResponse(
          request,
          env,
          200,
          { ...existing.data, cached: true, stale: true },
          'no-store'
        );
      }

      return jsonResponse(request, env, isTimeout ? 504 : 502, {
        ok: false,
        code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR',
        error: isTimeout
          ? 'การเชื่อมต่อ football-data.org ใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง'
          : 'ไม่สามารถเชื่อมต่อบริการข้อมูลฟุตบอลได้ในขณะนี้',
      });
    } finally {
      inflightStandings.delete(cacheKey);
    }
  })();

  inflightStandings.set(cacheKey, fetchPromise);
  const response = await fetchPromise;
  return response.clone();
}

async function handleGetTeamDetail(
  request: Request,
  env: FootballApiEnvConfig,
  teamIdRaw: string
): Promise<Response> {
  if (!/^\d{1,7}$/.test(teamIdRaw)) {
    return jsonResponse(request, env, 400, {
      ok: false,
      code: 'INVALID_PARAMETER',
      error: 'รหัสสโมสรไม่ถูกต้อง',
    });
  }

  const cacheKey = `TEAM:${teamIdRaw}`;
  const now = Date.now();
  const existing = teamCache.get(cacheKey);
  if (existing && now - existing.fetchedAtMs < TEAM_CACHE_TTL_MS) {
    return jsonResponse(
      request,
      env,
      200,
      { ...existing.data, cached: true },
      'public, max-age=600, stale-while-revalidate=300'
    );
  }

  const apiKey = (env.FOOTBALL_DATA_API_KEY || '').trim();
  if (!apiKey) {
    return jsonResponse(request, env, 503, {
      ok: false,
      code: 'API_KEY_NOT_CONFIGURED',
      error: 'ยังไม่ได้ตั้งค่า FOOTBALL_DATA_API_KEY ในระบบหลังบ้าน',
    });
  }

  const inflight = inflightTeams.get(cacheKey);
  if (inflight) {
    const shared = await inflight;
    return shared.clone();
  }

  const upstreamUrl = `${FOOTBALL_DATA_BASE_URL}/teams/${encodeURIComponent(teamIdRaw)}`;

  const fetchPromise = (async (): Promise<Response> => {
    try {
      const upstreamRes = await fetchWithTimeout(upstreamUrl, apiKey);
      if (!upstreamRes.ok) {
        if (upstreamRes.status === 429) {
          return jsonResponse(request, env, 429, {
            ok: false,
            code: 'UPSTREAM_RATE_LIMITED',
            error: 'คำขอดึงข้อมูลสโมสรเกินโควตาชั่วคราว กรุณารอสักครู่แล้วลองใหม่',
            retryAfterSeconds: 60,
          });
        }
        return jsonResponse(request, env, upstreamRes.status === 404 ? 404 : 502, {
          ok: false,
          code: 'UPSTREAM_ERROR',
          error: `ไม่สามารถโหลดข้อมูลสโมสรได้ (HTTP ${upstreamRes.status})`,
        });
      }

      const rawJson: unknown = await upstreamRes.json();
      const fetchedAtIso = new Date().toISOString();
      const normalized = validateAndNormalizeTeamDetailResponse(rawJson, {
        fetchedAt: fetchedAtIso,
        cached: false,
      });

      if (!normalized) {
        return jsonResponse(request, env, 502, {
          ok: false,
          code: 'INVALID_UPSTREAM_RESPONSE',
          error: 'ข้อมูลรายละเอียดสโมสรจาก API ไม่ถูกต้อง',
        });
      }

      teamCache.set(cacheKey, {
        data: normalized,
        fetchedAtMs: Date.now(),
        fetchedAtIso,
      });

      return jsonResponse(
        request,
        env,
        200,
        normalized,
        'public, max-age=900, stale-while-revalidate=300'
      );
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      return jsonResponse(request, env, isTimeout ? 504 : 502, {
        ok: false,
        code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR',
        error: isTimeout
          ? 'หมดเวลาการเชื่อมต่อขณะดึงข้อมูลสโมสร'
          : 'ไม่สามารถดึงข้อมูลรายละเอียดสโมสรได้ในขณะนี้',
      });
    } finally {
      inflightTeams.delete(cacheKey);
    }
  })();

  inflightTeams.set(cacheKey, fetchPromise);
  const response = await fetchPromise;
  return response.clone();
}

export function isFootballStandingsPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return (
    normalized === '/standings' ||
    normalized === '/api/standings' ||
    /^\/(api\/)?standings\/teams\/\d+$/.test(normalized)
  );
}

export async function handleFootballStandingsRequest(
  request: Request,
  env: FootballApiEnvConfig
): Promise<Response> {
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    const headers = buildCorsAndSecurityHeaders(request, env, 'no-store');
    return new Response(null, { status: 204, headers });
  }

  if (method !== 'GET') {
    return jsonResponse(request, env, 405, {
      ok: false,
      code: 'METHOD_NOT_ALLOWED',
      error: 'อนุญาตเฉพาะเมธอด GET เท่านั้น',
    });
  }

  const clientIp = getClientIp(request);
  const rateCheck = checkRateLimit(clientIp);
  if (!rateCheck.allowed) {
    const res = jsonResponse(request, env, 429, {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      retryAfterSeconds: rateCheck.retryAfterSeconds,
    });
    res.headers.set('Retry-After', String(rateCheck.retryAfterSeconds));
    return res;
  }

  const url = new URL(request.url);
  const normalized = url.pathname.replace(/\/+$/, '') || '/';

  if (normalized === '/standings' || normalized === '/api/standings') {
    return handleGetStandings(request, env);
  }

  const teamMatch = normalized.match(/^\/(?:api\/)?standings\/teams\/(\d+)$/);
  if (teamMatch) {
    return handleGetTeamDetail(request, env, teamMatch[1]);
  }

  return jsonResponse(request, env, 404, {
    ok: false,
    code: 'INVALID_PARAMETER',
    error: 'ไม่พบเส้นทาง API ที่ร้องขอ',
  });
}
