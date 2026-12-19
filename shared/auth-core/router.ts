// Complete Runtime-Agnostic Auth & RBAC API Router
// Runs identically inside Cloudflare Workers (with Cloudflare D1) and Node.js Express (with node:sqlite).

import {
  buildOtpAuthUri,
  constantTimeEqual,
  generateBase32Secret,
  generateId,
  hashPassword,
  isSafeMediaUrl,
  isValidEmail,
  isValidUsername,
  parseCookies,
  randomHex,
  sanitizeText,
  sha256Hex,
  validatePasswordStrength,
  verifyPassword,
  verifyTotpCode,
} from './crypto';
import {
  buildAuthUserDTO,
  computeTierFromPoints,
  countSuperAdmins,
  createNotification,
  createSessionRecord,
  getCustomerProfile,
  getSecuritySettings,
  mapAuditLogRow,
  resolveSessionFromToken,
  writeAuditLog,
} from './dbHelpers';
import type { AuthenticatedContext, RawUserRow } from './dbHelpers';
import {
  buildClearSessionCookieHeader,
  buildCsrfCookieHeader,
  buildSecurityHeaders,
  buildSessionCookieHeader,
  getClientIp,
  getOrCreateCsrfToken,
  getUserAgent,
  isAdminPanelRole,
  jsonResponse,
  readJsonBody,
  requireAdminPermission,
  SESSION_COOKIE_NAME,
  verifyCsrfAndOrigin,
} from './httpUtils';
import type {
  AccountStatus,
  AdminDashboardStatsDTO,
  AdminUserListItemDTO,
  AuthEnvConfig,
  BookingDTO,
  BookingStatus,
  D1LikeDatabase,
  PermissionCode,
  RbacRoleCode,
  RoleDTO,
  UserNotificationDTO,
} from './types';


