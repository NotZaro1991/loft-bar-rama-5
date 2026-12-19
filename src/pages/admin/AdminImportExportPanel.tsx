import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { MASTER_CATEGORIES, MASTER_PRODUCTS } from '../../data/loftBarMasterCatalog';
import {
  commitBulkImportedRows,
  importMasterCatalogToFirestore,
} from '../../services/firestoreCatalog';
import {
  ColumnMapping,
  downloadImportTemplateCsv,
  exportCatalogSpreadsheet,
  guessColumnMapping,
  parseSpreadsheetFile,
  validateMappedRows,
} from '../../utils/excelHelper';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function AdminImportPanel() {
  const { actor, isAdminOrOwner } = useAuth();
  const { categories, products, firestoreCategoryCount, firestoreProductCount } = useCatalog();

  const liveCategories = useMemo(
    () => (firestoreCategoryCount > 0 ? categories : []),
    [categories, firestoreCategoryCount]
  );
  const liveProducts = useMemo(
    () => (firestoreProductCount > 0 ? products : []),
    [products, firestoreProductCount]
  );

  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string | number>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    nameTh: '',
    nameEn: '',
    categoryName: '',
    regularPrice: '',
    specialPrice: '',
    description: '',
    priceNote: '',
  });
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const validatedRows = useMemo(() => {
    if (rawRows.length === 0) return [];
    return validateMappedRows(rawRows, mapping, liveProducts, liveCategories);
  }, [rawRows, mapping, liveProducts, liveCategories]);

  const summary = useMemo(() => {
    const valid = validatedRows.filter((r) => r.errors.length === 0 && !r.isDuplicate).length;
    const duplicates = validatedRows.filter((r) => r.isDuplicate).length;
    const errors = validatedRows.filter((r) => r.errors.length > 0).length;
    return { valid, duplicates, errors, total: validatedRows.length };
  }, [validatedRows]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setResultMessage(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      setFileName(file.name);
      setHeaders(parsed.headers);
      setRawRows(parsed.rawRows);
      setMapping(guessColumnMapping(parsed.headers));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้');
    }
  };

  const handleConfirmFileImport = async () => {
    if (!actor || !isAdminOrOwner) return;
    const rowsToImport = validatedRows.filter(
      (r) => r.errors.length === 0 && (!skipDuplicates || !r.isDuplicate)
    );
    if (rowsToImport.length === 0) {
      setErrorMessage('ไม่มีรายการที่พร้อมนำเข้า');
      return;
    }

    setImporting(true);
    setErrorMessage(null);
    setResultMessage(null);
    try {
      const res = await commitBulkImportedRows(
        actor,
        rowsToImport.map((r) => ({
          nameTh: r.nameTh,
          nameEn: r.nameEn,
          categoryName: r.categoryName,
          regularPrice: r.regularPrice,
          specialPrice: r.specialPrice,
          description: r.description,
          priceNote: r.priceNote,
        })),
        liveCategories
      );
      setResultMessage(
        `นำเข้าลง Firestore สำเร็จ: เพิ่มหมวดใหม่ ${res.categoriesCreated} หมวด, เพิ่มสินค้า ${res.productsCreated} รายการ`
      );
      setRawRows([]);
      setFileName(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'นำเข้าข้อมูลไม่สำเร็จ');
    } finally {
      setImporting(false);
    }
  };

  const handleMasterSeed = async () => {
    if (!actor || !isAdminOrOwner) return;
    setImporting(true);
    setErrorMessage(null);
    setResultMessage(null);
    try {
      const res = await importMasterCatalogToFirestore(actor, liveCategories, liveProducts);
      setResultMessage(
        `นำเข้าฐานข้อมูลเมนู LOFT BAR เดิมสำเร็จ: เพิ่มหมวดหมู่ ${res.categoriesAdded} หมวด, สินค้า ${res.productsAdded} รายการ (ข้ามรายการซ้ำ ${res.skippedDuplicates})`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าฐานข้อมูลเดิมได้');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            นำเข้าสินค้า Excel / CSV
          </h1>
          <p className="mt-1 text-sm text-[#9C988E]">
            รองรับไฟล์ .xlsx และ .csv พร้อมตรวจสอบข้อมูล จับคู่คอลัมน์ แจ้งเตือนสินค้าซ้ำ และแสดงตัวอย่างก่อนบันทึก
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={downloadImportTemplateCsv}>
          <Download className="h-4 w-4" />
          <span>ดาวน์โหลดไฟล์ตัวอย่าง (.xlsx)</span>
        </Button>
      </div>

      {resultMessage && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{resultMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 px-4 py-3 text-xs text-[#FCA5A5] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Quick Master Menu Importer */}
      <Card variant="amber" className="p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#E5A93C]">
              <Database className="h-4 w-4" />
              <span>ฐานข้อมูลเมนู LOFT BAR มาตรฐาน ({MASTER_CATEGORIES.length} หมวดหมู่ · {MASTER_PRODUCTS.length} รายการ)</span>
            </p>
            <p className="mt-1 text-xs text-[#D7D3C8]">
              นำเข้ารายการอาหารและเครื่องดื่มทั้งหมดของ LOFT BAR (อาหารจานเดียว, กับข้าว, ต้ม/หม้อไฟ, ส้มตำ/อีสาน, ยำ, ของกินเล่น, ย่าง, หมูกระทะ/จิ้มจุ่ม, เบียร์, โซจู, เหล้า, เครื่องดื่ม, น้ำแข็ง, ค่าบริการ) พร้อมระบบป้องกันการนำเข้าซ้ำ
            </p>
          </div>
          {isAdminOrOwner && (
            <Button variant="primary" size="sm" disabled={importing} onClick={handleMasterSeed}>
              {importing ? 'กำลังนำเข้า...' : 'นำเข้าฐานข้อมูล LOFT BAR'}
            </Button>
          )}
        </div>
      </Card>

      {/* Step 1: Upload Excel / CSV */}
      <Card variant="surface" className="p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
          <Upload className="h-4 w-4 text-[#22D3EE]" />
          <span>ขั้นตอนที่ 1: อัปโหลดไฟล์ Excel (.xlsx) หรือ CSV (.csv)</span>
        </div>

        <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#07080B] px-6 py-10 text-center hover:border-[#E5A93C]/60 transition-colors cursor-pointer">
          <FileSpreadsheet className="h-8 w-8 text-[#E5A93C]" />
          <p className="mt-3 text-sm font-medium text-[#F4F1EA]">
            {fileName ? `เลือกไฟล์แล้ว: ${fileName}` : 'คลิกเพื่อเลือกไฟล์ .xlsx หรือ .csv'}
          </p>
          <p className="mt-1 text-xs text-[#7C7A74]">
            ไฟล์ควรมีคอลัมน์ ชื่อสินค้า, หมวดหมู่ และ ราคาปกติ
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Step 2: Column Mapping */}
        {headers.length > 0 && (
          <div className="space-y-4 border-t border-white/[0.08] pt-5">
            <h2 className="text-sm font-semibold text-[#F4F1EA]">
              ขั้นตอนที่ 2: จับคู่คอลัมน์จากไฟล์ ({rawRows.length} แถว)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  { key: 'nameTh', label: 'ชื่อสินค้า *' },
                  { key: 'categoryName', label: 'หมวดหมู่สินค้า *' },
                  { key: 'regularPrice', label: 'ราคาปกติ (THB) *' },
                  { key: 'specialPrice', label: 'ราคาพิเศษ' },
                  { key: 'nameEn', label: 'ชื่อภาษาอังกฤษ' },
                  { key: 'description', label: 'รายละเอียด' },
                  { key: 'priceNote', label: 'หมายเหตุราคา' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-[#9C988E] mb-1">{field.label}</label>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="h-10 w-full rounded-lg bg-[#07080B] border border-white/[0.12] px-2.5 text-xs text-[#F4F1EA]"
                  >
                    <option value="">-- ไม่เลือก --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Validation Preview & Duplicate Guard */}
        {validatedRows.length > 0 && (
          <div className="space-y-4 border-t border-white/[0.08] pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="text-[#34D399] font-mono-tabular">
                  พร้อมนำเข้า: {summary.valid}
                </span>
                <span className="text-[#FBBF24] font-mono-tabular">
                  พบซ้ำ: {summary.duplicates}
                </span>
                <span className="text-[#F87171] font-mono-tabular">
                  ผิดพลาด: {summary.errors}
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#F4F1EA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="accent-[#E5A93C]"
                />
                <span>ข้ามรายการสินค้าที่ซ้ำอัตโนมัติ (แนะนำ)</span>
              </label>
            </div>

            <div className="max-h-72 overflow-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#141720] text-[#9C988E]">
                  <tr>
                    <th className="px-3 py-2">แถว</th>
                    <th className="px-3 py-2">ชื่อสินค้า</th>
                    <th className="px-3 py-2">หมวดหมู่</th>
                    <th className="px-3 py-2 text-right">ราคา</th>
                    <th className="px-3 py-2">ผลการตรวจสอบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {validatedRows.slice(0, 100).map((row) => (
                    <tr key={row.rowNumber}>
                      <td className="px-3 py-2 font-mono-tabular text-[#7C7A74]">
                        {row.rowNumber}
                      </td>
                      <td className="px-3 py-2 text-[#F4F1EA]">{row.nameTh || '-'}</td>
                      <td className="px-3 py-2 text-[#B7B3A8]">{row.categoryName || '-'}</td>
                      <td className="px-3 py-2 text-right font-mono-tabular text-[#E5A93C]">
                        ฿{row.regularPrice.toLocaleString('th-TH')}
                      </td>
                      <td className="px-3 py-2">
                        {row.errors.length > 0 ? (
                          <span className="text-[#F87171]">{row.errors.join(', ')}</span>
                        ) : row.isDuplicate ? (
                          <span className="text-[#FBBF24]">ซ้ำกับรายการที่มีอยู่แล้ว</span>
                        ) : (
                          <span className="text-[#34D399]">ผ่าน</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {isAdminOrOwner && (
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  disabled={importing || summary.valid === 0}
                  onClick={handleConfirmFileImport}
                >
                  {importing
                    ? 'กำลังบันทึกลง Firestore...'
                    : `ยืนยันนำเข้า ${summary.valid} รายการลงฐานข้อมูล`}
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

export function AdminExportPanel() {
  const { categories, products } = useCatalog();
  const [selectedCatId, setSelectedCatId] = useState('all');

  const exportTarget = useMemo(() => {
    return products.filter(
      (p) => !p.isDeleted && (selectedCatId === 'all' || p.categoryId === selectedCatId)
    );
  }, [products, selectedCatId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          ส่งออกข้อมูลสินค้า (Export Excel / CSV)
        </h1>
        <p className="mt-1 text-sm text-[#9C988E]">
          ดาวน์โหลดรายการสินค้า หมวดหมู่ และราคาปัจจุบันทั้งหมดในรูปแบบไฟล์ Excel (.xlsx) หรือ CSV (.csv)
        </p>
      </div>

      <Card variant="surface" className="p-6 space-y-5 max-w-2xl">
        <div>
          <label className="block text-xs text-[#B7B3A8] mb-1.5">เลือกขอบเขตหมวดหมู่ที่ต้องการส่งออก</label>
          <select
            value={selectedCatId}
            onChange={(e) => setSelectedCatId(e.target.value)}
            className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
          >
            <option value="all">ส่งออกทุกหมวดหมู่ ({products.filter((p) => !p.isDeleted).length} รายการ)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameTh}
              </option>
            ))}
          </select>
        </div>

        <p className="font-mono-tabular text-xs text-[#9C988E]">
          จำนวนรายการที่จะส่งออก: <strong className="text-[#E5A93C]">{exportTarget.length}</strong> รายการ
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            size="md"
            disabled={exportTarget.length === 0}
            onClick={() => exportCatalogSpreadsheet(exportTarget, categories, 'xlsx')}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>ส่งออกเป็น Excel (.xlsx)</span>
          </Button>
          <Button
            variant="secondary"
            size="md"
            disabled={exportTarget.length === 0}
            onClick={() => exportCatalogSpreadsheet(exportTarget, categories, 'csv')}
          >
            <Download className="h-4 w-4" />
            <span>ส่งออกเป็น CSV (.csv)</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
