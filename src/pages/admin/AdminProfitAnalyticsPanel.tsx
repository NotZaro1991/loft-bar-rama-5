import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Database,
  Download,
  Flame,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useCosting } from '../../context/CostingContext';
import { createSale, seedSampleCostingData } from '../../services/firestoreCosting';
import { computeProfitAnalytics } from '../../utils/costCalculations';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatThb(val: number): string {
  return `฿${Math.round(val).toLocaleString('th-TH')}`;
}

export function AdminProfitAnalyticsPanel({
  onNavigateTab,
}: {
  onNavigateTab?: (tab: string) => void;
}) {
  const { actor, isManagerOrAbove } = useAuth();
  const { products } = useCatalog();
  const {
    sales,
    expenses,
    recipeAnalyses,
    recipeAnalysisByProductId,
    budgetStatuses,
    liveAlerts,
  } = useCosting();

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Quick Daily Sales entry (available to STAFF and above!)
  const [saleForm, setSaleForm] = useState({
    productId: '',
    quantitySold: '5',
    saleDate: todayIso(),
    channel: 'dine_in' as 'dine_in' | 'takeaway' | 'event' | 'other',
    notes: '',
  });
  const [savingSale, setSavingSale] = useState(false);

  const summary = useMemo(
    () =>
      computeProfitAnalytics(
        sales,
        expenses,
        recipeAnalyses,
        products,
        dateFrom || undefined,
        dateTo || undefined
      ),
    [sales, expenses, recipeAnalyses, products, dateFrom, dateTo]
  );

  const budgetChartData = useMemo(
    () =>
      budgetStatuses.map((b) => ({
        name: b.budget.name.length > 16 ? `${b.budget.name.slice(0, 16)}…` : b.budget.name,
        planned: b.budget.plannedAmount,
        actual: b.actualSpent,
        usedPct: b.usedPercent,
      })),
    [budgetStatuses]
  );

  const activeProducts = useMemo(
    () => products.filter((p) => !p.isDeleted && p.regularPrice > 0),
    [products]
  );

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !saleForm.productId) return;
    const prod = activeProducts.find((p) => p.id === saleForm.productId);
    if (!prod) return;
    setSavingSale(true);
    setFeedback(null);
    try {
      const unitSellingPrice =
        prod.specialPrice !== null && prod.specialPrice > 0 ? prod.specialPrice : prod.regularPrice;
      // Staff never receives internal recipe cost; Manager+ attaches accurate cost snapshot
      const unitCostSnapshot = isManagerOrAbove
        ? recipeAnalysisByProductId.get(prod.id)?.totalRecipeCost ?? 0
        : 0;

      await createSale(actor, {
        productId: prod.id,
        productName: prod.nameTh,
        categoryId: prod.categoryId,
        quantitySold: Number(saleForm.quantitySold) || 1,
        unitSellingPrice,
        unitCostSnapshot,
        saleDate: saleForm.saleDate,
        channel: saleForm.channel,
        notes: saleForm.notes,
      });
      setSaleForm((s) => ({ ...s, quantitySold: '1', notes: '' }));
      setFeedback(`บันทึกยอดขาย "${prod.nameTh}" เรียบร้อยแล้ว`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกยอดขายได้');
    } finally {
      setSavingSale(false);
    }
  };

  const handleSeedAll = async () => {
    if (!actor || !isManagerOrAbove) return;
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await seedSampleCostingData(actor);
      setFeedback(
        `โหลดชุดข้อมูลตัวอย่าง LOFT BAR เรียบร้อยแล้ว (วัตถุดิบ ${res.ingredients}, สูตร ${res.recipes}, ยอดขาย ${res.sales}, งบประมาณ ${res.budgets})`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'โหลดข้อมูลตัวอย่างไม่สำเร็จ');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['LOFT BAR RAMA 5 - Profit & Food Cost Analytics Report'],
      ['Date Range', dateFrom || 'All', 'To', dateTo || 'All'],
      [],
      ['Metric', 'Value (THB / %)'],
      ['Total Sales (ยอดขายรวม)', String(summary.totalSales)],
      ['Ingredient Cost / COGS (ต้นทุนวัตถุดิบ)', String(summary.ingredientCost)],
      ['Gross Profit (กำไรขั้นต้น)', String(summary.grossProfit)],
      ['Gross Margin %', `${summary.grossMarginPct}%`],
      ['Operating Expenses (ค่าใช้จ่ายดำเนินงาน)', String(summary.operatingExpenses)],
      ['Net Profit (กำไรสุทธิ)', String(summary.netProfit)],
      ['Net Margin %', `${summary.netMarginPct}%`],
      ['Average Food Cost %', `${summary.avgFoodCostPct}%`],
      [],
      ['Menu', 'Selling Price (THB)', 'Recipe Cost (THB)', 'Gross Margin (THB)', 'Food Cost %'],
      ...recipeAnalyses.map((r) => [
        r.recipe.productName,
        String(r.currentSellingPrice),
        String(r.totalRecipeCost),
        String(r.grossMargin),
        `${r.foodCostPct}%`,
      ]),
    ];

    const csvContent =
      '\uFEFF' +
      rows
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LOFT-BAR-Profit-Report-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Staff View: Permitted Daily Sales Entry only (zero internal cost / profit exposure!)
  if (!isManagerOrAbove) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            บันทึกยอดขายประจำวัน (Staff)
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            บันทึกจำนวนเมนูที่ขายได้ในกะงานของคุณ (ข้อมูลต้นทุนและกำไรของร้านสงวนสิทธิ์สำหรับ Manager / Admin / Owner)
          </p>
        </div>

        {feedback && (
          <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
            {feedback}
          </div>
        )}

        <Card variant="surface" className="p-5">
          <form onSubmit={handleRecordSale} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              required
              value={saleForm.productId}
              onChange={(e) => setSaleForm((s) => ({ ...s, productId: e.target.value }))}
              className="lg:col-span-2 h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
            >
              <option value="">-- เลือกเมนูที่ขาย --</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameTh} (฿{p.regularPrice})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              required
              placeholder="จำนวนจาน/แก้ว"
              value={saleForm.quantitySold}
              onChange={(e) => setSaleForm((s) => ({ ...s, quantitySold: e.target.value }))}
              className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
            />
            <Button type="submit" variant="primary" size="sm" disabled={savingSale}>
              <PlusCircle className="h-4 w-4" />
              <span>บันทึกยอดขาย</span>
            </Button>
          </form>
        </Card>

        <Card variant="surface" padded={false}>
          <div className="border-b border-white/[0.08] px-5 py-3.5 text-sm font-semibold text-[#F4F1EA]">
            ยอดขายที่คุณบันทึกไว้ ({sales.length})
          </div>
          <div className="divide-y divide-white/[0.06]">
            {sales.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between text-xs sm:text-sm">
                <div>
                  <p className="font-medium text-[#F4F1EA]">{s.productName}</p>
                  <p className="font-mono-tabular text-xs text-[#7C8499]">
                    {s.saleDate} · {s.quantitySold} รายการ
                  </p>
                </div>
                <span className="font-mono-tabular font-semibold text-[#35E8FF]">
                  {formatThb(s.totalRevenue)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Date Filter + Export */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            แดชบอร์ดวิเคราะห์ต้นทุน &amp; กำไร (Profit Analytics)
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            แยกแสดงกำไรขั้นต้น (Gross Profit) และกำไรสุทธิ (Net Profit) ชัดเจน พร้อมกราฟวิเคราะห์และส่งออก CSV
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="จากวันที่"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-xl bg-[#141A27] border border-white/[0.12] px-3 font-mono-tabular text-xs text-[#F4F1EA]"
          />
          <span className="text-xs text-[#7C8499]">ถึง</span>
          <input
            type="date"
            aria-label="ถึงวันที่"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-xl bg-[#141A27] border border-white/[0.12] px-3 font-mono-tabular text-xs text-[#F4F1EA]"
          />
          {sales.length === 0 && recipeAnalyses.length === 0 && (
            <Button variant="cyan" size="sm" disabled={seeding} onClick={() => void handleSeedAll()}>
              <Database className="h-4 w-4" />
              <span>{seeding ? 'กำลังโหลด...' : 'โหลดข้อมูลตัวอย่าง'}</span>
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            <span>ส่งออก CSV</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Row 1: Financial P&L KPIs (Explicit Gross vs Net Separation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card variant="surface" className="p-4">
          <p className="text-[11px] text-[#7C8499]">ยอดขายรวม (Total Sales)</p>
          <p className="mt-1 font-mono-tabular loft-kpi-value font-bold text-[#35E8FF]">
            {formatThb(summary.totalSales)}
          </p>
          <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
            ขายแล้ว {summary.totalUnitsSold.toLocaleString('th-TH')} จาน/แก้ว
          </p>
        </Card>

        <Card variant="surface" className="p-4">
          <p className="text-[11px] text-[#7C8499]">ต้นทุนวัตถุดิบ (COGS)</p>
          <p className="mt-1 font-mono-tabular loft-kpi-value font-bold text-[#F4C76A]">
            {formatThb(summary.ingredientCost)}
          </p>
          <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
            Food Cost เฉลี่ย {summary.avgFoodCostPct.toFixed(1)}%
          </p>
        </Card>

        <Card variant="surface" className="p-4 border border-[#35D99A]/25">
          <p className="text-[11px] text-[#35D99A]">กำไรขั้นต้น (Gross Profit)</p>
          <p className="mt-1 font-mono-tabular loft-kpi-value font-bold text-[#35D99A]">
            {formatThb(summary.grossProfit)}
          </p>
          <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
            ยอดขาย − ต้นทุนวัตถุดิบ ({summary.grossMarginPct.toFixed(1)}%)
          </p>
        </Card>

        <Card variant="surface" className="p-4">
          <p className="text-[11px] text-[#7C8499]">ค่าใช้จ่ายดำเนินงาน (OpEx)</p>
          <p className="mt-1 font-mono-tabular loft-kpi-value font-bold text-[#A56BFF]">
            {formatThb(summary.operatingExpenses)}
          </p>
          <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
            ค่าแรง ไฟ แก๊ส ดนตรีสด ฯลฯ
          </p>
        </Card>

        <Card
          variant="glass"
          className={`p-4 border ${
            summary.netProfit >= 0 ? 'border-[#35E8FF]/35' : 'border-[#FF5577]/45'
          }`}
        >
          <p className="text-[11px] text-[#F4C76A]">กำไรสุทธิ (Net Profit)</p>
          <p
            className={`mt-1 font-mono-tabular loft-kpi-value font-bold ${
              summary.netProfit >= 0 ? 'text-[#F4F1EA]' : 'text-[#FF5577]'
            }`}
          >
            {formatThb(summary.netProfit)}
          </p>
          <p className="mt-1 font-mono-tabular text-[11px] text-[#B7BDCC]">
            กำไรขั้นต้น − ค่าใช้จ่าย ({summary.netMarginPct.toFixed(1)}%)
          </p>
        </Card>
      </div>

      {/* Row 2: Operational Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card variant="surface" className="p-4 flex items-start gap-3">
          <Flame className="h-5 w-5 text-[#F4C76A] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[11px] text-[#7C8499]">เมนูขายดีที่สุด (Best Seller)</p>
            <p className="mt-0.5 font-semibold text-sm text-[#F4F1EA] truncate">
              {summary.bestSellingMenu?.name || 'ยังไม่มียอดขาย'}
            </p>
            <p className="font-mono-tabular text-xs text-[#35E8FF]">
              {summary.bestSellingMenu
                ? `${summary.bestSellingMenu.qty} จาน · ${formatThb(summary.bestSellingMenu.revenue)}`
                : '-'}
            </p>
          </div>
        </Card>

        <Card variant="surface" className="p-4 flex items-start gap-3">
          <Award className="h-5 w-5 text-[#35D99A] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-[11px] text-[#7C8499]">เมนูกำไรต่อจานสูงสุด (Highest Margin)</p>
            <p className="mt-0.5 font-semibold text-sm text-[#F4F1EA] truncate">
              {summary.highestMarginMenu?.name || 'ยังไม่มีสูตรเมนู'}
            </p>
            <p className="font-mono-tabular text-xs text-[#35D99A]">
              {summary.highestMarginMenu
                ? `+฿${summary.highestMarginMenu.grossMargin.toFixed(0)}/จาน (${summary.highestMarginMenu.grossMarginPct.toFixed(1)}%)`
                : '-'}
            </p>
          </div>
        </Card>

        <button
          type="button"
          onClick={() => onNavigateTab?.('alerts')}
          className="text-left cursor-pointer"
        >
          <Card variant="surface" className="p-4 flex items-start gap-3 hover:border-[#FF5577]/40 transition-colors">
            <AlertTriangle className="h-5 w-5 text-[#FF5577] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#7C8499]">แจ้งเตือนต้นทุน &amp; งบประมาณ</p>
              <p className="mt-0.5 font-mono-tabular font-semibold text-sm text-[#FF5577]">
                {liveAlerts.length} รายการ ({summary.highCostMenuCount} เมนูต้นทุนสูง)
              </p>
              <p className="text-xs text-[#B7BDCC]">คลิกเพื่อดูคำแนะนำการปรับราคาและคุมงบ →</p>
            </div>
          </Card>
        </button>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Daily Sales & Gross Profit */}
        <Card variant="surface" className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-[#35E8FF]" />
            <h2 className="font-display text-sm font-semibold text-[#F4F1EA]">
              ยอดขายและกำไรขั้นต้นรายวัน (Daily Sales &amp; Gross Profit)
            </h2>
          </div>
          <div className="h-64 w-full">
            {summary.dailySalesSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#7C8499]">
                ยังไม่มีข้อมูลยอดขายสำหรับสร้างกราฟ
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.dailySalesSeries}>
                  <defs>
                    <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#35E8FF" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#35E8FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradGP" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#35D99A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#35D99A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#7C8499" fontSize={11} />
                  <YAxis stroke="#7C8499" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141A27',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="ยอดขาย (฿)"
                    stroke="#35E8FF"
                    fill="url(#gradSales)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="grossProfit"
                    name="กำไรขั้นต้น (฿)"
                    stroke="#35D99A"
                    fill="url(#gradGP)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Chart 2: Food Cost % Trend */}
        <Card variant="surface" className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-4 w-4 text-[#F4C76A]" />
            <h2 className="font-display text-sm font-semibold text-[#F4F1EA]">
              แนวโน้มสัดส่วนต้นทุนอาหาร (Food Cost % Trend)
            </h2>
          </div>
          <div className="h-64 w-full">
            {summary.dailySalesSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#7C8499]">
                ยังไม่มีข้อมูลแนวโน้ม Food Cost %
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.dailySalesSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#7C8499" fontSize={11} />
                  <YAxis stroke="#7C8499" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141A27',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={35}
                    stroke="#FF5577"
                    strokeDasharray="4 4"
                    label={{ value: 'เป้า 35%', fill: '#FF5577', fontSize: 11 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="foodCostPct"
                    name="Food Cost %"
                    stroke="#F4C76A"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#F4C76A' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Chart 3: Menu Profit Comparison */}
        <Card variant="surface" className="p-5">
          <h2 className="font-display text-sm font-semibold text-[#F4F1EA] mb-4">
            เปรียบเทียบต้นทุนและกำไรขั้นต้นรายเมนู (Menu Profit Comparison)
          </h2>
          <div className="h-64 w-full">
            {summary.menuProfitComparison.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#7C8499]">
                ยังไม่มีสูตรเมนูสำหรับเปรียบเทียบ
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.menuProfitComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#7C8499" fontSize={10} />
                  <YAxis stroke="#7C8499" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141A27',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="recipeCost" name="ต้นทุน/จาน (฿)" fill="#A56BFF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="grossMargin" name="กำไรขั้นต้น/จาน (฿)" fill="#35D99A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Chart 4: Budget Usage vs Plan */}
        <Card variant="surface" className="p-5">
          <h2 className="font-display text-sm font-semibold text-[#F4F1EA] mb-4">
            เปรียบเทียบการใช้งบประมาณจริงกับแผน (Budget Usage)
          </h2>
          <div className="h-64 w-full">
            {budgetChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#7C8499]">
                ยังไม่มีแผนงบประมาณ
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#7C8499" fontSize={10} />
                  <YAxis stroke="#7C8499" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141A27',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="planned" name="แผนงบ (฿)" fill="#35E8FF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name="ใช้จริง (฿)" fill="#F4C76A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Daily Sales Entry (for live testing & daily operations) */}
      <Card variant="surface" className="p-5">
        <h2 className="font-display text-sm font-semibold text-[#F4F1EA] mb-3">
          บันทึกยอดขายเมนูรายวันอย่างรวดเร็ว (คำนวณกำไรและกราฟทันที)
        </h2>
        <form onSubmit={handleRecordSale} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            required
            value={saleForm.productId}
            onChange={(e) => setSaleForm((s) => ({ ...s, productId: e.target.value }))}
            className="lg:col-span-2 h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
          >
            <option value="">-- เลือกเมนูอาหาร/เครื่องดื่ม --</option>
            {activeProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameTh} (฿{p.regularPrice})
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            required
            placeholder="จำนวนที่ขาย"
            value={saleForm.quantitySold}
            onChange={(e) => setSaleForm((s) => ({ ...s, quantitySold: e.target.value }))}
            className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
          />
          <input
            type="date"
            required
            value={saleForm.saleDate}
            onChange={(e) => setSaleForm((s) => ({ ...s, saleDate: e.target.value }))}
            className="h-11 rounded-xl bg-[#080B14] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
          />
          <Button type="submit" variant="primary" size="sm" disabled={savingSale}>
            <PlusCircle className="h-4 w-4" />
            <span>บันทึกยอดขาย</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
