import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  createCategory,
  deleteCategoryWithOptionalMove,
  reorderCategories,
  updateCategory,
} from '../../services/firestoreCatalog';
import { CategoryDoc } from '../../types/catalog';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const ICON_OPTIONS = [
  'Utensils',
  'ChefHat',
  'Flame',
  'Soup',
  'Popcorn',
  'UtensilsCrossed',
  'Beer',
  'Tag',
  'Package',
  'Wine',
  'GlassWater',
  'CupSoda',
  'Snowflake',
  'Receipt',
  'Sparkles',
  'Info',
];

export function AdminCategoriesPanel() {
  const { actor, isAdminOrOwner } = useAuth();
  const { categories, products, firestoreCategoryCount } = useCatalog();

  const liveCategories = useMemo(
    () => (firestoreCategoryCount > 0 ? categories : []),
    [categories, firestoreCategoryCount]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [dragOrder, setDragOrder] = useState<CategoryDoc[] | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryDoc | null>(null);
  const [formState, setFormState] = useState({
    nameTh: '',
    nameEn: '',
    description: '',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable as string,
    icon: 'Utensils',
    displayOrder: 1,
    isActive: true,
    isRegulated: false,
  });

  // Safe Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<CategoryDoc | null>(null);
  const [moveTargetId, setMoveTargetId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const countByCat = useMemo(() => {
    const map = new Map<string, number>();
    products
      .filter((p) => !p.isDeleted)
      .forEach((p) => map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1));
    return map;
  }, [products]);

  const orderedList = dragOrder ?? liveCategories;

  const displayedList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return orderedList;
    return orderedList.filter((c) =>
      `${c.nameTh} ${c.nameEn} ${c.description} ${c.id}`.toLowerCase().includes(q)
    );
  }, [orderedList, searchTerm]);

  const openCreateModal = () => {
    setEditingCat(null);
    setFormState({
      nameTh: '',
      nameEn: '',
      description: '',
      imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
      icon: 'Utensils',
      displayOrder: liveCategories.length + 1,
      isActive: true,
      isRegulated: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryDoc) => {
    setEditingCat(cat);
    setFormState({
      nameTh: cat.nameTh,
      nameEn: cat.nameEn,
      description: cat.description,
      imageUrl: cat.imageUrl || LOFT_BRAND_IMAGES.culinaryTable,
      icon: cat.icon || 'Utensils',
      displayOrder: cat.displayOrder,
      isActive: cat.isActive,
      isRegulated: cat.isRegulated,
    });
    setModalOpen(true);
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isAdminOrOwner || !formState.nameTh.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      if (editingCat) {
        await updateCategory(actor, editingCat, formState);
        setFeedback(`บันทึกการแก้ไขหมวดหมู่ "${formState.nameTh}" เรียบร้อยแล้ว`);
      } else {
        await createCategory(actor, formState);
        setFeedback(`เพิ่มหมวดหมู่ "${formState.nameTh}" ลงฐานข้อมูลแล้ว`);
      }
      setModalOpen(false);
      setDragOrder(null);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกหมวดหมู่');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: CategoryDoc) => {
    if (!actor || !isAdminOrOwner) return;
    await updateCategory(actor, cat, { isActive: !cat.isActive });
  };

  const handleDropOn = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    const base = [...orderedList];
    const fromIdx = base.findIndex((c) => c.id === draggingId);
    const toIdx = base.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = base.splice(fromIdx, 1);
    base.splice(toIdx, 0, moved);
    setDragOrder(base);
    setDraggingId(null);
  };

  const moveIndex = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= orderedList.length) return;
    const base = [...orderedList];
    const [moved] = base.splice(idx, 1);
    base.splice(target, 0, moved);
    setDragOrder(base);
  };

  const handleSaveOrder = async () => {
    if (!actor || !dragOrder) return;
    setSavingOrder(true);
    try {
      await reorderCategories(actor, dragOrder);
      setDragOrder(null);
      setFeedback('บันทึกลำดับหมวดหมู่ใหม่ลง Firestore เรียบร้อยแล้ว');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!actor || !deleteTarget) return;
    const prodCount = countByCat.get(deleteTarget.id) ?? 0;
    if (prodCount > 0 && !moveTargetId) {
      return;
    }
    setSubmitting(true);
    try {
      const moved = await deleteCategoryWithOptionalMove(
        actor,
        deleteTarget,
        prodCount > 0 ? moveTargetId : undefined
      );
      setFeedback(
        moved > 0
          ? `ลบหมวดหมู่ "${deleteTarget.nameTh}" และย้ายสินค้า ${moved} รายการเรียบร้อยแล้ว`
          : `ลบหมวดหมู่ "${deleteTarget.nameTh}" เรียบร้อยแล้ว`
      );
      setDeleteTarget(null);
      setMoveTargetId('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถลบหมวดหมู่ได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            จัดการหมวดหมู่สินค้า ({liveCategories.length})
          </h1>
          <p className="mt-1 text-sm text-[#9C988E]">
            ลากวาง (Drag &amp; Drop) เพื่อจัดลำดับการแสดงผล และตรวจสอบสินค้าก่อนลบหมวดหมู่ทุกครั้ง
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {dragOrder && isAdminOrOwner && (
            <Button variant="cyan" size="sm" disabled={savingOrder} onClick={handleSaveOrder}>
              <Save className="h-4 w-4" />
              <span>{savingOrder ? 'กำลังบันทึก...' : 'บันทึกลำดับใหม่'}</span>
            </Button>
          )}
          {isAdminOrOwner && (
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              <span>เพิ่มหมวดหมู่ใหม่</span>
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C7A74]" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="ค้นหาชื่อหมวดหมู่หรือ Category ID..."
          className="h-11 w-full rounded-xl bg-[#0F1117] border border-white/[0.1] pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C7A74] focus:border-[#E5A93C] focus:outline-none"
        />
      </div>

      {/* Category Table with Drag & Drop */}
      <Card variant="surface" padded={false}>
        {displayedList.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-[#7C7A74]">
            ยังไม่มีหมวดหมู่ใน Firestore — ไปที่หน้า Dashboard เพื่อนำเข้า 18 หมวดหมู่ของ LOFT BAR หรือกด "เพิ่มหมวดหมู่ใหม่"
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {displayedList.map((cat, idx) => {
              const prodCount = countByCat.get(cat.id) ?? 0;
              return (
                <div
                  key={cat.id}
                  draggable={isAdminOrOwner && !searchTerm}
                  onDragStart={() => setDraggingId(cat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOn(cat.id)}
                  className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-4 transition-colors ${
                    draggingId === cat.id ? 'bg-[#E5A93C]/10' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {isAdminOrOwner && !searchTerm && (
                      <GripVertical className="h-4 w-4 text-[#5C5A55] cursor-grab shrink-0" />
                    )}
                    <span className="font-mono-tabular text-xs text-[#E5A93C] w-7 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm text-[#F4F1EA]">{cat.nameTh}</p>
                        {cat.nameEn && (
                          <span className="text-xs text-[#7C7A74]">· {cat.nameEn}</span>
                        )}
                        {!cat.isActive && (
                          <span className="text-[11px] font-medium text-[#F87171]">
                            (ซ่อนจากหน้าเว็บ)
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono-tabular text-[11px] text-[#7C7A74]">
                        ID: {cat.id} · {prodCount} สินค้า
                        {cat.isRegulated ? ' · หมวดเครื่องดื่มควบคุม' : ''}
                      </p>
                    </div>
                  </div>

                  {isAdminOrOwner && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!searchTerm && (
                        <>
                          <button
                            type="button"
                            onClick={() => moveIndex(idx, -1)}
                            disabled={idx === 0}
                            aria-label="เลื่อนขึ้น"
                            className="p-2 rounded-lg text-[#9C988E] hover:text-[#F4F1EA] hover:bg-white/[0.05] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveIndex(idx, 1)}
                            disabled={idx === orderedList.length - 1}
                            aria-label="เลื่อนลง"
                            className="p-2 rounded-lg text-[#9C988E] hover:text-[#F4F1EA] hover:bg-white/[0.05] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(cat)}
                        title={cat.isActive ? 'ซ่อนหมวดหมู่' : 'เปิดหมวดหมู่กลับมา'}
                        className="p-2 rounded-lg text-[#9C988E] hover:text-[#F4F1EA] hover:bg-white/[0.05] cursor-pointer"
                      >
                        {cat.isActive ? (
                          <Eye className="h-4 w-4 text-[#34D399]" />
                        ) : (
                          <EyeOff className="h-4 w-4 text-[#F87171]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        aria-label="แก้ไขหมวดหมู่"
                        className="p-2 rounded-lg text-[#9C988E] hover:text-[#E5A93C] hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(cat);
                          const other = liveCategories.find((c) => c.id !== cat.id);
                          setMoveTargetId(other?.id ?? '');
                        }}
                        aria-label="ลบหมวดหมู่"
                        className="p-2 rounded-lg text-[#9C988E] hover:text-[#F87171] hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/85 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#0F1117] border border-white/15 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                {editingCat ? `แก้ไขหมวดหมู่ (${editingCat.id})` : 'เพิ่มหมวดหมู่สินค้าใหม่'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#9C988E] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCategory} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">ชื่อหมวดหมู่ (ภาษาไทย) *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formState.nameTh}
                  onChange={(e) => setFormState((s) => ({ ...s, nameTh: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA] focus:border-[#E5A93C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">ชื่อภาษาอังกฤษ (ไม่บังคับ)</label>
                <input
                  type="text"
                  maxLength={120}
                  value={formState.nameEn}
                  onChange={(e) => setFormState((s) => ({ ...s, nameEn: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA] focus:border-[#E5A93C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">คำอธิบายหมวดหมู่</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  className="w-full rounded-xl bg-[#07080B] border border-white/[0.12] p-3 text-sm text-[#F4F1EA] focus:border-[#E5A93C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ไอคอน</label>
                  <select
                    value={formState.icon}
                    onChange={(e) => setFormState((s) => ({ ...s, icon: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ลำดับการแสดงผล</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={formState.displayOrder}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                    }
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">URL รูปภาพหมวดหมู่</label>
                <input
                  type="text"
                  maxLength={1000}
                  value={formState.imageUrl}
                  onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))}
                    className="accent-[#E5A93C]"
                  />
                  <span>เปิดใช้งาน (แสดงบนหน้าเว็บ)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isRegulated}
                    onChange={(e) => setFormState((s) => ({ ...s, isRegulated: e.target.checked }))}
                    className="accent-[#E5A93C]"
                  />
                  <span>หมวดเครื่องดื่ม/สินค้าควบคุม</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
                <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกหมวดหมู่'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safe Delete Category Modal (Checks Products First) */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/85 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0F1117] border border-white/15 p-6">
            <div className="flex items-center gap-2.5 text-[#F87171]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                ยืนยันการลบหมวดหมู่ "{deleteTarget.nameTh}"
              </h2>
            </div>

            {(countByCat.get(deleteTarget.id) ?? 0) > 0 ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-[#D7D3C8]">
                  พบสินค้าอยู่ในหมวดหมู่นี้จำนวน{' '}
                  <strong className="text-[#E5A93C] font-mono-tabular">
                    {countByCat.get(deleteTarget.id)}
                  </strong>{' '}
                  รายการ กรุณาเลือกหมวดหมู่ปลายทางเพื่อย้ายสินค้าก่อนลบ:
                </p>
                <select
                  value={moveTargetId}
                  onChange={(e) => setMoveTargetId(e.target.value)}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.15] px-3 text-sm text-[#F4F1EA]"
                >
                  {liveCategories
                    .filter((c) => c.id !== deleteTarget.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameTh}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#B7B3A8]">
                ไม่มีสินค้าอยู่ในหมวดหมู่นี้ สามารถลบออกจากฐานข้อมูลได้ทันที
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
                ยกเลิก
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={
                  submitting ||
                  ((countByCat.get(deleteTarget.id) ?? 0) > 0 && !moveTargetId)
                }
                onClick={handleConfirmDelete}
              >
                {submitting ? 'กำลังดำเนินการ...' : 'ยืนยันการลบ'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
