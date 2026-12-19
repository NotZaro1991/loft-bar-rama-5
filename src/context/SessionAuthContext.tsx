import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, type AuthUserDTO, type PermissionCode, type RbacRoleCode, type SessionScope } from '../services/authApi';
import { ADMIN_PANEL_ROLES } from '../../shared/auth-core/types';

interface SessionAuthContextValue {
  ready: boolean;
  user: AuthUserDTO | null;
  sessionScope: SessionScope | null;
  isAuthenticated: boolean;
  isAdminRole: boolean;
  hasPermission: (perm: PermissionCode) => boolean;
  hasMinRole: (minRole: RbacRoleCode) => boolean;
  refreshSession: () => Promise<AuthUserDTO | null>;
  setSessionUser: (user: AuthUserDTO | null, scope?: SessionScope | null) => void;
  logoutSession: () => Promise<void>;
}

const ROLE_LEVEL: Record<RbacRoleCode, number> = {
  GUEST: 1,
  CUSTOMER: 2,
  STAFF: 3,
  EDITOR: 4,
  MANAGER: 5,
  ADMIN: 6,
  SUPER_ADMIN: 7,
};

const SessionAuthContext = createContext<SessionAuthContextValue | undefined>(undefined);

export function SessionAuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [sessionScope, setSessionScope] = useState<SessionScope | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const res = await authApi.getMe();
      setUser(res.user);
      setSessionScope(res.sessionScope);
      return res.user;
    } catch {
      setUser(null);
      setSessionScope(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setSessionUser = useCallback((nextUser: AuthUserDTO | null, scope?: SessionScope | null) => {
    setUser(nextUser);
    if (scope !== undefined) {
      setSessionScope(scope);
    } else if (!nextUser) {
      setSessionScope(null);
    }
  }, []);

  const logoutSession = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setSessionScope(null);
    }
  }, []);

  const isAdminRole = useMemo(
    () => Boolean(user && (ADMIN_PANEL_ROLES as readonly string[]).includes(user.role)),
    [user]
  );

  const hasPermission = useCallback(
    (perm: PermissionCode) => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;
      return user.permissions.includes(perm);
    },
    [user]
  );

  const hasMinRole = useCallback(
    (minRole: RbacRoleCode) => {
      if (!user) return false;
      return (ROLE_LEVEL[user.role] || 0) >= ROLE_LEVEL[minRole];
    },
    [user]
  );

  const value = useMemo<SessionAuthContextValue>(
    () => ({
      ready,
      user,
      sessionScope,
      isAuthenticated: Boolean(user),
      isAdminRole,
      hasPermission,
      hasMinRole,
      refreshSession,
      setSessionUser,
      logoutSession,
    }),
    [ready, user, sessionScope, isAdminRole, hasPermission, hasMinRole, refreshSession, setSessionUser, logoutSession]
  );

  return <SessionAuthContext.Provider value={value}>{children}</SessionAuthContext.Provider>;
}

export function useSessionAuth(): SessionAuthContextValue {
  const ctx = useContext(SessionAuthContext);
  if (!ctx) {
    throw new Error('useSessionAuth must be used within a SessionAuthProvider');
  }
  return ctx;
}
