import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ApiError, authApi, type BookingDTO, type BookingStatus } from '../../services/authApi';
import { useSessionAuth } from '../../context/SessionAuthContext';

export function AdminBookingsPanel() {
  const { hasPermission } = useSessionAuth();
  const canApprove = hasPermission('approve');

  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getAdminBookings(statusFilter);
      setBookings(res.bookings);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'ไม่สามารถโหลดรายการจองได้' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleStatusChange = async (id: string, status: BookingStatus) => {
    setFeedback(null);
    try {
      const res = await authApi.updateAdminBookingStatus(id, status);
      setFeedback({ type: 'ok', text: res.message });
      await loadBookings();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'ไม่สามารถอัปเดตสถานะได้' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#F4C76A]">
            RESERVATION &amp; LOYALTY MANAGEMENT
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            จัดการรายการจองโต๊ะ ({bookings.length})
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B8]">
            อนุมัติคำขอจองโต๊ะของสมาชิก และเมื่อกด "เสร็จสิ้น" ระบบจะมอบแต้มสะสมให้ลูกค้าอัตโนมัติ
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl bg-[#141A27] border border-white/12 px-3 text-xs sm:text-sm text-[#F4F1EA]"
          >
            <option value="all">ทุกสถานะ</option>
            <option value="pending">รอยืนยัน (Pending)</option>
            <option value="confirmed">ยืนยันแล้ว (Confirmed)</option>
            <option value="completed">เสร็จสิ้น (Completed)</option>
            <option value="cancelled">ยกเลิกแล้ว (Cancelled)</option>
          </select>
          <Button variant="secondary" size="sm" onClick={() => void loadBookings()}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
              : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <Card variant="glass" padded={false} className="border-white/[0.08]">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#9AA3B8]">กำลังโหลดรายการจองโต๊ะ...</div>
        ) : bookings.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CalendarCheck className="mx-auto h-8 w-8 text-[#7C8499]" />
            <p className="text-sm text-[#9AA3B8]">ยังไม่มีรายการจองโต๊ะในหมวดหมู่นี้</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[#9AA3B8]">
                <tr>
                  <th className="px-4 py-3.5">วัน / เวลา</th>
                  <th className="px-4 py-3.5">ลูกค้า / สมาชิก</th>
                  <th className="px-4 py-3.5">โซน &amp; จำนวนท่าน</th>
                  <th className="px-4 py-3.5 text-right">งบประมาณ</th>
                  <th className="px-4 py-3.5">สถานะ</th>
                  {canApprove && <th className="px-4 py-3.5 text-right">อนุมัติ / เปลี่ยนสถานะ</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 font-mono-tabular whitespace-nowrap">
                      <p className="font-semibold text-[#F4F1EA]">{b.bookingDate}</p>
                      <p className="text-[#9AA3B8]">{b.bookingTime} น.</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#F4F1EA]">{b.guestName}</p>
                      <p className="text-[#9AA3B8]">
                        {b.phone} {b.username ? `· @${b.username}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[#D7DDF0]">{b.zonePreference} ({b.partySize} ท่าน)</p>
                      {b.specialRequests && (
                        <p className="text-[#9AA3B8] mt-0.5">{b.specialRequests}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular text-[#F4C76A]">
                      {b.estimatedBudget > 0 ? `฿${b.estimatedBudget.toLocaleString()}` : '-'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-semibold">
                      {b.status === 'confirmed' ? (
                        <span className="inline-flex items-center gap-1 text-[#35E8FF]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> ยืนยันแล้ว
                        </span>
                      ) : b.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-[#35D99A]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> เสร็จสิ้น (+{b.pointsAwarded} pts)
                        </span>
                      ) : b.status === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1 text-[#FF5577]">
                          <XCircle className="h-3.5 w-3.5" /> ยกเลิก
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#F4C76A]">
                          <Clock className="h-3.5 w-3.5" /> รอยืนยัน
                        </span>
                      )}
                    </td>
                    {canApprove && (
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {b.status === 'pending' && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void handleStatusChange(b.id, 'confirmed')}
                            >
                              ยืนยันโต๊ะ
                            </Button>
                          )}
                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void handleStatusChange(b.id, 'completed')}
                              >
                                เสร็จสิ้น (+แต้ม)
                              </Button>
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(b.id, 'cancelled')}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FF5577]/15 text-[#FF9EB2] hover:bg-[#FF5577]/25 cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
