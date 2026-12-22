// Client API helper for LOFT BAR RAMA 5 Menu Image Design & Upload Studio
// Automatically sends both D1 RBAC session cookie + X-CSRF-Token AND Firebase Bearer ID Token (when available).

import type { User } from 'firebase/auth';
import type {
  CategoryFolderSpec,
  MenuImagePromptAnalysis,
} from '../../shared/menu-images/promptBuilder';
import { resolveApiUrl } from './authApi';

export interface MenuImageManifestItem {
  productId: string;
  categoryId: string;
  categorySlug: string;
  filename: string;
  imageUrl: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  sha256: string;
  source: 'custom_uploaded' | 'ai_generated';
  updatedAt: string;
  updatedBy: string;
}

export interface MenuImageStatusResponse {
  ok: boolean;
  aiImageGenerationAvailable: boolean;
  aiImageGenerationNotice: string;
  activeGenerationProductId: string | null;
  totalStoredImages: number;
  duplicateHashGroups: Array<{ sha256: string; productIds: string[] }>;
  categories: CategoryFolderSpec[];
  items: Record<string, MenuImageManifestItem>;
  updatedAt: string;
}

export interface MenuImageUploadResponse {
  ok: boolean;
  record?: MenuImageManifestItem;
  duplicateProductIds?: string[];
  warning?: string | null;
  error?: string;
  code?: string;
}

export interface MenuImageGenerateResponse {
  ok: boolean;
  code?: string;
  message?: string;
  error?: string;
  record?: MenuImageManifestItem;
  analysis?: MenuImagePromptAnalysis;
}

export interface MenuImageAuditResponse {
  ok: boolean;
  auditedAt: string;
  totalProducts: number;
  uniqueReadyCount: number;
  missingOrPlaceholderCount: number;
  brokenFileCount: number;
  duplicateUrlGroupCount: number;
  duplicateHashGroupCount: number;
  missingOrPlaceholderIds: string[];
  brokenFileIds: string[];
  duplicateUrlGroups: Array<{ imageUrl: string; productIds: string[] }>;
  duplicateHashGroups: Array<{ sha256: string; productIds: string[] }>;
  error?: string;
}

async function fetchCsrfTokenSafe(): Promise<string> {
  try {
    const res = await fetch(resolveApiUrl('/api/auth/csrf'), {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return '';
    const data = (await res.json()) as { csrfToken?: string };
    return data.csrfToken || '';
  } catch {
    return '';
  }
}

async function buildAdminHeaders(firebaseUser: User | null): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const csrfToken = await fetchCsrfTokenSafe();
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  if (firebaseUser) {
    try {
      const idToken = await firebaseUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Fall back to D1 RBAC cookie auth
    }
  }

  return headers;
}

export async function fetchMenuImageStatus(): Promise<MenuImageStatusResponse | null> {
  try {
    const res = await fetch(resolveApiUrl('/api/menu-images/status'), {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as MenuImageStatusResponse;
  } catch {
    return null;
  }
}

export async function uploadMenuProductImage(
  params: { productId: string; categoryId: string; dataUrl: string },
  firebaseUser: User | null
): Promise<MenuImageUploadResponse> {
  const headers = await buildAdminHeaders(firebaseUser);
  const res = await fetch(resolveApiUrl('/api/menu-images/upload'), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(params),
  });
  return (await res.json()) as MenuImageUploadResponse;
}

export async function generateMenuProductImage(
  params: {
    productId: string;
    categoryId: string;
    productNameTh: string;
    categoryNameTh?: string;
  },
  firebaseUser: User | null
): Promise<MenuImageGenerateResponse> {
  const headers = await buildAdminHeaders(firebaseUser);
  const res = await fetch(resolveApiUrl('/api/menu-images/generate'), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(params),
  });
  return (await res.json()) as MenuImageGenerateResponse;
}

export async function auditMenuImages(
  products: Array<{ id: string; nameTh: string; categoryId: string; imageUrl: string }>,
  firebaseUser: User | null
): Promise<MenuImageAuditResponse> {
  const headers = await buildAdminHeaders(firebaseUser);
  const res = await fetch(resolveApiUrl('/api/menu-images/audit'), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({ products }),
  });
  return (await res.json()) as MenuImageAuditResponse;
}

export async function deleteMenuProductImage(
  productId: string,
  firebaseUser: User | null
): Promise<{ ok: boolean; error?: string }> {
  const headers = await buildAdminHeaders(firebaseUser);
  const res = await fetch(resolveApiUrl(`/api/menu-images/${encodeURIComponent(productId)}`), {
    method: 'DELETE',
    credentials: 'include',
    headers,
  });
  return (await res.json()) as { ok: boolean; error?: string };
}
