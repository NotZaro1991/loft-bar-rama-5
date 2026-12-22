// LOFT BAR RAMA 5 — Menu Image Storage Mapping & 219-Item Commercial Food Photography Prompt Engine
// Shared cleanly between Express server (server/menuImageStudioRouter.ts) and React client.

export interface CategoryFolderSpec {
  categoryId: string;
  slug: string;
  folderPath: string;
  nameTh: string;
  nameEn: string;
  photographyStyle: string;
}

export const MENU_CATEGORY_FOLDERS: readonly CategoryFolderSpec[] = [
  {
    categoryId: 'cat_01_single_dish',
    slug: 'single-dish',
    folderPath: '/menu/single-dish',
    nameTh: 'อาหารจานเดียว',
    nameEn: 'Single Dishes',
    photographyStyle: 'Commercial Thai single-plate culinary photography, 45-degree hero angle, matte dark stoneware plate on dark walnut tabletop',
  },
  {
    categoryId: 'cat_02_side_dish',
    slug: 'side-dishes',
    folderPath: '/menu/side-dishes',
    nameTh: 'กับข้าว',
    nameEn: 'Main Side Dishes',
    photographyStyle: 'Upscale Thai sharing dish photography, glistening wok glaze, dark ceramic serving dish, warm amber directional side lighting',
  },
  {
    categoryId: 'cat_03_soup_hotpot',
    slug: 'soup-hotpot',
    folderPath: '/menu/soup-hotpot',
    nameTh: 'ต้มและหม้อไฟ',
    nameEn: 'Soups & Hotpots',
    photographyStyle: 'Steaming hot Thai soup & charcoal chimney hotpot commercial photography, delicate rising steam backlit by warm studio rim light',
  },
  {
    categoryId: 'cat_04_somtum_isan',
    slug: 'somtam-esan',
    folderPath: '/menu/somtam-esan',
    nameTh: 'ส้มตำและอาหารอีสาน',
    nameEn: 'Somtum & Isan Specialties',
    photographyStyle: 'Vibrant authentic Isan Thai food photography, glossy spicy dressing, dark hammered ceramic bowl with fresh crisp herbs, vivid natural colors',
  },
  {
    categoryId: 'cat_05_yum_salad',
    slug: 'salad',
    folderPath: '/menu/salad',
    nameTh: 'ยำ',
    nameEn: 'Thai Spicy Salads',
    photographyStyle: 'High-contrast Thai spicy salad photography, fresh glossy seafood and crisp herbs coated in zesty chili-lime dressing on matte obsidian plate',
  },
  {
    categoryId: 'cat_06_snacks_fried',
    slug: 'fried-snacks',
    folderPath: '/menu/fried-snacks',
    nameTh: 'ของกินเล่นและอาหารทอด',
    nameEn: 'Snacks & Fried Bites',
    photographyStyle: 'Crispy golden bar snack photography, ultra-detailed crunchy texture, dark slate platter with small dipping sauce cup, warm pub ambiance',
  },
  {
    categoryId: 'cat_07_grill',
    slug: 'grilled',
    folderPath: '/menu/grilled',
    nameTh: 'ย่าง',
    nameEn: 'Charcoal Grill',
    photographyStyle: 'Smoky Thai charcoal-grilled meat photography, caramelized char marks, sliced neatly on dark wooden board with jaew dipping bowl',
  },
  {
    categoryId: 'cat_08_mookata_jimjum',
    slug: 'hotpot-bbq',
    folderPath: '/menu/hotpot-bbq',
    nameTh: 'หมูกระทะและจิ้มจุ่ม',
    nameEn: 'Mookata & Jim Jum',
    photographyStyle: 'Outdoor camping-chill Thai barbecue and clay-pot dining photography, warm glowing embers, gentle rising steam, rich platter of fresh meats and vegetables',
  },
  {
    categoryId: 'cat_09_beer_bottle',
    slug: 'beer',
    folderPath: '/menu/beer',
    nameTh: 'เบียร์ขวดและกระป๋อง',
    nameEn: 'Bottled & Canned Beer',
    photographyStyle: 'Luxury beverage studio photography, ice-cold frosted beer glass and chilled bottle covered in crisp condensation droplets, golden backlit amber glow',
  },
  {
    categoryId: 'cat_10_beer_draft',
    slug: 'draft-beer',
    folderPath: '/menu/draft-beer',
    nameTh: 'เบียร์สด',
    nameEn: 'Draft Beer',
    photographyStyle: 'Premium draft beer studio photography, sparkling carbonation bubbles, thick creamy white foam head, chilled glass condensation on dark bar counter',
  },
  {
    categoryId: 'cat_11_beer_promo',
    slug: 'beer-promo',
    folderPath: '/menu/beer-promo',
    nameTh: 'เบียร์โปรโมชั่น',
    nameEn: 'Beer Sets',
    photographyStyle: 'Nightlife bar beer set commercial photography, neatly arranged ice-cold chilled beer bottles with condensation droplets and frosted glasses in dark moody loft lighting',
  },
  {
    categoryId: 'cat_12_beer_case',
    slug: 'beer-case',
    folderPath: '/menu/beer-case',
    nameTh: 'เบียร์โปรโมชั่นยกลัง',
    nameEn: 'Beer Cases',
    photographyStyle: 'Party-ready chilled beer crate & ice bucket commercial photography, frosty bottles nestled in crushed ice on dark industrial bar table',
  },
  {
    categoryId: 'cat_13_soju_sunmool',
    slug: 'soju-sunmool',
    folderPath: '/menu/soju-sunmool',
    nameTh: 'โซจูและซันมุล',
    nameEn: 'Soju & Sunmool',
    photographyStyle: 'Modern Korean-Thai bar beverage studio photography, frosted chilled bottle with matching fresh fruit garnish and crystal shot glasses, subtle cyan and magenta rim light',
  },
  {
    categoryId: 'cat_14_spirits',
    slug: 'spirits',
    folderPath: '/menu/spirits',
    nameTh: 'เหล้า',
    nameEn: 'Spirits',
    photographyStyle: 'Luxury dark lounge spirits photography, amber liquid in heavy crystal rocks glass with clear ice cube and chilled dark bottle silhouette, warm golden rim light',
  },
  {
    categoryId: 'cat_15_non_alcohol',
    slug: 'drinks',
    folderPath: '/menu/drinks',
    nameTh: 'เครื่องดื่มไม่มีแอลกอฮอล์',
    nameEn: 'Non-Alcoholic Drinks & Mixers',
    photographyStyle: 'Crisp refreshing beverage commercial photography, sparkling fizz bubbles, crystal-clear ice cubes, condensation droplets on frosted highball glass, dark backdrop',
  },
  {
    categoryId: 'cat_16_cigarettes',
    slug: 'cigarettes',
    folderPath: '/menu/cigarettes',
    nameTh: 'บุหรี่',
    nameEn: 'Tobacco (In-Store Inquiry)',
    photographyStyle: 'Minimalist dark luxury lounge counter still-life photography, moody tungsten spotlight on matte black slate tray, refined atmospheric bokeh, no branding or logos',
  },
  {
    categoryId: 'cat_17_ice_extras',
    slug: 'ice-extras',
    folderPath: '/menu/ice-extras',
    nameTh: 'น้ำแข็งและของเพิ่มเติม',
    nameEn: 'Ice & Add-Ons',
    photographyStyle: 'Clean studio culinary add-on photography, sharp authentic texture, dark stoneware dish or chilled stainless ice bucket on obsidian tabletop',
  },
  {
    categoryId: 'cat_18_services_other',
    slug: 'services',
    folderPath: '/menu/services',
    nameTh: 'ค่าบริการและรายการอื่น ๆ',
    nameEn: 'Service Charges & Others',
    photographyStyle: 'Minimalist luxury hospitality service still-life photography, clean dark marble lounge counter, refined glassware and warm golden lighting, zero text',
  },
];

