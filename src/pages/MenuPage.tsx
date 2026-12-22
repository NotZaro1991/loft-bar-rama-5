import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Calculator,
  Search,
  Sparkles,
  Tag,
  X,
  ZoomIn,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { ProductDoc } from '../types/catalog';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ImageZoomModal, type ZoomableImageItem } from '../components/ui/ImageZoomModal';
import { SafeImage } from '../components/ui/SafeImage';
import { isUniqueMenuProductImage } from '../../shared/menu-images/promptBuilder';
import { CategoryMenuIcon } from '../components/menu/CategoryMenuIcon';
import { sortMenuProductsByPriceGrouped } from '../utils/menuSorting';

type SortMode = 'order' | 'price_asc' | 'price_desc' | 'name_asc';
type GroupTab = 'all' | 'food' | 'drinks' | 'promos' | 'extras';

const FOOD_CAT_PREFIXES = [
  'cat_01',
  'cat_02',
  'cat_03',
  'cat_04',
  'cat_05',
  'cat_06',
  'cat_07',
  'cat_08',
];
const DRINK_CAT_PREFIXES = [
  'cat_09',
  'cat_10',
  'cat_11',
  'cat_12',
  'cat_13',
  'cat_14',
  'cat_15',
];

function formatThb(amount: number): string {
  return `฿${amount.toLocaleString('th-TH')}`;
}

function hasValidProductImage(url: string | undefined | null): boolean {
  return isUniqueMenuProductImage(url);
}

function isDrinkCategory(categoryId: string, isRegulated?: boolean): boolean {
  if (categoryId.startsWith('cat_16')) return false;
  return Boolean(isRegulated) || DRINK_CAT_PREFIXES.some((prefix) => categoryId.startsWith(prefix));
}

