// LOFT BAR RAMA 5 — Full-Stack Server (Express + Vite SPA + D1-Compatible Auth & RBAC API)
// Port 3000 (AI Studio Preview & Node.js Production Deployment)

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { handleAuthApiRequest } from './shared/auth-core/router';
import type { AuthEnvConfig } from './shared/auth-core/types';
import {
  handleFootballStandingsRequest,
  isFootballStandingsPath,
} from './shared/football-core/standingsHandler';
import type { FootballApiEnvConfig } from './shared/football-core/types';
import {
  type FootballStudioEnvConfig,
  handleFootballStudioRequest,
  isFootballStudioPath,
} from './shared/football-studio/studioHandler';
import { LocalSqliteD1Adapter } from './server/localD1Adapter';
import { createMenuImageStudioRouter } from './server/menuImageStudioRouter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const dbPath = path.resolve(__dirname, 'data', 'loftbar_d1_local.sqlite');
  const migrationPath = path.resolve(__dirname, 'migrations', '0001_auth_rbac_schema.sql');
  const db = new LocalSqliteD1Adapter(dbPath, migrationPath);

  const authEnv: AuthEnvConfig = {
    SUPER_ADMIN_SETUP_SECRET: process.env.SUPER_ADMIN_SETUP_SECRET || '',
    ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN || '',
    ENVIRONMENT: IS_PROD ? 'production' : 'development',
  };

  const footballEnv: FootballApiEnvConfig = {
    FOOTBALL_DATA_API_KEY: process.env.FOOTBALL_DATA_API_KEY || '',
    ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN || '',
    ENVIRONMENT: IS_PROD ? 'production' : 'development',
  };

  const studioEnv: FootballStudioEnvConfig = {
    ...footballEnv,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  };

  const toWebRequest = (req: express.Request): Request => {
    const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'http';
    const host =
      req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
    const fullUrl = `${proto}://${host}${req.originalUrl}`;

    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val === undefined) continue;
      if (Array.isArray(val)) {
        for (const item of val) headers.append(key, item);
      } else {
        headers.set(key, val);
      }
    }

    const method = req.method.toUpperCase();
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const rawBody =
      hasBody && Buffer.isBuffer(req.body) && req.body.length > 0
        ? new Uint8Array(req.body)
        : undefined;

    return new Request(fullUrl, {
      method,
      headers,
      body: rawBody,
    });
  };

  const sendWebResponse = async (webResponse: Response, res: express.Response): Promise<void> => {
    res.status(webResponse.status);

    const setCookies =
      typeof (webResponse.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie ===
      'function'
        ? (webResponse.headers as Headers & { getSetCookie: () => string[] }).getSetCookie()
        : [];

    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') return;
      res.setHeader(key, value);
    });

    if (setCookies.length > 0) {
      res.setHeader('Set-Cookie', setCookies);
    }

    const buf = Buffer.from(await webResponse.arrayBuffer());
    res.send(buf);
  };

  // Dedicated Premier League Standings endpoint (/standings and /standings/teams/:id)
  app.use('/standings', async (req, res) => {
    try {
      const webRequest = toWebRequest(req);
      const webResponse = await handleFootballStandingsRequest(webRequest, footballEnv);
      await sendWebResponse(webResponse, res);
    } catch (error) {
      console.error('[Express Standings API] Unhandled error:', error);
      res.status(500).json({ ok: false, code: 'UPSTREAM_ERROR', error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' });
    }
  });

  // Serve category-organized menu product photos (/menu/<category-slug>/<productId>.<ext>)
  // index:false + fallthrough:true ensures GET /menu still loads the React Menu SPA cleanly!
  app.use(
    '/menu',
    express.static(path.resolve(__dirname, 'public', 'menu'), {
      index: false,
      redirect: false,
      fallthrough: true,
      maxAge: '1h',
      etag: true,
    })
  );

  // Menu Image Design & Upload Studio API (mounted before the 256kb raw /api handler)
  app.use(
    '/api/menu-images',
    createMenuImageStudioRouter({
      rootDir: __dirname,
      db,
      authEnv,
      toWebRequest,
    })
  );

  // Capture raw JSON body for Web Fetch Request bridge on /api/*
  app.use('/api', express.raw({ type: '*/*', limit: '256kb' }), async (req, res) => {
    try {
      const webRequest = toWebRequest(req);
      const reqPath = new URL(webRequest.url).pathname.replace(/\/+$/, '') || '/';

      if (reqPath === '/api/health' && req.method.toUpperCase() === 'GET') {
        res
          .status(200)
          .setHeader('Cache-Control', 'no-store')
          .setHeader('X-Content-Type-Options', 'nosniff')
          .json({
            ok: true,
            service: 'loftbar-rama5-express-api',
            runtime: 'node-express',
            dbBound: true,
            footballApiConfigured: Boolean((footballEnv.FOOTBALL_DATA_API_KEY || '').trim()),
            geminiConfigured: Boolean((studioEnv.GEMINI_API_KEY || '').trim()),
          });
        return;
      }

      if (isFootballStandingsPath(reqPath)) {
        const footballRes = await handleFootballStandingsRequest(webRequest, footballEnv);
        await sendWebResponse(footballRes, res);
        return;
      }

      // Modular AI Football Tactical Studio API (/api/football-studio/*) — same handler as Cloudflare Workers/Pages
      if (isFootballStudioPath(reqPath)) {
        const studioRes = await handleFootballStudioRequest(webRequest, studioEnv);
        await sendWebResponse(studioRes, res);
        return;
      }

      const webResponse = await handleAuthApiRequest(webRequest, db, authEnv);
      await sendWebResponse(webResponse, res);
    } catch (error) {
      console.error('[Express Auth API] Unhandled error:', error);
      res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ (Internal Server Error)' });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndexHtml = path.join(distDir, 'index.html');

  const getLatestMtimeMs = (targetPath: string): number => {
    if (!fs.existsSync(targetPath)) return 0;
    const stat = fs.statSync(targetPath);
    if (!stat.isDirectory()) return stat.mtimeMs;
    let latest = stat.mtimeMs;
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
      const childPath = path.join(targetPath, entry.name);
      const childMtime = getLatestMtimeMs(childPath);
      if (childMtime > latest) latest = childMtime;
    }
    return latest;
  };

  const isDistFresh = (): boolean => {
    if (!fs.existsSync(distIndexHtml)) return false;
    const distMtime = fs.statSync(distIndexHtml).mtimeMs;
    const newestSourceMtime = Math.max(
      getLatestMtimeMs(path.resolve(__dirname, 'src')),
      getLatestMtimeMs(path.resolve(__dirname, 'shared')),
      getLatestMtimeMs(path.resolve(__dirname, 'index.html'))
    );
    return distMtime + 1500 >= newestSourceMtime;
  };

  // Serve pre-built dist bundle whenever in production OR when dist/ is already freshly built
  // (reduces initial browser load from 60+ unbundled Vite ESM requests down to ~6 cached requests,
  // completely preventing proxy "Rate exceeded." 429 bursts).
  const servePrebuiltDist = IS_PROD || isDistFresh();

  if (!servePrebuiltDist) {
    // Serve static images/audio with browser caching before Vite middleware so reloads don't burst asset requests
    app.use(
      '/assets',
      express.static(path.resolve(__dirname, 'public', 'assets'), {
        maxAge: '1d',
        etag: true,
        fallthrough: true,
      })
    );
    app.use(
      '/src/assets',
      express.static(path.resolve(__dirname, 'src', 'assets'), {
        maxAge: '1d',
        etag: true,
        fallthrough: true,
      })
    );

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('[LOFT BAR RAMA 5] Serving compiled dist/ bundle for low-request fast loads.');
    app.use(
      '/assets/aistudio',
      express.static(path.join(distDir, 'assets', 'aistudio'), {
        maxAge: '1d',
        etag: true,
      })
    );
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
        etag: true,
      })
    );
    // Never fall through to index.html for missing JS/CSS/media assets; return 404 so stale tabs reload cleanly.
    app.use('/assets', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.use(
      '/src/assets',
      express.static(path.join(distDir, 'src', 'assets'), {
        maxAge: '1d',
        etag: true,
      })
    );
    app.use(express.static(distDir, { index: false, redirect: false, maxAge: '1h', etag: true }));
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndexHtml)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(distIndexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[LOFT BAR RAMA 5] Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
