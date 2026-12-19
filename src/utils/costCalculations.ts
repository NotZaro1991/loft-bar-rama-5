import { ProductDoc } from '../types/catalog';
import {
  BudgetDoc,
  ComputedBudgetStatus,
  ComputedRecipeAnalysis,
  ComputedRecipeLine,
  CostingMethod,
  ExpenseDoc,
  IngredientDoc,
  IngredientPriceHistoryDoc,
  LiveSmartAlert,
  PriceTierRecommendation,
  PurchaseDoc,
  PurchaseUnit,
  RecipeDoc,
  RecipeItemDoc,
  SaleDoc,
  UsageUnit,
} from '../types/costing';

/* =========================================================================
   1. UNIT CONVERSION & STANDARD COST ENGINE
   ========================================================================= */

export function getDefaultUsageUnit(purchaseUnit: PurchaseUnit): UsageUnit {
  switch (purchaseUnit) {
    case 'kg':
      return 'g';
    case 'L':
      return 'ml';
    default:
      return purchaseUnit;
  }
}

/**
 * Converts a purchased quantity into the base usage unit.
 * Supports kg <-> g (1000x), L <-> ml (1000x), and 1:1 count units (piece/pack/bottle).
 */
export function convertUnitQuantity(
  qty: number,
  fromUnit: PurchaseUnit | UsageUnit,
  toUnit: PurchaseUnit | UsageUnit
): number {
  const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 0;
  if (fromUnit === toUnit) return safeQty;

  if (fromUnit === 'kg' && toUnit === 'g') return safeQty * 1000;
  if (fromUnit === 'g' && toUnit === 'kg') return safeQty / 1000;
  if (fromUnit === 'L' && toUnit === 'ml') return safeQty * 1000;
  if (fromUnit === 'ml' && toUnit === 'L') return safeQty / 1000;

  // Incompatible dimensions fall back safely to 1:1 to avoid NaN
  return safeQty;
}

export function roundCurrency(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Computes Standard Cost per Usage Unit = Purchase Price / Net Usable Quantity.
 */
export function computeStandardCostPerUnit(
  purchasePrice: number,
  netUsableQty: number
): number {
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) return 0;
  if (!Number.isFinite(netUsableQty) || netUsableQty <= 0) return 0;
  return roundCurrency(purchasePrice / netUsableQty, 6);
}

/**
 * Computes the effective cost per unit for a recipe line's requested unit,
 * automatically converting between kg<->g or L<->ml if recipe unit differs from ingredient usageUnit.
 */
export function getUnitCostForRecipeLine(
  ingredient: IngredientDoc,
  lineUnit: UsageUnit
): number {
  const baseCost =
    ingredient.standardCostPerUnit > 0
      ? ingredient.standardCostPerUnit
      : computeStandardCostPerUnit(ingredient.purchasePrice, ingredient.netUsableQty);

  if (ingredient.usageUnit === lineUnit) return baseCost;

  // How many ingredient.usageUnit are in 1 lineUnit?
  const multiplier = convertUnitQuantity(1, lineUnit, ingredient.usageUnit);
  return roundCurrency(baseCost * multiplier, 6);
}

/* =========================================================================
   2. RECIPE COST ENGINE (Strict Yield vs Waste Factor — ZERO Double-Counting)
   ========================================================================= */

/**
 * Computes adjusted ingredient cost using ONE explicit costing method:
 * - 'yield':        Adjusted Cost = Base Cost / (1 - wastePct / 100)
 *                   (e.g., 20% trim loss => Yield 80% => Base / 0.80)
 * - 'waste_factor': Adjusted Cost = Base Cost * (1 + wastePct / 100)
 *                   (e.g., 20% waste allowance => Base * 1.20)
 * Never applies both simultaneously.
 */
export function computeAdjustedLineCost(
  baseCost: number,
  wastePercent: number,
  method: CostingMethod
): number {
  const safeBase = Number.isFinite(baseCost) && baseCost > 0 ? baseCost : 0;
  const clampedWaste = Math.min(Math.max(Number.isFinite(wastePercent) ? wastePercent : 0, 0), 94);

  if (clampedWaste === 0) return roundCurrency(safeBase, 4);

  if (method === 'yield') {
    const yieldRatio = 1 - clampedWaste / 100;
    return roundCurrency(safeBase / yieldRatio, 4);
  }

  return roundCurrency(safeBase * (1 + clampedWaste / 100), 4);
}