export function MenuPage() {
  const { language } = useLanguage();
  const {
    loading,
    categories,
    products,
    promotions,
    systemSettings,
  } = useCatalog();

  const [groupTab, setGroupTab] = useState<GroupTab>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('order');
  const [selectedProduct, setSelectedProduct] = useState<ProductDoc | null>(null);
  const [zoomItem, setZoomItem] = useState<ZoomableImageItem | null>(null);

  // Close product detail modal on Escape and lock background scroll while open
  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !zoomItem) {
        setSelectedProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProduct, zoomItem]);

  // Visible active categories respecting store settings
  const visibleCategories = useMemo(() => {
    return categories
      .filter((c) => c.isActive && (systemSettings.showRegulatedBeverages || !c.isRegulated))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [categories, systemSettings.showRegulatedBeverages]);

  const visibleCategoryIds = useMemo(
    () => new Set(visibleCategories.map((c) => c.id)),
    [visibleCategories]
  );

  const categoryById = useMemo(
    () => new Map(visibleCategories.map((c) => [c.id, c])),
    [visibleCategories]
  );

  // Visible active products
  const publicProducts = useMemo(() => {
    return products.filter(
      (p) =>
        !p.isDeleted &&
        p.isVisibleOnWeb &&
        p.status !== 'disabled' &&
        visibleCategoryIds.has(p.categoryId)
    );
  }, [products, visibleCategoryIds]);

  // Active scheduled promotions
  const activePromotions = useMemo(() => {
    const now = Date.now();
    return promotions.filter((promo) => {
      if (!promo.isActive || !promo.isVisibleOnWeb) return false;
      if (promo.startAt && Date.parse(promo.startAt) > now) return false;
      if (promo.endAt && Date.parse(promo.endAt) < now) return false;
      return true;
    });
  }, [promotions]);

  // Categories filtered by top group tab
  const groupedCategories = useMemo(() => {
    if (groupTab === 'all') return visibleCategories;
    if (groupTab === 'food') {
      return visibleCategories.filter(
        (c) => !c.isRegulated && (FOOD_CAT_PREFIXES.some((p) => c.id.startsWith(p)) || (!c.id.startsWith('cat_15') && !c.id.startsWith('cat_17') && !c.id.startsWith('cat_18')))
      );
    }
    if (groupTab === 'drinks') {
      return visibleCategories.filter(
        (c) =>
          !c.id.startsWith('cat_16') &&
          (DRINK_CAT_PREFIXES.some((p) => c.id.startsWith(p)) || c.isRegulated)
      );
    }
    if (groupTab === 'extras') {
      return visibleCategories.filter(
        (c) => c.id.startsWith('cat_16') || c.id.startsWith('cat_17') || c.id.startsWith('cat_18')
      );
    }
    return visibleCategories;
  }, [visibleCategories, groupTab]);

  // Product count per category
  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const prod of publicProducts) {
      map.set(prod.categoryId, (map.get(prod.categoryId) ?? 0) + 1);
    }
    return map;
  }, [publicProducts]);

  const groupedProductsCount = useMemo(() => {
    return groupedCategories.reduce((sum, cat) => sum + (countByCategory.get(cat.id) ?? 0), 0);
  }, [groupedCategories, countByCategory]);

  // Filtered & sorted products
  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const allowedCatSet = new Set(groupedCategories.map((c) => c.id));

    const list = publicProducts.filter((prod) => {
      if (groupTab === 'promos') {
        const hasSpecial = prod.specialPrice !== null && prod.specialPrice < prod.regularPrice;
        const isPromoCat =
          prod.categoryId === 'cat_11_beer_promo' ||
          prod.categoryId === 'cat_12_beer_case' ||
          prod.nameTh.includes('โปร');
        if (!hasSpecial && !isPromoCat) return false;
      } else if (!allowedCatSet.has(prod.categoryId)) {
        return false;
      }

      if (selectedCategoryId !== 'all' && prod.categoryId !== selectedCategoryId) {
        return false;
      }

      if (q) {
        const cat = categoryById.get(prod.categoryId);
        const hay = `${prod.nameTh} ${prod.nameEn} ${prod.description} ${cat?.nameTh ?? ''} ${cat?.nameEn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortMode === 'price_asc') {
      return sortMenuProductsByPriceGrouped(list, 'asc');
    }
    if (sortMode === 'price_desc') {
      return sortMenuProductsByPriceGrouped(list, 'desc');
    }
    if (sortMode === 'name_asc') {
      return [...list].sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
    }

    // Default 'order': preserve category display order, and within each category
    // sort strictly low -> high price with regular + 'พิเศษ' variants adjacent.
    const groupedByCat = new Map<string, ProductDoc[]>();
    for (const item of list) {
      const bucket = groupedByCat.get(item.categoryId);
      if (bucket) {
        bucket.push(item);
      } else {
        groupedByCat.set(item.categoryId, [item]);
      }
    }

    const orderedCategories = [...groupedByCat.keys()].sort((catIdA, catIdB) => {
      const orderA = categoryById.get(catIdA)?.displayOrder ?? 999;
      const orderB = categoryById.get(catIdB)?.displayOrder ?? 999;
      return orderA - orderB;
    });

    return orderedCategories.flatMap((catId) =>
      sortMenuProductsByPriceGrouped(groupedByCat.get(catId) ?? [], 'asc')
    );
  }, [
    publicProducts,
    groupedCategories,
    groupTab,
    selectedCategoryId,
    searchTerm,
    sortMode,
    categoryById,
  ]);

  // Group rendered items by category when in default order & no specific category selected
  const sectionsByCategory = useMemo(() => {
    if (sortMode !== 'order' || selectedCategoryId !== 'all' || searchTerm.trim()) {
      return null;
    }
    const grouped = new Map<string, ProductDoc[]>();
    for (const item of filteredProducts) {
      const arr = grouped.get(item.categoryId) ?? [];
      arr.push(item);
      grouped.set(item.categoryId, arr);
    }
    return visibleCategories
      .filter((cat) => grouped.has(cat.id))
      .map((cat) => ({
        category: cat,
        items: grouped.get(cat.id) ?? [],
      }));
  }, [filteredProducts, sortMode, selectedCategoryId, searchTerm, visibleCategories]);

  const handleGroupChange = (tab: GroupTab) => {
    setGroupTab(tab);
    setSelectedCategoryId('all');
  };

  return (
    <div className="bg-transparent py-12 lg:py-16">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Page Header */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-white/[0.1] pb-8">
          <div>
            <p className="text-sm font-semibold tracking-wider text-[#00F5FF]">
              {language === 'th'
                ? 'LOFT BAR พระราม 5 · ราคาเงินบาท (THB)'
                : 'LOFT BAR Rama 5 · Prices in Thai Baht (THB)'}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8F6F0]">
              {language === 'th' ? 'เมนูอาหารและเครื่องดื่ม' : 'Food & Beverage Menu'}
            </h1>
            <p className="mt-3 max-w-2xl text-base sm:text-lg text-[#D4DAE8] leading-relaxed">
              {language === 'th'
                ? `รายการอาหารและเครื่องดื่มทั้งหมด ${publicProducts.length} รายการ จาก ${visibleCategories.length} หมวดหมู่ พร้อมไอคอนประจำหมวดแยกชัดเจนทุกเมนู`
                : `${publicProducts.length} live menu items across ${visibleCategories.length} categories, each with its own category icon.`}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ButtonLink to="/budget" variant="cyan" size="md">
              <Calculator className="h-4 w-4" />
              <span>{language === 'th' ? 'คำนวณงบก่อนมา' : 'Budget Calculator'}</span>
            </ButtonLink>
          </div>
        </div>

        {/* Active Promotions Strip (from Firestore promotions collection) */}
        {activePromotions.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FF85D5] mb-4">
              <Tag className="h-4 w-4 text-[#FF1493]" />
              <span>{language === 'th' ? 'โปรโมชั่นประจำร้าน' : 'Current Promotions'}</span>
              <Sparkles className="h-3.5 w-3.5 text-[#00F5FF] neon-sparkle-icon" />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activePromotions.map((promo) => (
                <Card key={promo.id} variant="neon-promo" className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#00F5FF]">
                        {promo.promoType === 'set'
                          ? 'ชุดโปรโมชั่น'
                          : promo.promoType === 'package'
                            ? 'แพ็กเกจพิเศษ'
                            : 'ราคาพิเศษ'}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-[#F4F1EA]">
                        {language === 'th' ? promo.titleTh : promo.titleEn || promo.titleTh}
                      </h2>
                    </div>
                    <div className="text-right shrink-0">
                      {promo.regularPrice > promo.promoPrice && (
                        <p className="font-mono-tabular text-xs text-[#828B9E] line-through">
                          {formatThb(promo.regularPrice)}
                        </p>
                      )}
                      <p className="font-mono-tabular text-lg font-bold text-[#FFB000]">
                        {formatThb(promo.promoPrice)}
                      </p>
                    </div>
                  </div>
                  {promo.description && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#C4C9D8]">
                      {promo.description}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Group Tabs + Search & Sort Bar */}
        <div className="mt-8 space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Interactive Group Filter Tabs */}
            <div
              role="tablist"
              aria-label="Menu groups"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 p-1 rounded-xl bg-[#0F1117] border border-white/[0.08]"
            >
              {(
                [
                  { id: 'all', th: 'ทั้งหมด', en: 'All' },
                  { id: 'food', th: 'อาหาร', en: 'Food' },
                  { id: 'drinks', th: 'เครื่องดื่ม & เบียร์', en: 'Drinks & Beer' },
                  { id: 'promos', th: 'โปรโมชั่น', en: 'Promos' },
                  { id: 'extras', th: 'น้ำแข็ง & บริการ', en: 'Extras' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={groupTab === tab.id}
                  onClick={() => handleGroupChange(tab.id)}
                  className={`min-h-[42px] px-4 py-2 rounded-lg text-sm sm:text-base font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    groupTab === tab.id
                      ? 'bg-[#E5A93C] text-[#07080B] font-semibold'
                      : 'text-[#D4DAE8] hover:text-[#F8F6F0]'
                  }`}
                >
                  {language === 'th' ? tab.th : tab.en}
                </button>
              ))}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    language === 'th'
                      ? 'ค้นหาเมนู เช่น ต้มยำ, คอหมูย่าง, เบียร์...'
                      : 'Search menu items...'
                  }
                  className="h-12 w-full rounded-xl bg-[#0F1117]/90 border border-white/[0.12] pl-10 pr-4 text-base text-[#F8F6F0] placeholder:text-[#8E98B0] focus:border-[#E5A93C] focus:outline-none"
                />
              </div>

              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                <select
                  aria-label="Sort menu"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="h-12 w-full sm:w-52 appearance-none rounded-xl bg-[#0F1117]/90 border border-white/[0.12] pl-9 pr-8 text-base text-[#F8F6F0] focus:border-[#E5A93C] focus:outline-none cursor-pointer"
                >
                  <option value="order">
                    {language === 'th' ? 'ตามหมวด (ราคาถูก → แพง)' : 'By Category (Low → High)'}
                  </option>
                  <option value="price_asc">
                    {language === 'th' ? 'ราคา: น้อย → มาก' : 'Price: Low to High'}
                  </option>
                  <option value="price_desc">
                    {language === 'th' ? 'ราคา: มาก → น้อย' : 'Price: High to Low'}
                  </option>
                  <option value="name_asc">
                    {language === 'th' ? 'ชื่อเมนู (ก–ฮ)' : 'Name (A–Z)'}
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Individual Category Filter Strip with Category Icons */}
          {groupTab !== 'promos' && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  selectedCategoryId === 'all'
                    ? 'bg-white/[0.14] border-[#E5A93C]/70 text-[#F8F6F0] font-semibold'
                    : 'bg-[#0F1117]/85 border-white/[0.1] text-[#D4DAE8] hover:text-[#F8F6F0]'
                }`}
              >
                <span>{language === 'th' ? 'ทุกหมวดหมู่' : 'All Categories'}</span>
                <span className="font-mono-tabular text-xs text-[#9BA5BC]">({groupedProductsCount})</span>
              </button>
              {groupedCategories.map((cat) => {
                const count = countByCategory.get(cat.id) ?? 0;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/[0.14] border-[#00F5FF]/70 text-[#F8F6F0] font-semibold shadow-[0_0_18px_-6px_rgba(0,245,255,0.65)]'
                        : 'bg-[#0F1117]/85 border-white/[0.1] text-[#D4DAE8] hover:text-[#F8F6F0] hover:border-white/[0.22]'
                    }`}
                  >
                    <CategoryMenuIcon categoryId={cat.id} categoryName={cat.nameTh} size="xs" inline />
                    <span>{language === 'th' ? cat.nameTh : cat.nameEn || cat.nameTh}</span>
                    <span className="font-mono-tabular text-xs text-[#9BA5BC]">({count})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 rounded-2xl bg-[#0F1117] border border-white/[0.06] animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <Card variant="surface" className="mt-10 py-14 text-center">
            <p className="text-base font-medium text-[#F4F1EA]">
              {language === 'th' ? 'ไม่พบรายการสินค้าที่ตรงกับคำค้นหา' : 'No matching menu items found'}
            </p>
            <p className="mt-2 text-sm text-[#7C7A74]">
              {language === 'th'
                ? 'ลองล้างตัวกรองหรือค้นหาด้วยคำอื่น'
                : 'Try clearing your filters or searching another keyword.'}
            </p>
            <div className="mt-6">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategoryId('all');
                  setGroupTab('all');
                }}
              >
                {language === 'th' ? 'แสดงเมนูทั้งหมด' : 'Reset Filters'}
              </Button>
            </div>
          </Card>
        ) : sectionsByCategory ? (
          /* Grouped Editorial Sections by Category */
          <div className="mt-10 space-y-12">
            {sectionsByCategory.map(({ category, items }) => (
              <section key={category.id} aria-labelledby={`cat-heading-${category.id}`}>
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.1] pb-4 mb-6">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CategoryMenuIcon
                      categoryId={category.id}
                      categoryName={category.nameTh}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h2
                        id={`cat-heading-${category.id}`}
                        className="font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]"
                      >
                        <span className="font-mono-tabular text-[#FFB000] mr-2">
                          {String(category.displayOrder).padStart(2, '0')}.
                        </span>
                        {language === 'th' ? category.nameTh : category.nameEn || category.nameTh}
                      </h2>
                      {category.description && (
                        <p className="mt-1 text-sm text-[#B8C1D6]">{category.description}</p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-sm font-medium text-[#9BA5BC] shrink-0">
                    {items.length} {language === 'th' ? 'รายการ' : 'items'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((product) => (
                    <ProductMenuCard
                      key={product.id}
                      product={product}
                      categoryLabel={
                        language === 'th' ? category.nameTh : category.nameEn || category.nameTh
                      }
                      isDrink={isDrinkCategory(category.id, category.isRegulated)}
                      language={language}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* Flat Filtered/Sorted Grid */
          <div className="mt-8">
            <p className="mb-4 text-sm text-[#B8C1D6]">
              {language === 'th'
                ? `พบ ${filteredProducts.length} รายการ`
                : `Showing ${filteredProducts.length} items`}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const cat = categoryById.get(product.categoryId);
                return (
                  <ProductMenuCard
                    key={product.id}
                    product={product}
                    categoryLabel={
                      cat
                        ? language === 'th'
                          ? cat.nameTh
                          : cat.nameEn || cat.nameTh
                        : product.categoryId
                    }
                    isDrink={isDrinkCategory(product.categoryId, cat?.isRegulated)}
                    language={language}
                    onSelect={setSelectedProduct}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/85 backdrop-blur-md p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0D101B]/95 backdrop-blur-xl border border-[#00F5FF]/30 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.95),0_0_40px_-14px_rgba(157,0,255,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            {hasValidProductImage(selectedProduct.imageUrl) ? (
              <div className="relative aspect-square max-h-[380px] w-full overflow-hidden bg-[#0A0D18]">
                <button
                  type="button"
                  onClick={() =>
                    setZoomItem({
                      src: selectedProduct.imageUrl,
                      title: selectedProduct.nameTh,
                      subtitle: selectedProduct.description || selectedProduct.nameEn || undefined,
                    })
                  }
                  aria-label={language === 'th' ? 'แตะซูมดูภาพเมนู' : 'Tap to zoom dish photo'}
                  className="group relative block h-full w-full cursor-zoom-in focus:outline-none"
                >
                  <SafeImage
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.nameTh}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#07070B]/82 px-3 py-1.5 text-xs font-semibold text-[#F8F6F0] backdrop-blur-md group-hover:border-[#00F5FF] group-hover:text-[#00F5FF] transition-colors">
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>{language === 'th' ? 'แตะซูมดูภาพ' : 'Tap to Zoom'}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  aria-label={language === 'th' ? 'ปิดรายละเอียดเมนู' : 'Close menu detail'}
                  className="absolute top-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#07070B]/85 text-[#F4F1EA] hover:border-[#00F5FF] hover:text-[#00F5FF] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="relative flex items-center justify-between px-6 pt-5">
                <div className="neon-divider-line absolute top-0 inset-x-0" aria-hidden="true" />
                <div className="flex items-center gap-2.5">
                  <CategoryMenuIcon
                    categoryId={selectedProduct.categoryId}
                    categoryName={categoryById.get(selectedProduct.categoryId)?.nameTh}
                    size="sm"
                  />
                  <span className="text-sm font-semibold tracking-wider text-[#00F5FF]">
                    {categoryById.get(selectedProduct.categoryId)?.nameTh ?? 'LOFT BAR MENU'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  aria-label={language === 'th' ? 'ปิดรายละเอียดเมนู' : 'Close menu detail'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] text-[#F8F6F0] hover:border-[#00F5FF] hover:bg-white/[0.15] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2 text-sm text-[#B8C1D6]">
                <CategoryMenuIcon
                  categoryId={selectedProduct.categoryId}
                  categoryName={categoryById.get(selectedProduct.categoryId)?.nameTh}
                  size="xs"
                  inline
                />
                <span>{categoryById.get(selectedProduct.categoryId)?.nameTh ?? ''}</span>
                {selectedProduct.isFeatured && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#FFB000] font-medium">
                      {language === 'th' ? 'เมนูแนะนำ' : 'Featured'}
                    </span>
                  </>
                )}
              </div>

              <h2
                id="product-modal-title"
                className="mt-2.5 font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]"
              >
                {selectedProduct.nameTh}
              </h2>
              {selectedProduct.nameEn && (
                <p className="mt-1 text-base text-[#B8C1D6]">{selectedProduct.nameEn}</p>
              )}

              {selectedProduct.description && (
                <p className="mt-4 text-base leading-relaxed text-[#D4DAE8]">
                  {selectedProduct.description}
                </p>
              )}

              <div className="mt-6 flex items-baseline justify-between border-t border-white/[0.1] pt-5">
                <div>
                  <p className="text-sm text-[#9BA5BC]">
                    {language === 'th' ? 'ราคาที่ร้าน (THB)' : 'Venue Price (THB)'}
                  </p>
                  {selectedProduct.priceNote ? (
                    <p className="mt-1 text-xl font-semibold text-[#FFB000]">
                      {selectedProduct.priceNote}
                    </p>
                  ) : selectedProduct.specialPrice !== null &&
                    selectedProduct.specialPrice < selectedProduct.regularPrice ? (
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-3xl font-bold text-[#FFB000]">
                        {formatThb(selectedProduct.specialPrice)}
                      </span>
                      <span className="font-mono-tabular text-base text-[#9BA5BC] line-through">
                        {formatThb(selectedProduct.regularPrice)}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 font-mono-tabular text-3xl font-bold text-[#F8F6F0]">
                      {formatThb(selectedProduct.regularPrice)}
                    </p>
                  )}
                </div>

                {selectedProduct.status === 'out_of_stock' && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FF6B8A]">
                    <AlertCircle className="h-4 w-4" />
                    {language === 'th' ? 'สินค้าหมดชั่วคราว' : 'Temporarily Out of Stock'}
                  </span>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <Link
                  to="/budget"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#22D3EE]/12 border border-[#22D3EE]/35 text-sm font-medium text-[#67E8F9] hover:bg-[#22D3EE]/20 transition-colors"
                >
                  <Calculator className="h-4 w-4" />
                  <span>{language === 'th' ? 'ไปหน้าคำนวณงบประมาณ' : 'Estimate in Budget Tool'}</span>
                </Link>
                <Button variant="secondary" size="sm" onClick={() => setSelectedProduct(null)}>
                  {language === 'th' ? 'ปิด' : 'Close'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      <ImageZoomModal item={zoomItem} onClose={() => setZoomItem(null)} />
    </div>
  );
}

function ProductMenuCard({
  product,
  categoryLabel,
  isDrink,
  language,
  onSelect,
}: {
  product: ProductDoc;
  categoryLabel: string;
  isDrink: boolean;
  language: 'th' | 'en';
  onSelect: (p: ProductDoc) => void;
}) {
  const hasDiscount =
    product.specialPrice !== null && product.specialPrice < product.regularPrice;
  const isOut = product.status === 'out_of_stock';
  const showThumb = hasValidProductImage(product.imageUrl);

  const cardVariantClass = isOut
    ? 'bg-[#0C0E15]/70 border border-white/[0.05] opacity-65'
    : isDrink
      ? 'neon-drink-card'
      : 'neon-menu-card';

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className={`group flex items-center justify-between gap-3.5 rounded-xl p-4 sm:p-5 text-left cursor-pointer ${cardVariantClass}`}
    >
      {/* Category-specific menu icon displayed on EVERY menu item */}
      <div className="shrink-0">
        {showThumb ? (
          <div className="relative h-20 w-20 sm:h-24 sm:w-24 aspect-square overflow-hidden rounded-xl border border-white/15 bg-[#0A0D18] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.9)]">
            <SafeImage
              src={product.imageUrl}
              alt={product.nameTh}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute bottom-1 right-1 rounded-md bg-[#080B14]/88 p-0.5 backdrop-blur-sm">
              <CategoryMenuIcon
                categoryId={product.categoryId}
                categoryName={categoryLabel}
                size="xs"
                inline
              />
            </span>
          </div>
        ) : (
          <CategoryMenuIcon
            categoryId={product.categoryId}
            categoryName={categoryLabel}
            size="md"
            className="transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-xs text-[#B8C1D6]">
          <span className={`truncate font-medium ${isDrink ? 'text-[#7DF7FF]' : ''}`}>
            {categoryLabel}
          </span>
          {product.isFeatured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-[#FFB000] font-semibold shrink-0">
                <Sparkles className="h-3.5 w-3.5" />
                {language === 'th' ? 'แนะนำ' : 'Featured'}
              </span>
            </>
          )}
          {isOut && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#FF6B8A] font-semibold shrink-0">
                {language === 'th' ? 'สินค้าหมด' : 'Out of Stock'}
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1 font-semibold text-base sm:text-lg text-[#F8F6F0] group-hover:text-white leading-snug">
          {product.nameTh}
        </h3>
        {product.nameEn && (
          <p className="mt-0.5 text-sm text-[#9BA5BC] truncate">{product.nameEn}</p>
        )}
      </div>

      <div className="text-right shrink-0">
        {product.priceNote ? (
          <span className="text-sm font-semibold text-[#FFB000]">{product.priceNote}</span>
        ) : hasDiscount ? (
          <div>
            <p className="font-mono-tabular text-xs text-[#9BA5BC] line-through">
              {formatThb(product.regularPrice)}
            </p>
            <p
              className={`font-mono-tabular text-lg font-bold ${
                isDrink ? 'text-[#00F5FF]' : 'text-[#FFB000]'
              }`}
            >
              {formatThb(product.specialPrice!)}
            </p>
          </div>
        ) : (
          <p
            className={`font-mono-tabular text-lg font-bold ${
              isDrink ? 'text-[#7DF7FF]' : 'text-[#F8F6F0]'
            }`}
          >
            {formatThb(product.regularPrice)}
          </p>
        )}
      </div>
    </button>
  );
}
