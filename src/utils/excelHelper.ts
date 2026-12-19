import * as XLSX from 'xlsx';
import { CategoryDoc, ProductDoc } from '../types/catalog';

export interface ParsedImportRow {
  rowNumber: number;
  nameTh: string;
  nameEn: string;
  categoryName: string;
  regularPrice: number;
  specialPrice: number | null;
  description: string;
  priceNote: string;
  isDuplicate: boolean;
  errors: string[];
}

export interface ParsedSpreadsheet {
  headers: string[];
  rawRows: Record<string, string | number>[];
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSpreadsheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('ไม่พบชีตข้อมูลในไฟล์ที่อัปโหลด');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet, {
    defval: '',
  });
  const headers = jsonRows.length > 0 ? Object.keys(jsonRows[0]) : [];
  return { headers, rawRows: jsonRows };
}

export interface ColumnMapping {
  nameTh: string;
  nameEn: string;
  categoryName: string;
  regularPrice: string;
  specialPrice: string;
  description: string;
  priceNote: string;
}

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const find = (patterns: string[]): string =>
    headers.find((h) => patterns.some((p) => h.toLowerCase().includes(p))) ?? '';

  return {
    nameTh: find(['ชื่อสินค้า', 'รายการ', 'name_th', 'product', 'name', 'ชื่อ']),
    nameEn: find(['ชื่อภาษาอังกฤษ', 'name_en', 'english']),
    categoryName: find(['หมวดหมู่', 'หมวด', 'category', 'กลุ่ม']),
    regularPrice: find(['ราคาปกติ', 'ราคา', 'regular', 'price']),
    specialPrice: find(['ราคาพิเศษ', 'special', 'promo']),
    description: find(['รายละเอียด', 'description', 'desc']),
    priceNote: find(['หมายเหตุ', 'note']),
  };
}

export function validateMappedRows(
  rawRows: Record<string, string | number>[],
  mapping: ColumnMapping,
  existingProducts: ProductDoc[],
  existingCategories: CategoryDoc[]
): ParsedImportRow[] {
  const catNameById = new Map(existingCategories.map((c) => [c.id, c.nameTh.trim().toLowerCase()]));
  const existingKeys = new Set(
    existingProducts
      .filter((p) => !p.isDeleted)
      .map((p) => {
        const catName = catNameById.get(p.categoryId) ?? '';
        return `${catName}::${p.nameTh.trim().toLowerCase()}`;
      })
  );
  const seenInFile = new Set<string>();

  return rawRows.map((row, idx) => {
    const errors: string[] = [];
    const nameTh = String(mapping.nameTh ? row[mapping.nameTh] ?? '' : '').trim();
    const nameEn = String(mapping.nameEn ? row[mapping.nameEn] ?? '' : '').trim();
    const categoryName = String(mapping.categoryName ? row[mapping.categoryName] ?? '' : '').trim();
    const rawPriceVal = mapping.regularPrice ? row[mapping.regularPrice] : '';
    const rawSpecialVal = mapping.specialPrice ? row[mapping.specialPrice] : '';
    const description = String(mapping.description ? row[mapping.description] ?? '' : '').trim();
    let priceNote = String(mapping.priceNote ? row[mapping.priceNote] ?? '' : '').trim();

    if (!nameTh) {
      errors.push('ไม่มีชื่อสินค้า');
    }
    if (!categoryName) {
      errors.push('ไม่มีหมวดหมู่สินค้า');
    }

    const cleanedPriceStr = String(rawPriceVal ?? '').replace(/[,฿\s]/g, '');
    let regularPrice = Number(cleanedPriceStr);
    if (cleanedPriceStr === '' || Number.isNaN(regularPrice)) {
      if (String(rawPriceVal ?? '').includes('สอบถาม')) {
        regularPrice = 0;
        priceNote = priceNote || String(rawPriceVal).trim();
      } else {
        regularPrice = 0;
        errors.push(`ราคาปกติไม่ถูกต้อง ("${String(rawPriceVal ?? '')}")`);
      }
    } else if (regularPrice < 0) {
      errors.push('ราคาปกติต้องไม่ติดลบ');
    }

    let specialPrice: number | null = null;
    const cleanedSpecialStr = String(rawSpecialVal ?? '').replace(/[,฿\s]/g, '');
    if (cleanedSpecialStr !== '') {
      const parsedSpecial = Number(cleanedSpecialStr);
      if (Number.isNaN(parsedSpecial) || parsedSpecial < 0) {
        errors.push('ราคาพิเศษไม่ถูกต้อง');
      } else {
        specialPrice = parsedSpecial;
      }
    }

    const dedupeKey = `${categoryName.toLowerCase()}::${nameTh.toLowerCase()}`;
    const isDuplicate =
      Boolean(nameTh && categoryName) && (existingKeys.has(dedupeKey) || seenInFile.has(dedupeKey));
    if (nameTh && categoryName) {
      seenInFile.add(dedupeKey);
    }

    return {
      rowNumber: idx + 2,
      nameTh,
      nameEn,
      categoryName,
      regularPrice,
      specialPrice,
      description,
      priceNote,
      isDuplicate,
      errors,
    };
  });
}

export function exportCatalogSpreadsheet(
  products: ProductDoc[],
  categories: CategoryDoc[],
  format: 'xlsx' | 'csv'
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.nameTh]));
  const rows = products
    .filter((p) => !p.isDeleted)
    .map((p) => ({
      'Product ID': p.id,
      'ชื่อสินค้า': p.nameTh,
      'ชื่อภาษาอังกฤษ': p.nameEn,
      'Category ID': p.categoryId,
      'หมวดหมู่': catMap.get(p.categoryId) ?? p.categoryId,
      'ราคาปกติ (THB)': p.regularPrice,
      'ราคาพิเศษ (THB)': p.specialPrice ?? '',
      'หมายเหตุราคา': p.priceNote,
      'สถานะ': p.status,
      'แสดงบนเว็บไซต์': p.isVisibleOnWeb ? 'YES' : 'NO',
      'แนะนำหน้าแรก': p.isFeatured ? 'YES' : 'NO',
      'รายละเอียด': p.description,
    }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'LOFT_BAR_Products');

  const dateStamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    XLSX.writeFile(workbook, `loftbar-menu-${dateStamp}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, `loftbar-menu-${dateStamp}.xlsx`, { bookType: 'xlsx' });
  }
}

export function downloadImportTemplateCsv(): void {
  const sample = [
    {
      'ชื่อสินค้า': 'ข้าวผัดทะเล',
      'ชื่อภาษาอังกฤษ': 'Seafood Fried Rice',
      'หมวดหมู่': 'อาหารจานเดียว',
      'ราคาปกติ': 99,
      'ราคาพิเศษ': '',
      'รายละเอียด': 'ข้าวผัดกุ้งและปลาหมึกสด',
      'หมายเหตุราคา': '',
    },
    {
      'ชื่อสินค้า': 'เฟรนช์ฟรายส์ทรัฟเฟิล',
      'ชื่อภาษาอังกฤษ': 'Truffle Fries',
      'หมวดหมู่': 'ของกินเล่นและอาหารทอด',
      'ราคาปกติ': 139,
      'ราคาพิเศษ': 119,
      'รายละเอียด': 'เฟรนช์ฟรายส์คลุกซอสทรัฟเฟิล',
      'หมายเหตุราคา': '',
    },
  ];
  const worksheet = XLSX.utils.json_to_sheet(sample);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
  XLSX.writeFile(workbook, 'loftbar-import-template.xlsx', { bookType: 'xlsx' });
}
