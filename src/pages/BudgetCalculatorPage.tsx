import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Banknote,
  Calculator,
  Check,
  Copy,
  CreditCard,
  Layers,
  MapPin,
  Minus,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { CategoryDoc, ProductDoc } from '../types/catalog';
import { isUniqueMenuProductImage } from '../../shared/menu-images/promptBuilder';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SafeImage } from '../components/ui/SafeImage';
import { CategoryMenuIcon } from '../components/menu/CategoryMenuIcon';
import { DemoReceiptModal } from '../components/budget/DemoReceiptModal';
import {
  DemoPaymentMethod,
  DemoReceiptData,
  formatMoney,
  getPaymentMethodLabelTh,
} from '../utils/demoReceiptCanvas';
import { sortMenuProductsByPriceGrouped } from '../utils/menuSorting';

interface NeonTheme {
  accent: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
  activeShadow: string;
  inactiveBorder: string;
  inactiveText: string;
  badgeBg: string;
  dotBg: string;
  cardBorder: string;
  headerBg: string;
}

const NEON_THEMES: NeonTheme[] = [
  {
    accent: '#FF2E93',
    activeBg: 'bg-[#FF2E93]/20',
    activeBorder: 'border-[#FF2E93]',
    activeText: 'text-[#FF85C8]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(255,46,147,0.75)]',
    inactiveBorder: 'border-[#FF2E93]/30 hover:border-[#FF2E93]/75',
    inactiveText: 'text-[#FFB3DD]',
    badgeBg: 'bg-[#FF2E93] text-[#080B14]',
    dotBg: 'bg-[#FF2E93] shadow-[0_0_10px_#FF2E93]',
    cardBorder: 'border-[#FF2E93]/55 bg-[#1B1323]',
    headerBg: 'from-[#FF2E93]/18 via-[#FF2E93]/6 to-transparent border-[#FF2E93]/35',
  },
  {
    accent: '#35E8FF',
    activeBg: 'bg-[#35E8FF]/18',
    activeBorder: 'border-[#35E8FF]',
    activeText: 'text-[#7DF2FF]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(53,232,255,0.75)]',
    inactiveBorder: 'border-[#35E8FF]/30 hover:border-[#35E8FF]/75',
    inactiveText: 'text-[#A8F6FF]',
    badgeBg: 'bg-[#35E8FF] text-[#080B14]',
    dotBg: 'bg-[#35E8FF] shadow-[0_0_10px_#35E8FF]',
    cardBorder: 'border-[#35E8FF]/55 bg-[#101C26]',
    headerBg: 'from-[#35E8FF]/18 via-[#35E8FF]/6 to-transparent border-[#35E8FF]/35',
  },
  {
    accent: '#A56BFF',
    activeBg: 'bg-[#A56BFF]/20',
    activeBorder: 'border-[#A56BFF]',
    activeText: 'text-[#CFAFFF]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(165,107,255,0.75)]',
    inactiveBorder: 'border-[#A56BFF]/30 hover:border-[#A56BFF]/75',
    inactiveText: 'text-[#D9C2FF]',
    badgeBg: 'bg-[#A56BFF] text-[#080B14]',
    dotBg: 'bg-[#A56BFF] shadow-[0_0_10px_#A56BFF]',
    cardBorder: 'border-[#A56BFF]/55 bg-[#191429]',
    headerBg: 'from-[#A56BFF]/18 via-[#A56BFF]/6 to-transparent border-[#A56BFF]/35',
  },
  {
    accent: '#F4C76A',
    activeBg: 'bg-[#F4C76A]/20',
    activeBorder: 'border-[#F4C76A]',
    activeText: 'text-[#FCE0A6]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(244,199,106,0.72)]',
    inactiveBorder: 'border-[#F4C76A]/30 hover:border-[#F4C76A]/75',
    inactiveText: 'text-[#F8DC9F]',
    badgeBg: 'bg-[#F4C76A] text-[#080B14]',
    dotBg: 'bg-[#F4C76A] shadow-[0_0_10px_#F4C76A]',
    cardBorder: 'border-[#F4C76A]/55 bg-[#1F1A12]',
    headerBg: 'from-[#F4C76A]/18 via-[#F4C76A]/6 to-transparent border-[#F4C76A]/35',
  },
  {
    accent: '#35D99A',
    activeBg: 'bg-[#35D99A]/18',
    activeBorder: 'border-[#35D99A]',
    activeText: 'text-[#84F3C8]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(53,217,154,0.72)]',
    inactiveBorder: 'border-[#35D99A]/30 hover:border-[#35D99A]/75',
    inactiveText: 'text-[#A2F5D5]',
    badgeBg: 'bg-[#35D99A] text-[#080B14]',
    dotBg: 'bg-[#35D99A] shadow-[0_0_10px_#35D99A]',
    cardBorder: 'border-[#35D99A]/55 bg-[#10201C]',
    headerBg: 'from-[#35D99A]/18 via-[#35D99A]/6 to-transparent border-[#35D99A]/35',
  },
  {
    accent: '#FF7A45',
    activeBg: 'bg-[#FF7A45]/20',
    activeBorder: 'border-[#FF7A45]',
    activeText: 'text-[#FFB293]',
    activeShadow: 'shadow-[0_0_20px_-4px_rgba(255,122,69,0.72)]',
    inactiveBorder: 'border-[#FF7A45]/30 hover:border-[#FF7A45]/75',
    inactiveText: 'text-[#FFC2A8]',
    badgeBg: 'bg-[#FF7A45] text-[#080B14]',
    dotBg: 'bg-[#FF7A45] shadow-[0_0_10px_#FF7A45]',
    cardBorder: 'border-[#FF7A45]/55 bg-[#221612]',
    headerBg: 'from-[#FF7A45]/18 via-[#FF7A45]/6 to-transparent border-[#FF7A45]/35',
  },
];

