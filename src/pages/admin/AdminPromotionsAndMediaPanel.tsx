import React, { useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Tag, Trash2, Upload, X } from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  deleteProductImage,
  deletePromotion,
  saveProductImage,
  savePromotion,
  updateProduct,
} from '../../services/firestoreCatalog';
import { PromotionDoc, PromoType } from '../../types/catalog';
import { saveLocalMediaFile } from '../../utils/localMediaStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/ui/SafeImage';

const PROMO_TYPE_LABELS: Record<PromoType, string> = {
  single: 'โปรโมชั่นสินค้าเดี่ยว',
  set: 'โปรโมชั่นสินค้าแบบชุด',
  package: 'ซื้อเป็นแพ็กเกจ',
  special_price: 'ราคาพิเศษ',
  scheduled: 'โปรโมชั่นตามช่วงเวลา',
};

export function AdminPromotionsPanel() {
  const { actor, isAdminOrOwner } = useAuth();
  const { promotions, products } = useCatalog();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromotionDoc | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    titleTh: '',
    titleEn: '',
    description: '',
    promoType: 'set' as PromoType,
    productIds: [] as string[],
    regularPrice: '0',
    promoPrice: '0',
    startAt: '',
    endAt: '',
    isActive: true,
    isVisibleOnWeb: true,
  });

  const openCreate = () => {
    setEditing(null);
    setFormState({
      titleTh: '',
      titleEn: '',
      description: '',
      promoType: 'set',
      productIds: [],
      regularPrice: '0',
      promoPrice: '0',
      startAt: '',
      endAt: '',
      isActive: true,
      isVisibleOnWeb: true,
    });
    setModalOpen(true);
  };

  const openEdit = (promo: PromotionDoc) => {
    setEditing(promo);
    setFormState({
      titleTh: promo.titleTh,
      titleEn: promo.titleEn,
      description: promo.description,
      promoType: promo.promoType,
      productIds: promo.productIds,
      regularPrice: String(promo.regularPrice),
      promoPrice: String(promo.promoPrice),
      startAt: promo.startAt,
      endAt: promo.endAt,
      isActive: promo.isActive,
      isVisibleOnWeb: promo.isVisibleOnWeb,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isAdminOrOwner) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await savePromotion(
        actor,
        {
          titleTh: formState.titleTh,
          titleEn: formState.titleEn,
          description: formState.description,
          promoType: formState.promoType,
          productIds: formState.productIds,
          regularPrice: Number(formState.regularPrice) || 0,
          promoPrice: Number(formState.promoPrice) || 0,
          startAt: formState.startAt,
          endAt: formState.endAt,
          isActive: formState.isActive,
          isVisibleOnWeb: formState.isVisibleOnWeb,
        },
        editing ?? undefined
      );
      setFeedback(`บันทึกโปรโมชั่น "${formState.titleTh}" เรียบร้อยแล้ว`);
      setModalOpen(false);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกโปรโมชั่นได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            จัดการโปรโมชั่น ({promotions.length})
          </h1>
          <p className="mt-1 text-sm text-[#9C988E]">
            รองรับสินค้าเดี่ยว แบบชุด แพ็กเกจ ราคาพิเศษ และกำหนดช่วงเวลาเปิด-ปิดอัตโนมัติ
          </p>
        </div>
        {isAdminOrOwner && (
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>สร้างโปรโมชั่นใหม่</span>
          </Button>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {promotions.length === 0 ? (
        <Card variant="surface" className="py-12 text-center">
          <Tag className="mx-auto h-8 w-8 text-[#7C7A74]" />
          <p className="mt-3 text-sm text-[#B7B3A8]">ยังไม่มีรายการโปรโมชั่นที่สร้างไว้ใน Firestore</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {promotions.map((promo) => (
            <Card key={promo.id} variant="surface" className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#22D3EE]">
                      {PROMO_TYPE_LABELS[promo.promoType]} ·{' '}
                      {promo.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-[#F4F1EA]">
                      {promo.titleTh}
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tabular text-xs text-[#7C7A74] line-through">
                      ฿{promo.regularPrice.toLocaleString('th-TH')}
                    </p>
                    <p className="font-mono-tabular text-xl font-bold text-[#E5A93C]">
                      ฿{promo.promoPrice.toLocaleString('th-TH')}
                    </p>
                  </div>
                </div>
                {promo.description && (
                  <p className="mt-2.5 text-xs text-[#B7B3A8] leading-relaxed">
                    {promo.description}
                  </p>
                )}
                {(promo.startAt || promo.endAt) && (
                  <p className="mt-3 font-mono-tabular text-[11px] text-[#7C7A74]">
                    ช่วงเวลา: {promo.startAt || 'ทันที'} → {promo.endAt || 'ไม่มีวันหมดอายุ'}
                  </p>
                )}
              </div>

              {isAdminOrOwner && (
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(promo)}>
                    <Pencil className="h-3.5 w-3.5" />
                    <span>แก้ไข</span>
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      if (!actor) return;
                      await deletePromotion(actor, promo);
                      setFeedback(`ลบโปรโมชั่น "${promo.titleTh}" แล้ว`);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบ</span>
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/85 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#0F1117] border border-white/15 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                {editing ? 'แก้ไขโปรโมชั่น' : 'สร้างโปรโมชั่นใหม่'}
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
              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">ชื่อโปรโมชั่น (ไทย) *</label>
                <input
                  type="text"
                  required
                  value={formState.titleTh}
                  onChange={(e) => setFormState((s) => ({ ...s, titleTh: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ประเภท</label>
                  <select
                    value={formState.promoType}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, promoType: e.target.value as PromoType }))
                    }
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {Object.entries(PROMO_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ราคาปกติ (THB)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.regularPrice}
                    onChange={(e) => setFormState((s) => ({ ...s, regularPrice: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">ราคาพิเศษ (THB) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.promoPrice}
                    onChange={(e) => setFormState((s) => ({ ...s, promoPrice: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B7B3A8] mb-1">รายละเอียดโปรโมชั่น</label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  className="w-full rounded-xl bg-[#07080B] border border-white/[0.12] p-3 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">วันเวลาเริ่มต้น</label>
                  <input
                    type="datetime-local"
                    value={formState.startAt}
                    onChange={(e) => setFormState((s) => ({ ...s, startAt: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">วันเวลาสิ้นสุด</label>
                  <input
                    type="datetime-local"
                    value={formState.endAt}
                    onChange={(e) => setFormState((s) => ({ ...s, endAt: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              {products.length > 0 && (
                <div>
                  <label className="block text-xs text-[#B7B3A8] mb-1">
                    เชื่อมโยงสินค้า (เลือกได้สูงสุด 20 รายการ · ปัจจุบันเลือก {formState.productIds.length})
                  </label>
                  <select
                    multiple
                    size={4}
                    value={formState.productIds}
                    onChange={(e) => {
                      const vals = Array.from(e.target.selectedOptions)
                        .map((o) => o.value)
                        .slice(0, 20);
                      setFormState((s) => ({ ...s, productIds: vals }));
                    }}
                    className="w-full rounded-xl bg-[#07080B] border border-white/[0.12] p-2 text-xs text-[#F4F1EA]"
                  >
                    {products
                      .filter((p) => !p.isDeleted)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameTh} (฿{p.regularPrice})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))}
                    className="accent-[#E5A93C]"
                  />
                  <span>เปิดใช้งานโปรโมชั่น</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isVisibleOnWeb}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, isVisibleOnWeb: e.target.checked }))
                    }
                    className="accent-[#E5A93C]"
                  />
                  <span>แสดงบนหน้าเว็บไซต์ลูกค้า</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
                <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกโปรโมชั่น'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminImagesPanel() {
  const { actor, isAdminOrOwner, isManagerOrAbove } = useAuth();
  const { productImages, categories, products, firestoreProductCount } = useCatalog();

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productId, setProductId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingFile(true);
    setFeedback(null);
    try {
      const { uri } = await saveLocalMediaFile(file);
      setUrl(uri);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFeedback('อัปโหลดไฟล์รูปเรียบร้อยแล้ว กด "บันทึกรูปภาพ" เพื่อเพิ่มเข้าคลัง');
    } catch {
      setFeedback('ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setUploadingFile(false);
      event.target.value = '';
    }
  };

  const handleAddImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isManagerOrAbove || !title.trim() || !url.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await saveProductImage(actor, {
        title,
        url,
        categoryId,
        productId,
        isPublic: true,
      });
      if (productId && firestoreProductCount > 0) {
        const target = products.find((p) => p.id === productId);
        if (target) {
          await updateProduct(actor, target, { imageUrl: url });
        }
      }
      setTitle('');
      setUrl('');
      setProductId('');
      setFeedback('บันทึกรูปภาพลงคลังเรียบร้อยแล้ว');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรูปภาพได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          จัดการรูปภาพสินค้าและหมวดหมู่ ({productImages.length})
        </h1>
        <p className="mt-1 text-sm text-[#9C988E]">
          เลือกไฟล์รูปจากเครื่อง หรือวาง URL รูปภาพเพื่อจัดการคลังรูปภาพ (product_images) และกำหนดรูปให้สินค้าได้ทันที
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {isManagerOrAbove && (
        <Card variant="surface" className="p-6">
          <form onSubmit={handleAddImage} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                <ImagePlus className="h-4 w-4 text-[#E5A93C]" />
                <span>เพิ่มรูปภาพเข้าคลัง (เลือกไฟล์จากเครื่อง หรือ URL)</span>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileSelected(e)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={uploadingFile}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5 text-[#35E8FF]" />
                  <span>{uploadingFile ? 'กำลังอัปโหลด...' : 'เลือกไฟล์รูปจากเครื่อง'}</span>
                </Button>
              </div>
            </div>

            {url.trim() && (
              <div className="flex items-center gap-4 rounded-xl bg-[#07080B] border border-white/[0.08] p-3">
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[#141720]">
                  <SafeImage src={url} alt={title || 'Preview'} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#35D99A]">พรีวิวรูปภาพที่เลือก</p>
                  <p className="font-mono-tabular text-[11px] text-[#7C8499] truncate mt-0.5">{url}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="ชื่อรูปภาพ เช่น ชุดหมูกระทะ LOFT BAR"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="text"
                required
                placeholder="URL รูปภาพ หรือกดปุ่มเลือกไฟล์จากเครื่องด้านบน"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="">ไม่ระบุหมวดหมู่</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameTh}
                  </option>
                ))}
              </select>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="">ไม่ผูกสินค้าโดยตรง</option>
                {products
                  .filter((p) => !p.isDeleted)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      กำหนดให้สินค้า: {p.nameTh}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {Object.entries(LOFT_BRAND_IMAGES).map(([key, imgPath]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setTitle(`LOFT BAR ${key}`);
                      setUrl(imgPath);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-[#161922] border border-white/10 text-[#B7B3A8] hover:text-[#F4F1EA] cursor-pointer"
                  >
                    ใช้ภาพร้าน: {key}
                  </button>
                ))}
              </div>
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {submitting ? 'กำลังบันทึก...' : 'บันทึกรูปภาพ'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {productImages.map((img) => (
          <Card key={img.id} variant="surface" padded={false} className="overflow-hidden">
            <div className="aspect-[16/10] bg-[#141720]">
              <SafeImage src={img.url} alt={img.title} className="h-full w-full object-cover" />
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F4F1EA] truncate">{img.title}</p>
                <p className="font-mono-tabular text-[11px] text-[#7C7A74] truncate">{img.url}</p>
              </div>
              {isAdminOrOwner && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!actor) return;
                    await deleteProductImage(actor, img);
                    setFeedback(`ลบรูปภาพ "${img.title}" แล้ว`);
                  }}
                  aria-label="ลบรูปภาพ"
                  className="p-2 rounded-lg text-[#9C988E] hover:text-[#F87171] hover:bg-white/[0.06] cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