export function roundSellingPriceToNearestFive(rawPrice: number): number {
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) return 0;
  return Math.ceil(rawPrice / 5) * 5;
}

export function computePriceTiers(
  totalRecipeCost: number,
  currentSellingPrice: number,
  targetFoodCostPct: number
): PriceTierRecommendation[] {
  const clampedTarget = Math.min(Math.max(targetFoodCostPct || 30, 10), 80);

  // Economy (+6% higher food cost / accessible), Standard (target), Premium (-6% lower food cost / higher margin)
  const specs: Array<{
    tier: 'economy' | 'standard' | 'premium';
    labelTh: string;
    pct: number;
  }> = [
    {
      tier: 'economy',
      labelTh: 'ประหยัด (Economy)',
      pct: Math.min(clampedTarget + 6, 75),
    },
    {
      tier: 'standard',
      labelTh: 'มาตรฐานแนะนำ (Standard)',
      pct: clampedTarget,
    },
    {
      tier: 'premium',
      labelTh: 'พรีเมียม (Premium)',
      pct: Math.max(clampedTarget - 6, 15),
    },
  ];

  return specs.map((s) => {
    const rawSuggested = totalRecipeCost > 0 ? totalRecipeCost / (s.pct / 100) : 0;
    const suggestedPrice = roundSellingPriceToNearestFive(rawSuggested);
    const grossMargin = roundCurrency(suggestedPrice - totalRecipeCost, 2);
    const grossMarginPct =
      suggestedPrice > 0 ? roundCurrency((grossMargin / suggestedPrice) * 100, 2) : 0;
    const deltaFromCurrentPrice = roundCurrency(suggestedPrice - currentSellingPrice, 2);

    return {
      tier: s.tier,
      labelTh: s.labelTh,
      targetFoodCostPct: s.pct,
      suggestedPrice,
      grossMargin,
      grossMarginPct,
      deltaFromCurrentPrice,
    };
  });
}

export function computeRecipeAnalysis(
  recipe: RecipeDoc,
  items: RecipeItemDoc[],
  ingredientMap: Map<string, IngredientDoc>,
  currentSellingPrice: number
): ComputedRecipeAnalysis {
  let ingredientsBaseTotal = 0;
  let ingredientsAdjustedTotal = 0;
  let hasIncompleteData = items.length === 0;

  const lines: ComputedRecipeLine[] = items.map((item) => {
    const ingredient = ingredientMap.get(item.ingredientId) ?? null;
    if (!ingredient || ingredient.purchasePrice <= 0 || ingredient.netUsableQty <= 0) {
      hasIncompleteData = true;
      return {
        item,
        ingredient,
        unitCostInUsageUnit: 0,
        baseIngredientCost: 0,
        adjustedIngredientCost: 0,
        wasteImpactAmount: 0,
        isMissingIngredient: true,
      };
    }

    const unitCostInUsageUnit = getUnitCostForRecipeLine(ingredient, item.unit);
    const baseIngredientCost = roundCurrency(item.quantity * unitCostInUsageUnit, 4);
    const adjustedIngredientCost = computeAdjustedLineCost(
      baseIngredientCost,
      item.wastePercent,
      recipe.costingMethod
    );
    const wasteImpactAmount = roundCurrency(adjustedIngredientCost - baseIngredientCost, 4);

    ingredientsBaseTotal += baseIngredientCost;
    ingredientsAdjustedTotal += adjustedIngredientCost;

    return {
      item,
      ingredient,
      unitCostInUsageUnit,
      baseIngredientCost,
      adjustedIngredientCost,
      wasteImpactAmount,
      isMissingIngredient: false,
    };
  });

  ingredientsBaseTotal = roundCurrency(ingredientsBaseTotal, 2);
  ingredientsAdjustedTotal = roundCurrency(ingredientsAdjustedTotal, 2);
  const wasteTotalImpact = roundCurrency(ingredientsAdjustedTotal - ingredientsBaseTotal, 2);
  const packagingCost = roundCurrency(Math.max(0, recipe.packagingCost || 0), 2);
  const overheadCost = roundCurrency(Math.max(0, recipe.overheadCost || 0), 2);
  const totalRecipeCost = roundCurrency(
    ingredientsAdjustedTotal + packagingCost + overheadCost,
    2
  );

  const safeSellingPrice = Math.max(0, currentSellingPrice || 0);
  const grossMargin = roundCurrency(safeSellingPrice - totalRecipeCost, 2);
  const foodCostPct =
    safeSellingPrice > 0 ? roundCurrency((totalRecipeCost / safeSellingPrice) * 100, 2) : 0;
  const grossMarginPct =
    safeSellingPrice > 0 ? roundCurrency((grossMargin / safeSellingPrice) * 100, 2) : 0;

  const targetPct = Math.min(Math.max(recipe.targetFoodCostPct || 30, 5), 95);
  const recommendedPriceAtTarget =
    totalRecipeCost > 0
      ? roundSellingPriceToNearestFive(totalRecipeCost / (targetPct / 100))
      : 0;

  const tiers = computePriceTiers(totalRecipeCost, safeSellingPrice, targetPct);

  return {
    recipe,
    lines,
    ingredientsBaseTotal,
    ingredientsAdjustedTotal,
    wasteTotalImpact,
    packagingCost,
    overheadCost,
    totalRecipeCost,
    currentSellingPrice: safeSellingPrice,
    grossMargin,
    foodCostPct,
    grossMarginPct,
    recommendedPriceAtTarget,
    tiers,
    isLossMaking: safeSellingPrice > 0 && grossMargin < 0,
    isOverTargetFoodCost: safeSellingPrice > 0 && foodCostPct > targetPct,
    hasIncompleteData: hasIncompleteData || safeSellingPrice <= 0,
  };
}

