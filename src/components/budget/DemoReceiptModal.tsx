import React, { useEffect, useState } from 'react';
import { Check, Download, Printer, RefreshCw, X } from 'lucide-react';
import { DemoReceiptData, generateDemoReceiptPng } from '../../utils/demoReceiptCanvas';

interface DemoReceiptModalProps {
  open: boolean;
  receiptData: DemoReceiptData | null;
  onClose: () => void;
  onGenerateNextBill: () => void;
}

export function DemoReceiptModal({
  open,
  receiptData,
  onClose,
  onGenerateNextBill,
}: DemoReceiptModalProps) {
  const [pngUrl, setPngUrl] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!open || !receiptData) return;
    let cancelled = false;
    setGenerating(true);
    setError(null);

    generateDemoReceiptPng(receiptData)
      .then((url) => {
        if (!cancelled) {
          setPngUrl(url);
          setGenerating(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('ไม่สามารถสร้างไฟล์ PNG ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
          setGenerating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, receiptData]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !receiptData) return null;

  const handleDownloadPng = () => {
    if (!pngUrl) return;
    const safeBill = receiptData.billNumber.replace(/[^A-Za-z0-9-]+/g, '-').replace(/-+/g, '-');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${safeBill}-DEMO-SAMPLE.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2400);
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

        {/* Receipt PNG Preview Area */}
        <div className="max-h-[68vh] overflow-y-auto px-4 py-5 sm:px-6 flex flex-col items-center bg-[#07030F]">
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
                className="w-full h-auto rounded-2xl shadow-[0_0_40px_-8px_rgba(192,75,255,0.55)]"
              />
            </div>
          )}
        </div>

        {/* Action Controls Footer */}
        <div className="border-t border-white/10 bg-[#120922] px-4 py-4 sm:px-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={generating || !pngUrl}
              onClick={handleDownloadPng}
              className="flex-1 min-w-[180px] inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF1493] via-[#A855F7] to-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_-4px_rgba(255,20,147,0.75)] hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>ดาวน์โหลด PNG แล้ว</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" />
                  <span>DOWNLOAD PNG</span>
                </>
              )}
            </button>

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
