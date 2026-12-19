import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FolderTree,
  Package,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { MASTER_CATEGORIES, MASTER_PRODUCTS } from '../../data/loftBarMasterCatalog';
import { importMasterCatalogToFirestore } from '../../services/firestoreCatalog';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

function formatBangkokTime(ts: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '-';
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(ts.toDate());
}

export function AdminDashboardOverview({
  onNavigateTab,
}: {
  onNavigateTab: (tab: string) => void;
}) {
  const { actor, isAdminOrOwner } = useAuth();
  const {
    categories,
    products,
    promotions,
    activityLogs,
    firestoreProductCount,
    firestoreCategoryCount,
  } = useCatalog();

  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const stats = useMemo(() => {
    const liveProducts = firestoreProductCount > 0 ? products : [];
    const activeNonDeleted = liveProducts.filter((p) => !p.isDeleted);
    const availableCount = activeNonDeleted.filter((p) => p.status === 'available').length;
    const disabledCount = activeNonDeleted.filter((p) => p.status === 'disabled').length;
    const outOfStockCount = activeNonDeleted.filter((p) => p.status === 'out_of_stock').length;
    const specialPriceProducts = activeNonDeleted.filter(
      (p) => p.specialPrice !== null && p.specialPrice < p.regularPrice
    ).length;
    const activePromosCount = promotions.filter((pr) => pr.isActive).length;

    return {
      totalProducts: activeNonDeleted.length,
      totalCategories: firestoreCategoryCount,
      availableCount,
      disabledCount,
      outOfStockCount,
      promoTotal: specialPriceProducts + activePromosCount,
    };
  }, [products, promotions, firestoreProductCount, firestoreCategoryCount]);

  const handleSeedMasterCatalog = async () => {
    if (!actor || !isAdminOrOwner) return;
    setSeeding(true);
    setSeedMessage(null);
    try {
      const existingCats = firestoreCategoryCount > 0 ? categories : [];
      const existingProds = firestoreProductCount > 0 ? products : [];
      const result = await importMasterCatalogToFirestore(actor, existingCats, existingProds);
      setSeedMessage(
        `นำเข้าฐานข้อมูล LOFT BAR สำเร็จ: เพิ่มหมวดหมู่ ${result.categoriesAdded} หมวด, สินค้า ${result.productsAdded} รายการ (ข้ามรายการซ้ำ ${result.skippedDuplicates})`
      );
    } catch (err) {
      setSeedMessage(
        `เกิดข้อผิดพลาดในการนำเข้า: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            ภาพรวมระบบหลังบ้าน (Dashboard)
          </h1>
          <p className="mt-1 text-sm text-[#9C988E]">
            ข้อมูลจริงแบบเรียลไทม์จาก Cloud Firestore · อัปเดตหน้าเว็บลูกค้าอัตโนมัติ
          </p>
        </div>

        {isAdminOrOwner && (
          <Button variant="primary" size="sm" onClick={() => onNavigateTab('products')}>
            <Package className="h-4 w-4" />
            <span>จัดการสินค้า</span>
          </Button>
        )}
      </div>

      {/* One-Click LOFT BAR Master Menu Firestore Sync Banner */}
      {isAdminOrOwner && firestoreProductCount < MASTER_PRODUCTS.length && (
        <Card variant="amber" className="p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#E5A93C]">
                <Database className="h-4 w-4" />
                <span>
                  ซิงค์ฐานข้อมูลเมนู LOFT BAR เดิม ({MASTER_CATEGORIES.length} หมวดหมู่ ·{' '}
                  {MASTER_PRODUCTS.length} รายการ) ลง Firestore
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#D7D3C8] max-w-2xl">
                ขณะนี้มีข้อมูลใน Firestore แล้ว {firestoreCategoryCount} หมวด / {firestoreProductCount}{' '}
                รายการ กดปุ่มด้านขวาเพื่อนำเข้ารายการอาหารและเครื่องดื่ม LOFT BAR ครบทั้ง 18 หมวดลงฐานข้อมูลออนไลน์ทันที (ตรวจสอบซ้ำอัตโนมัติ ไม่สร้างข้อมูลซ้ำ)
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              disabled={seeding}
              onClick={handleSeedMasterCatalog}
              className="shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>{seeding ? 'กำลังนำเข้าข้อมูล...' : 'นำเข้าเมนู LOFT BAR ทั้งหมดลง Firestore'}</span>
            </Button>
          </div>
          {seedMessage && (
            <p className="mt-4 border-t border-white/[0.1] pt-3 text-xs text-[#6EE7B7]">
              {seedMessage}
            </p>
          )}
        </Card>
      )}

      {/* 6 Real KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard
          label="จำนวนสินค้าทั้งหมด"
          value={stats.totalProducts}
          icon={<Package className="h-4 w-4 text-[#E5A93C]" />}
        />
        <StatCard
          label="จำนวนหมวดหมู่"
          value={stats.totalCategories}
          icon={<FolderTree className="h-4 w-4 text-[#22D3EE]" />}
        />
        <StatCard
          label="สินค้าที่เปิดขาย"
          value={stats.availableCount}
          icon={<CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
        />
        <StatCard
          label="สินค้าที่ปิดขาย"
          value={stats.disabledCount}
          icon={<XCircle className="h-4 w-4 text-[#9C988E]" />}
        />
        <StatCard
          label="สินค้าหมด"
          value={stats.outOfStockCount}
          icon={<AlertCircle className="h-4 w-4 text-[#F87171]" />}
        />
        <StatCard
          label="สินค้าที่กำลังจัดโปรโมชั่น"
          value={stats.promoTotal}
          icon={<Tag className="h-4 w-4 text-[#A855F7]" />}
        />
      </div>

      {/* Recent Edits / Activity Log Preview */}
      <Card variant="surface" padded={false}>
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2 className="font-display text-base font-semibold text-[#F4F1EA]">
            รายการแก้ไขล่าสุด (Activity Logs)
          </h2>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={() => onNavigateTab('logs')}
              className="text-xs text-[#22D3EE] hover:underline cursor-pointer"
            >
              ดูประวัติทั้งหมด →
            </button>
          )}
        </div>

        {activityLogs.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-[#7C7A74]">
            ยังไม่มีบันทึกการแก้ไขในฐานข้อมูล เมื่อมีการเพิ่ม แก้ไข หรือลบสินค้า ระบบจะบันทึกอัตโนมัติที่นี่
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.06] text-[11px] text-[#7C7A74]">
                <tr>
                  <th className="px-6 py-3 font-medium">วัน-เวลา</th>
                  <th className="px-4 py-3 font-medium">ผู้ดำเนินการ</th>
                  <th className="px-4 py-3 font-medium">การกระทำ</th>
                  <th className="px-4 py-3 font-medium">รายการ</th>
                  <th className="px-6 py-3 font-medium">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {activityLogs.slice(0, 10).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3 font-mono-tabular text-xs text-[#9C988E] whitespace-nowrap">
                      {formatBangkokTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[#F4F1EA]">{log.actorName}</span>
                      <span className="ml-2 font-mono-tabular text-[10px] text-[#E5A93C]">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-[#22D3EE] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-[#F4F1EA]">{log.entityName}</td>
                    <td className="px-6 py-3 text-xs text-[#9C988E] max-w-xs truncate">
                      {log.newValue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#0F1117] border border-white/[0.08] p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#9C988E]">{label}</span>
        {icon}
      </div>
      <p className="mt-3 font-mono-tabular text-3xl font-bold text-[#F4F1EA]">
        {value.toLocaleString('th-TH')}
      </p>
    </div>
  );
}
