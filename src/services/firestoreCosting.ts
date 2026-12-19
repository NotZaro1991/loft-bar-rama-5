import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { buildSampleCostingDataset } from '../data/sampleCostingData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AuditEntityType } from '../types/catalog';
import {
  AlertSeverity,
  BudgetDoc,
  BudgetScope,
  CostingMethod,
  ExpenseCategory,
  ExpenseDoc,
  IngredientCategory,
  IngredientDoc,
  PurchaseDoc,
  PurchaseUnit,
  RecipeDoc,
  RecipeItemDoc,
  SaleDoc,
  SmartAlertDoc,
  SmartAlertType,
  SupplierDoc,
  UsageUnit,
} from '../types/costing';
import { computeStandardCostPerUnit, roundCurrency } from '../utils/costCalculations';
import { ActorInfo } from './firestoreCatalog';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

async function writeCostAuditLog(
  actor: ActorInfo,
  action: string,
  entityType: AuditEntityType,
  entityId: string,
  entityName: string,
  oldValue: unknown,
  newValue: unknown
): Promise<void> {
  const logId = makeSafeId('log');
  const ref = doc(db, 'activity_logs', logId);
  const serialize = (val: unknown): string => {
    if (val === undefined || val === null) return '-';
    if (typeof val === 'string') return val.slice(0, 1900);
    return JSON.stringify(val).slice(0, 1900);
  };
  try {
    await setDoc(ref, {
      id: logId,
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.displayName.slice(0, 120) || actor.email || 'User',
      actorRole: actor.role,
      action: action.slice(0, 64),
      entityType,
      entityId: entityId.slice(0, 128),
      entityName: entityName.slice(0, 200),
      oldValue: serialize(oldValue),
      newValue: serialize(newValue),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activity_logs/${logId}`);
  }
}

/* =========================================================================
   SUPPLIERS
   ========================================================================= */

export interface SupplierInput {
  name: string;
  contactName: string;
  phone: string;
  notes: string;
  isActive: boolean;
}

export async function createSupplier(actor: ActorInfo, input: SupplierInput): Promise<string> {
  const id = makeSafeId('sup');
  const payload = {
    id,
    name: input.name.trim().slice(0, 160),
    contactName: input.contactName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 40),
    notes: input.notes.trim().slice(0, 500),
    isActive: input.isActive,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };
  try {
    await setDoc(doc(db, 'suppliers', id), payload);
    await writeCostAuditLog(actor, 'CREATE_SUPPLIER', 'supplier', id, payload.name, null, payload.name);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `suppliers/${id}`);
  }
}

export async function deleteSupplier(actor: ActorInfo, supplier: SupplierDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'suppliers', supplier.id));
    await writeCostAuditLog(
      actor,
      'DELETE_SUPPLIER',
      'supplier',
      supplier.id,
      supplier.name,
      supplier.name,
      'deleted'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `suppliers/${supplier.id}`);
  }
}

/* =========================================================================
   INGREDIENTS + AUTOMATIC PRICE HISTORY LOGGING
   ========================================================================= */

export interface IngredientInput {
  name: string;
  category: IngredientCategory;
  purchasePrice: number;
  purchaseQty: number;
  purchaseUnit: PurchaseUnit;
  netUsableQty: number;
  usageUnit: UsageUnit;
  supplierId: string;
  supplierName: string;
  notes: string;
  isActive: boolean;
  priceChangeReason?: string;
}

export async function createIngredient(actor: ActorInfo, input: IngredientInput): Promise<string> {
  const id = makeSafeId('ing');
  const standardCostPerUnit = computeStandardCostPerUnit(input.purchasePrice, input.netUsableQty);
  const payload = {
    id,
    name: input.name.trim().slice(0, 160),
    category: input.category,
    purchasePrice: Math.max(0, Number(input.purchasePrice) || 0),
    purchaseQty: Math.max(0.0001, Number(input.purchaseQty) || 1),
    purchaseUnit: input.purchaseUnit,
    netUsableQty: Math.max(0.0001, Number(input.netUsableQty) || 1),
    usageUnit: input.usageUnit,
    standardCostPerUnit,
    supplierId: input.supplierId.trim().slice(0, 128),
    supplierName: input.supplierName.trim().slice(0, 160),
    notes: input.notes.trim().slice(0, 500),
    isActive: input.isActive,
    lastPriceUpdatedAt: todayIso(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };

  try {
    await setDoc(doc(db, 'ingredients', id), payload);
    await writeCostAuditLog(
      actor,
      'CREATE_INGREDIENT',
      'ingredient',
      id,
      payload.name,
      null,
      { price: payload.purchasePrice, costPerUnit: standardCostPerUnit, unit: payload.usageUnit }
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ingredients/${id}`);
  }
}

export async function updateIngredient(
  actor: ActorInfo,
  existing: IngredientDoc,
  input: IngredientInput
): Promise<void> {
  const newPrice = Math.max(0, Number(input.purchasePrice) || 0);
  const newNetQty = Math.max(0.0001, Number(input.netUsableQty) || 1);
  const newStandardCost = computeStandardCostPerUnit(newPrice, newNetQty);
  const priceChanged =
    Math.abs(newPrice - existing.purchasePrice) > 0.0001 ||
    Math.abs(newStandardCost - existing.standardCostPerUnit) > 0.000001;

  const updatePayload = {
    name: input.name.trim().slice(0, 160),
    category: input.category,
    purchasePrice: newPrice,
    purchaseQty: Math.max(0.0001, Number(input.purchaseQty) || 1),
    purchaseUnit: input.purchaseUnit,
    netUsableQty: newNetQty,
    usageUnit: input.usageUnit,
    standardCostPerUnit: newStandardCost,
    supplierId: input.supplierId.trim().slice(0, 128),
    supplierName: input.supplierName.trim().slice(0, 160),
    notes: input.notes.trim().slice(0, 500),
    isActive: input.isActive,
    lastPriceUpdatedAt: priceChanged ? todayIso() : existing.lastPriceUpdatedAt || todayIso(),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };

  try {
    await updateDoc(doc(db, 'ingredients', existing.id), updatePayload);

    if (priceChanged) {
      const histId = makeSafeId('ph');
      const changePct =
        existing.standardCostPerUnit > 0
          ? roundCurrency(
              ((newStandardCost - existing.standardCostPerUnit) / existing.standardCostPerUnit) * 100,
              2
            )
          : 0;
      await setDoc(doc(db, 'ingredient_price_history', histId), {
        id: histId,
        ingredientId: existing.id,
        ingredientName: updatePayload.name,
        oldPurchasePrice: existing.purchasePrice,
        newPurchasePrice: newPrice,
        oldCostPerUnit: existing.standardCostPerUnit,
        newCostPerUnit: newStandardCost,
        changePercent: changePct,
        reason: (input.priceChangeReason || 'ปรับราคาวัตถุดิบตามตลาด').trim().slice(0, 300),
        changedBy: actor.uid,
        changedByName: actor.displayName.slice(0, 120) || actor.email || 'User',
        createdAt: serverTimestamp(),
      });
    }

    await writeCostAuditLog(
      actor,
      priceChanged ? 'UPDATE_INGREDIENT_PRICE' : 'UPDATE_INGREDIENT',
      'ingredient',
      existing.id,
      updatePayload.name,
      { price: existing.purchasePrice, unitCost: existing.standardCostPerUnit },
      { price: newPrice, unitCost: newStandardCost }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ingredients/${existing.id}`);
  }
}

export async function deleteIngredient(actor: ActorInfo, ing: IngredientDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ingredients', ing.id));
    await writeCostAuditLog(
      actor,
      'DELETE_INGREDIENT',
      'ingredient',
      ing.id,
      ing.name,
      ing.purchasePrice,
      'deleted'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ingredients/${ing.id}`);
  }
}

/* =========================================================================
   RECIPES & RECIPE ITEMS
   ========================================================================= */

export interface RecipeInput {
  productId: string;
  productName: string;
  categoryId: string;
  costingMethod: CostingMethod;
  packagingCost: number;
  overheadCost: number;
  targetFoodCostPct: number;
  notes: string;
  isActive: boolean;
}

export async function saveRecipeHeader(
  actor: ActorInfo,
  input: RecipeInput,
  existing?: RecipeDoc
): Promise<string> {
  const id = existing ? existing.id : makeSafeId('rcp');
  try {
    if (existing) {
      await updateDoc(doc(db, 'recipes', id), {
        productId: input.productId,
        productName: input.productName.trim().slice(0, 160),
        categoryId: input.categoryId.slice(0, 128),
        costingMethod: input.costingMethod,
        packagingCost: Math.max(0, Number(input.packagingCost) || 0),
        overheadCost: Math.max(0, Number(input.overheadCost) || 0),
        targetFoodCostPct: Math.min(Math.max(Number(input.targetFoodCostPct) || 30, 5), 95),
        notes: input.notes.trim().slice(0, 500),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    } else {
      await setDoc(doc(db, 'recipes', id), {
        id,
        productId: input.productId,
        productName: input.productName.trim().slice(0, 160),
        categoryId: input.categoryId.slice(0, 128),
        costingMethod: input.costingMethod,
        packagingCost: Math.max(0, Number(input.packagingCost) || 0),
        overheadCost: Math.max(0, Number(input.overheadCost) || 0),
        targetFoodCostPct: Math.min(Math.max(Number(input.targetFoodCostPct) || 30, 5), 95),
        notes: input.notes.trim().slice(0, 500),
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }
    await writeCostAuditLog(
      actor,
      existing ? 'UPDATE_RECIPE' : 'CREATE_RECIPE',
      'recipe',
      id,
      input.productName,
      existing ? { method: existing.costingMethod, target: existing.targetFoodCostPct } : null,
      { method: input.costingMethod, target: input.targetFoodCostPct, pkg: input.packagingCost, ovh: input.overheadCost }
    );
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      `recipes/${id}`
    );
  }
}

export async function deleteRecipeWithItems(
  actor: ActorInfo,
  recipe: RecipeDoc,
  items: RecipeItemDoc[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.delete(doc(db, 'recipe_items', item.id));
    }
    batch.delete(doc(db, 'recipes', recipe.id));
    await batch.commit();
    await writeCostAuditLog(
      actor,
      'DELETE_RECIPE',
      'recipe',
      recipe.id,
      recipe.productName,
      recipe.productId,
      'deleted'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `recipes/${recipe.id}`);
  }
}

export interface RecipeItemInput {
  recipeId: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: UsageUnit;
  wastePercent: number;
  notes: string;
}

export async function addRecipeItem(actor: ActorInfo, input: RecipeItemInput): Promise<string> {
  const id = makeSafeId('ri');
  try {
    await setDoc(doc(db, 'recipe_items', id), {
      id,
      recipeId: input.recipeId,
      ingredientId: input.ingredientId,
      ingredientName: input.ingredientName.trim().slice(0, 160),
      quantity: Math.max(0.0001, Number(input.quantity) || 1),
      unit: input.unit,
      wastePercent: Math.min(Math.max(Number(input.wastePercent) || 0, 0), 94),
      notes: input.notes.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `recipe_items/${id}`);
  }
}

export async function updateRecipeItem(
  actor: ActorInfo,
  item: RecipeItemDoc,
  patch: Partial<Pick<RecipeItemDoc, 'quantity' | 'unit' | 'wastePercent' | 'notes'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'recipe_items', item.id), {
      ingredientId: item.ingredientId,
      ingredientName: item.ingredientName,
      quantity: Math.max(0.0001, Number(patch.quantity ?? item.quantity) || 1),
      unit: patch.unit ?? item.unit,
      wastePercent: Math.min(Math.max(Number(patch.wastePercent ?? item.wastePercent) || 0, 0), 94),
      notes: (patch.notes ?? item.notes).trim().slice(0, 300),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `recipe_items/${item.id}`);
  }
}

export async function deleteRecipeItem(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'recipe_items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `recipe_items/${itemId}`);
  }
}

/* =========================================================================
   BUDGETS, PURCHASES, SALES, EXPENSES, ALERTS
   ========================================================================= */

export interface BudgetInput {
  name: string;
  scope: BudgetScope;
  categoryTag: string;
  periodStart: string;
  periodEnd: string;
  plannedAmount: number;
  alertThreshold1?: number;
  alertThreshold2?: number;
  alertThreshold3?: number;
  notes: string;
  isActive: boolean;
}

export async function saveBudget(
  actor: ActorInfo,
  input: BudgetInput,
  existing?: BudgetDoc
): Promise<string> {
  const id = existing ? existing.id : makeSafeId('bud');
  const common = {
    name: input.name.trim().slice(0, 160),
    scope: input.scope,
    categoryTag: input.categoryTag.trim().slice(0, 80),
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    plannedAmount: Math.max(1, Number(input.plannedAmount) || 1),
    alertThreshold1: input.alertThreshold1 ?? 80,
    alertThreshold2: input.alertThreshold2 ?? 90,
    alertThreshold3: input.alertThreshold3 ?? 100,
    notes: input.notes.trim().slice(0, 500),
    isActive: input.isActive,
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };
  try {
    if (existing) {
      await updateDoc(doc(db, 'budgets', id), common);
    } else {
      await setDoc(doc(db, 'budgets', id), {
        id,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
    await writeCostAuditLog(
      actor,
      existing ? 'UPDATE_BUDGET' : 'CREATE_BUDGET',
      'budget',
      id,
      common.name,
      existing?.plannedAmount ?? null,
      common.plannedAmount
    );
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      `budgets/${id}`
    );
  }
}

export async function deleteBudget(actor: ActorInfo, budget: BudgetDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'budgets', budget.id));
    await writeCostAuditLog(actor, 'DELETE_BUDGET', 'budget', budget.id, budget.name, budget.plannedAmount, 'deleted');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `budgets/${budget.id}`);
  }
}

