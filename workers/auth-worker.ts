// LOFT BAR RAMA 5 — Cloudflare Workers Entry Point
// Supports BOTH:
//   1. All-in-one Cloudflare Workers + Static Assets (`./dist` + `/api/*` + D1)
//   2. Standalone Auth/RBAC API Worker (`npx wrangler deploy`)

import { handleAuthApiRequest } from '../shared/auth-core/router';
import type { AuthEnvConfig, D1LikeDatabase } from '../shared/auth-core/types';
import {
  handleFootballStandingsRequest,
  isFootballStandingsPath,
} from '../shared/football-core/standingsHandler';
import type { FootballApiEnvConfig } from '../shared/football-core/types';
import {
  type FootballStudioEnvConfig,
  handleFootballStudioRequest,
  isFootballStudioPath,
} from '../shared/football-studio/studioHandler';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface CloudflareWorkerEnv extends AuthEnvConfig, FootballApiEnvConfig, FootballStudioEnvConfig {
  DB?: D1LikeDatabase;
  ASSETS?: AssetsFetcher;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
} as const;

export default {
  async fetch(request: Request, env: CloudflareWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // 1. Lightweight Cloudflare edge health check
    if (path === '/api/health' && request.method.toUpperCase() === 'GET') {
      return new Response(
        JSON.stringify({
          ok: true,
          service: 'loft-bar-rama-5',
          runtime: 'cloudflare-worker',
          dbBound: Boolean(env.DB),
          assetsBound: Boolean(env.ASSETS),
          footballApiConfigured: Boolean((env.FOOTBALL_DATA_API_KEY || '').trim()),
          geminiConfigured: Boolean((env.GEMINI_API_KEY || '').trim()),
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    // 2. Premier League Standings API Proxy (/standings, /api/standings, /standings/teams/:id)
    if (isFootballStandingsPath(path)) {
      return handleFootballStandingsRequest(request, env);
    }

    // 3. AI Football Tactical Studio API (/api/football-studio/*) — works independently on Cloudflare Edge
    if (isFootballStudioPath(path)) {
      return handleFootballStudioRequest(request, env);
    }

    // 4. API Routes (/api/*) handled by D1-backed Auth & RBAC Router
    if (path === '/api' || path.startsWith('/api/')) {
      if (!env.DB) {
        return new Response(
          JSON.stringify({
            error: 'ยังไม่ได้เชื่อมต่อฐานข้อมูล Cloudflare D1 (binding: DB) ใน wrangler.toml',
            code: 'D1_NOT_BOUND',
          }),
          { status: 503, headers: JSON_HEADERS }
        );
      }

      try {
        return await handleAuthApiRequest(request, env.DB, env);
      } catch (error) {
        console.error('[Cloudflare Auth Worker] Unhandled error:', error);
        return new Response(
          JSON.stringify({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ (Internal Server Error)' }),
          { status: 500, headers: JSON_HEADERS }
        );
      }
    }

    // 4. Static SPA Assets (Cloudflare Workers Static Assets binding)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        service: 'LOFT BAR RAMA 5 API Worker',
        hint: 'Use /api/health or /api/* endpoints.',
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  },
};
