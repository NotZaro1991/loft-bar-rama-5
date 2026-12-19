import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, logFirestoreError, OperationType } from '../firebase';
import {
  BudgetDoc,
  ComputedBudgetStatus,
  ComputedRecipeAnalysis,
  ExpenseDoc,
  IngredientDoc,
  IngredientPriceHistoryDoc,
  LiveSmartAlert,
  PurchaseDoc,
  RecipeDoc,
  RecipeItemDoc,
  SaleDoc,
  SmartAlertDoc,
  SupplierDoc,
} from '../types/costing';
import {
  computeBudgetStatuses,
  computeRecipeAnalysis,
  generateLiveSmartAlerts,
} from '../utils/costCalculations';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';

interface CostingContextValue {
  suppliers: SupplierDoc[];
  ingredients: IngredientDoc[];
  priceHistory: IngredientPriceHistoryDoc[];
  recipes: RecipeDoc[];
  recipeItems: RecipeItemDoc[];
  budgets: BudgetDoc[];
  purchases: PurchaseDoc[];
  sales: SaleDoc[];
  expenses: ExpenseDoc[];
  savedAlerts: SmartAlertDoc[];
  ingredientMap: Map<string, IngredientDoc>;
  recipeAnalyses: ComputedRecipeAnalysis[];
  recipeAnalysisByProductId: Map<string, ComputedRecipeAnalysis>;
  budgetStatuses: ComputedBudgetStatus[];
  liveAlerts: LiveSmartAlert[];
}

const CostingContext = createContext<CostingContextValue | undefined>(undefined);

