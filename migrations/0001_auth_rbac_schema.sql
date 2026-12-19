-- ============================================================================
-- LOFT BAR RAMA 5 — Authentication, User Management & 7-Level RBAC Schema
-- Target: Cloudflare D1 (SQLite) & Local Node SQLite (100% compatible)
-- Non-destructive idempotent migration (CREATE TABLE IF NOT EXISTS / INSERT OR IGNORE)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'locked', 'pending')),
  email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0, 1)),
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  totp_secret TEXT,
  totp_enabled INTEGER NOT NULL DEFAULT 0 CHECK (totp_enabled IN (0, 1)),
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  last_login_ip TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

-- 2. ROLES (7-Level Hierarchy)
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('GUEST', 'CUSTOMER', 'STAFF', 'EDITOR', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  hierarchy_level INTEGER NOT NULL UNIQUE,
  is_system INTEGER NOT NULL DEFAULT 1 CHECK (is_system IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);
CREATE INDEX IF NOT EXISTS idx_roles_level ON roles(hierarchy_level);

-- 3. PERMISSIONS (9 Granular Actions)
CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN (
    'view', 'create', 'edit', 'delete', 'approve', 'export',
    'manage_users', 'manage_roles', 'manage_settings'
  )),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_permissions_code ON permissions(code);

-- 4. ROLE_PERMISSIONS (Permission Matrix)
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TEXT NOT NULL,
  permission_id TEXT NOT NULL,
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  granted_by TEXT,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_perm ON role_permissions(permission_id);

-- 5. USER_ROLES (Role Assignments)
CREATE TABLE IF NOT EXISTS user_roles (
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  assigned_by TEXT,
  assigned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role_id);

-- 6. SESSIONS (Server-Side Secure HTTP-Only Sessions with Rotation & Expiration)
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'customer' CHECK (scope IN ('customer', 'admin')),
  ip_address TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_active ON sessions(revoked_at, expires_at);

-- 7. EMAIL_VERIFICATION_TOKENS
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_email_verify_token_hash ON email_verification_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_email_verify_user ON email_verification_tokens(user_id);

-- 8. PASSWORD_RESET_TOKENS
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  requested_by TEXT,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_token_hash ON password_reset_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_pwd_reset_user ON password_reset_tokens(user_id);

