import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  BookmarkPlus,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCosting } from '../../context/CostingContext';
import { saveTrackedAlert, toggleResolveAlert } from '../../services/firestoreCosting';
import { LiveSmartAlert } from '../../types/costing';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function AdminAlertsPanel() {
  const { actor, isManagerOrAbove } = useAuth();
  const { liveAlerts, savedAlerts } = useCosting();
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isManagerOrAbove) {
    return (
      <Card variant="surface" className="p-6 text-sm text-[#B7BDCC]">
        ศูนย์แจ้งเตือนต้นทุนและงบประมาณอัจฉริยะสงวนสิทธิ์สำหรับ Manager / Admin / Owner เท่านั้น
      </Card>
    );
  }

  const filteredLive = liveAlerts.filter((a) => (filter === 'all' ? true : a.severity === filter));
  const criticalCount = liveAlerts.filter((a) => a.severity === 'critical').length;
  const warningCount = liveAlerts.filter((a) => a.severity === 'warning').length;

  const handleTrackAlert = async (alert: LiveSmartAlert) => {
    if (!actor) return;
    await saveTrackedAlert(actor, {
      alertType: alert.alertType,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      recommendation: alert.recommendation,
      relatedEntityId: alert.relatedEntityId,
    });
    setFeedback(`บันทึกการแจ้งเตือน "${alert.title}" เพื่อติดตามการแก้ไขแล้ว`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display loft-heading-lg font-bold text-[#F4F1EA]">
            ศูนย์แจ้งเตือนอัจฉริยะ (Smart Alerts)
          </h1>
          <p className="mt-1 text-sm text-[#B7BDCC]">
            ตรวจจับราคาวัตถุดิบปรับขึ้น เมนูขาดทุน Food Cost เกินเป้า งบประมาณแตะ 80/90/100% และข้อมูลที่ไม่ครบถ้วนอัตโนมัติ
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono-tabular text-xs">
          <span className="text-[#FF5577] font-semibold">วิกฤต {criticalCount}</span>
          <span className="text-[#7C8499]">·</span>
          <span className="text-[#F4C76A] font-semibold">เฝ้าระวัง {warningCount}</span>
          <span className="text-[#7C8499]">·</span>
          <span className="text-[#35E8FF]">ทั้งหมด {liveAlerts.length}</span>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#35D99A]/10 border border-[#35D99A]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `ทั้งหมด (${liveAlerts.length})` },
          { id: 'critical', label: `วิกฤต (${criticalCount})` },
          { id: 'warning', label: `เฝ้าระวัง (${warningCount})` },
          { id: 'info', label: 'ข้อมูลแนะนำ' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as typeof filter)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
              filter === f.id
                ? 'bg-[#35E8FF]/15 text-[#35E8FF] border border-[#35E8FF]/35'
                : 'bg-[#141A27] text-[#B7BDCC] border border-white/[0.06] hover:text-[#F4F1EA]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Live Automated Alerts */}
      <div className="space-y-3">
        {filteredLive.length === 0 ? (
          <Card variant="surface" className="p-10 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[#35D99A]" />
            <p className="mt-3 text-sm font-medium text-[#F4F1EA]">
              ไม่พบแจ้งเตือนผิดปกติในเงื่อนไขนี้
            </p>
            <p className="mt-1 text-xs text-[#7C8499]">
              ต้นทุนสูตร เมนู และงบประมาณทั้งหมดอยู่ในเกณฑ์ปลอดภัย
            </p>
          </Card>
        ) : (
          filteredLive.map((a) => {
            const Icon =
              a.severity === 'critical'
                ? AlertOctagon
                : a.severity === 'warning'
                  ? AlertTriangle
                  : Info;
            const iconColor =
              a.severity === 'critical'
                ? 'text-[#FF5577]'
                : a.severity === 'warning'
                  ? 'text-[#F4C76A]'
                  : 'text-[#35E8FF]';
            const borderColor =
              a.severity === 'critical'
                ? 'border-[#FF5577]/35'
                : a.severity === 'warning'
                  ? 'border-[#F4C76A]/30'
                  : 'border-white/[0.08]';

            return (
              <Card key={a.id} variant="surface" className={`p-5 border ${borderColor}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
                    <div className="space-y-1.5">
                      <h3 className="font-display text-sm sm:text-base font-semibold text-[#F4F1EA]">
                        {a.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#B7BDCC]">{a.message}</p>
                      <p className="text-xs text-[#35D99A]">
                        <strong>คำแนะนำ:</strong> {a.recommendation}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="shrink-0"
                    onClick={() => void handleTrackAlert(a)}
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>บันทึกติดตาม</span>
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Saved / Tracked Alerts in Firestore */}
      {savedAlerts.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-white/[0.08]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
            <Bell className="h-4 w-4 text-[#A56BFF]" />
            <span>รายการแจ้งเตือนที่บันทึกติดตามในฐานข้อมูล ({savedAlerts.length})</span>
          </div>
          <div className="space-y-2.5">
            {savedAlerts.map((sa) => (
              <Card key={sa.id} variant="surface" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className={sa.isResolved ? 'opacity-60' : ''}>
                  <p className="text-sm font-medium text-[#F4F1EA]">
                    {sa.isResolved ? '✓ [แก้ไขแล้ว] ' : ''}
                    {sa.title}
                  </p>
                  <p className="text-xs text-[#B7BDCC]">{sa.message}</p>
                  {sa.resolvedBy && (
                    <p className="text-[11px] text-[#35D99A]">ปิดงานโดย {sa.resolvedBy}</p>
                  )}
                </div>
                <Button
                  variant={sa.isResolved ? 'secondary' : 'cyan'}
                  size="sm"
                  onClick={() => actor && void toggleResolveAlert(actor, sa)}
                >
                  {sa.isResolved ? 'เปิดติดตามอีกครั้ง' : 'ทำเครื่องหมายว่าแก้ไขแล้ว'}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