export const CATEGORY_FOLDER_BY_ID: ReadonlyMap<string, CategoryFolderSpec> = new Map(
  MENU_CATEGORY_FOLDERS.map((spec) => [spec.categoryId, spec])
);

export const ALLOWED_MENU_CATEGORY_SLUGS: ReadonlySet<string> = new Set(
  MENU_CATEGORY_FOLDERS.map((spec) => spec.slug)
);

// Shared brand/venue placeholder images that are NOT unique per-dish menu photos
export const SHARED_FALLBACK_MENU_IMAGES: ReadonlySet<string> = new Set([
  '/assets/aistudio/image_3e640427.png',
  '/assets/aistudio/image_876d1c0e.png',
  '/assets/aistudio/image_99501aa6.png',
  '/assets/aistudio/image_b2a35db5.png',
  '/assets/aistudio/image_0de297a7.png',
  '/src/assets/images/premier_league_stadium_night_1797668020923.jpg',
  '/src/assets/images/thai_culinary_table_1797661628316.jpg',
]);

export function stripImageQuery(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  const qIndex = trimmed.indexOf('?');
  return qIndex >= 0 ? trimmed.slice(0, qIndex) : trimmed;
}

export function isSharedFallbackMenuImage(url: string | null | undefined): boolean {
  const clean = stripImageQuery(url);
  if (!clean) return true;
  if (clean.includes('17974409')) return true;
  return SHARED_FALLBACK_MENU_IMAGES.has(clean);
}

export function isUniqueMenuProductImage(url: string | null | undefined): boolean {
  const clean = stripImageQuery(url);
  if (!clean) return false;
  return !isSharedFallbackMenuImage(clean);
}

export function getCategoryFolderSpec(categoryId: string): CategoryFolderSpec {
  const exact = CATEGORY_FOLDER_BY_ID.get(categoryId);
  if (exact) return exact;
  return MENU_CATEGORY_FOLDERS[0];
}

export function sanitizeMenuProductId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) return null;
  return trimmed;
}

export interface MenuImagePromptAnalysis {
  productId: string;
  productNameTh: string;
  categoryId: string;
  categorySlug: string;
  targetPath: string;
  subjectSummaryEn: string;
  vesselAndPlating: string;
  lightingAndMood: string;
  prompt: string;
  negativePrompt: string;
}