export interface PurchaseInput {
  ingredientId: string;
  ingredientName: string;
  supplierId: string;
  supplierName: string;
  budgetScope: BudgetScope;
  categoryTag: string;
  quantity: number;
  unit: PurchaseUnit;
  totalAmount: number;
  purchaseDate: string;
  invoiceRef: string;
  notes: string;
}

export async function createPurchase(actor: ActorInfo, input: PurchaseInput): Promise<string> {
  const id = makeSafeId('pur');
  const payload = {
    id,
    ingredientId: input.ingredientId.slice(0, 128),
    ingredientName: input.ingredientName.trim().slice(0, 160),
    supplierId: input.supplierId.slice(0, 128),
    supplierName: input.supplierName.trim().slice(0, 160),
    budgetScope: input.budgetScope,
    categoryTag: input.categoryTag.trim().slice(0, 80),
    quantity: Math.max(0.0001, Number(input.quantity) || 1),
    unit: input.unit,
    totalAmount: Math.max(0, Number(input.totalAmount) || 0),
    purchaseDate: input.purchaseDate || todayIso(),
    invoiceRef: input.invoiceRef.trim().slice(0, 80),
    notes: input.notes.trim().slice(0, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };
  try {
    await setDoc(doc(db, 'purchases', id), payload);
    await writeCostAuditLog(actor, 'RECORD_PURCHASE', 'purchase', id, payload.ingredientName, null, payload.totalAmount);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `purchases/${id}`);
  }
}

