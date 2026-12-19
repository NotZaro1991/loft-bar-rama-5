// Shared Auth, RBAC & D1 Database Types (Runtime-agnostic: Cloudflare Workers + Node.js)

export type RbacRoleCode =
  | 'GUEST'
  | 'CUSTOMER'
  | 'STAFF'
  | 'EDITOR'
  | 'MANAGER'
  | 'ADMIN'
  | 'SUPER_ADMIN';

export type PermissionCode =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'manage_users'
  | 'manage_roles'
  | 'manage_settings';

export type AccountStatus = 'active' | 'suspended' | 'locked' | 'pending';
export type SessionScope = 'customer' | 'admin';
export type MembershipTier = 'NEON_MEMBER' | 'VIP_SILVER' | 'VIP_GOLD' | 'VIP_PLATINUM';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export const ADMIN_PANEL_ROLES: readonly RbacRoleCode[] = [
  'STAFF',
  'EDITOR',
  'MANAGER',
  'ADMIN',
  'SUPER_ADMIN',
] as const;

export const ROLE_HIERARCHY_RANK: Record<RbacRoleCode, number> = {
  GUEST: 1,
  CUSTOMER: 2,
  STAFF: 3,
  EDITOR: 4,
  MANAGER: 5,
  ADMIN: 6,
  SUPER_ADMIN: 7,
};

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1LikeDatabase {
  prepare(query: string): D1PreparedStatementLike;
  exec?(query: string): Promise<unknown>;
}

export interface AuthEnvConfig {
  SUPER_ADMIN_SETUP_SECRET?: string;
  ALLOWED_ORIGIN?: string;
  ENVIRONMENT?: string;
}

export interface AuthUserDTO {
  id: string;
  username: string;
  email: string;
  fullName: string;
  status: AccountStatus;
  emailVerified: boolean;
  mustChangePassword: boolean;
  totpEnabled: boolean;
  role: RbacRoleCode;
  roleName: string;
  hierarchyLevel: number;
  permissions: PermissionCode[];
  lastLoginAt: string | null;
  createdAt: string;
  profile?: CustomerProfileDTO | null;
}

export interface CustomerProfileDTO {
  userId: string;
  phone: string;
  avatarUrl: string;
  birthdate: string;
  favoriteZone: string;
  membershipTier: MembershipTier;
  membershipPoints: number;
  promoOptIn: boolean;
  notes: string;
  updatedAt: string;
}

export interface UserNotificationDTO {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'promotion' | 'booking' | 'security' | 'points' | 'system';
  isRead: boolean;
  actionUrl: string | null;
  createdAt: string;
}

export interface BookingDTO {
  id: string;
  userId: string;
  guestName: string;
  phone: string;
  bookingDate: string;
  bookingTime: string;
  partySize: number;
  zonePreference: string;
  estimatedBudget: number;
  specialRequests: string;
  status: BookingStatus;
  pointsAwarded: number;
  createdAt: string;
  updatedAt: string;
  username?: string;
  email?: string;
}

export interface RoleDTO {
  id: string;
  code: RbacRoleCode;
  name: string;
  description: string;
  hierarchyLevel: number;
  isSystem: boolean;
  userCount: number;
  permissions: PermissionCode[];
}

export interface PermissionDTO {
  id: string;
  code: PermissionCode;
  name: string;
  description: string;
  category: string;
}

export interface AuditLogDTO {
  id: string;
  actorUserId: string | null;
  actorUsername: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  severity: 'info' | 'warning' | 'critical';
  ipAddress: string;
  userAgent: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface AdminUserListItemDTO {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: RbacRoleCode;
  roleName: string;
  hierarchyLevel: number;
  status: AccountStatus;
  emailVerified: boolean;
  totpEnabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  membershipPoints: number;
  membershipTier: MembershipTier;
}

export interface SecuritySettingsDTO {
  max_login_attempts: number;
  lockout_minutes: number;
  customer_session_hours: number;
  admin_session_hours: number;
  require_email_verification_for_booking: boolean;
  require_admin_2fa: boolean;
  online_ordering_enabled: boolean;
  welcome_points: number;
  booking_points: number;
}

export interface AdminDashboardStatsDTO {
  totalMembers: number;
  newMembers7d: number;
  onlineCustomers: number;
  totalAdmins: number;
  totalBookings: number;
  pendingBookings: number;
  securityAlertsCount: number;
  memberGrowth: Array<{ date: string; newMembers: number; bookings: number }>;
  roleDistribution: Array<{ role: string; count: number }>;
  recentActivity: AuditLogDTO[];
  securityAlerts: AuditLogDTO[];
}
