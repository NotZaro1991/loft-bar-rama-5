import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Printer, RefreshCw, Share2, X } from 'lucide-react';
import { DemoReceiptData, generateDemoReceiptPng } from '../../utils/demoReceiptCanvas';

interface DemoReceiptModalProps {
  open: boolean;
  receiptData: DemoReceiptData | null;
  onClose: () => void;
  onGenerateNextBill: () => void;
}

/**
 * Synchronous base64 dataURL -> Blob conversion so mobile browsers (especially iOS Safari)
 * never lose the user-gesture activation token during download / native share.
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(parts[1] ?? '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  ) || isIosDevice();
}

function triggerBlobDownload(blobUrl: string, fileName: string) {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 250);
}

export function DemoReceiptModal({
  open,
  receiptData,
  onClose,
  onGenerateNextBill,
}: DemoReceiptModalProps) {
  const [pngUrl, setPngUrl] = useState<string>('');
  const [blobUrl, setBlobUrl] = useState<string>('');
  const [pngFile, setPngFile] = useState<File | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const fileName = useMemo(() => {
    if (!receiptData) return 'LOFT-BAR-RAMA5-DEMO-SAMPLE.png';
    const safeBill = receiptData.billNumber
      .replace(/[^A-Za-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return `${safeBill}-DEMO-SAMPLE.png`;
  }, [receiptData]);

  const canNativeShareFile = useMemo(() => {
    if (!pngFile || typeof navigator === 'undefined') return false;
    try {
      return typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pngFile] });
    } catch {
      return false;
    }
  }, [pngFile]);

  useEffect(() => {
    if (!open || !receiptData) return;
    let cancelled = false;
    let createdObjectUrl = '';

    setGenerating(true);
    setError(null);
    setStatusMessage(null);
    setDownloaded(false);

    generateDemoReceiptPng(receiptData)
      .then((url) => {
        if (cancelled) return;
        const blob = dataUrlToBlob(url);
        createdObjectUrl = URL.createObjectURL(blob);
        const file = new File([blob], fileName, { type: 'image/png' });

        setPngUrl(url);
        setBlobUrl(createdObjectUrl);
        setPngFile(file);
        setGenerating(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError('ไม่สามารถสร้างไฟล์ PNG ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
          setGenerating(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [open, receiptData, fileName]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !receiptData) return null;

  const markDownloaded = (msg: string) => {
    setDownloaded(true);
    setStatusMessage(msg);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  /**
   * Mobile-compatible PNG download handler:
   * - Uses pre-built Blob URL for automatic direct download on Android Chrome & Desktop.
   * - On iOS Safari (where <a download> does not save directly to Photos), tries native Web Share
   *   with the PNG File so users get the native "บันทึกรูปภาพ / Save Image" action in 1 tap,
   *   falling back cleanly to Blob download + long-press guidance if share is unavailable.
   */
  const handleDownloadPng = async () => {
    if (!blobUrl || !pngFile) return;

    const ios = isIosDevice();
    const mobile = isMobileBrowser();

    if (ios && canNativeShareFile) {
      try {
        await navigator.share({
          files: [pngFile],
          title: `LOFT BAR RAMA 5 – ${receiptData.billNumber} (DEMO SAMPLE)`,
        });
        markDownloaded('เปิดหน้าต่างบันทึกรูปภาพแล้ว เลือก "บันทึกรูปภาพ" เพื่อเก็บลงเครื่อง');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to direct Blob download if share failed (e.g. iframe policy)
      }
    }

    // Automatic direct download via Blob ObjectURL (works automatically on Android Chrome & Desktop)
    triggerBlobDownload(blobUrl, fileName);

    if (mobile) {
      markDownloaded(
        ios
          ? 'เริ่มดาวน์โหลด PNG แล้ว (หากต้องการเก็บในอัลบั้มรูป ให้กดค้างที่ภาพแล้วเลือก "บันทึกรูปภาพ")'
          : 'บันทึกไฟล์ PNG ลงในเครื่อง (โฟลเดอร์ดาวน์โหลด) อัตโนมัติแล้ว'
      );
    } else {
      markDownloaded(`ดาวน์โหลดไฟล์ ${fileName} เรียบร้อยแล้ว`);
    }
  };

  const handleMobileShareImage = async () => {
    if (!pngFile || !canNativeShareFile) return;
    try {
      await navigator.share({
        files: [pngFile],
        title: `LOFT BAR RAMA 5 – ${receiptData.billNumber} (DEMO SAMPLE)`,
        text: `ตัวอย่างใบเสร็จรับเงิน (DEMO SAMPLE) ${receiptData.billNumber}`,
      });
      markDownloaded('แชร์ / บันทึกภาพใบเสร็จเรียบร้อยแล้ว');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (blobUrl) {
        triggerBlobDownload(blobUrl, fileName);
        markDownloaded('บันทึกไฟล์ PNG ลงเครื่องแล้ว');
      }
    }
  };

  const handlePrint = () => {
    if (!pngUrl) return;
    document.body.classList.add('printing-demo-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-demo-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-receipt-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-[#C04BFF]/55 bg-[#0C0717] shadow-[0_0_54px_-12px_rgba(168,85,247,0.65)] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6 bg-[#130A24]/90">
          <div className="min-w-0">
            <h2
              id="demo-receipt-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[#F8F6F0] truncate"
            >
              ตัวอย่างใบเสร็จรับเงิน (DEMO SAMPLE)
            </h2>
            <p className="text-xs text-[#C4B5FD] truncate">
              {receiptData.billNumber} · ใช้เพื่อคำนวณงบและสาธิตหน้าร้านเท่านั้น
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#E5DCF2] hover:border-[#FF6EC7]/60 hover:text-[#FF85C8] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Receipt PNG Preview Area (Touch & Long-Press Save Friendly on Mobile) */}
        <div className="max-h-[64vh] overflow-y-auto px-4 py-5 sm:px-6 flex flex-col items-center bg-[#07030F]">
          {generating ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
              <div className="h-10 w-10 rounded-full border-2 border-[#C04BFF]/30 border-t-[#FF5CC8] animate-spin" />
              <p className="text-sm font-medium text-[#E9D5FF]">
                กำลังสร้างภาพใบเสร็จ PNG ความละเอียดสูง...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-[#FCA5A5]">{error}</p>
            </div>
          ) : (
            <div id="loft-demo-receipt-print-root" className="w-full max-w-[440px]">
              <img
                src={pngUrl}
                alt={`ตัวอย่างใบเสร็จรับเงิน DEMO SAMPLE ${receiptData.billNumber}`}
                className="w-full h-auto rounded-2xl shadow-[0_0_40px_-8px_rgba(192,75,255,0.55)] select-auto"
              />
              <p className="mt-2.5 text-center text-[11px] text-[#B8A5D8] sm:hidden">
                กดปุ่ม DOWNLOAD PNG เพื่อบันทึกลงมือถือทันที หรือกดค้างที่รูปเพื่อบันทึกลงอัลบั้ม
              </p>
            </div>
          )}
        </div>

        {/* Action Controls Footer */}
        <div className="border-t border-white/10 bg-[#120922] px-4 py-4 sm:px-6 space-y-3">
          {statusMessage && (
            <div className="rounded-xl border border-[#35D99A]/40 bg-[#35D99A]/12 px-3.5 py-2 text-center text-xs font-medium text-[#A2F5D5]">
              {statusMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={generating || !blobUrl}
              onClick={handleDownloadPng}
              className="flex-1 min-w-[180px] inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF1493] via-[#A855F7] to-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_-4px_rgba(255,20,147,0.75)] hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>บันทึก PNG แล้ว</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" />
                  <span>DOWNLOAD PNG</span>
                </>
              )}
            </button>

            {canNativeShareFile && (
              <button
                type="button"
                disabled={generating || !pngFile}
                onClick={handleMobileShareImage}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#35E8FF]/55 bg-[#0F2230] px-4 py-2.5 text-sm font-semibold text-[#A8F6FF] hover:border-[#35E8FF] hover:bg-[#143044] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="h-4 w-4 shrink-0" />
                <span>เซฟลงรูป/แชร์</span>
              </button>
            )}

            <button
              type="button"
              disabled={generating || !pngUrl}
              onClick={handlePrint}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#C04BFF]/55 bg-[#1D1034] px-4 py-2.5 text-sm font-semibold text-[#F3E8FF] hover:border-[#FF6EC7] hover:bg-[#291549] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>สั่งพิมพ์</span>
            </button>

            <button
              type="button"
              disabled={generating}
              onClick={onGenerateNextBill}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-[#D4DAE8] hover:border-[#35E8FF]/60 hover:text-[#35E8FF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4 shrink-0" />
              <span>ออกเลขบิลถัดไป</span>
            </button>
          </div>

          <p className="text-center text-xs text-[#A899C2]">
            DEMO MODE · ไม่รับชำระเงินจริง · ไม่เชื่อมต่อ Payment Gateway · ไม่บันทึกเป็นยอดขายหรือบัญชีจริง
          </p>
        </div>
      </div>
    </div>
  );
}
