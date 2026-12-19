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

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface CloudflareWorkerEnv extends AuthEnvConfig, FootballApiEnvConfig {
  DB?: D1LikeDatabase;
  ASSETS?: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: CloudflareWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // 1. Lightweight Cloudflare edge health check
    if (path === '/api/health' && request.method.toUpperCase() === 'GET') {
      return new Response(
        JSON.stringify({
          ok: true,
          service: 'loftbar-rama5-worker',
          runtime: 'cloudflare-worker',
          dbBound: Boolean(env.DB),
          assetsBound: Boolean(env.ASSETS),
          footballApiConfigured: Boolean((env.FOOTBALL_DATA_API_KEY || '').trim()),
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        }
      );
    }

    // 2. Premier League Standings API Proxy (/standings, /api/standings, /standings/teams/:id)
    if (isFootballStandingsPath(path)) {
      return handleFootballStandingsRequest(request, env);
    }

    // 3. API Routes (/api/*) handled by D1-backed Auth & RBAC Router
    if (path.startsWith('/api')) {
      if (!env.DB) {
        return new Response(
          JSON.stringify({
            error: 'ยังไม่ได้เชื่อมต่อฐานข้อมูล Cloudflare D1 (binding: DB) ใน wrangler.toml',
            code: 'D1_NOT_BOUND',
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
            },
          }
        );
      }

      try {
        return await handleAuthApiRequest(request, env.DB, env);
      } catch (error) {
        console.error('[Cloudflare Auth Worker] Unhandled error:', error);
        return new Response(
          JSON.stringify({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ (Internal Server Error)' }),
          {
            status: 500,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
            },
          }
        );
      }
    }

    // 3. Static SPA Assets (Cloudflare Workers Static Assets binding)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        service: 'LOFT BAR RAMA 5 API Worker',
        hint: 'Use /api/health or /api/* endpoints.',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  },
};
