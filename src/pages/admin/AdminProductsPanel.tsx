import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useCosting } from '../../context/CostingContext';
import { MENU_NAME_CORRECTIONS_TH } from '../../data/loftBarMasterCatalog';
import {
  createProduct,
  duplicateProduct,
  hardDeleteProduct,
  syncCorrectedMenuNamesInFirestore,
  updateProduct,
} from '../../services/firestoreCatalog';
import { ProductDoc, ProductStatus } from '../../types/catalog';
import { saveLocalMediaFile } from '../../utils/localMediaStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/ui/SafeImage';

type SortKey = 'order' | 'price_asc' | 'price_desc' | 'name_asc' | 'newest';

function formatThb(value: number): string {
  return `฿${value.toLocaleString('th-TH')}`;
}

export function AdminProductsPanel() {
  const { actor, account, isManagerOrAbove, isOwner } = useAuth();
  const {
    categories,
    products,
    productImages,
    firestoreProductCount,
    firestoreCategoryCount,
    legacyMisspelledProducts,
  } = useCatalog();
  const { recipeAnalysisByProductId } = useCosting();

  const liveCategories = useMemo(
    () => (firestoreCategoryCount > 0 ? categories : []),
    [categories, firestoreCategoryCount]
  );
  const liveProducts = useMemo(
    () => (firestoreProductCount > 0 ? products : []),
    [products, firestoreProductCount]
  );

  const catNameById = useMemo(
    () => new Map(liveCategories.map((c) => [c.id, c.nameTh])),
    [liveCategories]
  );

  const [viewMode, setViewMode] = useState<'active' | 'trash'>('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [sortKey, setSortKey] = useState<SortKey>('order');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<ProductDoc | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [syncingSpelling, setSyncingSpelling] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const productPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const handleSyncMenuSpelling = async () => {
    if (!actor || !isManagerOrAbove || legacyMisspelledProducts.length === 0 || syncingSpelling) return;
    setSyncingSpelling(true);
    setFeedback(null);
    try {
      const updatedCount = await syncCorrectedMenuNamesInFirestore(actor, legacyMisspelledProducts);
      setFeedback(`อัปเดตคำสะกดชื่อเมนูลงฐานข้อมูล Firestore สำเร็จแล้ว ${updatedCount} รายการ`);
    } catch {
      setFeedback('ไม่สามารถอัปเดตชื่อเมนูลง Firestore ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSyncingSpelling(false);
    }
  };

  const handleProductPhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingPhoto(true);
    try {
      const { uri } = await saveLocalMediaFile(file);
      setFormState((s) => ({ ...s, imageUrl: uri }));
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const [formState, setFormState] = useState({
    categoryId: '',
    nameTh: '',
    nameEn: '',
    description: '',
    regularPrice: '0',
    specialPrice: '',
    priceNote: '',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable as string,
    status: 'available' as ProductStatus,
    isVisibleOnWeb: true,
    isFeatured: false,
    displayOrder: 1,
  });

  const canStaffToggleStock =
    actor?.role === 'STAFF' && Boolean(account?.staffCanEditStock);

  const trashCount = useMemo(
    () => liveProducts.filter((p) => p.isDeleted).length,
    [liveProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = liveProducts.filter((p) => {
      if (viewMode === 'trash' ? !p.isDeleted : p.isDeleted) return false;
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const catName = catNameById.get(p.categoryId) ?? '';
        const hay = `${p.id} ${p.nameTh} ${p.nameEn} ${p.description} ${catName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortKey === 'price_asc') return a.regularPrice - b.regularPrice;
      if (sortKey === 'price_desc') return b.regularPrice - a.regularPrice;
      if (sortKey === 'name_asc') return a.nameTh.localeCompare(b.nameTh, 'th');
      if (sortKey === 'newest') {
        const tA = a.updatedAt?.toMillis?.() ?? 0;
        const tB = b.updatedAt?.toMillis?.() ?? 0;
        return tB - tA;
      }
      return a.displayOrder - b.displayOrder;
    });
  }, [liveProducts, viewMode, categoryFilter, statusFilter, searchTerm, sortKey, catNameById]);

  const openCreateModal = () => {
    setEditingProd(null);
    setFormState({
      categoryId: liveCategories[0]?.id ?? '',
      nameTh: '',
      nameEn: '',
      description: '',
      regularPrice: '0',
      specialPrice: '',
      priceNote: '',
      imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
      status: 'available',
      isVisibleOnWeb: true,
      isFeatured: false,
      displayOrder: liveProducts.length + 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (prod: ProductDoc) => {
    setEditingProd(prod);
    setFormState({
      categoryId: prod.categoryId,
      nameTh: prod.nameTh,
      nameEn: prod.nameEn,
      description: prod.description,
      regularPrice: String(prod.regularPrice),
      specialPrice: prod.specialPrice !== null ? String(prod.specialPrice) : '',
      priceNote: prod.priceNote,
      imageUrl: prod.imageUrl || LOFT_BRAND_IMAGES.culinaryTable,
      status: prod.status,
      isVisibleOnWeb: prod.isVisibleOnWeb,
      isFeatured: prod.isFeatured,
      displayOrder: prod.displayOrder,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isManagerOrAbove) return;
    if (!formState.categoryId) {
      setFeedback('กรุณาสร้างหรือเลือกหมวดหมู่สินค้าก่อน');
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const parsedRegular = Math.max(0, Number(formState.regularPrice) || 0);
    const parsedSpecial =
      formState.specialPrice.trim() === ''
        ? null
        : Math.max(0, Number(formState.specialPrice) || 0);

    try {
      if (editingProd) {
        await updateProduct(actor, editingProd, {
          categoryId: formState.categoryId,
          nameTh: formState.nameTh,
          nameEn: formState.nameEn,
          description: formState.description,
          regularPrice: parsedRegular,
          specialPrice: parsedSpecial,
          priceNote: formState.priceNote,
          imageUrl: formState.imageUrl,
          status: formState.status,
          isVisibleOnWeb: formState.isVisibleOnWeb,
          isFeatured: formState.isFeatured,
          displayOrder: formState.displayOrder,
        });
        setFeedback(`อัปเดตสินค้า "${formState.nameTh}" เรียบร้อยแล้ว (ซิงค์หน้าเว็บอัตโนมัติ)`);
      } else {
        await createProduct(actor, {
          categoryId: formState.categoryId,
          nameTh: formState.nameTh,
          nameEn: formState.nameEn,
          description: formState.description,
          regularPrice: parsedRegular,
          specialPrice: parsedSpecial,
          priceNote: formState.priceNote,
          imageUrl: formState.imageUrl,
          status: formState.status,
          isVisibleOnWeb: formState.isVisibleOnWeb,
          isFeatured: formState.isFeatured,
          displayOrder: formState.displayOrder,
        });
        setFeedback(`เพิ่มสินค้า "${formState.nameTh}" สำเร็จแล้ว`);
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกสินค้าได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatus = async (prod: ProductDoc, nextStatus: ProductStatus) => {
    if (!actor) return;
    if (!isManagerOrAbove && !canStaffToggleStock) return;
    try {
      await updateProduct(actor, prod, { status: nextStatus });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'เปลี่ยนสถานะไม่สำเร็จ');
    }
  };

  const handleToggleField = async (
    prod: ProductDoc,
    field: 'isVisibleOnWeb' | 'isFeatured'
  ) => {
    if (!actor || !isManagerOrAbove) return;
    await updateProduct(actor, prod, { [field]: !prod[field] });
  };

  const handleDuplicate = async (prod: ProductDoc) => {
    if (!actor || !isManagerOrAbove) return;
    await duplicateProduct(actor, prod);
    setFeedback(`คัดลอกสินค้า "${prod.nameTh}" แล้ว (ซ่อนไว้รอตรวจสอบ)`);
  };

  const handleSoftDelete = async (prod: ProductDoc) => {
    if (!actor || !isManagerOrAbove) return;
    await updateProduct(actor, prod, { isDeleted: true, isVisibleOnWeb: false });
    setFeedback(`ย้าย "${prod.nameTh}" ไปยังถังขยะแล้ว (OWNER สามารถกู้คืนได้)`);
  };

  const handleRestore = async (prod: ProductDoc) => {
    if (!actor || !isOwner) return;
    await updateProduct(actor, prod, { isDeleted: false, isVisibleOnWeb: true });
    setFeedback(`กู้คืนสินค้า "${prod.nameTh}" เรียบร้อยแล้ว`);
  };

  const handlePermanentDelete = async (prod: ProductDoc) => {
    if (!actor || !isOwner) return;
    await hardDeleteProduct(actor, prod);
    setFeedback(`ลบสินค้า "${prod.nameTh}" ออกจากฐานข้อมูลถาวรแล้ว`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            จัดการสินค้า ({liveProducts.filter((p) => !p.isDeleted).length})
          </h1>
          <p className="mt-1 text-sm text-[#9C988E]">
            เพิ่ม แก้ไข ราคา รูปภาพ สถานะสต็อก และเลือกแสดงบนหน้าแรก — อัปเดตหน้าเว็บลูกค้าทันที
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isManagerOrAbove && (
            <div className="flex items-center rounded-xl bg-[#141A27] border border-white/[0.08] p-1">
              <button
                type="button"
                onClick={() => setViewMode('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  viewMode === 'active'
                    ? 'bg-white/[0.12] text-[#F4F1EA]'
                    : 'text-[#B7BDCC] hover:text-[#F4F1EA]'
                }`}
              >
                รายการปกติ
              </button>
              <button
                type="button"
                onClick={() => setViewMode('trash')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  viewMode === 'trash'
                    ? 'bg-[#FF5577]/20 text-[#FF5577]'
                    : 'text-[#B7BDCC] hover:text-[#F4F1EA]'
                }`}
              >
                ถังขยะ ({trashCount})
              </button>
            </div>
          )}

          {isManagerOrAbove && (
            <Button
              variant="primary"
              size="sm"
              disabled={liveCategories.length === 0}
              onClick={openCreateModal}
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มสินค้าใหม่</span>
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {isManagerOrAbove && legacyMisspelledProducts.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#35E8FF]/35 bg-[#35E8FF]/10 px-4 py-3">
          <div className="text-xs sm:text-sm text-[#D7F7FF] space-y-0.5">
            <p className="font-semibold text-[#F8F6F0]">
              พบชื่อเมนูใน Firestore ที่สะกดแบบเดิม {legacyMisspelledProducts.length} รายการ
            </p>
            <p className="text-xs text-[#A5E7F5]">
              {legacyMisspelledProducts
                .map((p) => `${p.nameTh} → ${MENU_NAME_CORRECTIONS_TH[p.nameTh.trim()]}`)
                .join(' · ')}
            </p>
          </div>
          <Button
            variant="cyan"
            size="sm"
            disabled={syncingSpelling}
            onClick={() => void handleSyncMenuSpelling()}
            className="shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {syncingSpelling ? 'กำลังซิงก์ลง Firestore...' : 'อัปเดตชื่อที่ถูกต้องลง Firestore'}
            </span>
          </Button>
        </div>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C7A74]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า หรือ ID..."
            className="h-11 w-full rounded-xl bg-[#0F1117] border border-white/[0.1] pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C7A74] focus:border-[#E5A93C] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-11 rounded-xl bg-[#0F1117] border border-white/[0.1] px-3 text-sm text-[#F4F1EA]"
        >
          <option value="all">ทุกหมวดหมู่ ({liveCategories.length})</option>
          {liveCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameTh}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductStatus)}
          className="h-11 rounded-xl bg-[#0F1117] border border-white/[0.1] px-3 text-sm text-[#F4F1EA]"
        >
          <option value="all">ทุกสถานะการขาย</option>
          <option value="available">เปิดขาย (พร้อมเสิร์ฟ)</option>
          <option value="out_of_stock">สินค้าหมดชั่วคราว</option>
          <option value="disabled">ปิดการขาย</option>
        </select>

        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="h-11 rounded-xl bg-[#0F1117] border border-white/[0.1] px-3 text-sm text-[#F4F1EA]"
        >
          <option value="order">เรียงตามลำดับสินค้า</option>
          <option value="price_asc">ราคา: ต่ำ → สูง</option>
          <option value="price_desc">ราคา: สูง → ต่ำ</option>
          <option value="name_asc">ชื่อสินค้า (ก–ฮ)</option>
          <option value="newest">แก้ไขล่าสุด</option>
        </select>
      </div>

      {/* Product Data Table (Desktop) & Card List (Mobile) */}
      <Card variant="surface" padded={false}>
        {filteredProducts.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-[#7C8499]">
            {viewMode === 'trash'
              ? 'ไม่มีสินค้าในถังขยะ'
              : liveProducts.length === 0
                ? 'ยังไม่มีสินค้าใน Firestore — ไปที่หน้าภาพรวมคลังเมนูเพื่อนำเข้าเมนู LOFT BAR ทั้ง 214 รายการในคลิกเดียว'
                : 'ไม่พบสินค้าที่ตรงกับตัวกรอง'}
          </p>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-white/[0.08] text-[11px] text-[#7C8499]">
                  <tr>
                    <th className="px-5 py-3 font-medium">สินค้า</th>
                    <th className="px-4 py-3 font-medium">หมวดหมู่</th>
                    <th className="px-4 py-3 font-medium text-right">ราคาขาย (THB)</th>
                    {isManagerOrAbove && (
                      <th className="px-4 py-3 font-medium text-right">ต้นทุน / กำไร (ภายใน)</th>
                    )}
                    <th className="px-4 py-3 font-medium">สถานะ</th>
                    <th className="px-4 py-3 font-medium">หน้าเว็บ</th>
                    <th className="px-5 py-3 font-medium text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filteredProducts.map((prod) => {
                    const analysis = isManagerOrAbove
                      ? recipeAnalysisByProductId.get(prod.id)
                      : undefined;
                    return (
                      <tr key={prod.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#F4F1EA]">{prod.nameTh}</p>
                          <p className="font-mono-tabular text-[11px] text-[#7C8499]">
                            {prod.id}
                            {prod.updatedByName ? ` · แก้ไขโดย ${prod.updatedByName}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#B7BDCC] whitespace-nowrap">
                          {catNameById.get(prod.categoryId) ?? prod.categoryId}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular whitespace-nowrap">
                          {prod.priceNote ? (
                            <span className="text-xs text-[#F4C76A]">{prod.priceNote}</span>
                          ) : prod.specialPrice !== null && prod.specialPrice < prod.regularPrice ? (
                            <div>
                              <span className="text-[#7C8499] line-through text-[11px] mr-1.5">
                                {formatThb(prod.regularPrice)}
                              </span>
                              <span className="font-semibold text-[#F4C76A]">
                                {formatThb(prod.specialPrice)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#F4F1EA]">{formatThb(prod.regularPrice)}</span>
                          )}
                        </td>
                        {isManagerOrAbove && (
                          <td className="px-4 py-3.5 text-right font-mono-tabular whitespace-nowrap">
                            {analysis ? (
                              <div>
                                <span className="text-xs text-[#35E8FF]">
                                  ฿{analysis.totalRecipeCost.toFixed(0)}
                                </span>
                                <span className="mx-1 text-[#7C8499]">/</span>
                                <span
                                  className={`text-xs font-semibold ${
                                    analysis.isLossMaking
                                      ? 'text-[#FF5577]'
                                      : analysis.isOverTargetFoodCost
                                        ? 'text-[#F4C76A]'
                                        : 'text-[#35D99A]'
                                  }`}
                                >
                                  FC {analysis.foodCostPct.toFixed(0)}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#7C8499]">ยังไม่ผูกสูตร</span>
                            )}
                          </td>
                        )}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {viewMode === 'active' && (isManagerOrAbove || canStaffToggleStock) ? (
                            <select
                              aria-label={`สถานะ ${prod.nameTh}`}
                              value={prod.status}
                              onChange={(e) =>
                                void handleQuickStatus(prod, e.target.value as ProductStatus)
                              }
                              className="h-8 rounded-lg bg-[#080B14] border border-white/[0.12] px-2 text-xs text-[#F4F1EA] cursor-pointer"
                            >
                              <option value="available">เปิดขาย</option>
                              <option value="out_of_stock">สินค้าหมด</option>
                              {isManagerOrAbove && <option value="disabled">ปิดขาย</option>}
                            </select>
                          ) : (
                            <span className="text-xs text-[#B7BDCC]">
                              {prod.status === 'available'
                                ? 'เปิดขาย'
                                : prod.status === 'out_of_stock'
                                  ? 'สินค้าหมด'
                                  : 'ปิดขาย'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isManagerOrAbove && viewMode === 'active' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleToggleField(prod, 'isVisibleOnWeb')}
                                title={prod.isVisibleOnWeb ? 'แสดงบนเว็บ' : 'ซ่อนจากเว็บ'}
                                className="p-1.5 rounded-lg hover:bg-white/[0.06] cursor-pointer"
                              >
                                {prod.isVisibleOnWeb ? (
                                  <Eye className="h-4 w-4 text-[#35D99A]" />
                                ) : (
                                  <EyeOff className="h-4 w-4 text-[#7C8499]" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleField(prod, 'isFeatured')}
                                title={prod.isFeatured ? 'แสดงบนหน้าแรก' : 'ตั้งเป็นเมนูแนะนำ'}
                                className="p-1.5 rounded-lg hover:bg-white/[0.06] cursor-pointer"
                              >
                                <Sparkles
                                  className={`h-4 w-4 ${
                                    prod.isFeatured ? 'text-[#F4C76A]' : 'text-[#5C5A55]'
                                  }`}
                                />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#7C8499]">
                              {prod.isVisibleOnWeb ? 'แสดง' : 'ซ่อน'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {viewMode === 'active' ? (
                            isManagerOrAbove ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(prod)}
                                  title="แก้ไขสินค้า"
                                  className="p-2 rounded-lg text-[#B7BDCC] hover:text-[#F4C76A] hover:bg-white/[0.06] cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDuplicate(prod)}
                                  title="คัดลอกสินค้า"
                                  className="p-2 rounded-lg text-[#B7BDCC] hover:text-[#35E8FF] hover:bg-white/[0.06] cursor-pointer"
                                >
                                  <Copy className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleSoftDelete(prod)}
                                  title="ลบ (Soft Delete)"
                                  className="p-2 rounded-lg text-[#B7BDCC] hover:text-[#FF5577] hover:bg-white/[0.06] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#7C8499]">ดูอย่างเดียว</span>
                            )
                          ) : isOwner ? (
                            <div className="inline-flex items-center gap-2">
                              <Button
                                variant="cyan"
                                size="sm"
                                onClick={() => void handleRestore(prod)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>กู้คืน</span>
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => void handlePermanentDelete(prod)}
                              >
                                ลบถาวร
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#7C8499]">กู้คืนได้เฉพาะ OWNER</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card-based List */}
            <div className="divide-y divide-white/[0.06] md:hidden">
              {filteredProducts.map((prod) => {
                const analysis = isManagerOrAbove
                  ? recipeAnalysisByProductId.get(prod.id)
                  : undefined;
                return (
                  <div key={prod.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#F4F1EA]">{prod.nameTh}</p>
                        <p className="text-xs text-[#7C8499]">
                          {catNameById.get(prod.categoryId) ?? prod.categoryId}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-sm font-bold text-[#F4C76A] shrink-0">
                        {prod.priceNote || formatThb(prod.specialPrice ?? prod.regularPrice)}
                      </span>
                    </div>
                    {isManagerOrAbove && analysis && (
                      <div className="flex items-center justify-between text-xs font-mono-tabular bg-[#080B14] rounded-lg px-3 py-2">
                        <span className="text-[#35E8FF]">
                          ต้นทุน ฿{analysis.totalRecipeCost.toFixed(0)}
                        </span>
                        <span className="text-[#35D99A]">
                          กำไร ฿{analysis.grossMargin.toFixed(0)}
                        </span>
                        <span
                          className={
                            analysis.isOverTargetFoodCost ? 'text-[#FF5577]' : 'text-[#F4C76A]'
                          }
                        >
                          FC {analysis.foodCostPct.toFixed(0)}%
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#B7BDCC]">
                        {prod.status === 'available'
                          ? 'เปิดขาย'
                          : prod.status === 'out_of_stock'
                            ? 'สินค้าหมด'
                            : 'ปิดขาย'}
                      </span>
                      {isManagerOrAbove && viewMode === 'active' && (
                        <button
                          type="button"
                          onClick={() => openEditModal(prod)}
                          className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs text-[#35E8FF] cursor-pointer"
                        >
                          แก้ไขเมนู
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Product Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/85 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[#0F1117] border border-white/15 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                {editingProd ? `แก้ไขสินค้า (${editingProd.id})` : 'เพิ่มสินค้าใหม่'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#9C988E] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ชื่อสินค้า (ไทย) *</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={formState.nameTh}
                    onChange={(e) => setFormState((s) => ({ ...s, nameTh: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">
                    ชื่อภาษาอังกฤษ (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={formState.nameEn}
                    onChange={(e) => setFormState((s) => ({ ...s, nameEn: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">หมวดหมู่สินค้า *</label>
                  <select
                    required
                    value={formState.categoryId}
                    onChange={(e) => setFormState((s) => ({ ...s, categoryId: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {liveCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameTh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">สถานะสินค้า</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, status: e.target.value as ProductStatus }))
                    }
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    <option value="available">เปิดขาย (Available)</option>
                    <option value="out_of_stock">สินค้าหมด (Out of Stock)</option>
                    <option value="disabled">ปิดการขาย (Disabled)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ราคาปกติ (THB) *</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={formState.regularPrice}
                    onChange={(e) => setFormState((s) => ({ ...s, regularPrice: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">
                    ราคาพิเศษ (ว่างไว้หากไม่มี)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={formState.specialPrice}
                    onChange={(e) => setFormState((s) => ({ ...s, specialPrice: e.target.value }))}
                    placeholder="เช่น 129"
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ลำดับแสดงผล</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.displayOrder}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">
                  หมายเหตุราคา (เช่น สอบถามได้ที่ทางร้าน)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={formState.priceNote}
                  onChange={(e) => setFormState((s) => ({ ...s, priceNote: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">รายละเอียดสินค้า</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  className="w-full rounded-xl bg-[#07080B] border border-white/[0.12] p-3 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs text-[#B7B3A8]">
                    รูปภาพสินค้า (อัปโหลดจากเครื่อง หรือวาง URL)
                  </label>
                  <div>
                    <input
                      ref={productPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleProductPhotoUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => productPhotoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#35E8FF]/15 border border-[#35E8FF]/40 px-2.5 py-1 text-[11px] font-semibold text-[#7DF2FF] hover:bg-[#35E8FF]/25 cursor-pointer"
                    >
                      <Upload className="h-3 w-3" />
                      <span>{uploadingPhoto ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปจากเครื่อง'}</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#141720] border border-white/10">
                    <SafeImage
                      src={formState.imageUrl}
                      alt={formState.nameTh || 'Preview'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={1000}
                    value={formState.imageUrl}
                    onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
                    className="h-11 flex-1 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
                {productImages.length > 0 && (
                  <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
                    {productImages.slice(0, 8).map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setFormState((s) => ({ ...s, imageUrl: img.url }))}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-[#161922] border border-white/10 text-[#B7B3A8] hover:text-[#F4F1EA] whitespace-nowrap cursor-pointer"
                      >
                        ใช้รูป: {img.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isVisibleOnWeb}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, isVisibleOnWeb: e.target.checked }))
                    }
                    className="accent-[#E5A93C]"
                  />
                  <span>แสดงบนเว็บไซต์ลูกค้า</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isFeatured}
                    onChange={(e) => setFormState((s) => ({ ...s, isFeatured: e.target.checked }))}
                    className="accent-[#E5A93C]"
                  />
                  <span>แสดงเป็นเมนูแนะนำบนหน้าแรก</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
                <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
