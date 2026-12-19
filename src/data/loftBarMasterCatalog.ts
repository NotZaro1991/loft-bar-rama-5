import { LOFT_BRAND_IMAGES } from '../config/designTokens';
import { CategoryDoc, ProductDoc } from '../types/catalog';

export interface SeedCategorySpec {
  id: string;
  nameTh: string;
  nameEn: string;
  description: string;
  icon: string;
  imageUrl: string;
  displayOrder: number;
  isRegulated: boolean;
}

export interface SeedProductSpec {
  id: string;
  categoryId: string;
  nameTh: string;
  nameEn?: string;
  regularPrice: number;
  priceNote?: string;
  isFeatured?: boolean;
}

export const MASTER_CATEGORIES: SeedCategorySpec[] = [
  {
    id: 'cat_01_single_dish',
    nameTh: 'อาหารจานเดียว',
    nameEn: 'Single Dishes',
    description: 'อาหารจานเดียวปรุงสดใหม่ เสิร์ฟร้อนทุกจาน',
    icon: 'Utensils',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 1,
    isRegulated: false,
  },
  {
    id: 'cat_02_side_dish',
    nameTh: 'กับข้าว',
    nameEn: 'Main Side Dishes',
    description: 'กับข้าวรสชาติเข้มข้น เหมาะสำหรับทานร่วมกันบนโต๊ะ',
    icon: 'ChefHat',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 2,
    isRegulated: false,
  },
  {
    id: 'cat_03_soup_hotpot',
    nameTh: 'ต้มและหม้อไฟ',
    nameEn: 'Soups & Hotpots',
    description: 'ต้มยำ ต้มแซ่บ ไข่ตุ๋น และหม้อไฟซดร้อนคล่องคอ',
    icon: 'Flame',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 3,
    isRegulated: false,
  },
  {
    id: 'cat_04_somtum_isan',
    nameTh: 'ส้มตำและอาหารอีสาน',
    nameEn: 'Somtum & Isan Specialties',
    description: 'ส้มตำ ลาบ น้ำตก พล่า และอาหารอีสานแซ่บถึงเครื่อง',
    icon: 'Sparkles',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 4,
    isRegulated: false,
  },
  {
    id: 'cat_05_yum_salad',
    nameTh: 'ยำ',
    nameEn: 'Thai Spicy Salads',
    description: 'ยำรสจัดจ้านคลุกเคล้าน้ำยำสูตรเฉพาะของ LOFT BAR',
    icon: 'Soup',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 5,
    isRegulated: false,
  },
  {
    id: 'cat_06_snacks_fried',
    nameTh: 'ของกินเล่นและอาหารทอด',
    nameEn: 'Snacks & Fried Bites',
    description: 'ของทานเล่นกรุบกรอบและเมนูทอดยอดนิยมประจำโต๊ะ',
    icon: 'Popcorn',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 6,
    isRegulated: false,
  },
  {
    id: 'cat_07_grill',
    nameTh: 'ย่าง',
    nameEn: 'Charcoal Grill',
    description: 'เมนูย่างหอมกลิ่นเตาถ่าน เสิร์ฟพร้อมน้ำจิ้มแจ่ว',
    icon: 'Flame',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 7,
    isRegulated: false,
  },
  {
    id: 'cat_08_mookata_jimjum',
    nameTh: 'หมูกระทะและจิ้มจุ่ม',
    nameEn: 'Mookata & Jim Jum',
    description: 'ชุดหมูกระทะและจิ้มจุ่มสำหรับสายแคมป์ปิ้งชิลกลางแจ้ง',
    icon: 'UtensilsCrossed',
    imageUrl: LOFT_BRAND_IMAGES.campingChill,
    displayOrder: 8,
    isRegulated: false,
  },
  {
    id: 'cat_09_beer_bottle',
    nameTh: 'เบียร์ขวดและกระป๋อง',
    nameEn: 'Bottled & Canned Beer',
    description: 'รายการเบียร์ขวดและกระป๋องแช่เย็น',
    icon: 'Beer',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 9,
    isRegulated: true,
  },
  {
    id: 'cat_10_beer_draft',
    nameTh: 'เบียร์สด',
    nameEn: 'Draft Beer',
    description: 'รายการเบียร์สดแบบเหยือกและทาวเวอร์',
    icon: 'Beer',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 10,
    isRegulated: true,
  },
  {
    id: 'cat_11_beer_promo',
    nameTh: 'เบียร์โปรโมชั่น',
    nameEn: 'Beer Sets',
    description: 'ชุดเบียร์โปร 1 / โปร 3 / โปร 5 / โปร 7',
    icon: 'Tag',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 11,
    isRegulated: true,
  },
  {
    id: 'cat_12_beer_case',
    nameTh: 'เบียร์โปรโมชั่นยกลัง',
    nameEn: 'Beer Cases',
    description: 'รายการเบียร์ยกลังและชุดพร้อมของกินเล่นกับน้ำแข็ง',
    icon: 'Package',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 12,
    isRegulated: true,
  },
  {
    id: 'cat_13_soju_sunmool',
    nameTh: 'โซจูและซันมุล',
    nameEn: 'Soju & Sunmool',
    description: 'โซจูและซันมุลหลากรสชาติ',
    icon: 'Wine',
    imageUrl: LOFT_BRAND_IMAGES.liveMusic,
    displayOrder: 13,
    isRegulated: true,
  },
  {
    id: 'cat_14_spirits',
    nameTh: 'เหล้า',
    nameEn: 'Spirits',
    description: 'รายการสุราแบบกลม แบน และชุดรวมมิกเซอร์ 5 อย่าง',
    icon: 'GlassWater',
    imageUrl: LOFT_BRAND_IMAGES.liveMusic,
    displayOrder: 14,
    isRegulated: true,
  },
  {
    id: 'cat_15_non_alcohol',
    nameTh: 'เครื่องดื่มไม่มีแอลกอฮอล์',
    nameEn: 'Non-Alcoholic Drinks & Mixers',
    description: 'น้ำเปล่า โซดา น้ำอัดลม และมิกเซอร์สดชื่น',
    icon: 'CupSoda',
    imageUrl: LOFT_BRAND_IMAGES.culinaryTable,
    displayOrder: 15,
    isRegulated: false,
  },
  {
    id: 'cat_16_cigarettes',
    nameTh: 'บุหรี่',
    nameEn: 'Tobacco (In-Store Inquiry)',
    description: 'รายการสอบถามรายละเอียดเพิ่มเติมที่เคาน์เตอร์ร้าน',
    icon: 'Info',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 16,
    isRegulated: true,
  },
  {
    id: 'cat_17_ice_extras',
    nameTh: 'น้ำแข็งและของเพิ่มเติม',
    nameEn: 'Ice & Add-Ons',
    description: 'ข้าวสวย ข้าวเหนียว ไข่ดาว ไข่เจียว และน้ำแข็ง',
    icon: 'Snowflake',
    imageUrl: LOFT_BRAND_IMAGES.campingChill,
    displayOrder: 17,
    isRegulated: false,
  },
  {
    id: 'cat_18_services_other',
    nameTh: 'ค่าบริการและรายการอื่น ๆ',
    nameEn: 'Service Charges & Others',
    description: 'ค่าเปิดขวด และค่าบริการมาตรฐานของทางร้าน',
    icon: 'Receipt',
    imageUrl: LOFT_BRAND_IMAGES.hero,
    displayOrder: 18,
    isRegulated: false,
  },
];

