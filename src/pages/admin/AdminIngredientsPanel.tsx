import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Database,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCosting } from '../../context/CostingContext';
import {
  createIngredient,
  createSupplier,
  deleteIngredient,
  deleteSupplier,
  seedSampleCostingData,
  updateIngredient,
} from '../../services/firestoreCosting';
import {
  IngredientCategory,
  IngredientDoc,
  PurchaseUnit,
  UsageUnit,
} from '../../types/costing';
import {
  computeStandardCostPerUnit,
  convertUnitQuantity,
  getDefaultUsageUnit,
} from '../../utils/costCalculations';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  meat: 'เนื้อสัตว์',
  seafood: 'อาหารทะเล',
  vegetable: 'ผักและสมุนไพร',
  seasoning: 'เครื่องปรุงและซอส',
  dry_goods: 'ของแห้ง / ข้าว / เส้น',
  beverage: 'เครื่องดื่มและมิกเซอร์',
  packaging: 'บรรจุภัณฑ์',
  other: 'อื่นๆ',
};

const UNIT_LABELS: Record<PurchaseUnit | UsageUnit, string> = {
  kg: 'กก. (kg)',
  g: 'กรัม (g)',
  L: 'ลิตร (L)',
  ml: 'มล. (ml)',
  piece: 'ชิ้น (piece)',
  pack: 'แพ็ก (pack)',
  bottle: 'ขวด (bottle)',
};

