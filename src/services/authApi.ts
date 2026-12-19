// Frontend API Client for LOFT BAR RAMA 5 Auth, Customer & Admin RBAC Endpoints
// Uses HTTP-only session cookies (credentials: 'include') + in-memory CSRF token (zero localStorage).

import type {
  AccountStatus,
  AdminDashboardStatsDTO,
  AdminUserListItemDTO,
  AuditLogDTO,
  AuthUserDTO,
  BookingDTO,
  BookingStatus,
  CustomerProfileDTO,
  PermissionCode,
  PermissionDTO,
  RbacRoleCode,
  RoleDTO,
  SecuritySettingsDTO,
  SessionScope,
  UserNotificationDTO,
} from '../../shared/auth-core/types';

export type {
  AccountStatus,
  AdminDashboardStatsDTO,
  AdminUserListItemDTO,
  AuditLogDTO,
  AuthUserDTO,
  BookingDTO,
  BookingStatus,
  CustomerProfileDTO,
  PermissionCode,
  PermissionDTO,
  RbacRoleCode,
  RoleDTO,
  SecuritySettingsDTO,
  SessionScope,
  UserNotificationDTO,
};

let inMemoryCsrfToken = '';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!RAW_API_BASE || RAW_API_BASE === '/api') {
    return normalized;
  }
  if (normalized === '/api') {
    return RAW_API_BASE;
  }
  if (normalized.startsWith('/api/')) {
    return `${RAW_API_BASE}${normalized.slice(4)}`;
  }
  return `${RAW_API_BASE}${normalized}`;
}