const RAW_MASTER_ITEMS: Array<{
  categoryId: string;
  nameTh: string;
  regularPrice: number;
  priceNote?: string;
  isFeatured?: boolean;
}> = [
  // 1. อาหารจานเดียว (9)
  { categoryId: 'cat_01_single_dish', nameTh: 'มาม่าต้มยำ', regularPrice: 40 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวไข่เจียว', regularPrice: 69 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวผัด', regularPrice: 79, isFeatured: true },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวต้ม', regularPrice: 79 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ผัดมาม่า', regularPrice: 79 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวกะเพรา', regularPrice: 89, isFeatured: true },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวทอดกระเทียม', regularPrice: 89 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวหมูสับน้ำมันหอย', regularPrice: 89 },
  { categoryId: 'cat_01_single_dish', nameTh: 'ข้าวกะเพรา (พิเศษ)', regularPrice: 99 },

  // 2. กับข้าว (6)
  { categoryId: 'cat_02_side_dish', nameTh: 'ไข่เจียว (กับข้าว)', regularPrice: 70 },
  { categoryId: 'cat_02_side_dish', nameTh: 'ผัดผักรวมมิตร', regularPrice: 99 },
  { categoryId: 'cat_02_side_dish', nameTh: 'หมูสับน้ำมันหอย', regularPrice: 99 },
  { categoryId: 'cat_02_side_dish', nameTh: 'กะเพรา (กับข้าว)', regularPrice: 119 },
  { categoryId: 'cat_02_side_dish', nameTh: 'ทอดกระเทียม', regularPrice: 119 },
  { categoryId: 'cat_02_side_dish', nameTh: 'หมึกมะนาว', regularPrice: 129, isFeatured: true },

  // 3. ต้มและหม้อไฟ (12)
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ต้มจืด', regularPrice: 119 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'แกงจืดเต้าหู้หมูสับ', regularPrice: 129 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ต้มยำหม้อไฟ', regularPrice: 159, isFeatured: true },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ต้มแซ่บหม้อไฟ', regularPrice: 159, isFeatured: true },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ไข่ตุ๋นหม้อไฟหมูสับ', regularPrice: 159 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ซุปเปอร์ตีนไก่', regularPrice: 159 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ต้มขม', regularPrice: 159 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ไข่ตุ๋นหม้อไฟทะเล', regularPrice: 179 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'หมูตุ๋นจักรพรรดิ์', regularPrice: 179 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'ต้มแซ่บเอ็นเป็ด', regularPrice: 189 },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'เนื้อตุ๋นฮ่องกง', regularPrice: 199, isFeatured: true },
  { categoryId: 'cat_03_soup_hotpot', nameTh: 'เย็นตาโฟหม้อไฟ', regularPrice: 259 },

  // 4. ส้มตำและอาหารอีสาน (40)
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำแตง', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำไทย', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำถั่ว', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำปูปลาร้า', regularPrice: 79, isFeatured: true },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำปลาร้า', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำซั่วแตง', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำเส้นเล็กปูปลาร้า', regularPrice: 79 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำซั่วปูปลาร้า', regularPrice: 89 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำป่า', regularPrice: 89 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำไทยไข่เค็ม', regularPrice: 99 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำไทยข้าวโพด', regularPrice: 99 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำข้าวโพดไข่เค็ม', regularPrice: 109 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบหมู', regularPrice: 119 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำหมูยอ', regularPrice: 119 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบหมูทอด', regularPrice: 129 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำแคปหมู', regularPrice: 129 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำกุ้งสด', regularPrice: 129, isFeatured: true },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำตีนไก่', regularPrice: 129 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตับหวาน', regularPrice: 139 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำคอหมูย่าง', regularPrice: 139 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ยำคอหมูย่าง', regularPrice: 139 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบวุ้นเส้น', regularPrice: 149 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'พล่าหมู', regularPrice: 149 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'อ่อมไก่', regularPrice: 149 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'น้ำตกหมู', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบเนื้อดิบ', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบเนื้อสุก', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบเป็ด', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ก้อยเนื้อดิบ', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ก้อยเนื้อสุก', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'นมหมูย่าง', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำข้าวโพดกุ้งสด', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'น้ำตกคอหมู', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'พล่ากุ้ง', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'พล่าเนื้อ', regularPrice: 159 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ลาบวุ้นเส้นทะเล', regularPrice: 169 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ซอยจุ๊', regularPrice: 169 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'แกงอ่อมเนื้อ', regularPrice: 169 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'น้ำตกเนื้อ', regularPrice: 169 },
  { categoryId: 'cat_04_somtum_isan', nameTh: 'ตำกุ้งสด+ขาไก่', regularPrice: 220 },

  // 5. ยำ (14)
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำไข่ดาว', regularPrice: 89 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำไข่เค็ม', regularPrice: 89 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำมาม่าหมูสับ', regularPrice: 119 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำวุ้นเส้น', regularPrice: 119 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำหมูยอ', regularPrice: 129 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำไข่เยี่ยวม้า', regularPrice: 129 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำหมูสับ', regularPrice: 139 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำมาม่าทะเล', regularPrice: 149 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำหมูสามชั้นทอด', regularPrice: 149, isFeatured: true },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำทะเล', regularPrice: 159 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำมาม่ารวมมิตร', regularPrice: 159 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำเม็ดมะม่วง', regularPrice: 159 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำกุ้งสด', regularPrice: 159 },
  { categoryId: 'cat_05_yum_salad', nameTh: 'ยำรวมมิตรทะเล', regularPrice: 169 },

  // 6. ของกินเล่นและอาหารทอด (30)
  { categoryId: 'cat_06_snacks_fried', nameTh: 'แคบหมู', regularPrice: 20 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ถั่วลิสงทอด', regularPrice: 69 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ถั่วทอดเกลือ', regularPrice: 69 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เกี๊ยวเขย่า', regularPrice: 69 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ถั่ว 3 สหาย', regularPrice: 99 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ยำถั่ว 3 สหาย', regularPrice: 99 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เฟรนช์ฟรายส์', regularPrice: 99 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'นักเก็ตไก่', regularPrice: 109 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'แหนมทรงเครื่อง', regularPrice: 109 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'กากหมูผัดพริกเผาเม็ดมะม่วง', regularPrice: 129, isFeatured: true },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'หนังไก่กรอบ', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'หมูมะนาว', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'หมูแดดเดียว', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เฟรนช์ฟรายส์ชีส', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เอ็นข้อไก่ทอด', regularPrice: 129, isFeatured: true },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'แหนมเอ็นข้อไก่', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ปูอัดซาซิมิ', regularPrice: 129 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'หมูสามชั้นทอด', regularPrice: 139 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เม็ดมะม่วงทอด', regularPrice: 139 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ไส้พะโล้ทอด', regularPrice: 139 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ขลุ่ยปู', regularPrice: 139 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ปีกไก่ทอด', regularPrice: 149 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'กุ้งแช่น้ำปลา', regularPrice: 149 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เนื้อแดดเดียว', regularPrice: 159 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ทอดมันกุ้ง', regularPrice: 159 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ปากเป็ดตะไคร้', regularPrice: 159 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ถุงทองกุ้ง', regularPrice: 159 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'แหนมซี่โครงทอด', regularPrice: 169 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'เนื้อแช่น้ำปลา', regularPrice: 199 },
  { categoryId: 'cat_06_snacks_fried', nameTh: 'ขาหมูเยอรมัน', regularPrice: 359, isFeatured: true },

  // 7. ย่าง (2)
  { categoryId: 'cat_07_grill', nameTh: 'คอหมูย่าง', regularPrice: 139, isFeatured: true },
  { categoryId: 'cat_07_grill', nameTh: 'เนื้อย่าง', regularPrice: 149, isFeatured: true },

  // 8. หมูกระทะและจิ้มจุ่ม (2)
  { categoryId: 'cat_08_mookata_jimjum', nameTh: 'จิ้มจุ่ม', regularPrice: 269, isFeatured: true },
  { categoryId: 'cat_08_mookata_jimjum', nameTh: 'หมูกระทะ', regularPrice: 419, isFeatured: true },

  // 9. เบียร์ขวดและกระป๋อง (12)
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์เชียร์ส', regularPrice: 69 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ลีโอ', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ช้าง', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์คาราบาว ลาเกอร์', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์คาราบาว ดุงเกล', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ตะวันแดง ไวเซ่น', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ตะวันแดง โรเซ่', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ตะวันแดง ไอพีเอ', regularPrice: 89 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์สิงห์', regularPrice: 99 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'เบียร์ช้างโคลด์บรูว์', regularPrice: 99 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'บัดไวเซอร์', regularPrice: 119 },
  { categoryId: 'cat_09_beer_bottle', nameTh: 'โฮการ์เดน', regularPrice: 149 },

  // 10. เบียร์สด (5)
  { categoryId: 'cat_10_beer_draft', nameTh: 'เบียร์สิงห์สด (เหยือก)', regularPrice: 179 },
  { categoryId: 'cat_10_beer_draft', nameTh: 'เบียร์สิงห์สด (เหยือก) โปร 1', regularPrice: 179 },
  { categoryId: 'cat_10_beer_draft', nameTh: 'เบียร์สิงห์สด (เหยือก) โปร 2', regularPrice: 329 },
  { categoryId: 'cat_10_beer_draft', nameTh: 'เบียร์สิงห์สด (ทาวเวอร์)', regularPrice: 479 },
  { categoryId: 'cat_10_beer_draft', nameTh: 'เบียร์สิงห์สด (ทาวเวอร์) โปร 2', regularPrice: 888 },

  // 11. เบียร์โปรโมชั่น (21)
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโปร 1', regularPrice: 89 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ลีโอโปร 1', regularPrice: 89 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์โปร 1', regularPrice: 99 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโคลด์บรูว์โปร 1', regularPrice: 99 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์รีเซิร์ฟโปร 1', regularPrice: 109 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโปร 3', regularPrice: 209 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ลีโอโปร 3', regularPrice: 209 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์คาราบาว/ตะวันแดง โปร 3', regularPrice: 209 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโคลด์บรูว์โปร 3', regularPrice: 239 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์โปร 3', regularPrice: 239 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์รีเซิร์ฟโปร 3', regularPrice: 269 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์รีเซิร์ฟโปร 3 พิเศษ', regularPrice: 299 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'บัดไวเซอร์โปร 3', regularPrice: 329 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโปร 5', regularPrice: 339 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ลีโอโปร 5', regularPrice: 339 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโคลด์บรูว์โปร 5', regularPrice: 389 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์โปร 5', regularPrice: 389 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์รีเซิร์ฟโปร 5', regularPrice: 439 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ช้างโปร 7 (ของกินเล่น)', regularPrice: 555 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์ลีโอโปร 7 (ของกินเล่น)', regularPrice: 555 },
  { categoryId: 'cat_11_beer_promo', nameTh: 'เบียร์สิงห์โปร 7 (ของกินเล่น)', regularPrice: 555 },

  // 12. เบียร์โปรโมชั่นยกลัง (11)
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ลีโอโปรยกลัง', regularPrice: 789 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ช้างโปรยกลัง', regularPrice: 789 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ช้างโคลด์บรูว์โปรยกลัง', regularPrice: 909 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์สิงห์โปรยกลัง', regularPrice: 909 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ช้างโปรยกลัง (ของกินเล่น+น้ำแข็ง)', regularPrice: 939 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ลีโอโปรยกลัง (ของกินเล่น+น้ำแข็ง)', regularPrice: 939 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์ช้างโคลด์บรูว์โปรยกลัง (ของกินเล่น+น้ำแข็ง)', regularPrice: 1059 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์สิงห์โปรยกลัง (ของกินเล่น+น้ำแข็ง)', regularPrice: 1059 },
  { categoryId: 'cat_12_beer_case', nameTh: 'เบียร์สิงห์รีเซิร์ฟโปรยกลัง', regularPrice: 1019 },
  { categoryId: 'cat_12_beer_case', nameTh: 'บัดไวเซอร์โปรยกลัง', regularPrice: 1269 },
  { categoryId: 'cat_12_beer_case', nameTh: 'บัดไวเซอร์โปรยกลัง (ของกินเล่น+น้ำแข็ง)', regularPrice: 1419 },

  // 13. โซจูและซันมุล (16)
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล ลิ้นจี่ & แอพริคอต', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล สตรอเบอร์รี่ & มิกซ์เบอร์รี่', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล เกรป & เกรปฟรุต', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล โยเกิร์ต & บลูเบอร์รี่', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล เทอร์ปีน & ส้ม', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล พีช & แอปเปิ้ล', regularPrice: 119 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจู', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูไม้ไผ่เขียว', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูองุ่นเขียว', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูโยเกิร์ต', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูแอปเปิ้ลเขียว', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูองุ่นม่วง', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูสตอเบอรี่', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูลิ้นจี่', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'โซจูพีช', regularPrice: 139 },
  { categoryId: 'cat_13_soju_sunmool', nameTh: 'ซันมุล โปร 2', regularPrice: 209 },

  // 14. เหล้า (18)
  { categoryId: 'cat_14_spirits', nameTh: 'เบลนด์ 285 0.7L (กลม)', regularPrice: 369 },
  { categoryId: 'cat_14_spirits', nameTh: 'หงส์ทอง 0.7L (กลม)', regularPrice: 345 },
  { categoryId: 'cat_14_spirits', nameTh: 'ซิลเวอร์วูฟ 0.7L (กลม)', regularPrice: 345 },
  { categoryId: 'cat_14_spirits', nameTh: 'แสงโสม 0.7L (กลม)', regularPrice: 390 },
  { categoryId: 'cat_14_spirits', nameTh: 'S99 0.7L (กลม)', regularPrice: 390 },
  { categoryId: 'cat_14_spirits', nameTh: 'แกรนด์ (กลม)', regularPrice: 399 },
  { categoryId: 'cat_14_spirits', nameTh: 'เบลนด์ 285 ซิกเนเจอร์ 0.7L (กลม)', regularPrice: 399 },
  { categoryId: 'cat_14_spirits', nameTh: 'เบลนด์ 285 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 469 },
  { categoryId: 'cat_14_spirits', nameTh: 'หงส์ทอง 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 459 },
  { categoryId: 'cat_14_spirits', nameTh: 'ซิลเวอร์วูฟ 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 459 },
  { categoryId: 'cat_14_spirits', nameTh: 'แสงโสม 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 499 },
  { categoryId: 'cat_14_spirits', nameTh: 'เบลนด์ 285 ซิกเนเจอร์ 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 499 },
  { categoryId: 'cat_14_spirits', nameTh: 'แกรนด์ (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 499 },
  { categoryId: 'cat_14_spirits', nameTh: 'S99 0.7L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 499 },
  { categoryId: 'cat_14_spirits', nameTh: 'รีเจนซี่ 0.35L (แบน)', regularPrice: 499 },
  { categoryId: 'cat_14_spirits', nameTh: 'รีเจนซี่ 0.35L (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 599 },
  { categoryId: 'cat_14_spirits', nameTh: 'เมอริเดียน (กลม)', regularPrice: 599 },
  { categoryId: 'cat_14_spirits', nameTh: 'เมอริเดียน (รวมมิกเซอร์ 5 อย่าง)', regularPrice: 699 },

  // 15. เครื่องดื่มไม่มีแอลกอฮอล์ (6)
  { categoryId: 'cat_15_non_alcohol', nameTh: 'โซดา', regularPrice: 25 },
  { categoryId: 'cat_15_non_alcohol', nameTh: 'น้ำเปล่า', regularPrice: 25 },
  { categoryId: 'cat_15_non_alcohol', nameTh: 'สไปร์ท', regularPrice: 25 },
  { categoryId: 'cat_15_non_alcohol', nameTh: 'โค้ก', regularPrice: 25 },
  { categoryId: 'cat_15_non_alcohol', nameTh: 'สิงห์ เลมอนโซดา', regularPrice: 25 },
  { categoryId: 'cat_15_non_alcohol', nameTh: 'ชเวปป์ เขียว', regularPrice: 25 },

  // 16. บุหรี่ (1)
  {
    categoryId: 'cat_16_cigarettes',
    nameTh: 'บุหรี่',
    regularPrice: 0,
    priceNote: 'สอบถามได้ที่ทางร้าน',
  },

  // 17. น้ำแข็งและของเพิ่มเติม (9)
  { categoryId: 'cat_17_ice_extras', nameTh: 'มาม่าลวก', regularPrice: 15 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ข้าวเหนียว', regularPrice: 15 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ขนมจีน', regularPrice: 15 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ไข่ดาว', regularPrice: 15 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ข้าวเปล่า', regularPrice: 20 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ไข่เจียว', regularPrice: 20 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'ไข่เยี่ยวม้า', regularPrice: 20 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'น้ำแข็ง', regularPrice: 50 },
  { categoryId: 'cat_17_ice_extras', nameTh: 'น้ำแข็งใหญ่', regularPrice: 70 },

  // 18. ค่าบริการและรายการอื่น ๆ (5)
  { categoryId: 'cat_18_services_other', nameTh: 'ค่าเปิดเบียร์', regularPrice: 30 },
  { categoryId: 'cat_18_services_other', nameTh: 'ค่าเปิดเหล้า (แบน)', regularPrice: 50 },
  { categoryId: 'cat_18_services_other', nameTh: 'ค่าเปิดเหล้า (กลม)', regularPrice: 100 },
  { categoryId: 'cat_18_services_other', nameTh: 'แก้วแตก', regularPrice: 100 },
  { categoryId: 'cat_18_services_other', nameTh: 'ค่าอ้วก', regularPrice: 500 },
];

export const REMOVED_MENU_NAMES_TH: ReadonlySet<string> = new Set([
  'ผ้าเย็น (เล็ก)',
  'ผ้าเย็น (ใหญ่)',
  'เบียร์ช้างสด (เหยือก) จ.-พฤ.',
  'เบียร์ช้างสด (ทาวเวอร์) จ.-พฤ.',
  'เบียร์สิงห์สด (ทาวเวอร์) โปร 1',
]);

export const MASTER_PRODUCTS: SeedProductSpec[] = RAW_MASTER_ITEMS.map((item, idx) => ({
  id: `prod_${String(idx + 1).padStart(3, '0')}`,
  categoryId: item.categoryId,
  nameTh: item.nameTh,
  nameEn: '',
  regularPrice: item.regularPrice,
  priceNote: item.priceNote ?? '',
  isFeatured: Boolean(item.isFeatured),
}));

export function getFallbackCategories(): CategoryDoc[] {
  return MASTER_CATEGORIES.map((cat) => ({
    ...cat,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    updatedBy: 'baseline',
  }));
}

export function getFallbackProducts(): ProductDoc[] {
  const categoryImageMap = new Map(MASTER_CATEGORIES.map((c) => [c.id, c.imageUrl]));
  return MASTER_PRODUCTS.map((prod, index) => ({
    id: prod.id,
    categoryId: prod.categoryId,
    nameTh: prod.nameTh,
    nameEn: prod.nameEn ?? '',
    description: '',
    regularPrice: prod.regularPrice,
    specialPrice: null,
    priceNote: prod.priceNote ?? '',
    imageUrl: categoryImageMap.get(prod.categoryId) ?? LOFT_BRAND_IMAGES.culinaryTable,
    status: 'available',
    isVisibleOnWeb: true,
    isFeatured: Boolean(prod.isFeatured),
    isDeleted: false,
    displayOrder: index + 1,
    createdAt: null,
    updatedAt: null,
    updatedBy: 'baseline',
    updatedByName: 'LOFT BAR',
  }));
}
