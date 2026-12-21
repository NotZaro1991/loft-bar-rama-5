// LOFT BAR RAMA 5 — Cloudflare Pages Functions API Catch-All (/api/*)
// Runs directly on Cloudflare Pages with the bound Cloudflare D1 database (`DB`).

import { handleAuthApiRequest } from '../../shared/auth-core/router';
import type { AuthEnvConfig, D1LikeDatabase } from '../../shared/auth-core/types';
import {
  handleFootballStandingsRequest,
  isFootballStandingsPath,
} from '../../shared/football-core/standingsHandler';
import type { FootballApiEnvConfig } from '../../shared/football-core/types';
import {
  type FootballStudioEnvConfig,
  handleFootballStudioRequest,
  isFootballStudioPath,
} from '../../shared/football-studio/studioHandler';

export interface PagesFunctionEnv extends AuthEnvConfig, FootballApiEnvConfig, FootballStudioEnvConfig {
  DB?: D1LikeDatabase;
}

interface PagesRequestContext {
  request: Request;
  env: PagesFunctionEnv;
}

export async function onRequest(context: PagesRequestContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/api/health' && request.method.toUpperCase() === 'GET') {
    return new Response(
      JSON.stringify({
        ok: true,
        service: 'loftbar-rama5-pages-api',
        runtime: 'cloudflare-pages-functions',
        dbBound: Boolean(env.DB),
        footballApiConfigured: Boolean((env.FOOTBALL_DATA_API_KEY || '').trim()),
        geminiConfigured: Boolean((env.GEMINI_API_KEY || '').trim()),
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

  if (isFootballStandingsPath(path)) {
    return handleFootballStandingsRequest(request, env);
  }

  if (isFootballStudioPath(path)) {
    return handleFootballStudioRequest(request, env);
  }

  if (!env.DB) {
    return new Response(
      JSON.stringify({
        error: 'ยังไม่ได้เชื่อมต่อฐานข้อมูล Cloudflare D1 (binding: DB) ในการตั้งค่า Cloudflare Pages',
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
    console.error('[Cloudflare Pages Function] Unhandled error:', error);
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
