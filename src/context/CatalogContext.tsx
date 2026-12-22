import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { isSharedFallbackMenuImage } from '../../shared/menu-images/promptBuilder';
import {
  getFallbackCategories,
  getFallbackProducts,
  MASTER_PRODUCT_IMAGES_BY_NAME_TH,
  MENU_NAME_CORRECTIONS_TH,
  REMOVED_MENU_NAMES_TH,
} from '../data/loftBarMasterCatalog';
import { db, logFirestoreError, OperationType } from '../firebase';
import { fetchMenuImageStatus } from '../services/menuImageStudioApi';
import {
  ActivityLogDoc,
  CategoryDoc,
  DEFAULT_FIRESTORE_SYSTEM_SETTINGS,
  ProductDoc,
  ProductImageDoc,
  PromotionDoc,
  SystemSettingsDoc,
  UserAccountDoc,
} from '../types/catalog';
import { useAuth } from './AuthContext';

interface CatalogContextValue {
  loading: boolean;
  isUsingBaselineCatalog: boolean;
  categories: CategoryDoc[];
  products: ProductDoc[];
  promotions: PromotionDoc[];
  productImages: ProductImageDoc[];
  users: UserAccountDoc[];
  activityLogs: ActivityLogDoc[];
  systemSettings: SystemSettingsDoc;
  firestoreCategoryCount: number;
  firestoreProductCount: number;
  legacyMisspelledProducts: ProductDoc[];
  refreshMenuImageManifest: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

const FALLBACK_SETTINGS: SystemSettingsDoc = {
  ...DEFAULT_FIRESTORE_SYSTEM_SETTINGS,
  updatedAt: null,
  updatedBy: 'baseline',
};

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { authReady, isAuthorizedStaff, isManagerOrAbove, isAdminOrOwner } = useAuth();

