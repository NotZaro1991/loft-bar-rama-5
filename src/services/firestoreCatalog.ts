import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import {
  MASTER_CATEGORIES,
  MASTER_PRODUCTS,
  MENU_NAME_CORRECTIONS_TH,
} from '../data/loftBarMasterCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AuditEntityType,
  CategoryDoc,
  ProductDoc,
  ProductImageDoc,
  ProductStatus,
  PromotionDoc,
  PromoType,
  SystemSettingsDoc,
  UserAccountDoc,
  UserRole,
} from '../types/catalog';

export interface ActorInfo {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export async function recordActivityLog(
  actor: ActorInfo,
  params: {
    action: string;
    entityType: AuditEntityType;
    entityId: string;
    entityName: string;
    oldValue?: string;
    newValue?: string;
  }
): Promise<void> {
  const id = makeSafeDocId('log');
  const path = `activity_logs/${id}`;
  try {
    await setDoc(doc(db, 'activity_logs', id), {
      id,
      actorUid: actor.uid,
      actorEmail: clampString(actor.email, 160),
      actorName: clampString(actor.displayName || actor.email || 'User', 120),
      actorRole: actor.role,
      action: clampString(params.action, 64),
      entityType: params.entityType,
      entityId: clampString(params.entityId, 128),
      entityName: clampString(params.entityName, 200),
      oldValue: clampString(params.oldValue ?? '-', 2000),
      newValue: clampString(params.newValue ?? '-', 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/* =========================================================================
   CATEGORIES CRUD & DRAG-AND-DROP REORDER
   ========================================================================= */
export async function createCategory(
  actor: ActorInfo,
  input: {
    nameTh: string;
    nameEn?: string;
    description?: string;
    imageUrl?: string;
    icon?: string;
    displayOrder: number;
    isActive: boolean;
    isRegulated: boolean;
  }
): Promise<string> {
  const id = makeSafeDocId('cat');
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      id,
      nameTh: clampString(input.nameTh, 120),
      nameEn: clampString(input.nameEn, 120),
      description: clampString(input.description, 500),
      imageUrl: clampString(input.imageUrl || LOFT_BRAND_IMAGES.culinaryTable, 1000),
      icon: clampString(input.icon || 'Utensils', 40),
      displayOrder: Math.max(0, Math.min(10000, Math.floor(input.displayOrder))),
      isActive: Boolean(input.isActive),
      isRegulated: Boolean(input.isRegulated),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    await recordActivityLog(actor, {
      action: 'CREATE_CATEGORY',
      entityType: 'category',
      entityId: id,
      entityName: input.nameTh,
      oldValue: '-',
      newValue: `${input.nameTh} (ลำดับ ${input.displayOrder})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  actor: ActorInfo,
  existingCat: CategoryDoc,
  patch: Partial<{
    nameTh: string;
    nameEn: string;
    description: string;
    imageUrl: string;
    icon: string;
    displayOrder: number;
    isActive: boolean;
    isRegulated: boolean;
  }>
): Promise<void> {
  const path = `categories/${existingCat.id}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    };
    if (patch.nameTh !== undefined) updatePayload.nameTh = clampString(patch.nameTh, 120);
    if (patch.nameEn !== undefined) updatePayload.nameEn = clampString(patch.nameEn, 120);
    if (patch.description !== undefined) updatePayload.description = clampString(patch.description, 500);
    if (patch.imageUrl !== undefined) updatePayload.imageUrl = clampString(patch.imageUrl, 1000);
    if (patch.icon !== undefined) updatePayload.icon = clampString(patch.icon, 40);
    if (patch.displayOrder !== undefined)
      updatePayload.displayOrder = Math.max(0, Math.min(10000, Math.floor(patch.displayOrder)));
    if (patch.isActive !== undefined) updatePayload.isActive = Boolean(patch.isActive);
    if (patch.isRegulated !== undefined) updatePayload.isRegulated = Boolean(patch.isRegulated);

    await updateDoc(doc(db, 'categories', existingCat.id), updatePayload);
    await recordActivityLog(actor, {
      action: 'UPDATE_CATEGORY',
      entityType: 'category',
      entityId: existingCat.id,
      entityName: patch.nameTh ?? existingCat.nameTh,
      oldValue: `${existingCat.nameTh} | active=${existingCat.isActive} | order=${existingCat.displayOrder}`,
      newValue: `${patch.nameTh ?? existingCat.nameTh} | active=${patch.isActive ?? existingCat.isActive} | order=${patch.displayOrder ?? existingCat.displayOrder}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderCategories(
  actor: ActorInfo,
  orderedCategories: CategoryDoc[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedCategories.forEach((cat, idx) => {
      batch.update(doc(db, 'categories', cat.id), {
        displayOrder: idx + 1,
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    });
    await batch.commit();
    await recordActivityLog(actor, {
      action: 'REORDER_CATEGORIES',
      entityType: 'category',
      entityId: 'batch',
      entityName: `${orderedCategories.length} หมวดหมู่`,
      oldValue: 'ลำดับเดิม',
      newValue: orderedCategories.map((c, i) => `${i + 1}.${c.nameTh}`).join(', ').slice(0, 1900),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function deleteCategoryWithOptionalMove(
  actor: ActorInfo,
  category: CategoryDoc,
  targetCategoryId?: string
): Promise<number> {
  const path = `categories/${category.id}`;
  try {
    const q = query(collection(db, 'products'), where('categoryId', '==', category.id), limit(450));
    const snap = await getDocs(q);
    if (!snap.empty && !targetCategoryId) {
      throw new Error(`CATEGORY_HAS_PRODUCTS:${snap.size}`);
    }

    const batch = writeBatch(db);
    if (!snap.empty && targetCategoryId) {
      snap.docs.forEach((prodDoc) => {
        batch.update(prodDoc.ref, {
          categoryId: targetCategoryId,
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
          updatedByName: clampString(actor.displayName || actor.email, 120),
        });
      });
    }
    batch.delete(doc(db, 'categories', category.id));
    await batch.commit();

    await recordActivityLog(actor, {
      action: 'DELETE_CATEGORY',
      entityType: 'category',
      entityId: category.id,
      entityName: category.nameTh,
      oldValue: `หมวด ${category.nameTh} (${snap.size} สินค้า)`,
      newValue: targetCategoryId ? `ลบหมวดและย้าย ${snap.size} สินค้าไป ${targetCategoryId}` : 'ลบหมวดสำเร็จ',
    });
    return snap.size;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('CATEGORY_HAS_PRODUCTS:')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   PRODUCTS CRUD, SOFT DELETE, OWNER RESTORE, DUPLICATE & STAFF STOCK TOGGLE
   ========================================================================= */
export async function createProduct(
  actor: ActorInfo,
  input: {
    categoryId: string;
    nameTh: string;
    nameEn?: string;
    description?: string;
    regularPrice: number;
    specialPrice?: number | null;
    priceNote?: string;
    imageUrl?: string;
    status: ProductStatus;
    isVisibleOnWeb: boolean;
    isFeatured: boolean;
    displayOrder: number;
  }
): Promise<string> {
  const id = makeSafeDocId('prod');
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      id,
      categoryId: input.categoryId,
      nameTh: clampString(input.nameTh, 160),
      nameEn: clampString(input.nameEn, 160),
      description: clampString(input.description, 1000),
      regularPrice: Math.max(0, Number(input.regularPrice) || 0),
      specialPrice:
        input.specialPrice !== undefined && input.specialPrice !== null && !Number.isNaN(Number(input.specialPrice))
          ? Math.max(0, Number(input.specialPrice))
          : null,
      priceNote: clampString(input.priceNote, 120),
      imageUrl: clampString(input.imageUrl || LOFT_BRAND_IMAGES.culinaryTable, 1000),
      status: input.status,
      isVisibleOnWeb: Boolean(input.isVisibleOnWeb),
      isFeatured: Boolean(input.isFeatured),
      isDeleted: false,
      displayOrder: Math.max(0, Math.floor(input.displayOrder)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
      updatedByName: clampString(actor.displayName || actor.email, 120),
    });

    await recordActivityLog(actor, {
      action: 'CREATE_PRODUCT',
      entityType: 'product',
      entityId: id,
      entityName: input.nameTh,
      oldValue: '-',
      newValue: `ราคา ${input.regularPrice} บาท${input.specialPrice != null ? ` (พิเศษ ${input.specialPrice})` : ''} | หมวด ${input.categoryId}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  actor: ActorInfo,
  existingProd: ProductDoc,
  patch: Partial<{
    categoryId: string;
    nameTh: string;
    nameEn: string;
    description: string;
    regularPrice: number;
    specialPrice: number | null;
    priceNote: string;
    imageUrl: string;
    status: ProductStatus;
    isVisibleOnWeb: boolean;
    isFeatured: boolean;
    isDeleted: boolean;
    displayOrder: number;
  }>
): Promise<void> {
  const path = `products/${existingProd.id}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
      updatedByName: clampString(actor.displayName || actor.email, 120),
    };

    if (actor.role === 'STAFF') {
      // Tiered Staff Update: stock status only
      if (patch.status === 'available' || patch.status === 'out_of_stock') {
        updatePayload.status = patch.status;
      } else {
        throw new Error('STAFF สามารถอัปเดตได้เฉพาะสถานะพร้อมขาย/สินค้าหมดเท่านั้น');
      }
    } else {
      if (patch.categoryId !== undefined) updatePayload.categoryId = patch.categoryId;
      if (patch.nameTh !== undefined) updatePayload.nameTh = clampString(patch.nameTh, 160);
      if (patch.nameEn !== undefined) updatePayload.nameEn = clampString(patch.nameEn, 160);
      if (patch.description !== undefined) updatePayload.description = clampString(patch.description, 1000);
      if (patch.regularPrice !== undefined)
        updatePayload.regularPrice = Math.max(0, Number(patch.regularPrice) || 0);
      if (patch.specialPrice !== undefined)
        updatePayload.specialPrice =
          patch.specialPrice === null ? null : Math.max(0, Number(patch.specialPrice));
      if (patch.priceNote !== undefined) updatePayload.priceNote = clampString(patch.priceNote, 120);
      if (patch.imageUrl !== undefined) updatePayload.imageUrl = clampString(patch.imageUrl, 1000);
      if (patch.status !== undefined) updatePayload.status = patch.status;
      if (patch.isVisibleOnWeb !== undefined) updatePayload.isVisibleOnWeb = Boolean(patch.isVisibleOnWeb);
      if (patch.isFeatured !== undefined) updatePayload.isFeatured = Boolean(patch.isFeatured);
      if (patch.isDeleted !== undefined) updatePayload.isDeleted = Boolean(patch.isDeleted);
      if (patch.displayOrder !== undefined)
        updatePayload.displayOrder = Math.max(0, Math.floor(patch.displayOrder));
    }

    await updateDoc(doc(db, 'products', existingProd.id), updatePayload);

    const actionLabel =
      patch.isDeleted === true
        ? 'SOFT_DELETE_PRODUCT'
        : patch.isDeleted === false
          ? 'RESTORE_PRODUCT'
          : patch.regularPrice !== undefined && patch.regularPrice !== existingProd.regularPrice
            ? 'UPDATE_PRICE'
            : 'UPDATE_PRODUCT';

    await recordActivityLog(actor, {
      action: actionLabel,
      entityType: 'product',
      entityId: existingProd.id,
      entityName: patch.nameTh ?? existingProd.nameTh,
      oldValue: `ราคา ${existingProd.regularPrice}${existingProd.specialPrice != null ? ` / พิเศษ ${existingProd.specialPrice}` : ''} | สถานะ ${existingProd.status} | แสดงเว็บ=${existingProd.isVisibleOnWeb}`,
      newValue: `ราคา ${patch.regularPrice ?? existingProd.regularPrice}${(patch.specialPrice !== undefined ? patch.specialPrice : existingProd.specialPrice) != null ? ` / พิเศษ ${patch.specialPrice !== undefined ? patch.specialPrice : existingProd.specialPrice}` : ''} | สถานะ ${patch.status ?? existingProd.status} | แสดงเว็บ=${patch.isVisibleOnWeb ?? existingProd.isVisibleOnWeb}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function duplicateProduct(actor: ActorInfo, source: ProductDoc): Promise<string> {
  return createProduct(actor, {
    categoryId: source.categoryId,
    nameTh: `${source.nameTh} (สำเนา)`,
    nameEn: source.nameEn ? `${source.nameEn} (Copy)` : '',
    description: source.description,
    regularPrice: source.regularPrice,
    specialPrice: source.specialPrice,
    priceNote: source.priceNote,
    imageUrl: source.imageUrl,
    status: source.status,
    isVisibleOnWeb: false,
    isFeatured: false,
    displayOrder: source.displayOrder + 1,
  });
}

export async function hardDeleteProduct(actor: ActorInfo, prod: ProductDoc): Promise<void> {
  const path = `products/${prod.id}`;
  try {
    await deleteDoc(doc(db, 'products', prod.id));
    await recordActivityLog(actor, {
      action: 'PERMANENT_DELETE_PRODUCT',
      entityType: 'product',
      entityId: prod.id,
      entityName: prod.nameTh,
      oldValue: `ราคา ${prod.regularPrice} บาท`,
      newValue: 'ลบถาวรจากฐานข้อมูล',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   PROMOTIONS CRUD
   ========================================================================= */
export async function savePromotion(
  actor: ActorInfo,
  input: {
    id?: string;
    titleTh: string;
    titleEn?: string;
    description?: string;
    promoType: PromoType;
    productIds: string[];
    regularPrice: number;
    promoPrice: number;
    startAt?: string;
    endAt?: string;
    isActive: boolean;
    isVisibleOnWeb: boolean;
  },
  existingPromo?: PromotionDoc
): Promise<string> {
  const id = existingPromo?.id ?? input.id ?? makeSafeDocId('promo');
  const path = `promotions/${id}`;
  const safeProductIds = input.productIds.slice(0, 20);
  try {
    if (existingPromo) {
      await updateDoc(doc(db, 'promotions', id), {
        titleTh: clampString(input.titleTh, 160),
        titleEn: clampString(input.titleEn, 160),
        description: clampString(input.description, 1000),
        promoType: input.promoType,
        productIds: safeProductIds,
        regularPrice: Math.max(0, Number(input.regularPrice) || 0),
        promoPrice: Math.max(0, Number(input.promoPrice) || 0),
        startAt: clampString(input.startAt, 40),
        endAt: clampString(input.endAt, 40),
        isActive: Boolean(input.isActive),
        isVisibleOnWeb: Boolean(input.isVisibleOnWeb),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    } else {
      await setDoc(doc(db, 'promotions', id), {
        id,
        titleTh: clampString(input.titleTh, 160),
        titleEn: clampString(input.titleEn, 160),
        description: clampString(input.description, 1000),
        promoType: input.promoType,
        productIds: safeProductIds,
        regularPrice: Math.max(0, Number(input.regularPrice) || 0),
        promoPrice: Math.max(0, Number(input.promoPrice) || 0),
        startAt: clampString(input.startAt, 40),
        endAt: clampString(input.endAt, 40),
        isActive: Boolean(input.isActive),
        isVisibleOnWeb: Boolean(input.isVisibleOnWeb),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    await recordActivityLog(actor, {
      action: existingPromo ? 'UPDATE_PROMOTION' : 'CREATE_PROMOTION',
      entityType: 'promotion',
      entityId: id,
      entityName: input.titleTh,
      oldValue: existingPromo ? `ปกติ ${existingPromo.regularPrice} -> โปร ${existingPromo.promoPrice}` : '-',
      newValue: `ปกติ ${input.regularPrice} -> โปร ${input.promoPrice} | active=${input.isActive}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, existingPromo ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deletePromotion(actor: ActorInfo, promo: PromotionDoc): Promise<void> {
  const path = `promotions/${promo.id}`;
  try {
    await deleteDoc(doc(db, 'promotions', promo.id));
    await recordActivityLog(actor, {
      action: 'DELETE_PROMOTION',
      entityType: 'promotion',
      entityId: promo.id,
      entityName: promo.titleTh,
      oldValue: `${promo.titleTh} (${promo.promoPrice} บาท)`,
      newValue: 'ลบโปรโมชั่น',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   PRODUCT IMAGES LIBRARY
   ========================================================================= */
export async function saveProductImage(
  actor: ActorInfo,
  input: {
    title: string;
    url: string;
    categoryId?: string;
    productId?: string;
    isPublic: boolean;
  }
): Promise<string> {
  const id = makeSafeDocId('img');
  const path = `product_images/${id}`;
  try {
    await setDoc(doc(db, 'product_images', id), {
      id,
      title: clampString(input.title, 160),
      url: clampString(input.url, 1000),
      categoryId: clampString(input.categoryId, 128),
      productId: clampString(input.productId, 128),
      isPublic: Boolean(input.isPublic),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      uploadedBy: actor.uid,
    });
    await recordActivityLog(actor, {
      action: 'ADD_IMAGE',
      entityType: 'image',
      entityId: id,
      entityName: input.title,
      oldValue: '-',
      newValue: input.url.slice(0, 200),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteProductImage(actor: ActorInfo, image: ProductImageDoc): Promise<void> {
  const path = `product_images/${image.id}`;
  try {
    await deleteDoc(doc(db, 'product_images', image.id));
    await recordActivityLog(actor, {
      action: 'DELETE_IMAGE',
      entityType: 'image',
      entityId: image.id,
      entityName: image.title,
      oldValue: image.url.slice(0, 200),
      newValue: 'ลบรูปภาพ',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   USERS & RBAC MANAGEMENT (OWNER ONLY)
   ========================================================================= */
export async function saveUserAccount(
  actor: ActorInfo,
  input: {
    uid: string;
    username: string;
    email: string;
    displayName: string;
    role: UserRole;
    isActive: boolean;
    staffCanEditStock: boolean;
  },
  existingUser?: UserAccountDoc
): Promise<void> {
  const cleanUid = input.uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `users/${cleanUid}`;
  try {
    if (existingUser) {
      await updateDoc(doc(db, 'users', cleanUid), {
        username: clampString(input.username, 64),
        displayName: clampString(input.displayName, 120),
        role: input.role,
        isActive: Boolean(input.isActive),
        staffCanEditStock: Boolean(input.staffCanEditStock),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    } else {
      await setDoc(doc(db, 'users', cleanUid), {
        uid: cleanUid,
        username: clampString(input.username, 64),
        email: clampString(input.email, 160),
        displayName: clampString(input.displayName, 120),
        role: input.role,
        isActive: Boolean(input.isActive),
        staffCanEditStock: Boolean(input.staffCanEditStock),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }
    await recordActivityLog(actor, {
      action: existingUser ? 'UPDATE_USER_ROLE' : 'CREATE_USER_ACCOUNT',
      entityType: 'user',
      entityId: cleanUid,
      entityName: input.displayName,
      oldValue: existingUser ? `${existingUser.role} | active=${existingUser.isActive}` : '-',
      newValue: `${input.role} | active=${input.isActive} | staffStock=${input.staffCanEditStock}`,
    });
  } catch (error) {
    handleFirestoreError(error, existingUser ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteUserAccount(actor: ActorInfo, target: UserAccountDoc): Promise<void> {
  const path = `users/${target.uid}`;
  try {
    await deleteDoc(doc(db, 'users', target.uid));
    await recordActivityLog(actor, {
      action: 'DELETE_USER_ACCOUNT',
      entityType: 'user',
      entityId: target.uid,
      entityName: target.displayName,
      oldValue: `${target.email} (${target.role})`,
      newValue: 'ลบบัญชีออกจากสิทธิ์ระบบ',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   SYSTEM SETTINGS (OWNER ONLY)
   ========================================================================= */
export async function saveSystemSettings(
  actor: ActorInfo,
  input: Omit<SystemSettingsDoc, 'updatedAt' | 'updatedBy'>
): Promise<void> {
  const path = 'system_settings/public';
  try {
    await setDoc(doc(db, 'system_settings', 'public'), {
      brandName: clampString(input.brandName, 80),
      currency: 'THB',
      defaultLanguage: input.defaultLanguage,
      ageVerificationEnabled: Boolean(input.ageVerificationEnabled),
      showRegulatedBeverages: Boolean(input.showRegulatedBeverages),
      allowStaffStockEdit: Boolean(input.allowStaffStockEdit),
      businessHoursTh: clampString(input.businessHoursTh, 120),
      businessHoursEn: clampString(input.businessHoursEn, 120),
      addressTh: clampString(input.addressTh, 300),
      addressEn: clampString(input.addressEn, 300),
      phoneNumber: clampString(input.phoneNumber, 40),
      lineOaUrl: clampString(input.lineOaUrl, 300),
      instagramUrl: clampString(input.instagramUrl, 300),
      facebookUrl: clampString(input.facebookUrl, 300),
      maxLoginAttempts: Math.max(3, Math.min(20, Math.floor(input.maxLoginAttempts))),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    await recordActivityLog(actor, {
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      entityId: 'public',
      entityName: 'System Settings',
      oldValue: '-',
      newValue: `ageGate=${input.ageVerificationEnabled}, regulated=${input.showRegulatedBeverages}, hours=${input.businessHoursTh}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCorrectedMenuNamesInFirestore(
  actor: ActorInfo,
  legacyProducts: ProductDoc[]
): Promise<number> {
  const targets = legacyProducts
    .map((prod) => ({
      prod,
      correctedName: MENU_NAME_CORRECTIONS_TH[prod.nameTh.trim()],
    }))
    .filter((entry): entry is { prod: ProductDoc; correctedName: string } => Boolean(entry.correctedName));

  if (targets.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    targets.forEach(({ prod, correctedName }) => {
      batch.update(doc(db, 'products', prod.id), {
        nameTh: clampString(correctedName, 160),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
        updatedByName: clampString(actor.displayName || actor.email, 120),
      });
    });
    await batch.commit();

    await recordActivityLog(actor, {
      action: 'SYNC_MENU_SPELLING',
      entityType: 'product',
      entityId: 'batch_spelling_sync',
      entityName: `ปรับปรุงคำสะกดเมนู ${targets.length} รายการ`,
      oldValue: targets.map((t) => t.prod.nameTh).join(', ').slice(0, 1900),
      newValue: targets.map((t) => t.correctedName).join(', ').slice(0, 1900),
    });

    return targets.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

/* =========================================================================
   MASTER CATALOG SEEDER & BULK EXCEL/CSV IMPORT (DUPLICATE-SAFE)
   ========================================================================= */
export async function importMasterCatalogToFirestore(
  actor: ActorInfo,
  existingCategories: CategoryDoc[],
  existingProducts: ProductDoc[]
): Promise<{ categoriesAdded: number; productsAdded: number; skippedDuplicates: number }> {
  const existingCatIds = new Set(existingCategories.map((c) => c.id));
  const existingCatByName = new Map(existingCategories.map((c) => [c.nameTh.trim().toLowerCase(), c.id]));
  const existingProdKeys = new Set(
    existingProducts
      .filter((p) => !p.isDeleted)
      .map((p) => {
        const normalizedName = (MENU_NAME_CORRECTIONS_TH[p.nameTh.trim()] ?? p.nameTh).trim().toLowerCase();
        return `${p.categoryId}::${normalizedName}`;
      })
  );

  const catIdResolution = new Map<string, string>();
  let categoriesAdded = 0;
  let productsAdded = 0;
  let skippedDuplicates = 0;

  try {
    // Sync any legacy misspelled product names in-place so import never creates duplicates
    await syncCorrectedMenuNamesInFirestore(
      actor,
      existingProducts.filter((p) => !p.isDeleted)
    );
    // Batch 1: Create any missing categories first
    const catBatch = writeBatch(db);
    for (const cat of MASTER_CATEGORIES) {
      const byName = existingCatByName.get(cat.nameTh.trim().toLowerCase());
      if (existingCatIds.has(cat.id)) {
        catIdResolution.set(cat.id, cat.id);
      } else if (byName) {
        catIdResolution.set(cat.id, byName);
      } else {
        catBatch.set(doc(db, 'categories', cat.id), {
          id: cat.id,
          nameTh: cat.nameTh,
          nameEn: cat.nameEn,
          description: cat.description,
          imageUrl: cat.imageUrl,
          icon: cat.icon,
          displayOrder: cat.displayOrder,
          isActive: true,
          isRegulated: cat.isRegulated,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
        });
        catIdResolution.set(cat.id, cat.id);
        categoriesAdded++;
      }
    }
    if (categoriesAdded > 0) {
      await catBatch.commit();
    }

    // Batch 2+: Commit products in chunks of 350 (safely below Firestore's 500-op limit)
    const categoryImageMap = new Map(MASTER_CATEGORIES.map((c) => [c.id, c.imageUrl]));
    const productsToCreate = MASTER_PRODUCTS.filter((prod) => {
      const resolvedCatId = catIdResolution.get(prod.categoryId) ?? prod.categoryId;
      const key = `${resolvedCatId}::${prod.nameTh.trim().toLowerCase()}`;
      if (existingProdKeys.has(key)) {
        skippedDuplicates++;
        return false;
      }
      return true;
    });

    const CHUNK_SIZE = 350;
    for (let i = 0; i < productsToCreate.length; i += CHUNK_SIZE) {
      const chunk = productsToCreate.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((prod, offset) => {
        const resolvedCatId = catIdResolution.get(prod.categoryId) ?? prod.categoryId;
        const docId = prod.id;
        batch.set(doc(db, 'products', docId), {
          id: docId,
          categoryId: resolvedCatId,
          nameTh: prod.nameTh,
          nameEn: prod.nameEn ?? '',
          description: '',
          regularPrice: prod.regularPrice,
          specialPrice: null,
          priceNote: prod.priceNote ?? '',
          imageUrl:
            prod.imageUrl ?? categoryImageMap.get(prod.categoryId) ?? LOFT_BRAND_IMAGES.culinaryTable,
          status: 'available',
          isVisibleOnWeb: true,
          isFeatured: Boolean(prod.isFeatured),
          isDeleted: false,
          displayOrder: i + offset + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
          updatedByName: clampString(actor.displayName || actor.email, 120),
        });
      });
      await batch.commit();
      productsAdded += chunk.length;
    }

    await recordActivityLog(actor, {
      action: 'IMPORT_MASTER_CATALOG',
      entityType: 'import',
      entityId: 'loftbar_master',
      entityName: 'LOFT BAR Master Catalog (18 หมวดหมู่)',
      oldValue: `เดิม ${existingCategories.length} หมวด / ${existingProducts.length} สินค้า`,
      newValue: `เพิ่มใหม่ ${categoriesAdded} หมวด, ${productsAdded} สินค้า (ข้ามซ้ำ ${skippedDuplicates})`,
    });

    return { categoriesAdded, productsAdded, skippedDuplicates };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export interface BulkImportRowInput {
  nameTh: string;
  nameEn?: string;
  categoryName: string;
  regularPrice: number;
  specialPrice?: number | null;
  description?: string;
  priceNote?: string;
}

export async function commitBulkImportedRows(
  actor: ActorInfo,
  rows: BulkImportRowInput[],
  existingCategories: CategoryDoc[]
): Promise<{ categoriesCreated: number; productsCreated: number }> {
  const catByName = new Map(
    existingCategories.map((c) => [c.nameTh.trim().toLowerCase(), c.id])
  );
  let nextCatOrder =
    existingCategories.reduce((max, c) => Math.max(max, c.displayOrder), 0) + 1;

  const newCategoriesToCreate: Array<{ id: string; nameTh: string; displayOrder: number }> = [];
  for (const row of rows) {
    const key = row.categoryName.trim().toLowerCase();
    if (!catByName.has(key)) {
      const id = makeSafeDocId('cat');
      catByName.set(key, id);
      newCategoriesToCreate.push({
        id,
        nameTh: clampString(row.categoryName, 120),
        displayOrder: nextCatOrder++,
      });
    }
  }

  try {
    if (newCategoriesToCreate.length > 0) {
      const catBatch = writeBatch(db);
      for (const cat of newCategoriesToCreate) {
        catBatch.set(doc(db, 'categories', cat.id), {
          id: cat.id,
          nameTh: cat.nameTh,
          nameEn: '',
          description: '',
          imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
          icon: 'Utensils',
          displayOrder: cat.displayOrder,
          isActive: true,
          isRegulated: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
        });
      }
      await catBatch.commit();
    }

    const CHUNK_SIZE = 350;
    let productsCreated = 0;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((row, offset) => {
        const id = makeSafeDocId('prod');
        const categoryId = catByName.get(row.categoryName.trim().toLowerCase())!;
        batch.set(doc(db, 'products', id), {
          id,
          categoryId,
          nameTh: clampString(row.nameTh, 160),
          nameEn: clampString(row.nameEn, 160),
          description: clampString(row.description, 1000),
          regularPrice: Math.max(0, Number(row.regularPrice) || 0),
          specialPrice:
            row.specialPrice !== undefined && row.specialPrice !== null
              ? Math.max(0, Number(row.specialPrice))
              : null,
          priceNote: clampString(row.priceNote, 120),
          imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
          status: 'available',
          isVisibleOnWeb: true,
          isFeatured: false,
          isDeleted: false,
          displayOrder: i + offset + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
          updatedByName: clampString(actor.displayName || actor.email, 120),
        });
      });
      await batch.commit();
      productsCreated += chunk.length;
    }

    await recordActivityLog(actor, {
      action: 'BULK_IMPORT_FILE',
      entityType: 'import',
      entityId: makeSafeDocId('imp'),
      entityName: `นำเข้าไฟล์ ${productsCreated} รายการ`,
      oldValue: '-',
      newValue: `สร้างหมวดใหม่ ${newCategoriesToCreate.length} หมวด, เพิ่มสินค้า ${productsCreated} รายการ`,
    });

    return { categoriesCreated: newCategoriesToCreate.length, productsCreated };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}