/* =========================================================================
   3. BUDGET MANAGEMENT & 80% / 90% / 100% THRESHOLD ENGINE
   ========================================================================= */

function isDateWithinPeriod(dateStr: string, startStr: string, endStr: string): boolean {
  if (!dateStr || !startStr || !endStr) return false;
  return dateStr >= startStr && dateStr <= endStr;
}

export function computeBudgetStatuses(
  budgets: BudgetDoc[],
  purchases: PurchaseDoc[],
  expenses: ExpenseDoc[]
): ComputedBudgetStatus[] {
  return budgets.map((budget) => {
    const tagLower = budget.categoryTag.trim().toLowerCase();

    const matchedPurchases = purchases
      .filter((p) => {
        if (!isDateWithinPeriod(p.purchaseDate, budget.periodStart, budget.periodEnd)) return false;
        if (budget.scope === 'daily' || budget.scope === 'weekly' || budget.scope === 'monthly') {
          return !tagLower || p.categoryTag.toLowerCase() === tagLower;
        }
        if (p.budgetScope === budget.scope) {
          return !tagLower || p.categoryTag.toLowerCase() === tagLower;
        }
        return tagLower !== '' && p.categoryTag.toLowerCase() === tagLower;
      })
      .reduce((sum, p) => sum + (p.totalAmount || 0), 0);

    const matchedExpenses = expenses
      .filter((e) => {
        if (!isDateWithinPeriod(e.expenseDate, budget.periodStart, budget.periodEnd)) return false;
        if (budget.scope === 'daily' || budget.scope === 'weekly' || budget.scope === 'monthly') {
          return !tagLower || e.category.toLowerCase() === tagLower;
        }
        return e.budgetScope === budget.scope;
      })
      .reduce((sum, e) => sum + (e.amount || 0), 0);

    const actualSpent = roundCurrency(matchedPurchases + matchedExpenses, 2);
    const planned = Math.max(0.01, budget.plannedAmount);
    const remaining = roundCurrency(Math.max(0, budget.plannedAmount - actualSpent), 2);
    const overBudgetAmount = roundCurrency(Math.max(0, actualSpent - budget.plannedAmount), 2);
    const usedPercent = roundCurrency((actualSpent / planned) * 100, 1);

    const t1 = budget.alertThreshold1 || 80;
    const t2 = budget.alertThreshold2 || 90;
    const t3 = budget.alertThreshold3 || 100;

    let alertLevel: ComputedBudgetStatus['alertLevel'] = 'ok';
    if (usedPercent >= t3) alertLevel = 'exceeded_100';
    else if (usedPercent >= t2) alertLevel = 'high_90';
    else if (usedPercent >= t1) alertLevel = 'warning_80';

    return {
      budget,
      actualSpent,
      remaining,
      usedPercent,
      overBudgetAmount,
      alertLevel,
    };
  });
}