export async function deletePurchase(actor: ActorInfo, purchase: PurchaseDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'purchases', purchase.id));
    await writeCostAuditLog(actor, 'DELETE_PURCHASE', 'purchase', purchase.id, purchase.ingredientName, purchase.totalAmount, 'deleted');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `purchases/${purchase.id}`);
  }
}

export interface SaleInput {
  productId: string;
  productName: string;
  categoryId: string;
  quantitySold: number;
  unitSellingPrice: number;
  unitCostSnapshot: number;
  saleDate: string;
  channel: 'dine_in' | 'takeaway' | 'event' | 'other';
  notes: string;
}

export async function createSale(actor: ActorInfo, input: SaleInput): Promise<string> {
  const id = makeSafeId('sale');
  const qty = Math.max(1, Number(input.quantitySold) || 1);
  const unitPrice = Math.max(0, Number(input.unitSellingPrice) || 0);
  const unitCost = Math.max(0, Number(input.unitCostSnapshot) || 0);
  const payload = {
    id,
    productId: input.productId,
    productName: input.productName.trim().slice(0, 160),
    categoryId: input.categoryId.slice(0, 128),
    quantitySold: qty,
    unitSellingPrice: unitPrice,
    totalRevenue: roundCurrency(qty * unitPrice, 2),
    unitCostSnapshot: roundCurrency(unitCost, 2),
    totalCostSnapshot: roundCurrency(qty * unitCost, 2),
    saleDate: input.saleDate || todayIso(),
    channel: input.channel,
    notes: input.notes.trim().slice(0, 400),
    recordedBy: actor.uid,
    recordedByName: actor.displayName.slice(0, 120) || actor.email || 'Staff',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'sales', id), payload);
    await writeCostAuditLog(
      actor,
      'RECORD_SALE',
      'sale',
      id,
      payload.productName,
      null,
      { qty, revenue: payload.totalRevenue }
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sales/${id}`);
  }
}

export async function deleteSale(actor: ActorInfo, sale: SaleDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'sales', sale.id));
    await writeCostAuditLog(actor, 'DELETE_SALE', 'sale', sale.id, sale.productName, sale.totalRevenue, 'deleted');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sales/${sale.id}`);
  }
}