type PosGroupId = 'all' | 'food' | 'alcohol' | 'drinks_mixers' | 'extras';

const POS_GROUP_OPTIONS: Array<{ id: PosGroupId; labelTh: string; labelEn: string }> = [
  { id: 'all', labelTh: 'ทุกหมวดหมู่', labelEn: 'All' },
  { id: 'food', labelTh: 'เมนูอาหาร', labelEn: 'Food' },
  { id: 'alcohol', labelTh: 'เครื่องดื่มแอลกอฮอล์', labelEn: 'Alcohol' },
  { id: 'drinks_mixers', labelTh: 'เครื่องดื่ม & มิกเซอร์', labelEn: 'Drinks & Mixers' },
  { id: 'extras', labelTh: 'น้ำแข็ง & เพิ่มเติม', labelEn: 'Ice & Extras' },
];

const FOOD_CAT_IDS = new Set([
  'cat_01_single_dish',
  'cat_02_side_dish',
  'cat_03_soup_hotpot',
  'cat_04_somtum_isan',
  'cat_05_yum_spicy_salad',
  'cat_06_snacks_fried',
  'cat_07_grill',
  'cat_08_mookata_jimjum',
]);

const ALCOHOL_CAT_IDS = new Set([
  'cat_09_beer_bottle_can',
  'cat_10_draft_beer',
  'cat_11_beer_promo',
  'cat_12_beer_case_promo',
  'cat_13_soju_sunmool',
  'cat_14_spirits',
]);

const DRINKS_MIXERS_CAT_IDS = new Set(['cat_15_non_alcohol']);
const EXTRAS_CAT_IDS = new Set(['cat_16_cigarettes', 'cat_17_ice_extras', 'cat_18_services_other']);

function matchesPosGroup(category: CategoryDoc, group: PosGroupId): boolean {
  if (group === 'all') return true;
  if (group === 'food') return FOOD_CAT_IDS.has(category.id) || category.displayOrder <= 8;
  if (group === 'alcohol') {
    return ALCOHOL_CAT_IDS.has(category.id) || (category.isRegulated && !EXTRAS_CAT_IDS.has(category.id));
  }
  if (group === 'drinks_mixers') return DRINKS_MIXERS_CAT_IDS.has(category.id);
  if (group === 'extras') return EXTRAS_CAT_IDS.has(category.id);
  return true;
}

const DEMO_STORAGE_KEY = 'loftbar_demo_pos_state_v1';

interface StoredDemoState {
  quantities: Record<string, number>;
  guestCount: number;
  allowance: number;
  discount: number;
  paymentMethod: DemoPaymentMethod;
  amountReceived: number;
  tableLabel: string;
  billSequence: number;
}

function loadDemoState(): StoredDemoState {
  const defaults: StoredDemoState = {
    quantities: {},
    guestCount: 4,
    allowance: 0,
    discount: 0,
    paymentMethod: 'cash',
    amountReceived: 0,
    tableLabel: 'A05',
    billSequence: 1,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredDemoState>;
    return {
      quantities:
        parsed.quantities && typeof parsed.quantities === 'object' ? parsed.quantities : {},
      guestCount:
        typeof parsed.guestCount === 'number' && parsed.guestCount >= 1
          ? Math.min(50, Math.round(parsed.guestCount))
          : 4,
      allowance: typeof parsed.allowance === 'number' && parsed.allowance >= 0 ? parsed.allowance : 0,
      discount: typeof parsed.discount === 'number' && parsed.discount >= 0 ? parsed.discount : 0,
      paymentMethod:
        parsed.paymentMethod === 'cash' ||
        parsed.paymentMethod === 'transfer' ||
        parsed.paymentMethod === 'card'
          ? parsed.paymentMethod
          : 'cash',
      amountReceived:
        typeof parsed.amountReceived === 'number' && parsed.amountReceived >= 0
          ? parsed.amountReceived
          : 0,
      tableLabel: typeof parsed.tableLabel === 'string' ? parsed.tableLabel.slice(0, 16) : 'A05',
      billSequence:
        typeof parsed.billSequence === 'number' && parsed.billSequence >= 1
          ? Math.round(parsed.billSequence)
          : 1,
    };
  } catch {
    return defaults;
  }
}

function formatThb(value: number): string {
  return `฿${Math.round(value).toLocaleString('th-TH')}`;
}

function formatBillNumber(seq: number): string {
  return `LOFT BAR RAMA 5 - ${String(Math.max(1, seq)).padStart(4, '0')}`;
}

function hasValidPrice(p: ProductDoc): boolean {
  return (p.specialPrice !== null && p.specialPrice > 0) || p.regularPrice > 0;
}

function getUnitPrice(p: ProductDoc): number {
  if (p.specialPrice !== null && p.specialPrice > 0) return p.specialPrice;
  return p.regularPrice > 0 ? p.regularPrice : 0;
}

