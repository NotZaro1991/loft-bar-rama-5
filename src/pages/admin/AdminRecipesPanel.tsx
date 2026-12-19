import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Database,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useCosting } from '../../context/CostingContext';
import { updateProduct } from '../../services/firestoreCatalog';
import {
  addRecipeItem,
  deleteRecipeItem,
  deleteRecipeWithItems,
  saveRecipeHeader,
  seedSampleCostingData,
} from '../../services/firestoreCosting';
import { CostingMethod, UsageUnit } from '../../types/costing';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function AdminRecipesPanel() {
  const { actor, isManagerOrAbove } = useAuth();
  const { products, firestoreProductCount } = useCatalog();
  const { ingredients, recipeAnalyses, recipeItems } = useCosting();

  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [creatingNew, setCreatingNew] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Create new recipe form
  const [newRecipeForm, setNewRecipeForm] = useState({
    productId: '',
    costingMethod: 'yield' as CostingMethod,
    packagingCost: '4',
    overheadCost: '8',
    targetFoodCostPct: '32',
    notes: '',
  });

  // Add ingredient item row
  const [itemForm, setItemForm] = useState({
    ingredientId: '',
    quantity: '100',
    unit: 'g' as UsageUnit,
    wastePercent: '10',
    notes: '',
  });

  const activeAnalysis = useMemo(() => {
    if (recipeAnalyses.length === 0) return null;
    return (
      recipeAnalyses.find((r) => r.recipe.id === selectedRecipeId) ?? recipeAnalyses[0]
    );
  }, [recipeAnalyses, selectedRecipeId]);

  const [headerDraft, setHeaderDraft] = useState<{
    costingMethod: CostingMethod;
    packagingCost: string;
    overheadCost: string;
    targetFoodCostPct: string;
    notes: string;
  } | null>(null);

  const currentHeader = useMemo(() => {
    if (!activeAnalysis) return null;
    if (headerDraft) return headerDraft;
    return {
      costingMethod: activeAnalysis.recipe.costingMethod,
      packagingCost: String(activeAnalysis.recipe.packagingCost),
      overheadCost: String(activeAnalysis.recipe.overheadCost),
      targetFoodCostPct: String(activeAnalysis.recipe.targetFoodCostPct),
      notes: activeAnalysis.recipe.notes,
    };
  }, [activeAnalysis, headerDraft]);

  const productsWithoutRecipe = useMemo(() => {
    const usedIds = new Set(recipeAnalyses.map((r) => r.recipe.productId));
    return products.filter((p) => !p.isDeleted && !usedIds.has(p.id));
  }, [products, recipeAnalyses]);

  const handleSelectRecipe = (id: string) => {
    setSelectedRecipeId(id);
    setHeaderDraft(null);
    setCreatingNew(false);
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isManagerOrAbove || !newRecipeForm.productId) return;
    const prod = products.find((p) => p.id === newRecipeForm.productId);
    if (!prod) return;
    setSaving(true);
    setFeedback(null);
    try {
      const id = await saveRecipeHeader(actor, {
        productId: prod.id,
        productName: prod.nameTh,
        categoryId: prod.categoryId,
        costingMethod: newRecipeForm.costingMethod,
        packagingCost: Number(newRecipeForm.packagingCost) || 0,
        overheadCost: Number(newRecipeForm.overheadCost) || 0,
        targetFoodCostPct: Number(newRecipeForm.targetFoodCostPct) || 32,
        notes: newRecipeForm.notes,
        isActive: true,
      });
      setSelectedRecipeId(id);
      setCreatingNew(false);
      setHeaderDraft(null);
      setFeedback(`สร้างสูตรเมนู "${prod.nameTh}" เรียบร้อยแล้ว เพิ่มวัตถุดิบด้านล่างได้เลย`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถสร้างสูตรได้');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !activeAnalysis || !currentHeader) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveRecipeHeader(
        actor,
        {
          productId: activeAnalysis.recipe.productId,
          productName: activeAnalysis.recipe.productName,
          categoryId: activeAnalysis.recipe.categoryId,
          costingMethod: currentHeader.costingMethod,
          packagingCost: Number(currentHeader.packagingCost) || 0,
          overheadCost: Number(currentHeader.overheadCost) || 0,
          targetFoodCostPct: Number(currentHeader.targetFoodCostPct) || 32,
          notes: currentHeader.notes,
          isActive: true,
        },
        activeAnalysis.recipe
      );
      setHeaderDraft(null);
      setFeedback(`บันทึกการตั้งค่าต้นทุนสูตร "${activeAnalysis.recipe.productName}" แล้ว`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !activeAnalysis || !itemForm.ingredientId) return;
    const ing = ingredients.find((i) => i.id === itemForm.ingredientId);
    if (!ing) return;
    setSaving(true);
    setFeedback(null);
    try {
      await addRecipeItem(actor, {
        recipeId: activeAnalysis.recipe.id,
        ingredientId: ing.id,
        ingredientName: ing.name,
        quantity: Number(itemForm.quantity) || 1,
        unit: itemForm.unit,
        wastePercent: Number(itemForm.wastePercent) || 0,
        notes: itemForm.notes,
      });
      setItemForm((s) => ({ ...s, quantity: '100', wastePercent: '10', notes: '' }));
      setFeedback(`เพิ่ม "${ing.name}" เข้าสู่สูตรเรียบร้อยแล้ว`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถเพิ่มส่วนผสมได้');
    } finally {
      setSaving(false);
    }
  };

  const handleApplySellingPrice = async (suggestedPrice: number, tierLabel: string) => {
    if (!actor || !activeAnalysis) return;
    const prod = products.find((p) => p.id === activeAnalysis.recipe.productId);
    if (!prod || firestoreProductCount === 0) {
      setFeedback(
        'กรุณานำเข้าเมนูหลักลง Firestore ที่หน้าภาพรวมระบบก่อน จึงจะอัปเดตราคาขายหน้าเว็บได้'
      );
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await updateProduct(actor, prod, { regularPrice: suggestedPrice });
      setFeedback(
        `อัปเดตราคาขาย "${prod.nameTh}" เป็น ฿${suggestedPrice.toLocaleString('th-TH')} (${tierLabel}) บนหน้าเว็บลูกค้าเรียบร้อยแล้ว`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถอัปเดตราคาขายได้');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecipe = async () => {
    if (!actor || !activeAnalysis) return;
    const items = recipeItems.filter((i) => i.recipeId === activeAnalysis.recipe.id);
    await deleteRecipeWithItems(actor, activeAnalysis.recipe, items);
    setSelectedRecipeId('');
    setFeedback(`ลบสูตร "${activeAnalysis.recipe.productName}" เรียบร้อยแล้ว`);
  };

  const handleSeed = async () => {
    if (!actor) return;
    setSeeding(true);
    try {
      const res = await seedSampleCostingData(actor);
      setFeedback(`โหลดข้อมูลตัวอย่างสำเร็จ (${res.recipes} สูตรเมนู + ${res.ingredients} วัตถุดิบ)`);
    } finally {
      setSeeding(false);
    }
  };

  if (!isManagerOrAbove) {
    return (
      <Card variant="surface" className="p-6 text-sm text-[#B7BDCC]">
        สูตรอาหาร ต้นทุนต่อจาน และระบบแนะนำราคาขายสงวนสิทธิ์สำหรับ Manager / Admin / Owner เท่านั้น
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            คำนวณต้นทุนสูตร &amp; แนะนำราคาขายอัจฉริยะ
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            คำนวณต้นทุนวัตถุดิบแบบเรียลไทม์ แยกวิธีคิด Yield / Waste ชัดเจนไม่นับซ้ำ พร้อมเปรียบเทียบราคาขาย 3 ระดับ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {recipeAnalyses.length === 0 && (
            <Button variant="cyan" size="sm" disabled={seeding} onClick={() => void handleSeed()}>
              <Database className="h-4 w-4" />
              <span>{seeding ? 'กำลังโหลด...' : 'โหลดสูตรตัวอย่าง LOFT BAR'}</span>
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setCreatingNew(true);
              setNewRecipeForm((s) => ({
                ...s,
                productId: productsWithoutRecipe[0]?.id ?? '',
              }));
            }}
          >
            <Plus className="h-4 w-4" />
            <span>สร้างสูตรเมนูใหม่</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Create New Recipe Inline Form */}
      {creatingNew && (
        <Card variant="glass" className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#35E8FF]">
            ผูกสูตรต้นทุนกับเมนู LOFT BAR
          </h2>
          <form onSubmit={handleCreateRecipe} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs text-[#B7BDCC] mb-1">เลือกเมนูอาหาร/เครื่องดื่ม *</label>
              <select
                required
                value={newRecipeForm.productId}
                onChange={(e) => setNewRecipeForm((s) => ({ ...s, productId: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="">-- เลือกเมนู --</option>
                {productsWithoutRecipe.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameTh} (฿{p.regularPrice})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#B7BDCC] mb-1">วิธีคิด Waste</label>
              <select
                value={newRecipeForm.costingMethod}
                onChange={(e) =>
                  setNewRecipeForm((s) => ({
                    ...s,
                    costingMethod: e.target.value as CostingMethod,
                  }))
                }
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="yield">Yield Method (Cost / Yield%)</option>
                <option value="waste_factor">Waste Factor (Cost × (1+W%))</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#B7BDCC] mb-1">เป้า Food Cost %</label>
              <input
                type="number"
                min={5}
                max={85}
                value={newRecipeForm.targetFoodCostPct}
                onChange={(e) =>
                  setNewRecipeForm((s) => ({ ...s, targetFoodCostPct: e.target.value }))
                }
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit" variant="primary" size="sm" className="w-full" disabled={saving}>
                สร้างสูตร
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setCreatingNew(false)}>
                ยกเลิก
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recipe Directory */}
        <div className="lg:col-span-4 space-y-2.5">
          <p className="text-xs font-medium text-[#7C8499] px-1">
            สูตรเมนูทั้งหมด ({recipeAnalyses.length})
          </p>
          {recipeAnalyses.length === 0 ? (
            <Card variant="surface" className="p-6 text-center text-xs text-[#7C8499]">
              ยังไม่มีสูตรเมนูที่บันทึกไว้
            </Card>
          ) : (
            <div className="space-y-2">
              {recipeAnalyses.map((r) => {
                const isSelected = activeAnalysis?.recipe.id === r.recipe.id;
                return (
                  <button
                    key={r.recipe.id}
                    type="button"
                    onClick={() => handleSelectRecipe(r.recipe.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#141A27] border-[#35E8FF]/50 loft-glow-cyan'
                        : 'bg-[#141A27]/60 border-white/[0.07] hover:border-white/[0.18]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm text-[#F4F1EA]">{r.recipe.productName}</p>
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          r.isLossMaking
                            ? 'text-[#FF5577]'
                            : r.isOverTargetFoodCost
                              ? 'text-[#F4C76A]'
                              : 'text-[#35D99A]'
                        }`}
                      >
                        FC {r.foodCostPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-mono-tabular text-[#B7BDCC]">
                      <span>ต้นทุน ฿{r.totalRecipeCost.toFixed(2)}</span>
                      <span>ขาย ฿{r.currentSellingPrice.toLocaleString('th-TH')}</span>
                      <span className={r.grossMargin < 0 ? 'text-[#FF5577]' : 'text-[#35D99A]'}>
                        กำไร ฿{r.grossMargin.toFixed(0)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Recipe Calculator & Smart Selling Price */}
        <div className="lg:col-span-8 space-y-5">
          {!activeAnalysis || !currentHeader ? (
            <Card variant="surface" className="p-10 text-center">
              <Calculator className="mx-auto h-8 w-8 text-[#35E8FF]" />
              <p className="mt-3 text-sm text-[#B7BDCC]">
                เลือกสูตรเมนูทางด้านซ้าย หรือสร้างสูตรใหม่เพื่อคำนวณต้นทุนและราคาขายแนะนำ
              </p>
            </Card>
          ) : (
            <>
              {/* Summary KPI Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card variant="surface" className="p-4">
                  <p className="text-[11px] text-[#7C8499]">ต้นทุนรวมต่อจาน</p>
                  <p className="mt-1 font-mono-tabular text-xl font-bold text-[#35E8FF]">
                    ฿{activeAnalysis.totalRecipeCost.toFixed(2)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#7C8499]">
                    วัตถุดิบ ฿{activeAnalysis.ingredientsAdjustedTotal.toFixed(2)}
                  </p>
                </Card>
                <Card variant="surface" className="p-4">
                  <p className="text-[11px] text-[#7C8499]">ราคาขายปัจจุบัน</p>
                  <p className="mt-1 font-mono-tabular text-xl font-bold text-[#F4F1EA]">
                    ฿{activeAnalysis.currentSellingPrice.toLocaleString('th-TH')}
                  </p>
                  <p className="mt-1 text-[11px] text-[#7C8499]">
                    แนะนำ ฿{activeAnalysis.recommendedPriceAtTarget}
                  </p>
                </Card>
                <Card variant="surface" className="p-4">
                  <p className="text-[11px] text-[#7C8499]">กำไรขั้นต้น (Gross Margin)</p>
                  <p
                    className={`mt-1 font-mono-tabular text-xl font-bold ${
                      activeAnalysis.grossMargin < 0 ? 'text-[#FF5577]' : 'text-[#35D99A]'
                    }`}
                  >
                    ฿{activeAnalysis.grossMargin.toFixed(2)}
                  </p>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
                    Margin {activeAnalysis.grossMarginPct.toFixed(1)}%
                  </p>
                </Card>
                <Card variant="surface" className="p-4">
                  <p className="text-[11px] text-[#7C8499]">Food Cost %</p>
                  <p
                    className={`mt-1 font-mono-tabular text-xl font-bold ${
                      activeAnalysis.isLossMaking
                        ? 'text-[#FF5577]'
                        : activeAnalysis.isOverTargetFoodCost
                          ? 'text-[#F4C76A]'
                          : 'text-[#35D99A]'
                    }`}
                  >
                    {activeAnalysis.foodCostPct.toFixed(1)}%
                  </p>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#7C8499]">
                    เป้าหมาย ≤ {activeAnalysis.recipe.targetFoodCostPct}%
                  </p>
                </Card>
              </div>

              {/* Recipe Header Settings (Yield vs Waste Factor + Packaging + Overhead) */}
              <Card variant="surface" className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-semibold text-[#F4F1EA]">
                    ตั้งค่าสูตร: {activeAnalysis.recipe.productName}
                  </h2>
                  <button
                    type="button"
                    onClick={() => void handleDeleteRecipe()}
                    className="inline-flex items-center gap-1 text-xs text-[#FF5577] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบสูตรนี้</span>
                  </button>
                </div>

                <form onSubmit={handleUpdateHeader} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-[#B7BDCC] mb-1">
                        วิธีคำนวณสูญเสีย (ไม่นับซ้ำ)
                      </label>
                      <select
                        value={currentHeader.costingMethod}
                        onChange={(e) =>
                          setHeaderDraft({
                            ...currentHeader,
                            costingMethod: e.target.value as CostingMethod,
                          })
                        }
                        className="h-10 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-2.5 text-xs text-[#F4F1EA]"
                      >
                        <option value="yield">Yield Method (Cost ÷ Yield%)</option>
                        <option value="waste_factor">Waste Factor (Cost × (1+W%))</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#B7BDCC] mb-1">
                        ค่าบรรจุภัณฑ์ (฿/จาน)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={currentHeader.packagingCost}
                        onChange={(e) =>
                          setHeaderDraft({ ...currentHeader, packagingCost: e.target.value })
                        }
                        className="h-10 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#B7BDCC] mb-1">
                        ค่าใช้จ่ายเพิ่ม/แก๊ส (฿/จาน)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={currentHeader.overheadCost}
                        onChange={(e) =>
                          setHeaderDraft({ ...currentHeader, overheadCost: e.target.value })
                        }
                        className="h-10 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#B7BDCC] mb-1">
                        เป้า Food Cost %
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={85}
                        value={currentHeader.targetFoodCostPct}
                        onChange={(e) =>
                          setHeaderDraft({ ...currentHeader, targetFoodCostPct: e.target.value })
                        }
                        className="h-10 w-full rounded-xl bg-[#080B14] border border-white/[0.12] px-3 font-mono-tabular text-sm text-[#F4F1EA]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#7C8499]">
                    <span>
                      {currentHeader.costingMethod === 'yield'
                        ? 'สูตร Yield: ต้นทุนจริง = ต้นทุนดิบ ÷ (1 - Waste%/100) เหมาะกับเนื้อสัตว์/ซีฟู้ดที่ตัดแต่งหรือหดตัว'
                        : 'สูตร Waste Factor: ต้นทุนจริง = ต้นทุนดิบ × (1 + Waste%/100) เหมาะกับการเผื่อของเสียเป็นเปอร์เซ็นต์'}
                    </span>
                    <Button type="submit" variant="secondary" size="sm" disabled={saving}>
                      <Save className="h-3.5 w-3.5" />
                      <span>บันทึกการตั้งค่า</span>
                    </Button>
                  </div>
                </form>
              </Card>

              {/* Ingredient Breakdown List + Add Row */}
              <Card variant="surface" className="p-5 space-y-4">
                <h3 className="font-display text-sm font-semibold text-[#F4F1EA]">
                  ส่วนผสมในสูตร ({activeAnalysis.lines.length} รายการ)
                </h3>

                <div className="space-y-2">
                  {activeAnalysis.lines.map((line) => (
                    <div
                      key={line.item.id}
                      className="rounded-xl bg-[#080B14] border border-white/[0.07] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-[#F4F1EA]">
                            {line.ingredient?.name || line.item.ingredientName}
                          </span>
                          {line.isMissingIngredient && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#FF5577]">
                              <AlertTriangle className="h-3 w-3" />
                              ไม่พบราคาวัตถุดิบ
                            </span>
                          )}
                        </div>
                        <p className="font-mono-tabular text-xs text-[#7C8499]">
                          ใช้ {line.item.quantity} {line.item.unit} × ฿
                          {line.unitCostInUsageUnit.toFixed(4)} · สูญเสีย {line.item.wastePercent}%
                          {line.wasteImpactAmount > 0
                            ? ` (+฿${line.wasteImpactAmount.toFixed(2)})`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <span className="font-mono-tabular text-sm font-semibold text-[#35E8FF]">
                          ฿{line.adjustedIngredientCost.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void deleteRecipeItem(line.item.id)}
                          className="p-1.5 text-[#7C8499] hover:text-[#FF5577] cursor-pointer"
                          title="ลบส่วนผสม"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Ingredient Row */}
                <form
                  onSubmit={handleAddItem}
                  className="pt-3 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <select
                    required
                    value={itemForm.ingredientId}
                    onChange={(e) => {
                      const ing = ingredients.find((x) => x.id === e.target.value);
                      setItemForm((s) => ({
                        ...s,
                        ingredientId: e.target.value,
                        unit: ing?.usageUnit ?? s.unit,
                      }));
                    }}
                    className="sm:col-span-5 h-10 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-xs text-[#F4F1EA]"
                  >
                    <option value="">-- เลือกวัตถุดิบเพิ่มเข้าสูตร --</option>
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} (฿{ing.standardCostPerUnit.toFixed(3)}/{ing.usageUnit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    required
                    placeholder="ปริมาณ"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm((s) => ({ ...s, quantity: e.target.value }))}
                    className="sm:col-span-2 h-10 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 font-mono-tabular text-xs text-[#F4F1EA]"
                  />
                  <select
                    value={itemForm.unit}
                    onChange={(e) =>
                      setItemForm((s) => ({ ...s, unit: e.target.value as UsageUnit }))
                    }
                    className="sm:col-span-2 h-10 rounded-xl bg-[#080B14] border border-white/[0.12] px-2 text-xs text-[#F4F1EA]"
                  >
                    {(['g', 'ml', 'piece', 'pack', 'bottle', 'kg', 'L'] as UsageUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    step="any"
                    placeholder="Waste %"
                    value={itemForm.wastePercent}
                    onChange={(e) => setItemForm((s) => ({ ...s, wastePercent: e.target.value }))}
                    className="sm:col-span-1 h-10 rounded-xl bg-[#080B14] border border-white/[0.12] px-2 font-mono-tabular text-xs text-[#F4F1EA]"
                    title="เปอร์เซ็นต์สูญเสีย (%)"
                  />
                  <Button type="submit" variant="cyan" size="sm" className="sm:col-span-2">
                    <Plus className="h-3.5 w-3.5" />
                    <span>เพิ่ม</span>
                  </Button>
                </form>
              </Card>

              {/* Smart Selling Price 3-Tier Comparison */}
              <Card variant="glass" className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#F4C76A]" />
                    <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
                      เปรียบเทียบราคาขายแนะนำ 3 ระดับ (Smart Selling Price)
                    </h3>
                  </div>
                  <span className="text-[11px] text-[#7C8499]">
                    ระบบจะไม่เปลี่ยนราคาขายอัตโนมัติจนกว่าคุณจะกดยืนยัน
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {activeAnalysis.tiers.map((t) => {
                    const isStandard = t.tier === 'standard';
                    return (
                      <div
                        key={t.tier}
                        className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                          isStandard
                            ? 'bg-[#141A27] border-[#F4C76A]/45 loft-glow-amber'
                            : 'bg-[#080B14] border-white/[0.08]'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#F4C76A]">{t.labelTh}</p>
                          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#F4F1EA]">
                            ฿{t.suggestedPrice.toLocaleString('th-TH')}
                          </p>
                          <div className="mt-2 space-y-1 text-xs font-mono-tabular">
                            <p className="text-[#B7BDCC]">
                              เป้า Food Cost: <strong className="text-[#35E8FF]">{t.targetFoodCostPct}%</strong>
                            </p>
                            <p className="text-[#B7BDCC]">
                              กำไรขั้นต้น:{' '}
                              <strong className="text-[#35D99A]">
                                ฿{t.grossMargin.toFixed(0)} ({t.grossMarginPct.toFixed(1)}%)
                              </strong>
                            </p>
                            <p className="text-[#7C8499]">
                              เทียบราคาปัจจุบัน:{' '}
                              <span
                                className={
                                  t.deltaFromCurrentPrice >= 0 ? 'text-[#F4C76A]' : 'text-[#35E8FF]'
                                }
                              >
                                {t.deltaFromCurrentPrice >= 0 ? '+' : ''}฿
                                {t.deltaFromCurrentPrice.toFixed(0)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <Button
                          variant={isStandard ? 'primary' : 'secondary'}
                          size="sm"
                          className="w-full"
                          disabled={saving || t.suggestedPrice <= 0}
                          onClick={() => void handleApplySellingPrice(t.suggestedPrice, t.labelTh)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>ใช้ราคานี้กับหน้าเมนู</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