const SPECIFIC_DISH_DESCRIPTIONS: Readonly<Record<string, string>> = {
  // 1. อาหารจานเดียว
  'มาม่าต้มยำ': 'steaming bowl of Thai Tom Yum instant noodles with curly golden noodles, poached egg yolk, minced pork, shrimp, sliced red chilies, kaffir lime leaves, and creamy red-orange broth',
  'ข้าวไข่เจียว': 'fluffy crispy-edged golden Thai omelet draped over steamed jasmine rice, garnished with fresh cilantro and a small cup of chili fish sauce',
  'ข้าวผัด': 'aromatic Thai wok-fried jasmine rice with tender pork, scrambled egg, Chinese kale, spring onion, cucumber slices, and fresh lime wedge on the side',
  'ข้าวต้ม': 'comforting steaming bowl of Thai boiled rice soup with seasoned minced pork balls, crispy fried garlic, sliced ginger, white pepper, and fresh spring onions',
  'ผัดมาม่า': 'savory wok-tossed Thai stir-fried instant noodles with egg, crisp cabbage, carrots, pork slices, glossy dark soy glaze, and lime wedge',
  'ข้าวกะเพรา': 'authentic Thai Pad Kra Pao spicy stir-fried minced pork with crispy holy basil leaves and red bird-eye chilies served beside steamed jasmine rice',
  'ข้าวทอดกระเทียม': 'sizzling Thai garlic pepper stir-fried pork topped with generous crispy golden fried garlic flakes beside steamed jasmine rice and sliced cucumber',
  'ข้าวหมูสับน้ำมันหอย': 'glossy savory Thai minced pork stir-fried in rich oyster sauce with scallions and sliced red chili served over fluffy steamed jasmine rice',
  'ข้าวกะเพรา (พิเศษ)': 'generous extra-large portion of authentic Thai Pad Kra Pao stir-fried meat with fragrant holy basil and chilies alongside jasmine rice and a crispy-edged fried egg with runny yolk',

  // 2. กับข้าว
  'ไข่เจียว (กับข้าว)': 'large golden puffy Thai crispy-edged sharing omelet on a dark stoneware platter, glistening hot with fresh cilantro garnish',
  'ผัดผักรวมมิตร': 'vibrant wok-fried mixed Thai vegetables including baby corn, broccoli, carrots, shiitake mushrooms, snow peas, and shrimp in glossy oyster garlic sauce',
  'หมูสับน้ำมันหอย': 'sharing dish of rich savory minced pork stir-fried in glossy oyster sauce with garlic, cracked black pepper, and chopped green onions',
  'กะเพรา (กับข้าว)': 'generous sharing plate of spicy Thai Pad Kra Pao with fragrant holy basil, chopped red chilies, and glossy minced pork',
  'ทอดกระเทียม': 'sharing plate of tender Thai garlic-pepper pork fried until golden and generously showered with crunchy fried garlic chips and fresh coriander',
  'หมึกมะนาว': 'whole tender steamed squid rings arranged on a dark serving dish drenched in zesty bright green chili-garlic-lime sauce with fresh lime slices and mint',

  // 3. ต้มและหม้อไฟ
  'ต้มจืด': 'clear aromatic Thai vegetable and minced pork soup with napa cabbage, glass noodles, carrots, cilantro, and crispy fried garlic in a dark ceramic bowl',
  'แกงจืดเต้าหู้หมูสับ': 'steaming Thai clear soup with silky golden egg tofu medallions, tender minced pork balls, napa cabbage, seaweed, and crispy garlic',
  'ต้มยำหม้อไฟ': 'authentic Thai seafood Tom Yum served bubbling inside a classic brushed-metal chimney hotpot with plump tiger prawns, squid rings, straw mushrooms, lemongrass, kaffir lime leaves, red chilies, and rising steam',
  'ต้มแซ่บหม้อไฟ': 'spicy Northeastern Thai Tom Saap pork cartilage soup bubbling in a metal chimney hotpot with roasted rice powder, dried chilies, culantro, shallots, and steam',
  'ไข่ตุ๋นหม้อไฟหมูสับ': 'volcanic overflowing fluffy Thai steamed egg custard in a sizzling hotpot topped with savory minced pork, spring onions, crispy fried garlic, and golden crust',
  'ซุปเปอร์ตีนไก่': 'authentic Thai Super Teen Gai fiery sour-spicy braised chicken feet soup with crushed green bird-eye chilies, cilantro, and zesty clear broth',
  'ต้มขม': 'authentic Isan Thai Tom Khom aromatic spiced beef and offal herbal soup with roasted chili, culantro, and rich dark savory broth',
  'ไข่ตุ๋นหม้อไฟทะเล': 'fluffy volcanic overflowing Thai steamed egg custard in a hotpot loaded with plump shrimp, squid rings, mussels, crab stick, and chopped green onions',
  'หมูตุ๋นจักรพรรดิ': 'slow-braised tender Chinese-Thai herbal pork stew in rich glossy five-spice dark broth with shiitake mushrooms, wolfberries, and Chinese kale in a clay pot',
  'ต้มแซ่บเอ็นเป็ด': 'spicy sour Isan herbal soup with tender braised duck tendon, roasted chili flakes, culantro, shallots, and steaming aromatic broth',
  'เนื้อตุ๋นฮ่องกง': 'rich slow-braised Hong Kong style tender beef brisket and tendon stew in dark glossy aromatic star-anise sauce with blanched morning glory in a dark pot',
  'เย็นตาโฟหม้อไฟ': 'vibrant pink-red Thai Yen Ta Fo seafood noodle hotpot bubbling in a chimney pot loaded with fish balls, crispy wontons, squid, shrimp, morning glory, and fried tofu',

  // 4. ส้มตำและอาหารอีสาน
  'ตำแตง': 'crunchy Thai spicy cucumber salad tossed with cherry tomatoes, yardlong beans, crushed red chilies, and glossy savory dressing',
  'ตำไทย': 'classic Thai green papaya salad with crisp shredded papaya, roasted peanuts, dried shrimp, cherry tomatoes, long beans, and fresh lime',
  'ตำถั่ว': 'authentic Thai spicy pounded yardlong bean salad with crushed chilies, cherry tomatoes, garlic, and rich tangy dressing',
  'ตำปูปลาร้า': 'authentic Isan spicy green papaya salad with pickled black field crab, savory fermented fish sauce glaze, red chilies, cherry tomatoes, and lime wedge',
  'ตำปลาร้า': 'authentic Isan spicy green papaya salad coated in rich savory dark fermented fish sauce dressing, crushed red chilies, and cherry tomatoes',
  'ตำซั่วแตง': 'spicy Isan cucumber salad tossed with soft white Thai rice vermicelli noodles, fermented fish sauce, crushed chilies, and fresh herbs',
  'ตำเส้นเล็กปูปลาร้า': 'glossy spicy Isan salad tossing chewy flat rice noodles with salted crab, rich fermented fish sauce, red chilies, crispy pork cracklings, and green beans',
  'ตำซั่วปูปลาร้า': 'Isan spicy green papaya salad mixed with white khanohm jeen rice vermicelli, salted crab, fermented fish sauce, and crunchy long beans',
  'ตำป่า': 'abundant Isan Tum Pa jungle papaya salad loaded with rice vermicelli, Vietnamese pork sausage, cockles, bamboo shoots, pickled crab, crispy pork skin, and vibrant chilies',
  'ตำไทยไข่เค็ม': 'classic sweet-tangy Thai green papaya salad topped with creamy orange-yolk halved salted duck eggs, roasted peanuts, and dried shrimp',
  'ตำไทยข้าวโพด': 'bright golden sweet corn kernels tossed in zesty Thai Somtum dressing with roasted peanuts, dried shrimp, cherry tomatoes, and crisp long beans',
  'ตำข้าวโพดไข่เค็ม': 'vibrant sweet yellow corn Thai spicy salad topped with rich glossy salted duck egg halves, peanuts, cherry tomatoes, and lime',
  'ลาบหมู': 'authentic Isan Larb Moo spicy minced pork salad tossed with toasted rice powder, chili flakes, red shallots, fresh mint leaves, and crisp cabbage side',
  'ตำหมูยอ': 'spicy Isan papaya salad mixed with thick slices of savory Vietnamese pork sausage, glossy fermented fish dressing, cherry tomatoes, and chilies',
  'ลาบหมูทอด': 'crispy golden deep-fried spicy Isan pork larb meatballs studded with toasted herbs, fried kaffir lime leaves, and dried red chilies',
  'ตำแคบหมู': 'spicy Isan papaya salad topped with generous golden crunchy puffed pork cracklings, cherry tomatoes, and glossy chili dressing',
  'ตำกุ้งสด': 'vibrant Thai spicy papaya salad crowned with translucent plump raw tiger prawns marinated in fiery lime-chili fermented dressing and fresh herbs',
  'ตำตีนไก่': 'spicy Isan green papaya salad loaded with tender braised chicken feet coated in fiery savory chili-lime sauce',
  'ตับหวาน': 'juicy tender Thai Isan spicy pork liver salad tossed with toasted rice powder, chili flakes, sliced red shallots, green onions, and bright mint leaves',
  'ตำคอหมูย่าง': 'spicy Thai green papaya salad topped with smoky caramelized slices of charcoal-grilled pork neck, cherry tomatoes, and herbs',
  'ยำคอหมูย่าง': 'zesty Thai spicy salad with smoky sliced charcoal-grilled pork neck tossed with red onions, celery, cherry tomatoes, and fiery lime chili dressing',
  'ลาบวุ้นเส้น': 'authentic Isan spicy glass noodle and minced pork salad tossed with toasted rice powder, shallots, dried chili flakes, and fresh mint',
  'พล่าหมู': 'fragrant Thai Plah Moo spicy lemongrass grilled pork salad dressed in roasted chili paste, sliced lemongrass, kaffir lime leaves, shallots, and mint',
  'อ่อมไก่': 'authentic Isan Gaeng Om herbal chicken soup brimming with fresh dill, spring onions, Thai eggplant, pumpkin, and rich aromatic broth',
  'น้ำตกหมู': 'smoky Isan Nam Tok grilled sliced pork salad tossed in roasted rice powder, chili flakes, shallots, culantro, and bright mint leaves',
  'ลาบเนื้อดิบ': 'authentic Isan spicy raw beef larb finely minced and seasoned with toasted rice powder, dried chili flakes, crisp shallots, mint leaves, and fresh garden herbs',
  'ลาบเนื้อสุก': 'savory cooked Isan spicy minced beef larb tossed with toasted rice powder, chili flakes, sliced shallots, fresh mint, and crisp vegetables',
  'ลาบเป็ด': 'rich authentic Isan minced duck larb with crispy fried duck skin, fried garlic, kaffir lime leaves, dried chilies, and roasted rice powder',
  'ก้อยเนื้อดิบ': 'traditional Isan Koi Neua spicy raw sliced beef salad with herbal savory dressing, roasted chili, green onions, and crisp side greens',
  'ก้อยเนื้อสุก': 'traditional Isan cooked spicy seared beef salad tossed with toasted rice powder, chili flakes, shallots, and fresh herbs',
  'นมหมูย่าง': 'charcoal-grilled Thai marinated pork udder sliced neatly showing golden seared crust and tender interior, served with smoky jaew chili dipping sauce',
  'ตำข้าวโพดกุ้งสด': 'colorful Thai sweet corn spicy salad topped with fresh glossy raw shrimp, cherry tomatoes, red chilies, and fresh lime',
  'น้ำตกคอหมู': 'succulent smoky charcoal-grilled pork neck tossed Isan Nam Tok style with toasted rice powder, chili flakes, red shallots, and mint',
  'พล่ากุ้ง': 'vibrant Thai Plah Goong spicy poached shrimp salad with glossy roasted chili paste, finely sliced lemongrass, shallots, kaffir lime leaves, and mint',
  'พล่าเนื้อ': 'medium-rare seared Thai beef slices tossed in aromatic Plah dressing with roasted chili paste, lemongrass, mint, shallots, and kaffir lime leaves',
  'ลาบวุ้นเส้นทะเล': 'Isan spicy glass noodle seafood salad loaded with plump shrimp, squid rings, toasted rice powder, shallots, and fresh mint leaves',
  'ซอยจุ๊': 'authentic Isan Soi Ju freshly sliced raw beef sashimi and tripe arranged neatly on chilled dark platter with spicy bitter jaew dipping bowl and fresh greens',
  'แกงอ่อมเนื้อ': 'steaming authentic Isan herbal beef curry soup loaded with tender beef slices, fresh dill, long beans, Thai eggplant, and aromatic broth',
  'น้ำตกเนื้อ': 'smoky charcoal-grilled sliced beef tossed Isan Nam Tok style with toasted rice powder, dried chili flakes, shallots, and mint leaves',
  'ตำกุ้งสด+ขาไก่': 'generous fiery Isan spicy papaya salad loaded with both fresh plump prawns and tender braised chicken feet, cherry tomatoes, and crisp herbs',

  // 5. ยำ
  'ยำไข่ดาว': 'crispy-edged Thai fried eggs cut into wedges and drenched in fiery lime-chili salad dressing with sliced red onions, celery, and cherry tomatoes',
  'ยำไข่เค็ม': 'halved creamy orange-yolk salted duck eggs topped with tangy Thai spicy chili-lime dressing, red shallots, and fresh Chinese celery',
  'ยำมาม่าหมูสับ': 'classic Thai spicy instant noodle salad with savory minced pork, pork sausage slices, red onions, celery, cherry tomatoes, and bright chili-lime glaze',
  'ยำวุ้นเส้น': 'glossy Thai spicy glass noodle salad with minced pork, dried shrimp, crunchy peanuts, red onions, celery, and fresh red chilies',
  'ยำหมูยอ': 'generous slices of savory Vietnamese pork sausage tossed in fiery Thai chili-lime salad dressing with red onions, celery, and cherry tomatoes',
  'ยำไข่เยี่ยวม้า': 'jewel-like quartered century eggs topped with tangy spicy Thai salad dressing, pickled ginger, red onions, chili, and fresh cilantro',
  'ยำหมูสับ': 'hearty Thai spicy minced pork salad tossed with fiery chili-lime dressing, crisp red shallots, Chinese celery, and cherry tomatoes',
  'ยำมาม่าทะเล': 'vibrant Thai spicy instant noodle seafood salad loaded with plump shrimp, scored squid rings, red onions, celery, and glossy chili-lime dressing',
  'ยำหมูสามชั้นทอด': 'crispy golden deep-fried pork belly bites tossed in zesty Thai spicy chili-lime dressing with red onions, celery, and fresh chilies',
  'ยำทะเล': 'fresh glossy Thai spicy seafood salad featuring tiger prawns, tender squid rings, mussels, red onions, cherry tomatoes, and fiery chili-lime dressing',
  'ยำมาม่ารวมมิตร': 'abundant Thai spicy mixed instant noodle salad loaded with shrimp, squid, minced pork, pork sausage, celery, tomatoes, and zesty lime chili dressing',
  'ยำเม็ดมะม่วง': 'crunchy golden roasted cashew nuts tossed Thai bar-salad style with finely diced red shallots, lime, bird-eye chilies, and crisp celery',
  'ยำกุ้งสด': 'plump glistening raw tiger prawns arranged in a circle drenched in bright fiery Thai chili-garlic-lime salad dressing with shallots and mint',
  'ยำรวมมิตรทะเล': 'luxury Thai mixed seafood spicy salad overflowing with jumbo shrimp, scored squid, green mussels, red onions, lime wedges, and vibrant red chili dressing',

  // 6. ของกินเล่นและอาหารทอด
  'แคบหมู': 'bowl of golden airy crunchy Thai puffed pork cracklings with crisp blistered texture on a dark slate plate',
  'ถั่วลิสงทอด': 'golden crispy fried peanuts tossed with fried kaffir lime leaves and sea salt in a dark ceramic snack bowl',
  'ถั่วทอดเกลือ': 'crunchy golden salted roasted peanuts glistening lightly with sea salt crystals served in a matte black bar bowl',
  'เกี๊ยวเขย่า': 'crispy golden deep-fried wonton wrappers dusted with savory spice seasoning served in a rustic dark bar basket',
  'ถั่ว 3 สหาย': 'trio mix of crispy golden roasted peanuts, cashew nuts, and almonds with fried kaffir lime leaves in a dark bar snack bowl',
  'ยำถั่ว 3 สหาย': 'crispy trio of roasted peanuts, cashews, and almonds tossed Thai pub style with diced shallots, fresh green chilies, lime, and celery',
  'เฟรนช์ฟรายส์': 'pile of crispy golden thick-cut French fries seasoned with flaky sea salt served in a dark metal fry basket with ketchup dip',
  'นักเก็ตไก่': 'crispy golden-brown bite-sized chicken nuggets arranged on dark slate platter with a small bowl of sweet chili dipping sauce',
  'แหนมทรงเครื่อง': 'sliced Thai fermented sour pork sausage garnished with crunchy roasted peanuts, sliced ginger, fresh bird-eye chilies, red shallots, and cabbage',
  'กากหมูผัดพริกเผาเม็ดมะม่วง': 'glossy crispy golden pork lard cracklings wok-tossed in rich chili jam with roasted cashew nuts and fried kaffir lime leaves',
  'หนังไก่กรอบ': 'mountain of ultra-crispy golden fried chicken skin curls garnished with fried kaffir lime leaves and sweet chili dip on dark plate',
  'หมูมะนาว': 'tender blanched Thai pork slices arranged neatly over crisp Chinese kale stems, topped with vibrant spicy green garlic-chili-lime sauce',
  'หมูแดดเดียว': 'gl glistening sun-dried deep-fried marinated Thai pork strips sprinkled with white sesame seeds, served with fried kaffir lime leaves and chili sauce',
  'เฟรนช์ฟรายส์ชีส': 'crispy golden French fries generously drizzled with rich glossy melted cheddar cheese sauce and chopped chives in a dark bar dish',
  'เอ็นข้อไก่ทอด': 'crispy golden deep-fried Thai chicken joint cartilage bites tossed with fried garlic flakes, chopped scallions, and lime wedge on a dark oval plate',
  'แหนมเอ็นข้อไก่': 'crispy golden fried fermented sour chicken cartilage bites served with roasted peanuts, sliced fresh ginger, and red bird-eye chilies',
  'ปูอัดซาซิมิ': 'neatly fanned chilled Japanese-style crab stick sashimi arranged on crushed ice in a black ceramic dish with wasabi and soy dipping saucer',
  'หมูสามชั้นทอด': 'crispy golden deep-fried Thai fish-sauce marinated pork belly sliced to reveal crunchy crackling and juicy meat, served with jaew dipping sauce',
  'เม็ดมะม่วงทอด': 'glossy golden fried whole cashew nuts lightly dusted with sea salt in a dark stoneware bar dish',
  'ไส้พะโล้ทอด': 'crispy caramelized golden deep-fried five-spice braised pork intestines sliced diagonally with dark sweet soy chili dipping sauce',
  'ขลุ่ยปู': 'crispy golden slender Thai fried crab spring roll flutes stacked neatly on dark slate with sweet plum dipping sauce',
  'ปีกไก่ทอด': 'crispy golden fish-sauce marinated Thai fried chicken wings glistening hot with a small bowl of sweet chili sauce',
  'กุ้งแช่น้ำปลา': 'fresh chilled butterflied raw prawns arranged on ice with fresh garlic slices, mint leaves, bitter gourd, and fiery green seafood chili sauce',
  'เนื้อแดดเดียว': 'savory deep-fried sun-dried Thai marinated beef strips with rich mahogany crust, sesame seeds, and smoky jaew dipping sauce',
  'ทอดมันกุ้ง': 'plump golden panko-crusted crispy Thai fried shrimp cakes stacked neatly with glossy sweet plum dipping sauce',
  'ปากเป็ดตะไคร้': 'crispy golden deep-fried Thai spiced duck beaks piled with crunchy fried shredded lemongrass and kaffir lime leaves',
  'ถุงทองกุ้ง': 'delicate crispy golden Thai money-bag shrimp dumplings tied neatly with chive ribbons served with sweet plum sauce',
  'แหนมซี่โครงทอด': 'crispy golden fried Thai fermented sour pork ribs garnished with roasted peanuts, fresh ginger slices, fried garlic, and whole red chilies',
  'เนื้อแช่น้ำปลา': 'delicate thinly sliced seared-rare marinated beef drenched in savory fish sauce and vibrant spicy green Thai seafood lime-chili dressing with garlic and mint',
  'ขาหมูเยอรมัน': 'whole impressive golden-brown ultra-crispy German roasted pork knuckle on a dark wooden carving board with mashed potatoes, sauerkraut, and Thai seafood chili sauce',

  // 7. ย่าง
  'คอหมูย่าง': 'juicy charcoal-grilled Thai pork neck with glistening caramelized edges sliced diagonally on a dark wooden board with authentic roasted-rice jaew dipping bowl',
  'เนื้อย่าง': 'charcoal-grilled Thai marinated beef steak sliced neatly showing juicy medium-rare pink center and smoky seared crust with spicy jaew dipping sauce',

  // 8. หมูกระทะและจิ้มจุ่ม
  'จิ้มจุ่ม': 'traditional Thai terracotta Jim Jum clay hotpot bubbling over warm charcoal embers surrounded by a fresh platter of sliced pork, shrimp, glass noodles, egg, morning glory, and sweet basil',
  'หมูกระทะ': 'authentic Thai Mookata dome barbecue grill sizzling over glowing charcoal with marinated pork slices grilling on top and broth simmering around the moat with vegetables and seafood platter',

  // 9. เบียร์ขวดและกระป๋อง
  'เบียร์เชียร์ส': 'ice-cold golden lager beer poured into a chilled frosted pilsner glass with creamy white foam and crisp condensation droplets beside a dark green chilled beer bottle (no brand logos or text)',
  'เบียร์ลีโอ': 'ice-cold refreshing golden Thai-style lager in a tall chilled pilsner glass with fine rising bubbles and creamy head next to a frosted brown beer bottle covered in water droplets (zero text or logos)',
  'เบียร์ช้าง': 'ice-cold golden classic lager poured into a frosty dimpled glass with glistening condensation beside a chilled emerald-green glass beer bottle (no text or logos)',
  'เบียร์คาราบาว ลาเกอร์': 'crisp pale golden craft lager in a frosted tall glass with thick creamy foam beside a chilled matte green beer bottle with ice droplets (no text or logos)',
  'เบียร์คาราบาว ดุงเกล': 'rich dark mahogany German-style Dunkel beer in a chilled tulip glass with velvety tan foam head beside a frosted dark bottle (no text or logos)',
  'เบียร์ตะวันแดง ไวเซ่น': 'cloudy golden Bavarian-style Weizen wheat beer in a tall curved weizen glass with towering fluffy white foam and subtle citrus glow (no text or logos)',
  'เบียร์ตะวันแดง โรเซ่': 'sparkling ruby-pink berry Rosé craft wheat beer in a tall frosted stem glass with delicate pink-white foam head and condensation droplets (no text or logos)',
  'เบียร์ตะวันแดง ไอพีเอ': 'rich glowing copper-amber IPA craft beer in a chilled crystal IPA glass with dense creamy foam and crisp water droplets (no text or logos)',
  'เบียร์สิงห์': 'crisp golden premium pale lager in a tall frosted pilsner glass with sparkling carbonation and thick foam beside an amber-gold chilled bottle (no text or logos)',
  'เบียร์ช้างโคลด์บรูว์': 'ultra-chilled crystal-clear pale golden cold-brew lager in an icy frosted glass with heavy condensation mist and shimmering gold backlighting (no text or logos)',
  'บัดไวเซอร์': 'crisp bright golden American-style lager poured into a sleek chilled pint glass with snowy foam beside a frosty ruby-accented dark bottle (no text or logos)',
  'โฮการ์เดน': 'cloudy pale-gold Belgian witbier served in an iconic heavy hexagonal frosted beer glass crowned with thick snowy foam and a fresh orange slice on the rim (no text or logos)',

  // 10. เบียร์สด
  'เบียร์สิงห์สด (เหยือก)': 'ice-cold frosted glass pitcher overflowing with freshly poured golden draft beer, sparkling carbonation bubbles, and creamy white foam on a dark bar counter',
  'เบียร์สิงห์สด (เหยือก) โปร 2': 'two side-by-side ice-cold frosted glass pitchers brimming with golden sparkling draft beer and creamy foam in warm nightlife bar lighting',
  'เบียร์สิงห์สด (ทาวเวอร์)': 'tall sleek 3-liter tabletop draft beer tower filled with glowing golden sparkling draft beer, internal ice tube, creamy foam top, and frosty pouring tap',
  'เบียร์สิงห์สด (ทาวเวอร์) โปร 2': 'impressive pair of two tall 3-liter glowing golden draft beer towers standing side by side with frosty condensation and chilled beer glasses on dark bar table',

  // 13. โซจูและซันมุล (specific flavors)
  'ซันมุล ลิ้นจี่ & แอพริคอต': 'chilled frosted green cocktail-soju bottle with two crystal shot glasses garnished with fresh peeled lychee and ripe golden apricot slices on dark table (no text or logos)',
  'ซันมุล สตรอเบอร์รี่ & มิกซ์เบอร์รี่': 'chilled frosted fruit soju bottle surrounded by glossy fresh red strawberries, blueberries, and blackberries with icy shot glasses and subtle magenta rim light (no text or logos)',
  'ซันมุล เกรป & เกรปฟรุต': 'chilled frosted fruit soju bottle beside fresh ruby grapefruit slices and glistening green grapes with two crystal shot glasses on dark stone (no text or logos)',
  'ซันมุล โยเกิร์ต & บลูเบอร์รี่': 'creamy chilled pastel-toned yogurt berry soju poured into crystal shot glasses beside a frosted bottle and fresh ripe blueberries on dark bar counter (no text or logos)',
  'ซันมุล เทอร์ปีน & ส้ม': 'chilled frosted citrus soju bottle beside vibrant fresh sliced Valencia oranges and aromatic green herbal leaves with crystal shot glasses (no text or logos)',
  'ซันมุล พีช & แอปเปิ้ล': 'chilled frosted fruit soju bottle paired with fresh ripe pink peach slices and crisp green apple wedges beside frosty shot glasses (no text or logos)',
  'โซจู': 'classic chilled frosted emerald-green Korean soju bottle covered in cold mist droplets with two crystal soju shot glasses on dark obsidian bar surface (no text or logos)',
  'โซจูไม้ไผ่เขียว': 'chilled frosted bamboo-filtered green soju bottle beside sleek green bamboo stalks and two glistening crystal shot glasses with crisp cyan rim light (no text or logos)',
  'โซจูองุ่นเขียว': 'chilled frosted green soju bottle surrounded by dewy fresh green muscat grapes and two crystal shot glasses on dark loft table (no text or logos)',
  'โซจูโยเกิร์ต': 'chilled frosted soju bottle with creamy silky white yogurt soju poured into crystal shot glasses with icy condensation on dark bar counter (no text or logos)',
  'โซจูแอปเปิ้ลเขียว': 'chilled frosted green soju bottle garnished with crisp glistening green apple slices and frosty crystal shot glasses (no text or logos)',
  'โซจูองุ่นม่วง': 'chilled frosted soju bottle beside clusters of glossy dark purple kyoho grapes and crystal shot glasses with soft violet rim lighting (no text or logos)',
  'โซจูสตรอเบอร์รี่': 'chilled frosted soju bottle paired with vibrant fresh red strawberries and crystal shot glasses glowing softly under warm bar lights (no text or logos)',
  'โซจูลิ้นจี่': 'chilled frosted soju bottle paired with fresh translucent sweet lychee fruits and glistening icy shot glasses on dark tabletop (no text or logos)',
  'โซจูพีช': 'chilled frosted soju bottle beside juicy sliced pink peaches and two chilled crystal shot glasses on dark slate bar counter (no text or logos)',
  'ซันมุล โปร 2': 'pair of two chilled frosted colorful fruit soju bottles standing together in a chilled ice bucket with four crystal shot glasses and fresh citrus garnish (no text or logos)',

  // 15. เครื่องดื่มไม่มีแอลกอฮอล์
  'โซดา': 'tall crystal highball glass filled with sparkling clear soda water, lively rising carbonation bubbles, clear ice cubes, and fresh lime wheel on dark bar counter (no text or logos)',
  'น้ำเปล่า': 'crystal-clear chilled pure drinking water in a sleek frosted glass with shimmering ice cubes and crisp water condensation droplets on dark slate (no text or logos)',
  'สไปร์ท': 'refreshing clear lemon-lime sparkling soda in a chilled tall glass packed with ice cubes, fizzy bubbles, and fresh green lime slices (no text or logos)',
  'โค้ก': 'ice-cold sparkling dark cola poured over clinking crystal ice cubes in a frosted highball glass with fizzy amber foam and lemon slice (no text or logos)',
  'สิงห์ เลมอนโซดา': 'zesty sparkling yellow lemon soda in a chilled glass with clear ice cubes, vibrant fresh yellow lemon slices, and crisp fizz bubbles (no text or logos)',
  'ชเวปป์ เขียว': 'vibrant emerald-green sparkling cream-lime soda in a tall chilled glass with crystal ice cubes, glowing green backlit rim, and lime twist (no text or logos)',

  // 16. บุหรี่
  'บุหรี่': 'minimalist dark luxury lounge table still-life featuring a sleek matte black ceramic ashtray, brushed brass lighter, and warm moody bokeh lights on dark stone surface, zero logos or text',

  // 17. น้ำแข็งและของเพิ่มเติม
  'มาม่าลวก': 'steaming small bowl of freshly blanched curly golden instant noodles lightly glistening and garnished with a touch of green onion on dark stoneware',
  'ข้าวเหนียว': 'traditional hand-woven Thai bamboo kratip basket slightly open revealing steaming white glossy glutinous sticky rice on dark tabletop',
  'ขนมจีน': 'neat coiled bundles of fresh soft white Thai khanohm jeen fermented rice vermicelli arranged cleanly on a dark ceramic plate with banana leaf accent',
  'ไข่ดาว': 'single perfectly fried Thai crispy-edged fried egg with glossy bright golden-orange runny yolk on a dark matte stoneware saucer',
  'ข้าวเปล่า': 'fluffy mound of steaming fragrant Thai jasmine white rice served neatly in a matte dark stoneware rice bowl',
  'ไข่เจียว': 'single fluffy golden-brown Thai pan-fried omelet served hot on a dark stoneware small plate',
  'ไข่เยี่ยวม้า': 'sliced glossy amber-dark Thai century egg wedges showing translucent dark jelly and creamy yolk on a small black ceramic dish',
  'น้ำแข็ง': 'chilled brushed stainless steel bar ice bucket brimming with crystal-clear glistening ice cubes and metal ice tongs on dark bar counter',
  'น้ำแข็งใหญ่': 'large oversized party stainless steel ice bucket overflowing with sparkling clear ice cubes, cool condensation mist, and tongs on dark bar table',

  // 18. ค่าบริการและรายการอื่น ๆ
  'ค่าเปิดเบียร์': 'sleek brushed metal bottle opener resting beside an ice-cold frosted beer glass on a dark luxury bar counter with warm golden spotlight, no text',
  'ค่าเปิดเหล้า (แบน)': 'refined luxury hospitality bar setup with a flat crystal flask silhouette, single rocks glass with clear ice cube, and brushed brass coaster on dark marble, no text',
  'ค่าเปิดเหล้า (กลม)': 'luxury VIP bar corkage table service featuring a chilled crystal decanter silhouette, two crystal rocks glasses, clear ice bucket, and silver tongs on dark counter, no text',
  'แก้วแตก': 'artistic minimalist dark studio hospitality still-life of a sparkling clear crystal bar glass standing in dramatic warm golden spotlight on dark stone, subtle reflective shimmer, no text',
  'ค่าอ้วก': 'clean minimalist luxury dark lounge hospitality care setup with folded crisp white cotton towel on matte black slate tray and warm subtle ambient bokeh, no text',
};