export function AdminIngredientsPanel() {
  const { actor, isManagerOrAbove, isAdminOrOwner } = useAuth();
  const { ingredients, suppliers, priceHistory } = useCosting();

  const [subTab, setSubTab] = useState<'ingredients' | 'suppliers' | 'history'>('ingredients');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | IngredientCategory>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Ingredient modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIng, setEditingIng] = useState<IngredientDoc | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'meat' as IngredientCategory,
    purchasePrice: '200',
    purchaseQty: '1',
    purchaseUnit: 'kg' as PurchaseUnit,
    netUsableQty: '1000',
    usageUnit: 'g' as UsageUnit,
    supplierId: '',
    supplierName: '',
    notes: '',
    priceChangeReason: '',
    isActive: true,
  });

  // Supplier quick form
  const [supForm, setSupForm] = useState({ name: '', contactName: '', phone: '', notes: '' });
  const [savingSup, setSavingSup] = useState(false);

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((ing) => {
      if (catFilter !== 'all' && ing.category !== catFilter) return false;
      if (q) {
        const hay = `${ing.name} ${ing.id} ${ing.supplierName} ${ing.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ingredients, search, catFilter]);

  const previewUnitCost = useMemo(() => {
    const p = Number(form.purchasePrice) || 0;
    const net = Number(form.netUsableQty) || 0;
    return computeStandardCostPerUnit(p, net);
  }, [form.purchasePrice, form.netUsableQty]);

  const openCreateModal = () => {
    setEditingIng(null);
    setForm({
      name: '',
      category: 'meat',
      purchasePrice: '200',
      purchaseQty: '1',
      purchaseUnit: 'kg',
      netUsableQty: '1000',
      usageUnit: 'g',
      supplierId: suppliers[0]?.id ?? '',
      supplierName: suppliers[0]?.name ?? '',
      notes: '',
      priceChangeReason: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (ing: IngredientDoc) => {
    setEditingIng(ing);
    setForm({
      name: ing.name,
      category: ing.category,
      purchasePrice: String(ing.purchasePrice),
      purchaseQty: String(ing.purchaseQty),
      purchaseUnit: ing.purchaseUnit,
      netUsableQty: String(ing.netUsableQty),
      usageUnit: ing.usageUnit,
      supplierId: ing.supplierId,
      supplierName: ing.supplierName,
      notes: ing.notes,
      priceChangeReason: '',
      isActive: ing.isActive,
    });
    setModalOpen(true);
  };

  const handleUnitAutoConvert = (nextQtyStr: string, nextPurchaseUnit: PurchaseUnit) => {
    const qtyNum = Math.max(0.0001, Number(nextQtyStr) || 0);
    const defaultUsage = getDefaultUsageUnit(nextPurchaseUnit);
    const converted = convertUnitQuantity(qtyNum, nextPurchaseUnit, defaultUsage);
    setForm((s) => ({
      ...s,
      purchaseQty: nextQtyStr,
      purchaseUnit: nextPurchaseUnit,
      usageUnit: defaultUsage,
      netUsableQty: String(Math.round(converted * 1000) / 1000),
    }));
  };

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isManagerOrAbove) return;
    setSaving(true);
    setFeedback(null);
    try {
      const selectedSup = suppliers.find((s) => s.id === form.supplierId);
      const payload = {
        name: form.name,
        category: form.category,
        purchasePrice: Number(form.purchasePrice) || 0,
        purchaseQty: Number(form.purchaseQty) || 1,
        purchaseUnit: form.purchaseUnit,
        netUsableQty: Number(form.netUsableQty) || 1,
        usageUnit: form.usageUnit,
        supplierId: form.supplierId,
        supplierName: selectedSup?.name || form.supplierName,
        notes: form.notes,
        isActive: form.isActive,
        priceChangeReason: form.priceChangeReason,
      };
      if (editingIng) {
        await updateIngredient(actor, editingIng, payload);
        setFeedback(`อัปเดตวัตถุดิบ "${form.name}" เรียบร้อยแล้ว (คำนวณต้นทุนสูตรที่เกี่ยวข้องใหม่ทันที)`);
      } else {
        await createIngredient(actor, payload);
        setFeedback(`เพิ่มวัตถุดิบ "${form.name}" สำเร็จแล้ว`);
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกวัตถุดิบได้');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isManagerOrAbove || !supForm.name.trim()) return;
    setSavingSup(true);
    setFeedback(null);
    try {
      await createSupplier(actor, { ...supForm, isActive: true });
      setSupForm({ name: '', contactName: '', phone: '', notes: '' });
      setFeedback(`เพิ่มซัพพลายเออร์ "${supForm.name}" เรียบร้อยแล้ว`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถเพิ่มซัพพลายเออร์ได้');
    } finally {
      setSavingSup(false);
    }
  };

  const handleSeedSample = async () => {
    if (!actor || !isManagerOrAbove) return;
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await seedSampleCostingData(actor);
      setFeedback(
        `โหลดข้อมูลตัวอย่างสำเร็จ: วัตถุดิบ ${res.ingredients} รายการ, สูตร ${res.recipes} เมนู, งบประมาณ ${res.budgets} แผน, ยอดขาย ${res.sales} รายการ`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลตัวอย่างได้');
    } finally {
      setSeeding(false);
    }
  };

  if (!isManagerOrAbove) {
    return (
      <Card variant="surface" className="p-6 text-sm text-[#B7BDCC]">
        ข้อมูลต้นทุนวัตถุดิบและซัพพลายเออร์สงวนสิทธิ์สำหรับ Manager / Admin / Owner เท่านั้น
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            จัดการวัตถุดิบและซัพพลายเออร์ ({ingredients.length})
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            แปลงหน่วยอัตโนมัติ (kg↔g, L↔ml) พร้อมคำนวณต้นทุนมาตรฐานต่อหน่วยและบันทึกประวัติราคาอัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ingredients.length === 0 && (
            <Button variant="cyan" size="sm" disabled={seeding} onClick={() => void handleSeedSample()}>
              <Database className="h-4 w-4" />
              <span>{seeding ? 'กำลังโหลด...' : 'โหลดข้อมูลตัวอย่าง LOFT BAR'}</span>
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            <span>เพิ่มวัตถุดิบใหม่</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'ingredients', label: `วัตถุดิบทั้งหมด (${ingredients.length})` },
          { id: 'suppliers', label: `ซัพพลายเออร์ (${suppliers.length})` },
          { id: 'history', label: `ประวัติการปรับราคา (${priceHistory.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#35E8FF]/15 text-[#35E8FF] border border-[#35E8FF]/35'
                : 'bg-[#141A27] text-[#B7BDCC] border border-white/[0.06] hover:text-[#F4F1EA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'ingredients' && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อวัตถุดิบ รหัส หรือซัพพลายเออร์..."
                className="h-11 w-full rounded-xl bg-[#141A27] border border-white/[0.1] pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#7C8499] focus:border-[#35E8FF] focus:outline-none"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | IngredientCategory)}
              className="h-11 rounded-xl bg-[#141A27] border border-white/[0.1] px-3 text-sm text-[#F4F1EA]"
            >
              <option value="all">ทุกหมวดวัตถุดิบ</option>
              {(Object.keys(CATEGORY_LABELS) as IngredientCategory[]).map((k) => (
                <option key={k} value={k}>
                  {CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          {filteredIngredients.length === 0 ? (
            <Card variant="surface" className="p-10 text-center text-sm text-[#7C8499]">
              {ingredients.length === 0
                ? 'ยังไม่มีข้อมูลวัตถุดิบ — กดปุ่ม "เพิ่มวัตถุดิบใหม่" หรือ "โหลดข้อมูลตัวอย่าง LOFT BAR" ด้านบน'
                : 'ไม่พบวัตถุดิบที่ตรงกับการค้นหา'}
            </Card>
          ) : (
            <>
              {/* Desktop Data Table */}
              <Card variant="surface" padded={false} className="hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-white/[0.08] text-[11px] text-[#7C8499]">
                      <tr>
                        <th className="px-5 py-3 font-medium">วัตถุดิบ</th>
                        <th className="px-4 py-3 font-medium">หมวดหมู่</th>
                        <th className="px-4 py-3 font-medium text-right">ราคาซื้อ / ปริมาณ</th>
                        <th className="px-4 py-3 font-medium text-right">ปริมาณสุทธิ</th>
                        <th className="px-4 py-3 font-medium text-right">ต้นทุนต่อหน่วย</th>
                        <th className="px-4 py-3 font-medium">ซัพพลายเออร์</th>
                        <th className="px-5 py-3 font-medium text-right">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {filteredIngredients.map((ing) => (
                        <tr key={ing.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-[#F4F1EA]">{ing.name}</p>
                            <p className="font-mono-tabular text-[11px] text-[#7C8499]">
                              {ing.id} · อัปเดต {ing.lastPriceUpdatedAt || '-'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#B7BDCC]">
                            {CATEGORY_LABELS[ing.category]}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular text-[#F4F1EA]">
                            ฿{ing.purchasePrice.toLocaleString('th-TH')} / {ing.purchaseQty}{' '}
                            {ing.purchaseUnit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular text-[#B7BDCC]">
                            {ing.netUsableQty.toLocaleString('th-TH')} {ing.usageUnit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-[#35E8FF]">
                            ฿{ing.standardCostPerUnit.toFixed(4)} / {ing.usageUnit}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#B7BDCC] max-w-[180px] truncate">
                            {ing.supplierName || '-'}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(ing)}
                                title="แก้ไข / ปรับราคา"
                                className="p-2 rounded-lg text-[#B7BDCC] hover:text-[#F4C76A] hover:bg-white/[0.06] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              {isAdminOrOwner && (
                                <button
                                  type="button"
                                  onClick={() => actor && void deleteIngredient(actor, ing)}
                                  title="ลบวัตถุดิบ"
                                  className="p-2 rounded-lg text-[#B7BDCC] hover:text-[#FF5577] hover:bg-white/[0.06] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Mobile Card-based List (Zero Horizontal Overflow) */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredIngredients.map((ing) => (
                  <Card key={ing.id} variant="surface" className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F4F1EA] truncate">{ing.name}</p>
                        <p className="text-xs text-[#7C8499]">
                          {CATEGORY_LABELS[ing.category]} · {ing.supplierName || 'ไม่ระบุซัพพลายเออร์'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(ing)}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs text-[#F4C76A] cursor-pointer"
                      >
                        แก้ไขราคา
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.06] text-xs">
                      <div>
                        <span className="text-[#7C8499] block">ราคาซื้อ</span>
                        <span className="font-mono-tabular font-semibold text-[#F4F1EA]">
                          ฿{ing.purchasePrice.toLocaleString('th-TH')} / {ing.purchaseQty}{' '}
                          {ing.purchaseUnit}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#7C8499] block">ต้นทุนต่อหน่วย</span>
                        <span className="font-mono-tabular font-semibold text-[#35E8FF]">
                          ฿{ing.standardCostPerUnit.toFixed(4)} / {ing.usageUnit}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {subTab === 'suppliers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card variant="surface" className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA] mb-4">
              <Building2 className="h-4 w-4 text-[#A56BFF]" />
              <span>เพิ่มซัพพลายเออร์ใหม่</span>
            </div>
            <form onSubmit={handleAddSupplier} className="space-y-3">
              <input
                type="text"
                required
                placeholder="ชื่อร้าน / ซัพพลายเออร์ *"
                value={supForm.name}
                onChange={(e) => setSupForm((s) => ({ ...s, name: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="text"
                placeholder="ชื่อผู้ติดต่อ"
                value={supForm.contactName}
                onChange={(e) => setSupForm((s) => ({ ...s, contactName: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="text"
                placeholder="เบอร์โทรศัพท์"
                value={supForm.phone}
                onChange={(e) => setSupForm((s) => ({ ...s, phone: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <textarea
                rows={2}
                placeholder="หมายเหตุรอบส่ง / เงื่อนไขเครดิต"
                value={supForm.notes}
                onChange={(e) => setSupForm((s) => ({ ...s, notes: e.target.value }))}
                className="w-full rounded-xl bg-[#080B14] border border-white/[0.12] p-3 text-sm text-[#F4F1EA]"
              />
              <Button type="submit" variant="primary" size="sm" className="w-full" disabled={savingSup}>
                {savingSup ? 'กำลังบันทึก...' : 'บันทึกซัพพลายเออร์'}
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suppliers.map((sup) => (
              <Card key={sup.id} variant="surface" className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm text-[#F4F1EA]">{sup.name}</h3>
                    {isAdminOrOwner && (
                      <button
                        type="button"
                        onClick={() => actor && void deleteSupplier(actor, sup)}
                        className="p-1 text-[#7C8499] hover:text-[#FF5577] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#35E8FF] font-mono-tabular">
                    {sup.contactName ? `${sup.contactName} · ` : ''}
                    {sup.phone || 'ไม่ระบุเบอร์โทร'}
                  </p>
                  {sup.notes && <p className="mt-2 text-xs text-[#B7BDCC]">{sup.notes}</p>}
                </div>
                <p className="font-mono-tabular text-[11px] text-[#7C8499]">ID: {sup.id}</p>
              </Card>
            ))}
            {suppliers.length === 0 && (
              <Card variant="surface" className="sm:col-span-2 p-8 text-center text-sm text-[#7C8499]">
                ยังไม่มีรายชื่อซัพพลายเออร์
              </Card>
            )}
          </div>
        </div>
      )}

      {subTab === 'history' && (
        <Card variant="surface" padded={false}>
          {priceHistory.length === 0 ? (
            <div className="p-10 text-center">
              <History className="mx-auto h-7 w-7 text-[#7C8499]" />
              <p className="mt-2 text-sm text-[#7C8499]">
                ยังไม่มีประวัติการปรับราคา — เมื่อมีการแก้ไขราคาวัตถุดิบ ระบบจะบันทึกไว้ตรวจสอบย้อนหลังอัตโนมัติ
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {priceHistory.map((h) => (
                <div
                  key={h.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-sm text-[#F4F1EA]">{h.ingredientName}</p>
                    <p className="text-xs text-[#7C8499]">
                      โดย {h.changedByName} · เหตุผล: {h.reason || '-'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular text-xs">
                    <span className="text-[#7C8499]">
                      ฿{h.oldPurchasePrice.toLocaleString('th-TH')}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#F4C76A]" />
                    <span className="font-semibold text-[#F4F1EA]">
                      ฿{h.newPurchasePrice.toLocaleString('th-TH')}
                    </span>
                    <span
                      className={`font-semibold ${
                        h.changePercent > 0 ? 'text-[#FF5577]' : 'text-[#35D99A]'
                      }`}
                    >
                      {h.changePercent > 0 ? '+' : ''}
                      {h.changePercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Ingredient Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/85 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[#141A27] border border-white/15 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">
                {editingIng ? `แก้ไขวัตถุดิบ (${editingIng.name})` : 'เพิ่มวัตถุดิบใหม่'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#B7BDCC] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveIngredient} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">ชื่อวัตถุดิบ *</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={form.name}
                    onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                    placeholder="เช่น สันคอหมูอนามัย"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">หมวดหมู่ *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, category: e.target.value as IngredientCategory }))
                    }
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as IngredientCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">ราคาซื้อ (THB) *</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={form.purchasePrice}
                    onChange={(e) => setForm((s) => ({ ...s, purchasePrice: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">จำนวนที่ซื้อ *</label>
                  <input
                    type="number"
                    min={0.001}
                    step="any"
                    required
                    value={form.purchaseQty}
                    onChange={(e) => handleUnitAutoConvert(e.target.value, form.purchaseUnit)}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">หน่วยซื้อ (แปลงอัตโนมัติ)</label>
                  <select
                    value={form.purchaseUnit}
                    onChange={(e) =>
                      handleUnitAutoConvert(form.purchaseQty, e.target.value as PurchaseUnit)
                    }
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {(['kg', 'g', 'L', 'ml', 'piece', 'pack', 'bottle'] as PurchaseUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">
                    ปริมาณสุทธิที่ใช้งานได้ *
                  </label>
                  <input
                    type="number"
                    min={0.001}
                    step="any"
                    required
                    value={form.netUsableQty}
                    onChange={(e) => setForm((s) => ({ ...s, netUsableQty: e.target.value }))}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">หน่วยใช้งานในสูตร *</label>
                  <select
                    value={form.usageUnit}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, usageUnit: e.target.value as UsageUnit }))
                    }
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    {(['g', 'ml', 'piece', 'pack', 'bottle', 'kg', 'L'] as UsageUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Unit Cost Preview */}
              <div className="rounded-xl bg-[#080B14] border border-[#35E8FF]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs text-[#B7BDCC]">
                  ต้นทุนมาตรฐานต่อหน่วย (Standard Cost / Unit):
                </span>
                <span className="font-mono-tabular text-lg font-bold text-[#35E8FF]">
                  ฿{previewUnitCost.toFixed(4)} / {form.usageUnit}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#B7BDCC] mb-1">ซัพพลายเออร์</label>
                  <select
                    value={form.supplierId}
                    onChange={(e) => {
                      const sup = suppliers.find((x) => x.id === e.target.value);
                      setForm((s) => ({
                        ...s,
                        supplierId: e.target.value,
                        supplierName: sup?.name ?? '',
                      }));
                    }}
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
                  >
                    <option value="">-- เลือกซัพพลายเออร์ --</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.name}
                      </option>
                    ))}
                  </select>
                </div>
                {editingIng && (
                  <div>
                    <label className="block text-xs text-[#B7BDCC] mb-1">
                      เหตุผลการปรับราคา (บันทึกในประวัติราคา)
                    </label>
                    <input
                      type="text"
                      value={form.priceChangeReason}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, priceChangeReason: e.target.value }))
                      }
                      placeholder="เช่น ราคาตลาดปรับขึ้นตามฤดูกาล"
                      className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[#B7BDCC] mb-1">หมายเหตุ</label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
                <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={saving}>
                  {saving ? 'กำลังบันทึก...' : 'บันทึกวัตถุดิบ'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
