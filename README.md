# LOFT BAR RAMA 5 – Website & Smart Menu Cost & Budget System

Full-stack restaurant & nightlife website, catalog CMS, and **Smart Menu Cost & Budget System** for **LOFT BAR Rama 5** (67 Nakhon In Road, Talat Khwan, Mueang Nonthaburi, Nonthaburi 11000, Thailand · Daily 18:00–00:00).

## Core Architecture

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide Icons
- **Backend & Persistence**: Firebase Authentication + Cloud Firestore (with strict Eight-Pillar `firestore.rules`)
- **Design System**: Premium Dark Luxury + Neon Spark (`#080B14`, `#141A27`, `#35E8FF`, `#A56BFF`, `#F4C76A`, `#35D99A`, `#FF5577`), `Prompt` Thai typography, CSS `clamp()` responsive scaling, Desktop Sidebar + Mobile Bottom Navigation.

## Key Modules

1. **Public Customer Website (`/`, `/menu`, `/budget`)**:
   - Real-time synced 18-category / 214-item LOFT BAR Rama 5 menu (THB), customer party budget estimator, and venue information.
   - **Strict Data Isolation**: Public `products` documents NEVER contain internal recipe formulas, raw material costs, supplier prices, or profit margins.
2. **RBAC Authentication (`/admin`)**:
   - **OWNER**: Full system control, user/role assignment, global settings, soft-delete restore & permanent delete.
   - **ADMIN**: Full catalog, cost, recipe, budget, and analytics management.
   - **MANAGER**: Manages menus, ingredients, suppliers, recipes, budgets, purchases, sales, expenses, alerts, and reports.
   - **STAFF**: Views menus, toggles permitted stock availability, and records permitted daily sales — **blocked at Firestore rules level** from accessing internal costs, recipes, budgets, or profit reports.
3. **Ingredient & Supplier Management**:
   - Auto unit conversion (`kg`↔`g`, `L`↔`ml`, `piece`, `pack`, `bottle`), net usable quantity, standard cost per unit, and immutable `ingredient_price_history` audit trail.
4. **Recipe Cost Calculator & Smart Selling Price**:
   - Unlimited recipes linked to menu items with live recalculation when ingredient prices change.
   - Explicit toggle between **Yield Method** (`Cost / (1 - Waste%)`) and **Waste Factor Method** (`Cost × (1 + Waste%)`) to guarantee zero double-counting of waste.
   - 3-tier selling price comparison (**Economy / Standard / Premium**) with configurable Target Food Cost % and explicit opt-in price apply.
5. **Budget Management & Alerts**:
   - Daily, Weekly, Monthly, Ingredient, Food Category, and Beverage budgets comparing Planned vs Actual (`purchases` + `expenses`) with automated **80% / 90% / 100%** warnings.
6. **Profit Analytics Dashboard**:
   - Explicitly separates **Total Sales**, **Ingredient Cost (COGS)**, **Gross Profit**, **Operating Expenses (OpEx)**, and **Net Profit** with interactive Recharts graphs, date filters, and CSV export.

## Firestore Collections

- Public Catalog: `categories`, `products`, `promotions`, `product_images`, `system_settings`
- Internal Costing & Operations (Manager/Admin/Owner): `suppliers`, `ingredients`, `ingredient_price_history`, `recipes`, `recipe_items`, `budgets`, `purchases`, `expenses`, `alerts`
- Sales & Governance: `sales` (Manager+ full / Staff own entries), `users` (Admin/Owner), `activity_logs` (immutable audit trail)

## Local Development & Verification

```bash
npm install
npm run lint        # TypeScript check (tsc --noEmit)
npx eslint firestore.rules
npm run build       # Production Vite bundle
```

## Security Notice

Before scaling to broad production usage, review and further tailor `firestore.rules` (especially role assignment workflows, Firebase App Check, and custom claims if migrating beyond Firestore user-doc RBAC).