-- 9. LOGIN_ATTEMPTS (Rate Limiting & Lockout Telemetry)
CREATE TABLE IF NOT EXISTS login_attempts (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  ip_address TEXT NOT NULL DEFAULT '',
  scope TEXT NOT NULL DEFAULT 'customer' CHECK (scope IN ('customer', 'admin')),
  success INTEGER NOT NULL DEFAULT 0 CHECK (success IN (0, 1)),
  failure_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_identifier_time ON login_attempts(identifier, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip_time ON login_attempts(ip_address, created_at DESC);

-- 10. AUDIT_LOGS (Immutable Security & Admin Activity Trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT,
  actor_username TEXT NOT NULL DEFAULT 'system',
  actor_role TEXT NOT NULL DEFAULT 'GUEST',
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  ip_address TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs(severity);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- 11. USER_NOTIFICATIONS (Promotions, Booking Updates & Account Alerts)
CREATE TABLE IF NOT EXISTS user_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'promotion' CHECK (category IN ('promotion', 'booking', 'security', 'points', 'system')),
  is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  action_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON user_notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifications_unread ON user_notifications(user_id, is_read);

-- 12. CUSTOMER_PROFILES (Extended Member Info, Avatar & Loyalty Points)
CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id TEXT PRIMARY KEY,
  phone TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  birthdate TEXT NOT NULL DEFAULT '',
  favorite_zone TEXT NOT NULL DEFAULT 'Camping Courtyard',
  membership_tier TEXT NOT NULL DEFAULT 'NEON_MEMBER' CHECK (membership_tier IN ('NEON_MEMBER', 'VIP_SILVER', 'VIP_GOLD', 'VIP_PLATINUM')),
  membership_points INTEGER NOT NULL DEFAULT 100 CHECK (membership_points >= 0),
  promo_opt_in INTEGER NOT NULL DEFAULT 1 CHECK (promo_opt_in IN (0, 1)),
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 13. TABLE BOOKINGS (Integrated Customer Table Reservations & Order History Foundation)
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  booking_date TEXT NOT NULL,
  booking_time TEXT NOT NULL,
  party_size INTEGER NOT NULL DEFAULT 2 CHECK (party_size >= 1 AND party_size <= 60),
  zone_preference TEXT NOT NULL DEFAULT 'Camping Courtyard',
  estimated_budget INTEGER NOT NULL DEFAULT 0,
  special_requests TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  points_awarded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- 14. SYSTEM SECURITY SETTINGS (Key-Value Policy Store)
CREATE TABLE IF NOT EXISTS system_security_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================================================
-- IDEMPOTENT SEED DATA: 7 ROLES, 9 PERMISSIONS, DEFAULT RBAC MATRIX & POLICIES
-- ============================================================================

INSERT OR IGNORE INTO roles (id, code, name, description, hierarchy_level, is_system) VALUES
  ('role_guest', 'GUEST', 'Guest', 'อ่านข้อมูลสาธารณะบนเว็บไซต์ (เมนู โปรโมชั่น แกลเลอรี และคำนวณงบ)', 1, 1),
  ('role_customer', 'CUSTOMER', 'Customer', 'สมาชิกทั่วไป จัดการบัญชีตัวเอง จองโต๊ะ ดูประวัติและแต้มสะสม', 2, 1),
  ('role_staff', 'STAFF', 'Staff', 'พนักงานหน้าร้าน ดูรายการและจัดการงานตามที่ได้รับมอบหมาย', 3, 1),
  ('role_editor', 'EDITOR', 'Editor', 'ผู้ดูแลเนื้อหา จัดการเมนูอาหาร รูปภาพ และข่าวสารโปรโมชั่น', 4, 1),
  ('role_manager', 'MANAGER', 'Manager', 'ผู้จัดการร้าน จัดการลูกค้า การจองโต๊ะ โปรโมชั่น และอนุมัติรายการ', 5, 1),
  ('role_admin', 'ADMIN', 'Admin', 'ผู้ดูแลระบบ จัดการสมาชิก รายงาน และสิทธิ์ตามที่ได้รับมอบหมาย', 6, 1),
  ('role_super_admin', 'SUPER_ADMIN', 'Super Admin', 'ผู้ควบคุมระบบสูงสุด จัดการทุกบทบาท สิทธิ์ การตั้งค่าความปลอดภัย และ Audit Logs', 7, 1);

INSERT OR IGNORE INTO permissions (id, code, name, description, category) VALUES
  ('perm_view', 'view', 'View', 'เปิดดูข้อมูลแดชบอร์ด รายงาน รายการจอง และข้อมูลระบบ', 'core'),
  ('perm_create', 'create', 'Create', 'สร้างรายการใหม่ เช่น เมนู โปรโมชั่น การจอง หรือประกาศ', 'core'),
  ('perm_edit', 'edit', 'Edit', 'แก้ไขข้อมูลเมนู เนื้อหา โปรโมชั่น และข้อมูลรายการ', 'core'),
  ('perm_delete', 'delete', 'Delete', 'ลบรายการข้อมูลที่ไม่ใช้งานในระบบ', 'core'),
  ('perm_approve', 'approve', 'Approve', 'อนุมัติการจองโต๊ะ โปรโมชั่น และรายการคำขอสำคัญ', 'operations'),
  ('perm_export', 'export', 'Export', 'ส่งออกรายงานข้อมูลสมาชิก การจอง และ Audit Logs', 'operations'),
  ('perm_manage_users', 'manage_users', 'Manage Users', 'จัดการบัญชีสมาชิก แก้ไข ระงับ เปิดใช้งาน และรีเซ็ตรหัสผ่าน', 'governance'),
  ('perm_manage_roles', 'manage_roles', 'Manage Roles', 'กำหนดบทบาทและปรับตาราง Permission Matrix ระดับระบบ', 'governance'),
  ('perm_manage_settings', 'manage_settings', 'Manage Settings', 'ตั้งค่าความปลอดภัย อัตราการล็อกอิน และนโยบายระบบหลัก', 'governance');

-- Default Role-Permission Matrix
-- GUEST: view
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_guest', 'perm_view');

-- CUSTOMER: view, create (own bookings), edit (own profile)
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_customer', 'perm_view'),
  ('role_customer', 'perm_create'),
  ('role_customer', 'perm_edit');

-- STAFF: view, create, edit
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_staff', 'perm_view'),
  ('role_staff', 'perm_create'),
  ('role_staff', 'perm_edit');

-- EDITOR: view, create, edit, delete
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_editor', 'perm_view'),
  ('role_editor', 'perm_create'),
  ('role_editor', 'perm_edit'),
  ('role_editor', 'perm_delete');

-- MANAGER: view, create, edit, delete, approve, export
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_manager', 'perm_view'),
  ('role_manager', 'perm_create'),
  ('role_manager', 'perm_edit'),
  ('role_manager', 'perm_delete'),
  ('role_manager', 'perm_approve'),
  ('role_manager', 'perm_export');

-- ADMIN: view, create, edit, delete, approve, export, manage_users
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_admin', 'perm_view'),
  ('role_admin', 'perm_create'),
  ('role_admin', 'perm_edit'),
  ('role_admin', 'perm_delete'),
  ('role_admin', 'perm_approve'),
  ('role_admin', 'perm_export'),
  ('role_admin', 'perm_manage_users');

-- SUPER_ADMIN: ALL 9 PERMISSIONS
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_super_admin', 'perm_view'),
  ('role_super_admin', 'perm_create'),
  ('role_super_admin', 'perm_edit'),
  ('role_super_admin', 'perm_delete'),
  ('role_super_admin', 'perm_approve'),
  ('role_super_admin', 'perm_export'),
  ('role_super_admin', 'perm_manage_users'),
  ('role_super_admin', 'perm_manage_roles'),
  ('role_super_admin', 'perm_manage_settings');

-- Default Security Policies
INSERT OR IGNORE INTO system_security_settings (key, value) VALUES
  ('max_login_attempts', '5'),
  ('lockout_minutes', '15'),
  ('customer_session_hours', '168'),
  ('admin_session_hours', '12'),
  ('require_email_verification_for_booking', '0'),
  ('require_admin_2fa', '0'),
  ('online_ordering_enabled', '0'),
  ('welcome_points', '100'),
  ('booking_points', '50');
