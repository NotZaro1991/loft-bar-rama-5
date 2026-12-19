// HTTP Cookie, CSRF Protection, Origin Validation, Security Headers & RBAC Guards

import { constantTimeEqual, parseCookies, randomHex } from './crypto';
import { AuthenticatedContext, writeAuditLog } from './dbHelpers';
import {
  ADMIN_PANEL_ROLES,
  AuthEnvConfig,
  D1LikeDatabase,
  PermissionCode,
  RbacRoleCode,
} from './types';

export const SESSION_COOKIE_NAME = 'loftbar_session';
export const CSRF_COOKIE_NAME = 'loftbar_csrf';

export function isHttpsRequest(request: Request): boolean {
  const xfProto = request.headers.get('x-forwarded-proto');
  if (xfProto) {
    return xfProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim().slice(0, 64);
  return '127.0.0.1';
}

export function getUserAgent(request: Request): string {
  return (request.headers.get('user-agent') || '').slice(0, 240);
}

export function buildSessionCookieHeader(
  request: Request,
  rawToken: string,
  maxAgeSeconds: number
): string {
  const secure = isHttpsRequest(request);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (secure) {
    // AI Studio iframe preview & cross-site HTTPS require Secure + SameSite=None + Partitioned
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

export function buildClearSessionCookieHeader(request: Request): string {
  const secure = isHttpsRequest(request);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (secure) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

export function buildCsrfCookieHeader(request: Request, csrfToken: string): string {
  const secure = isHttpsRequest(request);
  const attrs = [
    `${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`,
    'Path=/',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  if (secure) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

export function parseAllowedOrigins(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter((entry) => entry.length > 0 && entry !== '*');
}

export function buildSecurityHeaders(
  request: Request,
  env: AuthEnvConfig,
  extraHeaders?: Record<string, string>
): Headers {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    ...extraHeaders,
  });

  const origin = request.headers.get('origin')?.replace(/\/+$/, '');
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGIN);
  if (origin && allowedOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Vary', 'Origin');
  }

  return headers;
}

export function jsonResponse(
  request: Request,
  env: AuthEnvConfig,
  body: unknown,
  status = 200,
  setCookies: string[] = []
): Response {
  const headers = buildSecurityHeaders(request, env);
  for (const cookie of setCookies) {
    headers.append('Set-Cookie', cookie);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function getOrCreateCsrfToken(request: Request): { token: string; isNew: boolean } {
  const cookies = parseCookies(request.headers.get('cookie'));
  const existing = cookies[CSRF_COOKIE_NAME];
  if (existing && existing.length >= 24) {
    return { token: existing, isNew: false };
  }
  return { token: randomHex(24), isNew: true };
}

export function verifyCsrfAndOrigin(
  request: Request,
  env: AuthEnvConfig,
  sessionCsrfToken?: string
): { ok: boolean; error?: string } {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }

  // 1. Validate Origin against Host / X-Forwarded-Host / Request URL Host / ALLOWED_ORIGIN list
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const requestUrlHost = new URL(request.url).host.toLowerCase();
      const xfHost = (request.headers.get('x-forwarded-host') || '').split(',')[0].trim().toLowerCase();
      const host = (request.headers.get('host') || '').trim().toLowerCase();
      const allowedHosts = parseAllowedOrigins(env.ALLOWED_ORIGIN)
        .map((allowed) => {
          try {
            return new URL(allowed).host.toLowerCase();
          } catch {
            return '';
          }
        })
        .filter(Boolean);
      const hostMatches =
        (xfHost && originHost === xfHost) ||
        (host && originHost === host) ||
        (requestUrlHost && originHost === requestUrlHost) ||
        allowedHosts.includes(originHost);
      if (!hostMatches) {
        return { ok: false, error: 'Origin verification failed (CSRF protection)' };
      }
    } catch {
      return { ok: false, error: 'Malformed Origin header' };
    }
  }

  // 2. Validate CSRF Token (Header must match CSRF Cookie OR Session CSRF Token)
  const headerToken = (request.headers.get('x-csrf-token') || '').trim();
  const cookies = parseCookies(request.headers.get('cookie'));
  const cookieToken = (cookies[CSRF_COOKIE_NAME] || '').trim();

  if (!headerToken) {
    return { ok: false, error: 'Missing X-CSRF-Token header' };
  }

  const matchesCookie = Boolean(cookieToken && constantTimeEqual(headerToken, cookieToken));
  const matchesSession = Boolean(sessionCsrfToken && constantTimeEqual(headerToken, sessionCsrfToken));

  if (!matchesCookie && !matchesSession) {
    return { ok: false, error: 'Invalid CSRF token. Please refresh and try again.' };
  }

  return { ok: true };
}

export function isAdminPanelRole(role: RbacRoleCode): boolean {
  return (ADMIN_PANEL_ROLES as readonly string[]).includes(role);
}

export async function requireAdminPermission(
  db: D1LikeDatabase,
  request: Request,
  env: AuthEnvConfig,
  authCtx: AuthenticatedContext | null,
  requiredPermission: PermissionCode,
  resourceName: string
): Promise<Response | null> {
  if (!authCtx) {
    return jsonResponse(
      request,
      env,
      { error: 'กรุณาเข้าสู่ระบบผู้ดูแลก่อนใช้งาน (Authentication required)', code: 'UNAUTHENTICATED' },
      401
    );
  }

  if (!isAdminPanelRole(authCtx.user.role)) {
    await writeAuditLog(db, {
      actorUserId: authCtx.user.id,
      actorUsername: authCtx.user.username,
      actorRole: authCtx.user.role,
      action: 'UNAUTHORIZED_ADMIN_ACCESS',
      resourceType: resourceName,
      severity: 'warning',
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
      details: { requiredPermission, path: new URL(request.url).pathname },
    });
    return jsonResponse(
      request,
      env,
      { error: 'บัญชีของคุณไม่มีสิทธิ์เข้าถึงส่วนผู้ดูแลระบบ', code: 'FORBIDDEN_ROLE' },
      403
    );
  }

  const hasPerm =
    authCtx.user.role === 'SUPER_ADMIN' ||
    authCtx.user.permissions.includes(requiredPermission);

  if (!hasPerm) {
    await writeAuditLog(db, {
      actorUserId: authCtx.user.id,
      actorUsername: authCtx.user.username,
      actorRole: authCtx.user.role,
      action: 'PERMISSION_DENIED',
      resourceType: resourceName,
      severity: 'warning',
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
      details: { requiredPermission, path: new URL(request.url).pathname },
    });
    return jsonResponse(
      request,
      env,
      {
        error: `คุณไม่มีสิทธิ์ "${requiredPermission}" สำหรับการดำเนินการนี้`,
        code: 'FORBIDDEN_PERMISSION',
        requiredPermission,
      },
      403
    );
  }

  return null;
}

export async function readJsonBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return null;
    }
    const text = await request.text();
    if (!text || text.length > 100_000) return null;
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}
