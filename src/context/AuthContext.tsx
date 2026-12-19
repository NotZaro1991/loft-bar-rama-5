import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, logFirestoreError, OperationType } from '../firebase';
import { BOOTSTRAPPED_OWNER_EMAIL, UserAccountDoc, UserRole } from '../types/catalog';
import { ActorInfo } from '../services/firestoreCatalog';

const ATTEMPTS_KEY = 'loftbar_login_attempts_v1';
const LOCK_DURATION_MS = 120_000;

interface LoginLockState {
  failedCount: number;
  lockedUntilMs: number;
}

function readLockState(): LoginLockState {
  try {
    const raw = window.localStorage.getItem(ATTEMPTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LoginLockState;
      if (typeof parsed.failedCount === 'number' && typeof parsed.lockedUntilMs === 'number') {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { failedCount: 0, lockedUntilMs: 0 };
}

function saveLockState(state: LoginLockState): void {
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function resolveLoginIdToEmail(loginId: string): string {
  const trimmed = loginId.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  return `${trimmed.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@loftbar.local`;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  account: UserAccountDoc | null;
  role: UserRole | null;
  actor: ActorInfo | null;
  isAuthorizedStaff: boolean;
  isManagerOrAbove: boolean;
  isAdminOrOwner: boolean;
  isOwner: boolean;
  failedAttempts: number;
  lockRemainingSec: number;
  signInWithGoogle: () => Promise<void>;
  signInWithIdPassword: (loginId: string, password: string, maxAttempts?: number) => Promise<void>;
  logout: () => Promise<void>;
  sendResetPassword: (loginIdOrEmail: string) => Promise<void>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccountDoc | null>(null);
  const [lockState, setLockState] = useState<LoginLockState>(readLockState);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (lockState.lockedUntilMs <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockState.lockedUntilMs) {
        const reset = { failedCount: 0, lockedUntilMs: 0 };
        setLockState(reset);
        saveLockState(reset);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockState.lockedUntilMs]);

  const loadUserAccount = useCallback(async (user: User | null) => {
    if (!user) {
      setAccount(null);
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    const isBootstrapped =
      user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL;

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as UserAccountDoc;
        if (isBootstrapped && data.role !== 'OWNER') {
          setAccount({ ...data, role: 'OWNER', isActive: true });
        } else {
          setAccount(data);
        }
        return;
      }

      if (isBootstrapped) {
        const username = (user.email ?? 'owner').split('@')[0].slice(0, 64);
        const newOwnerPayload = {
          uid: user.uid,
          username,
          email: user.email ?? BOOTSTRAPPED_OWNER_EMAIL,
          displayName: user.displayName || 'LOFT BAR Owner',
          role: 'OWNER' as UserRole,
          isActive: true,
          staffCanEditStock: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        };
        await setDoc(userRef, newOwnerPayload);
        setAccount({
          ...newOwnerPayload,
          createdAt: null,
          updatedAt: null,
        });
        return;
      }

      setAccount(null);
    } catch (error) {
      // Non-staff signed-in users or offline clients may receive errors when reading /users/{uid}
      if (isBootstrapped) {
        logFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
      setAccount(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        setFirebaseUser(user);
        await loadUserAccount(user);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadUserAccount]);

  const role = useMemo<UserRole | null>(() => {
    if (!firebaseUser) return null;
    if (
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL
    ) {
      return 'OWNER';
    }
    if (account && account.isActive && firebaseUser.emailVerified) {
      return account.role;
    }
    return null;
  }, [firebaseUser, account]);

  const actor = useMemo<ActorInfo | null>(() => {
    if (!firebaseUser || !role) return null;
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? account?.email ?? '',
      displayName: account?.displayName || firebaseUser.displayName || firebaseUser.email || role,
      role,
    };
  }, [firebaseUser, account, role]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const reset = { failedCount: 0, lockedUntilMs: 0 };
    setLockState(reset);
    saveLockState(reset);
    await loadUserAccount(result.user);
  }, [loadUserAccount]);

  const signInWithIdPassword = useCallback(
    async (loginId: string, password: string, maxAttempts = 5) => {
      if (lockState.lockedUntilMs > Date.now()) {
        throw new Error('LOCKED_OUT');
      }
      const email = resolveLoginIdToEmail(loginId);
      if (!email || !password) {
        throw new Error('กรุณากรอกรหัสผู้ใช้และรหัสผ่านให้ครบถ้วน');
      }

      try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const reset = { failedCount: 0, lockedUntilMs: 0 };
        setLockState(reset);
        saveLockState(reset);
        await loadUserAccount(result.user);
      } catch (error) {
        const nextCount = lockState.failedCount + 1;
        const shouldLock = nextCount >= maxAttempts;
        const nextState: LoginLockState = {
          failedCount: nextCount,
          lockedUntilMs: shouldLock ? Date.now() + LOCK_DURATION_MS : 0,
        };
        setLockState(nextState);
        saveLockState(nextState);
        setNowMs(Date.now());
        throw error;
      }
    },
    [lockState, loadUserAccount]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setAccount(null);
  }, []);

  const sendResetPassword = useCallback(async (loginIdOrEmail: string) => {
    const email = resolveLoginIdToEmail(loginIdOrEmail);
    if (!email) {
      throw new Error('กรุณากรอกอีเมลหรือ Login ID');
    }
    await sendPasswordResetEmail(auth, email);
  }, []);

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!auth.currentUser || !auth.currentUser.email) {
        throw new Error('ไม่พบบัญชีผู้ใช้ที่กำลังเข้าสู่ระบบ');
      }
      if (newPassword.length < 6) {
        throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
      }
      const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, newPassword);
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await loadUserAccount(auth.currentUser);
    }
  }, [loadUserAccount]);

  const lockRemainingSec = Math.max(0, Math.ceil((lockState.lockedUntilMs - nowMs) / 1000));

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      firebaseUser,
      account,
      role,
      actor,
      isAuthorizedStaff: role !== null,
      isManagerOrAbove: role === 'OWNER' || role === 'ADMIN' || role === 'MANAGER',
      isAdminOrOwner: role === 'OWNER' || role === 'ADMIN',
      isOwner: role === 'OWNER',
      failedAttempts: lockState.failedCount,
      lockRemainingSec,
      signInWithGoogle,
      signInWithIdPassword,
      logout,
      sendResetPassword,
      changeUserPassword,
      resendVerificationEmail,
      refreshAccount,
    }),
    [
      authReady,
      firebaseUser,
      account,
      role,
      actor,
      lockState.failedCount,
      lockRemainingSec,
      signInWithGoogle,
      signInWithIdPassword,
      logout,
      sendResetPassword,
      changeUserPassword,
      resendVerificationEmail,
      refreshAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
