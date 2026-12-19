import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  KeyRound,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  ApiError,
  authApi,
  type AccountStatus,
  type AdminUserListItemDTO,
  type AuditLogDTO,
  type BookingDTO,
  type RbacRoleCode,
} from '../../services/authApi';
import { useSessionAuth } from '../../context/SessionAuthContext';

const ALL_ROLES: RbacRoleCode[] = [
  'GUEST',
  'CUSTOMER',
  'STAFF',
  'EDITOR',
  'MANAGER',
  'ADMIN',
  'SUPER_ADMIN',
];

export function AdminRbacUsersPanel() {
  const { user: currentUser, hasPermission } = useSessionAuth();
  const canManageUsers = hasPermission('manage_users');

  const [users, setUsers] = useState<AdminUserListItemDTO[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create User Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<RbacRoleCode>('STAFF');

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<AdminUserListItemDTO | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<RbacRoleCode>('CUSTOMER');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [editPoints, setEditPoints] = useState(0);

  // Reset Password Result Modal
  const [resetResult, setResetResult] = useState<{ username: string; token: string; path: string } | null>(null);

  // User Activity Drawer/Modal
  const [activityModal, setActivityModal] = useState<{
    username: string;
    activeSessions: number;
    logs: AuditLogDTO[];
    bookings: BookingDTO[];
  } | null>(null);

  const loadUsers = useCallback(async () => {
    if (!canManageUsers) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.getAdminUsers({
        search: search.trim() || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        page,
        pageSize: 10,
      });
      setUsers(res.users);
      setTotalPages(res.pagination.totalPages);
      setTotalUsers(res.pagination.total);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถโหลดรายชื่อสมาชิกได้',
      });
    } finally {
      setLoading(false);
    }
  }, [canManageUsers, search, roleFilter, statusFilter, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await authApi.createAdminUser({
        username: newUsername.trim(),
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        roleCode: newRole,
        mustChangePassword: true,
      });
      setFeedback({ type: 'ok', text: res.message });
      setCreateOpen(false);
      setNewUsername('');
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถสร้างบัญชีผู้ใช้ได้',
      });
    }
  };

  const openEditModal = (u: AdminUserListItemDTO) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditStatus(u.status);
    setEditPoints(u.membershipPoints);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setFeedback(null);
    try {
      const res = await authApi.updateAdminUser(editingUser.id, {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        roleCode: editRole,
        status: editStatus,
        membershipPoints: editPoints,
      });
      setFeedback({ type: 'ok', text: res.message });
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถบันทึกการแก้ไขได้',
      });
    }
  };

  const handleToggleSuspend = async (u: AdminUserListItemDTO) => {
    setFeedback(null);
    const nextStatus: AccountStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await authApi.updateAdminUser(u.id, { status: nextStatus });
      setFeedback({ type: 'ok', text: `${res.message} (@${u.username} → ${nextStatus})` });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถเปลี่ยนสถานะบัญชีได้',
      });
    }
  };

  const handleResetPassword = async (u: AdminUserListItemDTO) => {
    setFeedback(null);
    try {
      const res = await authApi.adminResetUserPassword(u.id);
      setResetResult({ username: u.username, token: res.resetToken, path: res.resetPath });
      setFeedback({ type: 'ok', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถสร้างรหัสรีเซ็ตรหัสผ่านได้',
      });
    }
  };

  const handleViewActivity = async (u: AdminUserListItemDTO) => {
    try {
      const res = await authApi.getAdminUserActivity(u.id);
      setActivityModal({
        username: u.username,
        activeSessions: res.activeSessions,
        logs: res.logs,
        bookings: res.bookings,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถโหลดประวัติการใช้งานได้',
      });
    }
  };

  if (!canManageUsers) {
    return (
      <Card variant="glass" className="p-8 border-[#FF5577]/35 flex items-center gap-3 text-sm text-[#FFB5C4]">
        <ShieldAlert className="h-5 w-5 shrink-0" />
        <span>บัญชีของคุณไม่มีสิทธิ์ manage_users สำหรับจัดการสมาชิก</span>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#FF85C8]">
            USER MANAGEMENT &amp; RBAC ASSIGNMENT
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            จัดการสมาชิกและบัญชีผู้ใช้งาน ({totalUsers})
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B8]">
            ค้นหา กรองตามบทบาท ระงับ/เปิดใช้งาน กำหนดสิทธิ์ 7 ระดับ รีเซ็ตรหัสผ่านอย่างปลอดภัย และตรวจสอบประวัติ
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => setCreateOpen((prev) => !prev)}>
          <UserPlus className="h-4 w-4" />
          <span>สร้างบัญชีใหม่</span>
        </Button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
              : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Create User Form */}
      {createOpen && (
        <Card variant="glass" className="p-6 border-[#35E8FF]/40">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="font-display text-base font-bold text-[#F4F1EA]">
              สร้างบัญชีทีมงาน / สมาชิกใหม่ (บังคับเปลี่ยนรหัสผ่านเมื่อล็อกอินครั้งแรก)
            </h2>
            <button type="button" onClick={() => setCreateOpen(false)} className="text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer">
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleCreateUser} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              minLength={3}
              placeholder="Username *"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="h-11 rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
            <input
              type="text"
              required
              placeholder="ชื่อ-นามสกุล *"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              className="h-11 rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
            <input
              type="email"
              required
              placeholder="Email *"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="h-11 rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="รหัสผ่านชั่วคราว (8+ ตัว + ตัวเลข) *"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as RbacRoleCode)}
              className="h-11 rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            >
              {ALL_ROLES.filter((r) => r !== 'GUEST').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto">
                บันทึกบัญชีใหม่
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ค้นหา User ID, Username, ชื่อ-นามสกุล หรือ Email..."
            className="h-11 w-full rounded-xl bg-[#141A27] border border-white/12 pl-10 pr-4 text-sm text-[#F4F1EA]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="h-11 sm:w-44 rounded-xl bg-[#141A27] border border-white/12 px-3 text-sm text-[#F4F1EA]"
        >
          <option value="ALL">ทุกบทบาท (7 Roles)</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-11 sm:w-40 rounded-xl bg-[#141A27] border border-white/12 px-3 text-sm text-[#F4F1EA]"
        >
          <option value="all">ทุกสถานะ</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="locked">Locked</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {/* Users Data Table */}
      <Card variant="glass" padded={false} className="border-white/[0.08]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[#9AA3B8]">
              <tr>
                <th className="px-4 py-3.5">User ID / Username</th>
                <th className="px-4 py-3.5">ชื่อ-นามสกุล / Email</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">วันที่สมัคร</th>
                <th className="px-4 py-3.5">เข้าใช้ล่าสุด</th>
                <th className="px-4 py-3.5">สถานะ</th>
                <th className="px-4 py-3.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#9AA3B8]">
                    กำลังโหลดข้อมูลสมาชิก...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#9AA3B8]">
                    ไม่พบบัญชีผู้ใช้ที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 font-mono-tabular whitespace-nowrap">
                      <p className="font-semibold text-[#35E8FF]">@{u.username}</p>
                      <p className="text-[10px] text-[#7C8499]">{u.id}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F4F1EA]">{u.fullName}</p>
                      <p className="text-[#9AA3B8]">
                        {u.email}{' '}
                        {u.emailVerified && <CheckCircle2 className="inline h-3 w-3 text-[#35D99A]" />}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular font-semibold whitespace-nowrap">
                      <span
                        className={
                          u.role === 'SUPER_ADMIN'
                            ? 'text-[#FF85C8]'
                            : u.role === 'ADMIN'
                              ? 'text-[#35E8FF]'
                              : u.role === 'MANAGER'
                                ? 'text-[#F4C76A]'
                                : 'text-[#CFAFFF]'
                        }
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-[#9AA3B8] whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString('th-TH')}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-[#9AA3B8] whitespace-nowrap">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString('th-TH', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : 'ยังไม่เคยเข้าใช้'}
                    </td>
                    <td className="px-4 py-3.5 font-semibold whitespace-nowrap">
                      {u.status === 'active' ? (
                        <span className="text-[#35D99A]">Active</span>
                      ) : u.status === 'suspended' ? (
                        <span className="text-[#FF5577]">Suspended</span>
                      ) : (
                        <span className="text-[#F4C76A]">{u.status}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="แก้ไข / กำหนดบทบาท"
                          className="p-1.5 rounded-lg bg-white/[0.05] text-[#D7DDF0] hover:text-[#35E8FF] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleViewActivity(u)}
                          title="ดูประวัติการใช้งาน"
                          className="p-1.5 rounded-lg bg-white/[0.05] text-[#D7DDF0] hover:text-[#CFAFFF] cursor-pointer"
                        >
                          <Activity className="h-3.5 w-3.5" />
                        </button>
                        {u.id !== currentUser?.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleResetPassword(u)}
                              title="ออกรหัสรีเซ็ตรหัสผ่าน"
                              className="p-1.5 rounded-lg bg-white/[0.05] text-[#D7DDF0] hover:text-[#F4C76A] cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleSuspend(u)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                u.status === 'active'
                                  ? 'bg-[#FF5577]/15 text-[#FF9EB2] hover:bg-[#FF5577]/25'
                                  : 'bg-[#35D99A]/15 text-[#84F3C8] hover:bg-[#35D99A]/25'
                              }`}
                            >
                              {u.status === 'active' ? 'ระงับ' : 'เปิดใช้'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="border-t border-white/[0.08] px-5 py-3.5 flex items-center justify-between text-xs text-[#9AA3B8]">
          <span className="font-mono-tabular">
            หน้า {page} / {totalPages} (ทั้งหมด {totalUsers} บัญชี)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Edit User & Assign Role Modal */}
      {editingUser && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Card variant="glass" className="max-w-lg w-full p-6 border-[#35E8FF]/45 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                แก้ไขสมาชิก @{editingUser.username}
              </h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">ชื่อ-นามสกุล</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">กำหนดบทบาท (Role)</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as RbacRoleCode)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">สถานะบัญชี</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="locked">Locked</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#D7DDF0] mb-1">แต้มสะสมสมาชิก (Points)</label>
                  <input
                    type="number"
                    min={0}
                    value={editPoints}
                    onChange={(e) => setEditPoints(Number(e.target.value) || 0)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditingUser(null)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  บันทึกการเปลี่ยนแปลง
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Secure Password Reset Token Result Modal */}
      {resetResult && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Card variant="glass" className="max-w-lg w-full p-6 border-[#F4C76A]/45 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F4C76A]">
                One-Time Reset Token (@{resetResult.username})
              </h3>
              <button type="button" onClick={() => setResetResult(null)} className="text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#D7DDF0] leading-relaxed">
              ระบบยกเลิกเซสชันเดิมของบัญชีนี้แล้ว ส่งลิงก์หรือ Token ด้านล่างให้เจ้าของบัญชีเพื่อตั้งรหัสผ่านใหม่ด้วยตนเอง (หมดอายุใน 60 นาที)
            </p>
            <div className="rounded-xl bg-[#080B14] border border-white/10 p-3.5 space-y-2 text-xs">
              <p className="text-[#9AA3B8]">Reset Token:</p>
              <p className="font-mono-tabular text-[#35E8FF] break-all">{resetResult.token}</p>
              <p className="text-[#9AA3B8] pt-1">Reset Path:</p>
              <p className="font-mono-tabular text-[#F4C76A] break-all">{resetResult.path}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setResetResult(null)}>
                ปิดหน้าต่าง
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* User Activity History Modal */}
      {activityModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Card variant="glass" className="max-w-2xl w-full p-6 border-[#A56BFF]/45 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                  ประวัติการใช้งาน @{activityModal.username}
                </h3>
                <p className="text-xs text-[#35E8FF]">
                  เซสชันที่กำลังใช้งาน: {activityModal.activeSessions} อุปกรณ์ · ประวัติจองโต๊ะ: {activityModal.bookings.length} รายการ
                </p>
              </div>
              <button type="button" onClick={() => setActivityModal(null)} className="text-[#9AA3B8] hover:text-[#F4F1EA] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {activityModal.logs.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#9AA3B8]">ยังไม่มีประวัติกิจกรรม</p>
              ) : (
                activityModal.logs.map((log) => (
                  <div key={log.id} className="rounded-xl bg-[#080B14]/80 border border-white/[0.06] p-3 text-xs flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono-tabular font-semibold text-[#35E8FF]">{log.action}</p>
                      <p className="text-[#B7BDCC] mt-0.5">
                        Resource: {log.resourceType} · IP: {log.ipAddress || '-'}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#7C8499] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