function describeDynamicProduct(nameTh: string, categoryId: string): string {
  const exact = SPECIFIC_DISH_DESCRIPTIONS[nameTh.trim()];
  if (exact) return exact;

  // Dynamic pattern analyzer for Beer Promos (Pro 1 / 3 / 5 / 7), Beer Cases, Spirits (0.7L / 0.35L / 5 Mixers)
  if (categoryId === 'cat_11_beer_promo') {
    const countMatch = nameTh.match(/โปร\s*(\d+)/);
    const count = countMatch ? Number(countMatch[1]) : 3;
    const hasSnack = nameTh.includes('ของกินเล่น');
    const isReserve = nameTh.includes('รีเซิร์ฟ');
    const isColdBrew = nameTh.includes('โคลด์บรูว์');
    const isBud = nameTh.includes('บัดไวเซอร์');
    const isGreenBottle = nameTh.includes('ช้าง') && !isColdBrew;
    const bottleTone = isGreenBottle
      ? 'emerald-green frosted beer bottles'
      : isBud
        ? 'sleek ruby-accented frosted beer bottles'
        : isReserve
          ? 'luxury dark-amber frosted reserve beer bottles'
          : isColdBrew
            ? 'ultra-chilled icy crystal-frosted lager bottles'
            : 'classic amber frosted beer bottles';

    const bottlePhrase =
      count === 1
        ? `one ice-cold ${bottleTone.replace(/bottles$/, 'bottle')} beside a freshly poured tall frosted glass of golden beer`
        : `${count} ice-cold ${bottleTone} neatly arranged in a chilled bar set with glistening condensation droplets and frosty beer glasses`;

    const snackPhrase = hasSnack
      ? ' paired with a crispy golden bar snack platter of fried snacks on dark slate'
      : '';

    return `${bottlePhrase}${snackPhrase}, zero brand labels or text`;
  }

  if (categoryId === 'cat_12_beer_case') {
    const hasSnackAndIce = nameTh.includes('ของกินเล่น') || nameTh.includes('น้ำแข็ง');
    const isGreen = nameTh.includes('ช้าง') && !nameTh.includes('โคลด์บรูว์');
    const isBud = nameTh.includes('บัดไวเซอร์');
    const bottleStyle = isGreen
      ? 'emerald-green chilled lager bottles'
      : isBud
        ? 'sleek dark red-accented chilled lager bottles'
        : 'amber chilled premium lager bottles';

    return hasSnackAndIce
      ? `generous party crate of 12 ice-cold ${bottleStyle} packed in sparkling crushed ice beside a large stainless ice bucket and crispy golden bar snack platter on a dark industrial table, no text or brand logos`
      : `impressive party crate of 12 ice-cold ${bottleStyle} covered in frosty water droplets with chilled beer glasses arranged on a dark bar table, no text or brand logos`;
  }

  if (categoryId === 'cat_14_spirits') {
    const hasMixers = nameTh.includes('รวมมิกเซอร์');
    const isFlat = nameTh.includes('แบน') || nameTh.includes('0.35L');
    const isBrandy = nameTh.includes('รีเจนซี่') || nameTh.includes('เมอริเดียน');
    const bottleShape = isFlat
      ? 'sleek 350ml flat amber-glass spirit bottle (unbranded)'
      : isBrandy
        ? 'luxury curved 700ml amber-glass brandy bottle (unbranded)'
        : 'sleek tall 700ml dark-amber whisky bottle (unbranded)';

    const mixerPhrase = hasMixers
      ? ' arranged as a complete Thai nightlife bottle-service set with 5 chilled mixer bottles (sparkling soda, cola, water), a gleaming stainless ice bucket filled with clear ice cubes, and crystal rocks glasses'
      : ' beside a heavy cut-crystal rocks glass containing rich glowing amber whisky over a crystal-clear ice cube';

    return `premium lounge spirit photography featuring a ${bottleShape}${mixerPhrase}, warm golden backlighting on dark obsidian bar counter, zero text or brand logos`;
  }

  return `authentic Thai restaurant and bar signature item "${nameTh}" plated professionally in dark luxury LOFT BAR culinary style, realistic textures, zero text or logos`;
}

