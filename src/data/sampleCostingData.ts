import {
  BudgetScope,
  CostingMethod,
  ExpenseCategory,
  IngredientCategory,
  PurchaseUnit,
  UsageUnit,
} from '../types/costing';

function formatIsoDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export interface SampleSupplierSeed {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  notes: string;
}

export interface SampleIngredientSeed {
  id: string;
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
}

export interface SampleRecipeSeed {
  id: string;
  productId: string;
  productName: string;
  categoryId: string;
  costingMethod: CostingMethod;
  packagingCost: number;
  overheadCost: number;
  targetFoodCostPct: number;
  notes: string;
  items: Array<{
    id: string;
    ingredientId: string;
    ingredientName: string;
    quantity: number;
    unit: UsageUnit;
    wastePercent: number;
    notes: string;
  }>;
}

export interface SampleBudgetSeed {
  id: string;
  name: string;
  scope: BudgetScope;
  categoryTag: string;
  periodStart: string;
  periodEnd: string;
  plannedAmount: number;
  notes: string;
}

export interface SamplePurchaseSeed {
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
  purchaseDate: string;
  invoiceRef: string;
  notes: string;
}

export interface SampleSaleSeed {
  id: string;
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

export interface SampleExpenseSeed {
  id: string;
  title: string;
  category: ExpenseCategory;
  budgetScope: BudgetScope;
  amount: number;
  expenseDate: string;
  notes: string;
}

export function buildSampleCostingDataset() {
  const monthStart = `${new Date().toISOString().slice(0, 7)}-01`;
  const monthEnd = `${new Date().toISOString().slice(0, 7)}-31`;
  const weekStart = formatIsoDateOffset(6);
  const today = formatIsoDateOffset(0);

  const suppliers: SampleSupplierSeed[] = [
    {
      id: 'sup-makro-r5',
      name: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      contactName: 'ฝ่ายขายส่งอาหารสด',
      phone: '02-000-1122',
      notes: 'วัตถุดิบหลัก เนื้อสัตว์ ซอส น้ำมันพืช และบรรจุภัณฑ์',
    },
    {
      id: 'sup-seafood-mahachai',
      name: 'มหาชัยซีฟู้ดส่งตรง',
      contactName: 'คุณต้น',
      phone: '081-223-4455',
      notes: 'กุ้งขาว หมึกกล้วย ปลากะพง ส่งรอบ 14:00 น. ทุกวัน',
    },
    {
      id: 'sup-fresh-market',
      name: 'ตลาดสดพระราม 5 (ผักและสมุนไพร)',
      contactName: 'เจ๊นก',
      phone: '089-554-8899',
      notes: 'มะนาว พริกขี้หนู กระเทียม ใบโหระพา ตะไคร้',
    },
    {
      id: 'sup-bev-dist',
      name: 'นนทบุรี เบฟเวอเรจ ดิสทริบิวเตอร์',
      contactName: 'คุณบอย',
      phone: '02-991-7788',
      notes: 'มิกเซอร์ โซดา น้ำแข็ง และเครื่องดื่มประจำร้าน',
    },
  ];

  const ingredients: SampleIngredientSeed[] = [
    {
      id: 'ing-pork-neck',
      name: 'สันคอหมูอนามัย',
      category: 'meat',
      purchasePrice: 220,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      notes: 'ใช้สำหรับคอหมูย่างและยำคอหมูย่าง',
    },
    {
      id: 'ing-pork-belly',
      name: 'หมูสามชั้นคัดพิเศษ (ทำหมูกรอบ)',
      category: 'meat',
      purchasePrice: 245,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      notes: 'หดตัวระหว่างต้มและทอด ~25%',
    },
    {
      id: 'ing-shrimp-white',
      name: 'กุ้งขาวไซส์จัมโบ้ (35 ตัว/กก.)',
      category: 'seafood',
      purchasePrice: 310,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-seafood-mahachai',
      supplierName: 'มหาชัยซีฟู้ดส่งตรง',
      notes: 'แกะเปลือกผ่าหลัง สูญเสียหัวและเปลือก ~20%',
    },
    {
      id: 'ing-squid',
      name: 'หมึกกล้วยสด',
      category: 'seafood',
      purchasePrice: 280,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-seafood-mahachai',
      supplierName: 'มหาชัยซีฟู้ดส่งตรง',
      notes: 'ใช้ในต้มยำรวมมิตรและยำทะเล',
    },
    {
      id: 'ing-lime',
      name: 'น้ำมะนาวคั้นสด',
      category: 'vegetable',
      purchasePrice: 140,
      purchaseQty: 1,
      purchaseUnit: 'L',
      netUsableQty: 1000,
      usageUnit: 'ml',
      supplierId: 'sup-fresh-market',
      supplierName: 'ตลาดสดพระราม 5 (ผักและสมุนไพร)',
      notes: 'ราคาผันผวนช่วงหน้าแล้ง',
    },
    {
      id: 'ing-chili-garlic',
      name: 'พริกขี้หนูสวน + กระเทียมไทย',
      category: 'vegetable',
      purchasePrice: 180,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-fresh-market',
      supplierName: 'ตลาดสดพระราม 5 (ผักและสมุนไพร)',
      notes: 'ใช้สำหรับน้ำจิ้มซีฟู้ดและคั่วพริกเกลือ',
    },
    {
      id: 'ing-tomyum-herb',
      name: 'ชุดเครื่องต้มยำ (ข่า ตะไคร้ ใบมะกรูด เห็ด)',
      category: 'vegetable',
      purchasePrice: 110,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-fresh-market',
      supplierName: 'ตลาดสดพระราม 5 (ผักและสมุนไพร)',
      notes: 'ตัดแต่งก้านและรากก่อนปรุง',
    },
    {
      id: 'ing-sauce-mix',
      name: 'ซอสปรุงรส น้ำปลาแท้ และพริกเผา',
      category: 'seasoning',
      purchasePrice: 95,
      purchaseQty: 1,
      purchaseUnit: 'L',
      netUsableQty: 1000,
      usageUnit: 'ml',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      notes: 'ต้นทุนเฉลี่ยเครื่องปรุงสูตรมาตรฐานครัว',
    },
    {
      id: 'ing-jasmine-rice',
      name: 'ข้าวหอมมะลิหุงสุก',
      category: 'dry_goods',
      purchasePrice: 48,
      purchaseQty: 1,
      purchaseUnit: 'kg',
      netUsableQty: 1000,
      usageUnit: 'g',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      notes: '1 กก. ข้าวสุก',
    },
    {
      id: 'ing-cooking-oil',
      name: 'น้ำมันปาล์มสำหรับทอด',
      category: 'seasoning',
      purchasePrice: 58,
      purchaseQty: 1,
      purchaseUnit: 'L',
      netUsableQty: 1000,
      usageUnit: 'ml',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      notes: 'คิดสัดส่วนการใช้งานต่อจาน',
    },
    {
      id: 'ing-soda-bottle',
      name: 'โซดาขวดแก้ว (ยกลัง 24 ขวด)',
      category: 'beverage',
      purchasePrice: 216,
      purchaseQty: 24,
      purchaseUnit: 'bottle',
      netUsableQty: 24,
      usageUnit: 'bottle',
      supplierId: 'sup-bev-dist',
      supplierName: 'นนทบุรี เบฟเวอเรจ ดิสทริบิวเตอร์',
      notes: 'ต้นทุนเฉลี่ย 9 บาท/ขวด',
    },
    {
      id: 'ing-lemon-soda-syrup',
      name: 'ไซรัปน้ำผึ้งมะนาวพรีเมียม',
      category: 'beverage',
      purchasePrice: 185,
      purchaseQty: 1,
      purchaseUnit: 'L',
      netUsableQty: 1000,
      usageUnit: 'ml',
      supplierId: 'sup-bev-dist',
      supplierName: 'นนทบุรี เบฟเวอเรจ ดิสทริบิวเตอร์',
      notes: 'ใช้สำหรับน้ำผึ้งมะนาวโซดา 40 ml/แก้ว',
    },
  ];

  // Linked to real LOFT BAR Rama 5 master product IDs
  const recipes: SampleRecipeSeed[] = [
    {
      id: 'rcp-grilled-pork-neck',
      productId: 'prod-cat-snacks-004',
      productName: 'คอหมูย่าง',
      categoryId: 'cat-snacks',
      costingMethod: 'yield',
      packagingCost: 4,
      overheadCost: 8,
      targetFoodCostPct: 32,
      notes: 'ย่างเตาถ่าน เสิร์ฟพร้อมน้ำจิ้มแจ่ว',
      items: [
        {
          id: 'ri-gpn-1',
          ingredientId: 'ing-pork-neck',
          ingredientName: 'สันคอหมูอนามัย',
          quantity: 180,
          unit: 'g',
          wastePercent: 15,
          notes: 'หดตัวหลังย่าง 15%',
        },
        {
          id: 'ri-gpn-2',
          ingredientId: 'ing-sauce-mix',
          ingredientName: 'ซอสปรุงรส น้ำปลาแท้ และพริกเผา',
          quantity: 35,
          unit: 'ml',
          wastePercent: 5,
          notes: 'หมักและน้ำจิ้มแจ่ว',
        },
        {
          id: 'ri-gpn-3',
          ingredientId: 'ing-lime',
          ingredientName: 'น้ำมะนาวคั้นสด',
          quantity: 15,
          unit: 'ml',
          wastePercent: 0,
          notes: 'น้ำจิ้มแจ่ว',
        },
      ],
    },
    {
      id: 'rcp-crispy-pork-chili',
      productId: 'prod-cat-snacks-019',
      productName: 'หมูกรอบคั่วพริกเกลือ',
      categoryId: 'cat-snacks',
      costingMethod: 'yield',
      packagingCost: 4,
      overheadCost: 10,
      targetFoodCostPct: 32,
      notes: 'เมนูขายดีประจำร้าน ต้นทุนหมูสามชั้นสูงต้องคุม Yield',
      items: [
        {
          id: 'ri-cpc-1',
          ingredientId: 'ing-pork-belly',
          ingredientName: 'หมูสามชั้นคัดพิเศษ (ทำหมูกรอบ)',
          quantity: 170,
          unit: 'g',
          wastePercent: 22,
          notes: 'สูญเสียน้ำหนักระหว่างทอดกรอบ',
        },
        {
          id: 'ri-cpc-2',
          ingredientId: 'ing-chili-garlic',
          ingredientName: 'พริกขี้หนูสวน + กระเทียมไทย',
          quantity: 30,
          unit: 'g',
          wastePercent: 8,
          notes: 'คั่วพริกเกลือ',
        },
        {
          id: 'ri-cpc-3',
          ingredientId: 'ing-cooking-oil',
          ingredientName: 'น้ำมันปาล์มสำหรับทอด',
          quantity: 50,
          unit: 'ml',
          wastePercent: 10,
          notes: 'น้ำมันทอด',
        },
      ],
    },
    {
      id: 'rcp-shrimp-fishsauce',
      productId: 'prod-cat-spicy-salad-005',
      productName: 'กุ้งแช่น้ำปลา',
      categoryId: 'cat-spicy-salad',
      costingMethod: 'yield',
      packagingCost: 5,
      overheadCost: 8,
      targetFoodCostPct: 33,
      notes: 'กุ้งสด 7 ตัวต่อจาน + น้ำจิ้มซีฟู้ดมะนาวแท้',
      items: [
        {
          id: 'ri-sfs-1',
          ingredientId: 'ing-shrimp-white',
          ingredientName: 'กุ้งขาวไซส์จัมโบ้ (35 ตัว/กก.)',
          quantity: 160,
          unit: 'g',
          wastePercent: 20,
          notes: 'แกะหัวและเปลือก',
        },
        {
          id: 'ri-sfs-2',
          ingredientId: 'ing-lime',
          ingredientName: 'น้ำมะนาวคั้นสด',
          quantity: 45,
          unit: 'ml',
          wastePercent: 5,
          notes: 'น้ำจิ้มซีฟู้ด',
        },
        {
          id: 'ri-sfs-3',
          ingredientId: 'ing-chili-garlic',
          ingredientName: 'พริกขี้หนูสวน + กระเทียมไทย',
          quantity: 35,
          unit: 'g',
          wastePercent: 10,
          notes: 'พริกกระเทียมสด',
        },
      ],
    },
    {
      id: 'rcp-tomyum-seafood',
      productId: 'prod-cat-soup-002',
      productName: 'ต้มยำรวมมิตรน้ำข้น',
      categoryId: 'cat-soup',
      costingMethod: 'waste_factor',
      packagingCost: 6,
      overheadCost: 12,
      targetFoodCostPct: 35,
      notes: 'หม้อไฟ/ถ้วยใหญ่ ใช้กุ้ง+หมึกสด',
      items: [
        {
          id: 'ri-ty-1',
          ingredientId: 'ing-shrimp-white',
          ingredientName: 'กุ้งขาวไซส์จัมโบ้ (35 ตัว/กก.)',
          quantity: 120,
          unit: 'g',
          wastePercent: 15,
          notes: 'กุ้งสด',
        },
        {
          id: 'ri-ty-2',
          ingredientId: 'ing-squid',
          ingredientName: 'หมึกกล้วยสด',
          quantity: 120,
          unit: 'g',
          wastePercent: 15,
          notes: 'หมึกสด',
        },
        {
          id: 'ri-ty-3',
          ingredientId: 'ing-tomyum-herb',
          ingredientName: 'ชุดเครื่องต้มยำ (ข่า ตะไคร้ ใบมะกรูด เห็ด)',
          quantity: 120,
          unit: 'g',
          wastePercent: 12,
          notes: 'เครื่องต้มยำ + เห็ด',
        },
        {
          id: 'ri-ty-4',
          ingredientId: 'ing-lime',
          ingredientName: 'น้ำมะนาวคั้นสด',
          quantity: 45,
          unit: 'ml',
          wastePercent: 0,
          notes: 'ปรุงรสเปรี้ยว',
        },
      ],
    },
    {
      id: 'rcp-fried-rice-shrimp',
      productId: 'prod-cat-rice-005',
      productName: 'ข้าวผัดกุ้ง',
      categoryId: 'cat-rice',
      costingMethod: 'waste_factor',
      packagingCost: 3,
      overheadCost: 7,
      targetFoodCostPct: 30,
      notes: 'จานเดี่ยวขายดีช่วงหัวค่ำ',
      items: [
        {
          id: 'ri-frs-1',
          ingredientId: 'ing-jasmine-rice',
          ingredientName: 'ข้าวหอมมะลิหุงสุก',
          quantity: 220,
          unit: 'g',
          wastePercent: 3,
          notes: 'ข้าวสวย',
        },
        {
          id: 'ri-frs-2',
          ingredientId: 'ing-shrimp-white',
          ingredientName: 'กุ้งขาวไซส์จัมโบ้ (35 ตัว/กก.)',
          quantity: 90,
          unit: 'g',
          wastePercent: 15,
          notes: 'กุ้งสด 4-5 ตัว',
        },
        {
          id: 'ri-frs-3',
          ingredientId: 'ing-sauce-mix',
          ingredientName: 'ซอสปรุงรส น้ำปลาแท้ และพริกเผา',
          quantity: 25,
          unit: 'ml',
          wastePercent: 0,
          notes: 'ซอสผัด',
        },
      ],
    },
    {
      id: 'rcp-honey-lime-soda',
      productId: 'prod-cat-non-alcohol-004',
      productName: 'น้ำผึ้งมะนาวโซดา',
      categoryId: 'cat-non-alcohol',
      costingMethod: 'waste_factor',
      packagingCost: 3,
      overheadCost: 4,
      targetFoodCostPct: 25,
      notes: 'เครื่องดื่มกำไรขั้นต้นสูง',
      items: [
        {
          id: 'ri-hls-1',
          ingredientId: 'ing-soda-bottle',
          ingredientName: 'โซดาขวดแก้ว (ยกลัง 24 ขวด)',
          quantity: 1,
          unit: 'bottle',
          wastePercent: 0,
          notes: 'โซดา 1 ขวด',
        },
        {
          id: 'ri-hls-2',
          ingredientId: 'ing-lemon-soda-syrup',
          ingredientName: 'ไซรัปน้ำผึ้งมะนาวพรีเมียม',
          quantity: 45,
          unit: 'ml',
          wastePercent: 3,
          notes: 'ไซรัปน้ำผึ้งมะนาว',
        },
      ],
    },
  ];

  const budgets: SampleBudgetSeed[] = [
    {
      id: 'bud-monthly-total',
      name: 'งบประมาณจัดซื้อและค่าใช้จ่ายรวมประจำเดือน',
      scope: 'monthly',
      categoryTag: '',
      periodStart: monthStart,
      periodEnd: monthEnd,
      plannedAmount: 120000,
      notes: 'ควบคุมต้นทุนวัตถุดิบและค่าใช้จ่ายดำเนินงานรายเดือน',
    },
    {
      id: 'bud-weekly-kitchen',
      name: 'งบจัดซื้อวัตถุดิบครัวรายสัปดาห์',
      scope: 'weekly',
      categoryTag: 'kitchen',
      periodStart: weekStart,
      periodEnd: today,
      plannedAmount: 18000,
      notes: 'เนื้อสัตว์ ซีฟู้ด ผักสด และเครื่องปรุงรายสัปดาห์',
    },
    {
      id: 'bud-seafood-ing',
      name: 'งบวัตถุดิบซีฟู้ด (กุ้ง/หมึก/ปลา)',
      scope: 'ingredient',
      categoryTag: 'seafood',
      periodStart: monthStart,
      periodEnd: monthEnd,
      plannedAmount: 15000,
      notes: 'ติดตามต้นทุนซีฟู้ดใกล้ชิดเพื่อเตือนที่ 80%/90%/100%',
    },
    {
      id: 'bud-beverage',
      name: 'งบสต็อกเครื่องดื่มและมิกเซอร์',
      scope: 'beverage',
      categoryTag: 'beverage',
      periodStart: monthStart,
      periodEnd: monthEnd,
      plannedAmount: 22000,
      notes: 'โซดา น้ำแข็ง ไซรัป และเครื่องดื่มบาร์',
    },
  ];

  const purchases: SamplePurchaseSeed[] = [
    {
      id: 'pur-001',
      ingredientId: 'ing-pork-neck',
      ingredientName: 'สันคอหมูอนามัย + หมูสามชั้น',
      supplierId: 'sup-makro-r5',
      supplierName: 'แม็คโคร พระราม 5 (Makro Nakhon In)',
      budgetScope: 'weekly',
      categoryTag: 'kitchen',
      quantity: 32,
      unit: 'kg',
      totalAmount: 7480,
      purchaseDate: formatIsoDateOffset(4),
      invoiceRef: 'MK-2401',
      notes: 'สต็อกครัวรอบต้นสัปดาห์',
    },
    {
      id: 'pur-002',
      ingredientId: 'ing-shrimp-white',
      ingredientName: 'กุ้งขาว + หมึกกล้วยสด',
      supplierId: 'sup-seafood-mahachai',
      supplierName: 'มหาชัยซีฟู้ดส่งตรง',
      budgetScope: 'ingredient',
      categoryTag: 'seafood',
      quantity: 45,
      unit: 'kg',
      totalAmount: 13850,
      purchaseDate: formatIsoDateOffset(2),
      invoiceRef: 'MC-8812',
      notes: 'รอบส่งซีฟู้ด (ใกล้แตะ 92% ของงบซีฟู้ด)',
    },
    {
      id: 'pur-003',
      ingredientId: 'ing-lime',
      ingredientName: 'ผักสด สมุนไพร น้ำมะนาว',
      supplierId: 'sup-fresh-market',
      supplierName: 'ตลาดสดพระราม 5 (ผักและสมุนไพร)',
      budgetScope: 'weekly',
      categoryTag: 'kitchen',
      quantity: 45,
      unit: 'kg',
      totalAmount: 7820,
      purchaseDate: formatIsoDateOffset(1),
      invoiceRef: 'FM-504',
      notes: 'จ่ายตลาดสดรวมรอบสัปดาห์',
    },
    {
      id: 'pur-004',
      ingredientId: 'ing-soda-bottle',
      ingredientName: 'มิกเซอร์ โซดา ไซรัป และน้ำแข็ง',
      supplierId: 'sup-bev-dist',
      supplierName: 'นนทบุรี เบฟเวอเรจ ดิสทริบิวเตอร์',
      budgetScope: 'beverage',
      categoryTag: 'beverage',
      quantity: 120,
      unit: 'pack',
      totalAmount: 23400,
      purchaseDate: formatIsoDateOffset(3),
      invoiceRef: 'NB-3109',
      notes: 'สต็อกเครื่องดื่มรองรับคืนวันศุกร์-เสาร์ (เกินงบ 106%)',
    },
  ];

  // 7 days of realistic LOFT BAR Rama 5 evening sales
  const sales: SampleSaleSeed[] = [
    {
      id: 'sale-d6-1',
      productId: 'prod-cat-snacks-019',
      productName: 'หมูกรอบคั่วพริกเกลือ',
      categoryId: 'cat-snacks',
      quantitySold: 22,
      unitSellingPrice: 179,
      unitCostSnapshot: 76.2,
      saleDate: formatIsoDateOffset(6),
      channel: 'dine_in',
      notes: 'ยอดขายช่วงดนตรีสด',
    },
    {
      id: 'sale-d5-1',
      productId: 'prod-cat-snacks-004',
      productName: 'คอหมูย่าง',
      categoryId: 'cat-snacks',
      quantitySold: 28,
      unitSellingPrice: 169,
      unitCostSnapshot: 64.1,
      saleDate: formatIsoDateOffset(5),
      channel: 'dine_in',
      notes: 'ยอดขายปกติ',
    },
    {
      id: 'sale-d4-1',
      productId: 'prod-cat-spicy-salad-005',
      productName: 'กุ้งแช่น้ำปลา',
      categoryId: 'cat-spicy-salad',
      quantitySold: 24,
      unitSellingPrice: 169,
      unitCostSnapshot: 88.5,
      saleDate: formatIsoDateOffset(4),
      channel: 'dine_in',
      notes: 'แมตช์บอลกลางสัปดาห์',
    },
    {
      id: 'sale-d3-1',
      productId: 'prod-cat-soup-002',
      productName: 'ต้มยำรวมมิตรน้ำข้น',
      categoryId: 'cat-soup',
      quantitySold: 19,
      unitSellingPrice: 249,
      unitCostSnapshot: 118.4,
      saleDate: formatIsoDateOffset(3),
      channel: 'dine_in',
      notes: 'โต๊ะกลุ่มเพื่อน',
    },
    {
      id: 'sale-d2-1',
      productId: 'prod-cat-snacks-019',
      productName: 'หมูกรอบคั่วพริกเกลือ',
      categoryId: 'cat-snacks',
      quantitySold: 34,
      unitSellingPrice: 179,
      unitCostSnapshot: 76.2,
      saleDate: formatIsoDateOffset(2),
      channel: 'dine_in',
      notes: 'คืนวันศุกร์',
    },
    {
      id: 'sale-d2-2',
      productId: 'prod-cat-non-alcohol-004',
      productName: 'น้ำผึ้งมะนาวโซดา',
      categoryId: 'cat-non-alcohol',
      quantitySold: 46,
      unitSellingPrice: 79,
      unitCostSnapshot: 24.6,
      saleDate: formatIsoDateOffset(2),
      channel: 'dine_in',
      notes: 'คืนวันศุกร์',
    },
    {
      id: 'sale-d1-1',
      productId: 'prod-cat-snacks-004',
      productName: 'คอหมูย่าง',
      categoryId: 'cat-snacks',
      quantitySold: 38,
      unitSellingPrice: 169,
      unitCostSnapshot: 64.1,
      saleDate: formatIsoDateOffset(1),
      channel: 'dine_in',
      notes: 'คืนวันเสาร์เต็มทุกโซน',
    },
    {
      id: 'sale-d1-2',
      productId: 'prod-cat-rice-005',
      productName: 'ข้าวผัดกุ้ง',
      categoryId: 'cat-rice',
      quantitySold: 31,
      unitSellingPrice: 109,
      unitCostSnapshot: 55.3,
      saleDate: formatIsoDateOffset(1),
      channel: 'dine_in',
      notes: 'คืนวันเสาร์',
    },
    {
      id: 'sale-d0-1',
      productId: 'prod-cat-spicy-salad-005',
      productName: 'กุ้งแช่น้ำปลา',
      categoryId: 'cat-spicy-salad',
      quantitySold: 21,
      unitSellingPrice: 169,
      unitCostSnapshot: 88.5,
      saleDate: formatIsoDateOffset(0),
      channel: 'dine_in',
      notes: 'ยอดขายวันนี้',
    },
  ];

  const expenses: SampleExpenseSeed[] = [
    {
      id: 'exp-001',
      title: 'ค่าแรงพนักงานครัวและบาร์ (รอบสัปดาห์)',
      category: 'staff',
      budgetScope: 'monthly',
      amount: 14500,
      expenseDate: formatIsoDateOffset(3),
      notes: 'พนักงานประจำและพาร์ทไทม์',
    },
    {
      id: 'exp-002',
      title: 'ค่าไฟฟ้าและแก๊สหุงต้ม (แบ่งงวด)',
      category: 'utilities',
      budgetScope: 'monthly',
      amount: 5800,
      expenseDate: formatIsoDateOffset(2),
      notes: 'เครื่องทำความเย็น ไฟโซน Camping และเตาครัว',
    },
    {
      id: 'exp-003',
      title: 'ค่าวงดนตรีสดสุดสัปดาห์',
      category: 'marketing',
      budgetScope: 'monthly',
      amount: 6000,
      expenseDate: formatIsoDateOffset(1),
      notes: 'วงดนตรีสดคืนศุกร์-เสาร์',
    },
  ];

  return { suppliers, ingredients, recipes, budgets, purchases, sales, expenses };
}
