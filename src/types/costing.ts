import { Timestamp } from 'firebase/firestore';

export type PurchaseUnit = 'kg' | 'g' | 'L' | 'ml' | 'piece' | 'pack' | 'bottle';
export type UsageUnit = 'g' | 'ml' | 'piece' | 'pack' | 'bottle' | 'kg' | 'L';
export type CostingMethod = 'yield' | 'waste_factor';

export type IngredientCategory =
  | 'meat'
  | 'seafood'
  | 'vegetable'
  | 'seasoning'
  | 'dry_goods'
  | 'beverage'
  | 'packaging'
  | 'other';

export type BudgetScope =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'ingredient'
  | 'food_category'
  | 'beverage';

export type ExpenseCategory =
  | 'rent'
  | 'utilities'
  | 'staff'
  | 'marketing'
  | 'maintenance'
  | 'supplies'
  | 'other';

export type SmartAlertType =
  | 'ingredient_price_up'
  | 'menu_cost_up'
  | 'food_cost_over'
  | 'loss_making_menu'
  | 'budget_80'
  | 'budget_90'
  | 'budget_100'
  | 'incomplete_data';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface SupplierDoc {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  notes: string;
  isActive: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface IngredientDoc {
  id: string;
  name: string;
  category: IngredientCategory;
  purchasePrice: number;
  purchaseQty: number;
  purchaseUnit: PurchaseUnit;
  netUsableQty: number;
  usageUnit: UsageUnit;
  standardCostPerUnit: number;
  supplierId: string;
  supplierName: string;
  notes: string;
  isActive: boolean;
  lastPriceUpdatedAt: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface IngredientPriceHistoryDoc {
  id: string;
  ingredientId: string;
  ingredientName: string;
  oldPurchasePrice: number;
  newPurchasePrice: number;
  oldCostPerUnit: number;
  newCostPerUnit: number;
  changePercent: number;
  reason: string;
  changedBy: string;
  changedByName: string;
  createdAt: Timestamp | null;
}

export interface RecipeDoc {
  id: string;
  productId: string;
  productName: string;
  categoryId: string;
  costingMethod: CostingMethod;
  packagingCost: number;
  overheadCost: number;
  targetFoodCostPct: number;
  notes: string;
  isActive: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface RecipeItemDoc {
  id: string;
  recipeId: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: UsageUnit;
  wastePercent: number;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface BudgetDoc {
  id: string;
  name: string;
  scope: BudgetScope;
  categoryTag: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  plannedAmount: number;
  alertThreshold1: number; // default 80
  alertThreshold2: number; // default 90
  alertThreshold3: number; // default 100
  notes: string;
  isActive: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface PurchaseDoc {
  id: string;
  ingredientId: string;
  ingredientName: string;
  supplierId: string;
  supplierName: string;
  budgetScope: BudgetScope;
  categoryTag: string;
  quantity: number;
  unit: PurchaseUnit;
  totalAmount: number;
  purchaseDate: string; // YYYY-MM-DD
  invoiceRef: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface SaleDoc {
  id: string;
  productId: string;
  productName: string;
  categoryId: string;
  quantitySold: number;
  unitSellingPrice: number;
  totalRevenue: number;
  unitCostSnapshot: number;
  totalCostSnapshot: number;
  saleDate: string; // YYYY-MM-DD
  channel: 'dine_in' | 'takeaway' | 'event' | 'other';
  notes: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExpenseDoc {
  id: string;
  title: string;
  category: ExpenseCategory;
  budgetScope: BudgetScope;
  amount: number;
  expenseDate: string; // YYYY-MM-DD
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface SmartAlertDoc {
  id: string;
  alertType: SmartAlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  recommendation: string;
  relatedEntityId: string;
  isResolved: boolean;
  resolvedBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

/* =========================================================================
   COMPUTED / DERIVED VIEW MODELS (Never stored on public Product docs!)
   ========================================================================= */

export interface ComputedRecipeLine {
  item: RecipeItemDoc;
  ingredient: IngredientDoc | null;
  unitCostInUsageUnit: number;
  baseIngredientCost: number;
  adjustedIngredientCost: number;
  wasteImpactAmount: number;
  isMissingIngredient: boolean;
}

export interface PriceTierRecommendation {
  tier: 'economy' | 'standard' | 'premium';
  labelTh: string;
  targetFoodCostPct: number;
  suggestedPrice: number;
  grossMargin: number;
  grossMarginPct: number;
  deltaFromCurrentPrice: number;
}

export interface ComputedRecipeAnalysis {
  recipe: RecipeDoc;
  lines: ComputedRecipeLine[];
  ingredientsBaseTotal: number;
  ingredientsAdjustedTotal: number;
  wasteTotalImpact: number;
  packagingCost: number;
  overheadCost: number;
  totalRecipeCost: number;
  currentSellingPrice: number;
  grossMargin: number;
  foodCostPct: number;
  grossMarginPct: number;
  recommendedPriceAtTarget: number;
  tiers: PriceTierRecommendation[];
  isLossMaking: boolean;
  isOverTargetFoodCost: boolean;
  hasIncompleteData: boolean;
}

export interface ComputedBudgetStatus {
  budget: BudgetDoc;
  actualSpent: number;
  remaining: number;
  usedPercent: number;
  overBudgetAmount: number;
  alertLevel: 'ok' | 'warning_80' | 'high_90' | 'exceeded_100';
}

export interface LiveSmartAlert {
  id: string;
  alertType: SmartAlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  recommendation: string;
  relatedEntityId: string;
  source: 'live_rule' | 'saved';
  isResolved?: boolean;
}