export function buildMenuImagePrompt(params: {
  productId: string;
  productNameTh: string;
  categoryId: string;
  categoryNameTh?: string;
}): MenuImagePromptAnalysis {
  const folderSpec = getCategoryFolderSpec(params.categoryId);
  const subjectSummaryEn = describeDynamicProduct(params.productNameTh, params.categoryId);
  const lightingAndMood =
    'Dark charcoal-obsidian LOFT BAR Rama 5 studio backdrop (#090B12), warm tungsten key light highlighting natural appetizing textures and glistening moisture, subtle cool cyan and warm amber rim light, shallow depth of field, rich commercial photography contrast';

  const vesselAndPlating = folderSpec.photographyStyle;

  const prompt = [
    `Photorealistic commercial food and beverage studio photography of ${subjectSummaryEn}.`,
    `${vesselAndPlating}.`,
    `${lightingAndMood}.`,
    'Square 1:1 composition (1024x1024), subject perfectly centered with balanced negative space and clean safe crop margins on all four sides.',
    'Shot on medium-format 85mm macro lens, razor-sharp focus on foreground textures, ultra-detailed realistic photography suitable for a luxury restaurant digital menu.',
    'STRICTLY NO text, NO Thai or English letters, NO prices, NO logos, NO brand labels, NO watermarks, NO badges, NO frames.',
  ].join(' ');

  const negativePrompt =
    'text, typography, letters, numbers, price tag, logo, brand label, watermark, signature, border, frame, cartoon, illustration, 3d render plastic look, blurry, overexposed, cluttered messy background, cropped off-center subject';

  return {
    productId: params.productId,
    productNameTh: params.productNameTh,
    categoryId: params.categoryId,
    categorySlug: folderSpec.slug,
    targetPath: `${folderSpec.folderPath}/${params.productId}.png`,
    subjectSummaryEn,
    vesselAndPlating,
    lightingAndMood,
    prompt,
    negativePrompt,
  };
}