export function BudgetCalculatorPage() {
  const { language } = useLanguage();
  const { categories, products, systemSettings } = useCatalog();

  const initialState = useMemo(() => loadDemoState(), []);

  const [guestCount, setGuestCount] = useState(initialState.guestCount);
  const [allowance, setAllowance] = useState(initialState.allowance);
  const [discount, setDiscount] = useState(initialState.discount);
  const [paymentMethod, setPaymentMethod] = useState<DemoPaymentMethod>(initialState.paymentMethod);
  const [amountReceived, setAmountReceived] = useState(initialState.amountReceived);
  const [tableLabel, setTableLabel] = useState(initialState.tableLabel);
  const [billSequence, setBillSequence] = useState(initialState.billSequence);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<PosGroupId>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [quantities, setQuantities] = useState<Record<string, number>>(initialState.quantities);
  const [copied, setCopied] = useState(false);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<DemoReceiptData | null>(null);

  const summarySectionRef = useRef<HTMLDivElement | null>(null);

  // Persist DEMO state to LocalStorage only (never touches Firebase or real sales)
  useEffect(() => {
    try {
      const payload: StoredDemoState = {
        quantities,
        guestCount,
        allowance,
        discount,
        paymentMethod,
        amountReceived,
        tableLabel,
        billSequence,
      };
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    quantities,
    guestCount,
    allowance,
    discount,
    paymentMethod,
    amountReceived,
    tableLabel,
    billSequence,
  ]);

  const scrollToSummary = () => {
    summarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Match MenuPage visible categories so the full LOFT BAR menu is used as-is
  const eligibleCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive && (systemSettings.showRegulatedBeverages || !c.isRegulated))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [categories, systemSettings.showRegulatedBeverages]
  );

  const eligibleCatSet = useMemo(
    () => new Set(eligibleCategories.map((c) => c.id)),
    [eligibleCategories]
  );

  // Include ALL active visible products (including unpriced ones, shown as "รอข้อมูลราคา" without guessing)
  const eligibleProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !p.isDeleted &&
          p.isVisibleOnWeb &&
          p.status !== 'disabled' &&
          p.status !== 'out_of_stock' &&
          eligibleCatSet.has(p.categoryId)
      ),
    [products, eligibleCatSet]
  );

  const populatedCategories = useMemo(() => {
    const countByCat = new Map<string, number>();
    for (const p of eligibleProducts) {
      countByCat.set(p.categoryId, (countByCat.get(p.categoryId) ?? 0) + 1);
    }
    return eligibleCategories
      .filter((cat) => (countByCat.get(cat.id) ?? 0) > 0)
      .map((cat, index) => ({
        category: cat,
        count: countByCat.get(cat.id) ?? 0,
        theme: NEON_THEMES[index % NEON_THEMES.length],
      }));
  }, [eligibleCategories, eligibleProducts]);

  const visibleCategoryTabs = useMemo(
    () => populatedCategories.filter((entry) => matchesPosGroup(entry.category, selectedGroup)),
    [populatedCategories, selectedGroup]
  );

  const categoryThemeMap = useMemo(() => {
    const map = new Map<string, { category: CategoryDoc; theme: NeonTheme }>();
    for (const entry of populatedCategories) {
      map.set(entry.category.id, { category: entry.category, theme: entry.theme });
    }
    return map;
  }, [populatedCategories]);

  const productById = useMemo(
    () => new Map(eligibleProducts.map((p) => [p.id, p])),
    [eligibleProducts]
  );

  const selectedQtyByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const [id, qty] of Object.entries(quantities)) {
      if (qty <= 0) continue;
      const product = productById.get(id);
      if (!product) continue;
      map.set(product.categoryId, (map.get(product.categoryId) ?? 0) + qty);
    }
    return map;
  }, [quantities, productById]);

  const groupedSections = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const targetEntries =
      selectedCategoryId === 'all'
        ? visibleCategoryTabs
        : visibleCategoryTabs.filter((entry) => entry.category.id === selectedCategoryId);

    return targetEntries
      .map((entry) => {
        const filteredItems = eligibleProducts.filter((p) => {
          if (p.categoryId !== entry.category.id) return false;
          if (q && !`${p.nameTh} ${p.nameEn}`.toLowerCase().includes(q)) return false;
          return true;
        });
        const items = sortMenuProductsByPriceGrouped(filteredItems, 'asc');
        const sectionSubtotal = items.reduce(
          (sum, item) => sum + (quantities[item.id] ?? 0) * getUnitPrice(item),
          0
        );
        return {
          ...entry,
          items,
          sectionSubtotal,
        };
      })
      .filter((section) => section.items.length > 0);
  }, [visibleCategoryTabs, selectedCategoryId, eligibleProducts, searchTerm, quantities]);

  const selectedItems = useMemo(() => {
    return Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = productById.get(id);
        if (!product) return null;
        const priced = hasValidPrice(product);
        const unitPrice = getUnitPrice(product);
        const catMeta = categoryThemeMap.get(product.categoryId);
        return {
          product,
          qty,
          unitPrice,
          isPricePending: !priced,
          subtotal: priced ? unitPrice * qty : 0,
          categoryName:
            language === 'th'
              ? catMeta?.category.nameTh ?? ''
              : catMeta?.category.nameEn || catMeta?.category.nameTh || '',
          theme: catMeta?.theme ?? NEON_THEMES[0],
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [quantities, productById, categoryThemeMap, language]);

  const totalSelectedUnits = useMemo(
    () => selectedItems.reduce((sum, row) => sum + row.qty, 0),
    [selectedItems]
  );

  const itemsSubtotal = useMemo(
    () => selectedItems.reduce((sum, row) => sum + row.subtotal, 0),
    [selectedItems]
  );

  // Core POS Demo Formulas
  const grossSubtotal = itemsSubtotal + Math.max(0, allowance);
  const effectiveDiscount = Math.min(Math.max(0, discount), grossSubtotal);
  const netTotal = Math.max(0, grossSubtotal - effectiveDiscount);
  const effectiveAmountReceived =
    paymentMethod === 'cash' ? Math.max(0, amountReceived) : netTotal;
  const changeAmount = effectiveAmountReceived - netTotal;
  const perPerson = guestCount > 0 ? netTotal / guestCount : netTotal;

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const resetDemoData = () => {
    setQuantities({});
    setAllowance(0);
    setDiscount(0);
    setAmountReceived(0);
    setPaymentMethod('cash');
    setGuestCount(4);
    setTableLabel('A05');
    setBillSequence(1);
    setActiveReceipt(null);
    setReceiptModalOpen(false);
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const buildReceiptSnapshot = (seq: number): DemoReceiptData => {
    const receivedVal =
      paymentMethod === 'cash'
        ? amountReceived > 0
          ? amountReceived
          : netTotal
        : netTotal;
    return {
      billNumber: formatBillNumber(seq),
      issuedAt: new Date(),
      tableLabel: tableLabel.trim() || 'A05',
      staffLabel: 'Demo',
      guestCount,
      items: selectedItems.map((row) => ({
        name: row.product.nameTh,
        categoryName: row.categoryName,
        qty: row.qty,
        unitPrice: row.unitPrice,
        lineTotal: row.subtotal,
        isPricePending: row.isPricePending,
      })),
      allowance: Math.max(0, allowance),
      subtotal: grossSubtotal,
      discount: effectiveDiscount,
      netTotal,
      paymentMethod,
      amountReceived: receivedVal,
      changeAmount: receivedVal - netTotal,
      perPerson,
    };
  };

  const handleOpenDemoReceipt = () => {
    const snapshot = buildReceiptSnapshot(billSequence);
    setActiveReceipt(snapshot);
    setReceiptModalOpen(true);
  };

  const handleGenerateNextBill = () => {
    const nextSeq = billSequence + 1;
    setBillSequence(nextSeq);
    const snapshot = buildReceiptSnapshot(nextSeq);
    setActiveReceipt(snapshot);
  };

  const handleSelectGroup = (group: PosGroupId) => {
    setSelectedGroup(group);
    setSelectedCategoryId('all');
  };

  const buildSummaryText = (): string => {
    const lines = [
      `LOFT BAR RAMA 5 – ตัวอย่างใบเสร็จรับเงิน (DEMO SAMPLE)`,
      `เลขที่บิล: ${formatBillNumber(billSequence)}`,
      `${language === 'th' ? 'โต๊ะ / จำนวนแขก' : 'Table / Guests'}: ${tableLabel || 'A05'} · ${guestCount} ${language === 'th' ? 'ท่าน' : 'guests'}`,
      '--------------------------------',
      ...selectedItems.map((row) =>
        row.isPricePending
          ? `[${row.categoryName}] ${row.product.nameTh} x${row.qty} (รอข้อมูลราคา)`
          : `[${row.categoryName}] ${row.product.nameTh} x${row.qty} (${formatThb(row.unitPrice)}) = ${formatThb(row.subtotal)}`
      ),
    ];
    if (allowance > 0) {
      lines.push(`งบสำรองเพิ่มเติม: ${formatThb(allowance)}`);
    }
    lines.push('--------------------------------');
    lines.push(`ยอดรวม: ฿${formatMoney(grossSubtotal)}`);
    lines.push(`ส่วนลด: ฿${formatMoney(effectiveDiscount)}`);
    lines.push(`ยอดสุทธิ: ฿${formatMoney(netTotal)}`);
    lines.push(`วิธีชำระเงินจำลอง: ${getPaymentMethodLabelTh(paymentMethod)}`);
    lines.push(`เงินทดลองรับ: ฿${formatMoney(effectiveAmountReceived)}`);
    lines.push(
      `${changeAmount < 0 ? 'ยอดคงเหลือ (จำลอง)' : 'เงินทอนจำลอง'}: ฿${formatMoney(Math.abs(changeAmount))}`
    );
    lines.push(`เฉลี่ยต่อท่าน: ${formatThb(perPerson)}`);
    lines.push(
      'DEMO SAMPLE: เพื่อใช้คำนวณค่าอาหารก่อนมารับบริการและสาธิตหน้าร้านเท่านั้น ไม่ใช่หลักฐานการรับชำระเงินจริง และไม่ใช่ใบกำกับภาษี'
    );
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async () => {
    const text = buildSummaryText();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `LOFT BAR RAMA 5 – ${formatBillNumber(billSequence)} (DEMO)`,
          text,
        });
        return;
      } catch {
        // user cancelled share
      }
    }
    await handleCopy();
  };

  const quickCashValues = useMemo(() => {
    const candidates = [500, 1000, 2000, 3000];
    return candidates;
  }, []);

  return (
    <div className="bg-transparent py-10 pb-28 lg:py-14 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Page Header */}
        <div className="border-b border-white/[0.1] pb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#D966FF]">
              {language === 'th'
                ? 'DEMO MODE · ระบบจำลองการขายและคำนวณงบประมาณหน้าร้าน'
                : 'DEMO MODE · Pre-Visit Budget & Storefront POS Simulator'}
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-5xl font-bold text-[#F8F6F0]">
              {language === 'th' ? 'คำนวณงบและจำลองใบเสร็จ' : 'Budget & Demo POS Receipt'}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-[#D4DAE8] leading-relaxed">
              {language === 'th'
                ? 'ใช้เมนูและราคาจริงทั้งหมดของ LOFT BAR RAMA 5 สำหรับวางแผนงบประมาณและสาธิตการคิดเงินหน้าร้าน พร้อมออกภาพตัวอย่างใบเสร็จ PNG (DEMO SAMPLE) ทันที — ไม่รับชำระเงินจริงและไม่บันทึกเป็นยอดขายจริง'
                : 'Built with real LOFT BAR RAMA 5 menu items and prices for pre-visit budgeting and storefront demo receipts. No real payments or accounting records are processed.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs sm:text-sm font-semibold text-[#D4DAE8] hover:border-[#FF6EC7]/60 hover:text-[#FF85C8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>{language === 'th' ? 'รีเซ็ตข้อมูลทดลอง' : 'Reset Demo Data'}</span>
            </button>
          </div>
        </div>

        {/* POS Quick Group Switcher (Food / Alcohol / Drinks & Mixers / Extras) */}
        <div className="mt-6 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#110B1E]/90 p-1.5 border border-[#A56BFF]/30">
              {POS_GROUP_OPTIONS.map((group) => {
                const isActive = selectedGroup === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleSelectGroup(group.id)}
                    className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#9D00FF] to-[#FF1493] text-white shadow-[0_0_18px_-4px_rgba(255,20,147,0.8)]'
                        : 'text-[#C8C0DC] hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {language === 'th' ? group.labelTh : group.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#B7BDCC]">
              <Layers className="h-4 w-4 text-[#C04BFF]" />
              <span>
                {language === 'th'
                  ? `หมวดหมู่จริง (${visibleCategoryTabs.length} หมวด · ${eligibleProducts.length} เมนู)`
                  : `${visibleCategoryTabs.length} categories · ${eligibleProducts.length} items`}
              </span>
              {selectedCategoryId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className="ml-1 font-semibold text-[#35E8FF] hover:underline cursor-pointer"
                >
                  {language === 'th' ? 'ดูทั้งหมด' : 'View all'}
                </button>
              )}
            </div>
          </div>

          {/* Original LOFT BAR Neon Category Tabs */}
          <div
            role="tablist"
            aria-label={language === 'th' ? 'หมวดหมู่อาหาร' : 'Menu categories'}
            className="flex items-center gap-2 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === 'all'}
              onClick={() => setSelectedCategoryId('all')}
              className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-gradient-to-r from-[#FF2E93]/25 via-[#A56BFF]/25 to-[#35E8FF]/25 border-[#FF6EC7] text-[#F8F6F0] shadow-[0_0_20px_-4px_rgba(255,46,147,0.75)]'
                  : 'bg-[#141A27]/85 border-white/15 text-[#D4DAE8] hover:border-[#FF6EC7]/60 hover:text-[#F8F6F0]'
              }`}
            >
              <span>{language === 'th' ? 'ทั้งหมด' : 'All'}</span>
              <span className="font-mono-tabular text-xs px-1.5 py-0.5 rounded-md bg-white/10 text-[#F8F6F0]">
                {visibleCategoryTabs.reduce((acc, c) => acc + c.count, 0)}
              </span>
            </button>

            {visibleCategoryTabs.map(({ category, count, theme }) => {
              const isActive = selectedCategoryId === category.id;
              const pickedCount = selectedQtyByCategory.get(category.id) ?? 0;
              const label =
                language === 'th' ? category.nameTh : category.nameEn || category.nameTh;

              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategoryId(category.id)}
                  className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? `${theme.activeBg} ${theme.activeBorder} ${theme.activeText} ${theme.activeShadow}`
                      : `bg-[#141A27]/80 ${theme.inactiveBorder} ${theme.inactiveText} hover:bg-[#1B2334]`
                  }`}
                >
                  <CategoryMenuIcon
                    categoryId={category.id}
                    categoryName={category.nameTh}
                    size="xs"
                    inline
                  />
                  <span>{label}</span>
                  <span className="font-mono-tabular text-xs px-1.5 py-0.5 rounded-md bg-black/30 text-white/85">
                    {count}
                  </span>
                  {pickedCount > 0 && (
                    <span
                      className={`font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-md ${theme.badgeBg}`}
                    >
                      +{pickedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Modern POS Workspace: Left Menu Grid / Right Demo Cart & Receipt */}
        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
          {/* Left Column: Search + Real Menu Items */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  language === 'th'
                    ? 'ค้นหาชื่อเมนู เช่น รีเจนซี่, โซดา, น้ำแข็ง, ตำปูปลาร้า...'
                    : 'Search dishes, spirits, mixers...'
                }
                className="h-12 w-full rounded-xl bg-[#130E22]/90 border border-[#A56BFF]/30 pl-10 pr-4 text-sm sm:text-base text-[#F8F6F0] placeholder:text-[#8E98B0] focus:border-[#FF6EC7] focus:outline-none"
              />
            </div>

            {groupedSections.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#141A27]/70 p-10 text-center">
                <p className="text-base text-[#D4DAE8]">
                  {language === 'th'
                    ? 'ไม่พบรายการที่ตรงกับคำค้นหาในหมวดหมู่นี้'
                    : 'No items match your search in this category.'}
                </p>
              </div>
            ) : (
              <div className="space-y-6 lg:max-h-[820px] lg:overflow-y-auto lg:pr-1.5">
                {groupedSections.map(({ category, theme, items, sectionSubtotal }) => (
                  <section key={category.id} className="space-y-3">
                    <div
                      className={`flex items-center justify-between gap-3 rounded-xl border bg-gradient-to-r px-4 py-3 ${theme.headerBg}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryMenuIcon
                          categoryId={category.id}
                          categoryName={category.nameTh}
                          size="sm"
                        />
                        <h2
                          className={`font-display text-base sm:text-lg font-bold truncate ${theme.activeText}`}
                        >
                          {language === 'th'
                            ? category.nameTh
                            : category.nameEn || category.nameTh}
                        </h2>
                        <span className="font-mono-tabular text-xs text-[#D4DAE8] shrink-0">
                          ({items.length})
                        </span>
                      </div>
                      {sectionSubtotal > 0 && (
                        <span
                          className={`font-mono-tabular text-sm font-bold px-2.5 py-0.5 rounded-md shrink-0 ${theme.badgeBg}`}
                        >
                          {formatThb(sectionSubtotal)}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {items.map((item) => {
                        const qty = quantities[item.id] ?? 0;
                        const priced = hasValidPrice(item);
                        const price = getUnitPrice(item);

                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-3 rounded-xl p-3 sm:p-3.5 border transition-all duration-150 ${
                              qty > 0
                                ? theme.cardBorder
                                : 'bg-[#120E20]/88 border-white/[0.1] hover:border-[#C04BFF]/45'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {isUniqueMenuProductImage(item.imageUrl) ? (
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#0A0D18]">
                                  <SafeImage
                                    src={item.imageUrl}
                                    alt={item.nameTh}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              ) : (
                                <CategoryMenuIcon
                                  categoryId={item.categoryId}
                                  categoryName={category.nameTh}
                                  size="sm"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-sm sm:text-base font-semibold text-[#F8F6F0] truncate">
                                  {item.nameTh}
                                </p>
                                {priced ? (
                                  <p className="font-mono-tabular text-sm font-bold text-[#F4C76A] mt-0.5">
                                    {formatThb(price)}
                                  </p>
                                ) : (
                                  <p className="text-xs font-medium text-[#FBBF24] mt-0.5">
                                    รอข้อมูลราคา{item.priceNote ? ` · ${item.priceNote}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {!priced ? (
                                <span className="inline-flex h-9 items-center px-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 text-xs font-medium text-amber-300 whitespace-nowrap">
                                  รอข้อมูลราคา
                                </span>
                              ) : qty > 0 ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => adjustQty(item.id, -1)}
                                    aria-label={language === 'th' ? 'ลดจำนวน' : 'Decrease quantity'}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.1] text-[#F8F6F0] hover:bg-white/[0.18] cursor-pointer"
                                  >
                                    <Minus className="h-4 w-4" />
                                  </button>
                                  <span className="font-mono-tabular w-6 text-center text-base font-bold text-[#F8F6F0]">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustQty(item.id, 1)}
                                    aria-label={
                                      language === 'th' ? 'เพิ่มจำนวน' : 'Increase quantity'
                                    }
                                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg font-bold transition-opacity hover:opacity-90 cursor-pointer ${theme.badgeBg}`}
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => adjustQty(item.id, 1)}
                                  className="inline-flex h-10 items-center gap-1.5 px-3.5 rounded-lg bg-white/[0.08] border border-white/[0.12] text-sm font-semibold text-[#F8F6F0] hover:border-[#FF6EC7]/65 hover:bg-[#FF2E93]/20 hover:text-[#FF85C8] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Plus className="h-4 w-4" />
                                  <span>{language === 'th' ? 'เพิ่ม' : 'Add'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Modern POS Demo Cart & Receipt Builder */}
          <div
            ref={summarySectionRef}
            id="budget-summary-card"
            className="lg:col-span-5 lg:sticky lg:top-24 scroll-mt-28"
          >
            <Card
              variant="glass"
              className="p-5 sm:p-6 border-[#A56BFF]/40 bg-[#0F091C]/92 shadow-[0_0_40px_-14px_rgba(157,0,255,0.45)]"
            >
              {/* Summary Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.1] pb-4">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold text-[#F8F6F0]">
                    {language === 'th' ? 'สรุปประมาณการงบ' : 'Demo POS Summary'}
                  </h2>
                  <p className="text-xs text-[#C4B5FD] mt-0.5 font-mono-tabular">
                    {formatBillNumber(billSequence)} · เลือกแล้ว {totalSelectedUnits} รายการ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-[#D4DAE8] hover:border-[#FF6EC7]/55 hover:text-[#FF85C8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{language === 'th' ? 'รีเซ็ต' : 'Reset'}</span>
                </button>
              </div>

              {/* Demo Table, Guests & Allowance Row */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="demo-table-input"
                    className="block text-[11px] font-medium text-[#C4B5FD]"
                  >
                    โต๊ะ (จำลอง)
                  </label>
                  <input
                    id="demo-table-input"
                    type="text"
                    maxLength={12}
                    value={tableLabel}
                    onChange={(e) => setTableLabel(e.target.value)}
                    placeholder="A05"
                    className="mt-1.5 h-10 w-full rounded-lg bg-[#090512] border border-white/12 px-2.5 font-mono-tabular text-sm text-[#F8F6F0] focus:border-[#C04BFF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-medium text-[#C4B5FD]">
                    <Users className="h-3 w-3 text-[#F4C76A]" />
                    <span>แขก (ท่าน)</span>
                  </label>
                  <div className="mt-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
                      aria-label="ลดจำนวนแขก"
                      className="inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-lg bg-[#090512] border border-white/12 text-[#F4F1EA] hover:border-[#35E8FF]/55 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-tabular flex-1 text-center text-sm font-bold text-[#F4F1EA]">
                      {guestCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGuestCount((g) => Math.min(50, g + 1))}
                      aria-label="เพิ่มจำนวนแขก"
                      className="inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-lg bg-[#090512] border border-white/12 text-[#F4F1EA] hover:border-[#35E8FF]/55 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="budget-allowance"
                    className="block text-[11px] font-medium text-[#C4B5FD]"
                  >
                    งบสำรอง (฿)
                  </label>
                  <input
                    id="budget-allowance"
                    type="number"
                    min={0}
                    step={50}
                    value={allowance || ''}
                    onChange={(e) => setAllowance(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className="mt-1.5 h-10 w-full rounded-lg bg-[#090512] border border-white/12 px-2.5 font-mono-tabular text-sm text-[#F8F6F0] focus:border-[#C04BFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cart Items List with Inline Qty Steppers */}
              <div className="mt-4 border-t border-white/[0.08] pt-3.5">
                {selectedItems.length === 0 ? (
                  <p className="py-5 text-center text-xs text-[#9BA5BC]">
                    {language === 'th'
                      ? 'ยังไม่ได้เลือกรายการ กดปุ่ม "เพิ่ม" จากเมนูด้านซ้ายเพื่อเริ่มคำนวณงบและทดลองออกใบเสร็จ'
                      : 'No items in cart yet. Add menu items from the left panel.'}
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {selectedItems.map((row) => (
                      <li
                        key={row.product.id}
                        className="flex items-center justify-between gap-2 text-sm py-1 border-b border-white/[0.05] last:border-b-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[#F8F6F0] truncate">
                            {row.product.nameTh}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#A899C2]">
                            {row.qty} × ฿{formatMoney(row.unitPrice)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustQty(row.product.id, -1)}
                            aria-label="ลดจำนวน"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-white/[0.05] text-[#F8F6F0] hover:bg-white/[0.14] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono-tabular w-5 text-center text-xs font-bold text-[#F8F6F0]">
                            {row.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(row.product.id, 1)}
                            aria-label="เพิ่มจำนวน"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#C04BFF]/45 bg-[#9D00FF]/25 text-[#F8F6F0] hover:bg-[#9D00FF]/45 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono-tabular text-sm font-semibold text-[#F8F6F0] w-[72px] text-right shrink-0">
                          {formatThb(row.subtotal)}
                        </span>

                        <button
                          type="button"
                          onClick={() => adjustQty(row.product.id, -row.qty)}
                          aria-label="ลบรายการ"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-[#9BA5BC] hover:border-[#FF5577]/50 hover:text-[#FF5577] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Discount + Simulated Payment + Auto Change Calculator */}
              <div className="mt-4 space-y-3 border-t border-white/[0.1] pt-4">
                {/* Discount Control */}
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="demo-discount"
                    className="text-xs font-medium text-[#D4DAE8] shrink-0"
                  >
                    ทดลองใส่ส่วนลด (บาท)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDiscount(Math.round(grossSubtotal * 0.1))}
                      disabled={grossSubtotal <= 0}
                      className="h-8 px-2 rounded-md border border-[#C04BFF]/40 bg-[#9D00FF]/15 text-[11px] font-semibold text-[#E9D5FF] hover:bg-[#9D00FF]/30 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      -10%
                    </button>
                    <input
                      id="demo-discount"
                      type="number"
                      min={0}
                      max={grossSubtotal}
                      step={10}
                      value={discount || ''}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                      placeholder="0"
                      className="h-8 w-24 rounded-lg bg-[#090512] border border-white/15 px-2.5 text-right font-mono-tabular text-sm text-[#FF85D5] focus:border-[#FF6EC7] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Subtotal & Net Total Box */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-[#C8C0DC]">
                    <span>ยอดรวม</span>
                    <span className="font-mono-tabular font-semibold text-[#F8F6F0]">
                      ฿{formatMoney(grossSubtotal)}
                    </span>
                  </div>
                  {effectiveDiscount > 0 && (
                    <div className="flex items-center justify-between text-xs sm:text-sm text-[#FF85D5]">
                      <span>ส่วนลดจำลอง</span>
                      <span className="font-mono-tabular font-semibold">
                        -฿{formatMoney(effectiveDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-[#FF6EC7]/60 bg-gradient-to-r from-[#7E22CE]/35 via-[#C026D3]/28 to-[#EC4899]/35 px-3.5 py-2.5 shadow-[0_0_24px_-8px_rgba(255,46,147,0.65)]">
                    <span className="text-sm sm:text-base font-bold text-white">ยอดสุทธิ</span>
                    <span className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-[#FF9BE4] to-[#E879F9]">
                      ฿{formatMoney(netTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#7DF2FF] pt-0.5">
                    <span>เฉลี่ยต่อท่าน ({guestCount} ท่าน)</span>
                    <span className="font-mono-tabular font-bold">
                      ฿{formatMoney(perPerson)}
                    </span>
                  </div>
                </div>

                {/* Simulated Payment Method */}
                <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#C4B5FD]">
                      วิธีชำระเงินจำลอง
                    </span>
                    <span className="text-[11px] text-[#9BA5BC]">DEMO ONLY</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'cash', label: 'เงินสด', icon: Banknote },
                        { id: 'transfer', label: 'พร้อมเพย์', icon: QrCode },
                        { id: 'card', label: 'บัตรเครดิต', icon: CreditCard },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#C04BFF] bg-[#9D00FF]/28 text-white shadow-[0_0_14px_-4px_rgba(192,75,255,0.75)]'
                              : 'border-white/12 bg-[#090512]/80 text-[#B7BDCC] hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Cash Received + Auto Change Calculation */}
                  {paymentMethod === 'cash' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="demo-cash-received"
                          className="text-xs font-medium text-[#D4DAE8] shrink-0"
                        >
                          เงินทดลองรับ (บาท)
                        </label>
                        <input
                          id="demo-cash-received"
                          type="number"
                          min={0}
                          step={50}
                          value={amountReceived || ''}
                          onChange={(e) =>
                            setAmountReceived(Math.max(0, Number(e.target.value) || 0))
                          }
                          placeholder={netTotal > 0 ? String(Math.ceil(netTotal)) : '0'}
                          className="h-9 w-32 rounded-lg bg-[#090512] border border-[#C04BFF]/45 px-2.5 text-right font-mono-tabular text-sm font-semibold text-white focus:border-[#FF6EC7] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAmountReceived(netTotal)}
                          disabled={netTotal <= 0}
                          className="h-7 px-2.5 rounded-md border border-[#35E8FF]/40 bg-[#35E8FF]/12 text-[11px] font-semibold text-[#7DF2FF] hover:bg-[#35E8FF]/22 disabled:opacity-40 cursor-pointer"
                        >
                          พอดี
                        </button>
                        {quickCashValues.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAmountReceived(val)}
                            className="h-7 px-2.5 rounded-md border border-white/12 bg-white/[0.05] font-mono-tabular text-[11px] font-medium text-[#E5DCF2] hover:border-[#C04BFF]/60 hover:bg-[#9D00FF]/20 cursor-pointer"
                          >
                            ฿{val.toLocaleString('th-TH')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Auto Change Readout */}
                  <div className="flex items-center justify-between rounded-lg bg-[#090512]/90 border border-white/10 px-3 py-2 text-xs sm:text-sm">
                    <span className={changeAmount < 0 ? 'text-[#FCA5A5]' : 'text-[#C4B5FD]'}>
                      {changeAmount < 0 ? 'ยอดคงเหลือ (ขาดอีก)' : 'เงินทอนจำลอง'}
                    </span>
                    <span
                      className={`font-mono-tabular text-base font-bold ${
                        changeAmount < 0 ? 'text-[#FCA5A5]' : 'text-[#7DF2FF]'
                      }`}
                    >
                      ฿{formatMoney(Math.abs(changeAmount))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Primary Receipt Print / PNG Action + Secondary Actions */}
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleOpenDemoReceipt}
                  className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF1493] via-[#A855F7] to-[#7C3AED] px-5 py-3 text-sm sm:text-base font-bold text-white shadow-[0_0_28px_-4px_rgba(255,20,147,0.75)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Printer className="h-5 w-5 shrink-0" />
                  <span>
                    {language === 'th' ? 'พิมพ์ใบเสร็จ (DEMO PNG)' : 'Print Demo Receipt PNG'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopy}
                    className="px-3 text-xs sm:text-sm"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 shrink-0 text-[#35D99A]" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {copied
                        ? language === 'th'
                          ? 'คัดลอกแล้ว'
                          : 'Copied'
                        : language === 'th'
                          ? 'คัดลอกข้อความ'
                          : 'Copy Text'}
                    </span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleShare}
                    className="px-3 text-xs sm:text-sm"
                  >
                    <Share2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{language === 'th' ? 'แชร์งบ' : 'Share'}</span>
                  </Button>
                </div>

                <ButtonLink to="/contact" variant="cyan" size="md" className="w-full">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {language === 'th'
                      ? 'ดูแผนที่และช่องทางติดต่อร้าน'
                      : 'View Directions & Venue Contact'}
                  </span>
                </ButtonLink>
              </div>

              <p className="mt-4 border-t border-white/[0.08] pt-3.5 text-[11px] leading-relaxed text-[#A899C2]">
                DEMO MODE · ระบบจำลองการขายและคำนวณงบเพื่อการสาธิตหน้าร้านเท่านั้น
                ไม่รับชำระเงินจริง ไม่เชื่อมต่อ Payment Gateway ไม่ออกใบกำกับภาษี
                และไม่บันทึกเป็นยอดขายหรือบัญชีจริง
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sticky Bar (Compact POS Cart Bar) */}
      <div className="fixed inset-x-0 bottom-[58px] md:bottom-0 z-30 lg:hidden bg-[#0E081C]/96 backdrop-blur-xl border-t border-[#C04BFF]/45 px-3.5 py-2 shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.9)]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={scrollToSummary}
            className="min-w-0 text-left cursor-pointer"
          >
            <p className="text-[11px] font-medium text-[#C4B5FD] truncate">
              เลือก {totalSelectedUnits} รายการ · เฉลี่ย {formatThb(perPerson)}/ท่าน
            </p>
            <p className="font-mono-tabular text-base font-extrabold text-[#F8F6F0] leading-tight">
              สุทธิ <span className="text-[#FF85D5]">฿{formatMoney(netTotal)}</span>
            </p>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={scrollToSummary}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/[0.08] px-3 text-xs font-semibold text-[#F8F6F0] cursor-pointer whitespace-nowrap"
            >
              <Calculator className="h-3.5 w-3.5 shrink-0" />
              <span>ตะกร้า</span>
              <ArrowDown className="h-3 w-3 shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleOpenDemoReceipt}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF1493] to-[#9D00FF] px-3 text-xs font-extrabold text-white shadow-[0_0_16px_-4px_rgba(255,20,147,0.8)] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              <span>พิมพ์ PNG</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive High-Res Black Purple Neon Demo Receipt Modal */}
      <DemoReceiptModal
        open={receiptModalOpen}
        receiptData={activeReceipt}
        onClose={() => setReceiptModalOpen(false)}
        onGenerateNextBill={handleGenerateNextBill}
      />
    </div>
  );
}