/* =========================================================================
   4. PROFIT ANALYTICS ENGINE (Explicit Gross Profit vs Net Profit Separation)
   ========================================================================= */

export interface ProfitAnalyticsSummary {
  totalSales: number;
  ingredientCost: number;
  grossProfit: number; // Total Sales - Ingredient Cost (COGS)
  grossMarginPct: number;
  operatingExpenses: number;
  netProfit: number; // Gross Profit - Operating Expenses
  netMarginPct: number;
  avgFoodCostPct: number;
  totalUnitsSold: number;
  bestSellingMenu: { productId: string; name: string; qty: number; revenue: number } | null;
  highestMarginMenu: {
    productId: string;
    name: string;
    grossMargin: number;
    grossMarginPct: number;
  } | null;
  highCostMenuCount: number;
  dailySalesSeries: Array<{
    date: string;
    sales: number;
    ingredientCost: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    foodCostPct: number;
  }>;
  monthlyProfitSeries: Array<{
    month: string;
    sales: number;
    grossProfit: number;
    netProfit: number;
  }>;
  menuProfitComparison: Array<{
    name: string;
    sellingPrice: number;
    recipeCost: number;
    grossMargin: number;
    foodCostPct: number;
  }>;
}

export function computeProfitAnalytics(
  sales: SaleDoc[],
  expenses: ExpenseDoc[],
  recipeAnalyses: ComputedRecipeAnalysis[],
  products: ProductDoc[],
  dateFrom?: string,
  dateTo?: string
): ProfitAnalyticsSummary {
  const filteredSales = sales.filter((s) => {
    if (dateFrom && s.saleDate < dateFrom) return false;
    if (dateTo && s.saleDate > dateTo) return false;
    return true;
  });

  const filteredExpenses = expenses.filter((e) => {
    if (dateFrom && e.expenseDate < dateFrom) return false;
    if (dateTo && e.expenseDate > dateTo) return false;
    return true;
  });

  const recipeCostByProduct = new Map<string, number>();
  for (const analysis of recipeAnalyses) {
    recipeCostByProduct.set(analysis.recipe.productId, analysis.totalRecipeCost);
  }

  let totalSales = 0;
  let ingredientCost = 0;
  let totalUnitsSold = 0;

  const productAgg = new Map<string, { name: string; qty: number; revenue: number }>();
  const dayMap = new Map<
    string,
    { sales: number; ingredientCost: number; expenses: number }
  >();
  const monthMap = new Map<
    string,
    { sales: number; ingredientCost: number; expenses: number }
  >();

  for (const s of filteredSales) {
    const rev = s.totalRevenue || s.quantitySold * s.unitSellingPrice;
    const unitCost =
      s.unitCostSnapshot > 0
        ? s.unitCostSnapshot
        : recipeCostByProduct.get(s.productId) ?? 0;
    const cost = s.totalCostSnapshot > 0 ? s.totalCostSnapshot : unitCost * s.quantitySold;

    totalSales += rev;
    ingredientCost += cost;
    totalUnitsSold += s.quantitySold;

    const existingProd = productAgg.get(s.productId);
    if (existingProd) {
      existingProd.qty += s.quantitySold;
      existingProd.revenue += rev;
    } else {
      productAgg.set(s.productId, {
        name: s.productName,
        qty: s.quantitySold,
        revenue: rev,
      });
    }

    const dayBucket = dayMap.get(s.saleDate) ?? { sales: 0, ingredientCost: 0, expenses: 0 };
    dayBucket.sales += rev;
    dayBucket.ingredientCost += cost;
    dayMap.set(s.saleDate, dayBucket);

    const monthKey = s.saleDate.slice(0, 7);
    const monthBucket = monthMap.get(monthKey) ?? { sales: 0, ingredientCost: 0, expenses: 0 };
    monthBucket.sales += rev;
    monthBucket.ingredientCost += cost;
    monthMap.set(monthKey, monthBucket);
  }

  let operatingExpenses = 0;
  for (const e of filteredExpenses) {
    operatingExpenses += e.amount;
    const dayBucket = dayMap.get(e.expenseDate) ?? { sales: 0, ingredientCost: 0, expenses: 0 };
    dayBucket.expenses += e.amount;
    dayMap.set(e.expenseDate, dayBucket);

    const monthKey = e.expenseDate.slice(0, 7);
    const monthBucket = monthMap.get(monthKey) ?? { sales: 0, ingredientCost: 0, expenses: 0 };
    monthBucket.expenses += e.amount;
    monthMap.set(monthKey, monthBucket);
  }

  totalSales = roundCurrency(totalSales, 2);
  ingredientCost = roundCurrency(ingredientCost, 2);
  operatingExpenses = roundCurrency(operatingExpenses, 2);

  // Strict accounting separation: Gross Profit vs Net Profit
  const grossProfit = roundCurrency(totalSales - ingredientCost, 2);
  const netProfit = roundCurrency(grossProfit - operatingExpenses, 2);
  const grossMarginPct = totalSales > 0 ? roundCurrency((grossProfit / totalSales) * 100, 1) : 0;
  const netMarginPct = totalSales > 0 ? roundCurrency((netProfit / totalSales) * 100, 1) : 0;

  const avgFoodCostPct =
    totalSales > 0
      ? roundCurrency((ingredientCost / totalSales) * 100, 1)
      : recipeAnalyses.length > 0
        ? roundCurrency(
            recipeAnalyses.reduce((s, r) => s + r.foodCostPct, 0) / recipeAnalyses.length,
            1
          )
        : 0;

  let bestSellingMenu: ProfitAnalyticsSummary['bestSellingMenu'] = null;
  for (const [productId, data] of productAgg.entries()) {
    if (!bestSellingMenu || data.qty > bestSellingMenu.qty) {
      bestSellingMenu = {
        productId,
        name: data.name,
        qty: data.qty,
        revenue: roundCurrency(data.revenue, 2),
      };
    }
  }

  let highestMarginMenu: ProfitAnalyticsSummary['highestMarginMenu'] = null;
  for (const r of recipeAnalyses) {
    if (r.currentSellingPrice <= 0) continue;
    if (!highestMarginMenu || r.grossMargin > highestMarginMenu.grossMargin) {
      const prod = products.find((p) => p.id === r.recipe.productId);
      highestMarginMenu = {
        productId: r.recipe.productId,
        name: prod?.nameTh || r.recipe.productName,
        grossMargin: r.grossMargin,
        grossMarginPct: r.grossMarginPct,
      };
    }
  }

  const highCostMenuCount = recipeAnalyses.filter(
    (r) => r.isOverTargetFoodCost || r.isLossMaking
  ).length;

  const dailySalesSeries = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => {
      const gp = roundCurrency(val.sales - val.ingredientCost, 2);
      const np = roundCurrency(gp - val.expenses, 2);
      const fc = val.sales > 0 ? roundCurrency((val.ingredientCost / val.sales) * 100, 1) : 0;
      return {
        date: date.slice(5),
        sales: roundCurrency(val.sales, 2),
        ingredientCost: roundCurrency(val.ingredientCost, 2),
        grossProfit: gp,
        expenses: roundCurrency(val.expenses, 2),
        netProfit: np,
        foodCostPct: fc,
      };
    });

  const monthlyProfitSeries = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => {
      const gp = roundCurrency(val.sales - val.ingredientCost, 2);
      const np = roundCurrency(gp - val.expenses, 2);
      return {
        month,
        sales: roundCurrency(val.sales, 2),
        grossProfit: gp,
        netProfit: np,
      };
    });

  const menuProfitComparison = [...recipeAnalyses]
    .sort((a, b) => b.grossMargin - a.grossMargin)
    .slice(0, 10)
    .map((r) => ({
      name:
        r.recipe.productName.length > 16
          ? `${r.recipe.productName.slice(0, 16)}…`
          : r.recipe.productName,
      sellingPrice: r.currentSellingPrice,
      recipeCost: r.totalRecipeCost,
      grossMargin: r.grossMargin,
      foodCostPct: r.foodCostPct,
    }));

  return {
    totalSales,
    ingredientCost,
    grossProfit,
    grossMarginPct,
    operatingExpenses,
    netProfit,
    netMarginPct,
    avgFoodCostPct,
    totalUnitsSold,
    bestSellingMenu,
    highestMarginMenu,
    highCostMenuCount,
    dailySalesSeries,
    monthlyProfitSeries,
    menuProfitComparison,
  };
}