export interface ExpenseInput {
  title: string;
  category: ExpenseCategory;
  budgetScope: BudgetScope;
  amount: number;
  expenseDate: string;
  notes: string;
}

export async function createExpense(actor: ActorInfo, input: ExpenseInput): Promise<string> {
  const id = makeSafeId('exp');
  const payload = {
    id,
    title: input.title.trim().slice(0, 160),
    category: input.category,
    budgetScope: input.budgetScope,
    amount: Math.max(0, Number(input.amount) || 0),
    expenseDate: input.expenseDate || todayIso(),
    notes: input.notes.trim().slice(0, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };
  try {
    await setDoc(doc(db, 'expenses', id), payload);
    await writeCostAuditLog(actor, 'RECORD_EXPENSE', 'expense', id, payload.title, null, payload.amount);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `expenses/${id}`);
  }
}

export async function deleteExpense(actor: ActorInfo, expense: ExpenseDoc): Promise<void> {
  try {
    await deleteDoc(doc(db, 'expenses', expense.id));
    await writeCostAuditLog(actor, 'DELETE_EXPENSE', 'expense', expense.id, expense.title, expense.amount, 'deleted');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `expenses/${expense.id}`);
  }
}

export async function saveTrackedAlert(
  actor: ActorInfo,
  input: {
    alertType: SmartAlertType;
    severity: AlertSeverity;
    title: string;
    message: string;
    recommendation: string;
    relatedEntityId: string;
  }
): Promise<string> {
  const id = makeSafeId('alt');
  try {
    await setDoc(doc(db, 'alerts', id), {
      id,
      alertType: input.alertType,
      severity: input.severity,
      title: input.title.slice(0, 180),
      message: input.message.slice(0, 600),
      recommendation: input.recommendation.slice(0, 600),
      relatedEntityId: input.relatedEntityId.slice(0, 128),
      isResolved: false,
      resolvedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `alerts/${id}`);
  }
}

export async function toggleResolveAlert(
  actor: ActorInfo,
  alert: SmartAlertDoc
): Promise<void> {
  try {
    const nextResolved = !alert.isResolved;
    await updateDoc(doc(db, 'alerts', alert.id), {
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      recommendation: alert.recommendation,
      isResolved: nextResolved,
      resolvedBy: nextResolved ? actor.displayName.slice(0, 128) : '',
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `alerts/${alert.id}`);
  }
}

/* =========================================================================
   EXPLICIT USER-TRIGGERED SAMPLE COSTING DATASET SEEDER
   ========================================================================= */

export async function seedSampleCostingData(
  actor: ActorInfo
): Promise<{
  suppliers: number;
  ingredients: number;
  recipes: number;
  budgets: number;
  purchases: number;
  sales: number;
  expenses: number;
}> {
  const ds = buildSampleCostingDataset();
  const today = todayIso();

  try {
    const batch = writeBatch(db);

    for (const s of ds.suppliers) {
      batch.set(doc(db, 'suppliers', s.id), {
        ...s,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    for (const ing of ds.ingredients) {
      batch.set(doc(db, 'ingredients', ing.id), {
        ...ing,
        standardCostPerUnit: computeStandardCostPerUnit(ing.purchasePrice, ing.netUsableQty),
        isActive: true,
        lastPriceUpdatedAt: today,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    for (const r of ds.recipes) {
      batch.set(doc(db, 'recipes', r.id), {
        id: r.id,
        productId: r.productId,
        productName: r.productName,
        categoryId: r.categoryId,
        costingMethod: r.costingMethod,
        packagingCost: r.packagingCost,
        overheadCost: r.overheadCost,
        targetFoodCostPct: r.targetFoodCostPct,
        notes: r.notes,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });

      for (const item of r.items) {
        batch.set(doc(db, 'recipe_items', item.id), {
          id: item.id,
          recipeId: r.id,
          ingredientId: item.ingredientId,
          ingredientName: item.ingredientName,
          quantity: item.quantity,
          unit: item.unit,
          wastePercent: item.wastePercent,
          notes: item.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
        });
      }
    }

    for (const b of ds.budgets) {
      batch.set(doc(db, 'budgets', b.id), {
        ...b,
        alertThreshold1: 80,
        alertThreshold2: 90,
        alertThreshold3: 100,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    for (const p of ds.purchases) {
      batch.set(doc(db, 'purchases', p.id), {
        ...p,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    for (const s of ds.sales) {
      batch.set(doc(db, 'sales', s.id), {
        ...s,
        totalRevenue: roundCurrency(s.quantitySold * s.unitSellingPrice, 2),
        totalCostSnapshot: roundCurrency(s.quantitySold * s.unitCostSnapshot, 2),
        recordedBy: actor.uid,
        recordedByName: actor.displayName.slice(0, 120) || actor.email || 'Admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const e of ds.expenses) {
      batch.set(doc(db, 'expenses', e.id), {
        ...e,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: actor.uid,
      });
    }

    await batch.commit();

    await writeCostAuditLog(
      actor,
      'SEED_SAMPLE_COSTING',
      'import',
      'sample-costing-dataset',
      'LOFT BAR Sample Costing & Budget Dataset',
      null,
      {
        suppliers: ds.suppliers.length,
        ingredients: ds.ingredients.length,
        recipes: ds.recipes.length,
        budgets: ds.budgets.length,
        purchases: ds.purchases.length,
        sales: ds.sales.length,
        expenses: ds.expenses.length,
      }
    );

    return {
      suppliers: ds.suppliers.length,
      ingredients: ds.ingredients.length,
      recipes: ds.recipes.length,
      budgets: ds.budgets.length,
      purchases: ds.purchases.length,
      sales: ds.sales.length,
      expenses: ds.expenses.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'costing_seed_batch');
  }
}