function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function handleAuthApiRequest(
  request: Request,
  db: D1LikeDatabase,
  env: AuthEnvConfig
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    const headers = buildSecurityHeaders(request, env, {
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
    });
    return new Response(null, { status: 204, headers });
  }

  const cookies = parseCookies(request.headers.get('cookie'));
  const sessionToken = cookies[SESSION_COOKIE_NAME];
  const authCtx = await resolveSessionFromToken(db, sessionToken);
  const csrfState = getOrCreateCsrfToken(request);
  const ip = getClientIp(request);
  const userAgent = getUserAgent(request);

 // Public endpoints that must work before a CSRF cookie exists
  const CSRF_EXEMPT_PATHS = new Set([
    '/api/auth/login',
    '/api/auth/admin/login',
    '/api/auth/register',
    '/api/auth/bootstrap/super-admin',
    '/api/auth/forgot-password',
    '/api/auth/reset-password',
    '/api/auth/verify-email',
  ]);

  // Enforce CSRF + Origin check on all other state-changing routes
  if (method !== 'GET' && method !== 'HEAD' && !CSRF_EXEMPT_PATHS.has(path)) {

    const csrfCheck = verifyCsrfAndOrigin(request, env, authCtx?.csrfToken);
    if (!csrfCheck.ok) {
      await writeAuditLog(db, {
        actorUserId: authCtx?.user.id ?? null,
        actorUsername: authCtx?.user.username ?? 'anonymous',
        actorRole: authCtx?.user.role ?? 'GUEST',
        action: 'CSRF_BLOCKED',
        resourceType: 'security',
        severity: 'critical',
        ipAddress: ip,
        userAgent,
        details: { path, method, reason: csrfCheck.error },
      });
      return jsonResponse(request, env, { error: csrfCheck.error, code: 'CSRF_INVALID' }, 403);
    }
  }

  // ==========================================================================
  // 1. CSRF TOKEN & CURRENT SESSION
  // ==========================================================================

  if (path === '/api/auth/csrf' && method === 'GET') {
    const token = authCtx?.csrfToken || csrfState.token;
    return jsonResponse(
      request,
      env,
      { csrfToken: token },
      200,
      [buildCsrfCookieHeader(request, token)]
    );
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const token = authCtx?.csrfToken || csrfState.token;
    const setCookies = csrfState.isNew || authCtx ? [buildCsrfCookieHeader(request, token)] : [];
    return jsonResponse(
      request,
      env,
      {
        authenticated: Boolean(authCtx),
        sessionScope: authCtx?.sessionScope ?? null,
        user: authCtx?.user ?? null,
        csrfToken: token,
      },
      200,
      setCookies
    );
  }

  // ==========================================================================
  // 2. INITIAL SUPER ADMIN BOOTSTRAP (One-Time Atomic Setup)
  // ==========================================================================

  if (path === '/api/auth/bootstrap/status' && method === 'GET') {
    const superAdminCount = await countSuperAdmins(db);
    const hasConfiguredSecret = Boolean(env.SUPER_ADMIN_SETUP_SECRET?.trim());
    return jsonResponse(request, env, {
      needsSetup: superAdminCount === 0,
      requiresSecret: hasConfiguredSecret,
      superAdminCount,
    });
  }

  if (path === '/api/auth/bootstrap/super-admin' && method === 'POST') {
    const existingSuperAdmins = await countSuperAdmins(db);
    if (existingSuperAdmins > 0) {
      return jsonResponse(
        request,
        env,
        { error: 'ระบบปิดขั้นตอนการตั้งค่า Super Admin อัตโนมัติแล้ว เนื่องจากมีบัญชี Super Admin อยู่แล้ว', code: 'BOOTSTRAP_LOCKED' },
        403
      );
    }

    const body = await readJsonBody<{
      setupSecret?: string;
      username?: string;
      email?: string;
      fullName?: string;
      password?: string;
    }>(request);

    if (!body) {
      return jsonResponse(request, env, { error: 'ข้อมูลไม่ถูกต้อง' }, 400);
    }

    const configuredSecret = env.SUPER_ADMIN_SETUP_SECRET?.trim() || '';
    if (configuredSecret) {
      const provided = String(body.setupSecret || '').trim();
      if (!provided || !constantTimeEqual(provided, configuredSecret)) {
        await writeAuditLog(db, {
          action: 'BOOTSTRAP_INVALID_SECRET',
          resourceType: 'security',
          severity: 'critical',
          ipAddress: ip,
          userAgent,
          details: { attemptedUsername: sanitizeText(body.username, 32) },
        });
        return jsonResponse(
          request,
          env,
          { error: 'Setup Secret ไม่ถูกต้อง กรุณาตรวจสอบค่า SUPER_ADMIN_SETUP_SECRET', code: 'INVALID_SETUP_SECRET' },
          403
        );
      }
    }

    const username = sanitizeText(body.username, 32).toLowerCase();
    const email = sanitizeText(body.email, 160).toLowerCase();
    const fullName = sanitizeText(body.fullName, 100);
    const password = String(body.password || '');

    if (!isValidUsername(username)) {
      return jsonResponse(request, env, { error: 'Username ต้องยาว 3–32 ตัวอักษร (a-z, 0-9, ., _, -)' }, 400);
    }
    if (!isValidEmail(email)) {
      return jsonResponse(request, env, { error: 'รูปแบบอีเมลไม่ถูกต้อง' }, 400);
    }
    if (fullName.length < 2) {
      return jsonResponse(request, env, { error: 'กรุณากรอกชื่อ-นามสกุลผู้ดูแลระบบ' }, 400);
    }
    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      return jsonResponse(request, env, { error: pwdError }, 400);
    }

    const duplicate = await db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1')
      .bind(username, email)
      .first();
    if (duplicate) {
      return jsonResponse(request, env, { error: 'Username หรือ Email นี้ถูกใช้งานแล้ว' }, 409);
    }

    // Re-check atomic count right before insert
    if ((await countSuperAdmins(db)) > 0) {
      return jsonResponse(request, env, { error: 'Bootstrap ปิดใช้งานแล้ว' }, 403);
    }

    const userId = generateId('usr');
    const passwordHash = await hashPassword(password);
    const nowIso = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO users (
           id, username, email, full_name, password_hash, status,
           email_verified, must_change_password, last_login_at, last_login_ip, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, 'active', 1, 1, ?, ?, ?, ?)`
      )
      .bind(userId, username, email, fullName, passwordHash, nowIso, ip, nowIso, nowIso)
      .run();

    await db
      .prepare('INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)')
      .bind(userId, 'role_super_admin', userId)
      .run();

    await db
      .prepare(
        `INSERT INTO customer_profiles (user_id, membership_tier, membership_points)
         VALUES (?, 'VIP_PLATINUM', 0)`
      )
      .bind(userId)
      .run();

    const settings = await getSecuritySettings(db);
    const session = await createSessionRecord(db, {
      userId,
      scope: 'admin',
      ipAddress: ip,
      userAgent,
      ttlHours: settings.admin_session_hours,
      revokeExistingForScope: true,
    });

    await writeAuditLog(db, {
      actorUserId: userId,
      actorUsername: username,
      actorRole: 'SUPER_ADMIN',
      action: 'SUPER_ADMIN_BOOTSTRAPPED',
      resourceType: 'user',
      resourceId: userId,
      severity: 'warning',
      ipAddress: ip,
      userAgent,
      details: { mustChangePassword: true, setupClosed: true },
    });

    const user = await buildAuthUserDTO(db, userId, true);
    return jsonResponse(
      request,
      env,
      {
        message: 'สร้างบัญชี Super Admin สำเร็จและปิดหน้าต่าง Setup อัตโนมัติแล้ว กรุณาเปลี่ยนรหัสผ่านในขั้นตอนถัดไป',
        user,
        csrfToken: session.csrfToken,
      },
      201,
      [
        buildSessionCookieHeader(request, session.rawToken, settings.admin_session_hours * 3600),
        buildCsrfCookieHeader(request, session.csrfToken),
      ]
    );
  }

  // ==========================================================================
  // 3. CUSTOMER REGISTRATION
  // ==========================================================================

  if (path === '/api/auth/register' && method === 'POST') {
    const body = await readJsonBody<{
      username?: string;
      email?: string;
      fullName?: string;
      password?: string;
      phone?: string;
    }>(request);

    if (!body) {
      return jsonResponse(request, env, { error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
    }

    const username = sanitizeText(body.username, 32).toLowerCase();
    const email = sanitizeText(body.email, 160).toLowerCase();
    const fullName = sanitizeText(body.fullName, 100) || username;
    const phone = sanitizeText(body.phone, 24);
    const password = String(body.password || '');

    if (!isValidUsername(username)) {
      return jsonResponse(
        request,
        env,
        { error: 'Username ต้องยาว 3–32 ตัวอักษร ใช้ได้เฉพาะ a-z, 0-9, จุด (.), ขีดล่าง (_) และขีดกลาง (-)' },
        400
      );
    }
    if (!isValidEmail(email)) {
      return jsonResponse(request, env, { error: 'กรุณากรอกอีเมลให้ถูกต้อง' }, 400);
    }
    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      return jsonResponse(request, env, { error: pwdError }, 400);
    }

    // Registration rate limit per IP (max 12 registrations per hour)
    const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const ipRegCount = await db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM audit_logs
         WHERE action = 'CUSTOMER_REGISTERED' AND ip_address = ? AND created_at > ?`
      )
      .bind(ip, oneHourAgo)
      .first<{ cnt: number }>();

    if (Number(ipRegCount?.cnt ?? 0) >= 12) {
      return jsonResponse(
        request,
        env,
        { error: 'มีการสมัครสมาชิกจากเครือข่ายนี้ถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' },
        429
      );
    }

    const existing = await db
      .prepare('SELECT id, username, email FROM users WHERE username = ? OR email = ? LIMIT 1')
      .bind(username, email)
      .first<{ id: string; username: string; email: string }>();

    if (existing) {
      const msg =
        existing.username.toLowerCase() === username
          ? 'Username นี้ถูกใช้งานแล้ว กรุณาเลือกชื่อผู้ใช้อื่น'
          : 'อีเมลนี้ถูกลงทะเบียนแล้ว กรุณาเข้าสู่ระบบหรือรีเซ็ตรหัสผ่าน';
      return jsonResponse(request, env, { error: msg, code: 'DUPLICATE_ACCOUNT' }, 409);
    }

    const settings = await getSecuritySettings(db);
    const userId = generateId('usr');
    const passwordHash = await hashPassword(password);
    const nowIso = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO users (
           id, username, email, full_name, password_hash, status,
           email_verified, must_change_password, last_login_at, last_login_ip, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, 'active', 0, 0, ?, ?, ?, ?)`
      )
      .bind(userId, username, email, fullName, passwordHash, nowIso, ip, nowIso, nowIso)
      .run();

    // ALWAYS assign CUSTOMER role — ignore any caller-supplied role (anti-privilege-escalation)
    await db
      .prepare('INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)')
      .bind(userId, 'role_customer', userId)
      .run();

    const welcomePoints = settings.welcome_points;
    await db
      .prepare(
        `INSERT INTO customer_profiles (user_id, phone, membership_tier, membership_points, promo_opt_in)
         VALUES (?, ?, ?, ?, 1)`
      )
      .bind(userId, phone, computeTierFromPoints(welcomePoints), welcomePoints)
      .run();

    // Create email verification token
    const rawVerifyToken = randomHex(24);
    const verifyTokenHash = await sha256Hex(rawVerifyToken);
    const verifyExpires = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    await db
      .prepare(
        `INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(generateId('ev'), userId, verifyTokenHash, verifyExpires)
      .run();

    // Welcome & Promotion notifications
    await createNotification(db, {
      userId,
      title: 'ยินดีต้อนรับสู่ LOFT BAR RAMA 5 Member Club',
      message: `คุณได้รับแต้มต้อนรับ ${welcomePoints} คะแนนทันที พร้อมสิทธิ์จองโต๊ะและรับข่าวสารโปรโมชั่นพิเศษก่อนใคร`,
      category: 'points',
      actionUrl: '/customer/dashboard',
    });
    await createNotification(db, {
      userId,
      title: 'โปรโมชั่นวันเกิดสำหรับสมาชิก ลดค่าอาหาร 10%',
      message: 'ยืนยันอีเมลและระบุวันเกิดในโปรไฟล์ เพื่อรับสิทธิ์โปรวันเกิดและเปิดขวดรับมิกเซอร์สุดคุ้ม',
      category: 'promotion',
      actionUrl: '/customer/profile',
    });

    const session = await createSessionRecord(db, {
      userId,
      scope: 'customer',
      ipAddress: ip,
      userAgent,
      ttlHours: settings.customer_session_hours,
    });

    await writeAuditLog(db, {
      actorUserId: userId,
      actorUsername: username,
      actorRole: 'CUSTOMER',
      action: 'CUSTOMER_REGISTERED',
      resourceType: 'user',
      resourceId: userId,
      severity: 'info',
      ipAddress: ip,
      userAgent,
      details: { email, welcomePoints },
    });

    const user = await buildAuthUserDTO(db, userId, true);
    const isProd = env.ENVIRONMENT === 'production';

    return jsonResponse(
      request,
      env,
      {
        message: 'สมัครสมาชิกสำเร็จ! กรุณายืนยันอีเมลเพื่อรับสิทธิ์สมาชิกครบทุกฟีเจอร์',
        user,
        csrfToken: session.csrfToken,
        // Returned only in non-production preview so verification flow is testable without SMTP
        verificationTokenPreview: isProd ? undefined : rawVerifyToken,
      },
      201,
      [
        buildSessionCookieHeader(request, session.rawToken, settings.customer_session_hours * 3600),
        buildCsrfCookieHeader(request, session.csrfToken),
      ]
    );
  }

  // ==========================================================================
  // 4. LOGIN (CUSTOMER & SEPARATE ADMIN LOGIN WITH RATE LIMIT + LOCKOUT + 2FA)
  // ==========================================================================

    if ((path === '/api/auth/login' || path === '/api/auth/admin/login') && method === 'POST') {
    const isAdminLogin = path === '/api/auth/admin/login';
    const scope = isAdminLogin ? 'admin' : 'customer';

    const body = await readJsonBody<{
      identifier?: string;
      password?: string;
      totpCode?: string;
    }>(request);

    if (!body) {
      return jsonResponse(request, env, { error: 'กรุณากรอกข้อมูลเข้าสู่ระบบ' }, 400);
    }

    const identifier = sanitizeText(body.identifier, 160).toLowerCase();
    const password = String(body.password || '');
    const totpCode = sanitizeText(body.totpCode, 12);

    if (!identifier || !password) {
      return jsonResponse(request, env, { error: 'กรุณากรอก Username/Email และรหัสผ่านให้ครบถ้วน' }, 400);
    }

    const settings = await getSecuritySettings(db);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const windowIso = new Date(nowMs - settings.lockout_minutes * 60 * 1000).toISOString();

    // Check IP-based rate limit across failed attempts in lockout window
    const ipFailures = await db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM login_attempts
         WHERE ip_address = ? AND success = 0 AND created_at > ?`
      )
      .bind(ip, windowIso)
      .first<{ cnt: number }>();

    if (Number(ipFailures?.cnt ?? 0) >= settings.max_login_attempts * 3) {
      await writeAuditLog(db, {
        actorUsername: identifier,
        actorRole: 'GUEST',
        action: 'LOGIN_RATE_LIMITED_IP',
        resourceType: 'security',
        severity: 'critical',
        ipAddress: ip,
        userAgent,
        details: { scope, ipFailures: ipFailures?.cnt },
      });
      return jsonResponse(
        request,
        env,
        {
          error: `มีการพยายามเข้าสู่ระบบผิดพลาดจำนวนมาก กรุณารอ ${settings.lockout_minutes} นาทีแล้วลองใหม่`,
          code: 'RATE_LIMITED',
        },
        429
      );
    }

    const userRow = await db
      .prepare(
        `SELECT id, username, email, full_name, password_hash, status, email_verified,
                must_change_password, totp_secret, totp_enabled, failed_login_count,
                locked_until, last_login_at, last_login_ip, created_at, updated_at
         FROM users
         WHERE username = ? OR email = ?
         LIMIT 1`
      )
      .bind(identifier, identifier)
      .first<RawUserRow>();

    if (!userRow) {
      await db
        .prepare(
          `INSERT INTO login_attempts (id, identifier, ip_address, scope, success, failure_reason)
           VALUES (?, ?, ?, ?, 0, 'USER_NOT_FOUND')`
        )
        .bind(generateId('la'), identifier, ip, scope)
        .run();
      return jsonResponse(
        request,
        env,
        { error: 'Username/Email หรือรหัสผ่านไม่ถูกต้อง', code: 'INVALID_CREDENTIALS' },
        401
      );
    }

    if (userRow.status === 'suspended') {
      await db
        .prepare(
          `INSERT INTO login_attempts (id, identifier, ip_address, scope, success, failure_reason)
           VALUES (?, ?, ?, ?, 0, 'ACCOUNT_SUSPENDED')`
        )
        .bind(generateId('la'), identifier, ip, scope)
        .run();
      return jsonResponse(
        request,
        env,
        { error: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ LOFT BAR RAMA 5', code: 'ACCOUNT_SUSPENDED' },
        403
      );
    }

    if (userRow.locked_until && userRow.locked_until > nowIso) {
      const remainingSec = Math.max(1, Math.ceil((Date.parse(userRow.locked_until) - nowMs) / 1000));
      return jsonResponse(
        request,
        env,
        {
          error: `บัญชีถูกล็อกชั่วคราวเนื่องจากใส่รหัสผิดเกินกำหนด กรุณารออีก ${Math.ceil(remainingSec / 60)} นาที (${remainingSec} วินาที)`,
          code: 'ACCOUNT_LOCKED',
          lockRemainingSec: remainingSec,
        },
        423
      );
    }

    const passwordValid = await verifyPassword(password, userRow.password_hash);
    if (!passwordValid) {
      const nextFailed = Number(userRow.failed_login_count || 0) + 1;
      const shouldLock = nextFailed >= settings.max_login_attempts;
      const lockedUntil = shouldLock
        ? new Date(nowMs + settings.lockout_minutes * 60 * 1000).toISOString()
        : null;

      await db
        .prepare(
          `UPDATE users
           SET failed_login_count = ?, locked_until = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(shouldLock ? 0 : nextFailed, lockedUntil, nowIso, userRow.id)
        .run();

      await db
        .prepare(
          `INSERT INTO login_attempts (id, identifier, ip_address, scope, success, failure_reason)
           VALUES (?, ?, ?, ?, 0, ?)`
        )
        .bind(generateId('la'), identifier, ip, scope, shouldLock ? 'ACCOUNT_LOCKED' : 'WRONG_PASSWORD')
        .run();

      if (shouldLock) {
        await writeAuditLog(db, {
          actorUserId: userRow.id,
          actorUsername: userRow.username,
          actorRole: isAdminLogin ? 'ADMIN_ATTEMPT' : 'CUSTOMER',
          action: 'ACCOUNT_LOCKED_OUT',
          resourceType: 'security',
          resourceId: userRow.id,
          severity: 'critical',
          ipAddress: ip,
          userAgent,
          details: { scope, lockoutMinutes: settings.lockout_minutes },
        });
        return jsonResponse(
          request,
          env,
          {
            error: `ใส่รหัสผ่านผิดเกิน ${settings.max_login_attempts} ครั้ง บัญชีถูกล็อกเป็นเวลา ${settings.lockout_minutes} นาที`,
            code: 'ACCOUNT_LOCKED',
            lockRemainingSec: settings.lockout_minutes * 60,
          },
          423
        );
      }

      return jsonResponse(
        request,
        env,
        {
          error: `Username/Email หรือรหัสผ่านไม่ถูกต้อง (ผิดพลาด ${nextFailed}/${settings.max_login_attempts} ครั้ง)`,
          code: 'INVALID_CREDENTIALS',
          remainingAttempts: Math.max(0, settings.max_login_attempts - nextFailed),
        },
        401
      );
    }

    // Load user DTO & check Admin scope if /api/auth/admin/login
    const userDto = await buildAuthUserDTO(db, userRow.id, true);
    if (!userDto) {
      return jsonResponse(request, env, { error: 'ไม่พบข้อมูลบัญชีผู้ใช้' }, 404);
    }

    if (isAdminLogin && !isAdminPanelRole(userDto.role)) {
      await db
        .prepare(
          `INSERT INTO login_attempts (id, identifier, ip_address, scope, success, failure_reason)
           VALUES (?, ?, ?, 'admin', 0, 'NOT_ADMIN_ROLE')`
        )
        .bind(generateId('la'), identifier, ip)
        .run();

      await writeAuditLog(db, {
        actorUserId: userDto.id,
        actorUsername: userDto.username,
        actorRole: userDto.role,
        action: 'ADMIN_LOGIN_DENIED_CUSTOMER',
        resourceType: 'security',
        resourceId: userDto.id,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
        details: { attemptedPortal: 'admin' },
      });

      return jsonResponse(
        request,
        env,
        { error: 'บัญชีลูกค้าไม่สามารถเข้าสู่ระบบผ่านพอร์ทัลผู้ดูแลระบบได้ กรุณาเข้าสู่ระบบที่หน้า /login', code: 'NOT_ADMIN_ROLE' },
        403
      );
    }

    // Admin TOTP Two-Factor Authentication verification when enabled
    if (isAdminLogin && userRow.totp_enabled === 1 && userRow.totp_secret) {
      if (!totpCode) {
        return jsonResponse(
          request,
          env,
          {
            requiresTwoFactor: true,
            message: 'กรุณากรอกรหัสยืนยันตัวตน 6 หลัก (2FA Authenticator)',
          },
          200
        );
      }
      const totpOk = await verifyTotpCode(userRow.totp_secret, totpCode, 1);
      if (!totpOk) {
        await writeAuditLog(db, {
          actorUserId: userDto.id,
          actorUsername: userDto.username,
          actorRole: userDto.role,
          action: 'ADMIN_2FA_FAILED',
          resourceType: 'security',
          resourceId: userDto.id,
          severity: 'warning',
          ipAddress: ip,
          userAgent,
        });
        return jsonResponse(
          request,
          env,
          { error: 'รหัส 2FA ไม่ถูกต้องหรือหมดอายุ กรุณาตรวจสอบแอป Authenticator แล้วลองใหม่', code: 'INVALID_2FA', requiresTwoFactor: true },
          401
        );
      }
    }

    // Reset failed counters & update last login
    await db
      .prepare(
        `UPDATE users
         SET failed_login_count = 0, locked_until = NULL, last_login_at = ?, last_login_ip = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(nowIso, ip, nowIso, userRow.id)
      .run();

    await db
      .prepare(
        `INSERT INTO login_attempts (id, identifier, ip_address, scope, success)
         VALUES (?, ?, ?, ?, 1)`
      )
      .bind(generateId('la'), identifier, ip, scope)
      .run();

    const ttlHours = isAdminLogin ? settings.admin_session_hours : settings.customer_session_hours;
    const session = await createSessionRecord(db, {
      userId: userRow.id,
      scope,
      ipAddress: ip,
      userAgent,
      ttlHours,
      revokeExistingForScope: isAdminLogin,
    });

    await writeAuditLog(db, {
      actorUserId: userDto.id,
      actorUsername: userDto.username,
      actorRole: userDto.role,
      action: isAdminLogin ? 'ADMIN_LOGIN_SUCCESS' : 'CUSTOMER_LOGIN_SUCCESS',
      resourceType: 'session',
      resourceId: session.sessionId,
      severity: 'info',
      ipAddress: ip,
      userAgent,
      details: { totpUsed: isAdminLogin && userRow.totp_enabled === 1 },
    });

    const freshUser = await buildAuthUserDTO(db, userRow.id, true);
    return jsonResponse(
      request,
      env,
      {
        message: 'เข้าสู่ระบบสำเร็จ',
        user: freshUser,
        sessionScope: scope,
        csrfToken: session.csrfToken,
      },
      200,
      [
        buildSessionCookieHeader(request, session.rawToken, ttlHours * 3600),
        buildCsrfCookieHeader(request, session.csrfToken),
      ]
    );
  }

  // ==========================================================================
  // 5. LOGOUT
  // ==========================================================================

  if (path === '/api/auth/logout' && method === 'POST') {
    if (authCtx) {
      await db
        .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
        .bind(new Date().toISOString(), authCtx.sessionId)
        .run();

      await writeAuditLog(db, {
        actorUserId: authCtx.user.id,
        actorUsername: authCtx.user.username,
        actorRole: authCtx.user.role,
        action: 'LOGOUT',
        resourceType: 'session',
        resourceId: authCtx.sessionId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
      });
    }

    const freshCsrf = randomHex(24);
    return jsonResponse(
      request,
      env,
      { message: 'ออกจากระบบเรียบร้อยแล้ว', csrfToken: freshCsrf },
      200,
      [buildClearSessionCookieHeader(request), buildCsrfCookieHeader(request, freshCsrf)]
    );
  }

  // ==========================================================================
  // 6. EMAIL VERIFICATION & FORGOT / RESET PASSWORD
  // ==========================================================================

  if (path === '/api/auth/verify-email' && method === 'POST') {
    const body = await readJsonBody<{ token?: string }>(request);
    const rawToken = sanitizeText(body?.token, 128);
    if (!rawToken) {
      return jsonResponse(request, env, { error: 'กรุณาระบุรหัสยืนยันอีเมล' }, 400);
    }

    const tokenHash = await sha256Hex(rawToken);
    const nowIso = new Date().toISOString();
    const record = await db
      .prepare(
        `SELECT id, user_id, expires_at, used_at
         FROM email_verification_tokens
         WHERE token_hash = ?
         LIMIT 1`
      )
      .bind(tokenHash)
      .first<{ id: string; user_id: string; expires_at: string; used_at: string | null }>();

    if (!record || record.used_at || record.expires_at <= nowIso) {
      return jsonResponse(request, env, { error: 'ลิงก์หรือรหัสยืนยันอีเมลไม่ถูกต้อง หรือหมดอายุแล้ว' }, 400);
    }

    await db
      .prepare('UPDATE email_verification_tokens SET used_at = ? WHERE id = ?')
      .bind(nowIso, record.id)
      .run();

    await db
      .prepare('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?')
      .bind(nowIso, record.user_id)
      .run();

    await writeAuditLog(db, {
      actorUserId: record.user_id,
      actorUsername: authCtx?.user.username ?? 'member',
      actorRole: authCtx?.user.role ?? 'CUSTOMER',
      action: 'EMAIL_VERIFIED',
      resourceType: 'user',
      resourceId: record.user_id,
      severity: 'info',
      ipAddress: ip,
      userAgent,
    });

    const updatedUser = await buildAuthUserDTO(db, record.user_id, true);
    return jsonResponse(request, env, {
      message: 'ยืนยันอีเมลเรียบร้อยแล้ว ขอบคุณที่เป็นสมาชิก LOFT BAR RAMA 5',
      user: updatedUser,
    });
  }

  if (path === '/api/auth/resend-verification' && method === 'POST') {
    if (!authCtx) {
      return jsonResponse(request, env, { error: 'กรุณาเข้าสู่ระบบก่อน' }, 401);
    }
    if (authCtx.user.emailVerified) {
      return jsonResponse(request, env, { message: 'อีเมลของคุณได้รับการยืนยันเรียบร้อยแล้ว' });
    }

    const rawToken = randomHex(24);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    await db
      .prepare(
        `INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(generateId('ev'), authCtx.user.id, tokenHash, expiresAt)
      .run();

    const isProd = env.ENVIRONMENT === 'production';
    return jsonResponse(request, env, {
      message: 'สร้างรหัสยืนยันอีเมลใหม่เรียบร้อยแล้ว (มีอายุ 24 ชั่วโมง)',
      verificationTokenPreview: isProd ? undefined : rawToken,
    });
  }

  if (path === '/api/auth/forgot-password' && method === 'POST') {
    const body = await readJsonBody<{ identifier?: string }>(request);
    const identifier = sanitizeText(body?.identifier, 160).toLowerCase();
    if (!identifier) {
      return jsonResponse(request, env, { error: 'กรุณากรอกอีเมลหรือ Username' }, 400);
    }

    const userRow = await db
      .prepare('SELECT id, username, email, status FROM users WHERE email = ? OR username = ? LIMIT 1')
      .bind(identifier, identifier)
      .first<{ id: string; username: string; email: string; status: AccountStatus }>();

    let previewToken: string | undefined;
    if (userRow && userRow.status !== 'suspended') {
      const rawToken = randomHex(24);
      const tokenHash = await sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      await db
        .prepare(
          `INSERT INTO password_reset_tokens (id, user_id, token_hash, requested_by, expires_at)
           VALUES (?, ?, ?, 'self', ?)`
        )
        .bind(generateId('pr'), userRow.id, tokenHash, expiresAt)
        .run();

      await writeAuditLog(db, {
        actorUserId: userRow.id,
        actorUsername: userRow.username,
        actorRole: 'GUEST',
        action: 'PASSWORD_RESET_REQUESTED',
        resourceType: 'security',
        resourceId: userRow.id,
        severity: 'info',
        ipAddress: ip,
        userAgent,
      });

      if (env.ENVIRONMENT !== 'production') {
        previewToken = rawToken;
      }
    }

    return jsonResponse(request, env, {
      message: 'หากพบบัญชีที่ตรงกับข้อมูล ระบบได้สร้างคำขอรีเซ็ตรหัสผ่านเรียบร้อยแล้ว (มีอายุ 30 นาที)',
      resetTokenPreview: previewToken,
    });
  }

  if (path === '/api/auth/reset-password' && method === 'POST') {
    const body = await readJsonBody<{ token?: string; newPassword?: string }>(request);
    const rawToken = sanitizeText(body?.token, 128);
    const newPassword = String(body?.newPassword || '');

    if (!rawToken) {
      return jsonResponse(request, env, { error: 'กรุณาระบุรหัสรีเซ็ตรหัสผ่าน (Reset Token)' }, 400);
    }
    const pwdError = validatePasswordStrength(newPassword);
    if (pwdError) {
      return jsonResponse(request, env, { error: pwdError }, 400);
    }

    const tokenHash = await sha256Hex(rawToken);
    const nowIso = new Date().toISOString();
    const record = await db
      .prepare(
        `SELECT id, user_id, expires_at, used_at
         FROM password_reset_tokens
         WHERE token_hash = ?
         LIMIT 1`
      )
      .bind(tokenHash)
      .first<{ id: string; user_id: string; expires_at: string; used_at: string | null }>();

    if (!record || record.used_at || record.expires_at <= nowIso) {
      return jsonResponse(request, env, { error: 'รหัสรีเซ็ตรหัสผ่านไม่ถูกต้อง หรือหมดอายุแล้ว' }, 400);
    }

    const nextHash = await hashPassword(newPassword);
    await db
      .prepare(
        `UPDATE users
         SET password_hash = ?, must_change_password = 0, failed_login_count = 0,
             locked_until = NULL, updated_at = ?
         WHERE id = ?`
      )
      .bind(nextHash, nowIso, record.user_id)
      .run();

    await db
      .prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?')
      .bind(nowIso, record.id)
      .run();

    // Revoke all existing sessions for security after password reset
    await db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .bind(nowIso, record.user_id)
      .run();

    await writeAuditLog(db, {
      actorUserId: record.user_id,
      actorUsername: 'member',
      actorRole: 'CUSTOMER',
      action: 'PASSWORD_RESET_COMPLETED',
      resourceType: 'security',
      resourceId: record.user_id,
      severity: 'warning',
      ipAddress: ip,
      userAgent,
    });

    return jsonResponse(request, env, {
      message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่ของคุณ',
    });
  }

  // ==========================================================================
  // 7. CUSTOMER PORTAL API (Dashboard, Profile, Change Password, Bookings, Notifications)
  // ==========================================================================

  if (path.startsWith('/api/customer/')) {
    if (!authCtx) {
      return jsonResponse(
        request,
        env,
        { error: 'กรุณาเข้าสู่ระบบก่อนใช้งานพื้นที่สมาชิก', code: 'UNAUTHENTICATED' },
        401
      );
    }

    const userId = authCtx.user.id;

    if (path === '/api/customer/dashboard' && method === 'GET') {
      const profile = await getCustomerProfile(db, userId);
      const settings = await getSecuritySettings(db);

      const bookingsRes = await db
        .prepare(
          `SELECT id, user_id, guest_name, phone, booking_date, booking_time, party_size,
                  zone_preference, estimated_budget, special_requests, status, points_awarded,
                  created_at, updated_at
           FROM bookings
           WHERE user_id = ?
           ORDER BY created_at DESC
           LIMIT 10`
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const notifsRes = await db
        .prepare(
          `SELECT id, user_id, title, message, category, is_read, action_url, created_at
           FROM user_notifications
           WHERE user_id = ?
           ORDER BY created_at DESC
           LIMIT 20`
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const bookings: BookingDTO[] = bookingsRes.results.map(mapBookingRow);
      const notifications: UserNotificationDTO[] = notifsRes.results.map(mapNotificationRow);

      return jsonResponse(request, env, {
        user: authCtx.user,
        profile,
        bookings,
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
        onlineOrderingEnabled: settings.online_ordering_enabled,
        requireEmailVerificationForBooking: settings.require_email_verification_for_booking,
      });
    }

    if (path === '/api/customer/profile' && method === 'PATCH') {
      const body = await readJsonBody<{
        fullName?: string;
        phone?: string;
        avatarUrl?: string;
        birthdate?: string;
        favoriteZone?: string;
        promoOptIn?: boolean;
      }>(request);

      if (!body) {
        return jsonResponse(request, env, { error: 'ข้อมูลโปรไฟล์ไม่ถูกต้อง' }, 400);
      }

      const fullName = sanitizeText(body.fullName, 100);
      const phone = sanitizeText(body.phone, 24);
      const avatarUrl = sanitizeText(body.avatarUrl, 512);
      const birthdate = sanitizeText(body.birthdate, 20);
      const favoriteZone = sanitizeText(body.favoriteZone, 80) || 'Camping Courtyard';
      const promoOptIn = body.promoOptIn === false ? 0 : 1;

      if (fullName && fullName.length < 2) {
        return jsonResponse(request, env, { error: 'ชื่อ-นามสกุลต้องมีอย่างน้อย 2 ตัวอักษร' }, 400);
      }
      if (!isSafeMediaUrl(avatarUrl)) {
        return jsonResponse(request, env, { error: 'URL รูปโปรไฟล์ไม่ปลอดภัย (รองรับเฉพาะ https://, http:// หรืออัปโหลดไฟล์)' }, 400);
      }

      const nowIso = new Date().toISOString();
      if (fullName) {
        await db
          .prepare('UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?')
          .bind(fullName, nowIso, userId)
          .run();
      }

      await db
        .prepare(
          `INSERT INTO customer_profiles (user_id, phone, avatar_url, birthdate, favorite_zone, promo_opt_in, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             phone = excluded.phone,
             avatar_url = excluded.avatar_url,
             birthdate = excluded.birthdate,
             favorite_zone = excluded.favorite_zone,
             promo_opt_in = excluded.promo_opt_in,
             updated_at = excluded.updated_at`
        )
        .bind(userId, phone, avatarUrl, birthdate, favoriteZone, promoOptIn, nowIso)
        .run();

      await writeAuditLog(db, {
        actorUserId: userId,
        actorUsername: authCtx.user.username,
        actorRole: authCtx.user.role,
        action: 'PROFILE_UPDATED',
        resourceType: 'customer_profile',
        resourceId: userId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
      });

      const updatedUser = await buildAuthUserDTO(db, userId, true);
      return jsonResponse(request, env, {
        message: 'บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว',
        user: updatedUser,
      });
    }

    if (path === '/api/customer/change-password' && method === 'POST') {
      const body = await readJsonBody<{ currentPassword?: string; newPassword?: string }>(request);
      const currentPassword = String(body?.currentPassword || '');
      const newPassword = String(body?.newPassword || '');

      if (!currentPassword) {
        return jsonResponse(request, env, { error: 'กรุณากรอกรหัสผ่านปัจจุบัน' }, 400);
      }
      const pwdErr = validatePasswordStrength(newPassword);
      if (pwdErr) {
        return jsonResponse(request, env, { error: pwdErr }, 400);
      }
      if (currentPassword === newPassword) {
        return jsonResponse(request, env, { error: 'รหัสผ่านใหม่ต้องแตกต่างจากรหัสผ่านปัจจุบัน' }, 400);
      }

      const row = await db
        .prepare('SELECT password_hash FROM users WHERE id = ?')
        .bind(userId)
        .first<{ password_hash: string }>();

      if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
        return jsonResponse(request, env, { error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, 401);
      }

      const nextHash = await hashPassword(newPassword);
      const nowIso = new Date().toISOString();
      await db
        .prepare('UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?')
        .bind(nextHash, nowIso, userId)
        .run();

      // Rotate session upon password change
      const settings = await getSecuritySettings(db);
      const ttlHours =
        authCtx.sessionScope === 'admin' ? settings.admin_session_hours : settings.customer_session_hours;
      const newSession = await createSessionRecord(db, {
        userId,
        scope: authCtx.sessionScope,
        ipAddress: ip,
        userAgent,
        ttlHours,
        revokeExistingForScope: true,
      });

      await writeAuditLog(db, {
        actorUserId: userId,
        actorUsername: authCtx.user.username,
        actorRole: authCtx.user.role,
        action: 'PASSWORD_CHANGED',
        resourceType: 'security',
        resourceId: userId,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
      });

      const updatedUser = await buildAuthUserDTO(db, userId, true);
      return jsonResponse(
        request,
        env,
        {
          message: 'เปลี่ยนรหัสผ่านสำเร็จและรีเฟรชเซสชันความปลอดภัยเรียบร้อยแล้ว',
          user: updatedUser,
          csrfToken: newSession.csrfToken,
        },
        200,
        [
          buildSessionCookieHeader(request, newSession.rawToken, ttlHours * 3600),
          buildCsrfCookieHeader(request, newSession.csrfToken),
        ]
      );
    }

    if (path === '/api/customer/bookings' && method === 'GET') {
      const res = await db
        .prepare(
          `SELECT id, user_id, guest_name, phone, booking_date, booking_time, party_size,
                  zone_preference, estimated_budget, special_requests, status, points_awarded,
                  created_at, updated_at
           FROM bookings
           WHERE user_id = ?
           ORDER BY created_at DESC
           LIMIT 50`
        )
        .bind(userId)
        .all<Record<string, unknown>>();
      return jsonResponse(request, env, { bookings: res.results.map(mapBookingRow) });
    }

    if (path === '/api/customer/bookings' && method === 'POST') {
      const settings = await getSecuritySettings(db);
      if (settings.require_email_verification_for_booking && !authCtx.user.emailVerified) {
        return jsonResponse(
          request,
          env,
          { error: 'กรุณายืนยันอีเมลก่อนทำการจองโต๊ะ', code: 'EMAIL_NOT_VERIFIED' },
          403
        );
      }

      const body = await readJsonBody<{
        guestName?: string;
        phone?: string;
        bookingDate?: string;
        bookingTime?: string;
        partySize?: number;
        zonePreference?: string;
        estimatedBudget?: number;
        specialRequests?: string;
      }>(request);

      if (!body) {
        return jsonResponse(request, env, { error: 'กรุณากรอกข้อมูลการจองโต๊ะ' }, 400);
      }

      const guestName = sanitizeText(body.guestName, 100) || authCtx.user.fullName;
      const phone = sanitizeText(body.phone, 24);
      const bookingDate = sanitizeText(body.bookingDate, 20);
      const bookingTime = sanitizeText(body.bookingTime, 20);
      const partySize = Math.min(60, Math.max(1, Math.round(Number(body.partySize) || 2)));
      const zonePreference = sanitizeText(body.zonePreference, 80) || 'Camping Courtyard';
      const estimatedBudget = Math.max(0, Math.min(500_000, Math.round(Number(body.estimatedBudget) || 0)));
      const specialRequests = sanitizeText(body.specialRequests, 400);

      if (!bookingDate || !bookingTime || !phone) {
        return jsonResponse(request, env, { error: 'กรุณาระบุวันที่ เวลา และเบอร์โทรศัพท์ติดต่อ' }, 400);
      }

      const bookingId = generateId('bkg');
      const nowIso = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO bookings (
             id, user_id, guest_name, phone, booking_date, booking_time, party_size,
             zone_preference, estimated_budget, special_requests, status, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
        )
        .bind(
          bookingId,
          userId,
          guestName,
          phone,
          bookingDate,
          bookingTime,
          partySize,
          zonePreference,
          estimatedBudget,
          specialRequests,
          nowIso,
          nowIso
        )
        .run();

      await createNotification(db, {
        userId,
        title: `รับคำขอจองโต๊ะแล้ว (${bookingDate} เวลา ${bookingTime})`,
        message: `จำนวน ${partySize} ท่าน โซน ${zonePreference} — ทีมงานจะยืนยันโต๊ะให้เร็วที่สุด`,
        category: 'booking',
        actionUrl: '/customer/history',
      });

      await writeAuditLog(db, {
        actorUserId: userId,
        actorUsername: authCtx.user.username,
        actorRole: authCtx.user.role,
        action: 'BOOKING_CREATED',
        resourceType: 'booking',
        resourceId: bookingId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
        details: { bookingDate, bookingTime, partySize, zonePreference, estimatedBudget },
      });

      const created = await db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .bind(bookingId)
        .first<Record<string, unknown>>();

      return jsonResponse(
        request,
        env,
        { message: 'ส่งคำขอจองโต๊ะเรียบร้อยแล้ว!', booking: created ? mapBookingRow(created) : null },
        201
      );
    }

    const cancelMatch = path.match(/^\/api\/customer\/bookings\/([^/]+)\/cancel$/);
    if (cancelMatch && method === 'PATCH') {
      const bookingId = decodeURIComponent(cancelMatch[1]);
      const existing = await db
        .prepare('SELECT id, user_id, status FROM bookings WHERE id = ?')
        .bind(bookingId)
        .first<{ id: string; user_id: string; status: BookingStatus }>();

      if (!existing || existing.user_id !== userId) {
        return jsonResponse(request, env, { error: 'ไม่พบรายการจองนี้' }, 404);
      }
      if (existing.status === 'completed' || existing.status === 'cancelled') {
        return jsonResponse(request, env, { error: 'ไม่สามารถยกเลิกรายการจองที่เสร็จสิ้นหรือยกเลิกแล้วได้' }, 400);
      }

      await db
        .prepare("UPDATE bookings SET status = 'cancelled', updated_at = ? WHERE id = ?")
        .bind(new Date().toISOString(), bookingId)
        .run();

      await writeAuditLog(db, {
        actorUserId: userId,
        actorUsername: authCtx.user.username,
        actorRole: authCtx.user.role,
        action: 'BOOKING_CANCELLED_BY_CUSTOMER',
        resourceType: 'booking',
        resourceId: bookingId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
      });

      return jsonResponse(request, env, { message: 'ยกเลิกการจองเรียบร้อยแล้ว' });
    }

    if (path === '/api/customer/notifications/read-all' && method === 'POST') {
      await db
        .prepare('UPDATE user_notifications SET is_read = 1 WHERE user_id = ?')
        .bind(userId)
        .run();
      return jsonResponse(request, env, { message: 'อ่านการแจ้งเตือนทั้งหมดแล้ว' });
    }

    const readNotifMatch = path.match(/^\/api\/customer\/notifications\/([^/]+)\/read$/);
    if (readNotifMatch && method === 'PATCH') {
      const notifId = decodeURIComponent(readNotifMatch[1]);
      await db
        .prepare('UPDATE user_notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
        .bind(notifId, userId)
        .run();
      return jsonResponse(request, env, { ok: true });
    }
  }

  // ==========================================================================
  // 8. ADMIN & RBAC  (Strict Server-Side Permission Enforcement)
  // ==========================================================================

  if (path.startsWith('/api/admin/')) {
    // 8A. Admin Dashboard KPIs & Analytics
    if (path === '/api/admin/dashboard' && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'admin_dashboard');
      if (denied) return denied;

      const nowIso = new Date().toISOString();
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();

      const totalMembersRow = await db
        .prepare('SELECT COUNT(*) AS cnt FROM users')
        .first<{ cnt: number }>();

      const newMembersRow = await db
        .prepare('SELECT COUNT(*) AS cnt FROM users WHERE created_at >= ?')
        .bind(sevenDaysAgo)
        .first<{ cnt: number }>();

      const onlineCustomersRow = await db
        .prepare(
          `SELECT COUNT(DISTINCT user_id) AS cnt FROM sessions
           WHERE revoked_at IS NULL AND expires_at > ? AND last_seen_at >= ?`
        )
        .bind(nowIso, thirtyMinsAgo)
        .first<{ cnt: number }>();

      const totalAdminsRow = await db
        .prepare(
          `SELECT COUNT(DISTINCT ur.user_id) AS cnt
           FROM user_roles ur
           INNER JOIN roles r ON r.id = ur.role_id
           WHERE r.code IN ('STAFF', 'EDITOR', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')`
        )
        .first<{ cnt: number }>();

      const bookingsSummary = await db
        .prepare(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending
           FROM bookings`
        )
        .first<{ total: number; pending: number | null }>();

      const securityAlertsCountRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM audit_logs
           WHERE severity IN ('warning', 'critical') AND created_at >= ?`
        )
        .bind(sevenDaysAgo)
        .first<{ cnt: number }>();

      // Build 7-day member & booking growth chart
      const growthRowsUsers = await db
        .prepare(
          `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS cnt
           FROM users WHERE created_at >= ?
           GROUP BY substr(created_at, 1, 10)`
        )
        .bind(sevenDaysAgo)
        .all<{ day: string; cnt: number }>();

      const growthRowsBookings = await db
        .prepare(
          `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS cnt
           FROM bookings WHERE created_at >= ?
           GROUP BY substr(created_at, 1, 10)`
        )
        .bind(sevenDaysAgo)
        .all<{ day: string; cnt: number }>();

      const userDayMap = new Map(growthRowsUsers.results.map((r) => [r.day, Number(r.cnt)]));
      const bookingDayMap = new Map(growthRowsBookings.results.map((r) => [r.day, Number(r.cnt)]));
      const memberGrowth: Array<{ date: string; newMembers: number; bookings: number }> = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(Date.now() - i * 24 * 3600 * 1000).toISOString().slice(0, 10);
        memberGrowth.push({
          date: d.slice(5),
          newMembers: userDayMap.get(d) ?? 0,
          bookings: bookingDayMap.get(d) ?? 0,
        });
      }

      const roleDistRes = await db
        .prepare(
          `SELECT r.code AS role, COUNT(ur.user_id) AS cnt
           FROM roles r
           LEFT JOIN user_roles ur ON ur.role_id = r.id
           GROUP BY r.id
           ORDER BY r.hierarchy_level ASC`
        )
        .all<{ role: string; cnt: number }>();

      const recentActivityRes = await db
        .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 12')
        .all<Parameters<typeof mapAuditLogRow>[0]>();

      const securityAlertsRes = await db
        .prepare(
          `SELECT * FROM audit_logs
           WHERE severity IN ('warning', 'critical')
           ORDER BY created_at DESC
           LIMIT 10`
        )
        .all<Parameters<typeof mapAuditLogRow>[0]>();

      const stats: AdminDashboardStatsDTO = {
        totalMembers: Number(totalMembersRow?.cnt ?? 0),
        newMembers7d: Number(newMembersRow?.cnt ?? 0),
        onlineCustomers: Number(onlineCustomersRow?.cnt ?? 0),
        totalAdmins: Number(totalAdminsRow?.cnt ?? 0),
        totalBookings: Number(bookingsSummary?.total ?? 0),
        pendingBookings: Number(bookingsSummary?.pending ?? 0),
        securityAlertsCount: Number(securityAlertsCountRow?.cnt ?? 0),
        memberGrowth,
        roleDistribution: roleDistRes.results.map((r) => ({ role: r.role, count: Number(r.cnt) })),
        recentActivity: recentActivityRes.results.map(mapAuditLogRow),
        securityAlerts: securityAlertsRes.results.map(mapAuditLogRow),
      };

      return jsonResponse(request, env, stats);
    }

    // 8B. Admin User Management (Search, Filter, Pagination, Create, Edit, Suspend/Activate, Role, Reset Password, Activity)
    if (path === '/api/admin/users' && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_users', 'users');
      if (denied) return denied;

      const search = sanitizeText(url.searchParams.get('search'), 80).toLowerCase();
      const roleFilter = sanitizeText(url.searchParams.get('role'), 32).toUpperCase();
      const statusFilter = sanitizeText(url.searchParams.get('status'), 24).toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const pageSize = Math.min(50, Math.max(5, Number(url.searchParams.get('pageSize')) || 10));
      const offset = (page - 1) * pageSize;

      const whereClauses: string[] = [];
      const bindings: unknown[] = [];

      if (search) {
        whereClauses.push('(LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.full_name) LIKE ? OR LOWER(u.id) LIKE ?)');
        const like = `%${search}%`;
        bindings.push(like, like, like, like);
      }
      if (roleFilter && roleFilter !== 'ALL') {
        whereClauses.push('r.code = ?');
        bindings.push(roleFilter);
      }
      if (statusFilter && statusFilter !== 'all') {
        whereClauses.push('u.status = ?');
        bindings.push(statusFilter);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      const countRow = await db
        .prepare(
          `SELECT COUNT(DISTINCT u.id) AS cnt
           FROM users u
           LEFT JOIN user_roles ur ON ur.user_id = u.id
           LEFT JOIN roles r ON r.id = ur.role_id
           ${whereSql}`
        )
        .bind(...bindings)
        .first<{ cnt: number }>();

      const rows = await db
        .prepare(
          `SELECT u.id, u.username, u.full_name, u.email, u.status, u.email_verified,
                  u.totp_enabled, u.must_change_password, u.created_at, u.last_login_at,
                  COALESCE(r.code, 'CUSTOMER') AS role_code,
                  COALESCE(r.name, 'Customer') AS role_name,
                  COALESCE(r.hierarchy_level, 2) AS hierarchy_level,
                  COALESCE(cp.membership_points, 0) AS membership_points,
                  COALESCE(cp.membership_tier, 'NEON_MEMBER') AS membership_tier
           FROM users u
           LEFT JOIN user_roles ur ON ur.user_id = u.id
           LEFT JOIN roles r ON r.id = ur.role_id
           LEFT JOIN customer_profiles cp ON cp.user_id = u.id
           ${whereSql}
           GROUP BY u.id
           ORDER BY u.created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(...bindings, pageSize, offset)
        .all<{
          id: string;
          username: string;
          full_name: string;
          email: string;
          status: AccountStatus;
          email_verified: number;
          totp_enabled: number;
          must_change_password: number;
          created_at: string;
          last_login_at: string | null;
          role_code: RbacRoleCode;
          role_name: string;
          hierarchy_level: number;
          membership_points: number;
          membership_tier: AdminUserListItemDTO['membershipTier'];
        }>();

      const users: AdminUserListItemDTO[] = rows.results.map((r) => ({
        id: r.id,
        username: r.username,
        fullName: r.full_name,
        email: r.email,
        role: r.role_code,
        roleName: r.role_name,
        hierarchyLevel: r.hierarchy_level,
        status: r.status,
        emailVerified: r.email_verified === 1,
        totpEnabled: r.totp_enabled === 1,
        mustChangePassword: r.must_change_password === 1,
        createdAt: r.created_at,
        lastLoginAt: r.last_login_at,
        membershipPoints: Number(r.membership_points || 0),
        membershipTier: r.membership_tier,
      }));

      const total = Number(countRow?.cnt ?? 0);
      return jsonResponse(request, env, {
        users,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
      });
    }

    if (path === '/api/admin/users' && method === 'POST') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_users', 'users');
      if (denied) return denied;
      const actor = authCtx!.user;

      const body = await readJsonBody<{
        username?: string;
        email?: string;
        fullName?: string;
        password?: string;
        roleCode?: RbacRoleCode;
        mustChangePassword?: boolean;
      }>(request);

      if (!body) return jsonResponse(request, env, { error: 'ข้อมูลไม่ถูกต้อง' }, 400);

      const username = sanitizeText(body.username, 32).toLowerCase();
      const email = sanitizeText(body.email, 160).toLowerCase();
      const fullName = sanitizeText(body.fullName, 100);
      const password = String(body.password || '');
      const roleCode = (sanitizeText(body.roleCode, 32).toUpperCase() || 'CUSTOMER') as RbacRoleCode;

      if (!isValidUsername(username)) {
        return jsonResponse(request, env, { error: 'Username ไม่ถูกต้อง (3–32 ตัวอักษร)' }, 400);
      }
      if (!isValidEmail(email)) {
        return jsonResponse(request, env, { error: 'Email ไม่ถูกต้อง' }, 400);
      }
      if (fullName.length < 2) {
        return jsonResponse(request, env, { error: 'กรุณากรอกชื่อ-นามสกุล' }, 400);
      }
      const pwdErr = validatePasswordStrength(password);
      if (pwdErr) return jsonResponse(request, env, { error: pwdErr }, 400);

      const targetRole = await db
        .prepare('SELECT id, code, hierarchy_level FROM roles WHERE code = ?')
        .bind(roleCode)
        .first<{ id: string; code: RbacRoleCode; hierarchy_level: number }>();

      if (!targetRole) {
        return jsonResponse(request, env, { error: 'ไม่พบบทบาทที่เลือก' }, 400);
      }

      // Prevent privilege escalation
      if (actor.role !== 'SUPER_ADMIN' && targetRole.hierarchy_level >= actor.hierarchyLevel) {
        await writeAuditLog(db, {
          actorUserId: actor.id,
          actorUsername: actor.username,
          actorRole: actor.role,
          action: 'PRIVILEGE_ESCALATION_BLOCKED',
          resourceType: 'user',
          severity: 'critical',
          ipAddress: ip,
          userAgent,
          details: { attemptedRole: targetRole.code },
        });
        return jsonResponse(
          request,
          env,
          { error: 'ไม่สามารถสร้างบัญชีที่มีระดับสิทธิ์เท่ากับหรือสูงกว่าบทบาทของคุณได้' },
          403
        );
      }

      const dup = await db
        .prepare('SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1')
        .bind(username, email)
        .first();
      if (dup) {
        return jsonResponse(request, env, { error: 'Username หรือ Email ซ้ำในระบบ' }, 409);
      }

      const userId = generateId('usr');
      const passwordHash = await hashPassword(password);
      const nowIso = new Date().toISOString();

      await db
        .prepare(
          `INSERT INTO users (
             id, username, email, full_name, password_hash, status,
             email_verified, must_change_password, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, 'active', 1, ?, ?, ?)`
        )
        .bind(userId, username, email, fullName, passwordHash, body.mustChangePassword === false ? 0 : 1, nowIso, nowIso)
        .run();

      await db
        .prepare('INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)')
        .bind(userId, targetRole.id, actor.id)
        .run();

      await db
        .prepare('INSERT INTO customer_profiles (user_id, membership_tier, membership_points) VALUES (?, ?, ?)')
        .bind(userId, 'NEON_MEMBER', 100)
        .run();

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ADMIN_USER_CREATED',
        resourceType: 'user',
        resourceId: userId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
        details: { username, email, role: targetRole.code },
      });

      const createdUser = await buildAuthUserDTO(db, userId, true);
      return jsonResponse(request, env, { message: 'สร้างบัญชีผู้ใช้เรียบร้อยแล้ว', user: createdUser }, 201);
    }

    const userActivityMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/activity$/);
    if (userActivityMatch && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_users', 'user_activity');
      if (denied) return denied;
      const targetUserId = decodeURIComponent(userActivityMatch[1]);

      const userDto = await buildAuthUserDTO(db, targetUserId, true);
      if (!userDto) return jsonResponse(request, env, { error: 'ไม่พบผู้ใช้' }, 404);

      const logsRes = await db
        .prepare(
          `SELECT * FROM audit_logs
           WHERE actor_user_id = ? OR resource_id = ?
           ORDER BY created_at DESC
           LIMIT 30`
        )
        .bind(targetUserId, targetUserId)
        .all<Parameters<typeof mapAuditLogRow>[0]>();

      const activeSessionsRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM sessions
           WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?`
        )
        .bind(targetUserId, new Date().toISOString())
        .first<{ cnt: number }>();

      const bookingsRes = await db
        .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
        .bind(targetUserId)
        .all<Record<string, unknown>>();

      return jsonResponse(request, env, {
        user: userDto,
        activeSessions: Number(activeSessionsRow?.cnt ?? 0),
        logs: logsRes.results.map(mapAuditLogRow),
        bookings: bookingsRes.results.map(mapBookingRow),
      });
    }

    const userResetMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/reset-password$/);
    if (userResetMatch && method === 'POST') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_users', 'user_reset_password');
      if (denied) return denied;
      const actor = authCtx!.user;
      const targetUserId = decodeURIComponent(userResetMatch[1]);

      const targetUser = await buildAuthUserDTO(db, targetUserId, false);
      if (!targetUser) return jsonResponse(request, env, { error: 'ไม่พบผู้ใช้' }, 404);

      if (actor.role !== 'SUPER_ADMIN' && targetUser.hierarchyLevel >= actor.hierarchyLevel) {
        return jsonResponse(request, env, { error: 'ไม่สามารถรีเซ็ตรหัสผ่านของบัญชีที่มีระดับสิทธิ์เท่ากับหรือสูงกว่าคุณได้' }, 403);
      }

      const rawToken = randomHex(24);
      const tokenHash = await sha256Hex(rawToken);
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

      await db
        .prepare(
          `INSERT INTO password_reset_tokens (id, user_id, token_hash, requested_by, expires_at)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(generateId('pr'), targetUserId, tokenHash, actor.id, expiresAt)
        .run();

      await db
        .prepare('UPDATE users SET must_change_password = 1, updated_at = ? WHERE id = ?')
        .bind(nowIso, targetUserId)
        .run();

      await db
        .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
        .bind(nowIso, targetUserId)
        .run();

      await createNotification(db, {
        userId: targetUserId,
        title: 'ผู้ดูแลระบบได้ออกรหัสรีเซ็ตรหัสผ่านให้บัญชีของคุณ',
        message: 'กรุณาตั้งรหัสผ่านใหม่ผ่านหน้า /forgot-password ด้วยรหัสรีเซ็ตที่ได้รับจากผู้ดูแลระบบ',
        category: 'security',
    actionUrl: '/forgot-password',
      });

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ADMIN_INITIATED_PASSWORD_RESET',
        resourceType: 'user',
        resourceId: targetUserId,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
        details: { targetUsername: targetUser.username },
      });

      return jsonResponse(request, env, {
        message: 'สร้าง One-Time Reset Token และยกเลิกเซสชันเดิมของสมาชิกเรียบร้อยแล้ว (มีอายุ 60 นาที)',
        resetToken: rawToken,
        resetPath: `/forgot-password?token=${rawToken}`,
      });
    }

    const userUpdateMatch = path.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (userUpdateMatch && method === 'PATCH') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_users', 'users');
      if (denied) return denied;
      const actor = authCtx!.user;
      const targetUserId = decodeURIComponent(userUpdateMatch[1]);

      const targetUser = await buildAuthUserDTO(db, targetUserId, true);
      if (!targetUser) return jsonResponse(request, env, { error: 'ไม่พบผู้ใช้' }, 404);

      if (actor.role !== 'SUPER_ADMIN' && targetUser.hierarchyLevel >= actor.hierarchyLevel && targetUser.id !== actor.id) {
        await writeAuditLog(db, {
          actorUserId: actor.id,
          actorUsername: actor.username,
          actorRole: actor.role,
          action: 'PRIVILEGE_ESCALATION_BLOCKED',
          resourceType: 'user',
          resourceId: targetUserId,
          severity: 'critical',
          ipAddress: ip,
          userAgent,
          details: { targetRole: targetUser.role },
        });
        return jsonResponse(request, env, { error: 'ไม่สามารถแก้ไขบัญชีที่มีระดับสิทธิ์เท่ากับหรือสูงกว่าคุณได้' }, 403);
      }

      const body = await readJsonBody<{
        fullName?: string;
        email?: string;
        status?: AccountStatus;
        roleCode?: RbacRoleCode;
        membershipPoints?: number;
        emailVerified?: boolean;
      }>(request);

      if (!body) return jsonResponse(request, env, { error: 'ข้อมูลไม่ถูกต้อง' }, 400);

      const nowIso = new Date().toISOString();
      const nextFullName = body.fullName !== undefined ? sanitizeText(body.fullName, 100) : targetUser.fullName;
      const nextEmail = body.email !== undefined ? sanitizeText(body.email, 160).toLowerCase() : targetUser.email;
      const nextStatus: AccountStatus =
        body.status && ['active', 'suspended', 'locked', 'pending'].includes(body.status)
          ? body.status
          : targetUser.status;
      const nextVerified = body.emailVerified !== undefined ? (body.emailVerified ? 1 : 0) : targetUser.emailVerified ? 1 : 0;

      if (!isValidEmail(nextEmail)) {
        return jsonResponse(request, env, { error: 'รูปแบบอีเมลไม่ถูกต้อง' }, 400);
      }

      // Protect last active SUPER_ADMIN from suspension or demotion
      if (targetUser.role === 'SUPER_ADMIN') {
        const superCount = await countSuperAdmins(db);
        const isDemoting = body.roleCode && body.roleCode !== 'SUPER_ADMIN';
        const isSuspending = nextStatus !== 'active';
        if (superCount <= 1 && (isDemoting || isSuspending)) {
          return jsonResponse(
            request,
            env,
            { error: 'ไม่สามารถระงับหรือลดสิทธิ์ Super Admin คนสุดท้ายของระบบได้' },
            400
          );
        }
      }

      // Validate role reassignment
      let changedRoleTo: RbacRoleCode | null = null;
      if (body.roleCode && body.roleCode !== targetUser.role) {
        if (!actor.permissions.includes('manage_roles') && actor.role !== 'SUPER_ADMIN' && actor.role !== 'ADMIN') {
          return jsonResponse(request, env, { error: 'คุณไม่มีสิทธิ์เปลี่ยนบทบาทผู้ใช้' }, 403);
        }
        const nextRole = await db
          .prepare('SELECT id, code, hierarchy_level FROM roles WHERE code = ?')
          .bind(body.roleCode)
          .first<{ id: string; code: RbacRoleCode; hierarchy_level: number }>();

        if (!nextRole) {
          return jsonResponse(request, env, { error: 'ไม่พบบทบาทที่เลือก' }, 400);
        }
        if (actor.role !== 'SUPER_ADMIN' && nextRole.hierarchy_level >= actor.hierarchyLevel) {
          await writeAuditLog(db, {
            actorUserId: actor.id,
            actorUsername: actor.username,
            actorRole: actor.role,
            action: 'PRIVILEGE_ESCALATION_BLOCKED',
            resourceType: 'user_roles',
            resourceId: targetUserId,
            severity: 'critical',
            ipAddress: ip,
            userAgent,
            details: { attemptedRole: nextRole.code },
          });
          return jsonResponse(request, env, { error: 'ไม่อนุญาตให้กำหนดบทบาทระดับเท่ากับหรือสูงกว่าสิทธิ์ของคุณ' }, 403);
        }

        await db.prepare('DELETE FROM user_roles WHERE user_id = ?').bind(targetUserId).run();
        await db
          .prepare('INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)')
          .bind(targetUserId, nextRole.id, actor.id)
          .run();
        changedRoleTo = nextRole.code;
      }

      await db
        .prepare(
          `UPDATE users
           SET full_name = ?, email = ?, status = ?, email_verified = ?,
               locked_until = CASE WHEN ? = 'active' THEN NULL ELSE locked_until END,
               updated_at = ?
           WHERE id = ?`
        )
        .bind(nextFullName, nextEmail, nextStatus, nextVerified, nextStatus, nowIso, targetUserId)
        .run();

      if (typeof body.membershipPoints === 'number' && Number.isFinite(body.membershipPoints)) {
        const pts = Math.max(0, Math.min(1_000_000, Math.round(body.membershipPoints)));
        await db
          .prepare(
            `INSERT INTO customer_profiles (user_id, membership_points, membership_tier, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET
               membership_points = excluded.membership_points,
               membership_tier = excluded.membership_tier,
               updated_at = excluded.updated_at`
          )
          .bind(targetUserId, pts, computeTierFromPoints(pts), nowIso)
          .run();
      }

      // Revoke sessions if suspended or role changed
      if (nextStatus === 'suspended' || changedRoleTo) {
        await db
          .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
          .bind(nowIso, targetUserId)
          .run();
      }

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: nextStatus !== targetUser.status ? `USER_STATUS_${nextStatus.toUpperCase()}` : 'ADMIN_USER_UPDATED',
        resourceType: 'user',
        resourceId: targetUserId,
        severity: nextStatus === 'suspended' || changedRoleTo ? 'warning' : 'info',
        ipAddress: ip,
        userAgent,
        details: {
          targetUsername: targetUser.username,
          oldStatus: targetUser.status,
          newStatus: nextStatus,
          oldRole: targetUser.role,
          newRole: changedRoleTo ?? targetUser.role,
        },
      });

      const refreshed = await buildAuthUserDTO(db, targetUserId, true);
      return jsonResponse(request, env, { message: 'อัปเดตข้อมูลสมาชิกเรียบร้อยแล้ว', user: refreshed });
    }

    // 8C. Roles & Permissions Matrix
    if (path === '/api/admin/roles' && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'roles');
      if (denied) return denied;

      const rolesRes = await db
        .prepare(
          `SELECT r.id, r.code, r.name, r.description, r.hierarchy_level, r.is_system,
                  COUNT(DISTINCT ur.user_id) AS user_count
           FROM roles r
           LEFT JOIN user_roles ur ON ur.role_id = r.id
           GROUP BY r.id
           ORDER BY r.hierarchy_level ASC`
        )
        .all<{
          id: string;
          code: RbacRoleCode;
          name: string;
          description: string;
          hierarchy_level: number;
          is_system: number;
          user_count: number;
        }>();

      const rpRes = await db
        .prepare(
          `SELECT rp.role_id, p.code
           FROM role_permissions rp
           INNER JOIN permissions p ON p.id = rp.permission_id`
        )
        .all<{ role_id: string; code: PermissionCode }>();

      const permByRole = new Map<string, PermissionCode[]>();
      for (const row of rpRes.results) {
        const arr = permByRole.get(row.role_id) || [];
        arr.push(row.code);
        permByRole.set(row.role_id, arr);
      }

      const roles: RoleDTO[] = rolesRes.results.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        hierarchyLevel: r.hierarchy_level,
        isSystem: r.is_system === 1,
        userCount: Number(r.user_count ?? 0),
        permissions: permByRole.get(r.id) || [],
      }));

      const permsRes = await db
        .prepare('SELECT id, code, name, description, category FROM permissions ORDER BY rowid ASC')
        .all<{ id: string; code: PermissionCode; name: string; description: string; category: string }>();

      return jsonResponse(request, env, { roles, permissions: permsRes.results });
    }

    const roleUpdateMatch = path.match(/^\/api\/admin\/roles\/([^/]+)$/);
    if (roleUpdateMatch && method === 'PATCH') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_roles', 'roles');
      if (denied) return denied;
      const actor = authCtx!.user;
      const roleId = decodeURIComponent(roleUpdateMatch[1]);

      const body = await readJsonBody<{ name?: string; description?: string }>(request);
      if (!body) return jsonResponse(request, env, { error: 'ข้อมูลไม่ถูกต้อง' }, 400);

      const name = sanitizeText(body.name, 64);
      const description = sanitizeText(body.description, 240);
      if (!name) return jsonResponse(request, env, { error: 'กรุณาระบุชื่อบทบาท' }, 400);

      await db
        .prepare('UPDATE roles SET name = ?, description = ?, updated_at = ? WHERE id = ?')
        .bind(name, description, new Date().toISOString(), roleId)
        .run();

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ROLE_UPDATED',
        resourceType: 'role',
        resourceId: roleId,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
        details: { name, description },
      });

      return jsonResponse(request, env, { message: 'อัปเดตข้อมูลบทบาทเรียบร้อยแล้ว' });
    }

    if (path === '/api/admin/permissions/matrix' && method === 'PUT') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_roles', 'role_permissions');
      if (denied) return denied;
      const actor = authCtx!.user;

      const body = await readJsonBody<{ roleId?: string; permissions?: PermissionCode[] }>(request);
      if (!body?.roleId || !Array.isArray(body.permissions)) {
        return jsonResponse(request, env, { error: 'ข้อมูลตารางสิทธิ์ไม่ถูกต้อง' }, 400);
      }

      const roleRow = await db
        .prepare('SELECT id, code, hierarchy_level FROM roles WHERE id = ?')
        .bind(body.roleId)
        .first<{ id: string; code: RbacRoleCode; hierarchy_level: number }>();

      if (!roleRow) return jsonResponse(request, env, { error: 'ไม่พบบทบาทนี้' }, 404);

      if (roleRow.code === 'SUPER_ADMIN') {
        return jsonResponse(
          request,
          env,
          { error: 'บทบาท SUPER_ADMIN สงวนสิทธิ์ครบทุกข้อเพื่อป้องกันระบบล็อกตาย' },
          400
        );
      }

      if (actor.role !== 'SUPER_ADMIN' && roleRow.hierarchy_level >= actor.hierarchyLevel) {
        return jsonResponse(request, env, { error: 'ไม่สามารถแก้ไขสิทธิ์ของบทบาทระดับเท่ากับหรือสูงกว่าคุณได้' }, 403);
      }

      const allPermsRes = await db
        .prepare('SELECT id, code FROM permissions')
        .all<{ id: string; code: PermissionCode }>();
      const codeToId = new Map(allPermsRes.results.map((p) => [p.code, p.id]));

      const validPermIds: string[] = [];
      for (const code of body.permissions) {
        const pid = codeToId.get(code);
        if (pid && !validPermIds.includes(pid)) {
          validPermIds.push(pid);
        }
      }

      await db.prepare('DELETE FROM role_permissions WHERE role_id = ?').bind(roleRow.id).run();
      for (const pid of validPermIds) {
        await db
          .prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted_by) VALUES (?, ?, ?)')
          .bind(roleRow.id, pid, actor.id)
          .run();
      }

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'PERMISSION_MATRIX_UPDATED',
        resourceType: 'role_permissions',
        resourceId: roleRow.code,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
        details: { role: roleRow.code, permissions: body.permissions },
      });

      return jsonResponse(request, env, { message: `บันทึก Permission Matrix สำหรับ ${roleRow.code} เรียบร้อยแล้ว` });
    }

    // 8D. Admin Bookings Management
    if (path === '/api/admin/bookings' && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'bookings');
      if (denied) return denied;

      const status = sanitizeText(url.searchParams.get('status'), 24).toLowerCase();
      const where = status && status !== 'all' ? 'WHERE b.status = ?' : '';
      const bindings = status && status !== 'all' ? [status] : [];

      const res = await db
        .prepare(
          `SELECT b.*, u.username, u.email
           FROM bookings b
           INNER JOIN users u ON u.id = b.user_id
           ${where}
           ORDER BY b.created_at DESC
           LIMIT 100`
        )
        .bind(...bindings)
        .all<Record<string, unknown>>();

      return jsonResponse(request, env, { bookings: res.results.map(mapBookingRow) });
    }

    const adminBookingMatch = path.match(/^\/api\/admin\/bookings\/([^/]+)$/);
    if (adminBookingMatch && method === 'PATCH') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'approve', 'bookings');
      if (denied) return denied;
      const actor = authCtx!.user;
      const bookingId = decodeURIComponent(adminBookingMatch[1]);

      const body = await readJsonBody<{ status?: BookingStatus }>(request);
      if (!body?.status || !['pending', 'confirmed', 'completed', 'cancelled'].includes(body.status)) {
        return jsonResponse(request, env, { error: 'สถานะการจองไม่ถูกต้อง' }, 400);
      }

      const existing = await db
        .prepare('SELECT id, user_id, booking_date, booking_time, status, points_awarded FROM bookings WHERE id = ?')
        .bind(bookingId)
        .first<{
          id: string;
          user_id: string;
          booking_date: string;
          booking_time: string;
          status: BookingStatus;
          points_awarded: number;
        }>();

      if (!existing) return jsonResponse(request, env, { error: 'ไม่พบรายการจอง' }, 404);

      const settings = await getSecuritySettings(db);
      const nowIso = new Date().toISOString();
      let awarded = existing.points_awarded;

      if (body.status === 'completed' && existing.points_awarded === 0 && settings.booking_points > 0) {
        awarded = settings.booking_points;
        const prof = await getCustomerProfile(db, existing.user_id);
        const nextPoints = (prof?.membershipPoints ?? 0) + awarded;
        await db
          .prepare(
            `UPDATE customer_profiles
             SET membership_points = ?, membership_tier = ?, updated_at = ?
             WHERE user_id = ?`
          )
          .bind(nextPoints, computeTierFromPoints(nextPoints), nowIso, existing.user_id)
          .run();
      }

      await db
        .prepare('UPDATE bookings SET status = ?, points_awarded = ?, updated_at = ? WHERE id = ?')
        .bind(body.status, awarded, nowIso, bookingId)
        .run();

      const statusLabelMap: Record<BookingStatus, string> = {
        pending: 'รอการยืนยัน',
        confirmed: 'ยืนยันโต๊ะแล้ว',
        completed: 'ใช้บริการเสร็จสิ้น',
        cancelled: 'ยกเลิกการจอง',
      };

      await createNotification(db, {
        userId: existing.user_id,
        title: `อัปเดตสถานะการจองโต๊ะ: ${statusLabelMap[body.status]}`,
        message: `รายการจองวันที่ ${existing.booking_date} เวลา ${existing.booking_time} เปลี่ยนสถานะเป็น "${statusLabelMap[body.status]}"${awarded > existing.points_awarded ? ` (+${awarded} คะแนนสะสม)` : ''}`,
        category: 'booking',
        actionUrl: '/customer/history',
      });

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: `BOOKING_${body.status.toUpperCase()}`,
        resourceType: 'booking',
        resourceId: bookingId,
        severity: 'info',
        ipAddress: ip,
        userAgent,
        details: { oldStatus: existing.status, newStatus: body.status, pointsAwarded: awarded },
      });

      return jsonResponse(request, env, { message: 'อัปเดตสถานะการจองเรียบร้อยแล้ว' });
    }

    // 8E. Security & System Settings
    if (path === '/api/admin/settings' && method === 'GET') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'settings');
      if (denied) return denied;
      const settings = await getSecuritySettings(db);
      return jsonResponse(request, env, { settings });
    }

    if (path === '/api/admin/settings' && method === 'PATCH') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'manage_settings', 'settings');
      if (denied) return denied;
      const actor = authCtx!.user;

      const body = await readJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse(request, env, { error: 'ข้อมูลการตั้งค่าไม่ถูกต้อง' }, 400);

      const allowedKeys = [
        'max_login_attempts',
        'lockout_minutes',
        'customer_session_hours',
        'admin_session_hours',
        'require_email_verification_for_booking',
        'require_admin_2fa',
        'online_ordering_enabled',
        'welcome_points',
        'booking_points',
      ];

      const nowIso = new Date().toISOString();
      const updatedKeys: Record<string, string> = {};

      for (const key of allowedKeys) {
        if (body[key] === undefined) continue;
        const val = typeof body[key] === 'boolean' ? (body[key] ? '1' : '0') : String(body[key]);
        updatedKeys[key] = val;
        await db
          .prepare(
            `INSERT INTO system_security_settings (key, value, updated_by, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
          )
          .bind(key, val, actor.id, nowIso)
          .run();
      }

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'SECURITY_SETTINGS_UPDATED',
        resourceType: 'settings',
        severity: 'warning',
        ipAddress: ip,
        userAgent,
        details: updatedKeys,
      });

      const settings = await getSecuritySettings(db);
      return jsonResponse(request, env, { message: 'บันทึกการตั้งค่าความปลอดภัยเรียบร้อยแล้ว', settings });
    }

    // 8F. Admin Two-Factor Authentication (TOTP RFC 6238)
    if (path === '/api/admin/2fa/setup' && method === 'POST') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'admin_2fa');
      if (denied) return denied;
      const actor = authCtx!.user;

      const secret = generateBase32Secret(20);
      await db
        .prepare('UPDATE users SET totp_secret = ?, updated_at = ? WHERE id = ?')
        .bind(secret, new Date().toISOString(), actor.id)
        .run();

      const otpauthUri = buildOtpAuthUri(secret, actor.email, 'LOFT BAR RAMA 5');
      return jsonResponse(request, env, { secret, otpauthUri });
    }

    if (path === '/api/admin/2fa/enable' && method === 'POST') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'admin_2fa');
      if (denied) return denied;
      const actor = authCtx!.user;

      const body = await readJsonBody<{ code?: string }>(request);
      const code = sanitizeText(body?.code, 12);

      const row = await db
        .prepare('SELECT totp_secret FROM users WHERE id = ?')
        .bind(actor.id)
        .first<{ totp_secret: string | null }>();

      if (!row?.totp_secret) {
        return jsonResponse(request, env, { error: 'กรุณากดสร้างคีย์ 2FA ก่อนยืนยัน' }, 400);
      }

      const ok = await verifyTotpCode(row.totp_secret, code, 1);
      if (!ok) {
        return jsonResponse(request, env, { error: 'รหัส 6 หลักไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' }, 400);
      }

      await db
        .prepare('UPDATE users SET totp_enabled = 1, updated_at = ? WHERE id = ?')
        .bind(new Date().toISOString(), actor.id)
        .run();

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ADMIN_2FA_ENABLED',
        resourceType: 'security',
        resourceId: actor.id,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
      });

      return jsonResponse(request, env, { message: 'เปิดใช้งาน Two-Factor Authentication (2FA) สำเร็จแล้ว' });
    }

    if (path === '/api/admin/2fa/disable' && method === 'POST') {
      const denied = await requireAdminPermission(db, request, env, authCtx, 'view', 'admin_2fa');
      if (denied) return denied;
      const actor = authCtx!.user;

      const body = await readJsonBody<{ password?: string }>(request);
      const row = await db
        .prepare('SELECT password_hash FROM users WHERE id = ?')
        .bind(actor.id)
        .first<{ password_hash: string }>();

      if (!row || !(await verifyPassword(String(body?.password || ''), row.password_hash))) {
        return jsonResponse(request, env, { error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, 401);
      }

      await db
        .prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL, updated_at = ? WHERE id = ?')
        .bind(new Date().toISOString(), actor.id)
        .run();

      await writeAuditLog(db, {
        actorUserId: actor.id,
        actorUsername: actor.username,
        actorRole: actor.role,
        action: 'ADMIN_2FA_DISABLED',
        resourceType: 'security',
        resourceId: actor.id,
        severity: 'warning',
        ipAddress: ip,
        userAgent,
      });

      return jsonResponse(request, env, { message: 'ปิดใช้งาน Two-Factor Authentication เรียบร้อยแล้ว' });
    }

    // 8G. Audit Logs (Search, Filter, Pagination & CSV Export)
    if (path === '/api/admin/audit-logs' && method === 'GET') {
      const format = sanitizeText(url.searchParams.get('format'), 16).toLowerCase();
      const requiredPerm: PermissionCode = format === 'csv' ? 'export' : 'view';
      const denied = await requireAdminPermission(db, request, env, authCtx, requiredPerm, 'audit_logs');
      if (denied) return denied;

      const search = sanitizeText(url.searchParams.get('search'), 80).toLowerCase();
      const severity = sanitizeText(url.searchParams.get('severity'), 20).toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get('pageSize')) || 20));
      const offset = (page - 1) * pageSize;

      const whereClauses: string[] = [];
      const bindings: (string | number)[] = [];

      if (search) {
        whereClauses.push('(LOWER(actor_username) LIKE ? OR LOWER(action) LIKE ? OR LOWER(resource_type) LIKE ? OR LOWER(details_json) LIKE ?)');
        const like = `%${search}%`;
        bindings.push(like, like, like, like);
      }
      if (severity && ['info', 'warning', 'critical'].includes(severity)) {
        whereClauses.push('severity = ?');
        bindings.push(severity);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      if (format === 'csv') {
        const exportRows = await db
          .prepare(`SELECT * FROM audit_logs ${whereSql} ORDER BY created_at DESC LIMIT 1000`)
          .bind(...bindings)
          .all<Parameters<typeof mapAuditLogRow>[0]>();

        const header = 'ID,Timestamp,Actor,Role,Action,Resource,ResourceID,Severity,IP,Details';
        const lines = exportRows.results.map((r) =>
          [
            r.id,
            r.created_at,
            r.actor_username,
            r.actor_role,
            r.action,
            r.resource_type,
            r.resource_id,
            r.severity,
            r.ip_address,
            r.details_json,
          ]
            .map(csvCell)
            .join(',')
        );
        const headers = buildSecurityHeaders(request, env, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="loftbar-audit-logs.csv"',
        });
        return new Response([header, ...lines].join('\n'), { status: 200, headers });
      }

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM audit_logs ${whereSql}`)
        .bind(...bindings)
        .first<{ cnt: number }>();

      const rows = await db
        .prepare(`SELECT * FROM audit_logs ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
        .bind(...bindings, pageSize, offset)
        .all<Parameters<typeof mapAuditLogRow>[0]>();

      const total = Number(countRow?.cnt ?? 0);
      return jsonResponse(request, env, {
        logs: rows.results.map(mapAuditLogRow),
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
      });
    }
  }

  return jsonResponse(request, env, { error: 'API endpoint not found' }, 404);
}

function mapBookingRow(row: Record<string, unknown>): BookingDTO {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    guestName: String(row.guest_name ?? ''),
    phone: String(row.phone ?? ''),
    bookingDate: String(row.booking_date ?? ''),
    bookingTime: String(row.booking_time ?? ''),
    partySize: Number(row.party_size ?? 2),
    zonePreference: String(row.zone_preference ?? ''),
    estimatedBudget: Number(row.estimated_budget ?? 0),
    specialRequests: String(row.special_requests ?? ''),
    status: (row.status as BookingStatus) || 'pending',
    pointsAwarded: Number(row.points_awarded ?? 0),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
    username: row.username ? String(row.username) : undefined,
    email: row.email ? String(row.email) : undefined,
  };
}

function mapNotificationRow(row: Record<string, unknown>): UserNotificationDTO {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    category: (row.category as UserNotificationDTO['category']) || 'promotion',
    isRead: Number(row.is_read ?? 0) === 1,
    actionUrl: row.action_url ? String(row.action_url) : null,
    createdAt: String(row.created_at ?? ''),
  };
}
