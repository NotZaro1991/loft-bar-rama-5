// Parameterized D1 / SQLite Data Access Helpers for Auth, RBAC, Sessions & Audit Logs

import { generateId, sha256Hex, randomHex } from './crypto';
import {
  AccountStatus,
  AuditLogDTO,
  AuthUserDTO,
  CustomerProfileDTO,
  D1LikeDatabase,
  MembershipTier,
  PermissionCode,
  RbacRoleCode,
  ROLE_HIERARCHY_RANK,
  SecuritySettingsDTO,
  SessionScope,
} from './types';

export interface RawUserRow {
  id: string;
  username: string;
  email: string;
  full_name: string;
  password_hash: string;
  status: AccountStatus;
  email_verified: number;
  must_change_password: number;
  totp_secret: string | null;
  totp_enabled: number;
  failed_login_count: number;
  locked_until: string | null;
  last_login_at: string | null;
  last_login_ip: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedContext {
  sessionId: string;
  sessionScope: SessionScope;
  csrfToken: string;
  user: AuthUserDTO;
}

export function computeTierFromPoints(points: number): MembershipTier {
  if (points >= 2000) return 'VIP_PLATINUM';
  if (points >= 1000) return 'VIP_GOLD';
  if (points >= 400) return 'VIP_SILVER';
  return 'NEON_MEMBER';
}

export async function getSecuritySettings(db: D1LikeDatabase): Promise<SecuritySettingsDTO> {
  const { results } = await db
    .prepare('SELECT key, value FROM system_security_settings')
    .all<{ key: string; value: string }>();

  const map = new Map<string, string>();
  for (const row of results) {
    map.set(row.key, row.value);
  }

  const num = (key: string, fallback: number, min: number, max: number) => {
    const parsed = Number(map.get(key));
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, Math.round(parsed)));
  };

  return {
    max_login_attempts: num('max_login_attempts', 5, 3, 20),
    lockout_minutes: num('lockout_minutes', 15, 1, 1440),
    customer_session_hours: num('customer_session_hours', 168, 1, 720),
    admin_session_hours: num('admin_session_hours', 12, 1, 168),
    require_email_verification_for_booking: map.get('require_email_verification_for_booking') === '1',
    require_admin_2fa: map.get('require_admin_2fa') === '1',
    online_ordering_enabled: map.get('online_ordering_enabled') === '1',
    welcome_points: num('welcome_points', 100, 0, 5000),
    booking_points: num('booking_points', 50, 0, 1000),
  };
}

export async function getUserPrimaryRoleAndPermissions(
  db: D1LikeDatabase,
  userId: string
): Promise<{
  role: RbacRoleCode;
  roleName: string;
  hierarchyLevel: number;
  permissions: PermissionCode[];
}> {
  const roleRow = await db
    .prepare(
      `SELECT r.id, r.code, r.name, r.hierarchy_level
       FROM user_roles ur
       INNER JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = ?
       ORDER BY r.hierarchy_level DESC
       LIMIT 1`
    )
    .bind(userId)
    .first<{ id: string; code: RbacRoleCode; name: string; hierarchy_level: number }>();

  if (!roleRow) {
    return {
      role: 'CUSTOMER',
      roleName: 'Customer',
      hierarchyLevel: ROLE_HIERARCHY_RANK.CUSTOMER,
      permissions: ['view', 'create', 'edit'],
    };
  }

  const permRows = await db
    .prepare(
      `SELECT DISTINCT p.code
       FROM user_roles ur
       INNER JOIN role_permissions rp ON rp.role_id = ur.role_id
       INNER JOIN permissions p ON p.id = rp.permission_id
       WHERE ur.user_id = ?`
    )
    .bind(userId)
    .all<{ code: PermissionCode }>();

  return {
    role: roleRow.code,
    roleName: roleRow.name,
    hierarchyLevel: roleRow.hierarchy_level,
    permissions: permRows.results.map((r) => r.code),
  };
}