/* =========================================================================
   5. SMART ALERTS RULE ENGINE
   ========================================================================= */

export function generateLiveSmartAlerts(
  ingredients: IngredientDoc[],
  priceHistory: IngredientPriceHistoryDoc[],
  recipeAnalyses: ComputedRecipeAnalysis[],
  budgetStatuses: ComputedBudgetStatus[]
): LiveSmartAlert[] {
  const alerts: LiveSmartAlert[] = [];

  // 1. Loss-making menus (Critical)
  for (const r of recipeAnalyses) {
    if (r.isLossMaking) {
      alerts.push({
        id: `live-loss-${r.recipe.id}`,
        alertType: 'loss_making_menu',
        severity: 'critical',
        title: `เมนูขาดทุน: ${r.recipe.productName}`,
        message: `ต้นทุนรวม ฿${r.totalRecipeCost.toFixed(2)} สูงกว่าราคาขาย ฿${r.currentSellingPrice.toFixed(0)} (กำไรขั้นต้น ฿${r.grossMargin.toFixed(2)})`,
        recommendation: `ควรปรับราคาขายขึ้นอย่างน้อยเป็น ฿${r.recommendedPriceAtTarget} (ตามเป้า Food Cost ${r.recipe.targetFoodCostPct}%) หรือปรับปริมาณวัตถุดิบหลักในสูตร`,
        relatedEntityId: r.recipe.id,
        source: 'live_rule',
      });
    } else if (r.isOverTargetFoodCost) {
      alerts.push({
        id: `live-fc-${r.recipe.id}`,
        alertType: 'food_cost_over',
        severity: 'warning',
        title: `Food Cost เกินเป้า: ${r.recipe.productName}`,
        message: `Food Cost อยู่ที่ ${r.foodCostPct.toFixed(1)}% เกินเป้าหมาย ${r.recipe.targetFoodCostPct}% (ต้นทุน ฿${r.totalRecipeCost.toFixed(2)} / ขาย ฿${r.currentSellingPrice.toFixed(0)})`,
        recommendation: `พิจารณาปรับราคาเป็น ฿${r.recommendedPriceAtTarget} หรือลดเปอร์เซ็นต์สูญเสียวัตถุดิบในขั้นตอนเตรียมครัว`,
        relatedEntityId: r.recipe.id,
        source: 'live_rule',
      });
    }

    if (r.hasIncompleteData) {
      alerts.push({
        id: `live-inc-recipe-${r.recipe.id}`,
        alertType: 'incomplete_data',
        severity: 'info',
        title: `สูตรอาหารข้อมูลไม่ครบ: ${r.recipe.productName}`,
        message:
          r.lines.length === 0
            ? 'ยังไม่ได้เพิ่มรายการวัตถุดิบในสูตร'
            : 'มีวัตถุดิบบางรายการที่ไม่มีราคาซื้อหรือถูกลบออก',
        recommendation: 'เข้าไปที่หน้าคำนวณต้นทุนสูตรเพื่อระบุวัตถุดิบและราคาซื้อให้ครบถ้วน',
        relatedEntityId: r.recipe.id,
        source: 'live_rule',
      });
    }
  }

  // 2. Ingredient price increases (from recent price history >= +5%)
  const latestByIngredient = new Map<string, IngredientPriceHistoryDoc>();
  for (const h of priceHistory) {
    if (!latestByIngredient.has(h.ingredientId)) {
      latestByIngredient.set(h.ingredientId, h);
    }
  }
  for (const h of latestByIngredient.values()) {
    if (h.changePercent >= 5) {
      alerts.push({
        id: `live-ing-up-${h.id}`,
        alertType: 'ingredient_price_up',
        severity: h.changePercent >= 15 ? 'critical' : 'warning',
        title: `ราคาวัตถุดิบปรับขึ้น +${h.changePercent.toFixed(1)}%: ${h.ingredientName}`,
        message: `ราคาซื้อเปลี่ยนจาก ฿${h.oldPurchasePrice.toLocaleString('th-TH')} เป็น ฿${h.newPurchasePrice.toLocaleString('th-TH')}`,
        recommendation: 'ตรวจสอบเมนูที่ใช้ส่วนผสมนี้ เปรียบเทียบราคาจากซัพพลายเออร์รายอื่น หรือทบทวนราคาขาย',
        relatedEntityId: h.ingredientId,
        source: 'live_rule',
      });
    }
  }

  // 3. Incomplete ingredient data
  for (const ing of ingredients) {
    if (ing.isActive && (ing.purchasePrice <= 0 || ing.netUsableQty <= 0)) {
      alerts.push({
        id: `live-inc-ing-${ing.id}`,
        alertType: 'incomplete_data',
        severity: 'info',
        title: `วัตถุดิบข้อมูลราคาไม่ครบ: ${ing.name}`,
        message: 'ยังไม่ได้ระบุราคาซื้อหรือปริมาณสุทธิที่ใช้งานได้',
        recommendation: 'อัปเดตราคาซื้อและปริมาณสุทธิในหน้าจัดการวัตถุดิบเพื่อให้คำนวณต้นทุนแม่นยำ',
        relatedEntityId: ing.id,
        source: 'live_rule',
      });
    }
  }

  // 4. Budget thresholds (80% / 90% / 100%)
  for (const b of budgetStatuses) {
    if (!b.budget.isActive) continue;
    if (b.alertLevel === 'exceeded_100') {
      alerts.push({
        id: `live-bud-100-${b.budget.id}`,
        alertType: 'budget_100',
        severity: 'critical',
        title: `งบประมาณเกิน 100%: ${b.budget.name}`,
        message: `ใช้จริง ฿${b.actualSpent.toLocaleString('th-TH')} จากแผน ฿${b.budget.plannedAmount.toLocaleString('th-TH')} (${b.usedPercent}% / เกินงบ ฿${b.overBudgetAmount.toLocaleString('th-TH')})`,
        recommendation: 'ชะลอการจัดซื้อที่ไม่เร่งด่วน ตรวจสอบสต็อกคงเหลือ และทบทวนใบสั่งซื้อในรอบถัดไป',
        relatedEntityId: b.budget.id,
        source: 'live_rule',
      });
    } else if (b.alertLevel === 'high_90') {
      alerts.push({
        id: `live-bud-90-${b.budget.id}`,
        alertType: 'budget_90',
        severity: 'warning',
        title: `งบประมาณถึง 90%: ${b.budget.name}`,
        message: `ใช้ไปแล้ว ${b.usedPercent}% (คงเหลือ ฿${b.remaining.toLocaleString('th-TH')})`,
        recommendation: 'คุมการสั่งซื้อวัตถุดิบรายวันอย่างใกล้ชิดและใช้วัตถุดิบคงคลังให้เกิดประโยชน์สูงสุด',
        relatedEntityId: b.budget.id,
        source: 'live_rule',
      });
    } else if (b.alertLevel === 'warning_80') {
      alerts.push({
        id: `live-bud-80-${b.budget.id}`,
        alertType: 'budget_80',
        severity: 'info',
        title: `งบประมาณแตะ 80%: ${b.budget.name}`,
        message: `ใช้ไปแล้ว ${b.usedPercent}% (คงเหลือ ฿${b.remaining.toLocaleString('th-TH')})`,
        recommendation: 'วางแผนรอบสั่งซื้อช่วงที่เหลือของงวดเพื่อไม่ให้เกินงบที่กำหนด',
        relatedEntityId: b.budget.id,
        source: 'live_rule',
      });
    }
  }

  const orderRank = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => orderRank[a.severity] - orderRank[b.severity]);
}
