// LOFT BAR RAMA 5 — Professional Food & Drink Menu Image Design System (219 Items / 18 Categories)
// Sequential 1-by-1 generation workflow with Pause/Resume/Stop, Duplicate Hash & URL Audit,
// Category-organized storage (/menu/<slug>/<productId>), Prompt Studio & Custom Upload.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildMenuImagePrompt,
  getCategoryFolderSpec,
  isUniqueMenuProductImage,
  MENU_CATEGORY_FOLDERS,
  type MenuImagePromptAnalysis,
} from '../../../shared/menu-images/promptBuilder';
import { CategoryMenuIcon } from '../../components/menu/CategoryMenuIcon';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/ui/SafeImage';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  auditMenuImages,
  deleteMenuProductImage,
  fetchMenuImageStatus,
  generateMenuProductImage,
  type MenuImageAuditResponse,
  type MenuImageManifestItem,
  type MenuImageStatusResponse,
  uploadMenuProductImage,
} from '../../services/menuImageStudioApi';
import { updateProduct } from '../../services/firestoreCatalog';
import type { ProductDoc } from '../../types/catalog';

type StatusFilter = 'all' | 'missing' | 'ready' | 'duplicate';

interface QueueLogEntry {
  productId: string;
  productNameTh: string;
  status: 'prompt_ready' | 'success' | 'error';
  message: string;
  timestamp: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'));
      }
    };
    reader.onerror = () => reject(new Error('เกิดข้อผิดพลาดระหว่างอ่านไฟล์'));
    reader.readAsDataURL(file);
  });
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AdminMenuImageStudioPanel() {
  const { actor, firebaseUser, isManagerOrAbove } = useAuth();
  const {
    categories,
    products,
    firestoreProductCount,
    refreshMenuImageManifest,
  } = useCatalog();

  const [statusData, setStatusData] = useState<MenuImageStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Inspector & active item state
  const [inspectedProduct, setInspectedProduct] = useState<ProductDoc | null>(null);
  const [activePromptAnalysis, setActivePromptAnalysis] = useState<MenuImagePromptAnalysis | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Upload & single-item states
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(
    null
  );

  // Sequential 1-by-1 batch queue state (NEVER runs all 219 in parallel)
  const [queueRunning, setQueueRunning] = useState(false);
  const [queuePaused, setQueuePaused] = useState(false);
  const [queueTotal, setQueueTotal] = useState(0);
  const [queueCompleted, setQueueCompleted] = useState(0);
  const [queueCurrentProduct, setQueueCurrentProduct] = useState<ProductDoc | null>(null);
  const [queueLogs, setQueueLogs] = useState<QueueLogEntry[]>([]);
  const pauseRef = useRef(false);
  const stopRef = useRef(false);

  // Duplicate Audit state
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<MenuImageAuditResponse | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);

  // Hidden file input for per-item upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetProductRef = useRef<ProductDoc | null>(null);

  const activeProducts = useMemo(
    () => products.filter((p) => !p.isDeleted).sort((a, b) => a.displayOrder - b.displayOrder),
    [products]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const data = await fetchMenuImageStatus();
      if (data) setStatusData(data);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const manifestItems = useMemo<Record<string, MenuImageManifestItem>>(
    () => statusData?.items ?? {},
    [statusData]
  );

  // Duplicate product IDs set (from manifest SHA-256 + latest audit)
  const duplicateProductIdSet = useMemo(() => {
    const ids = new Set<string>();
    for (const grp of statusData?.duplicateHashGroups ?? []) {
      for (const id of grp.productIds) ids.add(id);
    }
    if (auditResult) {
      for (const grp of auditResult.duplicateUrlGroups) {
        for (const id of grp.productIds) ids.add(id);
      }
      for (const grp of auditResult.duplicateHashGroups) {
        for (const id of grp.productIds) ids.add(id);
      }
    }
    return ids;
  }, [statusData, auditResult]);

  // Effective unique image check for each product
  const getEffectiveImageUrl = useCallback(
    (product: ProductDoc): string => {
      const fromDisk = manifestItems[product.id]?.imageUrl;
      if (fromDisk) return fromDisk;
      return product.imageUrl || '';
    },
    [manifestItems]
  );

  const hasUniqueImage = useCallback(
    (product: ProductDoc): boolean => {
      if (manifestItems[product.id]) return true;
      return isUniqueMenuProductImage(product.imageUrl);
    },
    [manifestItems]
  );

  // Overall & per-category KPI metrics
  const stats = useMemo(() => {
    let readyCount = 0;
    let missingCount = 0;
    const perCategory = new Map<string, { total: number; ready: number }>();

    for (const prod of activeProducts) {
      const ready = hasUniqueImage(prod);
      if (ready) readyCount += 1;
      else missingCount += 1;

      const cur = perCategory.get(prod.categoryId) ?? { total: 0, ready: 0 };
      cur.total += 1;
      if (ready) cur.ready += 1;
      perCategory.set(prod.categoryId, cur);
    }

    const total = activeProducts.length;
    const pct = total > 0 ? Math.round((readyCount / total) * 100) : 0;

    return {
      total,
      readyCount,
      missingCount,
      duplicateCount: duplicateProductIdSet.size,
      pct,
      perCategory,
    };
  }, [activeProducts, hasUniqueImage, duplicateProductIdSet]);

  // Filtered product list
  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      const ready = hasUniqueImage(p);
      if (statusFilter === 'missing' && ready) return false;
      if (statusFilter === 'ready' && !ready) return false;
      if (statusFilter === 'duplicate' && !duplicateProductIdSet.has(p.id)) return false;

      if (q) {
        const cat = categoryMap.get(p.categoryId);
        const hay = `${p.id} ${p.nameTh} ${p.nameEn} ${cat?.nameTh ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeProducts,
    selectedCategoryId,
    statusFilter,
    searchTerm,
    hasUniqueImage,
    duplicateProductIdSet,
    categoryMap,
  ]);

  // Sync a newly uploaded/generated URL to Firestore product document when Firestore catalog is active
  const syncProductUrlToFirestore = useCallback(
    async (product: ProductDoc, imageUrl: string) => {
      if (!actor || !isManagerOrAbove || firestoreProductCount === 0) return;
      try {
        await updateProduct(actor, product, { imageUrl });
      } catch {
        // Disk manifest already persisted and CatalogContext merges it immediately
      }
    },
    [actor, isManagerOrAbove, firestoreProductCount]
  );

  // Trigger manual file upload picker for a specific product
  const triggerManualUpload = (product: ProductDoc) => {
    uploadTargetProductRef.current = product;
    fileInputRef.current?.click();
  };

  const handleManualFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const targetProduct = uploadTargetProductRef.current;
    event.target.value = '';
    if (!file || !targetProduct) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFeedback({
        type: 'error',
        text: 'รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WebP เท่านั้น',
      });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFeedback({
        type: 'error',
        text: 'ไฟล์ภาพต้องมีขนาดไม่เกิน 8 MB',
      });
      return;
    }

    setUploadingProductId(targetProduct.id);
    setFeedback(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await uploadMenuProductImage(
        {
          productId: targetProduct.id,
          categoryId: targetProduct.categoryId,
          dataUrl,
        },
        firebaseUser
      );

      if (!res.ok || !res.record) {
        setFeedback({
          type: 'error',
          text: res.error || 'อัปโหลดภาพไม่สำเร็จ กรุณาลองใหม่',
        });
        return;
      }

      await syncProductUrlToFirestore(targetProduct, res.record.imageUrl);
      await Promise.all([loadStatus(), refreshMenuImageManifest()]);

      if (res.warning) {
        setFeedback({
          type: 'warning',
          text: `บันทึกภาพ "${targetProduct.nameTh}" ลง ${res.record.imageUrl.split('?')[0]} แล้ว · ${res.warning}`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `บันทึกภาพ "${targetProduct.nameTh}" เรียบร้อยแล้ว → ${res.record.imageUrl.split('?')[0]}`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างอัปโหลดภาพ',
      });
    } finally {
      setUploadingProductId(null);
    }
  };

  // Delete a product's stored menu image
  const handleDeleteStoredImage = async (product: ProductDoc) => {
    setBusyProductId(product.id);
    setFeedback(null);
    try {
      const res = await deleteMenuProductImage(product.id, firebaseUser);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error || 'ไม่สามารถลบภาพได้' });
        return;
      }
      await Promise.all([loadStatus(), refreshMenuImageManifest()]);
      setFeedback({
        type: 'success',
        text: `ลบภาพเฉพาะของ "${product.nameTh}" ออกจากโฟลเดอร์เมนูแล้ว`,
      });
    } finally {
      setBusyProductId(null);
    }
  };

  // Process ONE single product via /api/menu-images/generate (strictly sequential 1-at-a-time)
  const processSingleProduct = useCallback(
    async (product: ProductDoc, openInspectorOnPrompt = true): Promise<QueueLogEntry> => {
      const cat = categoryMap.get(product.categoryId);
      setBusyProductId(product.id);
      try {
        const res = await generateMenuProductImage(
          {
            productId: product.id,
            categoryId: product.categoryId,
            productNameTh: product.nameTh,
            categoryNameTh: cat?.nameTh,
          },
          firebaseUser
        );

        const analysis =
          res.analysis ||
          buildMenuImagePrompt({
            productId: product.id,
            productNameTh: product.nameTh,
            categoryId: product.categoryId,
            categoryNameTh: cat?.nameTh,
          });

        setActivePromptAnalysis(analysis);

        if (res.ok && res.record) {
          await syncProductUrlToFirestore(product, res.record.imageUrl);
          await Promise.all([loadStatus(), refreshMenuImageManifest()]);
          return {
            productId: product.id,
            productNameTh: product.nameTh,
            status: 'success',
            message: `สร้างและบันทึกภาพสำเร็จ → ${res.record.imageUrl.split('?')[0]}`,
            timestamp: new Date().toLocaleTimeString('th-TH'),
          };
        }

        if (res.code === 'PAID_IMAGE_API_DISABLED') {
          if (openInspectorOnPrompt) {
            setInspectedProduct(product);
          }
          return {
            productId: product.id,
            productNameTh: product.nameTh,
            status: 'prompt_ready',
            message: `วิเคราะห์สูตรและสร้าง Commercial Prompt เฉพาะเมนูแล้ว → ${analysis.targetPath}`,
            timestamp: new Date().toLocaleTimeString('th-TH'),
          };
        }

        return {
          productId: product.id,
          productNameTh: product.nameTh,
          status: 'error',
          message: res.error || res.message || 'ไม่สามารถสร้างภาพได้',
          timestamp: new Date().toLocaleTimeString('th-TH'),
        };
      } catch (err) {
        return {
          productId: product.id,
          productNameTh: product.nameTh,
          status: 'error',
          message: err instanceof Error ? err.message : 'การเชื่อมต่อล้มเหลว',
          timestamp: new Date().toLocaleTimeString('th-TH'),
        };
      } finally {
        setBusyProductId(null);
      }
    },
    [categoryMap, firebaseUser, loadStatus, refreshMenuImageManifest, syncProductUrlToFirestore]
  );

  // Button 1 & 5: สร้างภาพเมนูนี้ / สร้างภาพใหม่
  const handleGenerateSingle = async (product: ProductDoc) => {
    if (queueRunning) return;
    setFeedback(null);
    const log = await processSingleProduct(product, true);
    setQueueLogs((prev) => [log, ...prev].slice(0, 40));
    setFeedback({
      type: log.status === 'success' ? 'success' : log.status === 'prompt_ready' ? 'warning' : 'error',
      text:
        log.status === 'prompt_ready'
          ? `เตรียม Prompt ระดับ Commercial Food Photography ให้ "${product.nameTh}" เรียบร้อยแล้ว (หากต้องการสร้างภาพอัตโนมัติต้องเปิดใช้ Paid Gemini Image Key หรือสามารถคัดลอก Prompt / อัปโหลดภาพเองได้ทันที)`
          : log.message,
    });
  };

  // Button 2: สร้างภาพรายการถัดไป (picks the very next missing product in active filter/catalog)
  const handleGenerateNextMissing = async () => {
    if (queueRunning) return;
    const pool =
      selectedCategoryId === 'all'
        ? activeProducts
        : activeProducts.filter((p) => p.categoryId === selectedCategoryId);
    const nextItem = pool.find((p) => !hasUniqueImage(p));
    if (!nextItem) {
      setFeedback({
        type: 'success',
        text: 'ทุกรายการในขอบเขตที่เลือกมีภาพครบแล้ว ไม่มีรายการค้างสร้าง',
      });
      return;
    }
    await handleGenerateSingle(nextItem);
  };

  // Sequential 1-by-1 Batch Runner with Pause / Resume / Stop
  const runSequentialBatch = async (targets: ProductDoc[], label: string) => {
    if (queueRunning) return;
    if (targets.length === 0) {
      setFeedback({ type: 'success', text: `ไม่มีรายการที่ต้องดำเนินการใน "${label}"` });
      return;
    }

    stopRef.current = false;
    pauseRef.current = false;
    setQueueRunning(true);
    setQueuePaused(false);
    setQueueTotal(targets.length);
    setQueueCompleted(0);
    setFeedback(null);

    let done = 0;
    let promptReadyCount = 0;
    let generatedCount = 0;

    for (const item of targets) {
      // Wait while paused
      while (pauseRef.current && !stopRef.current) {
        await new Promise((r) => window.setTimeout(r, 250));
      }
      if (stopRef.current) break;

      setQueueCurrentProduct(item);
      const log = await processSingleProduct(item, false);
      done += 1;
      setQueueCompleted(done);
      setQueueLogs((prev) => [log, ...prev].slice(0, 50));

      if (log.status === 'success') generatedCount += 1;
      if (log.status === 'prompt_ready') promptReadyCount += 1;

      // Gentle sequential pacing (1 item at a time — never floods server)
      await new Promise((r) => window.setTimeout(r, 120));
    }

    setQueueRunning(false);
    setQueuePaused(false);
    setQueueCurrentProduct(null);

    if (stopRef.current) {
      setFeedback({
        type: 'warning',
        text: `หยุดการทำงานคิว "${label}" ที่รายการ ${done}/${targets.length}`,
      });
    } else if (generatedCount > 0) {
      setFeedback({
        type: 'success',
        text: `ดำเนินการ "${label}" เสร็จสิ้น ${generatedCount}/${targets.length} รายการ`,
      });
    } else if (promptReadyCount > 0) {
      setFeedback({
        type: 'warning',
        text: `ประมวลผลวิเคราะห์เมนูและเตรียม Commercial Prompt ครบ ${promptReadyCount}/${targets.length} รายการแล้ว — กด "ส่งออก Prompt Pack" หรือคลิกเลือกเมนูเพื่ออัปโหลดภาพลงโฟลเดอร์ได้ทันที`,
      });
    }
  };

  // Button 3: สร้างภาพทั้งหมวดหมู่
  const handleBatchCurrentCategory = () => {
    const targetCatId =
      selectedCategoryId === 'all' ? MENU_CATEGORY_FOLDERS[0].categoryId : selectedCategoryId;
    const targets = activeProducts.filter((p) => p.categoryId === targetCatId);
    const catName = categoryMap.get(targetCatId)?.nameTh ?? targetCatId;
    void runSequentialBatch(targets, `หมวดหมู่ ${catName}`);
  };

  // Button 4: สร้างภาพที่ยังไม่มี
  const handleBatchAllMissing = () => {
    const targets = activeProducts.filter((p) => !hasUniqueImage(p));
    void runSequentialBatch(targets, 'เมนูที่ยังไม่มีภาพทั้งหมด');
  };

  // Button 6: ตรวจสอบภาพซ้ำ
  const handleRunDuplicateAudit = async () => {
    setAuditing(true);
    setFeedback(null);
    try {
      const payload = activeProducts.map((p) => ({
        id: p.id,
        nameTh: p.nameTh,
        categoryId: p.categoryId,
        imageUrl: getEffectiveImageUrl(p),
      }));
      const res = await auditMenuImages(payload, firebaseUser);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error || 'ไม่สามารถตรวจสอบภาพซ้ำได้' });
        return;
      }
      setAuditResult(res);
      setShowAuditModal(true);
      await loadStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างตรวจสอบภาพซ้ำ',
      });
    } finally {
      setAuditing(false);
    }
  };

  // Export Commercial Photography Prompt Pack (JSON) for selected category or all 219 items
  const handleExportPromptPack = () => {
    const targets =
      selectedCategoryId === 'all'
        ? activeProducts
        : activeProducts.filter((p) => p.categoryId === selectedCategoryId);

    const pack = targets.map((p) => {
      const cat = categoryMap.get(p.categoryId);
      const spec = buildMenuImagePrompt({
        productId: p.id,
        productNameTh: p.nameTh,
        categoryId: p.categoryId,
        categoryNameTh: cat?.nameTh,
      });
      return {
        productId: p.id,
        categoryId: p.categoryId,
        categoryNameTh: cat?.nameTh ?? '',
        categorySlug: spec.categorySlug,
        targetPath: spec.targetPath,
        nameTh: p.nameTh,
        regularPrice: p.regularPrice,
        aspectRatio: '1:1',
        resolution: '1024x1024',
        prompt: spec.prompt,
        negativePrompt: spec.negativePrompt,
      };
    });

    const slugSuffix =
      selectedCategoryId === 'all' ? `all-${pack.length}` : getCategoryFolderSpec(selectedCategoryId).slug;
    downloadTextFile(
      `loftbar-rama5-menu-prompts-${slugSuffix}.json`,
      JSON.stringify(
        {
          brand: 'LOFT BAR RAMA 5',
          generatedAt: new Date().toISOString(),
          totalItems: pack.length,
          format: '1:1 (1024x1024) Commercial Food & Drink Photography',
          items: pack,
        },
        null,
        2
      ),
      'application/json;charset=utf-8'
    );
    setFeedback({
      type: 'success',
      text: `ส่งออกชุด Commercial Prompt (${pack.length} เมนู) เรียบร้อยแล้ว`,
    });
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const openInspector = (product: ProductDoc) => {
    const cat = categoryMap.get(product.categoryId);
    setInspectedProduct(product);
    setActivePromptAnalysis(
      buildMenuImagePrompt({
        productId: product.id,
        productNameTh: product.nameTh,
        categoryId: product.categoryId,
        categoryNameTh: cat?.nameTh,
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Hidden File Input shared by per-item "อัปโหลดภาพเอง" buttons */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => void handleManualFileSelected(e)}
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em] text-[#35E8FF]">
            LOFT BAR RAMA 5 · MENU IMAGE DESIGN SYSTEM
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            สตูดิโอภาพเมนูอาหารและเครื่องดื่ม ({stats.total} รายการ · 18 หมวดหมู่)
          </h1>
          <p className="mt-1.5 text-sm text-[#B7BDCC]">
            จัดเก็บภาพ 1:1 (1024×1024) แยกตามรหัสสินค้าใน{' '}
            <code className="font-mono-tabular text-xs text-[#F4C76A]">/menu/&lt;category&gt;/&lt;productId&gt;</code>{' '}
            ทำงานทีละ 1 รายการ พร้อมตรวจสอบภาพซ้ำด้วย SHA-256 และอัปโหลดภาพเองได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportPromptPack}>
            <Download className="h-4 w-4 text-[#F4C76A]" />
            <span>ส่งออก Prompt Pack</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadStatus()}
            disabled={loadingStatus}
          >
            <RefreshCw className={`h-4 w-4 text-[#35E8FF] ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>รีเฟรชคลังภาพ</span>
          </Button>
        </div>
      </div>

      {/* Paid API Notice Banner (Transparent & Honest) */}
      {statusData && !statusData.aiImageGenerationAvailable && (
        <div className="rounded-2xl border border-[#F4C76A]/35 bg-[#F4C76A]/8 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Camera className="h-5 w-5 text-[#F4C76A] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#F4F1EA] leading-relaxed">
              <strong className="text-[#F4C76A]">โหมด Commercial Prompt Studio &amp; Custom Upload พร้อมใช้งานครบ {stats.total} เมนู:</strong>{' '}
              ระบบวิเคราะห์วัตถุดิบและสร้าง Prompt 1:1 เฉพาะแต่ละเมนูให้ครบทุกจาน สามารถคัดลอก Prompt / ส่งออก Prompt Pack หรือกด{' '}
              <span className="font-semibold text-[#35E8FF]">อัปโหลดภาพเอง</span> เพื่อบันทึกเข้าโฟลเดอร์แยกหมวดหมู่และซิงก์ขึ้นหน้าเมนูทันที
            </div>
          </div>
        </div>
      )}

      {/* KPI Strip + Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card variant="surface" className="p-4">
          <p className="text-xs text-[#9BA5BC]">เมนูทั้งหมดในระบบ</p>
          <p className="mt-1 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            {stats.total}
          </p>
          <p className="mt-1 text-[11px] text-[#7C8499]">18 โฟลเดอร์หมวดหมู่</p>
        </Card>

        <Card variant="surface" className="p-4">
          <p className="text-xs text-[#9BA5BC]">มีภาพเฉพาะเมนูแล้ว</p>
          <p className="mt-1 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#35D99A]">
            {stats.readyCount}
            <span className="text-sm font-medium text-[#7C8499] ml-1.5">({stats.pct}%)</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#35E8FF] to-[#35D99A] transition-all duration-300"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </Card>

        <Card variant="surface" className="p-4">
          <p className="text-xs text-[#9BA5BC]">ยังไม่มีภาพเฉพาะเมนู</p>
          <p className="mt-1 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#F4C76A]">
            {stats.missingCount}
          </p>
          <p className="mt-1 text-[11px] text-[#7C8499]">รอสร้างหรืออัปโหลด</p>
        </Card>

        <Card variant="surface" className="p-4">
          <p className="text-xs text-[#9BA5BC]">ตรวจสอบภาพซ้ำ (Hash/URL)</p>
          <p
            className={`mt-1 font-mono-tabular text-2xl sm:text-3xl font-bold ${
              stats.duplicateCount > 0 ? 'text-[#FF5577]' : 'text-[#35E8FF]'
            }`}
          >
            {stats.duplicateCount}
          </p>
          <p className="mt-1 text-[11px] text-[#7C8499]">
            {stats.duplicateCount > 0 ? 'พบรายการภาพซ้ำกัน' : 'ยังไม่พบภาพซ้ำกัน'}
          </p>
        </Card>
      </div>

      {/* Main Batch Control Bar (All Required Admin Actions + Pause/Resume/Stop) */}
      <Card variant="surface" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            disabled={queueRunning || busyProductId !== null}
            onClick={() => void handleGenerateNextMissing()}
          >
            <Sparkles className="h-4 w-4" />
            <span>สร้างภาพรายการถัดไป</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={queueRunning || busyProductId !== null}
            onClick={handleBatchCurrentCategory}
          >
            <Layers className="h-4 w-4 text-[#35E8FF]" />
            <span>สร้างภาพทั้งหมวดหมู่</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={queueRunning || busyProductId !== null || stats.missingCount === 0}
            onClick={handleBatchAllMissing}
          >
            <ImageIcon className="h-4 w-4 text-[#FF2E93]" />
            <span>สร้างภาพที่ยังไม่มี ({stats.missingCount})</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={auditing}
            onClick={() => void handleRunDuplicateAudit()}
          >
            <ShieldCheck className="h-4 w-4 text-[#35D99A]" />
            <span>{auditing ? 'กำลังตรวจสอบ...' : 'ตรวจสอบภาพซ้ำ'}</span>
          </Button>

          {queueRunning && (
            <div className="ml-auto flex items-center gap-2">
              {!queuePaused ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    pauseRef.current = true;
                    setQueuePaused(true);
                  }}
                >
                  <Pause className="h-4 w-4 text-[#F4C76A]" />
                  <span>พักคิว</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    pauseRef.current = false;
                    setQueuePaused(false);
                  }}
                >
                  <Play className="h-4 w-4" />
                  <span>ทำต่อ</span>
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  stopRef.current = true;
                  pauseRef.current = false;
                }}
              >
                <Square className="h-3.5 w-3.5" />
                <span>หยุด</span>
              </Button>
            </div>
          )}
        </div>

        {/* Sequential Queue Live Progress */}
        {queueRunning && (
          <div className="rounded-xl border border-[#35E8FF]/30 bg-[#080B14]/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#35E8FF] font-semibold">
                {queuePaused ? 'พักการทำงานชั่วคราว' : 'กำลังทำงานทีละ 1 รายการ'} ·{' '}
                {queueCurrentProduct?.nameTh ?? ''}
              </span>
              <span className="font-mono-tabular text-[#F4F1EA]">
                {queueCompleted} / {queueTotal}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF2E93] via-[#35E8FF] to-[#F4C76A] transition-all duration-200"
                style={{
                  width: `${queueTotal > 0 ? Math.round((queueCompleted / queueTotal) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 ${
              feedback.type === 'success'
                ? 'border-[#35D99A]/35 bg-[#35D99A]/10 text-[#84F3C8]'
                : feedback.type === 'warning'
                  ? 'border-[#F4C76A]/35 bg-[#F4C76A]/10 text-[#FCE0A6]'
                  : 'border-[#FF5577]/35 bg-[#FF5577]/10 text-[#FF8DA1]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="ปิดข้อความแจ้งเตือน"
              className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </Card>

      {/* Search + Status Filters + 18 Category Folder Pills */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C8499]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อเมนู รหัสสินค้า (เช่น prod_001) หรือหมวดหมู่..."
              className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#0D1220] pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF]/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0D1220] p-1">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'missing', label: 'ยังไม่มีภาพ' },
                { id: 'ready', label: 'มีภาพแล้ว' },
                { id: 'duplicate', label: 'ภาพซ้ำ' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[#35E8FF] text-[#080B14] font-semibold'
                    : 'text-[#B7BDCC] hover:text-[#F4F1EA]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* 18 Category Folder Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`shrink-0 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'border-[#F4C76A] bg-[#F4C76A]/18 text-[#FCE0A6]'
                : 'border-white/[0.08] bg-[#0D1220] text-[#B7BDCC] hover:border-white/20'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>ทุกหมวดหมู่</span>
            <span className="font-mono-tabular text-[11px] opacity-80">
              {stats.readyCount}/{stats.total}
            </span>
          </button>

          {MENU_CATEGORY_FOLDERS.map((folder) => {
            const cStat = stats.perCategory.get(folder.categoryId) ?? { total: 0, ready: 0 };
            const isSelected = selectedCategoryId === folder.categoryId;
            return (
              <button
                key={folder.categoryId}
                type="button"
                onClick={() => setSelectedCategoryId(folder.categoryId)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#35E8FF] bg-[#35E8FF]/18 text-[#7DF7FF]'
                    : 'border-white/[0.08] bg-[#0D1220] text-[#B7BDCC] hover:border-white/20'
                }`}
              >
                <span>{folder.nameTh}</span>
                <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-black/30">
                  {cStat.ready}/{cStat.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Image Grid */}
      {filteredProducts.length === 0 ? (
        <Card variant="surface" className="py-14 text-center">
          <ImageIcon className="mx-auto h-9 w-9 text-[#7C8499]" />
          <p className="mt-3 text-sm text-[#B7BDCC]">ไม่พบรายการเมนูที่ตรงกับเงื่อนไขการค้นหา</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const ready = hasUniqueImage(product);
            const effectiveUrl = getEffectiveImageUrl(product);
            const folderSpec = getCategoryFolderSpec(product.categoryId);
            const isDup = duplicateProductIdSet.has(product.id);
            const isUploading = uploadingProductId === product.id;
            const isBusy = busyProductId === product.id;

            return (
              <Card
                key={product.id}
                variant="surface"
                padded={false}
                className={`overflow-hidden flex flex-col justify-between transition-colors ${
                  isDup
                    ? 'border-[#FF5577]/60'
                    : ready
                      ? 'border-[#35D99A]/30'
                      : 'border-white/[0.08]'
                }`}
              >
                {/* 1:1 Image Preview Frame */}
                <div>
                  <button
                    type="button"
                    onClick={() => openInspector(product)}
                    className="group relative block aspect-square w-full overflow-hidden bg-[#080B14] border-b border-white/[0.06] cursor-pointer"
                  >
                    {ready ? (
                      <SafeImage
                        src={effectiveUrl}
                        alt={product.nameTh}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-5 text-center bg-gradient-to-b from-[#0E1322] to-[#080B14]">
                        <CategoryMenuIcon
                          categoryId={product.categoryId}
                          categoryName={folderSpec.nameTh}
                          size="lg"
                        />
                        <span className="text-[11px] font-medium text-[#7C8499]">
                          ยังไม่มีภาพ 1:1 เฉพาะเมนู
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#35E8FF]/80">
                          {folderSpec.folderPath}/{product.id}.png
                        </span>
                      </div>
                    )}

                    {/* Top status badge */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#080B14]/85 text-[#B7BDCC] border border-white/10">
                        {product.id}
                      </span>
                      {isDup ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FF5577] text-white">
                          <AlertTriangle className="h-3 w-3" />
                          ภาพซ้ำ
                        </span>
                      ) : ready ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#35D99A]/90 text-[#080B14]">
                          <CheckCircle2 className="h-3 w-3" />
                          พร้อมแสดง
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#F4C76A]/20 text-[#F4C76A] border border-[#F4C76A]/35">
                          รอภาพ
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Product Meta */}
                  <div className="p-3.5">
                    <p className="text-[11px] text-[#35E8FF] truncate">{folderSpec.nameTh}</p>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#F4F1EA] leading-snug line-clamp-2">
                      {product.nameTh}
                    </h3>
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-semibold text-[#F4C76A]">
                        {product.priceNote
                          ? product.priceNote
                          : `฿${product.regularPrice.toLocaleString('th-TH')}`}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#7C8499] truncate max-w-[130px]">
                        /{folderSpec.slug}/
                      </span>
                    </div>
                  </div>
                </div>

                {/* Per-Item Controls: สร้างภาพเมนูนี้ / สร้างภาพใหม่ + อัปโหลดภาพเอง */}
                <div className="px-3.5 pb-3.5 pt-2 border-t border-white/[0.06] flex items-center gap-2">
                  <button
                    type="button"
                    disabled={queueRunning || isBusy || isUploading}
                    onClick={() => void handleGenerateSingle(product)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#35E8FF]/15 border border-[#35E8FF]/35 px-2.5 py-2 text-[11px] font-semibold text-[#7DF7FF] hover:bg-[#35E8FF]/25 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {isBusy ? 'กำลังประมวลผล...' : ready ? 'สร้างภาพใหม่' : 'สร้างภาพเมนูนี้'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isUploading || isBusy}
                    onClick={() => triggerManualUpload(product)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#F4C76A]/15 border border-[#F4C76A]/35 px-2.5 py-2 text-[11px] font-semibold text-[#FCE0A6] hover:bg-[#F4C76A]/25 disabled:opacity-50 transition-colors cursor-pointer"
                    title="อัปโหลดภาพเองสำหรับเมนูนี้"
                  >
                    <Upload className="h-3.5 w-3.5 shrink-0" />
                    <span>{isUploading ? '...' : 'อัปโหลดภาพเอง'}</span>
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Recent Sequential Queue Log */}
      {queueLogs.length > 0 && (
        <Card variant="surface" className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F4F1EA]">
              บันทึกล่าสุดจากการทำงานทีละรายการ ({queueLogs.length})
            </h2>
            <button
              type="button"
              onClick={() => setQueueLogs([])}
              className="text-xs text-[#7C8499] hover:text-[#F4F1EA] cursor-pointer"
            >
              ล้างประวัติ
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {queueLogs.map((entry, idx) => (
              <div
                key={`${entry.productId}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#080B14]/70 border border-white/[0.06] px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-mono-tabular text-[#35E8FF] mr-2">{entry.productId}</span>
                  <span className="font-medium text-[#F4F1EA] mr-2">{entry.productNameTh}</span>
                  <span className="text-[#9BA5BC]">{entry.message}</span>
                </div>
                <span className="font-mono-tabular text-[10px] text-[#7C8499] shrink-0">
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Per-Item Prompt Studio & Upload Inspector Modal */}
      {inspectedProduct && activePromptAnalysis && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/88 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl border border-white/15 bg-[#0F1322] p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono-tabular text-xs text-[#35E8FF]">
                  {inspectedProduct.id} · {activePromptAnalysis.targetPath}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#F4F1EA]">
                  {inspectedProduct.nameTh}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedProduct(null)}
                className="p-1.5 text-[#9BA5BC] hover:text-[#F4F1EA] cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
              {/* 1:1 Preview */}
              <div className="md:col-span-2 space-y-3">
                <div className="aspect-square w-full overflow-hidden rounded-xl border border-white/15 bg-[#080B14] flex items-center justify-center">
                  {hasUniqueImage(inspectedProduct) ? (
                    <SafeImage
                      src={getEffectiveImageUrl(inspectedProduct)}
                      alt={inspectedProduct.nameTh}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="p-6 text-center space-y-2">
                      <CategoryMenuIcon
                        categoryId={inspectedProduct.categoryId}
                        categoryName={categoryMap.get(inspectedProduct.categoryId)?.nameTh ?? ''}
                        size="lg"
                        className="mx-auto"
                      />
                      <p className="text-xs text-[#9BA5BC]">1024 × 1024 (1:1)</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={uploadingProductId === inspectedProduct.id}
                    onClick={() => triggerManualUpload(inspectedProduct)}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploadingProductId === inspectedProduct.id
                        ? 'กำลังอัปโหลด...'
                        : 'อัปโหลดภาพเอง (1:1 PNG/JPG/WebP)'}
                    </span>
                  </Button>

                  {manifestItems[inspectedProduct.id] && (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busyProductId === inspectedProduct.id}
                      onClick={() => void handleDeleteStoredImage(inspectedProduct)}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>ลบภาพเฉพาะเมนูนี้</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Tailored Commercial Photography Prompt */}
              <div className="md:col-span-3 space-y-3.5">
                <div className="rounded-xl border border-white/[0.08] bg-[#080B14] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F4C76A]">
                      Commercial Food Photography Prompt (1:1 · 1024×1024)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(`prompt-${inspectedProduct.id}`, activePromptAnalysis.prompt)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#35E8FF]/15 px-2.5 py-1 text-[11px] font-semibold text-[#7DF7FF] hover:bg-[#35E8FF]/25 cursor-pointer"
                    >
                      {copiedId === `prompt-${inspectedProduct.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>คัดลอก Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-[#D4DAE8] leading-relaxed select-all">
                    {activePromptAnalysis.prompt}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#080B14] p-3.5 space-y-1">
                  <span className="text-[11px] font-semibold text-[#FF8DA1]">
                    Negative Prompt (ห้ามข้อความ / ราคา / โลโก้ / ลายน้ำ)
                  </span>
                  <p className="text-[11px] text-[#9BA5BC] leading-relaxed">
                    {activePromptAnalysis.negativePrompt}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#080B14] p-3 text-[11px] text-[#B7BDCC] space-y-1">
                  <p>
                    <strong className="text-[#F4F1EA]">การจัดเก็บแยกหมวดหมู่:</strong>{' '}
                    <code className="font-mono-tabular text-[#35E8FF]">
                      {activePromptAnalysis.targetPath}
                    </code>
                  </p>
                  <p>
                    <strong className="text-[#F4F1EA]">รูปแบบการจัดแสง:</strong>{' '}
                    {activePromptAnalysis.vesselAndPlating}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate & Coverage Audit Report Modal */}
      {showAuditModal && auditResult && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/88 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0F1322] p-6 max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#35D99A]" />
                <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
                  รายงานตรวจสอบภาพซ้ำและความครบถ้วน ({auditResult.totalProducts} เมนู)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-1.5 text-[#9BA5BC] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl bg-[#080B14] border border-white/[0.08] p-3">
                <p className="text-[11px] text-[#9BA5BC]">ภาพพร้อมใช้</p>
                <p className="font-mono-tabular text-xl font-bold text-[#35D99A]">
                  {auditResult.uniqueReadyCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.08] p-3">
                <p className="text-[11px] text-[#9BA5BC]">ยังไม่มีภาพ</p>
                <p className="font-mono-tabular text-xl font-bold text-[#F4C76A]">
                  {auditResult.missingOrPlaceholderCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.08] p-3">
                <p className="text-[11px] text-[#9BA5BC]">URL ซ้ำ</p>
                <p className="font-mono-tabular text-xl font-bold text-[#FF5577]">
                  {auditResult.duplicateUrlGroupCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.08] p-3">
                <p className="text-[11px] text-[#9BA5BC]">ไฟล์ Hash ซ้ำ</p>
                <p className="font-mono-tabular text-xl font-bold text-[#FF5577]">
                  {auditResult.duplicateHashGroupCount}
                </p>
              </div>
            </div>

            {auditResult.duplicateUrlGroups.length === 0 &&
            auditResult.duplicateHashGroups.length === 0 &&
            auditResult.brokenFileCount === 0 ? (
              <div className="rounded-xl border border-[#35D99A]/35 bg-[#35D99A]/10 p-4 text-sm text-[#84F3C8]">
                ไม่พบภาพซ้ำหรือไฟล์ภาพเสียหายในรายการที่อัปโหลดแล้วทั้งหมด (ทุกไฟล์มี SHA-256 และ URL เฉพาะตัว 1:1)
              </div>
            ) : (
              <div className="space-y-3">
                {auditResult.duplicateHashGroups.map((grp) => (
                  <div
                    key={grp.sha256}
                    className="rounded-xl border border-[#FF5577]/35 bg-[#FF5577]/10 p-3 text-xs text-[#FF8DA1]"
                  >
                    <p className="font-semibold">
                      พบไฟล์ภาพเหมือนกัน (SHA-256: {grp.sha256.slice(0, 12)}…)
                    </p>
                    <p className="mt-1 font-mono-tabular">
                      รหัสสินค้า: {grp.productIds.join(', ')}
                    </p>
                  </div>
                ))}
                {auditResult.duplicateUrlGroups.map((grp) => (
                  <div
                    key={grp.imageUrl}
                    className="rounded-xl border border-[#FF5577]/35 bg-[#FF5577]/10 p-3 text-xs text-[#FF8DA1]"
                  >
                    <p className="font-semibold">พบ URL ภาพซ้ำกัน: {grp.imageUrl}</p>
                    <p className="mt-1 font-mono-tabular">
                      รหัสสินค้า: {grp.productIds.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              {auditResult.duplicateHashGroupCount + auditResult.duplicateUrlGroupCount > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('duplicate');
                    setShowAuditModal(false);
                  }}
                >
                  กรองดูเฉพาะภาพซ้ำ
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => setShowAuditModal(false)}>
                ปิดรายงาน
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
