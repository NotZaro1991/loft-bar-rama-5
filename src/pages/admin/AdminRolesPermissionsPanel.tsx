import React, { useCallback, useEffect, useState } from 'react';
import { Check, Lock, Save, Shield, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  ApiError,
  authApi,
  type PermissionCode,
  type PermissionDTO,
  type RoleDTO,
} from '../../services/authApi';
import { useSessionAuth } from '../../context/SessionAuthContext';

export function AdminRolesPanel() {
  const { hasPermission } = useSessionAuth();
  const canManageRoles = hasPermission('manage_roles');

  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getAdminRoles();
      setRoles(res.roles);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const handleSaveRole = async (roleId: string) => {
    setFeedback(null);
    try {
      const res = await authApi.updateAdminRole(roleId, { name: editName.trim(), description: editDesc.trim() });
      setFeedback({ type: 'ok', text: res.message });
      setEditingId(null);
      await loadRoles();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'ไม่สามารถบันทึกบทบาทได้' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#A56BFF]">
          7-LEVEL ROLE HIERARCHY
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          จัดการบทบาทผู้ใช้งาน (Role Management)
        </h1>
        <p className="mt-1 text-sm text-[#9AA3B8]">
          โครงสร้างบทบาท 7 ระดับตั้งแต่ GUEST จนถึง SUPER_ADMIN ป้องกันการข้ามระดับสิทธิ์ (Privilege Escalation)
        </p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <Card variant="glass" className="p-8 text-sm text-[#9AA3B8]">กำลังโหลดบทบาท...</Card>
        ) : (
          roles.map((r) => {
            const isEditing = editingId === r.id;
            return (
              <Card key={r.id} variant="glass" className="p-5 border-white/[0.08] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#35E8FF]">
                        LV.{r.hierarchyLevel}
                      </span>
                      <span className="font-mono-tabular text-sm font-bold text-[#FF85C8]">
                        {r.code}
                      </span>
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="mt-2 h-9 w-full rounded-lg bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                      />
                    ) : (
                      <h2 className="mt-1 font-display text-lg font-bold text-[#F4F1EA]">{r.name}</h2>
                    )}
                  </div>
                  <span className="font-mono-tabular text-xs text-[#F4C76A] shrink-0">
                    {r.userCount} บัญชี
                  </span>
                </div>

                {isEditing ? (
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full rounded-lg bg-[#080B14] border border-white/15 p-2.5 text-xs text-[#F4F1EA]"
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-[#B7BDCC] leading-relaxed">{r.description}</p>
                )}

                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9AA3B8]">
                    สิทธิ์ที่ได้รับ: <strong className="font-mono-tabular text-[#35D99A]">{r.permissions.length}/9</strong>
                  </span>
                  {canManageRoles && (
                    isEditing ? (
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                          ยกเลิก
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => void handleSaveRole(r.id)}>
                          <Save className="h-3.5 w-3.5" />
                          <span>บันทึก</span>
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(r.id);
                          setEditName(r.name);
                          setEditDesc(r.description);
                        }}
                        className="text-[#35E8FF] hover:underline cursor-pointer"
                      >
                        แก้ไขคำอธิบาย
                      </button>
                    )
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export function AdminPermissionsMatrixPanel() {
  const { hasPermission } = useSessionAuth();
  const canManageRoles = hasPermission('manage_roles');

  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [permissions, setPermissions] = useState<PermissionDTO[]>([]);
  const [draftMatrix, setDraftMatrix] = useState<Record<string, PermissionCode[]>>({});
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getAdminRoles();
      setRoles(res.roles);
      setPermissions(res.permissions);
      const next: Record<string, PermissionCode[]> = {};
      for (const r of res.roles) {
        next[r.id] = [...r.permissions];
      }
      setDraftMatrix(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatrix();
  }, [loadMatrix]);

  const togglePerm = (role: RoleDTO, permCode: PermissionCode) => {
    if (!canManageRoles || role.code === 'SUPER_ADMIN') return;
    setDraftMatrix((prev) => {
      const current = prev[role.id] || [];
      const exists = current.includes(permCode);
      return {
        ...prev,
        [role.id]: exists ? current.filter((p) => p !== permCode) : [...current, permCode],
      };
    });
  };

  const handleSaveRoleRow = async (role: RoleDTO) => {
    setSavingRoleId(role.id);
    setFeedback(null);
    try {
      const res = await authApi.updatePermissionMatrix(role.id, draftMatrix[role.id] || []);
      setFeedback({ type: 'ok', text: res.message });
      await loadMatrix();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถบันทึก Permission Matrix ได้',
      });
    } finally {
      setSavingRoleId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#35E8FF]">
          GRANULAR PERMISSION MATRIX (BACKEND ENFORCED)
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          ตารางกำหนดสิทธิ์ละเอียด (Permission Management)
        </h1>
        <p className="mt-1 text-sm text-[#9AA3B8]">
          ทุก API Endpoint ฝั่ง Backend จะตรวจสอบตาราง role_permissions นี้โดยตรงทุกครั้งก่อนอนุญาตให้ดำเนินการ
        </p>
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

      {!canManageRoles && (
        <div className="rounded-xl border border-[#F4C76A]/35 bg-[#F4C76A]/10 px-4 py-3 text-xs text-[#FCE0A6] flex items-center gap-2">
          <Shield className="h-4 w-4 shrink-0" />
          <span>โหมดอ่านอย่างเดียว (เฉพาะบทบาทที่มีสิทธิ์ manage_roles เช่น SUPER_ADMIN จึงจะแก้ไขตารางสิทธิ์ได้)</span>
        </div>
      )}

      <Card variant="glass" padded={false} className="border-white/[0.08]">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#9AA3B8]">กำลังโหลด Permission Matrix...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[#9AA3B8]">
                <tr>
                  <th className="px-4 py-3.5 sticky left-0 bg-[#0D1220] z-10">บทบาท (Role)</th>
                  {permissions.map((p) => (
                    <th key={p.id} className="px-3 py-3.5 text-center font-mono-tabular whitespace-nowrap">
                      {p.code}
                    </th>
                  ))}
                  {canManageRoles && <th className="px-4 py-3.5 text-right">บันทึก</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {roles.map((role) => {
                  const rowPerms = draftMatrix[role.id] || [];
                  const isSuper = role.code === 'SUPER_ADMIN';
                  const hasChanged =
                    JSON.stringify([...rowPerms].sort()) !== JSON.stringify([...role.permissions].sort());

                  return (
                    <tr key={role.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 sticky left-0 bg-[#0D1220]/95 z-10 whitespace-nowrap">
                        <p className="font-mono-tabular font-bold text-[#F4F1EA]">{role.code}</p>
                        <p className="text-[11px] text-[#7C8499]">Level {role.hierarchyLevel}</p>
                      </td>
                      {permissions.map((p) => {
                        const checked = isSuper || rowPerms.includes(p.code);
                        return (
                          <td key={p.id} className="px-3 py-3.5 text-center">
                            <button
                              type="button"
                              disabled={!canManageRoles || isSuper}
                              onClick={() => togglePerm(role, p.code)}
                              aria-label={`${role.code} ${p.code}`}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-all ${
                                checked
                                  ? isSuper
                                    ? 'bg-[#FF2E93]/25 border-[#FF2E93]/60 text-[#FF85C8] cursor-not-allowed'
                                    : 'bg-[#35D99A]/25 border-[#35D99A] text-[#84F3C8] cursor-pointer'
                                  : 'bg-[#080B14] border-white/15 text-transparent hover:border-white/35 cursor-pointer'
                              }`}
                            >
                              {isSuper ? <Lock className="h-3.5 w-3.5" /> : <Check className="h-4 w-4" />}
                            </button>
                          </td>
                        );
                      })}
                      {canManageRoles && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {isSuper ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#FF85C8]">
                              <ShieldCheck className="h-3.5 w-3.5" /> ล็อกสิทธิ์เต็ม
                            </span>
                          ) : (
                            <Button
                              variant={hasChanged ? 'primary' : 'secondary'}
                              size="sm"
                              disabled={!hasChanged || savingRoleId === role.id}
                              onClick={() => void handleSaveRoleRow(role)}
                            >
                              <span>{savingRoleId === role.id ? '...' : 'บันทึก'}</span>
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
