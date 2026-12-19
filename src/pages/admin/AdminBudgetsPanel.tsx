import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  Plus,
  Receipt,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCosting } from '../../context/CostingContext';
import {
  createExpense,
  createPurchase,
  deleteBudget,
  deleteExpense,
  deletePurchase,
  saveBudget,
  seedSampleCostingData,
} from '../../services/firestoreCosting';
import { BudgetScope, ExpenseCategory, PurchaseUnit } from '../../types/costing';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const SCOPE_LABELS: Record<BudgetScope, string> = {
  daily: 'งบรายวัน (Daily)',
  weekly: 'งบรายสัปดาห์ (Weekly)',
  monthly: 'งบรายเดือน (Monthly)',
  ingredient: 'งบวัตถุดิบเฉพาะกลุ่ม (Ingredient)',
  food_category: 'งบหมวดอาหาร (Food Category)',
  beverage: 'งบเครื่องดื่มและบาร์ (Beverage)',
};

const EXPENSE_LABELS: Record<ExpenseCategory, string> = {
  rent: 'ค่าเช่าสถานที่',
  utilities: 'ค่าไฟฟ้า / น้ำ / แก๊ส',
  staff: 'ค่าแรงพนักงาน',
  marketing: 'การตลาด / วงดนตรีสด',
  maintenance: 'ซ่อมบำรุงอุปกรณ์',
  supplies: 'ของใช้สิ้นเปลือง',
  other: 'ค่าใช้จ่ายอื่นๆ',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthBounds(): { start: string; end: string } {
  const ym = new Date().toISOString().slice(0, 7);
  return { start: `${ym}-01`, end: `${ym}-31` };
}

export function AdminBudgetsPanel() {
  const { actor, isManagerOrAbove } = useAuth();
  const { budgetStatuses, purchases, expenses, ingredients, suppliers } = useCosting();

  const [tab, setTab] = useState<'budgets' | 'purchases' | 'expenses'>('budgets');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const bounds = monthBounds();
  const [budForm, setBudForm] = useState({
    name: '',
    scope: 'monthly' as BudgetScope,
    categoryTag: '',
    periodStart: bounds.start,
    periodEnd: bounds.end,
    plannedAmount: '30000',
    notes: '',
  });

  const [purForm, setPurForm] = useState({
    ingredientId: '',
    ingredientName: '',
    supplierId: '',
    supplierName: '',
    budgetScope: 'weekly' as BudgetScope,
    categoryTag: 'kitchen',
    quantity: '10',
    unit: 'kg' as PurchaseUnit,
    totalAmount: '2500',
    purchaseDate: todayIso(),
    invoiceRef: '',
    notes: '',
  });

  const [expForm, setExpForm] = useState({
    title: '',
    category: 'utilities' as ExpenseCategory,
    budgetScope: 'monthly' as BudgetScope,
    amount: '2500',
    expenseDate: todayIso(),
    notes: '',
  });

  if (!isManagerOrAbove) {
    return (
      <Card variant="surface" className="p-6 text-sm text-[#B7BDCC]">
        ระบบงบประมาณ การจัดซื้อ และค่าใช้จ่ายดำเนินงานสงวนสิทธิ์สำหรับ Manager / Admin / Owner เท่านั้น
      </Card>
    );
  }

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !budForm.name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveBudget(actor, {
        name: budForm.name,
        scope: budForm.scope,
        categoryTag: budForm.categoryTag,
        periodStart: budForm.periodStart,
        periodEnd: budForm.periodEnd,
        plannedAmount: Number(budForm.plannedAmount) || 1000,
        notes: budForm.notes,
        isActive: true,
      });
      setBudForm((s) => ({ ...s, name: '', categoryTag: '', notes: '' }));
      setFeedback('บันทึกแผนงบประมาณเรียบร้อยแล้ว');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกงบประมาณได้');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    const ing = ingredients.find((i) => i.id === purForm.ingredientId);
    const sup = suppliers.find((s) => s.id === purForm.supplierId);
    const name = purForm.ingredientName.trim() || ing?.name || 'จัดซื้อวัตถุดิบ';
    setSaving(true);
    setFeedback(null);
    try {
      await createPurchase(actor, {
        ingredientId: purForm.ingredientId,
        ingredientName: name,
        supplierId: purForm.supplierId,
        supplierName: sup?.name || purForm.supplierName,
        budgetScope: purForm.budgetScope,
        categoryTag: purForm.categoryTag,
        quantity: Number(purForm.quantity) || 1,
        unit: purForm.unit,
        totalAmount: Number(purForm.totalAmount) || 0,
        purchaseDate: purForm.purchaseDate,
        invoiceRef: purForm.invoiceRef,
        notes: purForm.notes,
      });
      setPurForm((s) => ({ ...s, ingredientName: '', invoiceRef: '', notes: '' }));
      setFeedback(`บันทึกใบจัดซื้อ "${name}" ฿${Number(purForm.totalAmount).toLocaleString('th-TH')} แล้ว (อัปเดตงบใช้จริงทันที)`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'บันทึกจัดซื้อไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !expForm.title.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await createExpense(actor, {
        title: expForm.title,
        category: expForm.category,
        budgetScope: expForm.budgetScope,
        amount: Number(expForm.amount) || 0,
        expenseDate: expForm.expenseDate,
        notes: expForm.notes,
      });
      setExpForm((s) => ({ ...s, title: '', notes: '' }));
      setFeedback(`บันทึกค่าใช้จ่าย "${expForm.title}" เรียบร้อยแล้ว`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'บันทึกค่าใช้จ่ายไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (!actor) return;
    setSeeding(true);
    try {
      const res = await seedSampleCostingData(actor);
      setFeedback(`โหลดข้อมูลงบประมาณตัวอย่าง ${res.budgets} แผน และรายการจัดซื้อ ${res.purchases} รายการแล้ว`);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            บริหารงบประมาณ การจัดซื้อ &amp; ค่าใช้จ่าย
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            เปรียบเทียบงบแผนกับยอดใช้จ่ายจริงแบบเรียลไทม์ พร้อมแจ้งเตือนอัตโนมัติที่ 80%, 90% และ 100%
          </p>
        </div>
        {budgetStatuses.length === 0 && (
          <Button variant="cyan" size="sm" disabled={seeding} onClick={() => void handleSeed()}>
            <Database className="h-4 w-4" />
            <span>{seeding ? 'กำลังโหลด...' : 'โหลดข้อมูลงบตัวอย่าง'}</span>
          </Button>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'budgets', label: `แผนงบประมาณ (${budgetStatuses.length})`, icon: <Wallet className="h-3.5 w-3.5" /> },
          { id: 'purchases', label: `บันทึกจัดซื้อวัตถุดิบ (${purchases.length})`, icon: <ShoppingCart className="h-3.5 w-3.5" /> },
          { id: 'expenses', label: `ค่าใช้จ่ายดำเนินงาน (${expenses.length})`, icon: <Receipt className="h-3.5 w-3.5" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#A56BFF]/20 text-[#D4B8FF] border border-[#A56BFF]/45'
                : 'bg-[#141A27] text-[#B7BDCC] border border-white/[0.06] hover:text-[#F4F1EA]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {tab === 'budgets' && (
        <div className="space-y-6">
          {/* Active Budget Progress Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgetStatuses.map((b) => {
              const barColor =
                b.alertLevel === 'exceeded_100'
                  ? 'bg-[#FF5577]'
                  : b.alertLevel === 'high_90'
                    ? 'bg-[#F4C76A]'
                    : b.alertLevel === 'warning_80'
                      ? 'bg-[#A56BFF]'
                      : 'bg-[#35D99A]';

              const statusText =
                b.alertLevel === 'exceeded_100'
                  ? 'เกินงบ 100%!'
                  : b.alertLevel === 'high_90'
                    ? 'ใกล้เต็ม 90%'
                    : b.alertLevel === 'warning_80'
                      ? 'เตือน 80%'
                      : 'อยู่ในแผน';

              return (
                <Card key={b.budget.id} variant="surface" className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-[#35E8FF]">
                        {SCOPE_LABELS[b.budget.scope]}
                        {b.budget.categoryTag ? ` · Tag: ${b.budget.categoryTag}` : ''}
                      </p>
                      <h3 className="mt-0.5 font-display text-base font-semibold text-[#F4F1EA]">
                        {b.budget.name}
                      </h3>
                      <p className="font-mono-tabular text-[11px] text-[#7C8499]">
                        งวด {b.budget.periodStart} ถึง {b.budget.periodEnd}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          b.alertLevel === 'exceeded_100'
                            ? 'text-[#FF5577]'
                            : b.alertLevel === 'high_90'
                              ? 'text-[#F4C76A]'
                              : b.alertLevel === 'warning_80'
                                ? 'text-[#A56BFF]'
                                : 'text-[#35D99A]'
                        }`}
                      >
                        {statusText}
                      </span>
                      <button
                        type="button"
                        onClick={() => actor && void deleteBudget(actor, b.budget)}
                        className="p-1.5 text-[#7C8499] hover:text-[#FF5577] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-full rounded-full bg-[#080B14] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.min(100, b.usedPercent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono-tabular text-xs">
                      <span className="text-[#F4F1EA] font-semibold">
                        ใช้จริง ฿{b.actualSpent.toLocaleString('th-TH')}
                      </span>
                      <span className="text-[#B7BDCC]">
                        {b.usedPercent.toFixed(1)}% / แผน ฿{b.budget.plannedAmount.toLocaleString('th-TH')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/[0.06] text-xs font-mono-tabular">
                    <div>
                      <span className="text-[#7C8499] block">งบคงเหลือ</span>
                      <span className="font-semibold text-[#35D99A]">
                        ฿{b.remaining.toLocaleString('th-TH')}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#7C8499] block">ยอดเกินงบ</span>
                      <span
                        className={`font-semibold ${
                          b.overBudgetAmount > 0 ? 'text-[#FF5577]' : 'text-[#7C8499]'
                        }`}
                      >
                        {b.overBudgetAmount > 0
                          ? `+฿${b.overBudgetAmount.toLocaleString('th-TH')}`
                          : '฿0'}
                      </span>
                    </div>
                  </div>

                  {b.alertLevel !== 'ok' && (
                    <div className="flex items-center gap-2 text-xs text-[#F4C76A]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        แจ้งเตือนอัตโนมัติ: ใช้งบถึงเกณฑ์ {b.usedPercent.toFixed(1)}% แล้ว (เกณฑ์เตือน 80% / 90% / 100%)
                      </span>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Create Budget Form */}
          <Card variant="surface" className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA] mb-4">
              <Plus className="h-4 w-4 text-[#35E8FF]" />
              <span>สร้างแผนงบประมาณใหม่</span>
            </div>
            <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <input
                type="text"
                required
                placeholder="ชื่อแผนงบประมาณ *"
                value={budForm.name}
                onChange={(e) => setBudForm((s) => ({ ...s, name: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <select
                value={budForm.scope}
                onChange={(e) => setBudForm((s) => ({ ...s, scope: e.target.value as BudgetScope }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                {(Object.keys(SCOPE_LABELS) as BudgetScope[]).map((k) => (
                  <option key={k} value={k}>
                    {SCOPE_LABELS[k]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="หมวด Tag (เช่น kitchen, seafood, beverage)"
                value={budForm.categoryTag}
                onChange={(e) => setBudForm((s) => ({ ...s, categoryTag: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="date"
                required
                value={budForm.periodStart}
                onChange={(e) => setBudForm((s) => ({ ...s, periodStart: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <input
                type="date"
                required
                value={budForm.periodEnd}
                onChange={(e) => setBudForm((s) => ({ ...s, periodEnd: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="วงเงินงบประมาณ (THB) *"
                value={budForm.plannedAmount}
                onChange={(e) => setBudForm((s) => ({ ...s, plannedAmount: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button type="submit" variant="primary" size="sm" disabled={saving}>
                  บันทึกแผนงบประมาณ
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'purchases' && (
        <div className="space-y-5">
          <Card variant="surface" className="p-5">
            <h2 className="font-display text-sm font-semibold text-[#F4F1EA] mb-4">
              บันทึกรายการจัดซื้อวัตถุดิบ (หักยอดงบประมาณอัตโนมัติ)
            </h2>
            <form onSubmit={handleSavePurchase} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={purForm.ingredientId}
                onChange={(e) => {
                  const ing = ingredients.find((x) => x.id === e.target.value);
                  setPurForm((s) => ({
                    ...s,
                    ingredientId: e.target.value,
                    ingredientName: ing?.name ?? s.ingredientName,
                    supplierId: ing?.supplierId ?? s.supplierId,
                    supplierName: ing?.supplierName ?? s.supplierName,
                    unit: ing?.purchaseUnit ?? s.unit,
                  }));
                }}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="">-- เลือกวัตถุดิบ (หรือพิมพ์เอง) --</option>
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="ชื่อรายการที่จัดซื้อ *"
                value={purForm.ingredientName}
                onChange={(e) => setPurForm((s) => ({ ...s, ingredientName: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="number"
                min={0}
                step="any"
                required
                placeholder="ยอดเงินรวม (THB) *"
                value={purForm.totalAmount}
                onChange={(e) => setPurForm((s) => ({ ...s, totalAmount: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <input
                type="date"
                required
                value={purForm.purchaseDate}
                onChange={(e) => setPurForm((s) => ({ ...s, purchaseDate: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <select
                value={purForm.budgetScope}
                onChange={(e) =>
                  setPurForm((s) => ({ ...s, budgetScope: e.target.value as BudgetScope }))
                }
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                {(Object.keys(SCOPE_LABELS) as BudgetScope[]).map((k) => (
                  <option key={k} value={k}>
                    {SCOPE_LABELS[k]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Tag งบ (kitchen / seafood / beverage)"
                value={purForm.categoryTag}
                onChange={(e) => setPurForm((s) => ({ ...s, categoryTag: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="text"
                placeholder="เลขที่บิล / Invoice"
                value={purForm.invoiceRef}
                onChange={(e) => setPurForm((s) => ({ ...s, invoiceRef: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                บันทึกการจัดซื้อ
              </Button>
            </form>
          </Card>

          <Card variant="surface" padded={false}>
            <div className="divide-y divide-white/[0.06]">
              {purchases.map((p) => (
                <div
                  key={p.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-sm text-[#F4F1EA]">{p.ingredientName}</p>
                    <p className="font-mono-tabular text-xs text-[#7C8499]">
                      {p.purchaseDate} · {p.supplierName || 'ไม่ระบุร้าน'} · Tag: {p.categoryTag || '-'}
                      {p.invoiceRef ? ` · บิล ${p.invoiceRef}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono-tabular text-sm font-semibold text-[#F4C76A]">
                      ฿{p.totalAmount.toLocaleString('th-TH')}
                    </span>
                    <button
                      type="button"
                      onClick={() => actor && void deletePurchase(actor, p)}
                      className="p-1.5 text-[#7C8499] hover:text-[#FF5577] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {purchases.length === 0 && (
                <p className="p-8 text-center text-sm text-[#7C8499]">ยังไม่มีรายการจัดซื้อ</p>
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-5">
          <Card variant="surface" className="p-5">
            <h2 className="font-display text-sm font-semibold text-[#F4F1EA] mb-4">
              บันทึกค่าใช้จ่ายดำเนินงาน (แยกจากต้นทุนวัตถุดิบเพื่อคำนวณ Net Profit ที่แม่นยำ)
            </h2>
            <form onSubmit={handleSaveExpense} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                placeholder="รายการค่าใช้จ่าย *"
                value={expForm.title}
                onChange={(e) => setExpForm((s) => ({ ...s, title: e.target.value }))}
                className="lg:col-span-2 h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <select
                value={expForm.category}
                onChange={(e) =>
                  setExpForm((s) => ({ ...s, category: e.target.value as ExpenseCategory }))
                }
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                {(Object.keys(EXPENSE_LABELS) as ExpenseCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {EXPENSE_LABELS[k]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step="any"
                required
                placeholder="จำนวนเงิน (THB) *"
                value={expForm.amount}
                onChange={(e) => setExpForm((s) => ({ ...s, amount: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <input
                type="date"
                required
                value={expForm.expenseDate}
                onChange={(e) => setExpForm((s) => ({ ...s, expenseDate: e.target.value }))}
                className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                <Button type="submit" variant="primary" size="sm" disabled={saving}>
                  บันทึกค่าใช้จ่าย
                </Button>
              </div>
            </form>
          </Card>

          <Card variant="surface" padded={false}>
            <div className="divide-y divide-white/[0.06]">
              {expenses.map((ex) => (
                <div
                  key={ex.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-sm text-[#F4F1EA]">{ex.title}</p>
                    <p className="font-mono-tabular text-xs text-[#7C8499]">
                      {ex.expenseDate} · {EXPENSE_LABELS[ex.category]}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono-tabular text-sm font-semibold text-[#FF5577]">
                      ฿{ex.amount.toLocaleString('th-TH')}
                    </span>
                    <button
                      type="button"
                      onClick={() => actor && void deleteExpense(actor, ex)}
                      className="p-1.5 text-[#7C8499] hover:text-[#FF5577] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {expenses.length === 0 && (
                <p className="p-8 text-center text-sm text-[#7C8499]">ยังไม่มีรายการค่าใช้จ่ายดำเนินงาน</p>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
