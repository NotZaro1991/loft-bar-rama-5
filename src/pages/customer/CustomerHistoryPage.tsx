import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { authApi } from '../../services/authApi';

export function CustomerHistoryPage() {
  const [onlineOrderingEnabled, setOnlineOrderingEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authApi.getCustomerDashboard();
      setOnlineOrderingEnabled(data.onlineOrderingEnabled);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <Card variant="glass" className="p-8 sm:p-12 text-center space-y-5 border-dashed border-[#9D00FF]/45">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#9D00FF]/18 border border-[#9D00FF]/45 text-[#D19CFF]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
          {loading
            ? 'กำลังโหลดประวัติการใช้งาน...'
            : onlineOrderingEnabled
              ? 'ยังไม่มีรายการสั่งอาหารออนไลน์'
              : 'ประวัติการใช้งานและรายการอาหาร'}
        </h2>
        <p className="mx-auto max-w-xl text-base sm:text-lg text-[#D4DAE8] leading-relaxed">
          {onlineOrderingEnabled
            ? 'เมื่อคุณใช้บริการผ่านบัญชีสมาชิก LOFT BAR RAMA 5 ประวัติออเดอร์และแต้มสะสมจะแสดงที่นี่อัตโนมัติ'
            : 'คุณสามารถเลือกชมเมนูอาหารและเครื่องดื่มฉบับเต็ม หรือวางแผนงบประมาณล่วงหน้าผ่านเครื่องมือคำนวณงบได้ทันที'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <Link
            to="/menu"
            className="inline-flex items-center justify-center rounded-xl bg-[#FFB000] px-6 py-3 text-base font-bold text-[#07070B] hover:bg-[#FFCA4D] transition-colors"
          >
            ดูเมนูอาหาร &amp; เครื่องดื่ม
          </Link>
          <Link
            to="/budget"
            className="inline-flex items-center justify-center rounded-xl border border-[#00F5FF]/45 bg-[#00F5FF]/12 px-6 py-3 text-base font-semibold text-[#7DF7FF] hover:bg-[#00F5FF]/20 transition-colors"
          >
            เปิดเครื่องมือคำนวณงบอาหาร
          </Link>
        </div>
      </Card>
    </div>
  );
}