export function setCsrfToken(token: string) {
  if (token) {
    inMemoryCsrfToken = token;
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: Record<string, unknown>;

  constructor(message: string, status: number, code?: string, data?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function ensureCsrfToken(): Promise<string> {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  const res = await fetch(resolveApiUrl('/api/auth/csrf'), {
    method: 'GET',
    credentials: 'include',
  });
  if (res.ok) {
    const data = (await res.json()) as { csrfToken?: string };
    if (data.csrfToken) {
      inMemoryCsrfToken = data.csrfToken;
      return inMemoryCsrfToken;
    }
  }
  return '';
}

async function apiRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown } = {}
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {};
  const targetUrl = resolveApiUrl(path);

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (method !== 'GET') {
    const token = await ensureCsrfToken();
    if (token) {
      headers['X-CSRF-Token'] = token;
    }
  }

  const res = await fetch(targetUrl, {
    method,
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = {};
  }

  if (typeof parsed.csrfToken === 'string' && parsed.csrfToken) {
    inMemoryCsrfToken = parsed.csrfToken;
  }

  // Automatic single retry if CSRF token rotated on another tab
  if (res.status === 403 && parsed.code === 'CSRF_INVALID' && method !== 'GET') {
    inMemoryCsrfToken = '';
    const refreshed = await ensureCsrfToken();
    const retryRes = await fetch(targetUrl, {
      method,
      credentials: 'include',
      headers: {
        ...headers,
        'X-CSRF-Token': refreshed,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const retryText = await retryRes.text();
    const retryParsed = retryText ? (JSON.parse(retryText) as Record<string, unknown>) : {};
    if (typeof retryParsed.csrfToken === 'string' && retryParsed.csrfToken) {
      inMemoryCsrfToken = retryParsed.csrfToken;
    }
    if (!retryRes.ok) {
      throw new ApiError(
        String(retryParsed.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อ'),
        retryRes.status,
        typeof retryParsed.code === 'string' ? retryParsed.code : undefined,
        retryParsed
      );
    }
    return retryParsed as T;
  }

  if (!res.ok) {
    throw new ApiError(
      String(parsed.error || 'เกิดข้อผิดพลาดในการดำเนินการ'),
      res.status,
      typeof parsed.code === 'string' ? parsed.code : undefined,
      parsed
    );
  }

  return parsed as T;
}

let inflightGetMe: Promise<{
  authenticated: boolean;
  sessionScope: SessionScope | null;
  user: AuthUserDTO | null;
  csrfToken: string;
}> | null = null;

export const authApi = {
  getMe: () => {
    if (inflightGetMe) return inflightGetMe;
    inflightGetMe = apiRequest<{
      authenticated: boolean;
      sessionScope: SessionScope | null;
      user: AuthUserDTO | null;
      csrfToken: string;
    }>('/api/auth/me').finally(() => {
      inflightGetMe = null;
    });
    return inflightGetMe;
  },

  getBootstrapStatus: () =>
    apiRequest<{ needsSetup: boolean; requiresSecret: boolean; superAdminCount: number }>(
      '/api/auth/bootstrap/status'
    ),

  bootstrapSuperAdmin: (payload: {
    setupSecret?: string;
    username: string;
    email: string;
    fullName: string;
    password: string;
  }) =>
    apiRequest<{ message: string; user: AuthUserDTO; csrfToken: string }>(
      '/api/auth/bootstrap/super-admin',
      { method: 'POST', body: payload }
    ),

  registerCustomer: (payload: {
    username: string;
    email: string;
    fullName: string;
    phone?: string;
    password: string;
  }) =>
    apiRequest<{
      message: string;
      user: AuthUserDTO;
      csrfToken: string;
      verificationTokenPreview?: string;
    }>('/api/auth/register', { method: 'POST', body: payload }),

  loginCustomer: (payload: { identifier: string; password: string }) =>
    apiRequest<{ message: string; user: AuthUserDTO; sessionScope: SessionScope; csrfToken: string }>(
      '/api/auth/login',
      { method: 'POST', body: payload }
    ),

  loginAdmin: (payload: { identifier: string; password: string; totpCode?: string }) =>
    apiRequest<{
      message?: string;
      requiresTwoFactor?: boolean;
      user?: AuthUserDTO;
      sessionScope?: SessionScope;
      csrfToken?: string;
    }>('/api/auth/admin/login', { method: 'POST', body: payload }),

  logout: () => apiRequest<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  verifyEmail: (token: string) =>
    apiRequest<{ message: string; user: AuthUserDTO | null }>('/api/auth/verify-email', {
      method: 'POST',
      body: { token },
    }),

  resendVerification: () =>
    apiRequest<{ message: string; verificationTokenPreview?: string }>(
      '/api/auth/resend-verification',
      { method: 'POST' }
    ),

  forgotPassword: (identifier: string) =>
    apiRequest<{ message: string; resetTokenPreview?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: { identifier },
    }),

  resetPassword: (token: string, newPassword: string) =>
    apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword },
    }),

  // Customer Portal
  getCustomerDashboard: () =>
    apiRequest<{
      user: AuthUserDTO;
      profile: CustomerProfileDTO | null;
      bookings: BookingDTO[];
      notifications: UserNotificationDTO[];
      unreadCount: number;
      onlineOrderingEnabled: boolean;
      requireEmailVerificationForBooking: boolean;
    }>('/api/customer/dashboard'),

  updateCustomerProfile: (payload: {
    fullName?: string;
    phone?: string;
    avatarUrl?: string;
    birthdate?: string;
    favoriteZone?: string;
    promoOptIn?: boolean;
  }) =>
    apiRequest<{ message: string; user: AuthUserDTO }>('/api/customer/profile', {
      method: 'PATCH',
      body: payload,
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ message: string; user: AuthUserDTO; csrfToken: string }>(
      '/api/customer/change-password',
      { method: 'POST', body: { currentPassword, newPassword } }
    ),

  getCustomerBookings: () => apiRequest<{ bookings: BookingDTO[] }>('/api/customer/bookings'),

  createBooking: (payload: {
    guestName: string;
    phone: string;
    bookingDate: string;
    bookingTime: string;
    partySize: number;
    zonePreference: string;
    estimatedBudget?: number;
    specialRequests?: string;
  }) =>
    apiRequest<{ message: string; booking: BookingDTO }>('/api/customer/bookings', {
      method: 'POST',
      body: payload,
    }),

  cancelBooking: (bookingId: string) =>
    apiRequest<{ message: string }>(`/api/customer/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'PATCH',
    }),

  markNotificationRead: (notifId: string) =>
    apiRequest<{ ok: boolean }>(`/api/customer/notifications/${encodeURIComponent(notifId)}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    apiRequest<{ message: string }>('/api/customer/notifications/read-all', { method: 'POST' }),

  // Admin & RBAC
  getAdminDashboard: () => apiRequest<AdminDashboardStatsDTO>('/api/admin/dashboard'),

  getAdminUsers: (params: { search?: string; role?: string; status?: string; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.role) qs.set('role', params.role);
    if (params.status) qs.set('status', params.status);
    if (params.page) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('pageSize', String(params.pageSize));
    return apiRequest<{
      users: AdminUserListItemDTO[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    }>(`/api/admin/users?${qs.toString()}`);
  },

  createAdminUser: (payload: {
    username: string;
    email: string;
    fullName: string;
    password: string;
    roleCode: RbacRoleCode;
    mustChangePassword?: boolean;
  }) =>
    apiRequest<{ message: string; user: AuthUserDTO }>('/api/admin/users', {
      method: 'POST',
      body: payload,
    }),

  updateAdminUser: (
    userId: string,
    payload: {
      fullName?: string;
      email?: string;
      status?: AccountStatus;
      roleCode?: RbacRoleCode;
      membershipPoints?: number;
      emailVerified?: boolean;
    }
  ) =>
    apiRequest<{ message: string; user: AuthUserDTO }>(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      { method: 'PATCH', body: payload }
    ),

  adminResetUserPassword: (userId: string) =>
    apiRequest<{ message: string; resetToken: string; resetPath: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/reset-password`,
      { method: 'POST' }
    ),

  getAdminUserActivity: (userId: string) =>
    apiRequest<{
      user: AuthUserDTO;
      activeSessions: number;
      logs: AuditLogDTO[];
      bookings: BookingDTO[];
    }>(`/api/admin/users/${encodeURIComponent(userId)}/activity`),

  getAdminRoles: () =>
    apiRequest<{ roles: RoleDTO[]; permissions: PermissionDTO[] }>('/api/admin/roles'),

  updateAdminRole: (roleId: string, payload: { name: string; description: string }) =>
    apiRequest<{ message: string }>(`/api/admin/roles/${encodeURIComponent(roleId)}`, {
      method: 'PATCH',
      body: payload,
    }),

  updatePermissionMatrix: (roleId: string, permissions: PermissionCode[]) =>
    apiRequest<{ message: string }>('/api/admin/permissions/matrix', {
      method: 'PUT',
      body: { roleId, permissions },
    }),

  getAdminBookings: (status = 'all') =>
    apiRequest<{ bookings: BookingDTO[] }>(
      `/api/admin/bookings?status=${encodeURIComponent(status)}`
    ),

  updateAdminBookingStatus: (bookingId: string, status: BookingStatus) =>
    apiRequest<{ message: string }>(`/api/admin/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      body: { status },
    }),

  getAdminSettings: () => apiRequest<{ settings: SecuritySettingsDTO }>('/api/admin/settings'),

  updateAdminSettings: (payload: Partial<SecuritySettingsDTO>) =>
    apiRequest<{ message: string; settings: SecuritySettingsDTO }>('/api/admin/settings', {
      method: 'PATCH',
      body: payload,
    }),

  setupAdmin2FA: () =>
    apiRequest<{ secret: string; otpauthUri: string }>('/api/admin/2fa/setup', { method: 'POST' }),

  enableAdmin2FA: (code: string) =>
    apiRequest<{ message: string }>('/api/admin/2fa/enable', { method: 'POST', body: { code } }),

  disableAdmin2FA: (password: string) =>
    apiRequest<{ message: string }>('/api/admin/2fa/disable', {
      method: 'POST',
      body: { password },
    }),

  getAdminAuditLogs: (params: { search?: string; severity?: string; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.severity) qs.set('severity', params.severity);
    if (params.page) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('pageSize', String(params.pageSize));
    return apiRequest<{
      logs: AuditLogDTO[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    }>(`/api/admin/audit-logs?${qs.toString()}`);
  },
};