export function CostingProvider({ children }: { children: React.ReactNode }) {
  const { authReady, isAuthorizedStaff, isManagerOrAbove, firebaseUser } = useAuth();
  const { products } = useCatalog();

  const [suppliers, setSuppliers] = useState<SupplierDoc[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDoc[]>([]);
  const [priceHistory, setPriceHistory] = useState<IngredientPriceHistoryDoc[]>([]);
  const [recipes, setRecipes] = useState<RecipeDoc[]>([]);
  const [recipeItems, setRecipeItems] = useState<RecipeItemDoc[]>([]);
  const [budgets, setBudgets] = useState<BudgetDoc[]>([]);
  const [purchases, setPurchases] = useState<PurchaseDoc[]>([]);
  const [sales, setSales] = useState<SaleDoc[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDoc[]>([]);
  const [savedAlerts, setSavedAlerts] = useState<SmartAlertDoc[]>([]);

  // Strictly Manager / Admin / Owner collections (NEVER fetched for Public or Staff!)
  useEffect(() => {
    if (!authReady || !isManagerOrAbove) {
      setSuppliers([]);
      setIngredients([]);
      setPriceHistory([]);
      setRecipes([]);
      setRecipeItems([]);
      setBudgets([]);
      setPurchases([]);
      setExpenses([]);
      setSavedAlerts([]);
      return;
    }

    const unsubs = [
      onSnapshot(
        query(collection(db, 'suppliers'), limit(150)),
        (snap) => setSuppliers(snap.docs.map((d) => d.data() as SupplierDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'suppliers')
      ),
      onSnapshot(
        query(collection(db, 'ingredients'), limit(400)),
        (snap) =>
          setIngredients(
            snap.docs
              .map((d) => d.data() as IngredientDoc)
              .sort((a, b) => a.name.localeCompare(b.name, 'th'))
          ),
        (err) => logFirestoreError(err, OperationType.LIST, 'ingredients')
      ),
      onSnapshot(
        query(collection(db, 'ingredient_price_history'), orderBy('createdAt', 'desc'), limit(120)),
        (snap) => setPriceHistory(snap.docs.map((d) => d.data() as IngredientPriceHistoryDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'ingredient_price_history')
      ),
      onSnapshot(
        query(collection(db, 'recipes'), limit(300)),
        (snap) => setRecipes(snap.docs.map((d) => d.data() as RecipeDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'recipes')
      ),
      onSnapshot(
        query(collection(db, 'recipe_items'), limit(1200)),
        (snap) => setRecipeItems(snap.docs.map((d) => d.data() as RecipeItemDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'recipe_items')
      ),
      onSnapshot(
        query(collection(db, 'budgets'), limit(100)),
        (snap) => setBudgets(snap.docs.map((d) => d.data() as BudgetDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'budgets')
      ),
      onSnapshot(
        query(collection(db, 'purchases'), limit(300)),
        (snap) =>
          setPurchases(
            snap.docs
              .map((d) => d.data() as PurchaseDoc)
              .sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate))
          ),
        (err) => logFirestoreError(err, OperationType.LIST, 'purchases')
      ),
      onSnapshot(
        query(collection(db, 'expenses'), limit(300)),
        (snap) =>
          setExpenses(
            snap.docs
              .map((d) => d.data() as ExpenseDoc)
              .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate))
          ),
        (err) => logFirestoreError(err, OperationType.LIST, 'expenses')
      ),
      onSnapshot(
        query(collection(db, 'alerts'), limit(150)),
        (snap) => setSavedAlerts(snap.docs.map((d) => d.data() as SmartAlertDoc)),
        (err) => logFirestoreError(err, OperationType.LIST, 'alerts')
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isManagerOrAbove]);

  // Sales listener: Manager+ sees all sales; Staff sees only their own recorded sales
  useEffect(() => {
    if (!authReady || !isAuthorizedStaff || !firebaseUser) {
      setSales([]);
      return;
    }

    const q = isManagerOrAbove
      ? query(collection(db, 'sales'), limit(500))
      : query(collection(db, 'sales'), where('recordedBy', '==', firebaseUser.uid), limit(150));

    const unsub = onSnapshot(
      q,
      (snap) =>
        setSales(
          snap.docs
            .map((d) => d.data() as SaleDoc)
            .sort((a, b) => b.saleDate.localeCompare(a.saleDate))
        ),
      (err) => logFirestoreError(err, OperationType.LIST, 'sales')
    );

    return unsub;
  }, [authReady, isAuthorizedStaff, isManagerOrAbove, firebaseUser]);

  const ingredientMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const productPriceMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const effectivePrice =
        p.specialPrice !== null && p.specialPrice > 0 ? p.specialPrice : p.regularPrice;
      map.set(p.id, effectivePrice);
    }
    return map;
  }, [products]);

  const itemsByRecipeId = useMemo(() => {
    const map = new Map<string, RecipeItemDoc[]>();
    for (const item of recipeItems) {
      const list = map.get(item.recipeId) ?? [];
      list.push(item);
      map.set(item.recipeId, list);
    }
    return map;
  }, [recipeItems]);

  const recipeAnalyses = useMemo(() => {
    return recipes.map((recipe) => {
      const items = itemsByRecipeId.get(recipe.id) ?? [];
      const sellingPrice = productPriceMap.get(recipe.productId) ?? 0;
      return computeRecipeAnalysis(recipe, items, ingredientMap, sellingPrice);
    });
  }, [recipes, itemsByRecipeId, ingredientMap, productPriceMap]);

  const recipeAnalysisByProductId = useMemo(
    () => new Map(recipeAnalyses.map((a) => [a.recipe.productId, a])),
    [recipeAnalyses]
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(budgets, purchases, expenses),
    [budgets, purchases, expenses]
  );

  const liveAlerts = useMemo(
    () => generateLiveSmartAlerts(ingredients, priceHistory, recipeAnalyses, budgetStatuses),
    [ingredients, priceHistory, recipeAnalyses, budgetStatuses]
  );

  const value = useMemo<CostingContextValue>(
    () => ({
      suppliers,
      ingredients,
      priceHistory,
      recipes,
      recipeItems,
      budgets,
      purchases,
      sales,
      expenses,
      savedAlerts,
      ingredientMap,
      recipeAnalyses,
      recipeAnalysisByProductId,
      budgetStatuses,
      liveAlerts,
    }),
    [
      suppliers,
      ingredients,
      priceHistory,
      recipes,
      recipeItems,
      budgets,
      purchases,
      sales,
      expenses,
      savedAlerts,
      ingredientMap,
      recipeAnalyses,
      recipeAnalysisByProductId,
      budgetStatuses,
      liveAlerts,
    ]
  );

  return <CostingContext.Provider value={value}>{children}</CostingContext.Provider>;
}

export function useCosting(): CostingContextValue {
  const ctx = useContext(CostingContext);
  if (!ctx) {
    throw new Error('useCosting must be used within a CostingProvider');
  }
  return ctx;
}
