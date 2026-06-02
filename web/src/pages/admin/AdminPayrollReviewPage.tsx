import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  QrCode,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { formatDate, formatVND } from "@/lib/format";
import { bankByBin } from "@/lib/banks";
import { buildVietQrUrl, hasBankInfo } from "@/lib/vietqr";
import type { PayrollOverviewItem, PeriodType } from "@/types/api";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shortDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(new Date(y, m - 1, d));
}

// Tính khoảng [from, to] + nhãn dựa trên loại kỳ và con trỏ thời gian.
function periodRange(type: PeriodType, cursor: Date): { from: string; to: string; label: string } {
  if (type === "week") {
    const d = new Date(cursor);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const start = new Date(d);
    start.setDate(d.getDate() + diff);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: toDateKey(start), to: toDateKey(end), label: `Tuần ${shortDate(toDateKey(start))} – ${shortDate(toDateKey(end))}` };
  }
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  return { from: toDateKey(first), to: toDateKey(last), label: `Tháng ${cursor.getMonth() + 1}/${cursor.getFullYear()}` };
}

function shiftCursor(type: PeriodType, cursor: Date, dir: -1 | 1): Date {
  const d = new Date(cursor);
  if (type === "week") d.setDate(d.getDate() + dir * 7);
  else d.setMonth(d.getMonth() + dir);
  return d;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminPayrollReviewPage() {
  const qc = useQueryClient();
  const [periodType, setPeriodType] = useState<PeriodType>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [payTarget, setPayTarget] = useState<PayrollOverviewItem | null>(null);
  const [note, setNote] = useState("");
  const [exporting, setExporting] = useState(false);

  const range = useMemo(() => periodRange(periodType, cursor), [periodType, cursor]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "payroll-overview", periodType, range.from, range.to],
    queryFn: () => payrollApi.payrollOverview({ period_type: periodType, from: range.from, to: range.to }),
  });

  const items = data?.items ?? [];
  const totalNet = items.reduce((s, it) => s + it.net_salary, 0);
  const paidCount = items.filter((it) => it.paid).length;

  const createPayout = useMutation({
    mutationFn: (it: PayrollOverviewItem) =>
      payrollApi.createPayout({
        user_id: it.user_id,
        period_type: periodType,
        period_from: range.from,
        period_to: range.to,
        note: note.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Đã đánh dấu trả lương");
      void qc.invalidateQueries({ queryKey: ["admin", "payroll-overview"] });
      setPayTarget(null);
      setNote("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const revertPayout = useMutation({
    mutationFn: (payoutId: number) => payrollApi.deletePayout(payoutId),
    onSuccess: () => {
      toast.success("Đã hoàn tác trả lương");
      void qc.invalidateQueries({ queryKey: ["admin", "payroll-overview"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await payrollApi.exportPayroll({ period_type: periodType, from: range.from, to: range.to });
      downloadBlob(blob, `bang-luong-${periodType}-${range.from}_${range.to}.xlsx`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const payBank = payTarget ? bankByBin(payTarget.bank_bin) : undefined;
  const payQr =
    payTarget && hasBankInfo(payTarget.bank_bin, payTarget.bank_account_no)
      ? buildVietQrUrl({
          bin: payTarget.bank_bin,
          accountNo: payTarget.bank_account_no,
          accountName: payTarget.bank_account_name,
          amount: payTarget.net_salary,
          addInfo: `Luong ${range.from} - ${range.to}`,
        })
      : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Bảng lương tổng quát</h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
            Xem toàn bộ nhân sự theo {periodType === "week" ? "tuần" : "tháng"}, quét VietQR để trả lương, xuất Excel.
          </p>
        </div>
        <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={handleExport} loading={exporting} disabled={items.length === 0}>
          Xuất Excel
        </Button>
      </div>

      {/* Period control */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cream-200 bg-white px-4 py-3 shadow-soft dark:border-plum-700 dark:bg-plum-800">
        <div className="inline-flex rounded-lg border border-cream-200 bg-cream-50 p-1 dark:border-plum-700 dark:bg-plum-900/40">
          {(["week", "month"] as PeriodType[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriodType(p)}
              className={`h-9 px-4 rounded-md text-sm font-semibold transition-colors ${
                periodType === p
                  ? "bg-ink-900 text-white dark:bg-cream-100 dark:text-ink-900"
                  : "text-ink-700 hover:bg-cream-100 dark:text-cream-200 dark:hover:bg-plum-700"
              }`}
            >
              {p === "week" ? "Tuần" : "Tháng"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setCursor((c) => shiftCursor(periodType, c, -1))} className="rounded-md p-2 hover:bg-cream-100 dark:hover:bg-plum-700" aria-label="Kỳ trước">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="min-w-[170px] text-center text-sm font-semibold text-ink-900 dark:text-cream-100">{range.label}</span>
          <button type="button" onClick={() => setCursor((c) => shiftCursor(periodType, c, 1))} className="rounded-md p-2 hover:bg-cream-100 dark:hover:bg-plum-700" aria-label="Kỳ sau">
            <ChevronRight className="h-5 w-5" />
          </button>
          <Button size="sm" variant="ghost" onClick={() => setCursor(new Date())}>Hôm nay</Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Tổng thực nhận kỳ" value={formatVND(totalNet)} hint={`${items.length} nhân sự`} />
        <Metric label="Đã trả" value={`${paidCount}/${items.length}`} hint="Số nhân sự đã thanh toán" />
        <Metric label="Khoảng kỳ" value={`${shortDate(range.from)} – ${shortDate(range.to)}`} hint={periodType === "week" ? "Theo tuần" : "Theo tháng"} />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Wallet className="h-8 w-8" />} title="Chưa có nhân sự" description="Tạo hồ sơ nhân viên trong Thiết lập HR trước." />
      ) : (
        <section className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-sm">
              <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                <tr>
                  <th className="px-4 py-3">Nhân sự</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">HC</th>
                  <th className="px-4 py-3 text-right">OT</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">Thu/Chi</th>
                  <th className="px-4 py-3 text-right">Thực nhận</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                {items.map((it) => (
                  <tr key={it.user_id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-900 dark:text-cream-100">{it.user_name}</p>
                      <p className="text-xs text-ink-500 dark:text-cream-200/60">
                        {it.role === "leader" ? "Trưởng nhóm" : "Nhân viên"} · {it.user_email}
                      </p>
                    </td>
                    <td className="px-4 py-3">{it.team_name || <span className="text-ink-400">—</span>}</td>
                    <td className="px-4 py-3 text-right">{it.total_regular_hours.toFixed(1)}h</td>
                    <td className="px-4 py-3 text-right">{it.total_ot_hours > 0 ? <span className="text-blush-600 dark:text-blush-300">{it.total_ot_hours.toFixed(1)}h</span> : "—"}</td>
                    <td className="px-4 py-3 text-right">{formatVND(it.gross_salary)}</td>
                    <td className="px-4 py-3 text-right text-xs">
                      <span className="text-sage-600 dark:text-sage-300">+{formatVND(it.total_income)}</span>
                      {" / "}
                      <span className="text-red-600 dark:text-red-300">-{formatVND(it.total_expense)}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-gold-600 dark:text-gold-300">{formatVND(it.net_salary)}</td>
                    <td className="px-4 py-3">
                      {it.paid ? (
                        <Badge tone="success">Đã trả · {formatDate(it.paid_at)}</Badge>
                      ) : it.pending_count > 0 ? (
                        <Badge tone="warning">{it.pending_count} ca chờ duyệt</Badge>
                      ) : (
                        <Badge tone="gray">Chưa trả</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {it.paid ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<RotateCcw className="h-4 w-4" />}
                          onClick={() => it.payout_id && revertPayout.mutate(it.payout_id)}
                        >
                          Hoàn tác
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          leftIcon={<QrCode className="h-4 w-4" />}
                          disabled={it.net_salary <= 0}
                          onClick={() => { setPayTarget(it); setNote(""); }}
                        >
                          Trả lương
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pay modal */}
      <Modal
        open={!!payTarget}
        onClose={() => setPayTarget(null)}
        title="Trả lương qua VietQR"
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPayTarget(null)}>Hủy</Button>
            <Button onClick={() => payTarget && createPayout.mutate(payTarget)} loading={createPayout.isPending}>
              Đã chuyển khoản
            </Button>
          </div>
        }
      >
        {payTarget && (
          <div className="space-y-4">
            <div className="rounded-lg bg-cream-50 p-3 text-sm dark:bg-plum-900/40">
              <p className="font-semibold text-ink-900 dark:text-cream-100">{payTarget.user_name}</p>
              <p className="text-ink-600 dark:text-cream-200/70">
                Thực nhận kỳ <strong>{range.label}</strong>: <strong className="text-gold-600 dark:text-gold-300">{formatVND(payTarget.net_salary)}</strong>
              </p>
            </div>

            {payQr ? (
              <div className="rounded-lg border border-dashed border-cream-300 bg-white p-3 text-center dark:border-plum-600 dark:bg-plum-900/30">
                <img src={payQr} alt="VietQR trả lương" className="mx-auto h-60 w-60 rounded-md object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                <p className="mt-2 text-xs text-ink-500 dark:text-cream-200/60">
                  {payBank?.shortName ?? payTarget.bank_bin} · {payTarget.bank_account_no} · {payTarget.bank_account_name}
                </p>
                <p className="text-xs text-ink-500 dark:text-cream-200/60">Quét bằng app ngân hàng để chuyển đúng số tiền.</p>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-red-300 bg-red-50 p-4 text-center text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
                Nhân viên chưa cập nhật thông tin ngân hàng. Vẫn có thể đánh dấu đã trả thủ công.
              </div>
            )}

            <Textarea label="Ghi chú (tùy chọn)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: chuyển Vietcombank 18:00" />
            <p className="text-xs text-ink-500 dark:text-cream-200/60">
              Bấm <strong>Đã chuyển khoản</strong> sau khi đã chuyển tiền thật. Hệ thống lưu lại kỳ + số tiền (không tự chuyển tiền).
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-cream-200 bg-white p-4 shadow-soft dark:border-plum-700 dark:bg-plum-800">
      <p className="text-xs font-semibold uppercase text-ink-500 dark:text-cream-200/60">{label}</p>
      <p className="mt-1 text-xl font-bold text-ink-900 dark:text-cream-100">{value}</p>
      <p className="mt-1 text-xs text-ink-500 dark:text-cream-200/60">{hint}</p>
    </div>
  );
}