  const [rawCategories, setRawCategories] = useState<CategoryDoc[]>([]);
  const [rawProducts, setRawProducts] = useState<ProductDoc[]>([]);
  const [promotions, setPromotions] = useState<PromotionDoc[]>([]);
  const [productImages, setProductImages] = useState<ProductImageDoc[]>([]);
  const [users, setUsers] = useState<UserAccountDoc[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogDoc[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettingsDoc>(FALLBACK_SETTINGS);

  const [catsLoaded, setCatsLoaded] = useState(false);
  const [prodsLoaded, setProdsLoaded] = useState(false);
  const [menuImageUrlMap, setMenuImageUrlMap] = useState<Record<string, string>>({});

  const refreshMenuImageManifest = useCallback(async () => {
    const status = await fetchMenuImageStatus();
    if (!status?.ok || !status.items) return;
    const nextMap: Record<string, string> = {};
    for (const [productId, rec] of Object.entries(status.items)) {
      if (rec?.imageUrl) {
        nextMap[productId] = rec.imageUrl;
      }
    }
    setMenuImageUrlMap(nextMap);
  }, []);

  useEffect(() => {
    void refreshMenuImageManifest();
  }, [refreshMenuImageManifest]);

  // 1. Live System Settings listener
  useEffect(() => {
    const ref = doc(db, 'system_settings', 'public');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setSystemSettings(snap.data() as SystemSettingsDoc);
        } else {
          setSystemSettings(FALLBACK_SETTINGS);
        }
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, 'system_settings/public');
        setSystemSettings(FALLBACK_SETTINGS);
      }
    );
    return unsub;
  }, []);

  // 2. Live Categories listener (public scoped vs full staff view)
  useEffect(() => {
    if (!authReady) return;
    const q = isAuthorizedStaff
      ? query(collection(db, 'categories'), limit(150))
      : query(collection(db, 'categories'), where('isActive', '==', true), limit(100));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as CategoryDoc)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        setRawCategories(items);
        setCatsLoaded(true);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'categories');
        setCatsLoaded(true);
      }
    );
    return unsub;
  }, [authReady, isAuthorizedStaff]);

  // 3. Live Products listener (public scoped vs full staff view)
  useEffect(() => {
    if (!authReady) return;
    const q = isAuthorizedStaff
      ? query(collection(db, 'products'), limit(600))
      : query(
          collection(db, 'products'),
          where('isVisibleOnWeb', '==', true),
          where('isDeleted', '==', false),
          where('status', 'in', ['available', 'out_of_stock']),
          limit(500)
        );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as ProductDoc)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        setRawProducts(items);
        setProdsLoaded(true);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'products');
        setProdsLoaded(true);
      }
    );
    return unsub;
  }, [authReady, isAuthorizedStaff]);

  // 4. Live Promotions listener
  useEffect(() => {
    if (!authReady) return;
    const q = isAuthorizedStaff
      ? query(collection(db, 'promotions'), limit(150))
      : query(
          collection(db, 'promotions'),
          where('isActive', '==', true),
          where('isVisibleOnWeb', '==', true),
          limit(100)
        );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as PromotionDoc);
        setPromotions(items);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'promotions');
      }
    );
    return unsub;
  }, [authReady, isAuthorizedStaff]);

  // 5. Product Images (Staff/Admin only)
  useEffect(() => {
    if (!authReady || !isAuthorizedStaff) {
      setProductImages([]);
      return;
    }
    const q = query(collection(db, 'product_images'), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setProductImages(snap.docs.map((d) => d.data() as ProductImageDoc));
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'product_images');
      }
    );
    return unsub;
  }, [authReady, isAuthorizedStaff]);

  // 6. Users (Admin/Owner only)
  useEffect(() => {
    if (!authReady || !isAdminOrOwner) {
      setUsers([]);
      return;
    }

    const usersQuery = query(collection(db, 'users'), limit(100));
    const unsubUsers = onSnapshot(
      usersQuery,
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as UserAccountDoc));
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    return unsubUsers;
  }, [authReady, isAdminOrOwner]);

  // 7. Activity Logs (Manager/Admin/Owner)
  useEffect(() => {
    if (!authReady || !isManagerOrAbove) {
      setActivityLogs([]);
      return;
    }

    const logsQuery = query(
      collection(db, 'activity_logs'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        setActivityLogs(snap.docs.map((d) => d.data() as ActivityLogDoc));
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, 'activity_logs');
      }
    );

    return unsubLogs;
  }, [authReady, isManagerOrAbove]);

  const fallbackCategories = useMemo(() => getFallbackCategories(), []);
  const fallbackProducts = useMemo(() => getFallbackProducts(), []);

  const isUsingBaselineCatalog =
    catsLoaded && prodsLoaded && (rawCategories.length === 0 || rawProducts.length === 0);

  const legacyMisspelledProducts = useMemo(
    () =>
      rawProducts.filter(
        (p) => !p.isDeleted && Object.prototype.hasOwnProperty.call(MENU_NAME_CORRECTIONS_TH, p.nameTh.trim())
      ),
    [rawProducts]
  );

  const categories = rawCategories.length > 0 ? rawCategories : fallbackCategories;
  const products = useMemo(() => {
    const source = rawProducts.length > 0 ? rawProducts : fallbackProducts;
    return source
      .filter((p) => !REMOVED_MENU_NAMES_TH.has(p.nameTh.trim()))
      .map((p) => {
        const corrected = MENU_NAME_CORRECTIONS_TH[p.nameTh.trim()];
        const resolvedName = corrected ?? p.nameTh.trim();
        const diskImageUrl = menuImageUrlMap[p.id];
        const curatedAssetUrl = MASTER_PRODUCT_IMAGES_BY_NAME_TH[resolvedName];
        let effectiveImageUrl = p.imageUrl;

        if (diskImageUrl && (isSharedFallbackMenuImage(p.imageUrl) || p.imageUrl.startsWith('/menu/'))) {
          effectiveImageUrl = diskImageUrl;
        } else if (curatedAssetUrl && isSharedFallbackMenuImage(p.imageUrl)) {
          effectiveImageUrl = curatedAssetUrl;
        }

        if (corrected || effectiveImageUrl !== p.imageUrl) {
          return {
            ...p,
            nameTh: corrected ?? p.nameTh,
            imageUrl: effectiveImageUrl,
          };
        }
        return p;
      });
  }, [fallbackProducts, rawProducts, menuImageUrlMap]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      loading: !authReady || !catsLoaded || !prodsLoaded,
      isUsingBaselineCatalog,
      categories,
      products,
      promotions,
      productImages,
      users,
      activityLogs,
      systemSettings,
      firestoreCategoryCount: rawCategories.length,
      firestoreProductCount: rawProducts.length,
      legacyMisspelledProducts,
      refreshMenuImageManifest,
    }),
    [
      authReady,
      catsLoaded,
      prodsLoaded,
      isUsingBaselineCatalog,
      categories,
      products,
      promotions,
      productImages,
      users,
      activityLogs,
      systemSettings,
      rawCategories.length,
      rawProducts.length,
      legacyMisspelledProducts,
      refreshMenuImageManifest,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog must be used within a CatalogProvider');
  }
  return context;
}
