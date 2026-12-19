import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Calculator,
  Check,
  Copy,
  Layers,
  MapPin,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { CategoryDoc, ProductDoc } from '../types/catalog';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CategoryMenuIcon } from '../components/menu/CategoryMenuIcon';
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

function formatThb(value: number): string {
  return `฿${Math.round(value).toLocaleString('th-TH')}`;
}

export function BudgetCalculatorPage() {
  const { language } = useLanguage();
  const { categories, products, systemSettings } = useCatalog();

  const [guestCount, setGuestCount] = useState(4);
  const [allowance, setAllowance] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState(false);
  const summarySectionRef = useRef<HTMLDivElement | null>(null);

  const scrollToSummary = () => {
    summarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Match MenuPage visible categories so the full priced menu matches the budget calculator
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

  const eligibleProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !p.isDeleted &&
          p.isVisibleOnWeb &&
          p.status !== 'disabled' &&
          p.status !== 'out_of_stock' &&
          ((p.specialPrice !== null && p.specialPrice > 0) || p.regularPrice > 0) &&
          eligibleCatSet.has(p.categoryId)
      ),
    [products, eligibleCatSet]
  );

  // Only show tabs for categories that have at least 1 available item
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

  const getUnitPrice = (p: ProductDoc) =>
    p.specialPrice !== null && p.specialPrice >= 0 ? p.specialPrice : p.regularPrice;

  // Count how many units are currently selected per category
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

  // Group filtered products cleanly by category
  const groupedSections = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const targetEntries =
      selectedCategoryId === 'all'
        ? populatedCategories
        : populatedCategories.filter((entry) => entry.category.id === selectedCategoryId);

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
  }, [populatedCategories, selectedCategoryId, eligibleProducts, searchTerm, quantities]);

  const selectedItems = useMemo(() => {
    return Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = productById.get(id);
        if (!product) return null;
        const unitPrice = getUnitPrice(product);
        const catMeta = categoryThemeMap.get(product.categoryId);
        return {
          product,
          qty,
          unitPrice,
          subtotal: unitPrice * qty,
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

  const estimatedTotal = itemsSubtotal + Math.max(0, allowance);
  const perPerson = guestCount > 0 ? estimatedTotal / guestCount : estimatedTotal;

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

  const resetAll = () => {
    setQuantities({});
    setAllowance(0);
    setGuestCount(4);
  };

  const buildSummaryText = (): string => {
    const lines = [
      `LOFT BAR RAMA 5 – ${language === 'th' ? 'ประมาณการงบประมาณล่วงหน้า' : 'Pre-Visit Budget Estimate'}`,
      `${language === 'th' ? 'จำนวนแขก' : 'Guests'}: ${guestCount}`,
      '--------------------------------',
      ...selectedItems.map(
        (row) =>
          `[${row.categoryName}] ${row.product.nameTh} x${row.qty} (${formatThb(row.unitPrice)}) = ${formatThb(row.subtotal)}`
      ),
    ];
    if (allowance > 0) {
      lines.push(
        `${language === 'th' ? 'งบสำรองเพิ่มเติม' : 'General Allowance'}: ${formatThb(allowance)}`
      );
    }
    lines.push('--------------------------------');
    lines.push(
      `${language === 'th' ? 'ยอดประมาณการรวม' : 'Estimated Total'}: ${formatThb(estimatedTotal)}`
    );
    lines.push(
      `${language === 'th' ? 'เฉลี่ยต่อท่าน' : 'Average per Person'}: ${formatThb(perPerson)}`
    );
    lines.push(
      'This is an estimated planning calculation. Prices and availability should be confirmed with the restaurant.'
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
          title: 'LOFT BAR RAMA 5 – Budget Estimate',
          text,
        });
        return;
      } catch {
        // user cancelled share
      }
    }
    await handleCopy();
  };

  return (
    <div className="bg-transparent py-10 pb-24 lg:py-16 min-h-[calc(100vh-5rem)]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Page Header */}
        <div className="border-b border-white/[0.1] pb-7">
          <p className="text-sm font-semibold tracking-wider text-[#35E8FF]">
            {language === 'th' ? 'เครื่องมือวางแผนก่อนมาเยือน' : 'Pre-Visit Planning Tool'}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold text-[#F8F6F0]">
            {language === 'th' ? 'คำนวณงบประมาณล่วงหน้า' : 'Pre-Visit Budget Calculator'}
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-[#D4DAE8] leading-relaxed">
            {language === 'th'
              ? 'เลือกหมวดหมู่อาหารและเครื่องดื่มจากแท็ปด้านล่าง เรียงลำดับราคาจากน้อยไปมากเหมือนหน้าเมนู เพื่อคำนวณงบประมาณรวมและค่าใช้จ่ายเฉลี่ยต่อท่านของ LOFT BAR RAMA 5'
              : 'Browse the full food and drinks menu sorted from lowest to highest price to estimate your group total and average cost per guest.'}
          </p>
        </div>

        {/* Neon Category Tabs Bar */}
        <div className="mt-7 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold tracking-wide text-[#D4DAE8]">
              <Layers className="h-4 w-4 text-[#FF6EC7]" />
              <span>
                {language === 'th'
                  ? `แยกตามหมวดหมู่ (${populatedCategories.length} หมวด)`
                  : `Browse by Category (${populatedCategories.length})`}
              </span>
            </div>
            {selectedCategoryId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className="text-sm font-medium text-[#35E8FF] hover:underline cursor-pointer"
              >
                {language === 'th' ? 'ดูครบทุกหมวดหมู่' : 'View all categories'}
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label={language === 'th' ? 'หมวดหมู่อาหาร' : 'Menu categories'}
            className="flex items-center gap-2.5 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible"
          >
            {/* "All Categories" Neon Tab */}
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === 'all'}
              onClick={() => setSelectedCategoryId('all')}
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-gradient-to-r from-[#FF2E93]/25 via-[#A56BFF]/25 to-[#35E8FF]/25 border-[#FF6EC7] text-[#F8F6F0] shadow-[0_0_22px_-4px_rgba(255,46,147,0.75)]'
                  : 'bg-[#141A27]/85 border-white/15 text-[#D4DAE8] hover:border-[#FF6EC7]/60 hover:text-[#F8F6F0]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#FF2E93] to-[#35E8FF] shadow-[0_0_8px_#FF2E93]" />
              <span>{language === 'th' ? 'ทั้งหมด' : 'All'}</span>
              <span className="font-mono-tabular text-xs px-1.5 py-0.5 rounded-md bg-white/10 text-[#F8F6F0]">
                {eligibleProducts.length}
              </span>
            </button>

            {/* Individual Neon Category Tabs */}
            {populatedCategories.map(({ category, count, theme }) => {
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
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? `${theme.activeBg} ${theme.activeBorder} ${theme.activeText} ${theme.activeShadow}`
                      : `bg-[#141A27]/80 ${theme.inactiveBorder} ${theme.inactiveText} hover:bg-[#1B2334]`
                  }`}
                >
                  <CategoryMenuIcon categoryId={category.id} categoryName={category.nameTh} size="xs" inline />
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

        {/* Main 2-Column Calculator Workspace */}
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left: Search + Categorized Neon Sections */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  language === 'th'
                    ? 'ค้นหาชื่อเมนูอาหารหรือเครื่องดื่ม...'
                    : 'Search dishes or drinks...'
                }
                className="h-12 w-full rounded-xl bg-[#141A27]/90 border border-white/[0.14] pl-10 pr-4 text-base text-[#F8F6F0] placeholder:text-[#8E98B0] focus:border-[#35E8FF] focus:outline-none"
              />
            </div>

            {groupedSections.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#141A27]/70 p-10 text-center">
                <p className="text-base text-[#D4DAE8]">
                  {language === 'th'
                    ? 'ไม่พบรายการอาหารที่ตรงกับคำค้นหาในหมวดหมู่นี้'
                    : 'No dishes match your search in this category.'}
                </p>
              </div>
            ) : (
              <div className="space-y-6 lg:max-h-[720px] lg:overflow-y-auto lg:pr-1">
                {groupedSections.map(({ category, theme, items, sectionSubtotal }) => (
                  <section key={category.id} className="space-y-3">
                    {/* Neon Category Section Header with Distinct Icon */}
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

                    {/* Items Grid in Category */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {items.map((item) => {
                        const qty = quantities[item.id] ?? 0;
                        const price = getUnitPrice(item);
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-3 rounded-xl p-3.5 sm:p-4 border transition-all duration-150 ${
                              qty > 0
                                ? theme.cardBorder
                                : 'bg-[#141A27]/85 border-white/[0.1] hover:border-white/[0.22]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <CategoryMenuIcon
                                categoryId={item.categoryId}
                                categoryName={category.nameTh}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-base font-semibold text-[#F8F6F0] truncate">
                                  {item.nameTh}
                                </p>
                                <p className="font-mono-tabular text-sm font-bold text-[#F4C76A] mt-0.5">
                                  {formatThb(price)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {qty > 0 ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => adjustQty(item.id, -1)}
                                    aria-label={language === 'th' ? 'ลดจำนวน' : 'Decrease quantity'}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.1] text-[#F8F6F0] hover:bg-white/[0.18] cursor-pointer"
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
                                  className="inline-flex h-10 items-center gap-1.5 px-3.5 rounded-lg bg-white/[0.08] border border-white/[0.1] text-sm font-semibold text-[#F8F6F0] hover:border-[#FF6EC7]/60 hover:bg-[#FF2E93]/20 hover:text-[#FF85C8] transition-colors cursor-pointer"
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

          {/* Right: Live Itemized Summary */}
          <div ref={summarySectionRef} id="budget-summary-card" className="lg:col-span-5 lg:sticky lg:top-24 scroll-mt-32">
          <Card variant="glass" className="p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                  {language === 'th' ? 'สรุปประมาณการงบ' : 'Estimated Summary'}
                </h2>
                <p className="text-xs text-[#7C8499] mt-0.5">
                  {language === 'th'
                    ? `เลือกแล้ว ${totalSelectedUnits} รายการ`
                    : `${totalSelectedUnits} item(s) selected`}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 text-xs text-[#B7BDCC] hover:text-[#FF6EC7] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{language === 'th' ? 'รีเซ็ต' : 'Reset'}</span>
              </button>
            </div>

            {/* Guest Count & General Allowance */}
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs text-[#B7BDCC]">
                  <Users className="h-3.5 w-3.5 text-[#F4C76A]" />
                  <span>{language === 'th' ? 'จำนวนแขก (ท่าน)' : 'Guests'}</span>
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0E1320] border border-white/10 text-[#F4F1EA] hover:border-[#35E8FF]/50 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="font-mono-tabular flex-1 text-center text-lg font-bold text-[#F4F1EA]">
                    {guestCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuestCount((g) => Math.min(50, g + 1))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0E1320] border border-white/10 text-[#F4F1EA] hover:border-[#35E8FF]/50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="budget-allowance" className="block text-xs text-[#B7BDCC]">
                  {language === 'th' ? 'งบสำรองเพิ่มเติม (บาท)' : 'General Allowance (THB)'}
                </label>
                <input
                  id="budget-allowance"
                  type="number"
                  min={0}
                  step={50}
                  value={allowance || ''}
                  onChange={(e) => setAllowance(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="mt-2 h-10 w-full rounded-lg bg-[#0E1320] border border-white/10 px-3 font-mono-tabular text-sm text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Selected Items Table */}
            <div className="mt-6 border-t border-white/[0.08] pt-4">
              {selectedItems.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#7C8499]">
                  {language === 'th'
                    ? 'ยังไม่ได้เลือกรายการอาหาร กดปุ่ม "เพิ่ม" จากหมวดหมู่ด้านซ้าย'
                    : 'No items selected yet. Add dishes from the category list.'}
                </p>
              ) : (
                <ul className="space-y-3 max-h-56 overflow-y-auto pr-1">
                  {selectedItems.map((row) => (
                    <li
                      key={row.product.id}
                      className="flex items-center justify-between gap-2.5 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <CategoryMenuIcon
                            categoryId={row.product.categoryId}
                            categoryName={row.categoryName}
                            size="xs"
                            inline
                          />
                          <p className="font-medium text-[#F8F6F0] truncate">{row.product.nameTh}</p>
                        </div>
                        <p className="font-mono-tabular text-xs text-[#9BA5BC] pl-6">
                          {row.categoryName} · {row.qty} × {formatThb(row.unitPrice)}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-semibold text-[#F8F6F0]">
                        {formatThb(row.subtotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQty(row.product.id, -row.qty)}
                        aria-label={language === 'th' ? 'ลบรายการ' : 'Remove item'}
                        className="p-1.5 text-[#9BA5BC] hover:text-[#FF5577] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Totals */}
            <div className="mt-5 space-y-2.5 border-t border-white/[0.1] pt-4">
              <div className="flex items-center justify-between text-base text-[#D4DAE8]">
                <span>{language === 'th' ? 'ยอดประมาณการรวม' : 'Estimated Total'}</span>
                <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
                  {formatThb(estimatedTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-base text-[#35E8FF]">
                <span>{language === 'th' ? 'เฉลี่ยต่อท่าน' : 'Average per Person'}</span>
                <span className="font-mono-tabular text-xl font-bold">
                  {formatThb(perPerson)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 grid grid-cols-3 gap-2">
              <Button variant="secondary" size="sm" onClick={handleCopy}>
                {copied ? (
                  <Check className="h-4 w-4 text-[#35D99A]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>
                  {copied
                    ? language === 'th'
                      ? 'คัดลอกแล้ว'
                      : 'Copied'
                    : language === 'th'
                      ? 'คัดลอก'
                      : 'Copy'}
                </span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>{language === 'th' ? 'พิมพ์' : 'Print'}</span>
              </Button>
              <Button variant="primary" size="sm" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
                <span>{language === 'th' ? 'แชร์' : 'Share'}</span>
              </Button>
            </div>

            <div className="mt-3">
              <ButtonLink to="/contact" variant="cyan" size="md" className="w-full">
                <MapPin className="h-4 w-4" />
                <span>
                  {language === 'th'
                    ? 'ดูแผนที่และช่องทางติดต่อร้าน'
                    : 'View Directions & Venue Contact'}
                </span>
              </ButtonLink>
            </div>

            <p className="mt-5 border-t border-white/[0.08] pt-4 text-xs leading-relaxed text-[#9BA5BC]">
              {language === 'th'
                ? 'นี่คือการคำนวณงบประมาณเบื้องต้นเพื่อการวางแผนเท่านั้น กรุณายืนยันราคาและความพร้อมให้บริการกับทางร้าน'
                : 'This is an estimated planning calculation. Prices and availability should be confirmed with the restaurant.'}
            </p>
          </Card>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sticky Live Budget Summary Jump Bar */}
      <div className="fixed inset-x-0 bottom-[58px] md:bottom-0 z-30 lg:hidden bg-[#0E1320]/96 backdrop-blur-xl border-t border-[#35E8FF]/35 px-3.5 py-2 shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.9)]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#9BA5BC] truncate">
              {language === 'th'
                ? `เลือก ${totalSelectedUnits} รายการ · เฉลี่ย ${formatThb(perPerson)}/ท่าน`
                : `${totalSelectedUnits} item(s) · ${formatThb(perPerson)}/guest`}
            </p>
            <p className="font-mono-tabular text-base font-extrabold text-[#F8F6F0] leading-tight">
              {language === 'th' ? 'รวม ' : 'Total '}
              <span className="text-[#35E8FF]">{formatThb(estimatedTotal)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToSummary}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF2E93] to-[#35E8FF] px-3.5 text-xs font-extrabold text-[#080B14] shadow-[0_0_18px_-4px_rgba(53,232,255,0.75)] active:scale-95 transition-transform cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5 shrink-0" />
            <span>{language === 'th' ? 'สรุปยอดงบ' : 'View Summary'}</span>
            <ArrowDown className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