export async function getCustomerProfile(
  db: D1LikeDatabase,
  userId: string
): Promise<CustomerProfileDTO | null> {
  const row = await db
    .prepare(
      `SELECT user_id, phone, avatar_url, birthdate, favorite_zone,
              membership_tier, membership_points, promo_opt_in, notes, updated_at
       FROM customer_profiles
       WHERE user_id = ?`
    )
    .bind(userId)
    .first<{
      user_id: string;
      phone: string;
      avatar_url: string;
      birthdate: string;
      favorite_zone: string;
      membership_tier: MembershipTier;
      membership_points: number;
      promo_opt_in: number;
      notes: string;
      updated_at: string;
    }>();

  if (!row) return null;

  return {
    userId: row.user_id,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    birthdate: row.birthdate,
    favoriteZone: row.favorite_zone,
    membershipTier: row.membership_tier,
    membershipPoints: row.membership_points,
    promoOptIn: row.promo_opt_in === 1,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

export async function buildAuthUserDTO(
  db: D1LikeDatabase,
  userId: string,
  includeProfile = true
): Promise<AuthUserDTO | null> {
  // Never select password_hash or totp_secret here
  const row = await db
    .prepare(
      `SELECT id, username, email, full_name, status, email_verified,
              must_change_password, totp_enabled, last_login_at, created_at
       FROM users
       WHERE id = ?`
    )
    .bind(userId)
    .first<{
      id: string;
      username: string;
      email: string;
      full_name: string;
      status: AccountStatus;
      email_verified: number;
      must_change_password: number;
      totp_enabled: number;
      last_login_at: string | null;
      created_at: string;
    }>();

  if (!row) return null;

  const rbac = await getUserPrimaryRoleAndPermissions(db, row.id);
  const profile = includeProfile ? await getCustomerProfile(db, row.id) : null;

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    fullName: row.full_name,
    status: row.status,
    emailVerified: row.email_verified === 1,
    mustChangePassword: row.must_change_password === 1,
    totpEnabled: row.totp_enabled === 1,
    role: rbac.role,
    roleName: rbac.roleName,
    hierarchyLevel: rbac.hierarchyLevel,
    permissions: rbac.permissions,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    profile,
  };
}

export async function createSessionRecord(
  db: D1LikeDatabase,
  params: {
    userId: string;
    scope: SessionScope;
    ipAddress: string;
    userAgent: string;
    ttlHours: number;
    revokeExistingForScope?: boolean;
  }
): Promise<{ sessionId: string; rawToken: string; csrfToken: string; expiresAt: string }> {
  const nowIso = new Date().toISOString();

  if (params.revokeExistingForScope) {
    await db
      .prepare(
        `UPDATE sessions SET revoked_at = ?
         WHERE user_id = ? AND scope = ? AND revoked_at IS NULL`
      )
      .bind(nowIso, params.userId, params.scope)
      .run();
  }

  const sessionId = generateId('sess');
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrfToken = randomHex(24);
  const expiresAt = new Date(Date.now() + params.ttlHours * 3600 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, csrf_token, scope, ip_address, user_agent, last_seen_at, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      sessionId,
      params.userId,
      tokenHash,
      csrfToken,
      params.scope,
      params.ipAddress.slice(0, 64),
      params.userAgent.slice(0, 240),
      nowIso,
      expiresAt,
      nowIso
    )
    .run();

  return { sessionId, rawToken, csrfToken, expiresAt };
}

export async function resolveSessionFromToken(
  db: D1LikeDatabase,
  rawToken: string | undefined
): Promise<AuthenticatedContext | null> {
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const row = await db
    .prepare(
      `SELECT id, user_id, csrf_token, scope, expires_at, revoked_at
       FROM sessions
       WHERE token_hash = ?
       LIMIT 1`
    )
    .bind(tokenHash)
    .first<{
      id: string;
      user_id: string;
      csrf_token: string;
      scope: SessionScope;
      expires_at: string;
      revoked_at: string | null;
    }>();

  if (!row || row.revoked_at || row.expires_at <= nowIso) {
    return null;
  }

  const user = await buildAuthUserDTO(db, row.user_id, true);
  if (!user || user.status === 'suspended' || user.status === 'locked') {
    return null;
  }

  // Update last_seen_at for accurate online customer session tracking
  await db
    .prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
    .bind(nowIso, row.id)
    .run();

  return {
    sessionId: row.id,
    sessionScope: row.scope,
    csrfToken: row.csrf_token,
    user,
  };
}

export async function writeAuditLog(
  db: D1LikeDatabase,
  params: {
    actorUserId?: string | null;
    actorUsername?: string;
    actorRole?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    severity?: 'info' | 'warning' | 'critical';
    ipAddress?: string;
    userAgent?: string;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  const id = generateId('audit');
  await db
    .prepare(
      `INSERT INTO audit_logs (
         id, actor_user_id, actor_username, actor_role, action,
         resource_type, resource_id, severity, ip_address, user_agent, details_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      params.actorUserId ?? null,
      (params.actorUsername ?? 'system').slice(0, 64),
      (params.actorRole ?? 'GUEST').slice(0, 32),
      params.action.slice(0, 80),
      params.resourceType.slice(0, 64),
      (params.resourceId ?? '').slice(0, 128),
      params.severity ?? 'info',
      (params.ipAddress ?? '').slice(0, 64),
      (params.userAgent ?? '').slice(0, 240),
      JSON.stringify(params.details ?? {}).slice(0, 4000)
    )
    .run();
}

export async function createNotification(
  db: D1LikeDatabase,
  params: {
    userId: string;
    title: string;
    message: string;
    category?: 'promotion' | 'booking' | 'security' | 'points' | 'system';
    actionUrl?: string | null;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO user_notifications (id, user_id, title, message, category, action_url)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      generateId('notif'),
      params.userId,
      params.title.slice(0, 140),
      params.message.slice(0, 500),
      params.category ?? 'promotion',
      params.actionUrl ?? null
    )
    .run();
}

export async function countSuperAdmins(db: D1LikeDatabase): Promise<number> {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM user_roles ur
       INNER JOIN roles r ON r.id = ur.role_id
       INNER JOIN users u ON u.id = ur.user_id
       WHERE r.code = 'SUPER_ADMIN' AND u.status = 'active'`
    )
    .first<{ cnt: number }>();
  return Number(row?.cnt ?? 0);
}

export function mapAuditLogRow(row: {
  id: string;
  actor_user_id: string | null;
  actor_username: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string;
  severity: 'info' | 'warning' | 'critical';
  ip_address: string;
  user_agent: string;
  details_json: string;
  created_at: string;
}): AuditLogDTO {
  let details: Record<string, unknown> = {};
  try {
    details = JSON.parse(row.details_json || '{}');
  } catch {
    details = {};
  }
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    actorUsername: row.actor_username,
    actorRole: row.actor_role,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    severity: row.severity,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    details,
    createdAt: row.created_at,
  };
}
